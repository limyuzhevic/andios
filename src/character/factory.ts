/**
 * andios — Character Factory
 * Creates blocky/Roblox-style characters using three.js primitives.
 * R6 (6 parts) and R15 (15 parts) rig support.
 */

import * as THREE from 'three';
import type { Character, CharacterColors, BodyType, AnimationClipName, AnimationClip, Keyframe } from '../types.js';
import {
  R6_DIMENSIONS,
  R15_DIMENSIONS,
  ROBLOX_COLORS,
  hexToThreeColor,
  generateCharacterColors,
} from '../utils/roblox.js';

// ============================================================================
// Material Creation
// ============================================================================

export function createRobloxMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hexToThreeColor(color),
    roughness: 1.0,
    metalness: 0.0,
    flatShading: true,
  });
}

export function createNeonMaterial(color: string, intensity: number = 1.5): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hexToThreeColor(color),
    roughness: 0.0,
    metalness: 0.0,
    emissive: hexToThreeColor(color),
    emissiveIntensity: intensity,
    flatShading: true,
  });
}

export function createGlassMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hexToThreeColor(color),
    roughness: 0.0,
    metalness: 0.9,
    transparent: true,
    opacity: 0.3,
    // transmission and ior are not in standard types but work at runtime
  } as THREE.MeshStandardMaterialParameters & { transmission?: number; ior?: number });
}

// ============================================================================
// Geometry Creation (Blocky Primitives Only)
// ============================================================================

export function createBlockGeometry(width: number, height: number, depth: number): THREE.BoxGeometry {
  return new THREE.BoxGeometry(width, height, depth);
}

export function createCylinderGeometry(radiusTop: number, radiusBottom: number, height: number, segments: number = 8): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
}

export function createSphereGeometry(radius: number, segments: number = 8): THREE.SphereGeometry {
  return new THREE.SphereGeometry(radius, segments, segments);
}

// ============================================================================
// R6 Character Factory (Classic 6-part)
// ============================================================================

export interface R6CharacterParts {
  head: THREE.Mesh;
  torso: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  root: THREE.Group;
  joints: Map<string, THREE.Object3D>; // pivot points for animation
}

export function createR6Character(
  colors: CharacterColors,
  position: [number, number, number] = [0, 0, 0]
): R6CharacterParts {
  const dims = R6_DIMENSIONS;
  const root = new THREE.Group();
  root.position.set(...position);

  // Materials per part
  const materials = {
    head: createRobloxMaterial(colors.head),
    torso: createRobloxMaterial(colors.torso),
    leftArm: createRobloxMaterial(colors.leftArm),
    rightArm: createRobloxMaterial(colors.rightArm),
    leftLeg: createRobloxMaterial(colors.leftLeg),
    rightLeg: createRobloxMaterial(colors.rightLeg),
  };

  // ---- TORSO (root of hierarchy) ----
  const torso = new THREE.Mesh(
    createBlockGeometry(dims.torso.width, dims.torso.height, dims.torso.depth),
    materials.torso
  );
  torso.castShadow = false;
  torso.receiveShadow = false;
  root.add(torso);

  // ---- HEAD ----
  const head = new THREE.Mesh(
    createBlockGeometry(dims.head.width, dims.head.height, dims.head.depth),
    materials.head
  );
  head.position.set(0, dims.joints.neck.y, 0);
  head.castShadow = false;
  head.receiveShadow = false;
  torso.add(head);

  // ---- ARMS ----
  const leftArm = new THREE.Mesh(
    createBlockGeometry(dims.leftArm.width, dims.leftArm.height, dims.leftArm.depth),
    materials.leftArm
  );
  leftArm.position.set(dims.joints.leftShoulder.x, dims.joints.leftShoulder.y, 0);
  leftArm.castShadow = false;
  leftArm.receiveShadow = false;
  torso.add(leftArm);

  const rightArm = new THREE.Mesh(
    createBlockGeometry(dims.rightArm.width, dims.rightArm.height, dims.rightArm.depth),
    materials.rightArm
  );
  rightArm.position.set(dims.joints.rightShoulder.x, dims.joints.rightShoulder.y, 0);
  rightArm.castShadow = false;
  rightArm.receiveShadow = false;
  torso.add(rightArm);

  // ---- LEGS ----
  const leftLeg = new THREE.Mesh(
    createBlockGeometry(dims.leftLeg.width, dims.leftLeg.height, dims.leftLeg.depth),
    materials.leftLeg
  );
  leftLeg.position.set(dims.joints.leftHip.x, dims.joints.leftHip.y, 0);
  leftLeg.castShadow = false;
  leftLeg.receiveShadow = false;
  torso.add(leftLeg);

  const rightLeg = new THREE.Mesh(
    createBlockGeometry(dims.rightLeg.width, dims.rightLeg.height, dims.rightLeg.depth),
    materials.rightLeg
  );
  rightLeg.position.set(dims.joints.rightHip.x, dims.joints.rightHip.y, 0);
  rightLeg.castShadow = false;
  rightLeg.receiveShadow = false;
  torso.add(rightLeg);

  // ---- JOINTS (pivot points for animation) ----
  const joints = new Map<string, THREE.Object3D>();

  // Neck joint (head pivot)
  const neckJoint = new THREE.Object3D();
  neckJoint.position.set(0, dims.pivots.head.y, 0);
  head.add(neckJoint);
  joints.set('neck', neckJoint);

  // Shoulder joints
  const leftShoulder = new THREE.Object3D();
  leftShoulder.position.set(0, dims.pivots.leftArm.y, 0);
  leftArm.add(leftShoulder);
  joints.set('leftShoulder', leftShoulder);

  const rightShoulder = new THREE.Object3D();
  rightShoulder.position.set(0, dims.pivots.rightArm.y, 0);
  rightArm.add(rightShoulder);
  joints.set('rightShoulder', rightShoulder);

  // Hip joints
  const leftHip = new THREE.Object3D();
  leftHip.position.set(0, dims.pivots.leftLeg.y, 0);
  leftLeg.add(leftHip);
  joints.set('leftHip', leftHip);

  const rightHip = new THREE.Object3D();
  rightHip.position.set(0, dims.pivots.rightLeg.y, 0);
  rightLeg.add(rightHip);
  joints.set('rightHip', rightHip);

  return {
    head,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    root,
    joints,
  };
}

// ============================================================================
// R15 Character Factory (Modern 15-part)
// ============================================================================

export interface R15CharacterParts {
  head: THREE.Mesh;
  upperTorso: THREE.Mesh;
  lowerTorso: THREE.Mesh;
  leftUpperArm: THREE.Mesh;
  leftLowerArm: THREE.Mesh;
  leftHand: THREE.Mesh;
  rightUpperArm: THREE.Mesh;
  rightLowerArm: THREE.Mesh;
  rightHand: THREE.Mesh;
  leftUpperLeg: THREE.Mesh;
  leftLowerLeg: THREE.Mesh;
  leftFoot: THREE.Mesh;
  rightUpperLeg: THREE.Mesh;
  rightLowerLeg: THREE.Mesh;
  rightFoot: THREE.Mesh;
  root: THREE.Group;
  joints: Map<string, THREE.Object3D>;
}

export function createR15Character(
  colors: CharacterColors,
  position: [number, number, number] = [0, 0, 0]
): R15CharacterParts {
  const dims = R15_DIMENSIONS;
  const root = new THREE.Group();
  root.position.set(...position);

  // Materials
  const skinMat = createRobloxMaterial(colors.head);
  const torsoMat = createRobloxMaterial(colors.torso);
  const armMat = createRobloxMaterial(colors.leftArm);
  const legMat = createRobloxMaterial(colors.leftLeg);

  // Helper to create meshes
  const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  };

  // ---- TORSO HIERARCHY ----
  const upperTorso = makeMesh(
    createBlockGeometry(dims.upperTorso.width, dims.upperTorso.height, dims.upperTorso.depth),
    torsoMat
  );
  root.add(upperTorso);

  const lowerTorso = makeMesh(
    createBlockGeometry(dims.lowerTorso.width, dims.lowerTorso.height, dims.lowerTorso.depth),
    torsoMat
  );
  lowerTorso.position.set(0, -dims.upperTorso.height / 2 - dims.lowerTorso.height / 2, 0);
  upperTorso.add(lowerTorso);

  // ---- HEAD ----
  const head = makeMesh(
    createBlockGeometry(dims.head.width, dims.head.height, dims.head.depth),
    skinMat
  );
  head.position.set(0, dims.upperTorso.height / 2 + dims.head.height / 2, 0);
  upperTorso.add(head);

  // ---- ARMS (Left) ----
  const leftUpperArm = makeMesh(
    createBlockGeometry(dims.leftUpperArm.width, dims.leftUpperArm.height, dims.leftUpperArm.depth),
    armMat
  );
  leftUpperArm.position.set(dims.joints.leftShoulder.x, dims.upperTorso.height / 2 - dims.leftUpperArm.height / 2, 0);
  upperTorso.add(leftUpperArm);

  const leftLowerArm = makeMesh(
    createBlockGeometry(dims.leftLowerArm.width, dims.leftLowerArm.height, dims.leftLowerArm.depth),
    armMat
  );
  leftLowerArm.position.set(0, -dims.leftUpperArm.height / 2 - dims.leftLowerArm.height / 2, 0);
  leftUpperArm.add(leftLowerArm);

  const leftHand = makeMesh(
    createBlockGeometry(dims.leftHand.width, dims.leftHand.height, dims.leftHand.depth),
    skinMat
  );
  leftHand.position.set(0, -dims.leftLowerArm.height / 2 - dims.leftHand.height / 2, 0);
  leftLowerArm.add(leftHand);

  // ---- ARMS (Right) ----
  const rightUpperArm = makeMesh(
    createBlockGeometry(dims.rightUpperArm.width, dims.rightUpperArm.height, dims.rightUpperArm.depth),
    armMat
  );
  rightUpperArm.position.set(dims.joints.rightShoulder.x, dims.upperTorso.height / 2 - dims.rightUpperArm.height / 2, 0);
  upperTorso.add(rightUpperArm);

  const rightLowerArm = makeMesh(
    createBlockGeometry(dims.rightLowerArm.width, dims.rightLowerArm.height, dims.rightLowerArm.depth),
    armMat
  );
  rightLowerArm.position.set(0, -dims.rightUpperArm.height / 2 - dims.rightLowerArm.height / 2, 0);
  rightUpperArm.add(rightLowerArm);

  const rightHand = makeMesh(
    createBlockGeometry(dims.rightHand.width, dims.rightHand.height, dims.rightHand.depth),
    skinMat
  );
  rightHand.position.set(0, -dims.rightLowerArm.height / 2 - dims.rightHand.height / 2, 0);
  rightLowerArm.add(rightHand);

  // ---- LEGS (Left) ----
  const leftUpperLeg = makeMesh(
    createBlockGeometry(dims.leftUpperLeg.width, dims.leftUpperLeg.height, dims.leftUpperLeg.depth),
    legMat
  );
  leftUpperLeg.position.set(dims.joints.leftHip.x, -dims.lowerTorso.height / 2 - dims.leftUpperLeg.height / 2, 0);
  lowerTorso.add(leftUpperLeg);

  const leftLowerLeg = makeMesh(
    createBlockGeometry(dims.leftLowerLeg.width, dims.leftLowerLeg.height, dims.leftLowerLeg.depth),
    legMat
  );
  leftLowerLeg.position.set(0, -dims.leftUpperLeg.height / 2 - dims.leftLowerLeg.height / 2, 0);
  leftUpperLeg.add(leftLowerLeg);

  const leftFoot = makeMesh(
    createBlockGeometry(dims.leftFoot.width, dims.leftFoot.height, dims.leftFoot.depth),
    createRobloxMaterial('#3a3a3a') // dark shoes
  );
  leftFoot.position.set(0, -dims.leftLowerLeg.height / 2 - dims.leftFoot.height / 2, dims.leftFoot.depth / 2);
  leftLowerLeg.add(leftFoot);

  // ---- LEGS (Right) ----
  const rightUpperLeg = makeMesh(
    createBlockGeometry(dims.rightUpperLeg.width, dims.rightUpperLeg.height, dims.rightUpperLeg.depth),
    legMat
  );
  rightUpperLeg.position.set(dims.joints.rightHip.x, -dims.lowerTorso.height / 2 - dims.rightUpperLeg.height / 2, 0);
  lowerTorso.add(rightUpperLeg);

  const rightLowerLeg = makeMesh(
    createBlockGeometry(dims.rightLowerLeg.width, dims.rightLowerLeg.height, dims.rightLowerLeg.depth),
    legMat
  );
  rightLowerLeg.position.set(0, -dims.rightUpperLeg.height / 2 - dims.rightLowerLeg.height / 2, 0);
  rightUpperLeg.add(rightLowerLeg);

  const rightFoot = makeMesh(
    createBlockGeometry(dims.rightFoot.width, dims.rightFoot.height, dims.rightFoot.depth),
    createRobloxMaterial('#3a3a3a')
  );
  rightFoot.position.set(0, -dims.rightLowerLeg.height / 2 - dims.rightFoot.height / 2, dims.rightFoot.depth / 2);
  rightLowerLeg.add(rightFoot);

  // ---- JOINTS ----
  const joints = new Map<string, THREE.Object3D>();

  const jointDefs: [string, THREE.Object3D, [number, number, number]][] = [
    ['neck', head, [0, -dims.head.height / 2, 0]],
    ['waist', lowerTorso, [0, dims.upperTorso.height / 2, 0]],
    ['leftShoulder', leftUpperArm, [0, dims.leftUpperArm.height / 2, 0]],
    ['leftElbow', leftLowerArm, [0, dims.leftLowerArm.height / 2, 0]],
    ['leftWrist', leftHand, [0, dims.leftHand.height / 2, 0]],
    ['rightShoulder', rightUpperArm, [0, dims.rightUpperArm.height / 2, 0]],
    ['rightElbow', rightLowerArm, [0, dims.rightLowerArm.height / 2, 0]],
    ['rightWrist', rightHand, [0, dims.rightHand.height / 2, 0]],
    ['leftHip', leftUpperLeg, [0, dims.leftUpperLeg.height / 2, 0]],
    ['leftKnee', leftLowerLeg, [0, dims.leftLowerLeg.height / 2, 0]],
    ['leftAnkle', leftFoot, [0, dims.leftFoot.height / 2, -dims.leftFoot.depth / 2]],
    ['rightHip', rightUpperLeg, [0, dims.rightUpperLeg.height / 2, 0]],
    ['rightKnee', rightLowerLeg, [0, dims.rightLowerLeg.height / 2, 0]],
    ['rightAnkle', rightFoot, [0, dims.rightFoot.height / 2, -dims.rightFoot.depth / 2]],
  ];

  jointDefs.forEach(([name, parent, pos]) => {
    const joint = new THREE.Object3D();
    joint.position.set(...pos);
    parent.add(joint);
    joints.set(name, joint);
  });

  return {
    head,
    upperTorso,
    lowerTorso,
    leftUpperArm,
    leftLowerArm,
    leftHand,
    rightUpperArm,
    rightLowerArm,
    rightHand,
    leftUpperLeg,
    leftLowerLeg,
    leftFoot,
    rightUpperLeg,
    rightLowerLeg,
    rightFoot,
    root,
    joints,
  };
}

// ============================================================================
// Unified Character Factory
// ============================================================================

export interface CharacterInstance {
  id: string;
  name: string;
  bodyType: BodyType;
  group: THREE.Group;
  parts: Record<string, THREE.Mesh>;
  joints: Map<string, THREE.Object3D>;
  colors: CharacterColors;
}

export function createCharacter(character: Character): CharacterInstance {
  const colors = character.colors;
  let instance: CharacterInstance;

  if (character.bodyType === 'R6') {
    const r6 = createR6Character(colors, character.position ?? [0, 0, 0]);
    instance = {
      id: character.id,
      name: character.name,
      bodyType: 'R6',
      group: r6.root,
      parts: {
        head: r6.head,
        torso: r6.torso,
        leftArm: r6.leftArm,
        rightArm: r6.rightArm,
        leftLeg: r6.leftLeg,
        rightLeg: r6.rightLeg,
      },
      joints: r6.joints,
      colors,
    };
  } else {
    const r15 = createR15Character(colors, character.position ?? [0, 0, 0]);
    instance = {
      id: character.id,
      name: character.name,
      bodyType: 'R15',
      group: r15.root,
      parts: {
        head: r15.head,
        upperTorso: r15.upperTorso,
        lowerTorso: r15.lowerTorso,
        leftUpperArm: r15.leftUpperArm,
        leftLowerArm: r15.leftLowerArm,
        leftHand: r15.leftHand,
        rightUpperArm: r15.rightUpperArm,
        rightLowerArm: r15.rightLowerArm,
        rightHand: r15.rightHand,
        leftUpperLeg: r15.leftUpperLeg,
        leftLowerLeg: r15.leftLowerLeg,
        leftFoot: r15.leftFoot,
        rightUpperLeg: r15.rightUpperLeg,
        rightLowerLeg: r15.rightLowerLeg,
        rightFoot: r15.rightFoot,
      },
      joints: r15.joints,
      colors,
    };
  }

  // Apply initial rotation
  if (character.rotation) {
    instance.group.rotation.set(
      THREE.MathUtils.degToRad(character.rotation[0]),
      THREE.MathUtils.degToRad(character.rotation[1]),
      THREE.MathUtils.degToRad(character.rotation[2])
    );
  }

  return instance;
}

export function createCharacters(characters: Character[]): CharacterInstance[] {
  return characters.map(createCharacter);
}

// ============================================================================
// Default Animation Clips (Keyframe-based, Roblox-style)
// ============================================================================

export const DEFAULT_ANIMATION_CLIPS: Record<AnimationClipName, AnimationClip> = {
  idle: {
    name: 'idle',
    duration: 2,
    loop: true,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'torso', rotation: [0, 0, 0] },
      { time: 0, bone: 'head', rotation: [0, 0, 0] },
      { time: 0, bone: 'leftArm', rotation: [0, 0, -5] },
      { time: 0, bone: 'rightArm', rotation: [0, 0, 5] },
      { time: 0, bone: 'leftLeg', rotation: [0, 0, 0] },
      { time: 0, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 1, bone: 'torso', rotation: [0, 0, 0] },
      { time: 1, bone: 'head', rotation: [0, 5, 0] },
      { time: 1, bone: 'leftArm', rotation: [-5, 0, -10] },
      { time: 1, bone: 'rightArm', rotation: [-5, 0, 10] },
      { time: 2, bone: 'torso', rotation: [0, 0, 0] },
      { time: 2, bone: 'head', rotation: [0, 0, 0] },
      { time: 2, bone: 'leftArm', rotation: [0, 0, -5] },
      { time: 2, bone: 'rightArm', rotation: [0, 0, 5] },
    ],
  },

  walk: {
    name: 'walk',
    duration: 0.8,
    loop: true,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftLeg', rotation: [30, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [-30, 0, 0] },
      { time: 0, bone: 'leftArm', rotation: [-30, 0, 0] }, { time: 0, bone: 'rightArm', rotation: [30, 0, 0] },
      { time: 0.2, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0.2, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 0.2, bone: 'leftArm', rotation: [0, 0, 0] }, { time: 0.2, bone: 'rightArm', rotation: [0, 0, 0] },
      { time: 0.4, bone: 'leftLeg', rotation: [-30, 0, 0] }, { time: 0.4, bone: 'rightLeg', rotation: [30, 0, 0] },
      { time: 0.4, bone: 'leftArm', rotation: [30, 0, 0] }, { time: 0.4, bone: 'rightArm', rotation: [-30, 0, 0] },
      { time: 0.6, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0.6, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 0.6, bone: 'leftArm', rotation: [0, 0, 0] }, { time: 0.6, bone: 'rightArm', rotation: [0, 0, 0] },
      { time: 0.8, bone: 'leftLeg', rotation: [30, 0, 0] }, { time: 0.8, bone: 'rightLeg', rotation: [-30, 0, 0] },
      { time: 0.8, bone: 'leftArm', rotation: [-30, 0, 0] }, { time: 0.8, bone: 'rightArm', rotation: [30, 0, 0] },
    ],
  },

  run: {
    name: 'run',
    duration: 0.5,
    loop: true,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftLeg', rotation: [45, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [-45, 0, 0] },
      { time: 0, bone: 'leftArm', rotation: [-45, 0, 0] }, { time: 0, bone: 'rightArm', rotation: [45, 0, 0] },
      { time: 0.125, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0.125, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 0.25, bone: 'leftLeg', rotation: [-45, 0, 0] }, { time: 0.25, bone: 'rightLeg', rotation: [45, 0, 0] },
      { time: 0.375, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0.375, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 0.5, bone: 'leftLeg', rotation: [45, 0, 0] }, { time: 0.5, bone: 'rightLeg', rotation: [-45, 0, 0] },
    ],
  },

  jump: {
    name: 'jump',
    duration: 1,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftLeg', rotation: [-20, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [-20, 0, 0] },
      { time: 0, bone: 'leftArm', rotation: [60, 0, 0] }, { time: 0, bone: 'rightArm', rotation: [60, 0, 0] },
      { time: 0.2, bone: 'leftLeg', rotation: [-60, 0, 0] }, { time: 0.2, bone: 'rightLeg', rotation: [-60, 0, 0] },
      { time: 0.2, bone: 'leftArm', rotation: [90, 0, 0] }, { time: 0.2, bone: 'rightArm', rotation: [90, 0, 0] },
      { time: 0.5, bone: 'leftLeg', rotation: [-30, 0, 0] }, { time: 0.5, bone: 'rightLeg', rotation: [-30, 0, 0] },
      { time: 0.5, bone: 'leftArm', rotation: [45, 0, 0] }, { time: 0.5, bone: 'rightArm', rotation: [45, 0, 0] },
      { time: 0.8, bone: 'leftLeg', rotation: [10, 0, 0] }, { time: 0.8, bone: 'rightLeg', rotation: [10, 0, 0] },
      { time: 0.8, bone: 'leftArm', rotation: [0, 0, 0] }, { time: 0.8, bone: 'rightArm', rotation: [0, 0, 0] },
      { time: 1, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 1, bone: 'rightLeg', rotation: [0, 0, 0] },
    ],
  },

  wave: {
    name: 'wave',
    duration: 1.5,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'rightArm', rotation: [0, 0, 0] },
      { time: 0.2, bone: 'rightArm', rotation: [90, 0, 30] },
      { time: 0.4, bone: 'rightArm', rotation: [90, 0, -30] },
      { time: 0.6, bone: 'rightArm', rotation: [90, 0, 30] },
      { time: 0.8, bone: 'rightArm', rotation: [90, 0, -30] },
      { time: 1, bone: 'rightArm', rotation: [90, 0, 30] },
      { time: 1.5, bone: 'rightArm', rotation: [0, 0, 0] },
    ],
  },

  dance: {
    name: 'dance',
    duration: 2,
    loop: true,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'torso', rotation: [0, 0, 0] }, { time: 0, bone: 'leftArm', rotation: [0, 0, -45] }, { time: 0, bone: 'rightArm', rotation: [0, 0, 45] },
      { time: 0.25, bone: 'torso', rotation: [0, 15, 0] }, { time: 0.25, bone: 'leftLeg', rotation: [20, 0, 0] },
      { time: 0.5, bone: 'torso', rotation: [0, 0, 0] }, { time: 0.5, bone: 'leftArm', rotation: [0, 0, 45] }, { time: 0.5, bone: 'rightArm', rotation: [0, 0, -45] },
      { time: 0.75, bone: 'torso', rotation: [0, -15, 0] }, { time: 0.75, bone: 'rightLeg', rotation: [20, 0, 0] },
      { time: 1, bone: 'torso', rotation: [0, 0, 0] }, { time: 1, bone: 'leftArm', rotation: [0, 0, -45] }, { time: 1, bone: 'rightArm', rotation: [0, 0, 45] },
      { time: 1.25, bone: 'torso', rotation: [0, 15, 0] }, { time: 1.25, bone: 'leftLeg', rotation: [20, 0, 0] },
      { time: 1.5, bone: 'torso', rotation: [0, 0, 0] }, { time: 1.5, bone: 'leftArm', rotation: [0, 0, 45] }, { time: 1.5, bone: 'rightArm', rotation: [0, 0, -45] },
      { time: 1.75, bone: 'torso', rotation: [0, -15, 0] }, { time: 1.75, bone: 'rightLeg', rotation: [20, 0, 0] },
      { time: 2, bone: 'torso', rotation: [0, 0, 0] },
    ],
  },

  uwu_pose: {
    name: 'uwu_pose',
    duration: 1,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftArm', rotation: [0, 0, -20] }, { time: 0, bone: 'rightArm', rotation: [0, 0, 20] },
      { time: 0, bone: 'head', rotation: [-10, 0, 0] },
      { time: 0.3, bone: 'leftArm', rotation: [45, 0, -45] }, { time: 0.3, bone: 'rightArm', rotation: [45, 0, 45] },
      { time: 0.3, bone: 'head', rotation: [-15, 10, 0] },
      { time: 0.6, bone: 'leftArm', rotation: [45, 0, -30] }, { time: 0.6, bone: 'rightArm', rotation: [45, 0, 30] },
      { time: 0.6, bone: 'head', rotation: [-10, -10, 0] },
      { time: 1, bone: 'leftArm', rotation: [0, 0, -20] }, { time: 1, bone: 'rightArm', rotation: [0, 0, 20] },
      { time: 1, bone: 'head', rotation: [0, 0, 0] },
    ],
  },

  excited_jump: {
    name: 'excited_jump',
    duration: 0.8,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftLeg', rotation: [-30, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [-30, 0, 0] },
      { time: 0, bone: 'leftArm', rotation: [80, 0, -30] }, { time: 0, bone: 'rightArm', rotation: [80, 0, 30] },
      { time: 0.15, bone: 'leftLeg', rotation: [-70, 0, 0] }, { time: 0.15, bone: 'rightLeg', rotation: [-70, 0, 0] },
      { time: 0.15, bone: 'leftArm', rotation: [120, 0, -45] }, { time: 0.15, bone: 'rightArm', rotation: [120, 0, 45] },
      { time: 0.35, bone: 'leftLeg', rotation: [-40, 0, 0] }, { time: 0.35, bone: 'rightLeg', rotation: [-40, 0, 0] },
      { time: 0.35, bone: 'leftArm', rotation: [60, 0, -20] }, { time: 0.35, bone: 'rightArm', rotation: [60, 0, 20] },
      { time: 0.6, bone: 'leftLeg', rotation: [10, 0, 0] }, { time: 0.6, bone: 'rightLeg', rotation: [10, 0, 0] },
      { time: 0.6, bone: 'leftArm', rotation: [0, 0, 0] }, { time: 0.6, bone: 'rightArm', rotation: [0, 0, 0] },
      { time: 0.8, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0.8, bone: 'rightLeg', rotation: [0, 0, 0] },
    ],
  },

  sad_slump: {
    name: 'sad_slump',
    duration: 1.5,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'torso', rotation: [0, 0, 0] }, { time: 0, bone: 'head', rotation: [0, 0, 0] },
      { time: 0.3, bone: 'torso', rotation: [15, 0, 0] }, { time: 0.3, bone: 'head', rotation: [-20, 0, 0] },
      { time: 0.3, bone: 'leftArm', rotation: [10, 0, -10] }, { time: 0.3, bone: 'rightArm', rotation: [10, 0, 10] },
      { time: 0.8, bone: 'torso', rotation: [20, 0, 0] }, { time: 0.8, bone: 'head', rotation: [-30, 0, 0] },
      { time: 1.5, bone: 'torso', rotation: [20, 0, 0] }, { time: 1.5, bone: 'head', rotation: [-30, 0, 0] },
    ],
  },

  point: {
    name: 'point',
    duration: 0.8,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'rightArm', rotation: [0, 0, 0] }, { time: 0, bone: 'head', rotation: [0, 0, 0] },
      { time: 0.2, bone: 'rightArm', rotation: [90, 0, 0] }, { time: 0.2, bone: 'head', rotation: [0, -20, 0] },
      { time: 0.4, bone: 'rightArm', rotation: [90, 0, 0] }, { time: 0.4, bone: 'head', rotation: [0, -20, 0] },
      { time: 0.8, bone: 'rightArm', rotation: [0, 0, 0] }, { time: 0.8, bone: 'head', rotation: [0, 0, 0] },
    ],
  },

  sit: {
    name: 'sit',
    duration: 0.5,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 0, bone: 'torso', rotation: [0, 0, 0] },
      { time: 0.25, bone: 'leftLeg', rotation: [-90, 0, 0] }, { time: 0.25, bone: 'rightLeg', rotation: [-90, 0, 0] },
      { time: 0.25, bone: 'torso', rotation: [-10, 0, 0] },
      { time: 0.5, bone: 'leftLeg', rotation: [-90, 0, 0] }, { time: 0.5, bone: 'rightLeg', rotation: [-90, 0, 0] },
      { time: 0.5, bone: 'torso', rotation: [-10, 0, 0] },
    ],
  },

  fall: {
    name: 'fall',
    duration: 1.5,
    loop: false,
    fps: 12,
    keyframes: [
      { time: 0, bone: 'leftArm', rotation: [0, 0, -90] }, { time: 0, bone: 'rightArm', rotation: [0, 0, 90] },
      { time: 0, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [0, 0, 0] },
      { time: 0.5, bone: 'leftArm', rotation: [-45, 0, -90] }, { time: 0.5, bone: 'rightArm', rotation: [-45, 0, 90] },
      { time: 0.5, bone: 'leftLeg', rotation: [45, 0, 0] }, { time: 0.5, bone: 'rightLeg', rotation: [45, 0, 0] },
      { time: 1, bone: 'torso', rotation: [90, 0, 0] },
      { time: 1.5, bone: 'torso', rotation: [90, 0, 0] },
    ],
  },
};

// ============================================================================
// Helper: Get bone name mapping for R6 vs R15
// ============================================================================

export function getBoneMap(bodyType: BodyType): Record<string, string> {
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