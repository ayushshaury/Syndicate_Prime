import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');
const REQ_FILE = path.resolve(BACKEND_ROOT, 'requirements.txt');
const PYDEPS_DIR = path.resolve(BACKEND_ROOT, '.pydeps');
const VENV_DIR = path.resolve(BACKEND_ROOT, '.venv');
const PADDLEX_CACHE = path.resolve(BACKEND_ROOT, '.paddlex');

const isRender = process.env.RENDER === 'true' || Boolean(process.env.RENDER_SERVICE_ID);
const forceInstall =
  process.argv.includes('--force') || process.env.INSTALL_PYTHON_OCR === 'true';

function findSystemPython() {
  const candidates =
    process.platform === 'win32'
      ? ['python', 'py']
      : ['python3', 'python'];
  for (const cmd of candidates) {
    const res = spawnSync(cmd, ['--version'], { encoding: 'utf8' });
    if (res.status === 0) return cmd;
  }
  return null;
}

function getLocalVenvPython() {
  const win = path.resolve(VENV_DIR, 'Scripts/python.exe');
  if (fs.existsSync(win)) return win;
  const unix = path.resolve(VENV_DIR, 'bin/python');
  if (fs.existsSync(unix)) return unix;
  return null;
}

function canImportOcr(pythonCmd, extraEnv = {}) {
  const probe = spawnSync(
    pythonCmd,
    ['-c', 'import PIL, numpy, rapidocr_onnxruntime'],
    {
      cwd: BACKEND_ROOT,
      env: {
        ...process.env,
        PADDLE_PDX_CACHE_HOME: PADDLEX_CACHE,
        DISABLE_MODEL_SOURCE_CHECK: 'True',
        PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK: 'True',
        ...extraEnv,
      },
      encoding: 'utf8',
    }
  );
  return { ok: probe.status === 0, stderr: (probe.stderr || '').trim() };
}

function runPip(pythonCmd, pipArgs) {
  const res = spawnSync(pythonCmd, ['-m', 'pip', ...pipArgs], {
    cwd: BACKEND_ROOT,
    stdio: 'inherit',
  });
  if (res.status !== 0 && process.platform !== 'win32') {
    const fallback = spawnSync('pip3', pipArgs, {
      cwd: BACKEND_ROOT,
      stdio: 'inherit',
    });
    if (fallback.status === 0 || fallback.error == null) return fallback;
  }
  return res;
}

function main() {
  if (process.env.SKIP_OCR_INSTALL === 'true') {
    console.log('[setup-ocr] SKIP_OCR_INSTALL=true; skipping Python OCR setup.');
    return;
  }

  const venvPy = getLocalVenvPython();
  const baseEnv = fs.existsSync(PYDEPS_DIR) ? { PYTHONPATH: PYDEPS_DIR } : {};

  if (venvPy && canImportOcr(venvPy).ok) {
    console.log('[setup-ocr] Verified existing backend/.venv PaddleOCR environment.');
    return;
  }

  const sysPython = findSystemPython();
  if (!isRender && !forceInstall) {
    if (sysPython && canImportOcr(sysPython, baseEnv).ok) {
      console.log('[setup-ocr] Python PaddleOCR dependencies verified.');
    } else {
      console.log(
        '[setup-ocr] Skipping heavy Python PaddleOCR download on local npm install (run "npm run setup:ocr" if needed).'
      );
    }
    return;
  }

  if (!sysPython) {
    console.warn(
      '[setup-ocr] python3/python not found in PATH; skipping PaddleOCR setup.'
    );
    return;
  }

  if (canImportOcr(sysPython, baseEnv).ok) {
    console.log('[setup-ocr] Python PaddleOCR dependencies already installed.');
    return;
  }

  console.log(`[setup-ocr] Installing Python OCR packages into ${PYDEPS_DIR} using ${sysPython}...`);
  fs.mkdirSync(PYDEPS_DIR, { recursive: true });

  let installRes = runPip(sysPython, [
    'install',
    '--no-cache-dir',
    '--upgrade',
    '--target',
    PYDEPS_DIR,
    '-r',
    REQ_FILE,
  ]);

  if (installRes.status !== 0) {
    console.warn('[setup-ocr] Retrying pip install with --break-system-packages...');
    installRes = runPip(sysPython, [
      'install',
      '--no-cache-dir',
      '--upgrade',
      '--break-system-packages',
      '--target',
      PYDEPS_DIR,
      '-r',
      REQ_FILE,
    ]);
  }

  if (installRes.status !== 0) {
    console.error('[setup-ocr] pip install failed; OCR worker will stay disabled until Python packages are installed.');
    return;
  }

  const pyEnv = { PYTHONPATH: PYDEPS_DIR };
  const cvCheck = spawnSync(sysPython, ['-c', 'import cv2'], {
    cwd: BACKEND_ROOT,
    env: { ...process.env, ...pyEnv },
    encoding: 'utf8',
  });

  if (cvCheck.status !== 0 && /libGL\.so|libgthread|libICE|ImportError/i.test(cvCheck.stderr || '')) {
    console.log('[setup-ocr] Headless server detected (missing libGL); installing opencv-contrib-python-headless...');
    runPip(sysPython, [
      'install',
      '--no-cache-dir',
      '--no-deps',
      '--upgrade',
      '--force-reinstall',
      '--target',
      PYDEPS_DIR,
      'opencv-contrib-python-headless==4.10.0.84',
    ]);
  }

  const finalCheck = canImportOcr(sysPython, pyEnv);
  if (!finalCheck.ok) {
    console.error(`[setup-ocr] Import check warning: ${finalCheck.stderr}`);
    return;
  }

  console.log('[setup-ocr] Python PaddleOCR dependencies verified cleanly.');
  if (process.env.PRELOAD_OCR_MODELS !== 'false') {
    console.log('[setup-ocr] Pre-caching PaddleOCR models into backend/.paddlex...');
    fs.mkdirSync(PADDLEX_CACHE, { recursive: true });
    spawnSync(
      sysPython,
      [
        '-c',
        'from python.paddle_ocr_worker import create_ocr_engine; create_ocr_engine("en"); print("[setup-ocr] Models cached cleanly")',
      ],
      {
        cwd: BACKEND_ROOT,
        env: {
          ...process.env,
          ...pyEnv,
          PADDLE_PDX_CACHE_HOME: PADDLEX_CACHE,
          DISABLE_MODEL_SOURCE_CHECK: 'True',
          PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK: 'True',
        },
        stdio: 'inherit',
      }
    );
  }
}

main();
