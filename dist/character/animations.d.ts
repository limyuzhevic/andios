/**
 * andios — Character Animation Clips
 * Exports DEFAULT_ANIMATION_CLIPS from factory for easy importing.
 * Also provides clip blending and transition utilities.
 */
import type { CharacterInstance, AnimationClipName, AnimationClip } from '../types.js';
import * as THREE from 'three';
export type { AnimationClipName, AnimationClip, Keyframe } from '../types.js';
export { DEFAULT_ANIMATION_CLIPS } from './factory.js';
export declare function createThreeAnimationClip(clip: AnimationClip, boneMap: Record<string, string>): THREE.AnimationClip;
export declare function createAllAnimationClips(character: CharacterInstance): Map<AnimationClipName, THREE.AnimationClip>;
export declare function setupAnimationMixer(character: CharacterInstance): {
    mixer: THREE.AnimationMixer;
    clips: Map<AnimationClipName, THREE.AnimationClip>;
    actions: Map<AnimationClipName, THREE.AnimationAction>;
};
export type AnimationState = AnimationClipName | 'transitioning';
export interface AnimationController {
    currentState: AnimationState;
    currentAction: THREE.AnimationAction | null;
    targetState: AnimationState | null;
    transitionDuration: number;
    play(state: AnimationClipName, transitionDuration?: number): void;
    update(delta: number): void;
    stop(): void;
}
export declare function createAnimationController(character: CharacterInstance): AnimationController;
//# sourceMappingURL=animations.d.ts.map