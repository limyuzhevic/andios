/**
 * andios — Main Entry Point
 * Pipeline: Story → Characters → Animation → Export
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { generateStory } from './story/generate.js';
import { createCharacter, createCharacters } from './character/factory.js';
import { generateCharacterColors } from './utils/roblox.js';
import { AnimationBuilder } from './animation/builder.js';
import { AnimationExporter, exportAnimation } from './animation/exporter.js';
import { AssetLoader, LoadedAssets } from './assets/loader.js';
import type { Story, Character, GenerationManifest, CharacterColors, BodyType, StorySeed } from './types.js';

// ============================================================================
// Configuration
// ============================================================================

export interface AndiosConfig {
  outputDir: string;
  setDir: string;
  defaultDuration: number;
  defaultFps: number;
  defaultBodyType: BodyType;
}

export const DEFAULT_CONFIG: AndiosConfig = {
  outputDir: './dist',
  setDir: './set',
  defaultDuration: 45,
  defaultFps: 12,
  defaultBodyType: 'R6',
};

// ============================================================================
// Pipeline Class
// ============================================================================

export class AndiosPipeline {
  private config: AndiosConfig;
  private assets: LoadedAssets | null = null;

  constructor(config: Partial<AndiosConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // ---------------------------------------------------------------------------
  // Asset Loading
  // ---------------------------------------------------------------------------

  async loadAssets(): Promise<LoadedAssets> {
    const loader = new AssetLoader(this.config.setDir);
    this.assets = await loader.loadAll();
    return this.assets;
  }

  // ---------------------------------------------------------------------------
  // Story Generation
  // ---------------------------------------------------------------------------

  generateStory(seed: StorySeed = {}): Story {
    const fullSeed: StorySeed = {
      durationTarget: seed.durationTarget ?? this.config.defaultDuration,
      theme: seed.theme,
      characters: seed.characters,
      setting: seed.setting,
      tone: seed.tone,
      requiredElements: seed.requiredElements,
    };
    return generateStory(fullSeed);
  }

  // ---------------------------------------------------------------------------
  // Character Generation
  // ---------------------------------------------------------------------------

  generateCharacters(story: Story, count?: number): Character[] {
    const numChars = count ?? story.dialogue.length > 0
      ? new Set(story.dialogue.map(d => d.characterId)).size
      : 2;

    const characters: Character[] = [];
    const usedIds = new Set<string>();

    // Create characters from dialogue
    story.dialogue.forEach(line => {
      if (!usedIds.has(line.characterId)) {
        characters.push(this.createCharacterFromDialogue(line.characterId, line.emotion, characters.length));
        usedIds.add(line.characterId);
      }
    });

    // Fill remaining slots
    while (characters.length < numChars) {
      const id = `char_${characters.length + 1}`;
      if (!usedIds.has(id)) {
        characters.push(this.createCharacterFromDialogue(id, 'neutral', characters.length));
        usedIds.add(id);
      }
    }

    return characters;
  }

  private createCharacterFromDialogue(id: string, emotion: 'uwu' | 'excited' | 'neutral' | 'sad' | 'angry' | 'surprised', existingCount: number): Character {
    const colors = generateCharacterColors(this.config.defaultBodyType, 'coordinated');
    const names = ['Blocky', 'Stud', 'Blox', 'Robby', 'Noob', 'Pro', 'Guest', 'Admin'];
    const name = names[Math.floor(Math.random() * names.length)] + '_' + id.slice(-1);

    return {
      id,
      name,
      bodyType: this.config.defaultBodyType,
      colors,
      accessories: this.getRandomAccessories(emotion),
      position: this.getSpawnPosition(existingCount),
      rotation: [0, Math.random() * 360, 0],
    };
  }

  private getRandomAccessories(emotion: string): Array<{ id: string; type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder' }> {
    const accessories: Array<{ id: string; type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder' }> = [];

    // Always add face
    accessories.push({ id: 'face_uwu', type: 'face' });

    // Random hat (30% chance)
    if (Math.random() < 0.3) {
      accessories.push({ id: 'hat_cap', type: 'hat' });
    }

    // Emotion-based back accessory
    if (emotion === 'excited' && Math.random() < 0.4) {
      accessories.push({ id: 'back_wings', type: 'back' });
    }

    return accessories;
  }

  private getSpawnPosition(index: number): [number, number, number] {
    const radius = 4;
    const angle = (index * 2 * Math.PI) / 4;
    return [
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
    ];
  }

  // ---------------------------------------------------------------------------
  // Full Pipeline Execution
  // ---------------------------------------------------------------------------

  async run(seed: StorySeed = {}): Promise<GenerationManifest> {
    console.log('[andios] Starting pipeline...');

    // 1. Load assets
    console.log('[andios] Loading assets from', this.config.setDir);
    await this.loadAssets();

    // 2. Generate story
    console.log('[andios] Generating story...');
    const story = this.generateStory(seed);
    console.log(`[andios] Story: "${story.title}" (${story.durationSeconds}s)`);

    // 3. Generate characters
    console.log('[andios] Creating characters...');
    const characters = this.generateCharacters(story);
    console.log(`[andios] Created ${characters.length} characters`);

    // 4. Build animation
    console.log('[andios] Building animation...');
    const builder = new AnimationBuilder(story, characters, this.assets!);
    await builder.build();

    // 5. Export
    console.log('[andios] Exporting to', this.config.outputDir);
    const manifest = await exportAnimation({
      outputDir: this.config.outputDir,
      story,
      characters,
      assets: this.assets!,
    });

    console.log('[andios] Done! Manifest:', manifest);
    return manifest;
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

export async function runAndios(seed?: StorySeed, config?: Partial<AndiosConfig>): Promise<GenerationManifest> {
  const pipeline = new AndiosPipeline(config);
  return pipeline.run(seed);
}

export function createCharacterDef(
  id: string,
  name: string,
  bodyType: BodyType = 'R6',
  colors?: CharacterColors,
  accessories?: Character['accessories']
): Character {
  return {
    id,
    name,
    bodyType,
    colors: colors ?? generateCharacterColors(bodyType, 'coordinated'),
    accessories: accessories ?? [{ id: 'face_uwu', type: 'face' }],
  };
}

// ============================================================================
// CLI Entry Point
// ============================================================================

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const seed: StorySeed = {};
  const config: Partial<AndiosConfig> = {};

  // Parse simple CLI args
  args.forEach((arg: string, i: number) => {
    const nextArg = args[i + 1];
    if (arg === '--theme' && nextArg) seed.theme = nextArg as StorySeed['theme'];
    if (arg === '--duration' && nextArg) seed.durationTarget = parseInt(nextArg, 10);
    if (arg === '--chars' && nextArg) seed.characters = parseInt(nextArg, 10);
    if (arg === '--tone' && nextArg) seed.tone = nextArg as StorySeed['tone'];
    if (arg === '--output' && nextArg) config.outputDir = nextArg;
  });

  try {
    const manifest = await runAndios(seed, config);
    console.log('\n✅ Generation complete!');
    console.log(`📁 Output: ${config.outputDir ?? './dist'}`);
    console.log(`📄 Manifest: ${path.join(config.outputDir ?? './dist', 'manifest.json')}`);
  } catch (error) {
    console.error('❌ Generation failed:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}