/**
 * andios — Core Type Definitions
 * Shared types across story, character, animation, and asset modules.
 */

// ============================================================================
// Story Types
// ============================================================================

export type StoryPhase = 'start' | 'climax' | 'ending';
export type Emotion = 'uwu' | 'excited' | 'neutral' | 'sad' | 'angry' | 'surprised';

export interface StoryBeat {
  phase: StoryPhase;
  description: string;
  duration: number; // seconds
}

export interface DialogueLine {
  characterId: string;
  line: string;
  timestamp: number; // seconds from start
  emotion: Emotion;
  audioCue?: string; // references set/audio manifest ID
}

export interface StoryTemplate {
  id: string;
  name: string;
  theme: StorySeed['theme'];
  beats: Omit<StoryBeat, 'duration'>[];
  dialogueTemplates: DialogueTemplate[];
  minDuration: number;
  maxDuration: number;
}

export interface DialogueTemplate {
  characterRole: 'protagonist' | 'sidekick' | 'narrator' | 'antagonist';
  emotion: Emotion;
  lines: string[];
  triggerPhase: 'start' | 'climax' | 'ending';
}

export interface Story {
  title: string;
  durationSeconds: number; // must be < 60
  beats: StoryBeat[];
  dialogue: DialogueLine[];
  searchQueries?: string[];
  metadata?: {
    generatedAt: string;
    seed?: string;
    style?: 'comedic' | 'dramatic' | 'meme' | 'educational';
  };
}

// ============================================================================
// Character Types
// ============================================================================

export type BodyType = 'R6' | 'R15';

export interface CharacterColors {
  head: string; // hex
  torso: string;
  leftArm: string;
  rightArm: string;
  leftLeg: string;
  rightLeg: string;
}

export interface AccessoryRef {
  id: string; // matches set/accessories/*.json id
  type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder';
}

export interface Character {
  id: string;
  name: string;
  bodyType: BodyType;
  colors: CharacterColors;
  accessories: AccessoryRef[];
  position?: [number, number, number]; // initial world position
  rotation?: [number, number, number]; // initial world rotation (euler degrees)
}

export interface CharacterInstance {
  id: string;
  name: string;
  bodyType: BodyType;
  group: any; // THREE.Group
  parts: Record<string, any>; // THREE.Mesh
  joints: Map<string, any>; // THREE.Object3D
  colors: CharacterColors;
}

// ============================================================================
// Animation Types
// ============================================================================

export type AnimationClipName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'wave'
  | 'dance'
  | 'uwu_pose'
  | 'excited_jump'
  | 'sad_slump'
  | 'point'
  | 'sit'
  | 'fall';

export interface Keyframe {
  time: number; // seconds
  bone: string; // bone name (e.g., 'leftArm', 'head', 'torso')
  rotation: [number, number, number]; // euler degrees
  position?: [number, number, number]; // offset from rest
}

export interface AnimationClip {
  name: AnimationClipName;
  duration: number; // seconds
  loop: boolean;
  keyframes: Keyframe[];
  fps: number; // target 12-15 for Roblox feel
}

export interface TimelineEvent {
  time: number; // seconds
  type: 'animation' | 'dialogue' | 'sfx' | 'camera' | 'expression';
  payload: {
    characterId?: string;
    clipName?: AnimationClipName;
    dialogueIndex?: number;
    sfxId?: string;
    cameraTarget?: [number, number, number];
    emotion?: Emotion;
  };
}

export interface AnimationTimeline {
  duration: number;
  fps: number;
  events: TimelineEvent[];
  characters: Character[];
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
}

export interface AudioManifest {
  voice: VoiceAsset;
  sfx: SfxAsset[];
  bgm: BgmAsset[];
}

export interface VoiceAsset {
  id: string;
  provider: 'elevenlabs' | 'local';
  voiceId: string;
  settings: Record<string, number | boolean | string>;
  description: string;
  file: string;
}

export interface SfxAsset {
  id: string;
  file: string;
  volume: number;
  loop?: boolean;
  description: string;
}

export interface BgmAsset {
  id: string;
  file: string;
  volume: number;
  loop: boolean;
  description: string;
}

export interface AccessoryManifest {
  id: string;
  type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder';
  name: string;
  geometry: Record<string, GeometryDef>;
  material: string; // material manifest id
  color: string;
  attachPoint: 'head' | 'torso' | 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';
  animated?: boolean;
  animation?: string;
  emoteVariants?: Record<string, { texture: string }>;
}

export interface EnvironmentManifest {
  id: string;
  type: 'environment' | 'prop';
  name: string;
  geometry: Record<string, GeometryDef>;
  material: string;
  color: string;
  grid?: GridDef;
  spawnLocation?: SpawnLocationDef;
  animated?: boolean;
}

export interface GeometryDef {
  type: 'BoxGeometry' | 'CylinderGeometry' | 'SphereGeometry' | 'PlaneGeometry' | 'CapsuleGeometry' | 'TorusGeometry' | 'ConeGeometry';
  args: number[];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

export interface GridDef {
  enabled: boolean;
  cellSize: number;
  color: string;
  opacity: number;
}

export interface SpawnLocationDef {
  geometry: Record<string, GeometryDef>;
  material: string;
  color: string;
  forceField: boolean;
}

export interface MaterialManifest {
  id: string;
  name: string;
  type: 'MeshStandardMaterial' | 'MeshBasicMaterial' | 'MeshPhongMaterial' | 'MeshToonMaterial';
  properties: Record<string, unknown>;
  variants?: Record<string, Record<string, unknown>>;
}

// ============================================================================
// Story Generation Types
// ============================================================================

export interface StorySeed {
  theme?: 'friendship' | 'adventure' | 'comedy' | 'mystery' | 'tycoon' | 'obby' | 'roleplay' | 'random';
  characters?: number;
  setting?: string;
  durationTarget?: number;
  tone?: 'wholesome' | 'chaotic' | 'dramatic' | 'meme' | 'educational';
  requiredElements?: string[];
}

export interface GeneratedStory extends Story {
  seed: StorySeed;
  templateId: string;
}

// ============================================================================
// Output / Manifest Types
// ============================================================================

export interface GenerationManifest {
  story: string; // path to story.json
  characters: string; // path to characters.json
  animation: string; // path to animation.js
  assets: string[]; // paths to required set/ assets
  duration: number;
  fps: number;
  generatedAt: string;
}

// ============================================================================
// Three.js Runtime Types (for generated animation.js)
// ============================================================================

export interface RuntimeCharacter {
  id: string;
  group: any; // THREE.Group
  bones: Map<string, any>; // THREE.Bone / Object3D
  mixer: any; // THREE.AnimationMixer
  clips: Map<string, any>; // THREE.AnimationClip
}

export interface RuntimeScene {
  scene: any; // THREE.Scene
  camera: any; // THREE.Camera
  renderer: any; // THREE.WebGLRenderer / OffscreenCanvas
  characters: Map<string, RuntimeCharacter>;
  audio: any; // AudioManager
  timeline: AnimationTimeline;
  currentTime: number;
}