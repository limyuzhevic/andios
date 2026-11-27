/**
 * andios — Asset Loader
 * Loads all assets from the set/ folder: audio, accessories, environments, materials.
 */

import * as fs from 'fs/promises';
import * as path from 'path';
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

export class AssetLoader {
  private basePath: string;
  private manifest: AssetManifest | null = null;

  constructor(basePath: string = './set') {
    this.basePath = basePath;
  }

  async loadAll(): Promise<LoadedAssets> {
    await this.loadManifest();

    const [audio, accessories, environments, materials] = await Promise.all([
      this.loadAudio(),
      this.loadAccessories(),
      this.loadEnvironments(),
      this.loadMaterials(),
    ]);

    return { audio, accessories, environments, materials };
  }

  private async loadManifest(): Promise<void> {
    const manifestPath = path.join(this.basePath, 'audio', 'manifest.json');
    try {
      const content = await fs.readFile(manifestPath, 'utf-8');
      this.manifest = JSON.parse(content);
    } catch {
      // Fallback manifest if file doesn't exist
      this.manifest = this.getDefaultManifest();
    }
  }

  private getDefaultManifest(): AssetManifest {
    return {
      version: 1,
      audio: {
        voice: {
          id: 'alex_high_energy',
          provider: 'elevenlabs',
          voiceId: 'Alex',
          settings: { stability: 0.3, similarityBoost: 0.8, style: 0.9, useSpeakerBoost: true, pitch: 1.4, speed: 1.15 },
          description: 'High-pitch, energetic Alex voice',
          file: 'alex_high_energy.mp3',
        },
        sfx: [
          { id: 'jump', file: 'sfx_jump.mp3', volume: 0.7, description: 'Jump sound' },
          { id: 'pop', file: 'sfx_pop.mp3', volume: 0.6, description: 'Pop sound' },
        ],
        bgm: [
          { id: 'upbeat_loop', file: 'bgm_upbeat_loop.mp3', volume: 0.25, loop: true, description: 'BGM loop' },
        ],
      },
      accessories: [],
      environments: [],
      materials: [],
    };
  }

  private async loadAudio(): Promise<LoadedAssets['audio']> {
    if (!this.manifest) await this.loadManifest();
    const audio = this.manifest!.audio;

    return {
      manifest: audio,
      voice: audio.voice,
      sfx: audio.sfx,
      bgm: audio.bgm,
    };
  }

  private async loadAccessories(): Promise<AccessoryManifest[]> {
    const dir = path.join(this.basePath, 'accessories');
    const files = await this.readJsonFiles(dir);
    return files.map(f => f.data as AccessoryManifest);
  }

  private async loadEnvironments(): Promise<EnvironmentManifest[]> {
    const dir = path.join(this.basePath, 'environments');
    const files = await this.readJsonFiles(dir);
    return files.map(f => f.data as EnvironmentManifest);
  }

  private async loadMaterials(): Promise<MaterialManifest[]> {
    const dir = path.join(this.basePath, 'materials');
    const files = await this.readJsonFiles(dir);
    return files.map(f => f.data as MaterialManifest);
  }

  private async readJsonFiles(dir: string): Promise<Array<{ filename: string; data: unknown }>> {
    try {
      const files = await fs.readdir(dir);
      const jsonFiles = files.filter((f: string) => f.endsWith('.json'));

      const results = await Promise.all(
        jsonFiles.map(async (file: string) => {
          const content = await fs.readFile(path.join(dir, file), 'utf-8');
          return { filename: file, data: JSON.parse(content) };
        })
      );
      return results;
    } catch {
      return [];
    }
  }

  // ============================================================================
  // Three.js Asset Construction Helpers
  // ============================================================================

  createMaterial(materialDef: MaterialManifest): THREE.Material {
    const props = materialDef.properties as Record<string, unknown>;
    const MaterialClass = this.getMaterialClass(materialDef.type);

    return new MaterialClass(props);
  }

  private getMaterialClass(type: string): new (parameters?: Record<string, unknown>) => THREE.Material {
    switch (type) {
      case 'MeshStandardMaterial': return THREE.MeshStandardMaterial;
      case 'MeshBasicMaterial': return THREE.MeshBasicMaterial;
      case 'MeshPhongMaterial': return THREE.MeshPhongMaterial;
      case 'MeshToonMaterial': return THREE.MeshToonMaterial;
      default: return THREE.MeshStandardMaterial;
    }
  }

  createGeometry(geoDef: { type: string; args: unknown[] }): THREE.BufferGeometry {
    const GeometryClass = this.getGeometryClass(geoDef.type);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new (GeometryClass as any)(...geoDef.args);
  }

  private getGeometryClass(type: string): new (...args: unknown[]) => THREE.BufferGeometry {
    switch (type) {
      case 'BoxGeometry': return THREE.BoxGeometry as any;
      case 'CylinderGeometry': return THREE.CylinderGeometry as any;
      case 'SphereGeometry': return THREE.SphereGeometry as any;
      case 'PlaneGeometry': return THREE.PlaneGeometry as any;
      case 'CapsuleGeometry': return THREE.CapsuleGeometry as any;
      case 'TorusGeometry': return THREE.TorusGeometry as any;
      case 'ConeGeometry': return THREE.ConeGeometry as any;
      default: return THREE.BoxGeometry as any;
    }
  }

  createAccessory(accDef: AccessoryManifest, material: THREE.Material): THREE.Group {
    const group = new THREE.Group();

    Object.entries(accDef.geometry).forEach(([, geoDef]) => {
      const geometry = this.createGeometry(geoDef);
      const mesh = new THREE.Mesh(geometry, material.clone());
      const pos = geoDef.position ?? [0, 0, 0];
      const rot = geoDef.rotation ?? [0, 0, 0];
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(
        THREE.MathUtils.degToRad(rot[0]),
        THREE.MathUtils.degToRad(rot[1]),
        THREE.MathUtils.degToRad(rot[2])
      );
      if (geoDef.scale) mesh.scale.set(geoDef.scale[0], geoDef.scale[1], geoDef.scale[2]);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
    });

    return group;
  }

  createEnvironment(envDef: EnvironmentManifest, material: THREE.Material): THREE.Group {
    const group = new THREE.Group();

    Object.entries(envDef.geometry).forEach(([, geoDef]) => {
      const geometry = this.createGeometry(geoDef);
      const mesh = new THREE.Mesh(geometry, material.clone());
      const pos = geoDef.position ?? [0, 0, 0];
      const rot = geoDef.rotation ?? [0, 0, 0];
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(
        THREE.MathUtils.degToRad(rot[0]),
        THREE.MathUtils.degToRad(rot[1]),
        THREE.MathUtils.degToRad(rot[2])
      );
      if (geoDef.scale) mesh.scale.set(geoDef.scale[0], geoDef.scale[1], geoDef.scale[2]);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
    });

    return group;
  }
}