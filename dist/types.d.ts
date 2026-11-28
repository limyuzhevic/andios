/**
 * andios — Core Type Definitions
 * Shared types across story, character, animation, and asset modules.
 */
export type StoryPhase = 'start' | 'climax' | 'ending';
export type Emotion = 'uwu' | 'excited' | 'neutral' | 'sad' | 'angry' | 'surprised';
export interface StoryBeat {
    phase: StoryPhase;
    description: string;
    duration: number;
}
export interface DialogueLine {
    characterId: string;
    line: string;
    timestamp: number;
    emotion: Emotion;
    audioCue?: string;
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
    durationSeconds: number;
    beats: StoryBeat[];
    dialogue: DialogueLine[];
    searchQueries?: string[];
    metadata?: {
        generatedAt: string;
        seed?: string;
        style?: 'comedic' | 'dramatic' | 'meme' | 'educational';
    };
}
export type BodyType = 'R6' | 'R15';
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
    type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder';
}
export interface Character {
    id: string;
    name: string;
    bodyType: BodyType;
    colors: CharacterColors;
    accessories: AccessoryRef[];
    position?: [number, number, number];
    rotation?: [number, number, number];
}
export interface CharacterInstance {
    id: string;
    name: string;
    bodyType: BodyType;
    group: any;
    parts: Record<string, any>;
    joints: Map<string, any>;
    colors: CharacterColors;
}
export type AnimationClipName = 'idle' | 'walk' | 'run' | 'jump' | 'wave' | 'dance' | 'uwu_pose' | 'excited_jump' | 'sad_slump' | 'point' | 'sit' | 'fall';
export interface Keyframe {
    time: number;
    bone: string;
    rotation: [number, number, number];
    position?: [number, number, number];
}
export interface AnimationClip {
    name: AnimationClipName;
    duration: number;
    loop: boolean;
    keyframes: Keyframe[];
    fps: number;
}
export interface TimelineEvent {
    time: number;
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
    material: string;
    color: string;
    attachPoint: 'head' | 'torso' | 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';
    animated?: boolean;
    animation?: string;
    emoteVariants?: Record<string, {
        texture: string;
    }>;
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
export interface GenerationManifest {
    story: string;
    characters: string;
    animation: string;
    assets: string[];
    duration: number;
    fps: number;
    generatedAt: string;
}
export interface RuntimeCharacter {
    id: string;
    group: any;
    bones: Map<string, any>;
    mixer: any;
    clips: Map<string, any>;
}
export interface RuntimeScene {
    scene: any;
    camera: any;
    renderer: any;
    characters: Map<string, RuntimeCharacter>;
    audio: any;
    timeline: AnimationTimeline;
    currentTime: number;
}
//# sourceMappingURL=types.d.ts.map