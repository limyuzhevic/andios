/**
 * andios — Roblox Utilities
 * Color palette, stud measurements, R6/R15 rig definitions.
 */

import type { CharacterColors, BodyType } from '../types.js';

// ============================================================================
// Roblox Color Palette (Classic + Modern)
// ============================================================================

export const ROBLOX_COLORS = {
  // Classic bright palette
  brightRed: '#e01b24',
  brightBlue: '#0066cc',
  brightYellow: '#fdfd00',
  brightGreen: '#00a800',
  brightOrange: '#ff8c00',
  brightPurple: '#8b00ff',
  brightPink: '#ff69b4',
  brightTeal: '#00ffff',

  // Medium tones
  mediumRed: '#c41e3a',
  mediumBlue: '#0055aa',
  mediumGreen: '#008800',
  mediumYellow: '#e6e600',

  // Dark/neutral
  black: '#0d0d0d',
  darkGray: '#3a3a3a',
  mediumGray: '#7a7a7a',
  lightGray: '#bdbdbd',
  white: '#f0f0f0',

  // Skin tones (Roblox classic)
  skinLight: '#f5cdab',
  skinMedium: '#e0a87a',
  skinDark: '#c4875a',

  // Special
  neonGreen: '#39ff14',
  neonPink: '#ff10f0',
  neonBlue: '#00ffff',
  gold: '#ffd700',
  silver: '#c0c0c0',
} as const;

export type RobloxColorName = keyof typeof ROBLOX_COLORS;

// ============================================================================
// Stud Measurements (1 stud = 0.28 meters ≈ 11 inches)
// In three.js units: 1 stud = 1 unit (for simplicity)
// ============================================================================

export const STUD = 1;
export const STUD_METERS = 0.28;

export const R6_DIMENSIONS = {
  // Classic R6 (6 parts)
  head: { width: 1, height: 1, depth: 1 },
  torso: { width: 1, height: 1.2, depth: 0.6 },
  leftArm: { width: 0.4, height: 1.2, depth: 0.4 },
  rightArm: { width: 0.4, height: 1.2, depth: 0.4 },
  leftLeg: { width: 0.4, height: 1.4, depth: 0.4 },
  rightLeg: { width: 0.4, height: 1.4, depth: 0.4 },

  // Joint offsets from torso center
  joints: {
    neck: { x: 0, y: 0.7, z: 0 }, // head attaches here
    leftShoulder: { x: -0.7, y: 0.4, z: 0 },
    rightShoulder: { x: 0.7, y: 0.4, z: 0 },
    leftHip: { x: -0.3, y: -0.7, z: 0 },
    rightHip: { x: 0.3, y: -0.7, z: 0 },
  },

  // Limb pivot points (relative to limb center)
  pivots: {
    head: { x: 0, y: -0.5, z: 0 },
    leftArm: { x: 0, y: 0.6, z: 0 },
    rightArm: { x: 0, y: 0.6, z: 0 },
    leftLeg: { x: 0, y: 0.7, z: 0 },
    rightLeg: { x: 0, y: 0.7, z: 0 },
  },
} as const;

export const R15_DIMENSIONS = {
  // R15 (15 parts) - more joints
  head: { width: 1, height: 1, depth: 1 },
  upperTorso: { width: 1, height: 0.7, depth: 0.5 },
  lowerTorso: { width: 1, height: 0.5, depth: 0.5 },
  leftUpperArm: { width: 0.4, height: 0.6, depth: 0.4 },
  leftLowerArm: { width: 0.4, height: 0.6, depth: 0.4 },
  leftHand: { width: 0.4, height: 0.4, depth: 0.4 },
  rightUpperArm: { width: 0.4, height: 0.6, depth: 0.4 },
  rightLowerArm: { width: 0.4, height: 0.6, depth: 0.4 },
  rightHand: { width: 0.4, height: 0.4, depth: 0.4 },
  leftUpperLeg: { width: 0.4, height: 0.7, depth: 0.4 },
  leftLowerLeg: { width: 0.4, height: 0.7, depth: 0.4 },
  leftFoot: { width: 0.4, height: 0.3, depth: 0.5 },
  rightUpperLeg: { width: 0.4, height: 0.7, depth: 0.4 },
  rightLowerLeg: { width: 0.4, height: 0.7, depth: 0.4 },
  rightFoot: { width: 0.4, height: 0.3, depth: 0.5 },

  joints: {
    neck: { x: 0, y: 0.55, z: 0 },
    waist: { x: 0, y: 0.1, z: 0 },
    leftShoulder: { x: -0.55, y: 0.35, z: 0 },
    rightShoulder: { x: 0.55, y: 0.35, z: 0 },
    leftElbow: { x: 0, y: -0.3, z: 0 },
    rightElbow: { x: 0, y: -0.3, z: 0 },
    leftHip: { x: -0.25, y: -0.25, z: 0 },
    rightHip: { x: 0.25, y: -0.25, z: 0 },
    leftKnee: { x: 0, y: -0.35, z: 0 },
    rightKnee: { x: 0, y: -0.35, z: 0 },
    leftAnkle: { x: 0, y: -0.35, z: 0 },
    rightAnkle: { x: 0, y: -0.35, z: 0 },
  },
} as const;

// ============================================================================
// Helper Functions
// ============================================================================

export function getRigDimensions(bodyType: BodyType) {
  return bodyType === 'R6' ? R6_DIMENSIONS : R15_DIMENSIONS;
}

export function getRandomSkinTone(): string {
  const tones = [ROBLOX_COLORS.skinLight, ROBLOX_COLORS.skinMedium, ROBLOX_COLORS.skinDark];
  return tones[Math.floor(Math.random() * tones.length)];
}

export function getRandomBrightColor(): string {
  const colors = [
    ROBLOX_COLORS.brightRed,
    ROBLOX_COLORS.brightBlue,
    ROBLOX_COLORS.brightYellow,
    ROBLOX_COLORS.brightGreen,
    ROBLOX_COLORS.brightOrange,
    ROBLOX_COLORS.brightPurple,
    ROBLOX_COLORS.brightPink,
    ROBLOX_COLORS.brightTeal,
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

export function generateCharacterColors(bodyType: BodyType, theme?: 'random' | 'coordinated'): CharacterColors {
  const skin = getRandomSkinTone();

  if (theme === 'coordinated') {
    const main = getRandomBrightColor();
    const accent = getRandomBrightColor();
    return {
      head: skin,
      torso: main,
      leftArm: skin,
      rightArm: skin,
      leftLeg: accent,
      rightLeg: accent,
    };
  }

  // Random per-part (classic Roblox look)
  return {
    head: skin,
    torso: getRandomBrightColor(),
    leftArm: skin,
    rightArm: skin,
    leftLeg: getRandomBrightColor(),
    rightLeg: getRandomBrightColor(),
  };
}

export function hexToThreeColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

// ============================================================================
// Stud Grid Snapping
// ============================================================================

export function snapToStud(value: number): number {
  return Math.round(value / STUD) * STUD;
}

export function snapVector3(v: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
  return {
    x: snapToStud(v.x),
    y: snapToStud(v.y),
    z: snapToStud(v.z),
  };
}

// ============================================================================
// Animation Timing (Roblox 12-15 FPS feel)
// ============================================================================

export const ROBLOX_FPS = 12;
export const ROBLOX_FRAME_TIME = 1 / ROBLOX_FPS;

export function quantizeTime(time: number): number {
  return Math.round(time / ROBLOX_FRAME_TIME) * ROBLOX_FRAME_TIME;
}

export function framesToSeconds(frames: number): number {
  return frames * ROBLOX_FRAME_TIME;
}

export function secondsToFrames(seconds: number): number {
  return Math.round(seconds / ROBLOX_FRAME_TIME);
}