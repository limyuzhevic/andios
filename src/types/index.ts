/**
 * andios v2 — Core Type Definitions
 * Lightweight, 60 FPS, cross-platform types
 */

// ============================================================================
// Configuration Types
// ============================================================================

export interface AndiosConfig {
  version: string;
  pipeline: PipelineConfig;
  rendering: RenderingConfig;
  character: CharacterConfig;
  animation: AnimationConfig;
  audio: AudioConfig;
  story: StoryConfig;
  output: OutputConfig;
  preview: PreviewConfig;
  performance: PerformanceConfig;
}

export interface PipelineConfig {
  targetFps: number;
  maxDuration: number;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  shadows: boolean;
  bloom: boolean;
  antialias: boolean;
}

export interface RenderingConfig {
  width: number;
  height: number;
  pixelRatio: number;
  backgroundColor: string;
  camera: CameraConfig;
  lighting: LightingConfig;
}

export interface CameraConfig {
  type: 'perspective' | 'orthographic';
  fov: number;
  near: number;
  far: number;
  position: [number, number, number];
  target: [number, number, number];
}

export interface LightingConfig {
  ambient: { color: string; intensity: number };
  directional: { color: string; intensity: number; position: [number, number, number] };
  hemisphere: { skyColor: string; groundColor: string; intensity: number };
}

export interface CharacterConfig {
  defaultBodyType: 'R6' | 'R15';
  style: 'blocky' | 'smooth';
  material: MaterialConfig;
  colors: ColorPaletteConfig;
}

export interface MaterialConfig {
  type: string;
  roughness: number;
  metalness: number;
  flatShading: boolean;
}

export interface ColorPaletteConfig {
  skinTones: string[];
  brightPalette: string[];
  darkPalette: string[];
}

export interface AnimationConfig {
  defaultFps: number;
  interpolation: 'linear' | 'cubic' | 'step';
  keyframeQuantization: boolean;
  emoteLibrary: string[];
}

export interface AudioConfig {
  tts: TTSConfig;
  sfx: SFXConfig;
  bgm: BGMConfig;
  masterVolume: number;
}

export interface TTSConfig {
  engine: 'fish-audio' | 'elevenlabs' | 'web' | 'none';
  voice: string;
  speed: number;
  pitch: number;
  energy: number;
  sampleRate: number;
  fishAudio?: FishAudioConfig;
  elevenlabs?: ElevenLabsConfig;
}

export interface FishAudioConfig {
  apiKey: string;
  baseUrl?: string;
  referenceId?: string; // For voice cloning
  latency?: 'balanced' | 'optimized';
}

export interface ElevenLabsConfig {
  apiKey: string;
  voiceId: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
}

export interface SFXConfig {
  enabled: boolean;
  volume: number;
}

export interface BGMConfig {
  enabled: boolean;
  volume: number;
}

export interface StoryConfig {
  templates: string[];
  uwuIntensity: number;
  memeMode: boolean;
}

export interface OutputConfig {
  directory: string;
  formats: string[];
  generatePreview: boolean;
  generateManifest: boolean;
}

export interface PreviewConfig {
  enabled: boolean;
  port: number;
  autoOpen: boolean;
  headless: boolean;
}

export interface PerformanceConfig {
  maxCharacters: number;
  maxKeyframesPerClip: number;
  textureSize: number;
  geometryDetail: 'low' | 'medium' | 'high';
}

// ============================================================================
// Story Types
// ============================================================================

export type StoryPhase = 'start' | 'climax' | 'ending';
export type Emotion = 'uwu' | 'excited' | 'neutral' | 'sad' | 'angry' | 'surprised' | 'laugh' | 'confused' | 'celebrate';

export interface StoryBeat {
  phase: StoryPhase;
  description: string;
  duration: number;
  camera?: CameraAction;
  effects?: string[];
}

export interface CameraAction {
  type: 'follow' | 'pan' | 'zoom' | 'shake' | 'orbit';
  target?: string;
  duration?: number;
  params?: Record<string, number>;
}

export interface DialogueLine {
  id: string;
  characterId: string;
  line: string;
  timestamp: number;
  emotion: Emotion;
  audioCue?: string;
  lipSync?: LipSyncData;
}

export interface LipSyncData {
  phonemes: Phoneme[];
  duration: number;
}

export interface Phoneme {
  symbol: string;
  start: number;
  end: number;
}

export interface Story {
  id: string;
  title: string;
  durationSeconds: number;
  beats: StoryBeat[];
  dialogue: DialogueLine[];
  searchQueries?: string[];
  metadata: StoryMetadata;
}

export interface StoryMetadata {
  generatedAt: string;
  seed?: string;
  style?: 'comedic' | 'dramatic' | 'meme' | 'educational' | 'wholesome' | 'chaotic';
  templateId?: string;
  characters: number;
  fps: number;
  captions?: CaptionManifest;
}

export interface CaptionManifest {
  srtPath: string;
  vttPath: string;
  jsonPath: string;
  language: string;
  generatedAt: string;
}

export interface CaptionEntry {
  index: number;
  startTime: number; // seconds
  endTime: number; // seconds
  text: string;
  characterId?: string;
  characterName?: string;
}

// ============================================================================
// Character Types
// ============================================================================

export type BodyType = 'R6' | 'R15';
export type AccessoryType = 'hat' | 'face' | 'back' | 'waist' | 'shoulder' | 'front' | 'neck' | 'hair';

export interface CharacterColors {
  head: string;
  torso: string;
  leftArm: string;
  rightArm: string;
  leftLeg: string;
  rightLeg: string;
}

export interface AccessoryRef {
  id: string;
  type: AccessoryType;
  variant?: string;
  color?: string;
}

export interface Character {
  id: string;
  name: string;
  bodyType: BodyType;
  colors: CharacterColors;
  accessories: AccessoryRef[];
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  personality?: PersonalityTraits;
  faceReference?: FaceReference;
  voiceProfile?: VoiceProfile;
}

export interface FaceReference {
  imagePath: string; // Path to reference image
  faceRect?: [number, number, number, number]; // x, y, width, height (normalized 0-1)
  eyePositions?: [[number, number], [number, number]]; // Left eye, right eye (normalized)
  mouthPosition?: [number, number]; // Mouth center (normalized)
  expressionMap?: Record<Emotion, [number, number, number, number]>; // Emotion -> face rect
}

export interface VoiceProfile {
  engine: 'fish-audio' | 'elevenlabs';
  voiceId: string;
  referenceAudioPath?: string; // For voice cloning
  speed?: number;
  pitch?: number;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
}

export interface PersonalityTraits {
  energy: number;
  expressiveness: number;
  speed: number;
  quirkiness: number;
}

export interface CharacterInstance {
  id: string;
  name: string;
  bodyType: BodyType;
  group: any; // THREE.Group
  parts: Map<string, any>; // THREE.Mesh
  joints: Map<string, any>; // THREE.Object3D
  colors: CharacterColors;
  animations: Map<string, any>; // THREE.AnimationClip
  mixer: any; // THREE.AnimationMixer
  scale: number;
  faceReference?: FaceReference;
  voiceProfile?: VoiceProfile;
}

// ============================================================================
// Animation Types
// ============================================================================

export type AnimationClipName = 
  | 'idle' | 'walk' | 'run' | 'jump' | 'wave' | 'dance' 
  | 'uwu_pose' | 'excited_jump' | 'sad_slump' | 'point' | 'sit' | 'fall'
  | 'celebrate' | 'confused' | 'angry' | 'laugh' | 'custom';

export interface Keyframe {
  time: number;
  bone: string;
  rotation: [number, number, number];
  position?: [number, number, number];
  scale?: [number, number, number];
}

export interface AnimationClip {
  name: AnimationClipName;
  duration: number;
  loop: boolean;
  fps: number;
  keyframes: Keyframe[];
  events?: AnimationEvent[];
}

export interface AnimationEvent {
  time: number;
  type: 'sfx' | 'particle' | 'camera' | 'expression' | 'custom';
  payload: Record<string, any>;
}

export interface TimelineEvent {
  time: number;
  type: 'animation' | 'dialogue' | 'sfx' | 'camera' | 'expression' | 'effect';
  payload: {
    characterId?: string;
    clipName?: AnimationClipName;
    dialogueIndex?: number;
    sfxId?: string;
    cameraTarget?: [number, number, number];
    emotion?: Emotion;
    effectId?: string;
    customData?: any;
  };
}

export interface AnimationTimeline {
  id: string;
  duration: number;
  fps: number;
  events: TimelineEvent[];
  characters: Character[];
  audioTracks: AudioTrack[];
  dialogue?: DialogueLine[]; // Reference to story dialogue
  captions?: CaptionEntry[];
}

export interface AudioTrack {
  id: string;
  type: 'tts' | 'sfx' | 'bgm';
  characterId?: string;
  startTime: number;
  duration: number;
  filePath?: string;
  text?: string;
  volume: number;
  loop: boolean;
  captionEntry?: CaptionEntry;
}

// ============================================================================
// Asset Types
// ============================================================================

export interface AssetManifest {
  version: number;
  audio: AudioManifest;
  accessories: AccessoryManifest[];
  environments: EnvironmentManifest[];
  materials: MaterialManifest[];
  effects: EffectManifest[];
}

export interface AudioManifest {
  tts: TTSVoiceManifest;
  sfx: SfxManifest[];
  bgm: BgmManifest[];
}

export interface TTSVoiceManifest {
  id: string;
  engine: string;
  voice: string;
  params: Record<string, number>;
  description: string;
}

export interface SfxManifest {
  id: string;
  file: string;
  volume: number;
  loop?: boolean;
  description: string;
  tags: string[];
}

export interface BgmManifest {
  id: string;
  file: string;
  volume: number;
  loop: boolean;
  description: string;
}

export interface AccessoryManifest {
  id: string;
  type: AccessoryType;
  name: string;
  geometry: Record<string, GeometryDef>;
  material: string;
  color: string;
  attachPoint: string;
  animated?: boolean;
  animation?: string;
  variants?: Record<string, VariantDef>;
}

export interface VariantDef {
  texture?: string;
  color?: string;
  geometry?: Record<string, GeometryDef>;
}

export interface EnvironmentManifest {
  id: string;
  type: 'environment' | 'prop' | 'skybox';
  name: string;
  geometry: Record<string, GeometryDef>;
  material: string;
  color: string;
  animated?: boolean;
  animation?: string;
}

export interface GeometryDef {
  type: string;
  args: number[];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

export interface MaterialManifest {
  id: string;
  name: string;
  type: string;
  properties: Record<string, any>;
  variants?: Record<string, Record<string, any>>;
}

export interface EffectManifest {
  id: string;
  type: 'particle' | 'trail' | 'glow' | 'screen';
  config: Record<string, any>;
}

// ============================================================================
// Output Types
// ============================================================================

export interface GenerationManifest {
  id: string;
  story: string;
  characters: string;
  animation: string;
  timeline: string;
  audio: string[];
  assets: string[];
  captions?: string[]; // SRT, VTT, JSON paths
  duration: number;
  fps: number;
  generatedAt: string;
  config: Partial<AndiosConfig>;
}

export interface RenderJob {
  id: string;
  manifest: GenerationManifest;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  outputPath?: string;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

// ============================================================================
// Preview Types
// ============================================================================

export interface PreviewMessage {
  type: 'init' | 'frame' | 'progress' | 'complete' | 'error' | 'control';
  payload: any;
}

export interface PreviewRuntimeConfig {
  width: number;
  height: number;
  fps: number;
  quality: number;
  showStats: boolean;
  showGrid: boolean;
}

// ============================================================================
// Audio Types
// ============================================================================

export interface TTSOptions {
  text: string;
  voice?: string;
  speed?: number;
  pitch?: number;
  energy?: number;
  outputPath?: string;
  speakerId?: number;
  sampleRate?: number;
  referenceAudioPath?: string;
  voiceProfile?: VoiceProfile;
  characterId?: string;
}

export interface TTSResult {
  audioPath: string;
  duration: number;
  sampleRate: number;
  phonemes?: Phoneme[];
}

export interface TTSVoice {
  id: string;
  name: string;
  language: string;
  quality: 'low' | 'medium' | 'high';
  sampleRate: number;
  speakerCount: number;
  engine: 'fish-audio' | 'elevenlabs';
  metadata?: Record<string, any>;
  path?: string;
  configPath?: string;
}

export interface CloudTTSOptions extends TTSOptions {
  voiceProfile?: VoiceProfile;
  referenceAudioPath?: string;
  characterId?: string;
}

export interface CloudTTSResult extends TTSResult {
  captionEntry?: {
    startTime: number;
    endTime: number;
    text: string;
  };
}

export interface LoadedAssets {
  audio: AudioManifest;
  accessories: AccessoryManifest[];
  environments: EnvironmentManifest[];
  materials: MaterialManifest[];
  effects: EffectManifest[];
}

export interface AudioTrack {
  id: string;
  type: 'tts' | 'sfx' | 'bgm';
  characterId?: string;
  startTime: number;
  duration: number;
  filePath?: string;
  text?: string;
  volume: number;
  loop: boolean;
  captionEntry?: CaptionEntry;
}

// ============================================================================
// Utility Types
// ============================================================================

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Color {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export type Dict<T> = Record<string, T>;

// Force module compilation with runtime export
export const TYPES_VERSION = '2.0.0';
export const typeRegistry = {
  AndiosConfig: 'AndiosConfig',
  PipelineConfig: 'PipelineConfig',
  RenderingConfig: 'RenderingConfig',
  CharacterConfig: 'CharacterConfig',
  AnimationConfig: 'AnimationConfig',
  AudioConfig: 'AudioConfig',
  StoryConfig: 'StoryConfig',
  OutputConfig: 'OutputConfig',
  PreviewConfig: 'PreviewConfig',
  PerformanceConfig: 'PerformanceConfig',
  Character: 'Character',
  CharacterInstance: 'CharacterInstance',
  Story: 'Story',
  AnimationTimeline: 'AnimationTimeline',
  AssetManifest: 'AssetManifest',
} as const;

// Type guard functions (also serve as runtime exports)
export function isR6(bodyType: BodyType): bodyType is 'R6' {
  return bodyType === 'R6';
}

export function isR15(bodyType: BodyType): bodyType is 'R15' {
  return bodyType === 'R15';
}

export function isValidEmotion(emotion: string): emotion is Emotion {
  return ['uwu', 'excited', 'neutral', 'sad', 'angry', 'surprised', 'laugh', 'confused', 'celebrate'].includes(emotion);
}

// Runtime type check helpers
export function isCharacter(obj: any): obj is Character {
  return obj && typeof obj.id === 'string' && typeof obj.name === 'string';
}

export function isStory(obj: any): obj is Story {
  return obj && typeof obj.id === 'string' && typeof obj.title === 'string';
}

// Force runtime module emission - this class ensures the JS file is not empty
export class TypesModule {
  static version = '2.0.0';
  static getRegistry() {
    return typeRegistry;
  }
}