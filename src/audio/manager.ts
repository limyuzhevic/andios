/**
 * andios v2 — Audio Manager
 * Handles TTS (Fish Audio / ElevenLabs), SFX, BGM with precise 60 FPS synchronization
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { AudioContext, AudioBuffer, AudioBufferSourceNode, GainNode } from 'web-audio-api';
import type { LoadedAssets, AudioTrack, Character, VoiceProfile, CloudTTSOptions, CloudTTSResult } from '../types';
import { cloudTTSManager } from './tts-cloud.js';
import { CaptionGenerator } from './captions.js';
import { configManager } from '../core/config.js';

// ============================================================================
// Types
// ============================================================================

export interface AudioConfig {
  masterVolume: number;
  ttsVolume: number;
  sfxVolume: number;
  bgmVolume: number;
  sampleRate: number;
}

export interface QueuedAudio {
  id: string;
  type: 'tts' | 'sfx' | 'bgm';
  buffer: AudioBuffer;
  startTime: number; // In timeline seconds
  playAt: number; // In audio context time
  volume: number;
  loop: boolean;
  characterId?: string;
}

export interface AudioEvent {
  time: number;
  type: 'tts' | 'sfx' | 'bgm_start' | 'bgm_stop';
  payload: any;
}

// ============================================================================
// Audio Manager
// ============================================================================

export class AudioManager {
  private context: AudioContext | null = null;
  private assets: LoadedAssets['audio'] | null = null;
  private config: AudioConfig;
  private buffers: Map<string, AudioBuffer> = new Map();
  private gainNodes: Map<string, GainNode> = new Map();
  private queue: QueuedAudio[] = [];
  private playingSources: Map<string, AudioBufferSourceNode> = new Map();
  private bgmSource: AudioBufferSourceNode | null = null;
  private isInitialized: boolean = false;
  private currentTimelineTime: number = 0;
  private scheduledEvents: AudioEvent[] = [];
  private captionGenerator: CaptionGenerator;

  constructor() {
    const cfg = configManager.get();
    this.config = {
      masterVolume: cfg?.audio?.masterVolume ?? 1.0,
      ttsVolume: 1.0,
      sfxVolume: cfg?.audio?.sfx?.volume ?? 0.7,
      bgmVolume: cfg?.audio?.bgm?.volume ?? 0.2,
      sampleRate: cfg?.audio?.tts?.sampleRate ?? 44100
    };
    this.captionGenerator = new CaptionGenerator();
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Initialize cloud TTS
    await cloudTTSManager.initialize();

    // Create audio context
    this.context = new AudioContext({
      sampleRate: this.config.sampleRate
    });

    // Create gain nodes for each channel
    this.gainNodes.set('master', this.context.createGain());
    this.gainNodes.set('tts', this.context.createGain());
    this.gainNodes.set('sfx', this.context.createGain());
    this.gainNodes.set('bgm', this.context.createGain());

    // Connect chain: channel -> master -> destination
    this.gainNodes.get('master')!.connect(this.context.destination);
    this.gainNodes.get('tts')!.connect(this.gainNodes.get('master')!);
    this.gainNodes.get('sfx')!.connect(this.gainNodes.get('master')!);
    this.gainNodes.get('bgm')!.connect(this.gainNodes.get('master')!);

    this.updateVolumes();
    this.isInitialized = true;

    // Resume context (required by browser policy)
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
  }

  async loadAssets(assets: LoadedAssets['audio']): Promise<void> {
    this.assets = assets;

    // Load SFX
    for (const sfx of assets.sfx) {
      await this.loadBuffer(`sfx_${sfx.id}`, path.join('set', 'audio', sfx.file));
    }

    // Load BGM
    for (const bgm of assets.bgm) {
      await this.loadBuffer(`bgm_${bgm.id}`, path.join('set', 'audio', bgm.file));
    }

    // TTS will be generated on-demand
  }

  private async loadBuffer(id: string, filePath: string): Promise<void> {
    try {
      const fullPath = path.join(process.cwd(), filePath);
      const data = await fs.readFile(fullPath);
      const buffer = await this.decodeAudioData(data);
      this.buffers.set(id, buffer);
    } catch (e) {
      console.warn(`[Audio] Failed to load ${filePath}:`, e);
    }
  }

  private async decodeAudioData(data: Buffer): Promise<AudioBuffer> {
    return new Promise((resolve, reject) => {
      const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
      this.context!.decodeAudioData(arrayBuffer, resolve, reject);
    });
  }

  // ============================================================================
  // TTS Integration (Cloud)
  // ============================================================================

  async queueTTS(
    text: string, 
    characterId: string, 
    timestamp: number, 
    options?: { 
      voiceProfile?: VoiceProfile;
      referenceAudioPath?: string;
      speed?: number;
      pitch?: number;
    }
  ): Promise<void> {
    const result = await cloudTTSManager.synthesize({
      text,
      voice: options?.voiceProfile?.voiceId,
      speed: options?.speed,
      pitch: options?.pitch,
      referenceAudioPath: options?.referenceAudioPath,
      outputPath: path.join(process.cwd(), 'output', 'audio', `tts_${characterId}_${timestamp}.wav`),
      voiceProfile: options?.voiceProfile,
      characterId
    });

    const buffer = await this.loadAudioFile(result.audioPath);
    const bufferId = `tts_${characterId}_${timestamp}`;
    this.buffers.set(bufferId, buffer);

    // Add to caption generator
    if (result.captionEntry) {
      this.captionGenerator.addEntry({
        startTime: timestamp,
        endTime: timestamp + result.duration,
        text,
        characterId
      });
    }

    this.queueAudio({
      id: bufferId,
      type: 'tts',
      buffer,
      startTime: timestamp,
      playAt: 0,
      volume: this.config.ttsVolume,
      loop: false,
      characterId
    });
  }

  async queueTTSForDialogue(
    dialogue: any[],
    characters: Character[]
  ): Promise<void> {
    const voiceProfiles = new Map<string, VoiceProfile>();
    for (const char of characters) {
      if (char.voiceProfile) {
        voiceProfiles.set(char.id, char.voiceProfile);
      }
    }

    const results = await cloudTTSManager.synthesizeForStory(dialogue, characters, voiceProfiles);

    for (const [lineId, result] of results) {
      const line = dialogue.find(l => l.id === lineId);
      if (!line) continue;

      const buffer = await this.loadAudioFile(result.audioPath);
      const bufferId = `tts_${lineId}`;
      this.buffers.set(bufferId, buffer);

      // Add to caption generator
      if (result.captionEntry) {
        this.captionGenerator.addEntry({
          startTime: result.captionEntry.startTime,
          endTime: result.captionEntry.endTime,
          text: result.captionEntry.text,
          characterId: line.characterId
        });
      }

      this.queueAudio({
        id: bufferId,
        type: 'tts',
        buffer,
        startTime: line.timestamp,
        playAt: 0,
        volume: this.config.ttsVolume,
        loop: false,
        characterId: line.characterId
      });
    }
  }

  private async loadAudioFile(filePath: string): Promise<AudioBuffer> {
    const data = await fs.readFile(filePath);
    return this.decodeAudioData(data);
  }

  // ============================================================================
  // Caption Generation
  // ============================================================================

  getCaptionGenerator(): CaptionGenerator {
    return this.captionGenerator;
  }

  async generateCaptions(outputDir: string, baseName: string = 'captions') {
    return this.captionGenerator.saveAll(outputDir, baseName);
  }

  getCaptionSRT(): string {
    return this.captionGenerator.generateSRT();
  }

  getCaptionVTT(): string {
    return this.captionGenerator.generateVTT();
  }

  getCaptionJSON(): string {
    return this.captionGenerator.generateJSON();
  }

  // ============================================================================
  // Playback Control
  // ============================================================================

  queueAudio(audio: QueuedAudio): void {
    this.queue.push(audio);
    this.queue.sort((a, b) => a.startTime - b.startTime);
  }

  playSFX(sfxId: string, timestamp: number = 0, volume?: number): void {
    const buffer = this.buffers.get(`sfx_${sfxId}`);
    if (!buffer) {
      console.warn(`[Audio] SFX not found: ${sfxId}`);
      return;
    }

    this.queueAudio({
      id: `sfx_${sfxId}_${Date.now()}`,
      type: 'sfx',
      buffer,
      startTime: timestamp,
      playAt: 0,
      volume: volume ?? this.config.sfxVolume,
      loop: false
    });
  }

  startBGM(bgmId: string): void {
    const buffer = this.buffers.get(`bgm_${bgmId}`);
    if (!buffer) {
      console.warn(`[Audio] BGM not found: ${bgmId}`);
      return;
    }

    this.stopBGM();

    this.bgmSource = this.context!.createBufferSource();
    this.bgmSource.buffer = buffer;
    this.bgmSource.loop = true;

    const gain = this.context!.createGain();
    gain.gain.value = this.config.bgmVolume;
    gain.connect(this.gainNodes.get('bgm')!);

    this.bgmSource.connect(gain);
    this.bgmSource.start(this.context!.currentTime);
  }

  stopBGM(): void {
    if (this.bgmSource) {
      this.bgmSource.stop();
      this.bgmSource.disconnect();
      this.bgmSource = null;
    }
  }

  // ============================================================================
  // Timeline Synchronization
  // ============================================================================

  update(timelineTime: number): void {
    this.currentTimelineTime = timelineTime;

    // Process queued audio
    this.processQueue();

    // Update scheduled events
    this.processEvents();
  }

  private processQueue(): void {
    if (!this.context) return;

    const now = this.context.currentTime;
    const latency = 0.05; // 50ms lookahead

    for (let i = this.queue.length - 1; i >= 0; i--) {
      const audio = this.queue[i];
      const playAt = now + (audio.startTime - this.currentTimelineTime) + latency;

      if (playAt <= now + latency) {
        // Time to play
        this.playBuffer(audio, playAt);
        this.queue.splice(i, 1);
      }
    }
  }

  private playBuffer(audio: QueuedAudio, playAt: number): void {
    if (!this.context) return;

    const source = this.context.createBufferSource();
    source.buffer = audio.buffer;
    source.loop = audio.loop;

    const gain = this.context.createGain();
    gain.gain.value = audio.volume;
    
    // Connect to appropriate channel
    const channelGain = this.gainNodes.get(audio.type) || this.gainNodes.get('master')!;
    gain.connect(channelGain);
    source.connect(gain);

    source.start(playAt);

    const key = `${audio.type}_${audio.id}`;
    this.playingSources.set(key, source);

    // Clean up when ended
    source.onended = () => {
      this.playingSources.delete(key);
      gain.disconnect();
      source.disconnect();
    };
  }

  private processEvents(): void {
    this.scheduledEvents = this.scheduledEvents.filter(e => {
      if (e.time <= this.currentTimelineTime) {
        this.handleEvent(e);
        return false;
      }
      return true;
    });
  }

  private handleEvent(event: AudioEvent): void {
    switch (event.type) {
      case 'sfx':
        this.playSFX(event.payload.sfxId, event.time, event.payload.volume);
        break;
      case 'bgm_start':
        this.startBGM(event.payload.bgmId);
        break;
      case 'bgm_stop':
        this.stopBGM();
        break;
    }
  }

  scheduleEvent(event: AudioEvent): void {
    this.scheduledEvents.push(event);
    this.scheduledEvents.sort((a, b) => a.time - b.time);
  }

  // ============================================================================
  // Volume Control
  // ============================================================================

  setVolume(channel: 'master' | 'tts' | 'sfx' | 'bgm', volume: number): void {
    const gain = this.gainNodes.get(channel);
    if (gain) {
      gain.gain.value = Math.max(0, Math.min(1, volume));
      this.config[`${channel}Volume` as keyof AudioConfig] = volume;
    }
  }

  private updateVolumes(): void {
    this.setVolume('master', this.config.masterVolume);
    this.setVolume('tts', this.config.ttsVolume);
    this.setVolume('sfx', this.config.sfxVolume);
    this.setVolume('bgm', this.config.bgmVolume);
  }

  // ============================================================================
  // Cleanup
  // ============================================================================

  stopAll(): void {
    this.playingSources.forEach(source => {
      try { source.stop(); } catch {}
    });
    this.playingSources.clear();
    this.queue = [];
    this.stopBGM();
  }

  dispose(): void {
    this.stopAll();
    if (this.context) {
      this.context.close();
      this.context = null;
    }
    this.isInitialized = false;
  }

  // ============================================================================
  // Getters
  // ============================================================================

  getContext(): AudioContext | null {
    return this.context;
  }

  getCurrentTime(): number {
    return this.context?.currentTime ?? 0;
  }

  getQueuedCount(): number {
    return this.queue.length;
  }

  getPlayingCount(): number {
    return this.playingSources.size;
  }

  getTTS_engine(): string {
    return cloudTTSManager.getEngine();
  }
}

// ============================================================================
// Singleton
// ============================================================================

export const audioManager = new AudioManager();