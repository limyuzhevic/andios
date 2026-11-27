/**
 * andios — Animation Exporter
 * Writes the generated animation code and manifest to disk.
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import type { GenerationManifest, Story, Character } from '../types.js';
import { AnimationBuilder } from './builder.js';
import { AssetLoader, LoadedAssets } from '../assets/loader.js';

export interface ExportOptions {
  outputDir: string;
  story: Story;
  characters: Character[];
  assets: LoadedAssets;
}

export class AnimationExporter {
  private options: ExportOptions;

  constructor(options: ExportOptions) {
    this.options = options;
  }

  async export(): Promise<GenerationManifest> {
    const { outputDir, story, characters, assets } = this.options;

    // Ensure output directory exists
    await fs.mkdir(outputDir, { recursive: true });

    // Build animation
    const builder = new AnimationBuilder(story, characters, assets);
    await builder.build();

    // Generate code
    const animationCode = builder.generateAnimationCode();

    // Write files
    await this.writeFile(path.join(outputDir, 'animation.js'), animationCode);
    await this.writeFile(path.join(outputDir, 'story.json'), JSON.stringify(story, null, 2));
    await this.writeFile(path.join(outputDir, 'characters.json'), JSON.stringify(characters, null, 2));

    // Generate manifest
    const manifest: GenerationManifest = {
      story: 'story.json',
      characters: 'characters.json',
      animation: 'animation.js',
      assets: this.collectAssetPaths(assets),
      duration: story.durationSeconds,
      fps: 12,
      generatedAt: new Date().toISOString(),
    };

    await this.writeFile(path.join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

    return manifest;
  }

  private collectAssetPaths(assets: LoadedAssets): string[] {
    const paths: string[] = [];

    // Audio
    if (assets.audio.voice) paths.push(`set/audio/${assets.audio.voice.file}`);
    assets.audio.sfx.forEach(sfx => paths.push(`set/audio/${sfx.file}`));
    assets.audio.bgm.forEach(bgm => paths.push(`set/audio/${bgm.file}`));

    // Accessories
    assets.accessories.forEach(acc => paths.push(`set/accessories/${acc.id}.json`));

    // Environments
    assets.environments.forEach(env => paths.push(`set/environments/${env.id}.json`));

    // Materials
    assets.materials.forEach(mat => paths.push(`set/materials/${mat.id}.json`));

    return [...new Set(paths)];
  }

  private async writeFile(filePath: string, content: string): Promise<void> {
    await fs.writeFile(filePath, content, 'utf-8');
  }
}

// Convenience function
export async function exportAnimation(options: ExportOptions): Promise<GenerationManifest> {
  const exporter = new AnimationExporter(options);
  return exporter.export();
}