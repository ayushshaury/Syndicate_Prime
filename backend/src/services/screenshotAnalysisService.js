import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '../..');
const WORKER_SCRIPT = path.resolve(BACKEND_ROOT, 'python/paddle_ocr_worker.py');

function resolvePythonBin() {
  if (env.pythonBin) return env.pythonBin;

  const venvWin = path.resolve(BACKEND_ROOT, '.venv/Scripts/python.exe');
  if (fs.existsSync(venvWin)) return venvWin;

  const venvUnix = path.resolve(BACKEND_ROOT, '.venv/bin/python');
  if (fs.existsSync(venvUnix)) return venvUnix;

  return process.platform === 'win32' ? 'python' : 'python3';
}

function extFromMime(mimeType = '') {
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return '.jpg';
  if (mimeType.includes('webp')) return '.webp';
  return '.png';
}

export function getOcrStatus() {
  const pythonBin = resolvePythonBin();
  const scriptPresent = fs.existsSync(WORKER_SCRIPT);
  const venvReady =
    fs.existsSync(path.resolve(BACKEND_ROOT, '.venv/Scripts/python.exe')) ||
    fs.existsSync(path.resolve(BACKEND_ROOT, '.venv/bin/python')) ||
    Boolean(env.pythonBin);

  return {
    configured: scriptPresent && venvReady,
    engine: 'PaddleOCR',
    lang: env.paddleOcrLang || 'en',
    pythonBin,
    scriptPresent,
    message:
      scriptPresent && venvReady
        ? 'Python PaddleOCR worker configured.'
        : 'Install PaddleOCR in backend/.venv (pip install -r backend/requirements.txt).',
  };
}

class PaddleOcrWorkerPool {
  constructor() {
    this.proc = null;
    this.readyPromise = null;
    this.pending = new Map();
  }

  ensureStarted() {
    if (this.proc && !this.proc.killed && this.readyPromise) {
      return this.readyPromise;
    }

    if (!fs.existsSync(WORKER_SCRIPT)) {
      const err = new Error(`PaddleOCR worker script missing at ${WORKER_SCRIPT}`);
      err.status = 500;
      return Promise.reject(err);
    }

    const pythonBin = resolvePythonBin();
    const lang = env.paddleOcrLang || 'en';

    this.readyPromise = new Promise((resolve, reject) => {
      let settled = false;
      const proc = spawn(pythonBin, ['-u', WORKER_SCRIPT, '--worker', '--lang', lang], {
        cwd: BACKEND_ROOT,
        env: {
          ...process.env,
          PADDLE_PDX_CACHE_HOME: path.resolve(BACKEND_ROOT, '.paddlex'),
          DISABLE_MODEL_SOURCE_CHECK: 'True',
          PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK: 'True',
        },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });
      this.proc = proc;

      const stderrTail = [];
      proc.stderr.on('data', (chunk) => {
        const line = chunk.toString().trim();
        if (line) {
          stderrTail.push(line);
          if (stderrTail.length > 15) stderrTail.shift();
        }
      });

      const rl = readline.createInterface({ input: proc.stdout, crlfDelay: Infinity });
      const startupTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.reset();
          reject(
            new Error(
              `Timed out waiting for PaddleOCR worker startup. ${stderrTail.slice(-3).join(' | ')}`
            )
          );
        }
      }, 180000);

      rl.on('line', (line) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) return;
        let msg;
        try {
          msg = JSON.parse(trimmed);
        } catch {
          return;
        }

        if (msg.ready && !settled) {
          settled = true;
          clearTimeout(startupTimer);
          resolve();
          return;
        }

        if (msg.id && this.pending.has(msg.id)) {
          const entry = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.ok) {
            entry.resolve(msg.data);
          } else {
            const err = new Error(msg.error || 'PaddleOCR failed to process screenshot');
            err.status = 500;
            entry.reject(err);
          }
        }
      });

      proc.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(startupTimer);
          reject(new Error(`Failed to launch Python PaddleOCR (${pythonBin}): ${err.message}`));
        }
        this.reset(err);
      });

      proc.on('exit', (code) => {
        const exitErr = new Error(
          `PaddleOCR Python worker exited (code ${code}): ${stderrTail.slice(-4).join(' | ')}`
        );
        if (!settled) {
          settled = true;
          clearTimeout(startupTimer);
          reject(exitErr);
        }
        this.reset(exitErr);
      });
    });

    return this.readyPromise;
  }

  reset(reasonErr) {
    if (this.proc && !this.proc.killed) {
      try {
        this.proc.kill();
      } catch {
        // ignore
      }
    }
    this.proc = null;
    this.readyPromise = null;
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(reasonErr || new Error('PaddleOCR worker stopped'));
    }
    this.pending.clear();
  }

  async warmup() {
    await this.ensureStarted();
    if (!this.proc || !this.proc.stdin.writable) return;
    const id = randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('PaddleOCR warmup timed out'));
      }, 240000);

      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(`${JSON.stringify({ id, warmup: true })}\n`);
    });
  }

  async recognize(imagePath, roster = []) {
    await this.ensureStarted();
    if (!this.proc || !this.proc.stdin.writable) {
      throw new Error('PaddleOCR worker stdin is not writable');
    }

    const id = randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        const err = new Error('PaddleOCR analysis timed out after 240s');
        err.status = 504;
        reject(err);
      }, 240000);

      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(`${JSON.stringify({ id, imagePath, roster })}\n`);
    });
  }
}

const workerPool = new PaddleOcrWorkerPool();

/**
 * Starts and warms the persistent Python PaddleOCR worker in the background.
 */
export async function warmupOcrWorker() {
  if (!getOcrStatus().configured) return;
  await workerPool.warmup();
}

/**
 * Analyzes a Free Fire post-match screenshot strictly using PaddleOCR (Python).
 * Extracts team standings/position, player names, player kills, and player damage.
 */
export async function analyzeMatchScreenshot({
  buffer,
  mimeType,
  roster = [],
}) {
  const tempFile = path.join(
    os.tmpdir(),
    `sp-ff-match-${randomUUID()}${extFromMime(mimeType)}`
  );

  try {
    await fsp.writeFile(tempFile, buffer);
    return await workerPool.recognize(tempFile, roster);
  } finally {
    await fsp.unlink(tempFile).catch(() => { });
  }
}
