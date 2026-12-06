/**
 * andios v2 — Main Entry Point
 * Complete pipeline: Story → Characters → Animation → Audio → Export
 */
import * as fs from 'fs/promises';
import * as fssync from 'fs';
import * as path from 'path';
import { configManager } from './core/config.js';
import { storyGenerator } from './generation/story.js';
import { createCharacter, createCharacters } from './generation/character.js';
import { AnimationController, TimelinePlayer } from './rendering/animation.js';
import { AudioManager } from './audio/manager.js';
import { cloudTTSManager } from './audio/tts-cloud.js';
export const DEFAULT_CONFIG = {
    outputDir: './output',
    setDir: './set',
    defaultDuration: 45,
    defaultFps: 60,
    defaultBodyType: 'R6',
    enableTTS: true,
    enablePreview: true
};
// ============================================================================
// Pipeline Class
// ============================================================================
export class AndiosPipeline {
    config;
    assets = null;
    constructor(config = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }
    // ---------------------------------------------------------------------------
    // Main Pipeline
    // ============================================================================
    async run(seed = {}) {
        console.log('[andios] 🚀 Starting pipeline v2...');
        const startTime = Date.now();
        // Load config
        await configManager.load();
        const cfg = configManager.get();
        // 1. Generate Story
        console.log('[andios] 📖 Generating story...');
        const story = await storyGenerator.generate(seed);
        console.log(`[andios]   Title: "${story.title}" (${story.durationSeconds.toFixed(1)}s, ${story.metadata.fps} FPS)`);
        // 2. Create Characters
        console.log('[andios] 🎭 Creating characters...');
        const characters = this.generateCharacters(story);
        console.log(`[andios]   Created ${characters.length} characters`);
        // 3. Build Animation Timeline
        console.log('[andios] 🎬 Building animation timeline...');
        const timeline = this.buildTimeline(story, characters);
        console.log(`[andios]   Timeline: ${timeline.events.length} events, ${timeline.audioTracks.length} audio tracks`);
        // 4. Generate TTS Audio (if enabled)
        let audioResults = new Map();
        if (this.config.enableTTS && cfg?.audio?.tts?.engine !== 'none') {
            console.log('[andios] 🎙️ Generating TTS audio...');
            await cloudTTSManager.initialize();
            // Create character instances for voice profiles
            const characterInstances = await createCharacters(characters);
            audioResults = await cloudTTSManager.synthesizeForStory(story.dialogue, characters);
            console.log(`[andios]   Generated ${audioResults.size} audio clips`);
            // Generate captions
            const audioManager = new AudioManager();
            await audioManager.initialize();
            await audioManager.queueTTSForDialogue(story.dialogue, characters);
            const captionManifest = await audioManager.generateCaptions(path.join(this.config.outputDir, 'captions'));
            console.log(`[andios]   Captions generated: ${captionManifest.srtPath}`);
        }
        // 5. Export Everything
        console.log('[andios] 💾 Exporting to', this.config.outputDir);
        const manifest = await this.exportAll(story, characters, timeline, audioResults);
        const elapsed = (Date.now() - startTime) / 1000;
        console.log(`[andios] ✅ Done in ${elapsed.toFixed(1)}s!`);
        console.log(`[andios] 📁 Output: ${this.config.outputDir}`);
        console.log(`[andios] 📄 Manifest: ${path.join(this.config.outputDir, 'manifest.json')}`);
        return manifest;
    }
    // ---------------------------------------------------------------------------
    // Character Generation
    // ============================================================================
    generateCharacters(story) {
        const numChars = Math.min(story.dialogue.length > 0
            ? new Set(story.dialogue.map(d => d.characterId)).size
            : 2, 4);
        const characters = [];
        const usedIds = new Set();
        // Create from dialogue
        story.dialogue.forEach((line) => {
            if (!usedIds.has(line.characterId)) {
                characters.push(this.createCharacterFromDialogue(line.characterId, line.emotion, characters.length));
                usedIds.add(line.characterId);
            }
        });
        // Fill remaining
        while (characters.length < numChars) {
            const id = `char_${characters.length + 1}`;
            if (!usedIds.has(id)) {
                characters.push(this.createCharacterFromDialogue(id, 'neutral', characters.length));
                usedIds.add(id);
            }
        }
        return characters;
    }
    createCharacterFromDialogue(id, emotion, index) {
        const names = ['Blocky', 'StudMaster', 'BloxPro', 'Robloxian', 'NoobSlayer', 'ParkourKing', 'BuildGod', 'ObbyLegend'];
        const name = `${names[Math.floor(Math.random() * names.length)]}_${id.slice(-1)}`;
        // Generate colors based on emotion
        const colors = this.generateColorsForEmotion(emotion);
        // Assign reference images based on character role
        const referenceImages = [
            'set/characters/0bf0e786-7123-4962-b415-4022c9b315f9.png',
            'set/characters/718f9191-4063-4a4d-877a-070e3f40c700.jpg',
            'set/characters/7192bbcd-6337-460a-8d2d-531f0f494488.jpg',
            'set/characters/9f1da104-6d79-4041-b09e-4d5bdb1a7c5e.png',
            'set/characters/f807a06f-27f0-4858-b168-48fecf2ac3da.png'
        ];
        const faceReference = {
            imagePath: referenceImages[index % referenceImages.length],
            faceRect: [0.2, 0.1, 0.6, 0.7]
        };
        // Assign voice profile based on character
        const voiceProfiles = [
            { engine: 'fish-audio', voiceId: 'en-US-male-1', speed: 1.0, pitch: 1.0 },
            { engine: 'fish-audio', voiceId: 'en-US-female-1', speed: 1.0, pitch: 1.1 },
            { engine: 'elevenlabs', voiceId: '21m00Tcm4TlvDq8ikWAM', speed: 1.0, pitch: 1.0 },
            { engine: 'elevenlabs', voiceId: 'ErXwobaYiN019PkySvjV', speed: 1.0, pitch: 0.9 }
        ];
        const voiceProfile = voiceProfiles[index % voiceProfiles.length];
        return {
            id,
            name,
            bodyType: this.config.defaultBodyType,
            colors,
            accessories: this.getAccessoriesForEmotion(emotion),
            position: this.getSpawnPosition(index),
            rotation: [0, Math.random() * 360, 0],
            scale: 1,
            personality: {
                energy: emotion === 'excited' ? 0.9 : emotion === 'sad' ? 0.3 : 0.6,
                expressiveness: emotion === 'uwu' ? 0.9 : 0.5,
                speed: emotion === 'angry' ? 1.2 : 1.0,
                quirkiness: emotion === 'uwu' ? 0.8 : 0.4
            },
            faceReference,
            voiceProfile
        };
    }
    generateColorsForEmotion(emotion) {
        const cfg = configManager.get();
        const skinTones = cfg?.character?.colors?.skinTones || ['#F5CDAB', '#E0A87A', '#C4875A'];
        const bright = cfg?.character?.colors?.brightPalette || ['#E01B24', '#0066CC', '#FDFD00', '#00A800', '#FF8C00'];
        const skin = skinTones[Math.floor(Math.random() * skinTones.length)];
        const primary = bright[Math.floor(Math.random() * bright.length)];
        const secondary = bright[Math.floor(Math.random() * bright.length)];
        // Emotion-based color tweaks
        if (emotion === 'sad') {
            return { head: skin, torso: '#4A4A6A', leftArm: skin, rightArm: skin, leftLeg: '#3A3A5A', rightLeg: '#3A3A5A' };
        }
        if (emotion === 'angry') {
            return { head: skin, torso: '#E01B24', leftArm: skin, rightArm: skin, leftLeg: '#8B0000', rightLeg: '#8B0000' };
        }
        if (emotion === 'uwu') {
            return { head: skin, torso: '#FF69B4', leftArm: skin, rightArm: skin, leftLeg: '#FFB6C1', rightLeg: '#FFB6C1' };
        }
        return { head: skin, torso: primary, leftArm: skin, rightArm: skin, leftLeg: secondary, rightLeg: secondary };
    }
    getAccessoriesForEmotion(emotion) {
        const accessories = [{ id: 'face_uwu', type: 'face' }];
        if (Math.random() < 0.4)
            accessories.push({ id: 'hat_cap', type: 'hat' });
        if (emotion === 'excited' && Math.random() < 0.5)
            accessories.push({ id: 'back_wings', type: 'back' });
        if (emotion === 'uwu' && Math.random() < 0.4)
            accessories.push({ id: 'hair_messy', type: 'hair' });
        if (emotion === 'angry' && Math.random() < 0.3)
            accessories.push({ id: 'face_angry', type: 'face' });
        return accessories;
    }
    getSpawnPosition(index) {
        const radius = 5;
        const angle = (index * Math.PI * 2) / 4;
        return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
    }
    // ---------------------------------------------------------------------------
    // Timeline Building
    // ============================================================================
    buildTimeline(story, characters) {
        const events = [];
        const audioTracks = [];
        let beatTime = 0;
        // Beat-based animations
        story.beats.forEach((beat, beatIndex) => {
            characters.forEach((char, charIndex) => {
                const clipName = this.beatToAnimation(beat.phase, charIndex);
                events.push({
                    time: beatTime + 0.3,
                    type: 'animation',
                    payload: { characterId: char.id, clipName }
                });
                // Stagger slightly
                if (charIndex > 0) {
                    events.push({
                        time: beatTime + 0.3 + charIndex * 0.1,
                        type: 'animation',
                        payload: { characterId: char.id, clipName }
                    });
                }
            });
            // Camera action per beat
            if (beat.camera) {
                events.push({
                    time: beatTime,
                    type: 'camera',
                    payload: {
                        cameraTarget: [0, 3, 0],
                        customData: beat.camera
                    }
                });
            }
            beatTime += beat.duration;
        });
        // Dialogue events
        story.dialogue.forEach((line, index) => {
            events.push({
                time: line.timestamp,
                type: 'dialogue',
                payload: { characterId: line.characterId, dialogueIndex: index }
            });
            events.push({
                time: line.timestamp,
                type: 'expression',
                payload: { characterId: line.characterId, emotion: line.emotion }
            });
            // Audio track
            if (line.audioCue) {
                audioTracks.push({
                    id: `audio_${line.id}`,
                    type: line.audioCue === 'tts_main' ? 'tts' : 'sfx',
                    characterId: line.characterId,
                    startTime: line.timestamp,
                    duration: 2, // Estimated
                    text: line.line,
                    volume: 1.0,
                    loop: false
                });
            }
        });
        // SFX events
        story.dialogue.forEach((line) => {
            if (line.audioCue && line.audioCue !== 'alex_high_energy' && line.audioCue !== 'tts_main') {
                events.push({
                    time: line.timestamp,
                    type: 'sfx',
                    payload: { sfxId: line.audioCue }
                });
            }
        });
        // Sort events
        events.sort((a, b) => a.time - b.time);
        return {
            id: `timeline_${Date.now()}`,
            duration: story.durationSeconds,
            fps: story.metadata.fps || 60,
            events,
            characters,
            audioTracks
        };
    }
    beatToAnimation(phase, charIndex) {
        const animations = {
            start: ['wave', 'celebrate', 'point'],
            climax: ['excited_jump', 'dance', 'angry', 'celebrate'],
            ending: ['uwu_pose', 'celebrate', 'laugh', 'idle']
        };
        const options = animations[phase] || ['idle'];
        return options[charIndex % options.length];
    }
    // ---------------------------------------------------------------------------
    // Export
    // ============================================================================
    async exportAll(story, characters, timeline, audioResults) {
        const outputDir = this.config.outputDir;
        await fs.mkdir(outputDir, { recursive: true });
        await fs.mkdir(path.join(outputDir, 'audio'), { recursive: true });
        // Export story.json
        await fs.writeFile(path.join(outputDir, 'story.json'), JSON.stringify(story, null, 2));
        // Export characters.json
        await fs.writeFile(path.join(outputDir, 'characters.json'), JSON.stringify(characters, null, 2));
        // Export timeline.json
        await fs.writeFile(path.join(outputDir, 'timeline.json'), JSON.stringify(timeline, null, 2));
        // Export animation.js (runnable code)
        const animationCode = this.generateAnimationCode(story, characters, timeline);
        await fs.writeFile(path.join(outputDir, 'animation.js'), animationCode);
        // Export preview.html
        const previewHtml = this.generatePreviewHtml();
        await fs.writeFile(path.join(outputDir, 'preview.html'), previewHtml);
        // Export audio manifest
        const audioManifest = this.generateAudioManifest(story, audioResults);
        await fs.writeFile(path.join(outputDir, 'audio', 'manifest.json'), JSON.stringify(audioManifest, null, 2));
        // Generate manifest
        const manifest = {
            id: `gen_${Date.now()}`,
            story: 'story.json',
            characters: 'characters.json',
            animation: 'animation.js',
            timeline: 'timeline.json',
            audio: Array.from(audioResults.keys()).map(k => `audio/${k}.wav`),
            assets: this.collectAssetPaths(),
            captions: [
                'captions/captions.srt',
                'captions/captions.vtt',
                'captions/captions.json'
            ],
            duration: story.durationSeconds,
            fps: story.metadata.fps || 60,
            generatedAt: new Date().toISOString(),
            config: {
                pipeline: { targetFps: 60, maxDuration: 60, quality: 'high', shadows: false, bloom: false, antialias: true },
                rendering: { width: 1920, height: 1080, pixelRatio: 1, backgroundColor: '#87CEEB', camera: { type: 'orthographic', fov: 50, near: 0.1, far: 1000, position: [0, 15, 30], target: [0, 3, 0] }, lighting: { ambient: { color: '#FFFFFF', intensity: 0.7 }, directional: { color: '#FFFFFF', intensity: 0.5, position: [50, 100, 50] }, hemisphere: { skyColor: '#87CEEB', groundColor: '#9E9E9E', intensity: 0.3 } } },
                character: { defaultBodyType: 'R6', style: 'blocky', material: { type: 'MeshStandardMaterial', roughness: 0.9, metalness: 0.05, flatShading: true }, colors: { skinTones: ['#F5CDAB'], brightPalette: ['#E01B24'], darkPalette: ['#0D0D0D'] } },
                animation: { defaultFps: 60, interpolation: 'linear', keyframeQuantization: false, emoteLibrary: [] },
                audio: { tts: { engine: 'fish-audio', voice: 'en-US-male-1', speed: 1.0, pitch: 1.0, energy: 1.0, sampleRate: 44100 }, sfx: { enabled: true, volume: 0.7 }, bgm: { enabled: true, volume: 0.2 }, masterVolume: 1.0 },
                story: { templates: [], uwuIntensity: 0.3, memeMode: false },
                output: { directory: './output', formats: ['json', 'js', 'html'], generatePreview: true, generateManifest: true },
                preview: { enabled: true, port: 3456, autoOpen: false, headless: false },
                performance: { maxCharacters: 4, maxKeyframesPerClip: 200, textureSize: 256, geometryDetail: 'low' }
            }
        };
        await fs.writeFile(path.join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
        return manifest;
    }
    collectAssetPaths() {
        const paths = [];
        const setDir = this.config.setDir;
        try {
            const dirs = ['audio', 'accessories', 'environments', 'materials', 'effects'];
            for (const dir of dirs) {
                const fullPath = path.join(setDir, dir);
                const files = fssync.readdirSync(fullPath, { recursive: true });
                for (const f of files) {
                    paths.push(path.join(dir, f));
                }
            }
        }
        catch { }
        return paths;
    }
    generateAudioManifest(story, audioResults) {
        return {
            version: 2,
            tts: Array.from(audioResults.entries()).map(([id, result]) => ({
                id,
                file: path.basename(result.audioPath),
                duration: result.duration,
                sampleRate: result.sampleRate
            })),
            sfx: story.dialogue
                .filter(d => d.audioCue && d.audioCue !== 'tts_main')
                .map(d => ({ id: d.audioCue, file: `${d.audioCue}.mp3` })),
            bgm: [{ id: 'upbeat_loop', file: 'bgm_upbeat_loop.mp3', volume: 0.2, loop: true }],
            captions: [
                'captions/captions.srt',
                'captions/captions.vtt',
                'captions/captions.json'
            ]
        };
    }
    // ---------------------------------------------------------------------------
    // Code Generation
    // ============================================================================
    generateAnimationCode(story, characters, timeline) {
        const timelineJson = JSON.stringify(timeline, null, 2);
        const charactersJson = JSON.stringify(characters, null, 2);
        return `/**
 * andios v2 — Generated Animation
 * Story: ${story.title}
 * Duration: ${story.durationSeconds}s @ 60 FPS
 * Characters: ${characters.length}
 * Generated: ${new Date().toISOString()}
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ============================================================================
// Embedded Data
// ============================================================================
const TIMELINE = ${timelineJson};
const CHARACTERS = ${charactersJson};
const STORY_TITLE = "${story.title.replace(/"/g, '\\"')}";
const DURATION = ${story.durationSeconds};
const FPS = 60;

// ============================================================================
// Runtime
// ============================================================================
let scene, camera, renderer, controls;
let characterMeshes = new Map();
let characterControllers = new Map();
let currentTime = 0;
let isPlaying = false;
let animationId = null;

// Expose debug API for vicX frame capture
const andiosDebug = {
  scene: null,
  camera: null,
  renderer: null,
  characters: new Map(),
  currentTime: 0,
  DURATION,
  FPS,
  play: () => { isPlaying = true; animate(); },
  pause: () => { isPlaying = false; if (animationId) cancelAnimationFrame(animationId); },
  stop: () => { isPlaying = false; if (animationId) cancelAnimationFrame(animationId); currentTime = 0; },
  animate: () => animate(),
  setTime: (t: number) => { currentTime = Math.max(0, Math.min(t, DURATION)); },
  getProgress: () => currentTime / DURATION
};

if (typeof window !== 'undefined') {
  window.andiosDebug = andiosDebug;
}

async function init() {
  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.appendChild(renderer.domElement);

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB);
  scene.fog = new THREE.Fog(0x87CEEB, 50, 200);

  // Camera (Orthographic for Roblox feel)
  const aspect = window.innerWidth / window.innerHeight;
  camera = new THREE.OrthographicCamera(-20*aspect, 20*aspect, 20, -20, 0.1, 1000);
  camera.position.set(0, 15, 35);
  camera.lookAt(0, 3, 0);

  // Controls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 3, 0);

  // Lighting
  scene.add(new THREE.AmbientLight(0xFFFFFF, 0.7));
  const dir = new THREE.DirectionalLight(0xFFFFFF, 0.5);
  dir.position.set(50, 100, 50);
  scene.add(dir);
  scene.add(new THREE.HemisphereLight(0x87CEEB, 0x9E9E9E, 0.3));

  // Ground
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(200, 2, 200),
    new THREE.MeshStandardMaterial({ color: 0x9E9E9E, roughness: 1, metalness: 0, flatShading: true })
  );
  ground.position.y = -1;
  scene.add(ground);

  // Grid
  const grid = new THREE.GridHelper(200, 50, 0x757575, 0x757575);
  grid.material.opacity = 0.3;
  grid.material.transparent = true;
  scene.add(grid);

  // Spawn
  const spawn = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 6, 0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0xFFEB3B, roughness: 1, metalness: 0, flatShading: true, emissive: 0xFFEB3B, emissiveIntensity: 0.3 })
  );
  spawn.position.y = -0.25;
  scene.add(spawn);

  // Create characters with proper R6 hierarchy
  CHARACTERS.forEach(charData => {
    const mesh = createCharacterMesh(charData);
    scene.add(mesh);
    characterMeshes.set(charData.id, mesh);
    
    // Create AnimationMixer on the root group (torso is root in our hierarchy)
    const mixer = new THREE.AnimationMixer(mesh);
    characterControllers.set(charData.id, { mixer, mesh, animations: mesh.userData.animations });
  });

  // Resize handler
  window.addEventListener('resize', onResize);
  onResize();

  // Update debug refs
  andiosDebug.scene = scene;
  andiosDebug.camera = camera;
  andiosDebug.renderer = renderer;
  characterMeshes.forEach((mesh, id) => andiosDebug.characters.set(id, mesh));

  // Start
  isPlaying = true;
  animate();
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  const aspect = w / h;
  camera.left = -20 * aspect; camera.right = 20 * aspect;
  camera.top = 20; camera.bottom = -20;
  camera.updateProjectionMatrix();
}

function createCharacterMesh(data) {
  const group = new THREE.Group();
  group.name = data.id;

  const mats = {
    head: new THREE.MeshStandardMaterial({ color: data.colors.head, roughness: 0.9, metalness: 0.05, flatShading: true }),
    torso: new THREE.MeshStandardMaterial({ color: data.colors.torso, roughness: 0.9, metalness: 0.05, flatShading: true }),
    leftArm: new THREE.MeshStandardMaterial({ color: data.colors.leftArm, roughness: 0.9, metalness: 0.05, flatShading: true }),
    rightArm: new THREE.MeshStandardMaterial({ color: data.colors.rightArm, roughness: 0.9, metalness: 0.05, flatShading: true }),
    leftLeg: new THREE.MeshStandardMaterial({ color: data.colors.leftLeg, roughness: 0.9, metalness: 0.05, flatShading: true }),
    rightLeg: new THREE.MeshStandardMaterial({ color: data.colors.rightLeg, roughness: 0.9, metalness: 0.05, flatShading: true })
  };

  // R6 Hierarchy: torso is root, everything attaches to torso with proper pivots
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 0.6), mats.torso);
  torso.name = 'torso';
  torso.castShadow = false;
  torso.receiveShadow = false;
  group.add(torso);

  // Head (pivot at bottom center of head)
  const head = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats.head);
  head.position.set(0, 1.1, 0);
  head.name = 'head';
  head.castShadow = false;
  head.receiveShadow = false;
  torso.add(head);

  // Face
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, depthWrite: false })
  );
  face.position.set(0, 0.05, 0.501);
  face.name = 'face';
  head.add(face);

  // Left Arm (pivot at shoulder)
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), mats.leftArm);
  leftArm.position.set(-0.7, 0.4, 0);
  leftArm.name = 'leftArm';
  leftArm.castShadow = false;
  leftArm.receiveShadow = false;
  torso.add(leftArm);

  // Right Arm
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), mats.rightArm);
  rightArm.position.set(0.7, 0.4, 0);
  rightArm.name = 'rightArm';
  rightArm.castShadow = false;
  rightArm.receiveShadow = false;
  torso.add(rightArm);

  // Left Leg (pivot at hip)
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.4), mats.leftLeg);
  leftLeg.position.set(-0.3, -0.7, 0);
  leftLeg.name = 'leftLeg';
  leftLeg.castShadow = false;
  leftLeg.receiveShadow = false;
  torso.add(leftLeg);

  // Right Leg
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.4), mats.rightLeg);
  rightLeg.position.set(0.3, -0.7, 0);
  rightLeg.name = 'rightLeg';
  rightLeg.castShadow = false;
  rightLeg.receiveShadow = false;
  torso.add(rightLeg);

  group.position.set(...data.position);
  group.rotation.y = THREE.MathUtils.degToRad(data.rotation[1]);

  // Build animations using proper bone names (matching R6 hierarchy)
  const animations = createR6Animations();
  group.userData.animations = animations;
  group.userData.mixer = new THREE.AnimationMixer(group);
  
  return group;
}

function createR6Animations() {
  const clips = {};
  
  // IDLE - subtle breathing
  clips.idle = new THREE.AnimationClip('idle', 3, [
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 1.5, 3], [0,0,0,1, 0.004,0,0,1, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 1.5, 3], [0,0,0,1, -0.009,0.017,0,1, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 1.5, 3], [0,0,0,1, -0.017,0,-0.026,1, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 1.5, 3], [0,0,0,1, -0.017,0,0.026,1, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 3], [0,0,0,1, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 3], [0,0,0,1, 0,0,0,1])
  ]);

  // WALK - 60 FPS smooth
  clips.walk = new THREE.AnimationClip('walk', 0.8, [
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 0.4, 0.8], [0,0,0,1, 0.38,0,0,0.92, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 0.4, 0.8], [0,0,0,1, -0.38,0,0,0.92, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.4, 0.8], [0,0,0,1, -0.38,0,0,0.92, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.4, 0.8], [0,0,0,1, 0.38,0,0,0.92, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.4, 0.8], [0,0,0,1, 0.009,0,0,1, 0,0,0,1])
  ]);

  // RUN - faster walk
  clips.run = new THREE.AnimationClip('run', 0.5, [
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 0.25, 0.5], [0,0,0,1, 0.56,0,0,0.83, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 0.25, 0.5], [0,0,0,1, -0.56,0,0,0.83, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.25, 0.5], [0,0,0,1, -0.56,0,0,0.83, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.25, 0.5], [0,0,0,1, 0.56,0,0,0.83, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.25, 0.5], [0,0,0,1, 0.017,0,0,1, 0,0,0,1])
  ]);

  // JUMP
  clips.jump = new THREE.AnimationClip('jump', 1.2, [
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 0.2, 0.6, 1.0, 1.2], [0,0,0,1, -0.26,0,0,0.97, -1.05,0,0,0.5, -0.52,0,0,0.85, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 0.2, 0.6, 1.0, 1.2], [0,0,0,1, -0.26,0,0,0.97, -1.05,0,0,0.5, -0.52,0,0,0.85, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.2, 0.6, 1.0, 1.2], [0,0,0,1, 0.79,0,0,0.61, 1.57,0,0,0, 0.52,0,0,0.85, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.2, 0.6, 1.0, 1.2], [0,0,0,1, 0.79,0,0,0.61, 1.57,0,0,0, 0.52,0,0,0.85, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.2, 0.6, 1.0, 1.2], [0,0,0,1, -0.09,0,0,0.99, -0.17,0,0,0.98, -0.09,0,0,0.99, 0,0,0,1])
  ]);

  // WAVE
  clips.wave = new THREE.AnimationClip('wave', 1.5, [
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.5], [0,0,0,1, 0.64,0,0.22,0.73, 0.64,0,-0.22,0.73, 0.64,0,0.22,0.73, 0.64,0,-0.22,0.73, 0.64,0,0.22,0.73, 0,0,0,1])
  ]);

  // UWU POSE
  clips.uwu_pose = new THREE.AnimationClip('uwu_pose', 1.5, [
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.5, 1.0, 1.5], [0,0,-0.13,0.99, 0.34,0,-0.34,0.88, 0.34,0,-0.26,0.9, 0,0,-0.13,0.99]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.5, 1.0, 1.5], [0,0,0.13,0.99, 0.34,0,0.34,0.88, 0.34,0,0.26,0.9, 0,0,0.13,0.99]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.5, 1.0, 1.5], [0,0,0,1, -0.09,0.04,0,0.99, -0.04,-0.04,0,0.99, 0,0,0,1])
  ]);

  // EXCITED JUMP
  clips.excited_jump = new THREE.AnimationClip('excited_jump', 1, [
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 0.15, 0.4, 0.7, 1.0], [0,0,0,1, -0.35,0,0,0.94, -1.39,0,0,0.34, -0.52,0,0,0.85, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 0.15, 0.4, 0.7, 1.0], [0,0,0,1, -0.35,0,0,0.94, -1.39,0,0,0.34, -0.52,0,0,0.85, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.15, 0.4, 0.7, 1.0], [0,0,0,1, 1.22,0,-0.35,0.63, 0.87,0,-0.17,0.71, 0.35,0,-0.17,0.93, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.15, 0.4, 0.7, 1.0], [0,0,0,1, 1.22,0,0.35,0.63, 0.87,0,0.17,0.71, 0.35,0,0.17,0.93, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.15, 0.4, 0.7, 1.0], [0,0,0,1, -0.09,0,0,0.99, -0.17,0,0,0.98, -0.09,0,0,0.99, 0,0,0,1])
  ]);

  // SAD SLUMP
  clips.sad_slump = new THREE.AnimationClip('sad_slump', 2, [
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.5, 1.5, 2.0], [0,0,0,1, 0.09,0,0,0.99, 0.17,0,0,0.98, 0.17,0,0,0.98]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.5, 1.5, 2.0], [0,0,0,1, -0.13,0,0,0.99, -0.22,0,0,0.97, -0.22,0,0,0.97]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.5, 1.5, 2.0], [0,0,0,1, 0.04,0,-0.04,0.99, 0.04,0,-0.04,0.99, 0.04,0,-0.04,0.99]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.5, 1.5, 2.0], [0,0,0,1, 0.04,0,0.04,0.99, 0.04,0,0.04,0.99, 0.04,0,0.04,0.99])
  ]);

  // POINT
  clips.point = new THREE.AnimationClip('point', 1, [
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.2, 0.8, 1.0], [0,0,0,1, 1.57,0,0,0, 1.57,0,0,0, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.2, 1.0], [0,0,0,1, 0, -0.35, 0, 0.94, 0,0,0,1])
  ]);

  // CELEBRATE
  clips.celebrate = new THREE.AnimationClip('celebrate', 2, [
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0], 
      [0,0,0,1, 0,0.26,0,0.97, 0,-0.26,0,0.97, 0,0.26,0,0.97, 0,-0.26,0,0.97, 0,0.26,0,0.97, 0,-0.26,0,0.97, 0,0.26,0,0.97, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
      [0,0,0,1, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
      [0,0,0,1, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.5, 1.0, 1.5, 2.0],
      [0,0,0,1, 0.09,0.17,0,0.98, 0,-0.17,0,0.98, 0.09,0.17,0,0.98, 0,0,0,1])
  ]);

  // CONFUSED
  clips.confused = new THREE.AnimationClip('confused', 1.5, [
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.3, 0.6, 0.9, 1.5], [0,0,0,1, 0,0,0.13,0.99, 0,0,-0.13,0.99, 0.09,0,0,0.99, 0,0,0,1])
  ]);

  // ANGRY
  clips.angry = new THREE.AnimationClip('angry', 1, [
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.2, 0.5, 1.0], [0,0,0,1, -0.04,0,0,0.99, 0,0,0,1, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.2, 0.5, 1.0], [0,0,0,1, 0.52,0,-0.52,0.67, 0,0,-0.17,0.98, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.2, 0.5, 1.0], [0,0,0,1, 0.52,0,0.52,0.67, 0,0,0.17,0.98, 0,0,0,1])
  ]);

  // LAUGH
  clips.laugh = new THREE.AnimationClip('laugh', 2, [
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.3, 0.6, 1.0, 2.0], [0,0,0,1, -0.14,0,0,0.99, 0,0,0,1, -0.09,0,0,0.99, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.3, 0.6, 1.0, 2.0], [0,0,0,1, 0.17,0.09,0,0.98, 0,-0.09,0,0.99, 0.04,0,0,0.99, 0,0,0,1])
  ]);

  // FALL
  clips.fall = new THREE.AnimationClip('fall', 2, [
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.5, 1.0, 2.0], [0,0,-1.57,0, -0.79,0,-1.57,0, -0.79,0,-1.57,0, 0,0,-1.57,0]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.5, 1.0, 2.0], [0,0,1.57,0, 0.79,0,1.57,0, 0.79,0,1.57,0, 0,0,1.57,0]),
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 0.5, 1.0, 2.0], [0,0,0,1, 0.79,0,0,0.61, 0.79,0,0,0.61, 0.79,0,0,0.61]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 0.5, 1.0, 2.0], [0,0,0,1, 0.79,0,0,0.61, 0.79,0,0,0.61, 0.79,0,0,0.61]),
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 1.0, 2.0], [0,0,0,1, 1.57,0,0,0, 1.57,0,0,0])
  ]);

  // DANCE
  clips.dance = new THREE.AnimationClip('dance', 2, [
    new THREE.QuaternionKeyframeTrack('torso.quaternion', [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
      [0,0,0,1, 0,0.26,0,0.97, 0,-0.26,0,0.97, 0,0.26,0,0.97, 0,-0.26,0,0.97, 0,0.26,0,0.97, 0,-0.26,0,0.97, 0,0.26,0,0.97, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftArm.quaternion', [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
      [0,0,0,1, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightArm.quaternion', [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
      [0,0,0,1, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0.71,0,-0.71,0, 0.71,0,0.71,0, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('leftLeg.quaternion', [0, 0.5, 1.0, 1.5, 2.0],
      [0,0,0,1, 0.35,0,0,0.94, 0,0,0,1, 0.35,0,0,0.94, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('rightLeg.quaternion', [0, 0.5, 1.0, 1.5, 2.0],
      [0,0,0,1, 0.35,0,0,0.94, 0,0,0,1, 0.35,0,0,0.94, 0,0,0,1]),
    new THREE.QuaternionKeyframeTrack('head.quaternion', [0, 0.5, 1.0, 1.5, 2.0],
      [0,0,0,1, 0.04,0.17,0,0.98, 0,-0.17,0,0.98, 0.04,0.17,0,0.98, 0,0,0,1])
  ]);

  return clips;
}

function animate() {
  if (!isPlaying) return;
  animationId = requestAnimationFrame(animate);

  const delta = 1 / FPS;
  currentTime += delta;

  // Update andiosDebug
  andiosDebug.currentTime = currentTime;

  // Update all character controllers
  characterControllers.forEach(({ mixer }) => {
    mixer.update(delta);
  });

  // Process timeline events
  TIMELINE.events.forEach(event => {
    if (Math.abs(event.time - currentTime) < 1/FPS) handleEvent(event);
  });

  controls.update();
  renderer.render(scene, camera);

  if (currentTime >= DURATION) stop();
}

function handleEvent(event) {
  switch (event.type) {
    case 'animation':
      const controller = characterControllers.get(event.payload.characterId);
      if (controller && controller.animations[event.payload.clipName]) {
        const action = controller.mixer.clipAction(controller.animations[event.payload.clipName]);
        action.reset().play();
      }
      break;
    case 'expression':
      // Face texture swap would go here
      break;
  }
}

function stop() { 
  isPlaying = false; 
  if (animationId) cancelAnimationFrame(animationId); 
}

export { init, animate, stop, scene, camera, renderer, currentTime, DURATION, FPS, andiosDebug };

if (typeof window !== 'undefined') {
  init().catch(console.error);
}
`;
    }
    generatePreviewHtml() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>andios v2 Preview - ${new Date().toISOString()}</title>
  <!-- Import map for Three.js module resolution -->
  <script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.165.0/build/three.module.js",
      "three/": "https://unpkg.com/three@0.165.0/",
      "three/examples/jsm/controls/OrbitControls.js": "https://unpkg.com/three@0.165.0/examples/jsm/controls/OrbitControls.js"
    }
  }
  </script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #0d0d1a; color: #f0f0f0; font-family: monospace; min-height: 100vh; overflow: hidden; }
    #canvas { width: 100%; height: 100vh; display: block; }
    .ui { position: fixed; top: 16px; left: 16px; right: 16px; display: flex; justify-content: space-between; z-index: 100; pointer-events: none; }
    .ui > * { pointer-events: auto; }
    .panel { background: rgba(26,26,46,0.95); border: 1px solid #2a2a4a; border-radius: 8px; padding: 12px 16px; backdrop-filter: blur(8px); }
    .title { background: linear-gradient(45deg, #ff69b4, #00ffff, #ffd700); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-weight: 700; font-size: 1.2rem; }
    .stats { display: flex; gap: 24px; font-size: 0.85rem; }
    .stat { color: #00ffff; font-weight: 600; }
    .controls { display: flex; gap: 8px; }
    .btn { width: 44px; height: 44px; border-radius: 50%; border: none; background: rgba(13,13,26,0.9); border: 1px solid #2a2a4a; color: #fff; cursor: pointer; font-size: 1.2rem; transition: all 0.15s; }
    .btn:hover { border-color: #ff69b4; background: rgba(255,105,180,0.1); }
    .btn.playing { background: linear-gradient(45deg, #ff69b4, #ff10f0); border-color: #ff69b4; animation: pulse 1.5s infinite; }
    @keyframes pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(255,105,180,0.4); } 50% { box-shadow: 0 0 0 12px rgba(255,105,180,0); } }
  </style>
</head>
<body>
  <canvas id="canvas"></canvas>
  <div class="ui">
    <div class="panel"><span class="title">andios v2</span></div>
    <div class="panel stats">
      <span>FPS: <span class="stat" id="fps">60</span></span>
      <span>Time: <span class="stat" id="time">0.00s</span></span>
      <span>Progress: <span class="stat" id="progress">0%</span></span>
    </div>
    <div class="panel controls">
      <button class="btn" id="rewind" title="Restart">⏮</button>
      <button class="btn" id="playpause" title="Play/Pause">▶</button>
      <button class="btn" id="stop" title="Stop">⏹</button>
      <button class="btn" id="forward" title="End">⏭</button>
    </div>
  </div>
  <script type="module" src="./animation.js"></script>
</body>
</html>`;
    }
}
// ============================================================================
// Convenience Functions
// ============================================================================
export async function runAndios(seed, config) {
    const pipeline = new AndiosPipeline(config);
    return pipeline.run(seed);
}
export function createCharacterDef(id, name, bodyType = 'R6', colors) {
    return {
        id,
        name,
        bodyType,
        colors: colors || { head: '#F5CDAB', torso: '#E01B24', leftArm: '#F5CDAB', rightArm: '#F5CDAB', leftLeg: '#00FFFF', rightLeg: '#00FFFF' },
        accessories: [{ id: 'face_uwu', type: 'face' }],
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: 1
    };
}
// ============================================================================
// vicX Rendering Engine Exports
// ============================================================================
export { VicXEngine, renderAnimation, getVicXEngine, vicxCLI, DEFAULT_VICX_CONFIG } from './vicx-engine/index.js';
// ============================================================================
// CLI Entry Point
// ============================================================================
async function main() {
    const args = process.argv.slice(2);
    const seed = {};
    const config = {};
    args.forEach((arg, i) => {
        const next = args[i + 1];
        if (arg === '--theme' && next)
            seed.theme = next;
        if (arg === '--duration' && next)
            seed.durationTarget = parseInt(next, 10);
        if (arg === '--chars' && next)
            seed.characters = parseInt(next, 10);
        if (arg === '--tone' && next)
            seed.tone = next;
        if (arg === '--output' && next)
            config.outputDir = next;
        if (arg === '--no-tts')
            config.enableTTS = false;
        if (arg === '--preview')
            config.enablePreview = true;
    });
    try {
        const manifest = await runAndios(seed, config);
        console.log('\n✅ Generation complete!');
        console.log(`📁 Output: ${config.outputDir || './output'}`);
        console.log(`📄 Manifest: ${path.join(config.outputDir || './output', 'manifest.json')}`);
        console.log(`🌐 Preview: ${path.join(config.outputDir || './output', 'preview.html')}`);
    }
    catch (error) {
        console.error('❌ Generation failed:', error);
        process.exit(1);
    }
}
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
//# sourceMappingURL=index.js.map