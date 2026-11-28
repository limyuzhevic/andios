/**
 * andios v2 — Animation System (60 FPS)
 * Handles three.js animation mixer, timeline, and playback
 */

import * as THREE from 'three';
import type {
  CharacterInstance, AnimationClip, AnimationClipName, Keyframe,
  AnimationTimeline, TimelineEvent, AnimationEvent
} from '../types';
import { getBoneMap } from '../generation/character.js';

// ============================================================================
// Animation Clip Conversion (Keyframes -> THREE.AnimationClip)
// ============================================================================

export function createThreeAnimationClip(clip: AnimationClip, bodyType: 'R6' | 'R15'): THREE.AnimationClip {
  const boneMap = getBoneMap(bodyType);
  const tracks: THREE.KeyframeTrack[] = [];

  // Group keyframes by bone
  const byBone = new Map<string, Keyframe[]>();
  clip.keyframes.forEach((kf: Keyframe) => {
    const mappedBone = boneMap[kf.bone] || kf.bone;
    if (!byBone.has(mappedBone)) byBone.set(mappedBone, []);
    byBone.get(mappedBone)!.push(kf);
  });

  byBone.forEach((keyframes: Keyframe[], boneName: string) => {
    keyframes.sort((a: Keyframe, b: Keyframe) => a.time - b.time);

    const times: number[] = [];
    const rotValues: number[] = [];
    const posValues: number[] = [];
    const scaleValues: number[] = [];

    keyframes.forEach((kf: Keyframe) => {
      times.push(kf.time);
      
      // Rotation to quaternion
      const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(kf.rotation[0]),
        THREE.MathUtils.degToRad(kf.rotation[1]),
        THREE.MathUtils.degToRad(kf.rotation[2]),
        'XYZ'
      );
      const quat = new THREE.Quaternion().setFromEuler(euler);
      rotValues.push(quat.x, quat.y, quat.z, quat.w);

      if (kf.position) {
        posValues.push(kf.position[0], kf.position[1], kf.position[2]);
      }
      if (kf.scale) {
        scaleValues.push(kf.scale[0], kf.scale[1], kf.scale[2]);
      }
    });

    // Rotation track
    tracks.push(new THREE.QuaternionKeyframeTrack(
      `${boneName}.quaternion`, times, rotValues
    ));

    // Position track
    if (posValues.length > 0) {
      tracks.push(new THREE.VectorKeyframeTrack(
        `${boneName}.position`, times, posValues
      ));
    }

    // Scale track
    if (scaleValues.length > 0) {
      tracks.push(new THREE.VectorKeyframeTrack(
        `${boneName}.scale`, times, scaleValues
      ));
    }
  });

  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

export function createAllThreeClips(character: CharacterInstance): Map<string, THREE.AnimationClip> {
  const clips = new Map<string, THREE.AnimationClip>();
  character.animations.forEach((clip: AnimationClip, name: string) => {
    clips.set(name, createThreeAnimationClip(clip, character.bodyType));
  });
  return clips;
}

// ============================================================================
// Animation Controller (State Machine)
// ============================================================================

export interface AnimationState {
  currentClip: AnimationClipName | null;
  previousClip: AnimationClipName | null;
  isTransitioning: boolean;
  transitionProgress: number;
  transitionDuration: number;
  time: number;
  weight: number;
}

export class AnimationController {
  private mixer: THREE.AnimationMixer;
  private clips: Map<string, THREE.AnimationClip>;
  private clipInfos: Map<string, { loop: boolean; duration: number }>;
  private actions: Map<string, THREE.AnimationAction>;
  private state: AnimationState;
  private character: CharacterInstance;

  constructor(character: CharacterInstance) {
    this.character = character;
    this.mixer = new THREE.AnimationMixer(character.group);
    this.clips = createAllThreeClips(character);
    this.clipInfos = new Map();
    
    // Store loop info from original animations
    character.animations.forEach((clip: AnimationClip, name: string) => {
      this.clipInfos.set(name, { loop: clip.loop, duration: clip.duration });
    });
    
    this.actions = new Map();
    this.state = {
      currentClip: null,
      previousClip: null,
      isTransitioning: false,
      transitionProgress: 0,
      transitionDuration: 0.15,
      time: 0,
      weight: 1
    };

    this.initializeActions();
    this.play('idle');
  }

  private initializeActions(): void {
    this.clips.forEach((threeClip, name) => {
      const action = this.mixer.clipAction(threeClip);
      const info = this.clipInfos.get(name);
      action.clampWhenFinished = !(info?.loop ?? true);
      action.loop = (info?.loop ?? true) ? THREE.LoopRepeat : THREE.LoopOnce;
      this.actions.set(name, action);
    });
  }

  play(clipName: AnimationClipName, transitionDuration: number = 0.15): void {
    const action = this.actions.get(clipName);
    if (!action) {
      console.warn(`Animation ${clipName} not found`);
      return;
    }

    const currentAction = this.state.currentClip ? this.actions.get(this.state.currentClip) : null;

    if (currentAction === action && action.isRunning()) {
      return; // Already playing
    }

    this.state.previousClip = this.state.currentClip;
    this.state.currentClip = clipName;
    this.state.transitionDuration = transitionDuration;
    this.state.isTransitioning = true;
    this.state.transitionProgress = 0;

    if (currentAction) {
      currentAction.crossFadeTo(action, transitionDuration, true);
    } else {
      action.play();
    }

    action.reset().play();
  }

  stop(): void {
    this.actions.forEach(action => action.stop());
    this.mixer.stopAllAction();
    this.state.currentClip = null;
  }

  update(deltaTime: number): void {
    this.mixer.update(deltaTime);
    this.state.time += deltaTime;

    if (this.state.isTransitioning) {
      this.state.transitionProgress += deltaTime / this.state.transitionDuration;
      if (this.state.transitionProgress >= 1) {
        this.state.isTransitioning = false;
        this.state.transitionProgress = 0;
      }
    }
  }

  setTime(time: number): void {
    const action = this.state.currentClip ? this.actions.get(this.state.currentClip) : null;
    if (action) {
      action.time = time % action.getClip().duration;
    }
  }

  getState(): AnimationState {
    return { ...this.state };
  }

  getMixer(): THREE.AnimationMixer {
    return this.mixer;
  }

  getCurrentClip(): AnimationClipName | null {
    return this.state.currentClip;
  }

  isPlaying(clipName?: AnimationClipName): boolean {
    if (!clipName) return this.state.currentClip !== null;
    const action = this.actions.get(clipName);
    return action?.isRunning() ?? false;
  }

  getClipDuration(clipName: AnimationClipName): number {
    const clip = this.clips.get(clipName);
    return clip?.duration ?? 0;
  }
}

// ============================================================================
// Timeline Player
// ============================================================================

export interface TimelinePlayerCallbacks {
  onAnimation?: (characterId: string, clipName: AnimationClipName, transition?: number) => void;
  onDialogue?: (characterId: string, line: string, emotion: string, timestamp: number) => void;
  onSfx?: (sfxId: string, timestamp: number) => void;
  onCamera?: (target: [number, number, number], duration?: number) => void;
  onExpression?: (characterId: string, emotion: string) => void;
  onEffect?: (effectId: string, params: any) => void;
  onFrame?: (time: number, progress: number) => void;
}

export class TimelinePlayer {
  private timeline: AnimationTimeline;
  private controllers: Map<string, AnimationController>;
  private callbacks: TimelinePlayerCallbacks;
  private currentTime: number = 0;
  private isPlaying: boolean = false;
  private animationId: number | null = null;
  private lastProcessedIndex: number = 0;
  private fps: number;

  constructor(
    timeline: AnimationTimeline,
    controllers: Map<string, AnimationController>,
    callbacks: TimelinePlayerCallbacks = {}
  ) {
    this.timeline = timeline;
    this.controllers = controllers;
    this.callbacks = callbacks;
    this.fps = timeline.fps || 60;
  }

  play(): void {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.tick();
  }

  pause(): void {
    this.isPlaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  stop(): void {
    this.pause();
    this.currentTime = 0;
    this.lastProcessedIndex = 0;
    this.controllers.forEach(c => c.stop());
  }

  seek(time: number): void {
    this.currentTime = Math.max(0, Math.min(time, this.timeline.duration));
    this.lastProcessedIndex = this.findEventIndex(this.currentTime);
    
    // Update all controllers to match time
    this.controllers.forEach(controller => {
      controller.setTime(this.currentTime);
    });
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  getDuration(): number {
    return this.timeline.duration;
  }

  getProgress(): number {
    return this.currentTime / this.timeline.duration;
  }

  setCallbacks(callbacks: Partial<TimelinePlayerCallbacks>): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  private tick(): void {
    if (!this.isPlaying) return;

    const frameTime = 1 / this.fps;
    this.currentTime += frameTime;

    // Process timeline events
    this.processEvents();

    // Update controllers
    this.controllers.forEach(controller => {
      controller.update(frameTime);
    });

    // Frame callback
    if (this.callbacks.onFrame) {
      this.callbacks.onFrame(this.currentTime, this.getProgress());
    }

    // Check completion
    if (this.currentTime >= this.timeline.duration) {
      this.stop();
      return;
    }

    this.animationId = requestAnimationFrame(() => this.tick());
  }

  private processEvents(): void {
    const events = this.timeline.events;
    
    while (this.lastProcessedIndex < events.length) {
      const event = events[this.lastProcessedIndex];
      
      if (event.time <= this.currentTime + frameTime * 0.5) {
        this.handleEvent(event);
        this.lastProcessedIndex++;
      } else {
        break;
      }
    }
  }

  private handleEvent(event: TimelineEvent): void {
    switch (event.type) {
      case 'animation':
        if (event.payload.characterId && event.payload.clipName) {
          this.callbacks.onAnimation?.(
            event.payload.characterId,
            event.payload.clipName,
            0.15
          );
        }
        break;

      case 'dialogue':
        if (event.payload.characterId !== undefined && event.payload.dialogueIndex !== undefined) {
          const line = this.timeline.dialogue?.[event.payload.dialogueIndex];
          if (line) {
            this.callbacks.onDialogue?.(
              line.characterId,
              line.line,
              line.emotion,
              line.timestamp
            );
          }
        }
        break;

      case 'sfx':
        if (event.payload.sfxId) {
          this.callbacks.onSfx?.(event.payload.sfxId, event.time);
        }
        break;

      case 'camera':
        if (event.payload.cameraTarget) {
          this.callbacks.onCamera?.(event.payload.cameraTarget, 0.5);
        }
        break;

      case 'expression':
        if (event.payload.characterId && event.payload.emotion) {
          this.callbacks.onExpression?.(event.payload.characterId, event.payload.emotion);
        }
        break;

      case 'effect':
        if (event.payload.effectId) {
          this.callbacks.onEffect?.(event.payload.effectId, event.payload.customData);
        }
        break;
    }
  }

  private findEventIndex(time: number): number {
    let low = 0, high = this.timeline.events.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (this.timeline.events[mid].time < time) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return low;
  }
}

const frameTime = 1 / 60; // Will be overridden by actual fps

// ============================================================================
// Lip Sync Helper
// ============================================================================

export interface LipSyncFrame {
  time: number;
  mouthOpen: number;
  jawOpen: number;
  phoneme: string;
}

export function generateLipSync(text: string, duration: number): LipSyncFrame[] {
  // Simplified phoneme-based lip sync
  const frames: LipSyncFrame[] = [];
  const words = text.split(' ');
  const wordDuration = duration / Math.max(words.length, 1);

  words.forEach((word, i) => {
    const start = i * wordDuration;
    const end = start + wordDuration;
    
    // Vowels = mouth open, consonants = mouth closed
    const hasVowel = /[aeiouAEIOU]/.test(word);
    
    frames.push(
      { time: start, mouthOpen: hasVowel ? 0.8 : 0.1, jawOpen: hasVowel ? 0.5 : 0.1, phoneme: word },
      { time: end, mouthOpen: 0.1, jawOpen: 0.1, phoneme: 'sil' }
    );
  });

  return frames;
}