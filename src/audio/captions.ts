/**
 * andios v2 — Caption Generator
 * Generates SRT, VTT, and JSON captions from dialogue
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import type { CaptionEntry, CaptionManifest, DialogueLine, Character } from '../types';
import { configManager } from '../core/config.js';

// ============================================================================
// Caption Generator
// ============================================================================

export class CaptionGenerator {
  private entries: CaptionEntry[] = [];
  private currentIndex: number = 1;

  addEntry(entry: Omit<CaptionEntry, 'index'>): CaptionEntry {
    const captionEntry: CaptionEntry = {
      ...entry,
      index: this.currentIndex++
    };
    this.entries.push(captionEntry);
    return captionEntry;
  }

  addEntries(entries: Omit<CaptionEntry, 'index'>[]): CaptionEntry[] {
    return entries.map(e => this.addEntry(e));
  }

  clear(): void {
    this.entries = [];
    this.currentIndex = 1;
  }

  getEntries(): CaptionEntry[] {
    return [...this.entries].sort((a, b) => a.startTime - b.startTime);
  }

  // Generate SRT format
  generateSRT(): string {
    const entries = this.getEntries();
    let srt = '';

    for (const entry of entries) {
      srt += `${entry.index}\n`;
      srt += `${this.formatTimeSRT(entry.startTime)} --> ${this.formatTimeSRT(entry.endTime)}\n`;
      
      // Add character name if available
      if (entry.characterName) {
        srt += `${entry.characterName}: ${entry.text}\n\n`;
      } else {
        srt += `${entry.text}\n\n`;
      }
    }

    return srt.trim();
  }

  // Generate VTT format
  generateVTT(): string {
    const entries = this.getEntries();
    let vtt = 'WEBVTT\n\n';

    for (const entry of entries) {
      vtt += `${this.formatTimeVTT(entry.startTime)} --> ${this.formatTimeVTT(entry.endTime)}\n`;
      
      if (entry.characterName) {
        vtt += `<v ${entry.characterName}>${entry.text}</v>\n\n`;
      } else {
        vtt += `${entry.text}\n\n`;
      }
    }

    return vtt.trim();
  }

  // Generate JSON format
  generateJSON(): string {
    const entries = this.getEntries();
    return JSON.stringify(entries, null, 2);
  }

  // Save all formats
  async saveAll(outputDir: string, baseName: string = 'captions'): Promise<CaptionManifest> {
    await fs.mkdir(outputDir, { recursive: true });

    const srtPath = path.join(outputDir, `${baseName}.srt`);
    const vttPath = path.join(outputDir, `${baseName}.vtt`);
    const jsonPath = path.join(outputDir, `${baseName}.json`);

    await Promise.all([
      fs.writeFile(srtPath, this.generateSRT()),
      fs.writeFile(vttPath, this.generateVTT()),
      fs.writeFile(jsonPath, this.generateJSON())
    ]);

    return {
      srtPath,
      vttPath,
      jsonPath,
      language: 'en',
      generatedAt: new Date().toISOString()
    };
  }

  // Load from JSON
  loadFromJSON(jsonPath: string): void {
    const data = JSON.parse(require('fs').readFileSync(jsonPath, 'utf-8'));
    this.entries = data;
    this.currentIndex = Math.max(...this.entries.map(e => e.index), 0) + 1;
  }

  // Generate from dialogue lines
  static fromDialogue(dialogue: DialogueLine[], characters: Character[]): CaptionGenerator {
    const generator = new CaptionGenerator();

    for (const line of dialogue) {
      if (line.audioCue === 'tts_main' || line.audioCue === 'tts') {
        const character = characters.find(c => c.id === line.characterId);
        generator.addEntry({
          startTime: line.timestamp,
          endTime: line.timestamp + (line.lipSync?.duration || 1.0),
          text: line.line,
          characterId: line.characterId,
          characterName: character?.name
        });
      }
    }

    return generator;
  }

  // Generate from audio tracks
  static fromAudioTracks(tracks: any[]): CaptionGenerator {
    const generator = new CaptionGenerator();

    for (const track of tracks) {
      if (track.type === 'tts' && track.captionEntry) {
        generator.addEntry({
          startTime: track.captionEntry.startTime,
          endTime: track.captionEntry.endTime,
          text: track.captionEntry.text,
          characterId: track.characterId
        });
      }
    }

    return generator;
  }

  // Private helpers
  private formatTimeSRT(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
  }

  private formatTimeVTT(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }
}

// ============================================================================
// Subtitle burner (for video overlay)
// ============================================================================

export interface SubtitleStyle {
  fontSize: number;
  fontFamily: string;
  color: string;
  outlineColor: string;
  outlineWidth: number;
  backgroundColor?: string;
  backgroundOpacity?: number;
  position: 'bottom' | 'top' | 'center';
  margin: number;
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontSize: 24,
  fontFamily: 'Arial, sans-serif',
  color: '#FFFFFF',
  outlineColor: '#000000',
  outlineWidth: 2,
  backgroundColor: '#000000',
  backgroundOpacity: 0.5,
  position: 'bottom',
  margin: 50
};

export function generateSubtitleCSS(style: SubtitleStyle = DEFAULT_SUBTITLE_STYLE): string {
  return `
    .andios-subtitle {
      position: absolute;
      ${style.position}: ${style.margin}px;
      left: 50%;
      transform: translateX(-50%);
      font-size: ${style.fontSize}px;
      font-family: ${style.fontFamily};
      color: ${style.color};
      -webkit-text-stroke: ${style.outlineWidth}px ${style.outlineColor};
      text-stroke: ${style.outlineWidth}px ${style.outlineColor};
      ${style.backgroundColor ? `
        background-color: ${style.backgroundColor};
        opacity: ${style.backgroundOpacity ?? 0.5};
        padding: 8px 16px;
        border-radius: 8px;
      ` : ''}
      white-space: pre-wrap;
      text-align: center;
      max-width: 90%;
      z-index: 1000;
      pointer-events: none;
    }
  `;
}

export function generateSubtitleHTML(caption: CaptionEntry, style: SubtitleStyle = DEFAULT_SUBTITLE_STYLE): string {
  const name = caption.characterName ? `<span class="speaker">${caption.characterName}:</span> ` : '';
  return `<div class="andios-subtitle">${name}${caption.text}</div>`;
}

// ============================================================================
// Export singleton
// ============================================================================

export const captionGenerator = new CaptionGenerator();