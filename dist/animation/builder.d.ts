/**
 * andios — Animation Builder
 * Builds the timeline and exports animation.js code.
 * Does NOT instantiate three.js objects during build (runs in Node.js).
 */
import type { AnimationTimeline, Character, Story } from '../types.js';
import type { CharacterInstance } from '../character/factory.js';
import { AnimationController } from '../character/animations.js';
import { LoadedAssets } from '../assets/loader.js';
import { AudioManager } from '../audio/manager.js';
export interface RuntimeScene {
    scene: any;
    camera: any;
    renderer: any;
    characters: Map<string, CharacterInstance>;
    controllers: Map<string, AnimationController>;
    audio: AudioManager;
    timeline: AnimationTimeline;
    currentTime: number;
    duration: number;
    fps: number;
}
export declare class AnimationBuilder {
    private story;
    private characters;
    private assets;
    private timeline;
    constructor(story: Story, characters: Character[], assets: LoadedAssets);
    build(): Promise<{
        timeline: AnimationTimeline;
    }>;
    private createTimeline;
    private beatToAnimation;
    generateAnimationCode(): string;
}
//# sourceMappingURL=builder.d.ts.map