/**
 * andios — Asset Loader
 * Loads all assets from the set/ folder: audio, accessories, environments, materials.
 */
import * as fs from 'fs/promises';
import * as path from 'path';
import * as THREE from 'three';
export class AssetLoader {
    basePath;
    manifest = null;
    constructor(basePath = './set') {
        this.basePath = basePath;
    }
    async loadAll() {
        await this.loadManifest();
        const [audio, accessories, environments, materials] = await Promise.all([
            this.loadAudio(),
            this.loadAccessories(),
            this.loadEnvironments(),
            this.loadMaterials(),
        ]);
        return { audio, accessories, environments, materials };
    }
    async loadManifest() {
        const manifestPath = path.join(this.basePath, 'audio', 'manifest.json');
        try {
            const content = await fs.readFile(manifestPath, 'utf-8');
            this.manifest = JSON.parse(content);
        }
        catch {
            // Fallback manifest if file doesn't exist
            this.manifest = this.getDefaultManifest();
        }
    }
    getDefaultManifest() {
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
    async loadAudio() {
        if (!this.manifest)
            await this.loadManifest();
        const audio = this.manifest.audio;
        return {
            manifest: audio,
            voice: audio.voice,
            sfx: audio.sfx,
            bgm: audio.bgm,
        };
    }
    async loadAccessories() {
        const dir = path.join(this.basePath, 'accessories');
        const files = await this.readJsonFiles(dir);
        return files.map(f => f.data);
    }
    async loadEnvironments() {
        const dir = path.join(this.basePath, 'environments');
        const files = await this.readJsonFiles(dir);
        return files.map(f => f.data);
    }
    async loadMaterials() {
        const dir = path.join(this.basePath, 'materials');
        const files = await this.readJsonFiles(dir);
        return files.map(f => f.data);
    }
    async readJsonFiles(dir) {
        try {
            const files = await fs.readdir(dir);
            const jsonFiles = files.filter((f) => f.endsWith('.json'));
            const results = await Promise.all(jsonFiles.map(async (file) => {
                const content = await fs.readFile(path.join(dir, file), 'utf-8');
                return { filename: file, data: JSON.parse(content) };
            }));
            return results;
        }
        catch {
            return [];
        }
    }
    // ============================================================================
    // Three.js Asset Construction Helpers
    // ============================================================================
    createMaterial(materialDef) {
        const props = materialDef.properties;
        const MaterialClass = this.getMaterialClass(materialDef.type);
        return new MaterialClass(props);
    }
    getMaterialClass(type) {
        switch (type) {
            case 'MeshStandardMaterial': return THREE.MeshStandardMaterial;
            case 'MeshBasicMaterial': return THREE.MeshBasicMaterial;
            case 'MeshPhongMaterial': return THREE.MeshPhongMaterial;
            case 'MeshToonMaterial': return THREE.MeshToonMaterial;
            default: return THREE.MeshStandardMaterial;
        }
    }
    createGeometry(geoDef) {
        const GeometryClass = this.getGeometryClass(geoDef.type);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return new GeometryClass(...geoDef.args);
    }
    getGeometryClass(type) {
        switch (type) {
            case 'BoxGeometry': return THREE.BoxGeometry;
            case 'CylinderGeometry': return THREE.CylinderGeometry;
            case 'SphereGeometry': return THREE.SphereGeometry;
            case 'PlaneGeometry': return THREE.PlaneGeometry;
            case 'CapsuleGeometry': return THREE.CapsuleGeometry;
            case 'TorusGeometry': return THREE.TorusGeometry;
            case 'ConeGeometry': return THREE.ConeGeometry;
            default: return THREE.BoxGeometry;
        }
    }
    createAccessory(accDef, material) {
        const group = new THREE.Group();
        Object.entries(accDef.geometry).forEach(([, geoDef]) => {
            const geometry = this.createGeometry(geoDef);
            const mesh = new THREE.Mesh(geometry, material.clone());
            const pos = geoDef.position ?? [0, 0, 0];
            const rot = geoDef.rotation ?? [0, 0, 0];
            mesh.position.set(pos[0], pos[1], pos[2]);
            mesh.rotation.set(THREE.MathUtils.degToRad(rot[0]), THREE.MathUtils.degToRad(rot[1]), THREE.MathUtils.degToRad(rot[2]));
            if (geoDef.scale)
                mesh.scale.set(geoDef.scale[0], geoDef.scale[1], geoDef.scale[2]);
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            group.add(mesh);
        });
        return group;
    }
    createEnvironment(envDef, material) {
        const group = new THREE.Group();
        Object.entries(envDef.geometry).forEach(([, geoDef]) => {
            const geometry = this.createGeometry(geoDef);
            const mesh = new THREE.Mesh(geometry, material.clone());
            const pos = geoDef.position ?? [0, 0, 0];
            const rot = geoDef.rotation ?? [0, 0, 0];
            mesh.position.set(pos[0], pos[1], pos[2]);
            mesh.rotation.set(THREE.MathUtils.degToRad(rot[0]), THREE.MathUtils.degToRad(rot[1]), THREE.MathUtils.degToRad(rot[2]));
            if (geoDef.scale)
                mesh.scale.set(geoDef.scale[0], geoDef.scale[1], geoDef.scale[2]);
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            group.add(mesh);
        });
        return group;
    }
}
//# sourceMappingURL=loader.js.map