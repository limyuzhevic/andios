/**
 * andios v2 — Audio Manager
 * Handles TTS (Piper), SFX, BGM with precise 60 FPS synchronization
 */
import * as fs from 'fs/promises';
import * as path from 'path';
import { AudioContext, AudioBuffer, AudioBufferSourceNode, GainNode } from 'web-audio-api';
import { ttsManager } from './tts.js';
import { configManager } from '../core/config.js';
// ============================================================================
// Audio Manager
// ============================================================================
export class AudioManager {
    context = null;
    assets = null;
    config;
    buffers = new Map();
    gainNodes = new Map();
    queue = [];
    playingSources = new Map();
    bgmSource = null;
    isInitialized = false;
    currentTimelineTime = 0;
    scheduledEvents = [];
    constructor() {
        const cfg = configManager.get();
        this.config = {
            masterVolume: cfg?.audio?.masterVolume ?? 1.0,
            ttsVolume: 1.0,
            sfxVolume: cfg?.audio?.sfx?.volume ?? 0.7,
            bgmVolume: cfg?.audio?.bgm?.volume ?? 0.2,
            sampleRate: cfg?.audio?.tts?.sampleRate ?? 22050
        };
    }
    async initialize() {
        if (this.isInitialized)
            return;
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
        this.gainNodes.get('master').connect(this.context.destination);
        this.gainNodes.get('tts').connect(this.gainNodes.get('master'));
        this.gainNodes.get('sfx').connect(this.gainNodes.get('master'));
        this.gainNodes.get('bgm').connect(this.gainNodes.get('master'));
        this.updateVolumes();
        this.isInitialized = true;
        // Resume context (required by browser policy)
        if (this.context.state === 'suspended') {
            await this.context.resume();
        }
    }
    async loadAssets(assets) {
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
    async loadBuffer(id, filePath) {
        try {
            const fullPath = path.join(process.cwd(), filePath);
            const data = await fs.readFile(fullPath);
            const buffer = await this.decodeAudioData(data);
            this.buffers.set(id, buffer);
        }
        catch (e) {
            console.warn(`[Audio] Failed to load ${filePath}:`, e);
        }
    }
    async decodeAudioData(data) {
        return new Promise((resolve, reject) => {
            const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
            this.context.decodeAudioData(arrayBuffer, resolve, reject);
        });
    }
    // ============================================================================
    // TTS Integration
    // ============================================================================
    async queueTTS(text, characterId, timestamp, options) {
        const result = await ttsManager.synthesize({
            text,
            outputPath: path.join(process.cwd(), 'output', 'audio', `tts_${characterId}_${timestamp}.wav`)
        });
        const buffer = await this.loadAudioFile(result.audioPath);
        const bufferId = `tts_${characterId}_${timestamp}`;
        this.buffers.set(bufferId, buffer);
        this.queueAudio({
            id: bufferId,
            type: 'tts',
            buffer,
            startTime: timestamp,
            playAt: 0, // Will be calculated at play time
            volume: this.config.ttsVolume,
            loop: false,
            characterId
        });
    }
    async loadAudioFile(filePath) {
        const data = await fs.readFile(filePath);
        return this.decodeAudioData(data);
    }
    // ============================================================================
    // Playback Control
    // ============================================================================
    queueAudio(audio) {
        this.queue.push(audio);
        this.queue.sort((a, b) => a.startTime - b.startTime);
    }
    playSFX(sfxId, timestamp = 0, volume) {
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
    startBGM(bgmId) {
        const buffer = this.buffers.get(`bgm_${bgmId}`);
        if (!buffer) {
            console.warn(`[Audio] BGM not found: ${bgmId}`);
            return;
        }
        this.stopBGM();
        this.bgmSource = this.context.createBufferSource();
        this.bgmSource.buffer = buffer;
        this.bgmSource.loop = true;
        const gain = this.context.createGain();
        gain.gain.value = this.config.bgmVolume;
        gain.connect(this.gainNodes.get('bgm'));
        this.bgmSource.connect(gain);
        this.bgmSource.start(this.context.currentTime);
    }
    stopBGM() {
        if (this.bgmSource) {
            this.bgmSource.stop();
            this.bgmSource.disconnect();
            this.bgmSource = null;
        }
    }
    // ============================================================================
    // Timeline Synchronization
    // ============================================================================
    update(timelineTime) {
        this.currentTimelineTime = timelineTime;
        // Process queued audio
        this.processQueue();
        // Update scheduled events
        this.processEvents();
    }
    processQueue() {
        if (!this.context)
            return;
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
    playBuffer(audio, playAt) {
        if (!this.context)
            return;
        const source = this.context.createBufferSource();
        source.buffer = audio.buffer;
        source.loop = audio.loop;
        const gain = this.context.createGain();
        gain.gain.value = audio.volume;
        // Connect to appropriate channel
        const channelGain = this.gainNodes.get(audio.type) || this.gainNodes.get('master');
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
    processEvents() {
        // Process scheduled timeline events
        this.scheduledEvents = this.scheduledEvents.filter(e => {
            if (e.time <= this.currentTimelineTime) {
                this.handleEvent(e);
                return false; // Remove
            }
            return true;
        });
    }
    handleEvent(event) {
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
    scheduleEvent(event) {
        this.scheduledEvents.push(event);
        this.scheduledEvents.sort((a, b) => a.time - b.time);
    }
    // ============================================================================
    // Volume Control
    // ============================================================================
    setVolume(channel, volume) {
        const gain = this.gainNodes.get(channel);
        if (gain) {
            gain.gain.value = Math.max(0, Math.min(1, volume));
            this.config[`${channel}Volume`] = volume;
        }
    }
    updateVolumes() {
        this.setVolume('master', this.config.masterVolume);
        this.setVolume('tts', this.config.ttsVolume);
        this.setVolume('sfx', this.config.sfxVolume);
        this.setVolume('bgm', this.config.bgmVolume);
    }
    // ============================================================================
    // Cleanup
    // ============================================================================
    stopAll() {
        this.playingSources.forEach(source => {
            try {
                source.stop();
            }
            catch { }
        });
        this.playingSources.clear();
        this.queue = [];
        this.stopBGM();
    }
    dispose() {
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
    getContext() {
        return this.context;
    }
    getCurrentTime() {
        return this.context?.currentTime ?? 0;
    }
    getQueuedCount() {
        return this.queue.length;
    }
    getPlayingCount() {
        return this.playingSources.size;
    }
}
// ============================================================================
// Singleton
// ============================================================================
export const audioManager = new AudioManager();
//# sourceMappingURL=manager.js.map