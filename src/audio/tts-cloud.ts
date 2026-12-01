/**
 * andios v2 — Cloud TTS Engine (Fish Audio & ElevenLabs)
 * High-quality voice synthesis with voice cloning support
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import type { TTSConfig, FishAudioConfig, ElevenLabsConfig, TTSOptions, TTSResult, TTSVoice, Character, VoiceProfile } from '../types';
import { configManager } from '../core/config.js';

// ============================================================================
// Types
// ============================================================================

export interface CloudTTSOptions extends TTSOptions {
  voiceProfile?: VoiceProfile;
  referenceAudioPath?: string; // For voice cloning
  characterId?: string;
}

export interface CloudTTSResult extends TTSResult {
  captionEntry?: {
    startTime: number;
    endTime: number;
    text: string;
  };
}

// ============================================================================
// Fish Audio TTS Engine
// ============================================================================

export class FishAudioTTS {
  private config: FishAudioConfig;
  private voices: Map<string, TTSVoice> = new Map();
  private isReady: boolean = false;

  constructor(config: FishAudioConfig) {
    this.config = {
      baseUrl: 'https://api.fish.audio',
      latency: 'balanced',
      ...config
    };
  }

  async initialize(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error('Fish Audio API key is required');
    }

    try {
      // Fetch available voices
      await this.fetchVoices();
      this.isReady = true;
      console.log('[TTS] Fish Audio engine ready');
    } catch (e) {
      console.error('[TTS] Fish Audio initialization failed:', e);
      throw e;
    }
  }

  private async fetchVoices(): Promise<void> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v1/voices`, {
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.warn('[TTS] Could not fetch Fish Audio voices, using defaults');
        this.addDefaultVoices();
        return;
      }

      const data = await response.json();
      for (const voice of data.voices || []) {
        this.voices.set(voice.id, {
          id: voice.id,
          name: voice.title || voice.id,
          language: voice.language || 'en',
          quality: 'high',
          sampleRate: 44100,
          speakerCount: 1,
          engine: 'fish-audio',
          metadata: voice
        });
      }
    } catch (e) {
      console.warn('[TTS] Fish Audio voice fetch failed, using defaults:', e);
      this.addDefaultVoices();
    }
  }

  private addDefaultVoices(): void {
    const defaults = [
      { id: 'en-US-male-1', name: 'English Male 1', language: 'en-US' },
      { id: 'en-US-female-1', name: 'English Female 1', language: 'en-US' },
      { id: 'en-GB-male-1', name: 'British Male 1', language: 'en-GB' },
      { id: 'en-GB-female-1', name: 'British Female 1', language: 'en-GB' },
      { id: 'en-AU-male-1', name: 'Australian Male 1', language: 'en-AU' }
    ];

    for (const v of defaults) {
      this.voices.set(v.id, {
        ...v,
        quality: 'high',
        sampleRate: 44100,
        speakerCount: 1,
        engine: 'fish-audio'
      });
    }
  }

  async synthesize(options: CloudTTSOptions): Promise<CloudTTSResult> {
    if (!this.isReady) await this.initialize();

    const voiceId = options.voice || this.config.referenceId || 'en-US-male-1';
    const voice = this.voices.get(voiceId);

    if (!voice) {
      console.warn(`[TTS] Voice ${voiceId} not found, using default`);
    }

    const outputPath = options.outputPath || path.join(
      process.cwd(), 'output', 'audio', `tts_fish_${Date.now()}.wav`
    );

    await fs.mkdir(path.dirname(outputPath), { recursive: true });

    // Prepare request body
    const requestBody: Record<string, any> = {
      text: options.text,
      voice_id: voiceId,
      format: 'wav',
      sample_rate: options.sampleRate || 44100,
      speed: options.speed || 1.0,
      latency: this.config.latency
    };

    // Add reference audio for voice cloning if provided
    if (options.referenceAudioPath) {
      const audioData = await fs.readFile(options.referenceAudioPath);
      const base64Audio = audioData.toString('base64');
      requestBody.reference_audio = base64Audio;
    } else if (this.config.referenceId) {
      requestBody.reference_id = this.config.referenceId;
    }

    // Add voice profile settings if provided
    if (options.voiceProfile) {
      Object.assign(requestBody, {
        speed: options.voiceProfile.speed ?? requestBody.speed,
        pitch: options.voiceProfile.pitch
      });
    }

    const response = await fetch(`${this.config.baseUrl}/v1/tts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Fish Audio TTS failed: ${response.status} ${error}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(outputPath, buffer);

    // Estimate duration (rough: ~150 chars per second at normal speed)
    const duration = Math.max(0.5, (options.text.length / 150) / (options.speed || 1.0));

    return {
      audioPath: outputPath,
      duration,
      sampleRate: options.sampleRate || 44100
    };
  }

  async synthesizeBatch(texts: string[], voice?: string): Promise<CloudTTSResult[]> {
    const results: CloudTTSResult[] = [];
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
// ElevenLabs TTS Engine
// ============================================================================

export class ElevenLabsTTS {
  private config: ElevenLabsConfig;
  private voices: Map<string, TTSVoice> = new Map();
  private isReady: boolean = false;

  constructor(config: ElevenLabsConfig) {
    this.config = {
      modelId: 'eleven_multilingual_v2',
      stability: 0.5,
      similarityBoost: 0.75,
      style: 0.0,
      useSpeakerBoost: true,
      ...config
    };
  }

  async initialize(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error('ElevenLabs API key is required');
    }

    try {
      await this.fetchVoices();
      this.isReady = true;
      console.log('[TTS] ElevenLabs engine ready');
    } catch (e) {
      console.error('[TTS] ElevenLabs initialization failed:', e);
      throw e;
    }
  }

  private async fetchVoices(): Promise<void> {
    try {
      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': this.config.apiKey,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.warn('[TTS] Could not fetch ElevenLabs voices, using defaults');
        this.addDefaultVoices();
        return;
      }

      const data = await response.json();
      for (const voice of data.voices || []) {
        this.voices.set(voice.voice_id, {
          id: voice.voice_id,
          name: voice.name,
          language: 'multi',
          quality: 'high',
          sampleRate: 44100,
          speakerCount: 1,
          engine: 'elevenlabs',
          metadata: voice
        });
      }
    } catch (e) {
      console.warn('[TTS] ElevenLabs voice fetch failed, using defaults:', e);
      this.addDefaultVoices();
    }
  }

  private addDefaultVoices(): void {
    const defaults = [
      { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', language: 'en' },
      { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi', language: 'en' },
      { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella', language: 'en' },
      { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni', language: 'en' },
      { id: 'MF3mGyEYCl7XYWbV9V6O', name: 'Elli', language: 'en' },
      { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', language: 'en' },
      { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold', language: 'en' },
      { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', language: 'en' },
      { id: 'yoZ06aMxZJJ28mfd3POQ', name: 'Sam', language: 'en' }
    ];

    for (const v of defaults) {
      this.voices.set(v.id, {
        ...v,
        quality: 'high',
        sampleRate: 44100,
        speakerCount: 1,
        engine: 'elevenlabs'
      });
    }
  }

  async synthesize(options: CloudTTSOptions): Promise<CloudTTSResult> {
    if (!this.isReady) await this.initialize();

    const voiceId = options.voice || this.config.voiceId;
    const voice = this.voices.get(voiceId);

    if (!voice) {
      console.warn(`[TTS] Voice ${voiceId} not found, using default`);
    }

    const outputPath = options.outputPath || path.join(
      process.cwd(), 'output', 'audio', `tts_eleven_${Date.now()}.wav`
    );

    await fs.mkdir(path.dirname(outputPath), { recursive: true });

    const requestBody = {
      text: options.text,
      model_id: this.config.modelId,
      voice_settings: {
        stability: options.voiceProfile?.stability ?? this.config.stability,
        similarity_boost: options.voiceProfile?.similarityBoost ?? this.config.similarityBoost,
        style: options.voiceProfile?.style ?? this.config.style,
        use_speaker_boost: this.config.useSpeakerBoost
      }
    };

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': this.config.apiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/wav'
        },
        body: JSON.stringify(requestBody)
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`ElevenLabs TTS failed: ${response.status} ${error}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(outputPath, buffer);

    // Estimate duration
    const duration = Math.max(0.5, (options.text.length / 150) / (options.speed || 1.0));

    return {
      audioPath: outputPath,
      duration,
      sampleRate: options.sampleRate || 44100
    };
  }

  async synthesizeBatch(texts: string[], voice?: string): Promise<CloudTTSResult[]> {
    const results: CloudTTSResult[] = [];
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

  // Voice cloning - create a new voice from reference audio
  async createVoiceClone(name: string, audioFiles: string[], description?: string): Promise<string> {
    const formData = new FormData();
    formData.append('name', name);
    if (description) formData.append('description', description);

    for (const file of audioFiles) {
      const data = await fs.readFile(file);
      const blob = new Blob([data], { type: 'audio/wav' });
      formData.append('files', blob, path.basename(file));
    }

    const response = await fetch('https://api.elevenlabs.io/v1/voices/add', {
      method: 'POST',
      headers: {
        'xi-api-key': this.config.apiKey
      },
      body: formData
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Voice clone creation failed: ${response.status} ${error}`);
    }

    const result = await response.json();
    return result.voice_id;
  }
}

// ============================================================================
// Unified Cloud TTS Manager
// ============================================================================

export class CloudTTSManager {
  private fishAudio: FishAudioTTS | null = null;
  private elevenlabs: ElevenLabsTTS | null = null;
  private currentEngine: 'fish-audio' | 'elevenlabs' | 'web' | 'none' = 'none';
  private cache: Map<string, CloudTTSResult> = new Map();
  private captionIndex: number = 0;

  async initialize(engine?: 'fish-audio' | 'elevenlabs' | 'web'): Promise<void> {
    const cfg = configManager.get();
    const preferredEngine = engine || cfg?.audio?.tts?.engine || 'fish-audio';
    const ttsConfig = cfg?.audio?.tts;

    if (preferredEngine === 'fish-audio' && ttsConfig?.fishAudio?.apiKey) {
      try {
        this.fishAudio = new FishAudioTTS(ttsConfig.fishAudio);
        await this.fishAudio.initialize();
        this.currentEngine = 'fish-audio';
        console.log('[TTS] Fish Audio engine ready');
        return;
      } catch (e) {
        console.warn('[TTS] Fish Audio failed:', e);
      }
    }

    if (preferredEngine === 'elevenlabs' && ttsConfig?.elevenlabs?.apiKey) {
      try {
        this.elevenlabs = new ElevenLabsTTS(ttsConfig.elevenlabs);
        await this.elevenlabs.initialize();
        this.currentEngine = 'elevenlabs';
        console.log('[TTS] ElevenLabs engine ready');
        return;
      } catch (e) {
        console.warn('[TTS] ElevenLabs failed:', e);
      }
    }

    // Try fallback
    if (ttsConfig?.fishAudio?.apiKey && !this.fishAudio) {
      try {
        this.fishAudio = new FishAudioTTS(ttsConfig.fishAudio);
        await this.fishAudio.initialize();
        this.currentEngine = 'fish-audio';
        return;
      } catch {}
    }

    if (ttsConfig?.elevenlabs?.apiKey && !this.elevenlabs) {
      try {
        this.elevenlabs = new ElevenLabsTTS(ttsConfig.elevenlabs);
        await this.elevenlabs.initialize();
        this.currentEngine = 'elevenlabs';
        return;
      } catch {}
    }

    // Fallback to web speech
    if (typeof window !== 'undefined') {
      this.currentEngine = 'web';
      console.log('[TTS] Using Web Speech API fallback');
      return;
    }

    this.currentEngine = 'none';
    console.warn('[TTS] No TTS engine available. Provide Fish Audio or ElevenLabs API key.');
  }

  async synthesize(options: CloudTTSOptions): Promise<CloudTTSResult> {
    // Check cache
    const cacheKey = `${options.text}|${options.voice}|${options.speed}|${options.pitch}|${options.energy}|${options.referenceAudioPath}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    let result: CloudTTSResult;

    switch (this.currentEngine) {
      case 'fish-audio':
        if (!this.fishAudio) throw new Error('Fish Audio not initialized');
        result = await this.fishAudio.synthesize(options);
        break;
      case 'elevenlabs':
        if (!this.elevenlabs) throw new Error('ElevenLabs not initialized');
        result = await this.elevenlabs.synthesize(options);
        break;
      case 'web':
        result = await this.synthesizeWebSpeech(options);
        break;
      case 'none':
      default:
        console.warn('[TTS] No TTS engine available. Generating silent audio.');
        result = await this.generateSilentAudio(options);
        break;
    }

    // Add caption entry
    result.captionEntry = {
      startTime: 0, // Will be set by caller
      endTime: result.duration,
      text: options.text
    };

    this.cache.set(cacheKey, result);
    return result;
  }

  private async synthesizeWebSpeech(options: CloudTTSOptions): Promise<CloudTTSResult> {
    if (typeof window === 'undefined') {
      throw new Error('Web Speech API only available in browser');
    }

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(options.text);
      utterance.rate = options.speed || 1.0;
      utterance.pitch = options.pitch || 1.0;
      utterance.volume = options.energy || 1.0;

      const duration = Math.max(0.5, options.text.length * 0.08);

      utterance.onend = () => {
        resolve({
          audioPath: '', // Web Speech doesn't produce file
          duration,
          sampleRate: 22050
        });
      };
      utterance.onerror = reject;

      window.speechSynthesis.speak(utterance);
    });
  }

  private async generateSilentAudio(options: CloudTTSOptions): Promise<CloudTTSResult> {
    const sampleRate = options.sampleRate || 22050;
    const duration = Math.max(0.5, options.text.length * 0.08);
    const numSamples = Math.floor(sampleRate * duration);
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);

    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    const outputPath = options.outputPath || path.join(process.cwd(), 'output', 'audio', `tts_silent_${Date.now()}.wav`);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, buffer);

    return { audioPath: outputPath, duration, sampleRate };
  }

  async synthesizeForStory(
    dialogue: any[],
    characters: Character[],
    voiceProfiles?: Map<string, VoiceProfile>
  ): Promise<Map<string, CloudTTSResult>> {
    const results = new Map<string, CloudTTSResult>();
    let currentTime = 0;

    for (const line of dialogue) {
      if (line.audioCue === 'tts_main' || line.audioCue === 'tts') {
        const character = characters.find(c => c.id === line.characterId);
        const voiceProfile = character?.voiceProfile || voiceProfiles?.get(line.characterId);

        const result = await this.synthesize({
          text: line.line,
          voice: voiceProfile?.voiceId,
          speed: voiceProfile?.speed,
          pitch: voiceProfile?.pitch,
          referenceAudioPath: voiceProfile?.referenceAudioPath,
          outputPath: path.join(process.cwd(), 'output', 'audio', `tts_${line.id}.wav`),
          voiceProfile,
          characterId: line.characterId
        });

        // Set caption timing
        if (result.captionEntry) {
          result.captionEntry.startTime = currentTime;
          result.captionEntry.endTime = currentTime + result.duration;
        }

        results.set(line.id, result);
        currentTime += result.duration + 0.1; // Small gap between lines
      }
    }

    return results;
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

  getAvailableVoices(): TTSVoice[] {
    const voices: TTSVoice[] = [];
    if (this.fishAudio) voices.push(...this.fishAudio.getAvailableVoices());
    if (this.elevenlabs) voices.push(...this.elevenlabs.getAvailableVoices());
    return voices;
  }
}

// ============================================================================
// Singleton
// ============================================================================

export const cloudTTSManager = new CloudTTSManager();