/**
 * andios — Audio Manager
 * Handles ElevenLabs Alex voice, SFX, and BGM with precise timestamp synchronization.
 */
import type { LoadedAssets } from '../assets/loader.js';
export interface DialogueQueueItem {
    characterId: string;
    text: string;
    timestamp: number;
    audioCue: string;
    played: boolean;
}
export interface AudioConfig {
    masterVolume: number;
    voiceVolume: number;
    sfxVolume: number;
    bgmVolume: number;
}
export declare class AudioManager {
    private context;
    private assets;
    private config;
    private voiceBuffer;
    private sfxBuffers;
    private bgmBuffer;
    private bgmSource;
    private dialogueQueue;
    private gainNodes;
    private isInitialized;
    constructor(assets: LoadedAssets['audio']);
    initialize(): Promise<void>;
    loadVoice(voiceId?: string): Promise<void>;
    loadSfx(sfxId: string): Promise<AudioBuffer | null>;
    loadBgm(bgmId?: string): Promise<void>;
    loadAll(): Promise<void>;
    playVoice(buffer: AudioBuffer, timestamp?: number): AudioBufferSourceNode | null;
    playSfx(sfxId: string, timestamp?: number): AudioBufferSourceNode | null;
    startBgm(bgmId?: string): void;
    stopBgm(): void;
    queueDialogue(characterId: string, text: string, timestamp: number, audioCue?: string): void;
    update(currentTime: number): void;
    setConfig(config: Partial<AudioConfig>): void;
    private updateVolumes;
    stopAll(): void;
    dispose(): void;
    getContext(): AudioContext | null;
    getVoiceBuffer(): AudioBuffer | null;
    getQueuedDialogue(): DialogueQueueItem[];
}
export interface ElevenLabsVoiceSettings {
    stability: number;
    similarityBoost: number;
    style: number;
    useSpeakerBoost: boolean;
    pitch: number;
    speed: number;
}
export declare const ALEX_DEFAULT_SETTINGS: ElevenLabsVoiceSettings;
export declare function generateElevenLabsUrl(text: string, settings?: ElevenLabsVoiceSettings): string;
//# sourceMappingURL=manager.d.ts.map