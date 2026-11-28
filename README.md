# andios

**Roblox-style video generation pipeline** — writes three.js animation code for blocky avatar videos.

## Overview

andios is a code-generation tool that creates Roblox-style animated videos. It doesn't render video itself — it writes a complete three.js animation pipeline that you can run in a browser or Node.js environment.

### Pipeline Steps

1. **Story Generation** — Creates a story with start/climax/ending, dialogue with "uwu" speak, under 60 seconds
2. **Character Creation** — Builds blocky R6/R15 avatars with Roblox color palette
3. **Animation** — Generates three.js keyframe animations (12 FPS, snappy, no easing)
4. **Asset Loading** — Loads from `set/` folder: audio (ElevenLabs Alex), accessories, environments
5. **Export** — Outputs `animation.js`, `story.json`, `characters.json`, `manifest.json`

## Visual Style (Enforced by skill.md)

- **Blocky geometry only**: Cubes, cylinders, spheres — no smooth meshes
- **Flat shading**: `MeshStandardMaterial` with `flatShading: true`, `roughness: 1`, `metalness: 0`
- **No realistic shadows**: Single ambient + directional light, no shadow maps
- **Roblox camera**: Orthographic or low-FOV perspective
- **12 FPS target**: Quantized timesteps, linear interpolation, no motion blur

## Quick Start

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Generate a video pipeline
npm run generate

# Or with options
node dist/index.js --theme obby --duration 45 --tone chaotic
```

## Project Structure

```
andios/
├── skill.md                 # AI instructions (this enforces the style)
├── src/
│   ├── index.ts             # Main pipeline entry
│   ├── types.ts             # Core type definitions
│   ├── story/
│   │   ├── generate.ts      # Story generator
│   │   └── types.ts         # Story templates & uwu-ifier
│   ├── character/
│   │   ├── factory.ts       # R6/R15 blocky character builder
│   │   ├── animations.ts    # Keyframe clips + AnimationMixer setup
│   │   └── types.ts
│   ├── animation/
│   │   ├── builder.ts       # Three.js scene + timeline builder
│   │   └── exporter.ts      # Writes animation.js + manifest
│   ├── assets/
│   │   └── loader.ts        # Loads set/ folder assets
│   ├── audio/
│   │   └── manager.ts       # ElevenLabs Alex + SFX + BGM sync
│   └── utils/
│       └── roblox.ts        # Colors, stud math, rig dimensions
├── set/                     # Asset folder (user provides)
│   ├── audio/
│   │   ├── manifest.json    # Voice/SFX/BGM definitions
│   │   ├── alex_high_energy.mp3  # ElevenLabs Alex (high pitch, energetic)
│   │   ├── sfx_*.mp3
│   │   └── bgm_*.mp3
│   ├── accessories/         # Hat, face, back accessories (JSON)
│   ├── environments/        # Baseplate, spawn location (JSON)
│   └── materials/           # Roblox plastic, neon, glass (JSON)
├── dist/                    # Generated output (gitignored)
│   ├── story.json
│   ├── characters.json
│   ├── animation.js
│   └── manifest.json
├── package.json
└── tsconfig.json
```

## Asset Format

### Audio Manifest (`set/audio/manifest.json`)

```json
{
  "voice": {
    "id": "alex_high_energy",
    "provider": "elevenlabs",
    "voiceId": "Alex",
    "settings": { "pitch": 1.4, "speed": 1.15, ... },
    "file": "alex_high_energy.mp3"
  },
  "sfx": [{ "id": "jump", "file": "sfx_jump.mp3", "volume": 0.7 }],
  "bgm": [{ "id": "upbeat_loop", "file": "bgm_upbeat_loop.mp3", "volume": 0.25, "loop": true }]
}
```

### Accessory (`set/accessories/hat_cap.json`)

```json
{
  "id": "hat_cap",
  "type": "hat",
  "geometry": {
    "crown": { "type": "CylinderGeometry", "args": [0.55, 0.55, 0.3, 8], "position": [0, 0.85, 0.1] },
    "brim": { "type": "CylinderGeometry", "args": [0.7, 0.7, 0.08, 8], "position": [0, 0.7, 0.1] }
  },
  "material": "roblox_plastic",
  "color": "#1a1a2e",
  "attachPoint": "head"
}
```

## Generated Output

The pipeline produces `dist/animation.js` — a self-contained ES module that:

- Sets up three.js scene, camera, renderer
- Creates characters with blocky geometry
- Loads assets from `set/`
- Runs animation loop at 12 FPS
- Processes timeline events (animations, dialogue, SFX, camera)
- Syncs ElevenLabs Alex voice to dialogue timestamps

Run it in a browser with a simple HTML page:

```html
<script type="module">
  import { init } from './dist/animation.js';
  init();
</script>
<canvas id="output"></canvas>
```

## Story Templates

Built-in templates for classic Roblox video tropes:

- **obby_failure** — Speedrun attempt goes wrong
- **friendship_moment** — Wholesome bestie adventure
- **tycoon_rivals** — Competing tycoons merge
- **roleplay_twist** — Family RP with secret agent dad

## Configuration

```typescript
const pipeline = new AndiosPipeline({
  outputDir: './dist',
  setDir: './set',
  defaultDuration: 45,
  defaultFps: 12,
  defaultBodyType: 'R6', // or 'R15'
});

await pipeline.run({
  theme: 'obby',
  tone: 'chaotic',
  durationTarget: 50,
});
```

## License

MIT