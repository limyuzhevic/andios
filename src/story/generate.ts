/**
 * andios — Story Generator
 * Generates a complete story.json with beats, dialogue, and timing.
 */

import type { Story, StoryBeat, DialogueLine, Emotion, StorySeed, GeneratedStory, StoryTemplate, DialogueTemplate } from '../types.js';
import { STORY_TEMPLATES, addUwuToDialogue } from './types.js';
import { quantizeTime, ROBLOX_FRAME_TIME } from '../utils/roblox.js';

// ============================================================================
// Configuration
// ============================================================================

const MAX_DURATION = 60; // seconds
const MIN_DURATION = 15;

// ============================================================================
// Story Generator
// ============================================================================

export class StoryGenerator {
  private seed: StorySeed;
  private template: StoryTemplate;

  constructor(seed: StorySeed = {}) {
    this.seed = {
      theme: seed.theme ?? 'random',
      characters: Math.min(Math.max(seed.characters ?? 2, 1), 4),
      setting: seed.setting ?? 'baseplate',
      durationTarget: Math.min(Math.max(seed.durationTarget ?? 45, MIN_DURATION), MAX_DURATION),
      tone: seed.tone ?? 'wholesome',
      requiredElements: seed.requiredElements ?? [],
    };
    this.template = this.selectTemplate();
  }

  private selectTemplate(): StoryTemplate {
    let candidates = STORY_TEMPLATES;

    if (this.seed.theme !== 'random') {
      candidates = candidates.filter((t) => t.theme === this.seed.theme);
    }

    if (candidates.length === 0) {
      candidates = STORY_TEMPLATES;
    }

    // Filter by duration target
    candidates = candidates.filter(
      (t) => t.minDuration <= this.seed.durationTarget! && t.maxDuration >= this.seed.durationTarget!
    );

    if (candidates.length === 0) {
      candidates = STORY_TEMPLATES;
    }

    // Weight by tone preference
    const toneWeights: Record<string, number> = {
      wholesome: 1.5,
      chaotic: 1.2,
      dramatic: 1.0,
      meme: 1.3,
      educational: 0.8,
    };

    const weighted = candidates.flatMap((t) => {
      const weight = Math.round((toneWeights[this.seed.tone!] || 1) * 10);
      return Array(weight).fill(t);
    });

    return weighted[Math.floor(Math.random() * weighted.length)];
  }

  generate(): GeneratedStory {
    const duration = this.calculateDuration();
    const beats = this.generateBeats(duration);
    const dialogue = this.generateDialogue(duration);
    const searchQueries = this.generateSearchQueries();

    const story: GeneratedStory = {
      title: this.generateTitle(),
      durationSeconds: duration,
      beats,
      dialogue,
      searchQueries,
      seed: this.seed,
      templateId: this.template.id,
      metadata: {
        generatedAt: new Date().toISOString(),
        style: this.mapToneToStyle(this.seed.tone),
      },
    };

    return story;
  }

  private calculateDuration(): number {
    const { minDuration, maxDuration } = this.template;
    const target = this.seed.durationTarget!;
    const min = Math.max(minDuration, target - 10);
    const max = Math.min(maxDuration, target + 10, MAX_DURATION);
    const duration = min + Math.random() * (max - min);
    return quantizeTime(duration);
  }

  private generateBeats(totalDuration: number): StoryBeat[] {
    // Distribute duration across phases: start 30%, climax 50%, ending 20%
    const startDur = quantizeTime(totalDuration * 0.3);
    const climaxDur = quantizeTime(totalDuration * 0.5);
    const endingDur = quantizeTime(totalDuration - startDur - climaxDur);

    return [
      { phase: 'start', description: this.template.beats[0].description, duration: startDur },
      { phase: 'climax', description: this.template.beats[1].description, duration: climaxDur },
      { phase: 'ending', description: this.template.beats[2].description, duration: endingDur },
    ];
  }

  private generateDialogue(totalDuration: number): DialogueLine[] {
    const lines: DialogueLine[] = [];
    let currentTime = 0;

    const beatTimes = this.template.beats.map((_beat: Omit<StoryBeat, 'duration'>, i: number) => {
      const beatDuration = this.template.beats.length === 3
        ? [0.3, 0.5, 0.2][i]
        : 1 / this.template.beats.length;
      return totalDuration * beatDuration;
    });

    // Assign character roles
    const roles = ['protagonist', 'sidekick', 'antagonist', 'narrator'];
    const charCount = this.seed.characters ?? 2;
    const characterIds: string[] = Array.from({ length: charCount }, (_, i) => `char_${i + 1}`);
    const roleMap = new Map<string, string>();
    characterIds.forEach((id: string, i: number) => {
      roleMap.set(id, roles[i % roles.length]);
    });

    // Generate dialogue per phase
    this.template.dialogueTemplates.forEach((tmpl: DialogueTemplate) => {
      const phaseIndex = ['start', 'climax', 'ending'].indexOf(tmpl.triggerPhase);
      if (phaseIndex === -1) return;

      const phaseStart = beatTimes.slice(0, phaseIndex).reduce((a: number, b: number) => a + b, 0);
      const phaseDuration = beatTimes[phaseIndex];

      // 2-4 lines per phase per character
      const lineCount = 2 + Math.floor(Math.random() * 3);
      const availableLines = [...tmpl.lines];

      for (let i = 0; i < lineCount && availableLines.length > 0; i++) {
        const lineText = availableLines.splice(Math.floor(Math.random() * availableLines.length), 1)[0];
        const timestamp = quantizeTime(phaseStart + (phaseDuration / lineCount) * i + Math.random() * ROBLOX_FRAME_TIME * 5);

        // Find character with matching role
        const charId = Array.from(roleMap.entries()).find(([, r]: [string, string]) => r === tmpl.characterRole)?.[0] || characterIds[0];

        lines.push({
          characterId: charId,
          line: lineText,
          timestamp,
          emotion: tmpl.emotion,
          audioCue: 'alex_high_energy',
        });
      }
    });

    // Add narrator lines at phase transitions
    const narratorId = characterIds.find((id) => roleMap.get(id) === 'narrator') || characterIds[0];
    let accumulated = 0;
    this.template.beats.forEach((beat: Omit<StoryBeat, 'duration'>, i: number) => {
      accumulated += beatTimes[i];
      if (i < this.template.beats.length - 1) {
        lines.push({
          characterId: narratorId,
          line: `*${beat.phase.toUpperCase()} PHASE*`,
          timestamp: quantizeTime(accumulated - 0.5),
          emotion: 'neutral',
          audioCue: undefined,
        });
      }
    });

    // Sort by timestamp
    lines.sort((a, b) => a.timestamp - b.timestamp);

    // Apply uwu-ification
    return addUwuToDialogue(lines, this.seed.tone === 'meme' ? 0.6 : 0.3);
  }

  private mapToneToStyle(tone?: string): 'comedic' | 'dramatic' | 'meme' | 'educational' | undefined {
    switch (tone) {
      case 'wholesome': return 'comedic';
      case 'chaotic': return 'meme';
      case 'dramatic': return 'dramatic';
      case 'meme': return 'meme';
      case 'educational': return 'educational';
      default: return 'comedic';
    }
  }

  private generateSearchQueries(): string[] {
    const queries: string[] = [];

    if (this.seed.theme) queries.push(`roblox ${this.seed.theme}`);
    if (this.seed.setting) queries.push(`roblox ${this.seed.setting}`);
    queries.push('roblox funny moments');
    queries.push('roblox uwu');

    if (this.seed.requiredElements) {
      queries.push(...this.seed.requiredElements.map((e) => `roblox ${e}`));
    }

    return [...new Set(queries)].slice(0, 5);
  }

  private generateTitle(): string {
    const prefixes = ['ROBLOX', 'BLOCKY', 'STUDS', 'NOOB', 'PRO'];
    const suffixes = ['MOMENT', 'FAIL', 'WIN', 'ADVENTURE', 'STORY', 'LIFE'];
    const templates = [
      () => `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${suffixes[Math.floor(Math.random() * suffixes.length)]}`,
      () => `When you ${this.template.beats[1].description.toLowerCase()}`,
      () => `POV: ${this.template.name.toUpperCase()}`,
      () => `uwu ${this.template.name}`,
    ];

    return templates[Math.floor(Math.random() * templates.length)]();
  }
}

// ============================================================================
// Convenience Function
// ============================================================================

export function generateStory(seed?: StorySeed): GeneratedStory {
  const generator = new StoryGenerator(seed);
  return generator.generate();
}

// ============================================================================
// File Output Helper
// ============================================================================

export function storyToJson(story: GeneratedStory): string {
  return JSON.stringify(story, null, 2);
}