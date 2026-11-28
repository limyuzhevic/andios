/**
 * andios — Character Factory
 * Creates blocky/Roblox-style characters using three.js primitives.
 * R6 (6 parts) and R15 (15 parts) rig support.
 */
import * as THREE from 'three';
import type { Character, CharacterColors, BodyType, AnimationClipName, AnimationClip } from '../types.js';
export declare function createRobloxMaterial(color: string): THREE.MeshStandardMaterial;
export declare function createNeonMaterial(color: string, intensity?: number): THREE.MeshStandardMaterial;
export declare function createGlassMaterial(color: string): THREE.MeshStandardMaterial;
export declare function createBlockGeometry(width: number, height: number, depth: number): THREE.BoxGeometry;
export declare function createCylinderGeometry(radiusTop: number, radiusBottom: number, height: number, segments?: number): THREE.CylinderGeometry;
export declare function createSphereGeometry(radius: number, segments?: number): THREE.SphereGeometry;
export interface R6CharacterParts {
    head: THREE.Mesh;
    torso: THREE.Mesh;
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    root: THREE.Group;
    joints: Map<string, THREE.Object3D>;
}
export declare function createR6Character(colors: CharacterColors, position?: [number, number, number]): R6CharacterParts;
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
export declare function createR15Character(colors: CharacterColors, position?: [number, number, number]): R15CharacterParts;
export interface CharacterInstance {
    id: string;
    name: string;
    bodyType: BodyType;
    group: THREE.Group;
    parts: Record<string, THREE.Mesh>;
    joints: Map<string, THREE.Object3D>;
    colors: CharacterColors;
}
export declare function createCharacter(character: Character): CharacterInstance;
export declare function createCharacters(characters: Character[]): CharacterInstance[];
export declare const DEFAULT_ANIMATION_CLIPS: Record<AnimationClipName, AnimationClip>;
export declare function getBoneMap(bodyType: BodyType): Record<string, string>;
//# sourceMappingURL=factory.d.ts.map