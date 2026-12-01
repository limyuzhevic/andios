/**
 * andios v2 — Character Factory (60 FPS, Blocky Style)
 * Creates R6/R15 characters with optimized geometry for 60 FPS rendering
 */

import * as THREE from 'three';
import * as fs from 'fs/promises';
import * as path from 'path';
import type {
  Character, CharacterColors, BodyType, CharacterInstance as CharacterInstanceType,
  AnimationClip, Keyframe, AnimationClipName, FaceReference
} from '../types';
import { configManager } from '../core/config.js';

// Re-export the type for consumers
export type CharacterInstance = CharacterInstanceType;

// ============================================================================
// R6 Dimensions (Classic 6-part)
// ============================================================================

const R6_DIMENSIONS = {
  head: { width: 1, height: 1, depth: 1 },
  torso: { width: 1, height: 1.2, depth: 0.6 },
  leftArm: { width: 0.4, height: 1.2, depth: 0.4 },
  rightArm: { width: 0.4, height: 1.2, depth: 0.4 },
  leftLeg: { width: 0.4, height: 1.4, depth: 0.4 },
  rightLeg: { width: 0.4, height: 1.4, depth: 0.4 },

  joints: {
    neck: { x: 0, y: 0.7, z: 0 },
    leftShoulder: { x: -0.7, y: 0.4, z: 0 },
    rightShoulder: { x: 0.7, y: 0.4, z: 0 },
    leftHip: { x: -0.3, y: -0.7, z: 0 },
    rightHip: { x: 0.3, y: -0.7, z: 0 }
  },

  pivots: {
    head: { x: 0, y: -0.5, z: 0 },
    leftArm: { x: 0, y: 0.6, z: 0 },
    rightArm: { x: 0, y: 0.6, z: 0 },
    leftLeg: { x: 0, y: 0.7, z: 0 },
    rightLeg: { x: 0, y: 0.7, z: 0 }
  }
} as const;

// ============================================================================
// R15 Dimensions (Modern 15-part)
// ============================================================================

const R15_DIMENSIONS = {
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
    rightAnkle: { x: 0, y: -0.35, z: 0 }
  }
} as const;

// ============================================================================
// Material Factory
// ============================================================================

export function createRobloxMaterial(color: string, config?: any): THREE.MeshStandardMaterial {
  const cfg = config || configManager.get()?.character?.material;
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: cfg?.roughness ?? 0.9,
    metalness: cfg?.metalness ?? 0.05,
    flatShading: cfg?.flatShading ?? true,
    transparent: false,
    depthWrite: true,
    depthTest: true
  });
}

export function createNeonMaterial(color: string, intensity: number = 1.5): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.0,
    metalness: 0.0,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    flatShading: true
  });
}

export function createGlassMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.0,
    metalness: 0.9,
    transparent: true,
    opacity: 0.3,
    transmission: 0.9,
    ior: 1.5,
    flatShading: false
  } as any);
}

export function createFaceMaterial(texture?: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.01,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: 0xFFFFFF
  });
}

// ============================================================================
// Face Reference Texture Loader
// ============================================================================

const faceTextureCache = new Map<string, THREE.Texture>();

export async function loadFaceTexture(faceReference: FaceReference): Promise<THREE.Texture | null> {
  const cacheKey = faceReference.imagePath;
  
  if (faceTextureCache.has(cacheKey)) {
    return faceTextureCache.get(cacheKey)!;
  }

  try {
    const fullPath = path.join(process.cwd(), faceReference.imagePath);
    const imageData = await fs.readFile(fullPath);
    
    // Create texture from image buffer
    const blob = new Blob([imageData]);
    const imageUrl = URL.createObjectURL(blob);
    
    const texture = await new Promise<THREE.Texture>((resolve, reject) => {
      const loader = new THREE.TextureLoader();
      loader.load(imageUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        resolve(tex);
        URL.revokeObjectURL(imageUrl);
      }, undefined, reject);
    });

    faceTextureCache.set(cacheKey, texture);
    return texture;
  } catch (e) {
    console.warn(`[Character] Failed to load face reference: ${faceReference.imagePath}`, e);
    return null;
  }
}

export function createFaceMaterialFromReference(faceReference: FaceReference | undefined): THREE.MeshBasicMaterial | null {
  if (!faceReference) return null;
  
  // This is a synchronous version - texture should be pre-loaded
  const texture = faceTextureCache.get(faceReference.imagePath);
  if (!texture) return null;
  
  return createFaceMaterial(texture);
}

export async function prepareFaceReference(faceReference: FaceReference): Promise<THREE.MeshBasicMaterial | null> {
  const texture = await loadFaceTexture(faceReference);
  if (!texture) return null;
  return createFaceMaterial(texture);
}

function applyFaceTextureToHead(head: THREE.Mesh, faceMaterial: THREE.MeshBasicMaterial): void {
  // For blocky characters, the face is on the front face of the head cube
  // We need to replace the front face material
  const materials = head.material as THREE.Material[];
  if (Array.isArray(materials)) {
    // Find the front face material (typically index 0 or 2 for BoxGeometry)
    // BoxGeometry faces: 0=right, 1=left, 2=top, 3=bottom, 4=front, 5=back
    materials[4] = faceMaterial; // Front face
    head.material = materials;
  } else {
    // Single material - create multi-material
    const newMaterials = [
      materials, // right
      materials, // left
      materials, // top
      materials, // bottom
      faceMaterial, // front (face)
      materials  // back
    ];
    head.material = newMaterials;
  }
}

// ============================================================================
// Geometry Helpers (Optimized for 60 FPS)
// ============================================================================

export function createBlockGeometry(w: number, h: number, d: number): THREE.BoxGeometry {
  return new THREE.BoxGeometry(w, h, d, 1, 1, 1); // Minimal segments
}

export function createCylinderGeometry(rT: number, rB: number, h: number, seg: number = 8): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(rT, rB, h, seg, 1, false);
}

export function createSphereGeometry(r: number, seg: number = 8): THREE.SphereGeometry {
  return new THREE.SphereGeometry(r, seg, seg);
}

// ============================================================================
// R6 Character Factory
// ============================================================================

export interface R6Parts {
  head: THREE.Mesh;
  torso: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  root: THREE.Group;
  joints: Map<string, THREE.Object3D>;
}

export function createR6Character(
  colors: CharacterColors,
  position: [number, number, number] = [0, 0, 0]
): R6Parts {
  const dims = R6_DIMENSIONS;
  const root = new THREE.Group();
  root.position.set(...position);
  root.name = 'R6Character';

  const mats = {
    head: createRobloxMaterial(colors.head),
    torso: createRobloxMaterial(colors.torso),
    leftArm: createRobloxMaterial(colors.leftArm),
    rightArm: createRobloxMaterial(colors.rightArm),
    leftLeg: createRobloxMaterial(colors.leftLeg),
    rightLeg: createRobloxMaterial(colors.rightLeg)
  };

  // Torso (root)
  const torso = new THREE.Mesh(
    createBlockGeometry(dims.torso.width, dims.torso.height, dims.torso.depth),
    mats.torso
  );
  torso.castShadow = false;
  torso.receiveShadow = false;
  torso.name = 'torso';
  root.add(torso);

  // Head
  const head = new THREE.Mesh(
    createBlockGeometry(dims.head.width, dims.head.height, dims.head.depth),
    mats.head
  );
  head.position.set(0, dims.joints.neck.y, 0);
  head.castShadow = false;
  head.receiveShadow = false;
  head.name = 'head';
  torso.add(head);

  // Arms
  const leftArm = new THREE.Mesh(
    createBlockGeometry(dims.leftArm.width, dims.leftArm.height, dims.leftArm.depth),
    mats.leftArm
  );
  leftArm.position.set(dims.joints.leftShoulder.x, dims.joints.leftShoulder.y, 0);
  leftArm.castShadow = false;
  leftArm.receiveShadow = false;
  leftArm.name = 'leftArm';
  torso.add(leftArm);

  const rightArm = new THREE.Mesh(
    createBlockGeometry(dims.rightArm.width, dims.rightArm.height, dims.rightArm.depth),
    mats.rightArm
  );
  rightArm.position.set(dims.joints.rightShoulder.x, dims.joints.rightShoulder.y, 0);
  rightArm.castShadow = false;
  rightArm.receiveShadow = false;
  rightArm.name = 'rightArm';
  torso.add(rightArm);

  // Legs
  const leftLeg = new THREE.Mesh(
    createBlockGeometry(dims.leftLeg.width, dims.leftLeg.height, dims.leftLeg.depth),
    mats.leftLeg
  );
  leftLeg.position.set(dims.joints.leftHip.x, dims.joints.leftHip.y, 0);
  leftLeg.castShadow = false;
  leftLeg.receiveShadow = false;
  leftLeg.name = 'leftLeg';
  torso.add(leftLeg);

  const rightLeg = new THREE.Mesh(
    createBlockGeometry(dims.rightLeg.width, dims.rightLeg.height, dims.rightLeg.depth),
    mats.rightLeg
  );
  rightLeg.position.set(dims.joints.rightHip.x, dims.joints.rightHip.y, 0);
  rightLeg.castShadow = false;
  rightLeg.receiveShadow = false;
  rightLeg.name = 'rightLeg';
  torso.add(rightLeg);

  // Joints for animation
  const joints = new Map<string, THREE.Object3D>();

  const jointDefs: [string, THREE.Object3D, [number, number, number]][] = [
    ['neck', head, [0, dims.pivots.head.y, 0]],
    ['leftShoulder', leftArm, [0, dims.pivots.leftArm.y, 0]],
    ['rightShoulder', rightArm, [0, dims.pivots.rightArm.y, 0]],
    ['leftHip', leftLeg, [0, dims.pivots.leftLeg.y, 0]],
    ['rightHip', rightLeg, [0, dims.pivots.rightLeg.y, 0]]
  ];

  jointDefs.forEach(([name, parent, pos]) => {
    const joint = new THREE.Object3D();
    joint.position.set(...pos);
    joint.name = name;
    parent.add(joint);
    joints.set(name, joint);
  });

  return { head, torso, leftArm, rightArm, leftLeg, rightLeg, root, joints };
}

// ============================================================================
// R15 Character Factory
// ============================================================================

export interface R15Parts {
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
): R15Parts {
  const dims = R15_DIMENSIONS;
  const root = new THREE.Group();
  root.position.set(...position);
  root.name = 'R15Character';

  const skinMat = createRobloxMaterial(colors.head);
  const torsoMat = createRobloxMaterial(colors.torso);
  const armMat = createRobloxMaterial(colors.leftArm);
  const legMat = createRobloxMaterial(colors.leftLeg);
  const shoeMat = createRobloxMaterial('#2D2D2D');

  const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, name: string) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    m.receiveShadow = false;
    m.name = name;
    return m;
  };

  // Torso hierarchy
  const upperTorso = makeMesh(
    createBlockGeometry(dims.upperTorso.width, dims.upperTorso.height, dims.upperTorso.depth),
    torsoMat, 'upperTorso'
  );
  root.add(upperTorso);

  const lowerTorso = makeMesh(
    createBlockGeometry(dims.lowerTorso.width, dims.lowerTorso.height, dims.lowerTorso.depth),
    torsoMat, 'lowerTorso'
  );
  lowerTorso.position.set(0, -dims.upperTorso.height / 2 - dims.lowerTorso.height / 2, 0);
  upperTorso.add(lowerTorso);

  // Head
  const head = makeMesh(
    createBlockGeometry(dims.head.width, dims.head.height, dims.head.depth),
    skinMat, 'head'
  );
  head.position.set(0, dims.upperTorso.height / 2 + dims.head.height / 2, 0);
  upperTorso.add(head);

  // Left Arm
  const leftUpperArm = makeMesh(
    createBlockGeometry(dims.leftUpperArm.width, dims.leftUpperArm.height, dims.leftUpperArm.depth),
    armMat, 'leftUpperArm'
  );
  leftUpperArm.position.set(dims.joints.leftShoulder.x, dims.upperTorso.height / 2 - dims.leftUpperArm.height / 2, 0);
  upperTorso.add(leftUpperArm);

  const leftLowerArm = makeMesh(
    createBlockGeometry(dims.leftLowerArm.width, dims.leftLowerArm.height, dims.leftLowerArm.depth),
    armMat, 'leftLowerArm'
  );
  leftLowerArm.position.set(0, -dims.leftUpperArm.height / 2 - dims.leftLowerArm.height / 2, 0);
  leftUpperArm.add(leftLowerArm);

  const leftHand = makeMesh(
    createBlockGeometry(dims.leftHand.width, dims.leftHand.height, dims.leftHand.depth),
    skinMat, 'leftHand'
  );
  leftHand.position.set(0, -dims.leftLowerArm.height / 2 - dims.leftHand.height / 2, 0);
  leftLowerArm.add(leftHand);

  // Right Arm
  const rightUpperArm = makeMesh(
    createBlockGeometry(dims.rightUpperArm.width, dims.rightUpperArm.height, dims.rightUpperArm.depth),
    armMat, 'rightUpperArm'
  );
  rightUpperArm.position.set(dims.joints.rightShoulder.x, dims.upperTorso.height / 2 - dims.rightUpperArm.height / 2, 0);
  upperTorso.add(rightUpperArm);

  const rightLowerArm = makeMesh(
    createBlockGeometry(dims.rightLowerArm.width, dims.rightLowerArm.height, dims.rightLowerArm.depth),
    armMat, 'rightLowerArm'
  );
  rightLowerArm.position.set(0, -dims.rightUpperArm.height / 2 - dims.rightLowerArm.height / 2, 0);
  rightUpperArm.add(rightLowerArm);

  const rightHand = makeMesh(
    createBlockGeometry(dims.rightHand.width, dims.rightHand.height, dims.rightHand.depth),
    skinMat, 'rightHand'
  );
  rightHand.position.set(0, -dims.rightLowerArm.height / 2 - dims.rightHand.height / 2, 0);
  rightLowerArm.add(rightHand);

  // Left Leg
  const leftUpperLeg = makeMesh(
    createBlockGeometry(dims.leftUpperLeg.width, dims.leftUpperLeg.height, dims.leftUpperLeg.depth),
    legMat, 'leftUpperLeg'
  );
  leftUpperLeg.position.set(dims.joints.leftHip.x, -dims.lowerTorso.height / 2 - dims.leftUpperLeg.height / 2, 0);
  lowerTorso.add(leftUpperLeg);

  const leftLowerLeg = makeMesh(
    createBlockGeometry(dims.leftLowerLeg.width, dims.leftLowerLeg.height, dims.leftLowerLeg.depth),
    legMat, 'leftLowerLeg'
  );
  leftLowerLeg.position.set(0, -dims.leftUpperLeg.height / 2 - dims.leftLowerLeg.height / 2, 0);
  leftUpperLeg.add(leftLowerLeg);

  const leftFoot = makeMesh(
    createBlockGeometry(dims.leftFoot.width, dims.leftFoot.height, dims.leftFoot.depth),
    shoeMat, 'leftFoot'
  );
  leftFoot.position.set(0, -dims.leftLowerLeg.height / 2 - dims.leftFoot.height / 2, dims.leftFoot.depth / 2);
  leftLowerLeg.add(leftFoot);

  // Right Leg
  const rightUpperLeg = makeMesh(
    createBlockGeometry(dims.rightUpperLeg.width, dims.rightUpperLeg.height, dims.rightUpperLeg.depth),
    legMat, 'rightUpperLeg'
  );
  rightUpperLeg.position.set(dims.joints.rightHip.x, -dims.lowerTorso.height / 2 - dims.rightUpperLeg.height / 2, 0);
  lowerTorso.add(rightUpperLeg);

  const rightLowerLeg = makeMesh(
    createBlockGeometry(dims.rightLowerLeg.width, dims.rightLowerLeg.height, dims.rightLowerLeg.depth),
    legMat, 'rightLowerLeg'
  );
  rightLowerLeg.position.set(0, -dims.rightUpperLeg.height / 2 - dims.rightLowerLeg.height / 2, 0);
  rightUpperLeg.add(rightLowerLeg);

  const rightFoot = makeMesh(
    createBlockGeometry(dims.rightFoot.width, dims.rightFoot.height, dims.rightFoot.depth),
    shoeMat, 'rightFoot'
  );
  rightFoot.position.set(0, -dims.rightLowerLeg.height / 2 - dims.rightFoot.height / 2, dims.rightFoot.depth / 2);
  rightLowerLeg.add(rightFoot);

  // Joints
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
    ['rightAnkle', rightFoot, [0, dims.rightFoot.height / 2, -dims.rightFoot.depth / 2]]
  ];

  jointDefs.forEach(([name, parent, pos]) => {
    const joint = new THREE.Object3D();
    joint.position.set(...pos);
    joint.name = name;
    parent.add(joint);
    joints.set(name, joint);
  });

  return {
    head, upperTorso, lowerTorso,
    leftUpperArm, leftLowerArm, leftHand,
    rightUpperArm, rightLowerArm, rightHand,
    leftUpperLeg, leftLowerLeg, leftFoot,
    rightUpperLeg, rightLowerLeg, rightFoot,
    root, joints
  };
}

// ============================================================================
// Unified Character Factory
// ============================================================================

export async function createCharacter(character: Character): Promise<CharacterInstance> {
  let parts: R6Parts | R15Parts;
  const cfg = configManager.get();

  if (character.bodyType === 'R6') {
    parts = createR6Character(character.colors, character.position);
  } else {
    parts = createR15Character(character.colors, character.position);
  }

  // Apply rotation
  if (character.rotation) {
    parts.root.rotation.set(
      THREE.MathUtils.degToRad(character.rotation[0]),
      THREE.MathUtils.degToRad(character.rotation[1]),
      THREE.MathUtils.degToRad(character.rotation[2])
    );
  }

  // Apply scale
  parts.root.scale.setScalar(character.scale || 1);

  // Apply face reference if provided
  if (character.faceReference) {
    const faceMaterial = await prepareFaceReference(character.faceReference);
    if (faceMaterial) {
      const head = parts.head;
      if (head) {
        applyFaceTextureToHead(head, faceMaterial);
      }
    }
  }

  // Build parts map
  const partsMap = new Map<string, THREE.Mesh>();
  Object.entries(parts).forEach(([key, value]) => {
    if (value instanceof THREE.Mesh) {
      partsMap.set(key, value);
    }
  });

  // Create animation clips
  const clips = createAnimationClips(character.bodyType);

  const instance: CharacterInstance = {
    id: character.id,
    name: character.name,
    bodyType: character.bodyType,
    group: parts.root,
    parts: partsMap,
    joints: parts.joints,
    colors: character.colors,
    animations: clips,
    mixer: null, // Will be created at runtime
    scale: character.scale || 1,
    faceReference: character.faceReference,
    voiceProfile: character.voiceProfile
  };
  return instance;
}

export async function createCharacters(characters: Character[]): Promise<CharacterInstance[]> {
  const instances: CharacterInstance[] = [];
  for (const character of characters) {
    instances.push(await createCharacter(character));
  }
  return instances;
}

// ============================================================================
// Animation Clips (60 FPS, Smooth)
// ============================================================================

function createAnimationClips(bodyType: BodyType): Map<string, AnimationClip> {
  const clips = new Map<string, AnimationClip>();
  const fps = 60;

  // Helper to create clip
  const clip = (name: AnimationClipName, duration: number, loop: boolean, keyframes: Keyframe[]) => {
    clips.set(name, { name, duration, loop, fps, keyframes });
  };

  // IDLE - subtle breathing
  clip('idle', 3, true, [
    { time: 0, bone: 'torso', rotation: [0, 0, 0] },
    { time: 0, bone: 'head', rotation: [0, 0, 0] },
    { time: 0, bone: 'leftArm', rotation: [0, 0, -3] },
    { time: 0, bone: 'rightArm', rotation: [0, 0, 3] },
    { time: 1.5, bone: 'torso', rotation: [0.5, 0, 0] },
    { time: 1.5, bone: 'head', rotation: [-1, 2, 0] },
    { time: 1.5, bone: 'leftArm', rotation: [-2, 0, -5] },
    { time: 1.5, bone: 'rightArm', rotation: [-2, 0, 5] },
    { time: 3, bone: 'torso', rotation: [0, 0, 0] },
    { time: 3, bone: 'head', rotation: [0, 0, 0] },
    { time: 3, bone: 'leftArm', rotation: [0, 0, -3] },
    { time: 3, bone: 'rightArm', rotation: [0, 0, 3] }
  ]);

  // WALK - 60 FPS smooth
  clip('walk', 0.8, true, generateWalkKeyframes(0.8));

  // RUN - faster
  clip('run', 0.5, true, generateWalkKeyframes(0.5, 1.5));

  // JUMP
  clip('jump', 1.2, false, [
    { time: 0, bone: 'leftLeg', rotation: [-15, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [-15, 0, 0] },
    { time: 0, bone: 'leftArm', rotation: [45, 0, 0] }, { time: 0, bone: 'rightArm', rotation: [45, 0, 0] },
    { time: 0.2, bone: 'leftLeg', rotation: [-60, 0, 0] }, { time: 0.2, bone: 'rightLeg', rotation: [-60, 0, 0] },
    { time: 0.2, bone: 'leftArm', rotation: [90, 0, 0] }, { time: 0.2, bone: 'rightArm', rotation: [90, 0, 0] },
    { time: 0.6, bone: 'leftLeg', rotation: [-30, 0, 0] }, { time: 0.6, bone: 'rightLeg', rotation: [-30, 0, 0] },
    { time: 0.6, bone: 'leftArm', rotation: [30, 0, 0] }, { time: 0.6, bone: 'rightArm', rotation: [30, 0, 0] },
    { time: 1.0, bone: 'leftLeg', rotation: [10, 0, 0] }, { time: 1.0, bone: 'rightLeg', rotation: [10, 0, 0] },
    { time: 1.2, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 1.2, bone: 'rightLeg', rotation: [0, 0, 0] }
  ]);

  // WAVE
  clip('wave', 1.5, false, [
    { time: 0, bone: 'rightArm', rotation: [0, 0, 0] },
    { time: 0.2, bone: 'rightArm', rotation: [80, 0, 20] },
    { time: 0.4, bone: 'rightArm', rotation: [80, 0, -20] },
    { time: 0.6, bone: 'rightArm', rotation: [80, 0, 20] },
    { time: 0.8, bone: 'rightArm', rotation: [80, 0, -20] },
    { time: 1.0, bone: 'rightArm', rotation: [80, 0, 20] },
    { time: 1.5, bone: 'rightArm', rotation: [0, 0, 0] }
  ]);

  // DANCE
  clip('dance', 2, true, generateDanceKeyframes(2));

  // UWU POSE
  clip('uwu_pose', 1.5, false, [
    { time: 0, bone: 'leftArm', rotation: [0, 0, -15] }, { time: 0, bone: 'rightArm', rotation: [0, 0, 15] },
    { time: 0, bone: 'head', rotation: [-5, 0, 0] },
    { time: 0.5, bone: 'leftArm', rotation: [40, 0, -40] }, { time: 0.5, bone: 'rightArm', rotation: [40, 0, 40] },
    { time: 0.5, bone: 'head', rotation: [-10, 5, 0] },
    { time: 1.0, bone: 'leftArm', rotation: [40, 0, -30] }, { time: 1.0, bone: 'rightArm', rotation: [40, 0, 30] },
    { time: 1.0, bone: 'head', rotation: [-5, -5, 0] },
    { time: 1.5, bone: 'leftArm', rotation: [0, 0, -15] }, { time: 1.5, bone: 'rightArm', rotation: [0, 0, 15] },
    { time: 1.5, bone: 'head', rotation: [0, 0, 0] }
  ]);

  // EXCITED JUMP
  clip('excited_jump', 1, false, [
    { time: 0, bone: 'leftLeg', rotation: [-20, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [-20, 0, 0] },
    { time: 0, bone: 'leftArm', rotation: [70, 0, -20] }, { time: 0, bone: 'rightArm', rotation: [70, 0, 20] },
    { time: 0.15, bone: 'leftLeg', rotation: [-80, 0, 0] }, { time: 0.15, bone: 'rightLeg', rotation: [-80, 0, 0] },
    { time: 0.15, bone: 'leftArm', rotation: [130, 0, -40] }, { time: 0.15, bone: 'rightArm', rotation: [130, 0, 40] },
    { time: 0.4, bone: 'leftLeg', rotation: [-30, 0, 0] }, { time: 0.4, bone: 'rightLeg', rotation: [-30, 0, 0] },
    { time: 0.4, bone: 'leftArm', rotation: [50, 0, -15] }, { time: 0.4, bone: 'rightArm', rotation: [50, 0, 15] },
    { time: 0.7, bone: 'leftLeg', rotation: [10, 0, 0] }, { time: 0.7, bone: 'rightLeg', rotation: [10, 0, 0] },
    { time: 1.0, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 1.0, bone: 'rightLeg', rotation: [0, 0, 0] }
  ]);

  // SAD SLUMP
  clip('sad_slump', 2, false, [
    { time: 0, bone: 'torso', rotation: [0, 0, 0] }, { time: 0, bone: 'head', rotation: [0, 0, 0] },
    { time: 0.5, bone: 'torso', rotation: [10, 0, 0] }, { time: 0.5, bone: 'head', rotation: [-15, 0, 0] },
    { time: 0.5, bone: 'leftArm', rotation: [5, 0, -5] }, { time: 0.5, bone: 'rightArm', rotation: [5, 0, 5] },
    { time: 1.5, bone: 'torso', rotation: [20, 0, 0] }, { time: 1.5, bone: 'head', rotation: [-25, 0, 0] },
    { time: 2, bone: 'torso', rotation: [20, 0, 0] }, { time: 2, bone: 'head', rotation: [-25, 0, 0] }
  ]);

  // POINT
  clip('point', 1, false, [
    { time: 0, bone: 'rightArm', rotation: [0, 0, 0] }, { time: 0, bone: 'head', rotation: [0, 0, 0] },
    { time: 0.2, bone: 'rightArm', rotation: [90, 0, 0] }, { time: 0.2, bone: 'head', rotation: [0, -20, 0] },
    { time: 0.8, bone: 'rightArm', rotation: [90, 0, 0] },
    { time: 1.0, bone: 'rightArm', rotation: [0, 0, 0] }, { time: 1.0, bone: 'head', rotation: [0, 0, 0] }
  ]);

  // CELEBRATE
  clip('celebrate', 2, false, generateDanceKeyframes(2, true));

  // CONFUSED
  clip('confused', 1.5, false, [
    { time: 0, bone: 'head', rotation: [0, 0, 0] },
    { time: 0.3, bone: 'head', rotation: [0, 0, 15] },
    { time: 0.6, bone: 'head', rotation: [0, 0, -15] },
    { time: 0.9, bone: 'head', rotation: [10, 0, 0] },
    { time: 1.5, bone: 'head', rotation: [0, 0, 0] }
  ]);

  // ANGRY
  clip('angry', 1, false, [
    { time: 0, bone: 'torso', rotation: [0, 0, 0] }, { time: 0, bone: 'leftArm', rotation: [0, 0, -10] }, { time: 0, bone: 'rightArm', rotation: [0, 0, 10] },
    { time: 0.2, bone: 'torso', rotation: [-5, 0, 0] }, { time: 0.2, bone: 'leftArm', rotation: [30, 0, -30] }, { time: 0.2, bone: 'rightArm', rotation: [30, 0, 30] },
    { time: 0.5, bone: 'torso', rotation: [0, 0, 0] }, { time: 0.5, bone: 'leftArm', rotation: [0, 0, -10] }, { time: 0.5, bone: 'rightArm', rotation: [0, 0, 10] },
    { time: 1.0, bone: 'torso', rotation: [0, 0, 0] }
  ]);

  // LAUGH
  clip('laugh', 2, true, [
    { time: 0, bone: 'torso', rotation: [0, 0, 0] }, { time: 0, bone: 'head', rotation: [0, 0, 0] },
    { time: 0.3, bone: 'torso', rotation: [-8, 0, 0] }, { time: 0.3, bone: 'head', rotation: [10, 5, 0] },
    { time: 0.6, bone: 'torso', rotation: [0, 0, 0] }, { time: 0.6, bone: 'head', rotation: [0, -5, 0] },
    { time: 1.0, bone: 'torso', rotation: [-5, 0, 0] }, { time: 1.0, bone: 'head', rotation: [5, 0, 0] },
    { time: 2.0, bone: 'torso', rotation: [0, 0, 0] }
  ]);

  // FALL
  clip('fall', 2, false, [
    { time: 0, bone: 'leftArm', rotation: [0, 0, -90] }, { time: 0, bone: 'rightArm', rotation: [0, 0, 90] },
    { time: 0, bone: 'leftLeg', rotation: [0, 0, 0] }, { time: 0, bone: 'rightLeg', rotation: [0, 0, 0] },
    { time: 0.5, bone: 'leftArm', rotation: [-45, 0, -90] }, { time: 0.5, bone: 'rightArm', rotation: [-45, 0, 90] },
    { time: 0.5, bone: 'leftLeg', rotation: [45, 0, 0] }, { time: 0.5, bone: 'rightLeg', rotation: [45, 0, 0] },
    { time: 1.0, bone: 'torso', rotation: [90, 0, 0] },
    { time: 2.0, bone: 'torso', rotation: [90, 0, 0] }
  ]);

  return clips;
}

// ============================================================================
// Keyframe Generators
// ============================================================================

function generateWalkKeyframes(duration: number, intensity: number = 1): Keyframe[] {
  const frames = 4;
  const keyframes: Keyframe[] = [];
  const legSwing = 45 * intensity;
  const armSwing = 45 * intensity;

  for (let i = 0; i <= frames; i++) {
    const t = (i / frames) * duration;
    const phase = (i / frames) * Math.PI * 2;
    
    keyframes.push(
      { time: t, bone: 'leftLeg', rotation: [Math.sin(phase) * legSwing, 0, 0] },
      { time: t, bone: 'rightLeg', rotation: [Math.sin(phase + Math.PI) * legSwing, 0, 0] },
      { time: t, bone: 'leftArm', rotation: [Math.sin(phase + Math.PI) * armSwing, 0, 0] },
      { time: t, bone: 'rightArm', rotation: [Math.sin(phase) * armSwing, 0, 0] }
    );
  }
  return keyframes;
}

function generateDanceKeyframes(duration: number, celebrate: boolean = false): Keyframe[] {
  const beats = 8;
  const keyframes: Keyframe[] = [];
  const moveIntensity = celebrate ? 1.5 : 1;

  for (let i = 0; i <= beats; i++) {
    const t = (i / beats) * duration;
    const angle = (i / beats) * Math.PI * 2;

    keyframes.push(
      { time: t, bone: 'torso', rotation: [0, Math.sin(angle) * 15 * moveIntensity, 0] },
      { time: t, bone: 'leftArm', rotation: [Math.sin(angle) * 45, 0, Math.cos(angle) * 45] },
      { time: t, bone: 'rightArm', rotation: [Math.sin(angle + Math.PI) * 45, 0, Math.cos(angle + Math.PI) * 45] },
      { time: t, bone: 'leftLeg', rotation: [Math.max(0, Math.sin(angle) * 20), 0, 0] },
      { time: t, bone: 'rightLeg', rotation: [Math.max(0, Math.sin(angle + Math.PI) * 20), 0, 0] },
      { time: t, bone: 'head', rotation: [Math.sin(angle * 2) * 5, Math.sin(angle) * 10, 0] }
    );
  }
  return keyframes;
}

// ============================================================================
// Bone Name Mapping
// ============================================================================

export function getBoneMap(bodyType: BodyType): Record<string, string> {
  if (bodyType === 'R6') {
    return {
      head: 'head', torso: 'torso', leftArm: 'leftArm', rightArm: 'rightArm',
      leftLeg: 'leftLeg', rightLeg: 'rightLeg',
      leftShoulder: 'leftShoulder', rightShoulder: 'rightShoulder',
      leftHip: 'leftHip', rightHip: 'rightHip', neck: 'neck'
    };
  }
  return {
    head: 'head', torso: 'upperTorso', upperTorso: 'upperTorso', lowerTorso: 'lowerTorso',
    leftArm: 'leftUpperArm', leftUpperArm: 'leftUpperArm', leftLowerArm: 'leftLowerArm', leftHand: 'leftHand',
    rightArm: 'rightUpperArm', rightUpperArm: 'rightUpperArm', rightLowerArm: 'rightLowerArm', rightHand: 'rightHand',
    leftLeg: 'leftUpperLeg', leftUpperLeg: 'leftUpperLeg', leftLowerLeg: 'leftLowerLeg', leftFoot: 'leftFoot',
    rightLeg: 'rightUpperLeg', rightUpperLeg: 'rightUpperLeg', rightLowerLeg: 'rightLowerLeg', rightFoot: 'rightFoot',
    leftShoulder: 'leftShoulder', leftElbow: 'leftElbow', leftWrist: 'leftWrist',
    rightShoulder: 'rightShoulder', rightElbow: 'rightElbow', rightWrist: 'rightWrist',
    leftHip: 'leftHip', leftKnee: 'leftKnee', leftAnkle: 'leftAnkle',
    rightHip: 'rightHip', rightKnee: 'rightKnee', rightAnkle: 'rightAnkle',
    waist: 'waist', neck: 'neck'
  };
}