/**
 * andios — Asset Loader
 * Loads all assets from the set/ folder: audio, accessories, environments, materials.
 */
import * as THREE from 'three';
import type { AssetManifest, AccessoryManifest, EnvironmentManifest, MaterialManifest } from '../types.js';
export interface LoadedAssets {
    audio: {
        manifest: AssetManifest['audio'];
        voice: AssetManifest['audio']['voice'] | null;
        sfx: AssetManifest['audio']['sfx'];
        bgm: AssetManifest['audio']['bgm'];
    };
    accessories: AccessoryManifest[];
    environments: EnvironmentManifest[];
    materials: MaterialManifest[];
}
export declare class AssetLoader {
    private basePath;
    private manifest;
    constructor(basePath?: string);
    loadAll(): Promise<LoadedAssets>;
    private loadManifest;
    private getDefaultManifest;
    private loadAudio;
    private loadAccessories;
    private loadEnvironments;
    private loadMaterials;
    private readJsonFiles;
    createMaterial(materialDef: MaterialManifest): THREE.Material;
    private getMaterialClass;
    createGeometry(geoDef: {
        type: string;
        args: unknown[];
    }): THREE.BufferGeometry;
    private getGeometryClass;
    createAccessory(accDef: AccessoryManifest, material: THREE.Material): THREE.Group;
    createEnvironment(envDef: EnvironmentManifest, material: THREE.Material): THREE.Group;
}
//# sourceMappingURL=loader.d.ts.map