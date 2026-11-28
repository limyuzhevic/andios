/**
 * andios v2 — Advanced Story Generator
 * AI-powered story generation with 5-act structure templates
 * Format: Hook → Setup → Escalation → Climax → Ending Twist
 */

import type {
  Story, StoryBeat, DialogueLine, Emotion, StoryMetadata,
  Character, AnimationClipName, StoryPhase, CharacterColors,
  CameraAction
} from '../types';
import { configManager } from '../core/config.js';

// ============================================================================
// 5-Act Story Structure
// ============================================================================

type ActPhase = 'hook' | 'setup' | 'escalation' | 'climax' | 'ending';

interface StoryTemplate {
  id: string;
  name: string;
  theme: string;
  acts: ActTemplate[];
  minDuration: number;
  maxDuration: number;
  tags: string[];
  characterArchetypes: CharacterArchetype[];
}

interface ActTemplate {
  phase: ActPhase;
  timeRange: [number, number]; // seconds within total duration
  description: string;
  cameraAction: CameraAction;
  dialogueTemplates: ActDialogueTemplate[];
}

interface ActDialogueTemplate {
  characterRole: string;
  emotion: Emotion;
  lines: string[];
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

// Time ranges as percentages of total duration
const ACT_TIME_RANGES: Record<ActPhase, [number, number]> = {
  hook: [0, 0.083],       // 0-5s of 60s
  setup: [0.083, 0.25],   // 5-15s
  escalation: [0.25, 0.583], // 15-35s
  climax: [0.583, 0.833],   // 35-50s
  ending: [0.833, 1.0]      // 50-60s
};

const STORY_TEMPLATES: StoryTemplate[] = [
  // OBSTACLE COURSE THEME
  {
    id: 'obby_curse',
    name: 'The Cursed Obby',
    theme: 'obby',
    acts: [
      {
        phase: 'hook',
        timeRange: [0, 0.083],
        description: 'In this obby, every time you fail a jump, the course grows longer and the lava rises faster.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 8, offsetZ: 20 } },
        dialogueTemplates: [
          { characterRole: 'narrator', emotion: 'neutral', lines: ['In this obby... every fail makes it LONGER. The lava? It RISES.', 'One mistake. That\'s all it takes. uwu'], weight: 1.0 }
        ]
      },
      {
        phase: 'setup',
        timeRange: [0.083, 0.25],
        description: 'Leo, a broke noob with default skin, attempts the first jump — a simple wall hop — and clears it, but the course visibly extends behind him.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 5, offsetZ: 15 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['Okay... wall hop. EZ uwu', 'First jump down! Course looks... longer?', 'Wait, did the lava just speed up?!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['Leo! Behind you! The platform just grew!!', 'The timer... it\'s COUNTING DOWN FASTER!'], weight: 0.8 }
        ]
      },
      {
        phase: 'escalation',
        timeRange: [0.25, 0.583],
        description: 'The server bully "Xx_DarkSlayer_xX" sees Leo progressing and starts sabotaging — deleting checkpoints, spawning kill bricks — but each sabotage makes the course grow exponentially.',
        cameraAction: { type: 'shake', params: { intensity: 0.4, duration: 1.0 } },
        dialogueTemplates: [
          { characterRole: 'antagonist', emotion: 'angry', lines: ['HA! Enjoy your IMPOSSIBLE obby, NOOB!', 'I deleted ALL checkpoints! >:D', 'Let\'s see you beat THIS!'], weight: 1.0 },
          { characterRole: 'protagonist', emotion: 'confused', lines: ['Wait... every brick he spawns makes it BIGGER?!', 'The course is... MUTATING?!', 'This isn\'t an obby anymore it\'s ALIVE!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['LEO LOOK OUT— A WALL OF KILL BRICKS?!', 'The lava... it\'s CATCHING UP!!!'], weight: 0.8 }
        ]
      },
      {
        phase: 'climax',
        timeRange: [0.583, 0.833],
        description: 'Leo reaches the final stretch — a 50-stud neo jump over a void — but the bully\'s sabotage created a sentient lava tsunami. Leo must use the bully\'s own kill bricks as stepping stones.',
        cameraAction: { type: 'shake', params: { intensity: 0.8, duration: 0.3 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['THE KILL BRICKS— THEY\'RE FROZEN IN LAVA!!', 'I CAN USE THEM AS STEPS! CLUTCH TIME!!', 'NEO JUMP... NOW!!! uwu'], weight: 1.2 },
          { characterRole: 'antagonist', emotion: 'surprised', lines: ['WHAT?! HOW ARE YOU—?!', 'MY OWN TRAPS?! NO!!!'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*LAVA TSUNAMI IMMINENT*', '*FINAL CHECKPOINT: 3 STUDS AWAY*'], weight: 0.6 }
        ]
      },
      {
        phase: 'ending',
        timeRange: [0.833, 1.0],
        description: 'Leo clears the jump as the lava swallows the bully\'s spawn. The obby resets to original length. Leo gets the badge; the bully gets stuck in an infinite death loop. Leo opens a "How to Obby" school for noobs.',
        cameraAction: { type: 'orbit', params: { radius: 25, speed: 0.05 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'celebrate', lines: ['WE DID IT! BADGE GET! uwu', 'Obby school opening TOMORROW! Free for noobs!', 'DarkSlayer... enjoy the void :3'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*COURSE RESET*', '*BADGE: OBBY LEGEND UNLOCKED*', '*DARKSLAYER: PERMA-DEATH LOOP*'], weight: 0.8 }
        ]
      }
    ],
    minDuration: 30,
    maxDuration: 60,
    tags: ['obby', 'curse', 'karma', 'noob-wins'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.8, expressiveness: 0.9, speed: 1.1, quirkiness: 0.7 }, preferredEmotions: ['excited', 'confused', 'celebrate'], catchphrases: ['uwu', 'clutch', 'ez'] },
      { role: 'sidekick', personality: { energy: 0.7, expressiveness: 0.8, speed: 1.0, quirkiness: 0.5 }, preferredEmotions: ['surprised', 'excited'], catchphrases: ['wait', 'omg', 'look out'] },
      { role: 'antagonist', personality: { energy: 0.9, expressiveness: 0.7, speed: 1.2, quirkiness: 0.8 }, preferredEmotions: ['angry', 'surprised'], catchphrases: ['noob', 'ez', 'rekt'] },
      { role: 'narrator', personality: { energy: 0.3, expressiveness: 0.4, speed: 0.8, quirkiness: 0.2 }, preferredEmotions: ['neutral'], catchphrases: ['*'] }
    ]
  },
  // FRIENDSHIP THEME
  {
    id: 'friendship_promise',
    name: 'The Forever Promise',
    theme: 'friendship',
    acts: [
      {
        phase: 'hook',
        timeRange: [0, 0.083],
        description: 'In this server, if two friends make a pinky promise at the Spawn fountain, the game literally binds their avatars together — shared health, shared inventory, shared fate.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 6, offsetZ: 12 } },
        dialogueTemplates: [
          { characterRole: 'narrator', emotion: 'neutral', lines: ['At Spawn Fountain... a pinky promise binds SOULS.', 'Shared health. Shared inventory. Shared DESTINY. uwu'], weight: 1.0 }
        ]
      },
      {
        phase: 'setup',
        timeRange: [0.083, 0.25],
        description: 'Besties "StarrySky" and "MoonLite" — one rich with Robux, one free-to-play — make the promise. First test: Starry takes fall damage; Moon feels it instantly across the map.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 5, offsetZ: 15 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['Bestie!! Pinky promise at the fountain?? <3', 'Forever duo!! uwu'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['Wait... I felt YOUR fall damage?!', 'From ACROSS THE MAP?!', 'This is... actually crazy!!'], weight: 1.0 }
        ]
      },
      {
        phase: 'escalation',
        timeRange: [0.25, 0.583],
        description: 'A hacker targets Starry, stealing her limited items. Because of the bond, Moon loses her only rare — a gift from Starry. Moon must choose: break the promise (perma-ban both) or dive into the hacker\'s obby vault.',
        cameraAction: { type: 'shake', params: { intensity: 0.5, duration: 1.5 } },
        dialogueTemplates: [
          { characterRole: 'antagonist', emotion: 'angry', lines: ['HAHA! Your limiteds are MINE now!', 'Bound souls? MORE LOOT FOR ME! >:D'], weight: 1.0 },
          { characterRole: 'protagonist', emotion: 'sad', lines: ['My... my Dominus... gone...', 'Moon... your only rare... because of ME...'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'excited', lines: ['Starry. I CHOOSE US.', 'Breaking the promise bans us BOTH.', 'I\'m diving the hacker\'s vault. Watch me.'], weight: 1.2 }
        ]
      },
      {
        phase: 'climax',
        timeRange: [0.583, 0.833],
        description: 'Moon parkours through the hacker\'s impossible vault — lasers, moving kill bricks, zero checkpoints. Shared health means Starry must survive AFK. Moon reaches the core, hacks back the items.',
        cameraAction: { type: 'shake', params: { intensity: 0.7, duration: 0.5 } },
        dialogueTemplates: [
          { characterRole: 'sidekick', emotion: 'excited', lines: ['LASERS?! EZ! uwu', 'MOVING KILL BRICKS?! CLUTCH!', 'CORE ACCESS— HACKING BACK!!'], weight: 1.0 },
          { characterRole: 'protagonist', emotion: 'surprised', lines: ['Moon... you\'re DOING IT?!', 'MY HEALTH— holding at 1 HP... COME ON!!'], weight: 1.0 },
          { characterRole: 'antagonist', emotion: 'surprised', lines: ['IMPOSSIBLE!! NO ONE BEATS MY VAULT!!', 'MY LIMITEDS—!!!'], weight: 0.8 }
        ]
      },
      {
        phase: 'ending',
        timeRange: [0.833, 1.0],
        description: 'Items returned. Hacker perma-banned. At the fountain, Starry gifts Moon a new limited: "Bound Hearts" — only obtainable via pinky promise. They sit watching sunset, promising to protect each other forever.',
        cameraAction: { type: 'orbit', params: { radius: 20, speed: 0.05 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'uwu', lines: ['Besties forever... BOUND forever <3', 'This limited? "Bound Hearts". Only WE have it.', 'Love you Moon. uwu'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'uwu', lines: ['Same time tomorrow bestie?', 'Forever and always. :3'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*FRIENDSHIP LEVEL: MAX*', '*ITEM: BOUND HEARTS (UNIQUE)*', '*HACKER: PERMA-BANNED*'], weight: 0.8 }
        ]
      }
    ],
    minDuration: 35,
    maxDuration: 60,
    tags: ['friendship', 'bond', 'hacker', 'sacrifice'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.8, expressiveness: 0.9, speed: 1.0, quirkiness: 0.6 }, preferredEmotions: ['excited', 'sad', 'uwu', 'surprised'], catchphrases: ['bestie', 'uwu', '<3'] },
      { role: 'sidekick', personality: { energy: 0.7, expressiveness: 0.8, speed: 1.1, quirkiness: 0.5 }, preferredEmotions: ['surprised', 'excited', 'uwu'], catchphrases: ['wait', 'omg', 'clutch'] },
      { role: 'antagonist', personality: { energy: 0.9, expressiveness: 0.6, speed: 1.2, quirkiness: 0.8 }, preferredEmotions: ['angry', 'surprised'], catchphrases: ['hack', 'mine', 'rekt'] },
      { role: 'narrator', personality: { energy: 0.3, expressiveness: 0.4, speed: 0.8, quirkiness: 0.2 }, preferredEmotions: ['neutral'], catchphrases: ['*'] }
    ]
  },
  // PARKOUR THEME
  {
    id: 'parkour_legend',
    name: 'The Impossible Course',
    theme: 'parkour',
    acts: [
      {
        phase: 'hook',
        timeRange: [0, 0.083],
        description: 'Legend says: The "Infinite Tower" parkour course generates new floors every second. Nobody has reached floor 100. The reward? A badge that makes you FLY in any game.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 15, offsetZ: 30 } },
        dialogueTemplates: [
          { characterRole: 'narrator', emotion: 'neutral', lines: ['The Infinite Tower... FLOORS GENERATE EVERY SECOND.', 'Floor 100 = FLY BADGE. NO ONE has done it. uwu'], weight: 1.0 }
        ]
      },
      {
        phase: 'setup',
        timeRange: [0.083, 0.25],
        description: 'Parkour prodigy "NeoFlow" attempts it. Floor 1: simple neo. Floor 5: 3-stud wall. Floor 10: the course ADAPTS to his playstyle — learns his jumps, counters them.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 8, offsetZ: 20 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['Infinite Tower... CHALLENGE ACCEPTED!', 'Floor 1... neo. EZ uwu', 'Floor 5... 3 stud wall. CLUTCH!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['Neo... the course is LEARNING YOU?!', 'It COUNTERED your signature jump!!', 'Floor 15 just spawned... INVISIBLE PLATFORMS?!'], weight: 1.0 }
        ]
      },
      {
        phase: 'escalation',
        timeRange: [0.25, 0.583],
        description: 'At floor 47, the course spawns a BOSS — a giant Robloxian made of kill bricks that mimics Neo\'s movements. The server\'s top 5 parkour players join to help, but the boss adapts to EACH of them.',
        cameraAction: { type: 'shake', params: { intensity: 0.6, duration: 2.0 } },
        dialogueTemplates: [
          { characterRole: 'antagonist', emotion: 'angry', lines: ['I AM THE TOWER. YOU CANNOT BEAT ME.', 'EVERY JUMP YOU KNOW... I KNOW BETTER.', 'FLOOR 50... YOUR GRAVE.'], weight: 1.0 },
          { characterRole: 'protagonist', emotion: 'confused', lines: ['It\'s MIMICKING US?! ALL OF US?!', 'Guys— spread out! It can\'t copy EVERYONE!', 'NEW STRAT: RANDOM MOVEMENT!!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'excited', lines: ['CHAOS STRAT ACTIVATED!!', 'RANDOM JUMPS! SPIN! DANCE!!', 'THE BOSS IS GLITCHING!!!'], weight: 0.8 }
        ]
      },
      {
        phase: 'climax',
        timeRange: [0.583, 0.833],
        description: 'Floor 99. The boss collapses into pure code. Neo must input a "konami code" of parkour moves — neo, wallkick, bhop, corner clip — while the tower deletes itself beneath him.',
        cameraAction: { type: 'shake', params: { intensity: 0.9, duration: 0.3 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['KONAMI CODE: NEO → WALLKICK → BHOP → CORNER CLIP!', 'TOWER DELETING ITSELF?!', 'FLOOR 100... I SEE IT!!!'], weight: 1.2 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['NEO YOU\'RE ACTUALLY DOING IT!!', 'THE BADGE— IT\'S MATERIALIZING!!!'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*FLOOR 99 CLEARED*', '*FINAL INPUT: CORNER CLIP*', '*TOWER COLLAPSING*'], weight: 0.6 }
        ]
      },
      {
        phase: 'ending',
        timeRange: [0.833, 1.0],
        description: 'Neo lands on Floor 100 — a single stud floating in void. Badge obtained: "Infinite Fly". But the badge description reads: "True flight isn\'t the badge. It\'s the friends who caught you." The 5 players who helped all get the badge too.',
        cameraAction: { type: 'orbit', params: { radius: 30, speed: 0.03 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'celebrate', lines: ['WE DID IT!! INFINITE FLY BADGE!! uwu', 'Wait... EVERYONE GOT IT?!', 'TRUE FLIGHT IS THE FRIENDS WE MADE ALONG THE WAY!!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'celebrate', lines: ['LEGENDARY PARKOUR DUO... NOW 6-SOME!!', 'NEXT TOWER: HORIZONTAL?!'], weight: 0.8 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*BADGE: INFINITE FLY (x6)*', '*TOWER STATUS: CONQUERED*', '*LEGEND: NEOFLOW & CREW*'], weight: 0.8 }
        ]
      }
    ],
    minDuration: 40,
    maxDuration: 60,
    tags: ['parkour', 'tower', 'legend', 'teamwork'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 1.0, expressiveness: 0.9, speed: 1.3, quirkiness: 0.8 }, preferredEmotions: ['excited', 'confused', 'celebrate'], catchphrases: ['clutch', 'neo', 'ez'] },
      { role: 'sidekick', personality: { energy: 0.9, expressiveness: 0.8, speed: 1.2, quirkiness: 0.7 }, preferredEmotions: ['surprised', 'excited', 'celebrate'], catchphrases: ['omg', 'wait', 'go'] },
      { role: 'antagonist', personality: { energy: 0.8, expressiveness: 0.6, speed: 1.1, quirkiness: 0.9 }, preferredEmotions: ['angry'], catchphrases: ['tower', 'impossible', 'grave'] },
      { role: 'narrator', personality: { energy: 0.3, expressiveness: 0.4, speed: 0.8, quirkiness: 0.2 }, preferredEmotions: ['neutral'], catchphrases: ['*'] }
    ]
  },
  // MYSTERY THEME
  {
    id: 'mystery_bury',
    name: 'The Bury Rule',
    theme: 'mystery',
    acts: [
      {
        phase: 'hook',
        timeRange: [0, 0.083],
        description: 'In this town, whatever you bury in the ground grows into a giant tree overnight. Bury gold → money tree. Bury a seed → giant fruit. Bury a secret...?',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 8, offsetZ: 15 } },
        dialogueTemplates: [
          { characterRole: 'narrator', emotion: 'neutral', lines: ['In this town... WHAT YOU BURY GROWS.', 'Gold → Money tree. Seed → Giant fruit.', 'But a SECRET...? uwu'], weight: 1.0 }
        ]
      },
      {
        phase: 'setup',
        timeRange: [0.083, 0.25],
        description: 'Poor kid Leo only has half a chocolate chip cookie. He buries it. Next morning: a massive cookie tree with chocolate chip leaves. Rich kids bury gold coins → money trees. The mayor buries a crown → a golden palace tree.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 5, offsetZ: 12 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['I only have... half a cookie. uwu', 'Bury it... and WAIT.', 'A COOKIE TREE?! CHOCOLATE CHIP LEAVES?!'], weight: 1.0 },
          { characterRole: 'antagonist', emotion: 'angry', lines: ['HA! My GOLD COINS make MONEY TREES!', 'Your cookie tree is PATHETIC!', 'I\'M THE MAYOR NOW!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['The mayor buried a CROWN?!', 'A GOLDEN PALACE TREE GREW IN HOURS!!'], weight: 0.8 }
        ]
      },
      {
        phase: 'escalation',
        timeRange: [0.25, 0.583],
        description: 'The bully mayor gets jealous of Leo\'s cookie tree (villagers love free cookies). He chops it down and buries a stolen diamond — not knowing the town\'s second rule: "What grows from greed bears a curse."',
        cameraAction: { type: 'shake', params: { intensity: 0.5, duration: 1.5 } },
        dialogueTemplates: [
          { characterRole: 'antagonist', emotion: 'angry', lines: ['THIS COOKIE TREE... MINE NOW!', 'CHOPPED! AND I\'M BURYING A DIAMOND!', 'DIAMOND TREE = INFINITE WEALTH!!'], weight: 1.0 },
          { characterRole: 'protagonist', emotion: 'sad', lines: ['My cookie tree... ;-;', 'Wait... the OLD MAN said... "Greed bears a curse."'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['THE GROUND IS SHAKING!!!', 'THAT\'S NOT A DIAMOND TREE— IT\'S A ROCK MONSTER!!!'], weight: 1.0 }
        ]
      },
      {
        phase: 'climax',
        timeRange: [0.583, 0.833],
        description: 'A massive rock monster sprouts from the diamond burial. It chases the mayor through town, destroying his gold trees. Leo realizes the monster only targets greed — he lures it to the mayor\'s palace tree by sharing his last cookie crumbs.',
        cameraAction: { type: 'shake', params: { intensity: 0.8, duration: 0.5 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['IT ONLY TARGETS GREED!!', 'MY COOKIE CRUMBS— LURE IT TO THE PALACE!', 'SHARE THE SWEETNESS, NOT THE GREED!! uwu'], weight: 1.2 },
          { characterRole: 'antagonist', emotion: 'surprised', lines: ['NO!! MY PALACE!! MY GOLD!!', 'THE MONSTER— IT\'S EATING MY WEALTH!!!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'celebrate', lines: ['LEO YOU GENIUS!!', 'THE MONSTER TURNED INTO... A GEM STATUE?!'], weight: 0.8 }
        ]
      },
      {
        phase: 'ending',
        timeRange: [0.833, 1.0],
        description: 'The mayor is never seen again (trapped in gem statue). Leo uses the last crumbs of his cookie tree to open a bakery that feeds the whole town for free. The gem statue becomes the town monument: "Greed Buried Here."',
        cameraAction: { type: 'orbit', params: { radius: 20, speed: 0.05 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'celebrate', lines: ['FREE COOKIES FOR EVERYONE!! uwu', 'Leo\'s Bakery: OPEN 24/7!', 'Greed buried. Kindness grows. :3'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*MAYOR: TRAPPED IN GEM STATUE*', '*BAKERY: GRAND OPENING*', '*MORAL: WHAT YOU BURY... GROWS*'], weight: 0.8 }
        ]
      }
    ],
    minDuration: 30,
    maxDuration: 60,
    tags: ['mystery', 'bury', 'greed', 'karma', 'cookie'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.7, expressiveness: 0.9, speed: 1.0, quirkiness: 0.6 }, preferredEmotions: ['excited', 'sad', 'celebrate'], catchphrases: ['uwu', 'share', 'crumbs'] },
      { role: 'sidekick', personality: { energy: 0.8, expressiveness: 0.8, speed: 1.1, quirkiness: 0.5 }, preferredEmotions: ['surprised', 'celebrate'], catchphrases: ['omg', 'genius', 'wait'] },
      { role: 'antagonist', personality: { energy: 0.9, expressiveness: 0.7, speed: 1.1, quirkiness: 0.8 }, preferredEmotions: ['angry', 'surprised'], catchphrases: ['mine', 'greed', 'chopped'] },
      { role: 'narrator', personality: { energy: 0.3, expressiveness: 0.4, speed: 0.8, quirkiness: 0.2 }, preferredEmotions: ['neutral'], catchphrases: ['*'] }
    ]
  },
  // BUILD BATTLE THEME
  {
    id: 'build_battle_curse',
    name: 'The Cursed Theme',
    theme: 'building',
    acts: [
      {
        phase: 'hook',
        timeRange: [0, 0.083],
        description: 'In this build battle server, the theme isn\'t chosen by players — it\'s chosen by the GHOST of the last loser. And the ghost ALWAYS picks something impossible.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 8, offsetZ: 18 } },
        dialogueTemplates: [
          { characterRole: 'narrator', emotion: 'neutral', lines: ['Build Battle... but the THEME is CURSED.', 'Ghost of last loser picks: "IMPOSSIBLE."', 'Good luck. uwu'], weight: 1.0 }
        ]
      },
      {
        phase: 'setup',
        timeRange: [0.083, 0.25],
        description: 'Pro builder "Architect" vs chaotic builder "ChaosKing". Theme appears: "A working calculator using only redstone... that also serves tea." Architect builds logic gates. ChaosKing builds a tea-serving robot.',
        cameraAction: { type: 'follow', params: { offsetX: 0, offsetY: 5, offsetZ: 15 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['CALCULATOR... THAT SERVES TEA?!', 'LOGIC GATES ONLY!! REDSTONE MASTER RACE!', 'CHALLENGE ACCEPTED uwu'], weight: 1.0 },
          { characterRole: 'antagonist', emotion: 'laugh', lines: ['HA! I\'M BUILDING A TEA ROBOT!', 'CALCULATOR? MY ROBOT DOES MATH TOO!', 'CHAOS > LOGIC!!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['WAIT— the ghost is WATCHING?!', 'It\'s JUDGING in REAL TIME!!!'], weight: 0.8 }
        ]
      },
      {
        phase: 'escalation',
        timeRange: [0.25, 0.583],
        description: 'The ghost gets bored and POSSESSES the builds. Architect\'s calculator starts spitting out wrong answers. ChaosKing\'s robot starts throwing tea at voters. Both must debug WHILE the ghost sabotages — and the theme shifts to "Build a shelter before the ghost deletes you."',
        cameraAction: { type: 'shake', params: { intensity: 0.6, duration: 2.0 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'angry', lines: ['MY CALCULATOR SAYS 2+2=FISH?!', 'GHOST STOP MESSING WITH MY LOGIC GATES!!', 'NEW THEME: SHELTER?! NOW?!'], weight: 1.0 },
          { characterRole: 'antagonist', emotion: 'angry', lines: ['MY ROBOT THREW TEA AT THE VOTERS?!', 'GHOST YOU\'RE RUINING MY CHAOS VIBES!!', 'SHELTER... FINE! CHAOS SHELTER!'], weight: 1.0 },
          { characterRole: 'sidekick', emotion: 'surprised', lines: ['THE GHOST IS DELETING BLOCKS!!!', '10 SECONDS LEFT!! BUILD BUILD BUILD!!'], weight: 0.8 }
        ]
      },
      {
        phase: 'climax',
        timeRange: [0.583, 0.833],
        description: 'Architect builds a redstone bunker. ChaosKing builds a chaos dome. The ghost merges them — a beautiful chaotic redstone fortress. Both realize they must COMBINE their styles to survive. They link builds in final second.',
        cameraAction: { type: 'shake', params: { intensity: 0.7, duration: 0.5 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'excited', lines: ['LINK OUR BUILDS!! REDSTONE + CHAOS!!', 'MY LOGIC GATES + YOUR ROBOT = FORTRESS!!', 'FINAL SECOND— CONNECT!!!'], weight: 1.2 },
          { characterRole: 'antagonist', emotion: 'excited', lines: ['ARCHITECT... YOU\'RE NOT BAD!!', 'CHAOS LOGIC FORTRESS!! LET\'S GO!!', 'GHOST CAN\'T DELETE UNITY!!'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*BUILDS MERGED*', '*GHOST: IMPRESSED*', '*TIME: 0.03s LEFT*'], weight: 0.6 }
        ]
      },
      {
        phase: 'ending',
        timeRange: [0.833, 1.0],
        description: 'The ghost awards BOTH the win — first tie in server history. New theme unlocked: "Collaboration." The ghost reveals it was never evil — just lonely, wanting builders to work together. It becomes the server mascot: "Builder Ghost."',
        cameraAction: { type: 'orbit', params: { radius: 25, speed: 0.04 } },
        dialogueTemplates: [
          { characterRole: 'protagonist', emotion: 'celebrate', lines: ['FIRST TIE EVER!! uwu', 'GHOST... YOU JUST WANTED FRIENDS?!', 'BUILDER GHOST MASCOT UNLOCKED!!'], weight: 1.0 },
          { characterRole: 'antagonist', emotion: 'celebrate', lines: ['ARCHITECT... PARTNER?', 'NEXT BATTLE: DUO MODE!!', 'CHAOS LOGIC FOREVER!!'], weight: 1.0 },
          { characterRole: 'narrator', emotion: 'neutral', lines: ['*RESULT: TIE (HISTORIC)*', '*GHOST: BUILDER GHOST (MASCOT)*', '*NEW THEME: COLLABORATION*'], weight: 0.8 }
        ]
      }
    ],
    minDuration: 35,
    maxDuration: 60,
    tags: ['building', 'ghost', 'collaboration', 'redstone', 'chaos'],
    characterArchetypes: [
      { role: 'protagonist', personality: { energy: 0.8, expressiveness: 0.8, speed: 1.1, quirkiness: 0.6 }, preferredEmotions: ['excited', 'angry', 'celebrate'], catchphrases: ['logic', 'redstone', 'uwu'] },
      { role: 'antagonist', personality: { energy: 0.9, expressiveness: 0.9, speed: 1.2, quirkiness: 0.9 }, preferredEmotions: ['laugh', 'angry', 'excited', 'celebrate'], catchphrases: ['chaos', 'robot', 'tea'] },
      { role: 'sidekick', personality: { energy: 0.8, expressiveness: 0.7, speed: 1.0, quirkiness: 0.5 }, preferredEmotions: ['surprised'], catchphrases: ['watch', 'judging', 'time'] },
      { role: 'narrator', personality: { energy: 0.3, expressiveness: 0.4, speed: 0.8, quirkiness: 0.2 }, preferredEmotions: ['neutral'], catchphrases: ['*'] }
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
    // Map act phases to StoryPhase for compatibility
    const phaseMap: Record<ActPhase, StoryPhase> = {
      hook: 'start',
      setup: 'start',
      escalation: 'climax',
      climax: 'climax',
      ending: 'ending'
    };

    return template.acts.map(act => ({
      phase: phaseMap[act.phase],
      description: act.description,
      duration: totalDuration * (act.timeRange[1] - act.timeRange[0]),
      camera: act.cameraAction
    }));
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
    const characterRoles = this.assignRoles(characters, template);

    // Map act phases to beat indices
    const phaseMap: Record<ActPhase, StoryPhase> = {
      hook: 'start',
      setup: 'start',
      escalation: 'climax',
      climax: 'climax',
      ending: 'ending'
    };

    // Generate dialogue per act
    template.acts.forEach((act, actIndex) => {
      const beat = beats[actIndex];
      if (!beat) return;

      const phaseStart = beats.slice(0, actIndex).reduce((a, b) => a + b.duration, 0);
      const phaseDuration = beat.duration;

      // Generate dialogue from act's dialogueTemplates
      for (const tmpl of act.dialogueTemplates) {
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
            lipSync: undefined
          });
        }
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
    
    // Get the setup act description for the "When you..." title
    const setupAct = template.acts.find(a => a.phase === 'setup');
    const setupDesc = setupAct?.description || template.acts[1]?.description || '';
    
    const templates = [
      () => `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${suffixes[Math.floor(Math.random() * suffixes.length)]}`,
      () => `POV: ${template.name.toUpperCase()}`,
      () => `When you ${setupDesc.toLowerCase()}`,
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