/**
 * andios — Audio Manager
 * Handles ElevenLabs Alex voice, SFX, and BGM with precise timestamp synchronization.
 */
const DEFAULT_CONFIG = {
    masterVolume: 1.0,
    voiceVolume: 1.0,
    sfxVolume: 0.7,
    bgmVolume: 0.25,
};
export class AudioManager {
    context = null;
    assets;
    config;
    voiceBuffer = null;
    sfxBuffers = new Map();
    bgmBuffer = null;
    bgmSource = null;
    dialogueQueue = [];
    gainNodes = null;
    isInitialized = false;
    constructor(assets) {
        this.assets = assets;
        this.config = { ...DEFAULT_CONFIG };
    }
    // ============================================================================
    // Initialization
    // ============================================================================
    async initialize() {
        if (this.isInitialized)
            return;
        this.context = new (window.AudioContext || window.webkitAudioContext)();
        await this.context.resume();
        // Create gain nodes for volume control
        this.gainNodes = {
            master: this.context.createGain(),
            voice: this.context.createGain(),
            sfx: this.context.createGain(),
            bgm: this.context.createGain(),
        };
        this.gainNodes.master.connect(this.context.destination);
        this.gainNodes.voice.connect(this.gainNodes.master);
        this.gainNodes.sfx.connect(this.gainNodes.master);
        this.gainNodes.bgm.connect(this.gainNodes.master);
        this.updateVolumes();
        this.isInitialized = true;
    }
    async loadVoice(voiceId = 'alex_high_energy') {
        const voice = this.assets.voice;
        if (!voice || voice.id !== voiceId)
            return;
        try {
            const response = await fetch(`set/audio/${voice.file}`);
            const arrayBuffer = await response.arrayBuffer();
            this.voiceBuffer = await this.context.decodeAudioData(arrayBuffer);
        }
        catch (e) {
            console.warn(`Failed to load voice ${voiceId}:`, e);
        }
    }
    async loadSfx(sfxId) {
        const sfx = this.assets.sfx.find(s => s.id === sfxId);
        if (!sfx)
            return null;
        if (this.sfxBuffers.has(sfxId))
            return this.sfxBuffers.get(sfxId);
        try {
            const response = await fetch(`set/audio/${sfx.file}`);
            const arrayBuffer = await response.arrayBuffer();
            const buffer = await this.context.decodeAudioData(arrayBuffer);
            this.sfxBuffers.set(sfxId, buffer);
            return buffer;
        }
        catch (e) {
            console.warn(`Failed to load SFX ${sfxId}:`, e);
            return null;
        }
    }
    async loadBgm(bgmId = 'upbeat_loop') {
        const bgm = this.assets.bgm.find(b => b.id === bgmId);
        if (!bgm)
            return;
        try {
            const response = await fetch(`set/audio/${bgm.file}`);
            const arrayBuffer = await response.arrayBuffer();
            this.bgmBuffer = await this.context.decodeAudioData(arrayBuffer);
        }
        catch (e) {
            console.warn(`Failed to load BGM ${bgmId}:`, e);
        }
    }
    async loadAll() {
        await this.loadVoice();
        await Promise.all(this.assets.sfx.map(s => this.loadSfx(s.id)));
        await this.loadBgm();
    }
    // ============================================================================
    // Playback Control
    // ============================================================================
    playVoice(buffer, timestamp = 0) {
        if (!this.context || !this.gainNodes)
            return null;
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.connect(this.gainNodes.voice);
        source.start(this.context.currentTime + timestamp);
        return source;
    }
    playSfx(sfxId, timestamp = 0) {
        const buffer = this.sfxBuffers.get(sfxId);
        if (!buffer || !this.context || !this.gainNodes)
            return null;
        const sfxDef = this.assets.sfx.find(s => s.id === sfxId);
        const volume = sfxDef?.volume ?? 1.0;
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = sfxDef?.loop ?? false;
        const gain = this.context.createGain();
        gain.gain.value = volume * this.config.sfxVolume;
        gain.connect(this.gainNodes.sfx);
        source.connect(gain);
        source.start(this.context.currentTime + timestamp);
        return source;
    }
    startBgm(bgmId = 'upbeat_loop') {
        if (!this.bgmBuffer || !this.context || !this.gainNodes)
            return;
        // Stop existing
        if (this.bgmSource) {
            this.bgmSource.stop();
            this.bgmSource.disconnect();
        }
        this.bgmSource = this.context.createBufferSource();
        this.bgmSource.buffer = this.bgmBuffer;
        this.bgmSource.loop = true;
        const gain = this.context.createGain();
        const bgmDef = this.assets.bgm.find(b => b.id === bgmId);
        gain.gain.value = (bgmDef?.volume ?? 1.0) * this.config.bgmVolume;
        gain.connect(this.gainNodes.bgm);
        this.bgmSource.connect(gain);
        this.bgmSource.start();
    }
    stopBgm() {
        if (this.bgmSource) {
            this.bgmSource.stop();
            this.bgmSource.disconnect();
            this.bgmSource = null;
        }
    }
    // ============================================================================
    // Dialogue Queue (for ElevenLabs Alex TTS sync)
    // ============================================================================
    queueDialogue(characterId, text, timestamp, audioCue = 'alex_high_energy') {
        this.dialogueQueue.push({
            characterId,
            text,
            timestamp,
            audioCue,
            played: false,
        });
        this.dialogueQueue.sort((a, b) => a.timestamp - b.timestamp);
    }
    update(currentTime) {
        if (!this.context || !this.voiceBuffer)
            return;
        this.dialogueQueue.forEach(item => {
            if (!item.played && currentTime >= item.timestamp - 0.05) { // 50ms early trigger
                this.playVoice(this.voiceBuffer, item.timestamp - currentTime);
                item.played = true;
            }
        });
    }
    // ============================================================================
    // Volume Control
    // ============================================================================
    setConfig(config) {
        this.config = { ...this.config, ...config };
        this.updateVolumes();
    }
    updateVolumes() {
        if (!this.gainNodes)
            return;
        this.gainNodes.master.gain.value = this.config.masterVolume;
        this.gainNodes.voice.gain.value = this.config.voiceVolume;
        this.gainNodes.sfx.gain.value = this.config.sfxVolume;
        this.gainNodes.bgm.gain.value = this.config.bgmVolume;
    }
    // ============================================================================
    // Cleanup
    // ============================================================================
    stopAll() {
        this.stopBgm();
        this.sfxBuffers.forEach(() => { }); // Sources auto-stop
        this.dialogueQueue = [];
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
    getVoiceBuffer() {
        return this.voiceBuffer;
    }
    getQueuedDialogue() {
        return [...this.dialogueQueue];
    }
}
export const ALEX_DEFAULT_SETTINGS = {
    stability: 0.3,
    similarityBoost: 0.8,
    style: 0.9,
    useSpeakerBoost: true,
    pitch: 1.4, // High pitch for that Roblox energy
    speed: 1.15, // Slightly faster
};
export function generateElevenLabsUrl(text, settings = ALEX_DEFAULT_SETTINGS) {
    // This would be used with ElevenLabs API to generate the MP3
    // The actual API call happens offline; we just reference the pre-generated file
    const params = new URLSearchParams({
        text: encodeURIComponent(text),
        voice_id: 'Alex',
        model_id: 'eleven_multilingual_v2',
        stability: settings.stability.toString(),
        similarity_boost: settings.similarityBoost.toString(),
        style: settings.style.toString(),
        use_speaker_boost: settings.useSpeakerBoost.toString(),
    });
    return `https://api.elevenlabs.io/v1/text-to-speech/Alex?${params.toString()}`;
}
//# sourceMappingURL=manager.js.map