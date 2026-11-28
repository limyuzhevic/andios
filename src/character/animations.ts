/**
 * andios — Character Animation Clips
 * Exports DEFAULT_ANIMATION_CLIPS from factory for easy importing.
 * Also provides clip blending and transition utilities.
 */

import { DEFAULT_ANIMATION_CLIPS } from './factory.js';
import type { CharacterInstance, AnimationClipName, AnimationClip, Keyframe } from '../types.js';
import * as THREE from 'three';

// Re-export types
export type { AnimationClipName, AnimationClip, Keyframe } from '../types.js';
export { DEFAULT_ANIMATION_CLIPS } from './factory.js';

// ============================================================================
// Three.js AnimationClip Conversion
// ============================================================================

export function createThreeAnimationClip(clip: AnimationClip, boneMap: Record<string, string>): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];

  // Group keyframes by bone
  const byBone = new Map<string, Keyframe[]>();
  clip.keyframes.forEach((kf: Keyframe) => {
    const mappedBone = boneMap[kf.bone] || kf.bone;
    if (!byBone.has(mappedBone)) byBone.set(mappedBone, []);
    byBone.get(mappedBone)!.push(kf);
  });

  byBone.forEach((keyframes: Keyframe[], boneName: string) => {
    // Sort by time
    keyframes.sort((a: Keyframe, b: Keyframe) => a.time - b.time);

    const times: number[] = [];
    const values: number[] = [];

    keyframes.forEach((kf: Keyframe) => {
      times.push(kf.time);
      // Convert euler degrees to quaternion
      const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(kf.rotation[0]),
        THREE.MathUtils.degToRad(kf.rotation[1]),
        THREE.MathUtils.degToRad(kf.rotation[2]),
        'XYZ'
      );
      const quat = new THREE.Quaternion().setFromEuler(euler);
      values.push(quat.x, quat.y, quat.z, quat.w);
    });

    const track = new THREE.QuaternionKeyframeTrack(
      `${boneName}.quaternion`,
      times,
      values
    );
    tracks.push(track);

    // Position tracks if any
    const posKeyframes = keyframes.filter((kf: Keyframe) => kf.position);
    if (posKeyframes.length > 0) {
      const posTimes: number[] = [];
      const posValues: number[] = [];
      posKeyframes.forEach((kf: Keyframe) => {
        posTimes.push(kf.time);
        posValues.push(kf.position![0], kf.position![1], kf.position![2]);
      });
      const posTrack = new THREE.VectorKeyframeTrack(
        `${boneName}.position`,
        posTimes,
        posValues
      );
      tracks.push(posTrack);
    }
  });

  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

export function createAllAnimationClips(
  character: CharacterInstance
): Map<AnimationClipName, THREE.AnimationClip> {
  const boneMap = getBoneMap(character.bodyType);
  const clips = new Map<AnimationClipName, THREE.AnimationClip>();

  (Object.keys(DEFAULT_ANIMATION_CLIPS) as AnimationClipName[]).forEach((name) => {
    const clip = DEFAULT_ANIMATION_CLIPS[name];
    clips.set(name, createThreeAnimationClip(clip, boneMap));
  });

  return clips;
}

// ============================================================================
// Animation Mixer Setup
// ============================================================================

export function setupAnimationMixer(
  character: CharacterInstance
): { mixer: THREE.AnimationMixer; clips: Map<AnimationClipName, THREE.AnimationClip>; actions: Map<AnimationClipName, THREE.AnimationAction> } {
  const mixer = new THREE.AnimationMixer(character.group);
  const clips = createAllAnimationClips(character);
  const actions = new Map<AnimationClipName, THREE.AnimationAction>();

  clips.forEach((clip: THREE.AnimationClip, name: AnimationClipName) => {
    const action = mixer.clipAction(clip);
    action.clampWhenFinished = true;
    // Get loop from our custom clip data
    const customClip = DEFAULT_ANIMATION_CLIPS[name];
    action.loop = customClip?.loop ? THREE.LoopRepeat : THREE.LoopOnce;
    actions.set(name, action);
  });

  return { mixer, clips, actions };
}

// ============================================================================
// Animation State Machine
// ============================================================================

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

export function createAnimationController(
  character: CharacterInstance
): AnimationController {
  const { mixer, actions } = setupAnimationMixer(character);
  let currentState: AnimationState = 'idle';
  let currentAction: THREE.AnimationAction | null = actions.get('idle') ?? null;
  let targetState: AnimationState | null = null;
  let transitionDuration = 0.15; // seconds

  // Start idle
  if (currentAction) {
    currentAction.play();
  }

  return {
    get currentState() { return currentState; },
    get currentAction() { return currentAction; },
    get targetState() { return targetState; },
    get transitionDuration() { return transitionDuration; },

    play(state: AnimationClipName, transition = 0.15) {
      const nextAction = actions.get(state);
      if (!nextAction) {
        console.warn(`Animation ${state} not found`);
        return;
      }

      if (currentAction === nextAction) {
        if (!currentAction.isRunning()) currentAction.play();
        return;
      }

      targetState = state;
      transitionDuration = transition;

      if (currentAction) {
        currentAction.crossFadeTo(nextAction, transition, true);
      } else {
        nextAction.play();
      }

      currentAction = nextAction;
      currentState = 'transitioning';

      // Reset after transition
      setTimeout(() => {
        currentState = state;
        targetState = null;
      }, transition * 1000);
    },

    update(delta: number) {
      mixer.update(delta);
    },

    stop() {
      if (currentAction) {
        currentAction.stop();
        currentAction = null;
      }
      mixer.stopAllAction();
    },
  };
}

// ============================================================================
// Bone Map Helper (re-export from factory)
// ============================================================================

function getBoneMap(bodyType: 'R6' | 'R15'): Record<string, string> {
  if (bodyType === 'R6') {
    return {
      head: 'head',
      torso: 'torso',
      leftArm: 'leftArm',
      rightArm: 'rightArm',
      leftLeg: 'leftLeg',
      rightLeg: 'rightLeg',
      leftShoulder: 'leftShoulder',
      rightShoulder: 'rightShoulder',
      leftHip: 'leftHip',
      rightHip: 'rightHip',
      neck: 'neck',
    };
  }
  return {
    head: 'head',
    torso: 'upperTorso',
    upperTorso: 'upperTorso',
    lowerTorso: 'lowerTorso',
    leftArm: 'leftUpperArm',
    leftUpperArm: 'leftUpperArm',
    leftLowerArm: 'leftLowerArm',
    leftHand: 'leftHand',
    rightArm: 'rightUpperArm',
    rightUpperArm: 'rightUpperArm',
    rightLowerArm: 'rightLowerArm',
    rightHand: 'rightHand',
    leftLeg: 'leftUpperLeg',
    leftUpperLeg: 'leftUpperLeg',
    leftLowerLeg: 'leftLowerLeg',
    leftFoot: 'leftFoot',
    rightLeg: 'rightUpperLeg',
    rightUpperLeg: 'rightUpperLeg',
    rightLowerLeg: 'rightLowerLeg',
    rightFoot: 'rightFoot',
    leftShoulder: 'leftShoulder',
    leftElbow: 'leftElbow',
    leftWrist: 'leftWrist',
    rightShoulder: 'rightShoulder',
    rightElbow: 'rightElbow',
    rightWrist: 'rightWrist',
    leftHip: 'leftHip',
    leftKnee: 'leftKnee',
    leftAnkle: 'leftAnkle',
    rightHip: 'rightHip',
    rightKnee: 'rightKnee',
    rightAnkle: 'rightAnkle',
    waist: 'waist',
    neck: 'neck',
  };
}