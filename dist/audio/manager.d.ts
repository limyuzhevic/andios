/**
 * andios v2 — Audio Manager
 * Handles TTS (Fish Audio / ElevenLabs), SFX, BGM with precise 60 FPS synchronization
 */
import { AudioContext, AudioBuffer } from 'web-audio-api';
import type { LoadedAssets, Character, VoiceProfile } from '../types';
import { CaptionGenerator } from './captions.js';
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
    startTime: number;
    playAt: number;
    volume: number;
    loop: boolean;
    characterId?: string;
}
export interface AudioEvent {
    time: number;
    type: 'tts' | 'sfx' | 'bgm_start' | 'bgm_stop';
    payload: any;
}
export declare class AudioManager {
    private context;
    private assets;
    private config;
    private buffers;
    private gainNodes;
    private queue;
    private playingSources;
    private bgmSource;
    private isInitialized;
    private currentTimelineTime;
    private scheduledEvents;
    private captionGenerator;
    constructor();
    initialize(): Promise<void>;
    loadAssets(assets: LoadedAssets['audio']): Promise<void>;
    private loadBuffer;
    private decodeAudioData;
    queueTTS(text: string, characterId: string, timestamp: number, options?: {
        voiceProfile?: VoiceProfile;
        referenceAudioPath?: string;
        speed?: number;
        pitch?: number;
    }): Promise<void>;
    queueTTSForDialogue(dialogue: any[], characters: Character[]): Promise<void>;
    private loadAudioFile;
    getCaptionGenerator(): CaptionGenerator;
    generateCaptions(outputDir: string, baseName?: string): Promise<import("../types").CaptionManifest>;
    getCaptionSRT(): string;
    getCaptionVTT(): string;
    getCaptionJSON(): string;
    queueAudio(audio: QueuedAudio): void;
    playSFX(sfxId: string, timestamp?: number, volume?: number): void;
    startBGM(bgmId: string): void;
    stopBGM(): void;
    update(timelineTime: number): void;
    private processQueue;
    private playBuffer;
    private processEvents;
    private handleEvent;
    scheduleEvent(event: AudioEvent): void;
    setVolume(channel: 'master' | 'tts' | 'sfx' | 'bgm', volume: number): void;
    private updateVolumes;
    stopAll(): void;
    dispose(): void;
    getContext(): AudioContext | null;
    getCurrentTime(): number;
    getQueuedCount(): number;
    getPlayingCount(): number;
    getTTS_engine(): string;
}
export declare const audioManager: AudioManager;
//# sourceMappingURL=manager.d.ts.map