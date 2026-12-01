/**
 * andios v2 — Configuration Manager
 * Loads and merges configuration from files, env, and CLI
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import type { AndiosConfig } from '../types';

const DEFAULT_CONFIG_PATH = path.join(process.cwd(), 'config', 'default.json');

export class ConfigManager {
  private config: AndiosConfig | null = null;
  private overrides: Partial<AndiosConfig> = {};

  async load(configPath?: string): Promise<AndiosConfig> {
    if (this.config && Object.keys(this.overrides).length === 0) {
      return this.config;
    }

    const filePath = configPath || DEFAULT_CONFIG_PATH;
    let baseConfig: AndiosConfig;

    try {
      const content = await fs.readFile(filePath, 'utf-8');
      baseConfig = JSON.parse(content);
    } catch {
      baseConfig = this.getHardcodedDefaults();
    }

    // Apply overrides
    this.config = this.deepMerge(baseConfig, this.overrides);
    return this.config;
  }

  setOverrides(overrides: Partial<AndiosConfig>): void {
    this.overrides = this.deepMerge(this.overrides, overrides);
    this.config = null; // Force reload
  }

  get(): AndiosConfig | null {
    return this.config;
  }

  getPipeline(): AndiosConfig['pipeline'] | null {
    return this.config?.pipeline ?? null;
  }

  getRendering(): AndiosConfig['rendering'] | null {
    return this.config?.rendering ?? null;
  }

  getCharacter(): AndiosConfig['character'] | null {
    return this.config?.character ?? null;
  }

  getAudio(): AndiosConfig['audio'] | null {
    return this.config?.audio ?? null;
  }

  // Deep merge helper
  private deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
    const result = { ...target };
    
    for (const key of Object.keys(source) as (keyof T)[]) {
      const sourceValue = source[key];
      const targetValue = target[key];
      
      if (sourceValue === undefined) continue;
      
      if (this.isPlainObject(sourceValue) && this.isPlainObject(targetValue)) {
        (result as any)[key] = this.deepMerge(targetValue, sourceValue);
      } else {
        (result as any)[key] = sourceValue;
      }
    }
    
    return result;
  }

  private isPlainObject(value: any): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value) && value.constructor === Object;
  }

  private getHardcodedDefaults(): AndiosConfig {
    return {
      version: '2.0.0',
      pipeline: {
        targetFps: 60,
        maxDuration: 60,
        quality: 'high',
        shadows: false,
        bloom: false,
        antialias: true
      },
      rendering: {
        width: 1920,
        height: 1080,
        pixelRatio: 1,
        backgroundColor: '#87CEEB',
        camera: {
          type: 'orthographic',
          fov: 50,
          near: 0.1,
          far: 1000,
          position: [0, 15, 30],
          target: [0, 3, 0]
        },
        lighting: {
          ambient: { color: '#FFFFFF', intensity: 0.7 },
          directional: { color: '#FFFFFF', intensity: 0.5, position: [50, 100, 50] },
          hemisphere: { skyColor: '#87CEEB', groundColor: '#9E9E9E', intensity: 0.3 }
        }
      },
      character: {
        defaultBodyType: 'R6',
        style: 'blocky',
        material: {
          type: 'MeshStandardMaterial',
          roughness: 0.9,
          metalness: 0.05,
          flatShading: true
        },
        colors: {
          skinTones: ['#F5CDAB', '#E0A87A', '#C4875A'],
          brightPalette: ['#E01B24', '#0066CC', '#FDFD00', '#00A800', '#FF8C00', '#8B00FF', '#FF69B4', '#00FFFF'],
          darkPalette: ['#0D0D0D', '#3A3A3A', '#7A7A7A', '#BDBDBD', '#F0F0F0']
        }
      },
      animation: {
        defaultFps: 60,
        interpolation: 'linear',
        keyframeQuantization: false,
        emoteLibrary: ['idle', 'walk', 'run', 'jump', 'wave', 'dance', 'uwu_pose', 'excited_jump', 'sad_slump', 'point', 'sit', 'fall', 'celebrate', 'confused', 'angry', 'laugh']
      },
      audio: {
        tts: {
          engine: 'fish-audio',
          voice: 'en-US-male-1',
          speed: 1.0,
          pitch: 1.0,
          energy: 1.0,
          sampleRate: 44100,
          fishAudio: {
            apiKey: '',
            baseUrl: 'https://api.fish.audio',
            latency: 'balanced'
          },
          elevenlabs: {
            apiKey: '',
            voiceId: '21m00Tcm4TlvDq8ikWAM',
            modelId: 'eleven_multilingual_v2',
            stability: 0.5,
            similarityBoost: 0.75,
            style: 0.0,
            useSpeakerBoost: true
          }
        },
        sfx: { enabled: true, volume: 0.7 },
        bgm: { enabled: true, volume: 0.2 },
        masterVolume: 1.0
      },
      story: {
        templates: ['obby_curse', 'friendship_promise', 'parkour_legend', 'mystery_bury', 'build_battle_curse'],
        uwuIntensity: 0.3,
        memeMode: false
      },
      output: {
        directory: './output',
        formats: ['json', 'js', 'html'],
        generatePreview: true,
        generateManifest: true
      },
      preview: {
        enabled: true,
        port: 3456,
        autoOpen: false,
        headless: false
      },
      performance: {
        maxCharacters: 4,
        maxKeyframesPerClip: 200,
        textureSize: 256,
        geometryDetail: 'low'
      }
    };
  }
}

// Singleton instance
export const configManager = new ConfigManager();

// Convenience function
export async function getConfig(configPath?: string): Promise<AndiosConfig> {
  return configManager.load(configPath);
}