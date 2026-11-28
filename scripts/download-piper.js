/**
 * andios — Piper TTS Binary Downloader
 * Downloads Piper TTS binary and en_US-lessac-medium voice model
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { spawn } from 'child_process';
import https from 'https';

const PIPER_VERSION = 'v1.2.0';
const PIPER_BASE_URL = `https://github.com/rhasspy/piper/releases/download/${PIPER_VERSION}`;

// Platform detection
const platform = process.platform;
const arch = process.arch;

let piperAsset, voiceAsset;

if (platform === 'linux') {
  if (arch === 'x64') {
    piperAsset = 'piper_linux_x86_64.tar.gz';
  } else if (arch === 'arm64') {
    piperAsset = 'piper_linux_aarch64.tar.gz';
  }
} else if (platform === 'darwin') {
  if (arch === 'arm64') {
    piperAsset = 'piper_macos_aarch64.tar.gz';
  } else {
    piperAsset = 'piper_macos_x86_64.tar.gz';
  }
} else if (platform === 'win32') {
  piperAsset = 'piper_windows_x86_64.zip';
}

const voiceUrl = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx';
const voiceConfigUrl = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json';

const binDir = path.join(process.cwd(), 'bin');
const modelsDir = path.join(process.cwd(), 'models', 'tts');

async function downloadFile(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log(`[setup:tts] Downloading ${url}`);
    console.log(`[setup:tts] Saving to ${destPath}`);
    
    const file = require('fs').createWriteStream(destPath);
    
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode} ${response.statusMessage}`));
        return;
      }
      
      const total = parseInt(response.headers['content-length'] || '0', 10);
      let downloaded = 0;
      
      response.on('data', (chunk) => {
        downloaded += chunk.length;
        if (total > 0) {
          const percent = ((downloaded / total) * 100).toFixed(1);
          process.stdout.write(`\r[setup:tts] Progress: ${percent}%`);
        }
      });
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        console.log('\n[setup:tts] Download complete');
        resolve();
      });
      
      file.on('error', (err) => {
        require('fs').unlink(destPath, () => {});
        reject(err);
      });
    }).on('error', reject);
  });
}

async function extractArchive(archivePath: string, destDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log(`[setup:tts] Extracting ${archivePath} to ${destDir}`);
    
    let proc;
    if (archivePath.endsWith('.zip')) {
      proc = spawn('unzip', ['-o', archivePath, '-d', destDir]);
    } else {
      proc = spawn('tar', ['-xzf', archivePath, '-C', destDir]);
    }
    
    proc.on('close', (code) => {
      if (code === 0) {
        console.log('[setup:tts] Extraction complete');
        resolve();
      } else {
        reject(new Error(`Extraction failed with code ${code}`));
      }
    });
    
    proc.on('error', reject);
  });
}

async function makeExecutable(filePath: string): Promise<void> {
  if (process.platform !== 'win32') {
    await fs.chmod(filePath, 0o755);
  }
}

async function main(): Promise<void> {
  console.log('[setup:tts] Starting Piper TTS setup...');
  console.log(`[setup:tts] Platform: ${platform} ${arch}`);
  
  if (!piperAsset) {
    console.error('[setup:tts] Unsupported platform:', platform, arch);
    console.error('[setup:tts] Please install Piper manually from https://github.com/rhasspy/piper/releases');
    process.exit(1);
  }

  await fs.mkdir(binDir, { recursive: true });
  await fs.mkdir(modelsDir, { recursive: true });

  // Download Piper binary
  const piperUrl = `${PIPER_BASE_URL}/${piperAsset}`;
  const piperArchive = path.join(binDir, piperAsset);
  
  try {
    await downloadFile(piperUrl, piperArchive);
    await extractArchive(piperArchive, binDir);
    
    // Find and make piper executable
    const piperBinary = path.join(binDir, 'piper');
    await makeExecutable(piperBinary);
    console.log(`[setup:tts] Piper binary ready at ${piperBinary}`);
  } catch (e) {
    console.error('[setup:tts] Failed to download Piper:', e);
    process.exit(1);
  }

  // Download voice model
  const voicePath = path.join(modelsDir, 'en_US-lessac-medium.onnx');
  const voiceConfigPath = path.join(modelsDir, 'en_US-lessac-medium.onnx.json');
  
  try {
    await downloadFile(voiceUrl, voicePath);
    await downloadFile(voiceConfigUrl, voiceConfigPath);
    console.log(`[setup:tts] Voice model ready at ${voicePath}`);
  } catch (e) {
    console.error('[setup:tts] Failed to download voice model:', e);
    process.exit(1);
  }

  // Verify
  try {
    const proc = spawn(path.join(binDir, 'piper'), ['--help']);
    await new Promise((resolve, reject) => {
      proc.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Piper verification failed`));
      });
      proc.on('error', reject);
    });
    console.log('[setup:tts] ✅ Piper TTS verified and ready!');
  } catch (e) {
    console.warn('[setup:tts] Verification failed, but files downloaded:', e);
  }

  console.log('\n[setup:tts] Setup complete! You can now run: npm run generate');
}

main().catch(console.error);