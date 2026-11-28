/**
 * andios v2 — Local TTS Engine (Piper)
 * Lightweight, fast, offline TTS with ElevenLabs-like quality
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { spawn, ChildProcess } from 'child_process';
import type { TTSConfig } from '../types';
import { configManager } from '../core/config.js';

// ============================================================================
// Types
// ============================================================================

export interface TTSVoice {
  id: string;
  name: string;
  language: string;
  quality: 'low' | 'medium' | 'high';
  sampleRate: number;
  speakerCount: number;
  path: string;
  configPath: string;
}

export interface TTSOptions {
  text: string;
  voice?: string;
  speed?: number;
  pitch?: number;
  energy?: number;
  outputPath?: string;
  speakerId?: number;
}

export interface TTSResult {
  audioPath: string;
  duration: number;
  sampleRate: number;
  phonemes?: Phoneme[];
}

export interface Phoneme {
  symbol: string;
  start: number;
  end: number;
}

// ============================================================================
// Piper TTS Engine
// ============================================================================

export class PiperTTS {
  private config: TTSConfig;
  private voices: Map<string, TTSVoice> = new Map();
  private piperPath: string | null;
  private modelsDir: string;
  private isReady: boolean = false;

  constructor(config?: Partial<TTSConfig>) {
    const cfg = configManager.get();
    const defaultTts: TTSConfig = {
      engine: 'piper',
      voice: 'en_US-lessac-medium',
      speed: 1.15,
      pitch: 1.1,
      energy: 1.2,
      sampleRate: 22050
    };
    this.config = { ...defaultTts, ...cfg?.audio?.tts, ...config };
    this.piperPath = this.findPiperBinary();
    this.modelsDir = path.join(process.cwd(), 'models', 'tts');
  }

  async initialize(): Promise<void> {
    if (!this.piperPath) {
      throw new Error('Piper binary not found. Please install Piper or use a different TTS engine.');
    }
    
    await this.ensureModelsDir();
    await this.discoverVoices();
    
    if (this.voices.size === 0) {
      throw new Error('No Piper voices found. Please download voice models.');
    }
    
    this.isReady = true;
  }

  private findPiperBinary(): string | null {
    // Check common locations
    const candidates = [
      path.join(process.cwd(), 'bin', 'piper'),
      path.join(process.cwd(), 'node_modules', '.bin', 'piper'),
      '/usr/local/bin/piper',
      '/opt/homebrew/bin/piper',
      'C:\\piper\\piper.exe'
    ];

    for (const candidate of candidates) {
      try {
        // Check if file exists and is executable
        require('fs').accessSync(candidate, require('fs').constants.X_OK);
        return candidate;
      } catch {}
    }
    
    // Check PATH
    try {
      require('fs').accessSync('piper', require('fs').constants.X_OK);
      return 'piper';
    } catch {}
    
    return null;
  }

  private async ensureModelsDir(): Promise<void> {
    await fs.mkdir(this.modelsDir, { recursive: true });
  }

  private async discoverVoices(): Promise<void> {
    try {
      const files = await fs.readdir(this.modelsDir);
      const onnxFiles = files.filter(f => f.endsWith('.onnx'));
      
      for (const file of onnxFiles) {
        const voiceId = file.replace('.onnx', '');
        const configFile = voiceId + '.onnx.json';
        
        let voice: TTSVoice = {
          id: voiceId,
          name: voiceId,
          language: 'en_US',
          quality: 'medium',
          sampleRate: 22050,
          speakerCount: 1,
          path: path.join(this.modelsDir, file),
          configPath: path.join(this.modelsDir, configFile)
        };

        // Try to load config
        try {
          const configContent = await fs.readFile(voice.configPath, 'utf-8');
          const config = JSON.parse(configContent);
          voice = { ...voice, ...config.inference || {}, name: config.model?.name || voiceId };
        } catch {}

        this.voices.set(voiceId, voice);
      }
    } catch {}
  }

  private async downloadDefaultVoice(): Promise<void> {
    const defaultVoice = this.config.voice || 'en_US-lessac-medium';
    
    if (this.voices.has(defaultVoice)) return;

    // In production, would download from GitHub releases
    // For now, create a placeholder
    console.log(`[TTS] Default voice ${defaultVoice} not found. Please download from https://github.com/rhasspy/piper/releases`);
  }

  async synthesize(options: TTSOptions): Promise<TTSResult> {
    if (!this.isReady) await this.initialize();

    const voiceId = options.voice || this.config.voice;
    const voice = this.voices.get(voiceId);
    
    if (!voice) {
      throw new Error(`Voice ${voiceId} not found. Available: ${Array.from(this.voices.keys()).join(', ')}`);
    }

    const outputPath = options.outputPath || path.join(
      process.cwd(), 'output', 'audio', `tts_${Date.now()}.wav`
    );
    
    await fs.mkdir(path.dirname(outputPath), { recursive: true });

    // Build piper command
    const args = [
      '--model', voice.path,
      '--config', voice.configPath,
      '--output_file', outputPath,
      '--length_scale', String(1 / (options.speed || this.config.speed)),
      '--noise_scale', String(0.667 / (options.energy || this.config.energy)),
      '--noise_w', '0.8'
    ];

    if (options.speakerId !== undefined && voice.speakerCount > 1) {
      args.push('--speaker', String(options.speakerId));
    }

    // Run piper
    await this.runPiper(args, options.text);

    // Get duration
    const duration = await this.getAudioDuration(outputPath);

    return {
      audioPath: outputPath,
      duration,
      sampleRate: voice.sampleRate
    };
  }

  private runPiper(args: string[], text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const piperPath = this.piperPath!; // Asserted non-null after initialize()
      const proc = spawn(piperPath, args, {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      proc.stdin!.write(text);
      proc.stdin!.end();

      let stderr = '';
      proc.stderr!.on('data', (data: Buffer) => stderr += data.toString());

      proc.on('close', (code: number | null) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Piper failed (${code}): ${stderr}`));
        }
      });

      proc.on('error', (err: Error) => {
        reject(new Error(`Failed to start Piper: ${err.message}`));
      });
    });
  }

  private async getAudioDuration(audioPath: string): Promise<number> {
    // Use ffprobe or similar
    try {
      const { execFile } = await import('child_process');
      return new Promise((resolve, reject) => {
        execFile('ffprobe', [
          '-v', 'error',
          '-show_entries', 'format=duration',
          '-of', 'default=noprint_wrappers=1:nokey=1',
          audioPath
        ], (err, stdout) => {
          if (err) resolve(1); // Fallback
          else resolve(parseFloat(stdout.trim()) || 1);
        });
      });
    } catch {
      return 1; // Fallback
    }
  }

  async synthesizeBatch(texts: string[], voice?: string): Promise<TTSResult[]> {
    const results: TTSResult[] = [];
    for (const text of texts) {
      results.push(await this.synthesize({ text, voice }));
    }
    return results;
  }

  getAvailableVoices(): TTSVoice[] {
    return Array.from(this.voices.values());
  }

  getVoice(voiceId: string): TTSVoice | undefined {
    return this.voices.get(voiceId);
  }
}

// ============================================================================
// Web Speech API Fallback (Browser)
// ============================================================================

export class WebSpeechTTS {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.synth = window.speechSynthesis;
      this.loadVoices();
    }
  }

  private loadVoices(): void {
    this.voices = this.synth!.getVoices();
    if (this.voices.length === 0) {
      this.synth!.onvoiceschanged = () => {
        this.voices = this.synth!.getVoices();
      };
    }
  }

  private findBestVoice(): SpeechSynthesisVoice | null {
    // Prefer male, energetic voices
    const prefs = [
      { gender: 'male', lang: 'en-US' },
      { gender: 'male', lang: 'en-GB' },
      { lang: 'en-US' },
      { lang: 'en' }
    ];

    for (const pref of prefs) {
      const voice = this.voices.find(v => 
        (pref.gender ? v.name.toLowerCase().includes(pref.gender) : true) &&
        v.lang.startsWith(pref.lang)
      );
      if (voice) return voice;
    }
    return this.voices[0] || null;
  }

  async synthesize(options: TTSOptions): Promise<TTSResult> {
    if (!this.synth) throw new Error('Web Speech API not available');

    const voice = this.findBestVoice();
    if (!voice) throw new Error('No voices available');

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(options.text);
      utterance.voice = voice;
      utterance.rate = options.speed || 1.15;
      utterance.pitch = options.pitch || 1.1;
      utterance.volume = options.energy || 1.2;

      // Can't easily get audio file from Web Speech API
      // This is mainly for preview
      utterance.onend = () => {
        resolve({
          audioPath: '', // Would need MediaRecorder for actual file
          duration: 1,
          sampleRate: 22050
        });
      };
      utterance.onerror = reject;

      this.synth!.speak(utterance);
    });
  }

  speak(text: string, options?: Partial<TTSOptions>): void {
    if (!this.synth) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = this.findBestVoice();
    utterance.rate = options?.speed || 1.15;
    utterance.pitch = options?.pitch || 1.1;
    this.synth.speak(utterance);
  }
}

// ============================================================================
// Unified TTS Manager
// ============================================================================

export class TTSManager {
  private piper: PiperTTS | null = null;
  private webSpeech: WebSpeechTTS | null = null;
  private currentEngine: 'piper' | 'web' | 'none' = 'none';
  private cache: Map<string, TTSResult> = new Map();

  async initialize(engine?: 'piper' | 'web'): Promise<void> {
    const cfg = configManager.get();
    const preferredEngine = engine || cfg?.audio?.tts?.engine || 'piper';

    if (preferredEngine === 'piper') {
      try {
        this.piper = new PiperTTS();
        await this.piper.initialize();
        this.currentEngine = 'piper';
        console.log('[TTS] Piper engine ready');
        return;
      } catch (e) {
        console.warn('[TTS] Piper failed, falling back:', e);
      }
    }

    if (typeof window !== 'undefined') {
      this.webSpeech = new WebSpeechTTS();
      this.currentEngine = 'web';
      console.log('[TTS] Web Speech API ready');
      return;
    }

    this.currentEngine = 'none';
    console.warn('[TTS] No TTS engine available');
  }

  async synthesize(options: TTSOptions): Promise<TTSResult> {
    // Check cache
    const cacheKey = `${options.text}|${options.voice}|${options.speed}|${options.pitch}|${options.energy}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    let result: TTSResult;

    switch (this.currentEngine) {
      case 'piper':
        if (!this.piper) throw new Error('Piper not initialized');
        result = await this.piper.synthesize(options);
        break;
      case 'web':
        if (!this.webSpeech) throw new Error('Web Speech not initialized');
        result = await this.webSpeech.synthesize(options);
        break;
      case 'none':
      default:
        console.warn('[TTS] No TTS engine available (run `npm run setup:tts` to install Piper). Generating silent audio.');
        result = await this.generateSilentAudio(options);
        break;
    }

    this.cache.set(cacheKey, result);
    return result;
  }

  async synthesizeForStory(dialogue: any[], voice?: string): Promise<Map<string, TTSResult>> {
    const results = new Map<string, TTSResult>();
    
    for (const line of dialogue) {
      if (line.audioCue === 'tts_main' || line.audioCue === 'tts') {
        const result = await this.synthesize({
          text: line.line,
          voice,
          outputPath: path.join(process.cwd(), 'output', 'audio', `tts_${line.id}.wav`)
        });
        results.set(line.id, result);
      }
    }

    return results;
  }

  private async generateSilentAudio(options: TTSOptions): Promise<TTSResult> {
    // Generate a minimal WAV file with silence
    const cfg = configManager.get();
    const sampleRate = cfg?.audio?.tts?.sampleRate || 22050;
    const duration = Math.max(0.5, options.text.length * 0.08); // Estimate duration
    const numSamples = Math.floor(sampleRate * duration);
    
    // Create minimal WAV header (44 bytes) + silence data
    const dataSize = numSamples * 2; // 16-bit mono
    const buffer = Buffer.alloc(44 + dataSize);
    
    // RIFF header
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); // PCM format chunk size
    buffer.writeUInt16LE(1, 20); // Audio format (1 = PCM)
    buffer.writeUInt16LE(1, 22); // Channels (1 = mono)
    buffer.writeUInt32LE(sampleRate, 24); // Sample rate
    buffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate
    buffer.writeUInt16LE(2, 32); // Block align
    buffer.writeUInt16LE(16, 34); // Bits per sample
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);
    // Rest is silence (zeros)
    
    const outputPath = options.outputPath || path.join(process.cwd(), 'output', 'audio', `tts_silent_${Date.now()}.wav`);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, buffer);
    
    return { audioPath: outputPath, duration, sampleRate };
  }

  getEngine(): string {
    return this.currentEngine;
  }

  isReady(): boolean {
    return this.currentEngine !== 'none';
  }

  clearCache(): void {
    this.cache.clear();
  }
}

// ============================================================================
// Singleton
// ============================================================================

export const ttsManager = new TTSManager();