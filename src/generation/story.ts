/**
 * andios v2 — Advanced Story Generator
 * AI-powered story generation with templates, variations, and coherence
 */

import type {
  Story, StoryBeat, DialogueLine, Emotion, StoryMetadata,
  Character, AnimationClipName, StoryPhase, CharacterColors,
  CameraAction
} from '../types';
import { configManager } from '../core/config.js';

// ============================================================================
// Story Templates Database
// ============================================================================

interface StoryTemplate {
  id: string;
  name: string;
  theme: string;
  beats: Omit<StoryBeat, 'duration'>[];
  dialogueTemplates: DialogueTemplate[];
  minDuration: number;
  maxDuration: number;
  tags: string[];
  characterArchetypes: CharacterArchetype[];
}

interface DialogueTemplate {
  characterRole: string;
  emotion: Emotion;
  lines: string[];
  triggerPhase: StoryPhase;
  weight: number;
  conditions?: string[];
}

interface CharacterArchetype {
  role: string;
  personality: {
    energy: number;
    expressiveness: number;
    speed: number;
    quirkiness: number;
  };
  preferredEmotions: Emotion[];
  catchphrases: string[];
}

const STORY_TEMPLATES: StoryTemplate[] = [
  {
    id: 'obby_failure',
    name: 'Obby Fail Comedy',
    theme: 'obby',
    beats: [
      { phase: 'start', description: 'Character confidently approaches a difficult obby stage' },
      { phase: 'climax', description: 'Character fails spectacularly at the same jump multiple times with increasing frustration' },
      { phase: 'ending', description: 'Character finally passes but gets flung into the void by a hidden trap' }
    ],
    dialogueTemplates: [
      { characterRole: 'protagonist', emotion: 'excited', lines: ['This obby is literally so easy uwu!', 'Watch me speedrun this noob style!', 'I\'m a parkour master, no cap!'], triggerPhase: 'start', weight: 1.0 },
      { characterRole: 'protagonist', emotion: 'angry', lines: ['WHY WON\'T THIS WORK?!', 'THE HITBOX IS BROKEN AF!', 'ROBLOX PHYSICS MOMENT FR!', 'I\'M GONNA LOSE MY MIND!'], triggerPhase: 'climax', weight: 1.2 },
      { characterRole: 'protagonist', emotion: 'sad', lines: ['I hate this game...', 'Wait I did it! Wait why am I flying-', 'uwu...'], triggerPhase: 'ending', weight: 1.0 },
      { characterRole: 'narrator', emotion: 'neutral', lines: ['*ATTEMPT 1*', '*ATTEMPT 5*', '*ATTEMPT 47*', '*SUCCESS??*'], triggerPhase: 'climax', weight: 0.8 }
    ],
    minDuration: 30,
    maxDuration: 55,
    tags: ['comedy', 'obby', 'rage', 'physics'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.9, expressiveness: 0.8, speed: 1.2, quirkiness: 0.7 }, preferredEmotions: ['excited', 'angry', 'sad'], catchphrases: ['uwu', 'fr fr', 'no cap'] }
    ]
  },
  {
    id: 'friendship_moment',
    name: 'Wholesome Friendship Adventure',
    theme: 'friendship',
    beats: [
      { phase: 'start', description: 'Two best friends meet at spawn and plan an epic adventure together' },
      { phase: 'climax', description: 'One friend saves the other from a dangerous fall/lava/mob attack' },
      { phase: 'ending', description: 'They sit on a hill watching the Roblox sunset, promising forever friendship' }
    ],
    dialogueTemplates: [
      { characterRole: 'protagonist', emotion: 'excited', lines: ['Hey bestie! Wanna explore the new update? uwu', 'I found a SECRET place!!', 'Come with me right now!!', 'This is gonna be so cool!'], triggerPhase: 'start', weight: 1.0 },
      { characterRole: 'sidekick', emotion: 'surprised', lines: ['W-wait for me!!', 'That was SO close...', 'You literally saved my life uwu', 'Bestie... 🥺'], triggerPhase: 'climax', weight: 1.0 },
      { characterRole: 'protagonist', emotion: 'uwu', lines: ['Best friends forever!! <3', 'Same time tomorrow??', 'Love you bestie!!', 'We\'re an unstoppable duo uwu'], triggerPhase: 'ending', weight: 1.0 },
      { characterRole: 'narrator', emotion: 'neutral', lines: ['*FRIENDSHIP LEVEL UP*', '*HEART METER: MAX*', '*DUO UNLOCKED*'], triggerPhase: 'ending', weight: 0.6 }
    ],
    minDuration: 35,
    maxDuration: 55,
    tags: ['wholesome', 'friendship', 'adventure', 'emotional'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.8, expressiveness: 0.9, speed: 1.0, quirkiness: 0.6 }, preferredEmotions: ['excited', 'uwu', 'celebrate'], catchphrases: ['bestie', 'uwu', '<3'] },
      { role: 'sidekick', personality: { energy: 0.6, expressiveness: 0.8, speed: 0.9, quirkiness: 0.5 }, preferredEmotions: ['surprised', 'uwu', 'neutral'], catchphrases: ['wait', 'omg', 'ty'] }
    ]
  },
  {
    id: 'parkour_chase',
    name: 'Epic Parkour Chase',
    theme: 'parkour',
    beats: [
      { phase: 'start', description: 'Player discovers a legendary parkour course with a mythical reward' },
      { phase: 'climax', description: 'Intense parkour sequence with near-death moments and clutch saves' },
      { phase: 'ending', description: 'Player reaches the end and claims the rare item, flexing to the server' }
    ],
    dialogueTemplates: [
      { characterRole: 'protagonist', emotion: 'excited', lines: ['YO THIS IS THE LEGENDARY COURSE!!', 'Nobody has ever beaten this...', 'Time to make history uwu', 'CLUTCH OR KICK!'], triggerPhase: 'start', weight: 1.0 },
      { characterRole: 'protagonist', emotion: 'laugh', lines: ['DID YOU SEE THAT?!', 'PURE SKILL BABY!', 'EZ CLAP!', 'THEY COULD NEVER!'], triggerPhase: 'climax', weight: 1.0 },
      { characterRole: 'protagonist', emotion: 'celebrate', lines: ['WE DID IT! LEGENDARY ITEM GET!', 'FLEX ON THE HATERS!', 'SUBSCRIBE FOR MORE uwu', 'NEXT VIDEO: IMPOSSIBLE OBBY?!'], triggerPhase: 'ending', weight: 1.0 }
    ],
    minDuration: 40,
    maxDuration: 60,
    tags: ['parkour', 'skill', 'chase', 'legendary'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 1.0, expressiveness: 0.9, speed: 1.3, quirkiness: 0.8 }, preferredEmotions: ['excited', 'laugh', 'celebrate'], catchphrases: ['clutch', 'ez', 'flex'] }
    ]
  },
  {
    id: 'mystery_box',
    name: 'Mystery Box Opening',
    theme: 'mystery',
    beats: [
      { phase: 'start', description: 'Characters find a suspicious glowing box in an abandoned game' },
      { phase: 'climax', description: 'Box opens revealing either amazing loot or a jumpscare/glitch' },
      { phase: 'ending', description: 'Reaction to the reveal - either celebration or chaotic escape' }
    ],
    dialogueTemplates: [
      { characterRole: 'protagonist', emotion: 'confused', lines: ['Wait what is this...?', 'A mystery box?? In 2024??', 'Should we open it? uwu', 'This feels like a trap...'], triggerPhase: 'start', weight: 1.0 },
      { characterRole: 'sidekick', emotion: 'excited', lines: ['OPEN IT OPEN IT!!', 'IMAGINE IF IT\'S A DOMINUS!!', 'DO IT FOR THE CONTENT!', 'YOLO!'], triggerPhase: 'start', weight: 0.8 },
      { characterRole: 'protagonist', emotion: 'surprised', lines: ['NO WAY!!!', 'IS THAT A-?!', 'HOLY-', 'MY HEART!'], triggerPhase: 'climax', weight: 1.2 },
      { characterRole: 'protagonist', emotion: 'celebrate', lines: ['WE GOT THE RAREST ITEM!', 'I\'M RICH!!', 'BEST DAY EVER uwu', 'LIKE AND SUBSCRIBE!'], triggerPhase: 'ending', weight: 1.0 }
    ],
    minDuration: 25,
    maxDuration: 45,
    tags: ['mystery', 'box', 'luck', 'reaction'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.7, expressiveness: 0.9, speed: 1.0, quirkiness: 0.6 }, preferredEmotions: ['confused', 'surprised', 'celebrate'], catchphrases: ['omg', 'no way', 'wait'] },
      { role: 'sidekick', personality: { energy: 0.9, expressiveness: 0.7, speed: 1.2, quirkiness: 0.8 }, preferredEmotions: ['excited', 'laugh'], catchphrases: ['yolo', 'do it', 'content'] }
    ]
  },
  {
    id: 'build_battle',
    name: 'Build Battle Showdown',
    theme: 'building',
    beats: [
      { phase: 'start', description: 'Two players enter a build battle with a random theme' },
      { phase: 'climax', description: 'Intense building phase with sabotage, time pressure, and creative twists' },
      { phase: 'ending', description: 'Voting phase reveals winner - loser gets funny punishment' }
    ],
    dialogueTemplates: [
      { characterRole: 'protagonist', emotion: 'excited', lines: ['BUILD BATTLE TIME!', 'Theme: "ABANDONED CITY" - EZ!', 'I\'m cooking up a masterpiece uwu', 'Prepare to lose!'], triggerPhase: 'start', weight: 1.0 },
      { characterRole: 'antagonist', emotion: 'angry', lines: ['HEY THAT\'S MY DESIGN!', 'STOP COPYING ME!', 'THIS IS WAR NOW!', 'I\'M REPORTING YOU!'], triggerPhase: 'climax', weight: 1.0 },
      { characterRole: 'protagonist', emotion: 'laugh', lines: ['Imagine losing a build battle lmao', 'MY DETAILS > YOUR DETAILS', 'GET REKT NOOB!', 'NEXT THEME: TOILET?!'], triggerPhase: 'ending', weight: 1.0 }
    ],
    minDuration: 35,
    maxDuration: 55,
    tags: ['building', 'competition', 'creative', 'sabotage'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.8, expressiveness: 0.7, speed: 1.1, quirkiness: 0.6 }, preferredEmotions: ['excited', 'laugh', 'celebrate'], catchphrases: ['cooking', 'ez', 'details'] },
      { role: 'antagonist', personality: { energy: 0.9, expressiveness: 0.8, speed: 1.0, quirkiness: 0.7 }, preferredEmotions: ['angry', 'surprised'], catchphrases: ['war', 'copying', 'report'] }
    ]
  }
];

// ============================================================================
// Story Generator Class
// ============================================================================

export class StoryGenerator {
  private config: any;
  private templates: StoryTemplate[];

  constructor() {
    this.config = configManager.get();
    this.templates = STORY_TEMPLATES;
  }

  async generate(seed?: StorySeed): Promise<Story> {
    const cfg = await configManager.load();
    this.config = cfg;

    // Select template
    const template = this.selectTemplate(seed);
    
    // Calculate duration
    const duration = this.calculateDuration(template, seed);
    
    // Generate beats
    const beats = this.generateBeats(template, duration);
    
    // Generate characters based on archetypes
    const characters = this.generateCharacters(template, seed);
    
    // Generate dialogue
    const dialogue = this.generateDialogue(template, beats, characters, seed);
    
    // Generate search queries
    const searchQueries = this.generateSearchQueries(template, seed);

    const story: Story = {
      id: this.generateId(),
      title: this.generateTitle(template),
      durationSeconds: duration,
      beats,
      dialogue,
      searchQueries,
      metadata: {
        generatedAt: new Date().toISOString(),
        seed: seed?.theme,
        style: seed?.tone,
        templateId: template.id,
        characters: characters.length,
        fps: cfg.pipeline.targetFps
      }
    };

    return story;
  }

  private selectTemplate(seed?: StorySeed): StoryTemplate {
    let candidates = [...this.templates];

    if (seed?.theme && seed.theme !== 'random') {
      candidates = candidates.filter(t => t.theme === seed.theme || t.tags.includes(seed.theme!));
    }

    if (candidates.length === 0) candidates = this.templates;

    // Weight by duration preference
    const targetDur = seed?.durationTarget || this.config?.pipeline?.maxDuration || 45;
    candidates = candidates.filter(t => t.minDuration <= targetDur && t.maxDuration >= targetDur);
    if (candidates.length === 0) candidates = this.templates;

    // Weight by tone
    const toneWeights: Record<string, number> = { wholesome: 1.5, chaotic: 1.3, dramatic: 1.0, meme: 1.4, educational: 0.8 };
    const tone = seed?.tone || 'wholesome';
    const weight = toneWeights[tone] || 1.0;

    const weighted = candidates.flatMap(t => Array(Math.round(weight * 10)).fill(t));
    return weighted[Math.floor(Math.random() * weighted.length)];
  }

  private calculateDuration(template: StoryTemplate, seed?: StorySeed): number {
    const target = seed?.durationTarget || this.config?.pipeline?.maxDuration || 45;
    const min = Math.max(template.minDuration, target - 10);
    const max = Math.min(template.maxDuration, target + 10);
    return min + Math.random() * (max - min);
  }

  private generateBeats(template: StoryTemplate, totalDuration: number): StoryBeat[] {
    const ratios = [0.3, 0.5, 0.2]; // start, climax, ending
    const beatDurations = ratios.map(r => totalDuration * r);

    return template.beats.map((beat, i) => ({
      ...beat,
      duration: beatDurations[i],
      camera: this.generateCameraAction(beat.phase)
    }));
  }

  private generateCameraAction(phase: StoryPhase): CameraAction {
    const actions: Record<StoryPhase, CameraAction> = {
      start: { type: 'follow', params: { offsetX: 0, offsetY: 5, offsetZ: 15 } },
      climax: { type: 'shake', params: { intensity: 0.3, duration: 0.5 } },
      ending: { type: 'orbit', params: { radius: 20, speed: 0.1 } }
    };
    return actions[phase] || actions.start;
  }

  private generateCharacters(template: StoryTemplate, seed?: StorySeed): Character[] {
    const count = Math.min(seed?.characters || 2, this.config?.performance?.maxCharacters || 4);
    const characters: Character[] = [];

    for (let i = 0; i < count; i++) {
      const archetype = template.characterArchetypes[i % template.characterArchetypes.length] || 
        template.characterArchetypes[0];
      
      characters.push(this.createCharacter(i, archetype, seed));
    }

    return characters;
  }

  private createCharacter(index: number, archetype: CharacterArchetype, seed?: StorySeed): Character {
    const names = ['Blocky', 'StudMaster', 'BloxPro', 'Robloxian', 'NoobSlayer', 'ParkourKing', 'BuildGod', 'ObbyLegend'];
    const name = `${names[Math.floor(Math.random() * names.length)]}_${index + 1}`;
    
    return {
      id: `char_${index + 1}`,
      name,
      bodyType: 'R6',
      colors: this.generateColors(),
      accessories: this.generateAccessories(archetype),
      position: this.getSpawnPosition(index),
      rotation: [0, Math.random() * 360, 0],
      scale: 1,
      personality: archetype.personality
    };
  }

  private generateColors(): CharacterColors {
    const cfg = this.config?.character?.colors;
    const skinTones = cfg?.skinTones || ['#F5CDAB', '#E0A87A', '#C4875A'];
    const bright = cfg?.brightPalette || ['#E01B24', '#0066CC', '#FDFD00'];
    
    return {
      head: skinTones[Math.floor(Math.random() * skinTones.length)],
      torso: bright[Math.floor(Math.random() * bright.length)],
      leftArm: skinTones[Math.floor(Math.random() * skinTones.length)],
      rightArm: skinTones[Math.floor(Math.random() * skinTones.length)],
      leftLeg: bright[Math.floor(Math.random() * bright.length)],
      rightLeg: bright[Math.floor(Math.random() * bright.length)]
    };
  }

  private generateAccessories(archetype: CharacterArchetype): Array<{ id: string; type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder' | 'front' | 'neck' | 'hair' }> {
    const accessories: Array<{ id: string; type: 'hat' | 'face' | 'back' | 'waist' | 'shoulder' | 'front' | 'neck' | 'hair' }> = [{ id: 'face_uwu', type: 'face' }];
    
    if (Math.random() < 0.4) accessories.push({ id: 'hat_cap', type: 'hat' });
    if (archetype.personality.quirkiness > 0.6 && Math.random() < 0.5) {
      accessories.push({ id: 'back_wings', type: 'back' });
    }
    if (Math.random() < 0.3) accessories.push({ id: 'hair_messy', type: 'hair' });
    
    return accessories;
  }

  private getSpawnPosition(index: number): [number, number, number] {
    const radius = 5;
    const angle = (index * Math.PI * 2) / 4;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  }

  private generateDialogue(template: StoryTemplate, beats: StoryBeat[], characters: Character[], seed?: StorySeed): DialogueLine[] {
    const lines: DialogueLine[] = [];
    let currentTime = 0;

    const beatTimes = beats.map(b => b.duration);
    const characterRoles = this.assignRoles(characters, template);

    // Generate dialogue per phase
    for (const tmpl of template.dialogueTemplates) {
      const phaseIndex = ['start', 'climax', 'ending'].indexOf(tmpl.triggerPhase);
      if (phaseIndex === -1) continue;

      const phaseStart = beatTimes.slice(0, phaseIndex).reduce((a, b) => a + b, 0);
      const phaseDuration = beatTimes[phaseIndex];

      // Number of lines based on template weight
      const lineCount = Math.max(1, Math.round((2 + Math.random() * 3) * tmpl.weight));
      const availableLines = [...tmpl.lines].sort(() => Math.random() - 0.5);

      for (let i = 0; i < lineCount && availableLines.length > 0; i++) {
        const lineText = availableLines.pop()!;
        const timestamp = phaseStart + (phaseDuration / lineCount) * i + Math.random() * 0.1;

        const charId = this.findCharacterForRole(characterRoles, tmpl.characterRole) || characters[0].id;

        lines.push({
          id: `line_${lines.length}`,
          characterId: charId,
          line: this.applyUwu(lineText, seed),
          timestamp,
          emotion: tmpl.emotion,
          audioCue: 'tts_main',
          lipSync: undefined // Will be filled by TTS
        });
      }
    }

    // Add narrator phase transitions
    const narratorId = characters.find(c => characterRoles.get(c.id) === 'narrator')?.id || characters[0].id;
    let accumulated = 0;
    beats.forEach((beat, i) => {
      accumulated += beat.duration;
      if (i < beats.length - 1) {
        lines.push({
          id: `narrator_${i}`,
          characterId: narratorId,
          line: `*${beat.phase.toUpperCase()} PHASE COMPLETE*`,
          timestamp: accumulated - 0.5,
          emotion: 'neutral',
          audioCue: undefined
        });
      }
    });

    // Sort by timestamp
    lines.sort((a, b) => a.timestamp - b.timestamp);

    // Apply uwu-ification based on intensity
    return lines.map(l => ({
      ...l,
      line: this.applyUwu(l.line, seed)
    }));
  }

  private assignRoles(characters: Character[], template: StoryTemplate): Map<string, string> {
    const roles = ['protagonist', 'sidekick', 'antagonist', 'narrator'];
    const map = new Map<string, string>();
    characters.forEach((c, i) => map.set(c.id, roles[i % roles.length]));
    return map;
  }

  private findCharacterForRole(roleMap: Map<string, string>, role: string): string | undefined {
    for (const [id, r] of roleMap) {
      if (r === role) return id;
    }
    return undefined;
  }

  private applyUwu(text: string, seed?: StorySeed): string {
    const intensity = seed?.tone === 'meme' ? 0.6 : (this.config?.story?.uwuIntensity || 0.3);
    if (intensity <= 0) return text;

    let result = text;

    // Stutter
    if (Math.random() < intensity * 0.4) {
      const words = result.split(' ');
      if (words.length > 1) {
        const idx = Math.floor(Math.random() * words.length);
        words[idx] = words[idx][0] + '-' + words[idx];
        result = words.join(' ');
      }
    }

    // R/L -> W
    if (Math.random() < intensity * 0.5) {
      result = result.replace(/[rl]/gi, m => m === m.toUpperCase() ? 'W' : 'w');
    }

    // Add uwu endings
    const endings = [' uwu', ' >w<', ' :3', ' owo', ' ^w^', ' fr', ' no cap', ' based'];
    if (Math.random() < intensity * 0.6) {
      result += endings[Math.floor(Math.random() * endings.length)];
    }

    return result;
  }

  private generateSearchQueries(template: StoryTemplate, seed?: StorySeed): string[] {
    const queries = [
      `roblox ${template.theme}`,
      `roblox ${template.name.toLowerCase()}`,
      'roblox funny moments',
      'roblox uwu',
      'roblox animation'
    ];

    if (seed?.requiredElements) {
      queries.push(...seed.requiredElements.map(e => `roblox ${e}`));
    }

    return [...new Set(queries)].slice(0, 8);
  }

  private generateTitle(template: StoryTemplate): string {
    const prefixes = ['ROBLOX', 'BLOCKY', 'STUDS', 'NOOB', 'PRO', 'LEGEND'];
    const suffixes = ['MOMENT', 'FAIL', 'WIN', 'ADVENTURE', 'STORY', 'LIFE', 'CLUTCH', 'FLEX'];
    
    const templates = [
      () => `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${suffixes[Math.floor(Math.random() * suffixes.length)]}`,
      () => `POV: ${template.name.toUpperCase()}`,
      () => `When you ${template.beats[1].description.toLowerCase()}`,
      () => `uwu ${template.name}`,
      () => `${template.name} BUT IN ROBLOX`
    ];

    return templates[Math.floor(Math.random() * templates.length)]();
  }

  private generateId(): string {
    return `story_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

// ============================================================================
// Types for seed
// ============================================================================

export interface StorySeed {
  theme?: string;
  characters?: number;
  setting?: string;
  durationTarget?: number;
  tone?: 'wholesome' | 'chaotic' | 'dramatic' | 'meme' | 'educational';
  requiredElements?: string[];
}

// Singleton
export const storyGenerator = new StoryGenerator();