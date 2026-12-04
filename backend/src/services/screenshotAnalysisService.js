import { spawn, spawnSync } from 'node:child_process';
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
const PYDEPS_DIR = path.resolve(BACKEND_ROOT, '.pydeps');

function resolvePythonBin() {
  if (env.pythonBin) return env.pythonBin;

  const venvWin = path.resolve(BACKEND_ROOT, '.venv/Scripts/python.exe');
  if (fs.existsSync(venvWin)) return venvWin;

  const venvUnix = path.resolve(BACKEND_ROOT, '.venv/bin/python');
  if (fs.existsSync(venvUnix)) return venvUnix;

  return process.platform === 'win32' ? 'python' : 'python3';
}

function buildWorkerEnv() {
  const pyPathParts = [];
  if (fs.existsSync(PYDEPS_DIR)) pyPathParts.push(PYDEPS_DIR);
  if (process.env.PYTHONPATH) pyPathParts.push(process.env.PYTHONPATH);

  return {
    ...process.env,
    ...(pyPathParts.length > 0 ? { PYTHONPATH: pyPathParts.join(path.delimiter) } : {}),
    PYTHONUTF8: '1',
    PYTHONIOENCODING: 'utf-8',
    PADDLE_PDX_CACHE_HOME: path.resolve(BACKEND_ROOT, '.paddlex'),
    DISABLE_MODEL_SOURCE_CHECK: 'True',
    PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK: 'True',
    ...(os.totalmem() < 2 * 1024 * 1024 * 1024 || process.env.RENDER === 'true'
      ? {
          OMP_NUM_THREADS: '1',
          ORT_NUM_THREADS: '1',
          OPENBLAS_NUM_THREADS: '1',
          MALLOC_ARENA_MAX: '2',
        }
      : {}),
  };
}

let cachedProbeResult = null;
let cachedProbeAt = 0;

function probePythonOcr(pythonBin) {
  const now = Date.now();
  if (cachedProbeResult && now - cachedProbeAt < 60_000) {
    return cachedProbeResult;
  }

  const probe = spawnSync(
    pythonBin,
    ['-c', 'import PIL, numpy, cv2\ntry:\n import rapidocr_onnxruntime\nexcept ImportError:\n import paddleocr'],
    {
      cwd: BACKEND_ROOT,
      env: buildWorkerEnv(),
      encoding: 'utf8',
      timeout: 15000,
    }
  );

  const ok = probe.status === 0;
  const errDetail = (probe.stderr || probe.error?.message || '').trim().split('\n').slice(-1)[0] || '';
  cachedProbeResult = { ok, errDetail };
  cachedProbeAt = now;
  return cachedProbeResult;
}

function extFromMime(mimeType = '') {
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return '.jpg';
  if (mimeType.includes('webp')) return '.webp';
  return '.png';
}

export function getOcrStatus() {
  const pythonBin = resolvePythonBin();
  const scriptPresent = fs.existsSync(WORKER_SCRIPT);
  const probe = scriptPresent ? probePythonOcr(pythonBin) : { ok: false, errDetail: 'Worker script missing' };
  const configured = scriptPresent && probe.ok;

  return {
    configured,
    engine: 'PaddleOCR',
    lang: env.paddleOcrLang || 'en',
    pythonBin,
    scriptPresent,
    message: configured
      ? 'Python PaddleOCR worker configured.'
      : `PaddleOCR Python dependencies missing (${probe.errDetail || 'PIL/paddleocr not installed'}). Run "npm --prefix backend run setup:ocr -- --force" or deploy backend/Dockerfile.`,
  };
}

class OcrWorkerInstance {
  constructor(onDispose) {
    this.proc = null;
    this.readyPromise = null;
    this.pending = new Map();
    this.idleTimer = null;
    this.onDispose = onDispose;
  }

  get activeCount() {
    return this.pending.size;
  }

  get isAlive() {
    return Boolean(this.proc && !this.proc.killed);
  }

  scheduleIdleShutdown() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.pending.size > 0 || !this.proc) return;
    const ttlMs = os.totalmem() < 2 * 1024 ** 3 ? 45_000 : 300_000;
    this.idleTimer = setTimeout(() => {
      if (this.pending.size === 0 && this.proc) {
        this.reset(new Error('OCR idle worker recycled'));
      }
    }, ttlMs);
    if (typeof this.idleTimer.unref === 'function') this.idleTimer.unref();
  }

  ensureStarted() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    if (this.proc && !this.proc.killed && this.readyPromise) {
      return this.readyPromise;
    }

    if (!fs.existsSync(WORKER_SCRIPT)) {
      const err = new Error(`OCR worker script missing at ${WORKER_SCRIPT}`);
      err.status = 500;
      return Promise.reject(err);
    }

    const pythonBin = resolvePythonBin();
    const lang = env.paddleOcrLang || 'en';

    this.readyPromise = new Promise((resolve, reject) => {
      let settled = false;
      const proc = spawn(pythonBin, ['-u', WORKER_SCRIPT, '--worker', '--lang', lang], {
        cwd: BACKEND_ROOT,
        env: buildWorkerEnv(),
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
              `Timed out waiting for OCR worker startup. ${stderrTail.slice(-3).join(' | ')}`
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
            const err = new Error(msg.error || 'OCR worker failed to process screenshot');
            err.status = 500;
            entry.reject(err);
          }
          this.scheduleIdleShutdown();
        }
      });

      proc.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(startupTimer);
          reject(new Error(`Failed to launch Python OCR (${pythonBin}): ${err.message}`));
        }
        this.reset(err);
      });

      proc.on('exit', (code, signal) => {
        const tail = stderrTail.slice(-4).join(' | ');
        let exitErr;
        if (code === 137 || signal === 'SIGKILL') {
          exitErr = new Error(
            'OCR worker stopped (out of memory / SIGKILL on server). Increase backend container RAM or deploy with backend/Dockerfile.'
          );
          exitErr.status = 503;
        } else if (/ModuleNotFoundError/i.test(tail)) {
          exitErr = new Error(
            `Python OCR dependencies are not installed on the server (${tail}). Redeploy using build command "npm install && npm run setup:ocr -- --force" or backend/Dockerfile.`
          );
          exitErr.status = 503;
        } else {
          exitErr = new Error(`OCR Python worker exited (code ${code}): ${tail}`);
          exitErr.status = 500;
        }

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
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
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
      entry.reject(reasonErr || new Error('OCR worker stopped'));
    }
    this.pending.clear();
    this.onDispose?.(this);
  }

  async warmup() {
    await this.ensureStarted();
    if (!this.proc || !this.proc.stdin.writable) return;
    const id = randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('OCR warmup timed out'));
      }, 240000);

      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(`${JSON.stringify({ id, warmup: true })}\n`);
    });
  }

  async recognize(imagePath, roster = []) {
    await this.ensureStarted();
    if (!this.proc || !this.proc.stdin.writable) {
      throw new Error('OCR worker stdin is not writable');
    }

    const id = randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        const err = new Error('OCR analysis timed out after 240s');
        err.status = 504;
        reject(err);
      }, 240000);

      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(`${JSON.stringify({ id, imagePath, roster })}\n`);
    });
  }
}

class PaddleOcrWorkerPool {
  constructor() {
    this.workers = [];
    this.maxWorkers =
      process.env.RENDER === 'true' || os.totalmem() < 2 * 1024 ** 3
        ? 1
        : Math.min(4, Math.max(2, Math.floor(os.cpus().length / 4)));
  }

  pickWorker() {
    this.workers = this.workers.filter((w) => w.isAlive || w.readyPromise);
    const idle = this.workers.find((w) => w.activeCount === 0);
    if (idle) return idle;

    if (this.workers.length < this.maxWorkers) {
      const created = new OcrWorkerInstance((w) => {
        this.workers = this.workers.filter((item) => item !== w);
      });
      this.workers.push(created);
      return created;
    }

    return this.workers.reduce((best, cur) =>
      cur.activeCount < best.activeCount ? cur : best
    );
  }

  async warmup() {
    const worker = this.pickWorker();
    return worker.warmup();
  }

  async recognize(imagePath, roster = []) {
    const worker = this.pickWorker();
    return worker.recognize(imagePath, roster);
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
