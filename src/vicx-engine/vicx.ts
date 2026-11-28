/**
 * vicX — Lightweight Video Rendering Engine
 * Renders andios animations to MP4 using headless Chrome + FFmpeg
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { spawn } from 'child_process';
import { createHash } from 'crypto';

// Type definitions for Puppeteer (dynamic import)
interface PuppeteerBrowser {
  newPage(): Promise<PuppeteerPage>;
  close(): Promise<void>;
}

interface PuppeteerPage {
  setViewport(viewport: { width: number; height: number; deviceScaleFactor: number }): Promise<void>;
  goto(url: string, options: { waitUntil: string; timeout: number }): Promise<any>;
  waitForFunction(fn: string | Function, options: { timeout: number }): Promise<any>;
  evaluateHandle(fn: string | Function): Promise<any>;
  evaluate(fn: string | Function, ...args: any[]): Promise<any>;
  screenshot(options: { type: string; fullPage: boolean; clip?: { x: number; y: number; width: number; height: number } }): Promise<Buffer>;
  target(): { createCDPSession(): Promise<PuppeteerCDPSession> };
}

interface PuppeteerCDPSession {
  send(method: string, params?: any): Promise<any>;
}

interface PuppeteerModule {
  default: {
    launch(options: any): Promise<PuppeteerBrowser>;
  };
}

// Window extension for andiosDebug
declare global {
  interface Window {
    andiosDebug?: {
      scene: any;
      camera: any;
      renderer: any;
      characters: Map<string, any>;
      currentTime: number;
      DURATION: number;
      FPS: number;
      play: () => void;
      pause: () => void;
      stop: () => void;
      animate: () => void;
    };
  }
}

export interface VicXConfig {
  width: number;
  height: number;
  fps: number;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  outputDir: string;
  tempDir: string;
  ffmpegPath: string;
  chromiumPath?: string;
  headless: boolean;
  codec: 'h264' | 'h265' | 'vp9' | 'av1';
  crf: number;
  preset: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow' | 'slower' | 'veryslow';
  pixelFormat: 'yuv420p' | 'yuv422p' | 'yuv444p';
  threads: number;
  onProgress?: (progress: number) => void;
}

export interface RenderJob {
  id: string;
  animationUrl: string; // file:// URL or http://
  outputPath: string;
  duration: number;
  fps: number;
  width: number;
  height: number;
  config: Partial<VicXConfig>;
  status: 'pending' | 'capturing' | 'encoding' | 'completed' | 'failed';
  progress: number;
  framesCaptured: number;
  framesTotal: number;
  error?: string;
  startedAt?: number;
  completedAt?: number;
  onProgress?: (captured: number, total: number) => void;
}

export interface FrameCaptureOptions {
  url: string;
  outputDir: string;
  duration: number;
  fps: number;
  width: number;
  height: number;
  onProgress?: (captured: number, total: number) => void;
  onFrame?: (frameNumber: number, buffer: Buffer) => void;
}

// Default configuration
export const DEFAULT_VICX_CONFIG: VicXConfig = {
  width: 1920,
  height: 1080,
  fps: 60,
  quality: 'high',
  outputDir: './output/renders',
  tempDir: './tmp/vicx',
  ffmpegPath: 'ffmpeg',
  headless: true,
  codec: 'h264',
  crf: 18,
  preset: 'fast',
  pixelFormat: 'yuv420p',
  threads: 0 // 0 = auto
};

// ============================================================================
// vicX Engine Class
// ============================================================================

export class VicXEngine {
  private config: VicXConfig;
  private activeJobs: Map<string, RenderJob> = new Map();
  private puppeteer: any = null;

  constructor(config: Partial<VicXConfig> = {}) {
    this.config = { ...DEFAULT_VICX_CONFIG, ...config };
  }

  // Initialize engine (loads Puppeteer dynamically)
  async initialize(): Promise<void> {
    await fs.mkdir(this.config.tempDir, { recursive: true });
    await fs.mkdir(this.config.outputDir, { recursive: true });

    // Verify FFmpeg
    await this.verifyFFmpeg();

    // Dynamically import puppeteer to avoid bundling issues
    try {
      // @ts-ignore - dynamic import
      const puppeteerModule = await import('puppeteer-core');
      this.puppeteer = puppeteerModule.default;
      console.log('[vicX] Puppeteer loaded');
    } catch {
      // Fallback to puppeteer if puppeteer-core not available
      try {
        // @ts-ignore - dynamic import
        const puppeteerModule = await import('puppeteer');
        this.puppeteer = puppeteerModule.default;
        console.log('[vicX] Puppeteer (full) loaded');
      } catch (e) {
        console.warn('[vicX] Puppeteer not available, frame capture will use fallback');
      }
    }
  }

  private async verifyFFmpeg(): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn(this.config.ffmpegPath, ['-version'], { stdio: 'ignore' });
      proc.on('close', (code) => {
        if (code === 0) {
          console.log('[vicX] FFmpeg verified');
          resolve();
        } else {
          reject(new Error(`FFmpeg not found at ${this.config.ffmpegPath}`));
        }
      });
      proc.on('error', () => reject(new Error(`FFmpeg not found at ${this.config.ffmpegPath}`)));
    });
  }

  // Main render function
  async render(job: Omit<RenderJob, 'id' | 'status' | 'progress' | 'framesCaptured' | 'framesTotal' | 'startedAt' | 'completedAt'>): Promise<string> {
    const jobId = `render_${Date.now()}_${createHash('md5').update(job.animationUrl).digest('hex').slice(0, 8)}`;
    const onProgress = job.config?.onProgress;
    const renderJob: RenderJob = {
      ...job,
      id: jobId,
      status: 'pending',
      progress: 0,
      framesCaptured: 0,
      framesTotal: Math.ceil(job.duration * job.fps),
      config: { ...this.config, ...job.config },
      onProgress
    };

    this.activeJobs.set(jobId, renderJob);
    renderJob.startedAt = Date.now();

    try {
      console.log(`[vicX] Starting render job ${jobId}`);
      console.log(`[vicX]   URL: ${job.animationUrl}`);
      console.log(`[vicX]   Duration: ${job.duration}s @ ${job.fps} FPS = ${renderJob.framesTotal} frames`);
      console.log(`[vicX]   Output: ${job.outputPath}`);

      // Phase 1: Capture frames
      renderJob.status = 'capturing';
      this.activeJobs.set(jobId, renderJob);
      await this.captureFrames(renderJob);

      // Phase 2: Encode video
      renderJob.status = 'encoding';
      renderJob.progress = 50;
      this.activeJobs.set(jobId, renderJob);
      await this.encodeVideo(renderJob);

      // Complete
      renderJob.status = 'completed';
      renderJob.progress = 100;
      renderJob.completedAt = Date.now();
      this.activeJobs.set(jobId, renderJob);

      console.log(`[vicX] Render complete: ${job.outputPath}`);
      return job.outputPath;

    } catch (error) {
      renderJob.status = 'failed';
      renderJob.error = String(error);
      renderJob.completedAt = Date.now();
      this.activeJobs.set(jobId, renderJob);
      throw error;
    }
  }

  // Capture frames using headless Chrome
  private async captureFrames(job: RenderJob): Promise<void> {
    const { width, height, fps, duration, animationUrl, outputPath } = job;
    const totalFrames = job.framesTotal;
    const frameDir = path.join(this.config.tempDir, `frames_${job.id}`);
    await fs.mkdir(frameDir, { recursive: true });

    if (!this.puppeteer) {
      // Fallback: generate placeholder frames
      await this.generatePlaceholderFrames(frameDir, totalFrames, width, height, job);
      return;
    }

    // Launch browser
    const chromiumPath = job.config.chromiumPath || this.config.chromiumPath;
    const browser = await this.puppeteer.launch({
      headless: this.config.headless ? 'new' : false,
      executablePath: chromiumPath,
      args: [
        `--window-size=${width},${height}`,
        '--disable-gpu',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security',
        '--allow-file-access-from-files',
        '--autoplay-policy=no-user-gesture-required'
      ]
    });

    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    
    // Enable CDP for precise frame capture
    const client = await page.target().createCDPSession();
    await client.send('Animation.enable');
    await client.send('Page.enable');

    // Navigate to animation
    console.log(`[vicX] Loading animation...`);
    await page.goto(animationUrl, { waitUntil: 'networkidle0', timeout: 60000 });

    // Wait for animation to be ready
    await page.waitForFunction(() => {
      return typeof window !== 'undefined' && 
             (window.andiosDebug || document.querySelector('canvas'));
    }, { timeout: 30000 });

    // Get animation controls
    const animationControls = await page.evaluateHandle(() => {
      return window.andiosDebug || {
        scene: null,
        camera: null,
        renderer: null,
        characters: new Map(),
        currentTime: 0,
        DURATION: 30,
        FPS: 60,
        play: () => {},
        pause: () => {},
        stop: () => {}
      };
    });

    // Seek to start
    await page.evaluate(() => {
      if (window.andiosDebug) {
        window.andiosDebug.stop();
        window.andiosDebug.currentTime = 0;
      }
    });

    console.log(`[vicX] Capturing ${totalFrames} frames...`);
    const frameTime = 1000 / fps;
    let frameNumber = 0;

    // Capture loop
    for (let i = 0; i < totalFrames; i++) {
      const frameStart = Date.now();

      // Advance animation time
      await page.evaluate((time: number) => {
        if (window.andiosDebug) {
          window.andiosDebug.currentTime = time;
          window.andiosDebug.animate();
        }
      }, i * (1 / fps));

      // Wait for render
      await new Promise(r => setTimeout(r, 50));

      // Capture screenshot
      const buffer = await page.screenshot({
        type: 'png',
        fullPage: false,
        clip: { x: 0, y: 0, width, height }
      });

      // Save frame
      const framePath = path.join(frameDir, `frame_${String(i).padStart(6, '0')}.png`);
      await fs.writeFile(framePath, buffer);

      frameNumber++;
      job.framesCaptured = frameNumber;
      job.progress = Math.round((frameNumber / totalFrames) * 50);
      this.activeJobs.set(job.id, job);

      if (job.onProgress) job.onProgress(frameNumber, totalFrames);

      // Throttle to maintain consistent frame rate
      const elapsed = Date.now() - frameStart;
      if (elapsed < frameTime) {
        await new Promise(r => setTimeout(r, frameTime - elapsed));
      }
    }

    await browser.close();
    console.log(`[vicX] Captured ${frameNumber} frames to ${frameDir}`);
  }

  // Fallback: generate placeholder frames
  private async generatePlaceholderFrames(
    frameDir: string,
    totalFrames: number,
    width: number,
    height: number,
    job: RenderJob
  ): Promise<void> {
    console.log('[vicX] Generating placeholder frames (no Puppeteer)...');
    
    // Create a simple colored frame using FFmpeg
    for (let i = 0; i < totalFrames; i++) {
      const hue = (i / totalFrames) * 360;
      const framePath = path.join(frameDir, `frame_${String(i).padStart(6, '0')}.png`);
      
      // Use FFmpeg to generate solid color frame
      await new Promise<void>((resolve, reject) => {
        const proc = spawn(this.config.ffmpegPath, [
          '-y',
          '-f', 'lavfi',
          `-i`, `color=hsl(${hue},100%,50%):size=${width}x${height}:duration=1`,
          '-frames:v', '1',
          '-f', 'image2',
          framePath
        ], { stdio: 'ignore' });
        proc.on('close', () => resolve());
        proc.on('error', reject);
      });

      job.framesCaptured = i + 1;
      job.progress = Math.round(((i + 1) / totalFrames) * 50);
      this.activeJobs.set(job.id, job);
    }
  }

  // Encode frames to video using FFmpeg
  private async encodeVideo(job: RenderJob): Promise<void> {
    const { outputPath, fps, width, height, config } = job;
    const frameDir = path.join(this.config.tempDir, `frames_${job.id}`);
    const codecConfig = config || this.config;

    const codecMap: Record<string, string[]> = {
      h264: ['-c:v', 'libx264', '-profile:v', 'high', '-level', '4.2'],
      h265: ['-c:v', 'libx265', '-tag:v', 'hvc1'],
      vp9: ['-c:v', 'libvpx-vp9'],
      av1: ['-c:v', 'libaom-av1']
    };

    const codec = codecConfig.codec || 'h264';
    const codecArgs = codecMap[codec] || codecMap.h264;
    const crf = codecConfig.crf ?? 18;
    const preset = codecConfig.preset || 'fast';
    const pixelFormat = codecConfig.pixelFormat || 'yuv420p';
    const threads = codecConfig.threads ?? 0;
    const args: string[] = [
      '-y',
      '-framerate', String(fps),
      '-i', path.join(frameDir, 'frame_%06d.png'),
      ...codecArgs,
      '-crf', String(crf),
      '-preset', preset,
      '-pix_fmt', pixelFormat,
      '-vf', `scale=${width}:${height}:flags=lanczos`,
      '-movflags', '+faststart',
      '-threads', String(threads),
      outputPath
    ];

    console.log(`[vicX] Encoding video with ${codec}...`);
    
    return new Promise((resolve, reject) => {
      const proc = spawn(this.config.ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] }) as any;
      
      let stderr = '';
      proc.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
        // Parse progress
        const match = stderr.match(/frame=\s*(\d+)/);
        if (match && job.framesTotal) {
          const frame = parseInt(match[1], 10);
          job.progress = 50 + Math.round((frame / job.framesTotal) * 50);
          this.activeJobs.set(job.id, job);
        }
      });

      proc.on('close', async (code: number | null) => {
        if (code === 0) {
          console.log(`[vicX] Video encoded: ${outputPath}`);
          // Cleanup frames
          await this.cleanupFrames(frameDir);
          resolve();
        } else {
          reject(new Error(`FFmpeg failed (${code}): ${stderr}`));
        }
      });

      proc.on('error', (err: Error) => reject(new Error(`FFmpeg spawn error: ${err.message}`)));
    });
  }

  private async cleanupFrames(frameDir: string): Promise<void> {
    try {
      const files = await fs.readdir(frameDir);
      await Promise.all(files.map(f => fs.unlink(path.join(frameDir, f))));
      await fs.rmdir(frameDir);
    } catch {}
  }

  // Get job status
  getJob(jobId: string): RenderJob | undefined {
    return this.activeJobs.get(jobId);
  }

  getAllJobs(): RenderJob[] {
    return Array.from(this.activeJobs.values());
  }

  // Cancel job
  async cancelJob(jobId: string): Promise<boolean> {
    const job = this.activeJobs.get(jobId);
    if (!job) return false;
    
    job.status = 'failed';
    job.error = 'Cancelled by user';
    this.activeJobs.set(jobId, job);
    return true;
  }

  // Cleanup temp files
  async cleanup(): Promise<void> {
    try {
      const entries = await fs.readdir(this.config.tempDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('frames_') || entry.name.startsWith('render_')) {
          await fs.rm(path.join(this.config.tempDir, entry.name), { recursive: true, force: true });
        }
      }
    } catch {}
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

let defaultEngine: VicXEngine | null = null;

export async function getVicXEngine(config?: Partial<VicXConfig>): Promise<VicXEngine> {
  if (!defaultEngine) {
    defaultEngine = new VicXEngine(config);
    await defaultEngine.initialize();
  }
  return defaultEngine;
}

export async function renderAnimation(
  animationUrl: string,
  outputPath: string,
  options: {
    duration: number;
    fps?: number;
    width?: number;
    height?: number;
    quality?: 'low' | 'medium' | 'high' | 'ultra';
    onProgress?: (progress: number) => void;
  }
): Promise<string> {
  const engine = await getVicXEngine();
  return engine.render({
    animationUrl,
    outputPath,
    duration: options.duration,
    fps: options.fps || 60,
    width: options.width || 1920,
    height: options.height || 1080,
    config: { quality: options.quality, onProgress: options.onProgress }
  });
}

// ============================================================================
// CLI Entry Point
// ============================================================================

export async function vicxCLI(args: string[]): Promise<void> {
  const parseArgs = (argv: string[]) => {
    const result: Record<string, any> = { _: [] };
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      if (arg.startsWith('--')) {
        const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase()); // kebab-case to camelCase
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          result[key] = isNaN(Number(next)) ? next : Number(next);
          i++;
        } else {
          result[key] = true;
        }
      } else {
        result._.push(arg);
      }
    }
    return result;
  };

  const parsed = parseArgs(args);

  if (parsed._.length < 2 || parsed.help) {
    console.log(`
vicX — Lightweight Video Rendering Engine

Usage:
  vicx render <animation-url> <output.mp4> [options]

Options:
  --duration <seconds>     Animation duration (default: 30)
  --fps <number>           Frame rate (default: 60)
  --width <pixels>         Width (default: 1920)
  --height <pixels>        Height (default: 1080)
  --quality <low|medium|high|ultra>  Quality preset (default: high)
  --codec <h264|h265|vp9|av1>        Video codec (default: h264)
  --crf <number>           Constant Rate Factor 0-51 (default: 18)
  --preset <name>          FFmpeg preset (default: fast)
  --headless               Run headless (default: true)
  --temp-dir <path>        Temp directory (default: ./tmp/vicx)
  --chromium-path <path>   Path to Chromium/Chrome executable
  --help                   Show this help

Examples:
  vicx render file:///path/to/preview.html output.mp4 --duration 45
  vicx render http://localhost:3456 output.mp4 --duration 60 --quality ultra
  vicx render file:///path/to/preview.html output.mp4 --chromium-path /usr/bin/chromium
`);
    return;
  }

  const command = parsed._[0];
  if (command !== 'render') {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }

  const animationUrl = parsed._[1];
  const outputPath = path.resolve(parsed._[2] || 'output.mp4');

  const engine = await getVicXEngine({
    quality: parsed.quality,
    codec: parsed.codec,
    crf: parsed.crf,
    preset: parsed.preset,
    headless: parsed.headless !== false,
    ...(parsed.tempDir && { tempDir: parsed.tempDir }),
    ...(parsed.chromiumPath && { chromiumPath: parsed.chromiumPath })
  });

  try {
    await engine.render({
      animationUrl,
      outputPath,
      duration: parsed.duration || 30,
      fps: parsed.fps || 60,
      width: parsed.width || 1920,
      height: parsed.height || 1080,
      config: {
        quality: parsed.quality,
        codec: parsed.codec,
        crf: parsed.crf,
        preset: parsed.preset,
        headless: parsed.headless !== false,
        ...(parsed.tempDir && { tempDir: parsed.tempDir }),
        ...(parsed.chromiumPath && { chromiumPath: parsed.chromiumPath }),
        onProgress: (p: number) => {
          process.stdout.write(`\r[vicX] Progress: ${p}%`);
        }
      }
    });
    console.log('\n[vicX] Done!');
  } catch (error) {
    console.error('\n[vicX] Render failed:', error);
    process.exit(1);
  }
}

// Auto-run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  vicxCLI(process.argv.slice(2)).catch(console.error);
}