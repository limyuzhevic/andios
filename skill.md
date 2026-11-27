# andios Skill — Roblox-Style Video Generation

## Purpose
This skill instructs the AI to generate Roblox-style "blocky" avatar videos using three.js. The output is **code only** — a pipeline that produces a three.js animation scene. It does not render or execute; it writes the code that would run in a browser/Node environment.

---

## Core Visual Rules (MANDATORY)

### Avatar Style — "Blocky" / Roblox Aesthetic
- **Geometry**: Primitive cubes, cylinders, spheres only. No smooth/organic meshes.
- **Head**: Cube (1×1×1) or slightly rounded cube. No detailed facial geometry.
- **Torso**: Cube (1×1.2×0.6). Block proportions.
- **Limbs**: Cylinders or cubes (0.4×1.2×0.4 for arms, 0.4×1.4×0.4 for legs).
- **Joints**: Simple pivot points — no skinning, no blend shapes, no deformation.
- **Materials**: `MeshStandardMaterial` with **flat shading** (`flatShading: true`). No PBR roughness/metalness variation — use `roughness: 1, metalness: 0`.
- **Colors**: Solid, saturated Roblox palette (bright reds, blues, yellows, greens). No gradients, no textures.
- **Outlines**: Optional `MeshBasicMaterial` wireframe or `OutlinePass` for that "stud" look.

### Lighting & Shadows — Minimal
- **No realistic shadows**. Use at most:
  - One `DirectionalLight` (intensity ≤ 0.8) for subtle form.
  - One `AmbientLight` (intensity 0.6–0.8) to flatten depth.
- **Disable** `castShadow` / `receiveShadow` on all meshes.
- **No** `ShadowMap`, no `ContactShadows`, no SSAO, no bloom.

### Camera
- Orthographic or low-FOV perspective (40–50°) to mimic Roblox's default camera.
- Fixed offset behind character; simple follow logic.

### Animation Style
- **Keyframe-based**, low frame rate feel (12–15 FPS target).
- **Snappy, linear interpolation** — no easing, no motion blur.
- **Joint rotations only** — no vertex morphing.
- **Emote-style** poses: idle, walk, run, jump, wave, dance, "uwu" pose.

---

## Pipeline Steps (Execute in Order)

### 1. Story Generation
- Output: `story.json`
- Structure:
  ```json
  {
    "title": "string",
    "durationSeconds": "number (< 60)",
    "beats": [
      { "phase": "start", "description": "string", "duration": "number" },
      { "phase": "climax", "description": "string", "duration": "number" },
      { "phase": "ending", "description": "string", "duration": "number" }
    ],
    "dialogue": [
      { "character": "string", "line": "string", "timestamp": "number", "emotion": "uwu|excited|neutral|sad" }
    ],
    "searchQueries": ["string"] // optional, for asset lookup
  }
  ```
- Tone: High-energy, "uwu" speak, meme-aware, under 60 seconds total.

### 2. Character Definition
- Output: `characters.json`
- Each character:
  ```json
  {
    "id": "string",
    "name": "string",
    "bodyType": "R6|R15", // R6 = 6 parts (classic), R15 = 15 parts (modern)
    "colors": { "head": "hex", "torso": "hex", "leftArm": "hex", "rightArm": "hex", "leftLeg": "hex", "rightLeg": "hex" },
    "accessories": ["hat", "face", "back"] // references to set/accessories/
  }
  ```

### 3. Animation Script (three.js Code)
- Output: `animation.js` (ES module)
- Must:
  - Import `THREE` from `three`
  - Load assets from `set/` via `AssetLoader`
  - Create scene, camera, renderer (offscreen canvas or `CanvasRenderer`)
  - Build characters via `CharacterFactory` (blocky geometry)
  - Parse `story.json` beats → timeline
  - Apply keyframe animations via `AnimationMixer` (custom, not GLTF)
  - Sync dialogue timestamps → subtitle overlay + TTS audio cues
  - Export: `renderFrame(t)` function for external runner

### 4. Asset Loading (`set/` Folder)
```
set/
├── audio/
│   ├── alex_high_energy.mp3      # ElevenLabs "Alex" — high pitch, energetic
│   ├── sfx_jump.mp3
│   ├── sfx_pop.mp3
│   └── bgm_upbeat_loop.mp3
├── accessories/
│   ├── hat_cap.json              // three.js geometry + material def
│   ├── face_uwu.json
│   └── back_wings.json
├── environments/
│   ├── baseplate.json            // classic gray baseplate
│   └── spawn_location.json
└── materials/
    └── roblox_plastic.json       // { color, roughness: 1, metalness: 0, flatShading: true }
```
- `AssetLoader` reads JSON manifests, constructs three.js objects.

### 5. Audio Integration
- **Primary voice**: `set/audio/alex_high_energy.mp3` (ElevenLabs Alex, high pitch, energetic)
- Use `AudioContext` + `AudioBufferSourceNode` for precise timestamp sync.
- Dialogue lines → map to audio segments (pre-sliced or TTS-generated offline).
- SFX triggered at animation events (jump, emote, punchline).

### 6. Output Manifest
- Output: `manifest.json`
  ```json
  {
    "story": "story.json",
    "characters": "characters.json",
    "animation": "animation.js",
    "assets": ["set/audio/...", "set/accessories/..."],
    "duration": 45,
    "fps": 12
  }
  ```

---

## Code Conventions
- **TypeScript** (strict) for all source. Output `.js` + `.d.ts`.
- **No external deps** beyond `three` and `three/examples/jsm` (imported via importmap or bundler).
- **No rendering loop** in library code — expose `tick(dt)` or `renderFrame(t)`.
- **Deterministic**: Same inputs → same animation keyframes.

---

## Files the AI Must Produce
When invoked, the AI writes these files to the project root:
```
/workspace/app/
├── skill.md              (this file)
├── src/
│   ├── index.ts          // pipeline entry: runStory(storyInput) → manifest
│   ├── story/
│   │   ├── generate.ts   // story generator
│   │   └── types.ts
│   ├── character/
│   │   ├── factory.ts    // blocky character builder
│   │   ├── types.ts
│   │   └── animations.ts // keyframe clips (idle, walk, uwu, etc.)
│   ├── animation/
│   │   ├── builder.ts    // three.js scene + timeline
│   │   └── exporter.ts   // writes animation.js
│   ├── assets/
│   │   └── loader.ts     // set/ folder reader
│   ├── audio/
│   │   └── manager.ts    // audio sync + ElevenLabs Alex
│   └── utils/
│       └── roblox.ts     // color palette, stud math, R6/R15 rigs
├── set/                  // asset folder (user provides)
│   └── ...               // see structure above
├── dist/                 // generated output (gitignored)
│   ├── story.json
│   ├── characters.json
│   ├── animation.js
│   └── manifest.json
├── package.json
├── tsconfig.json
└── README.md
```

---

## Invocation Rule
When the user says **"run andios"** or **"generate video"**, the AI:
1. Reads `skill.md` (this file)
2. Asks for story seed (or generates one)
3. Executes steps 1–6 above
4. Writes all outputs to `dist/`
5. Prints `manifest.json` path

**The AI never runs three.js. It only writes the code that would run.**