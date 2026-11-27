/**
 * andios — Story Generator
 * Generates a complete story.json with beats, dialogue, and timing.
 */
import type { StorySeed, GeneratedStory } from '../types.js';
export declare class StoryGenerator {
    private seed;
    private template;
    constructor(seed?: StorySeed);
    private selectTemplate;
    generate(): GeneratedStory;
    private calculateDuration;
    private generateBeats;
    private generateDialogue;
    private mapToneToStyle;
    private generateSearchQueries;
    private generateTitle;
}
export declare function generateStory(seed?: StorySeed): GeneratedStory;
export declare function storyToJson(story: GeneratedStory): string;
//# sourceMappingURL=generate.d.ts.map