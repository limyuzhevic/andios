/**
 * andios — Main Entry Point
 * Pipeline: Story → Characters → Animation → Export
 */
import { LoadedAssets } from './assets/loader.js';
import type { Story, Character, GenerationManifest, CharacterColors, BodyType, StorySeed } from './types.js';
export interface AndiosConfig {
    outputDir: string;
    setDir: string;
    defaultDuration: number;
    defaultFps: number;
    defaultBodyType: BodyType;
}
export declare const DEFAULT_CONFIG: AndiosConfig;
export declare class AndiosPipeline {
    private config;
    private assets;
    constructor(config?: Partial<AndiosConfig>);
    loadAssets(): Promise<LoadedAssets>;
    generateStory(seed?: StorySeed): Story;
    generateCharacters(story: Story, count?: number): Character[];
    private createCharacterFromDialogue;
    private getRandomAccessories;
    private getSpawnPosition;
    run(seed?: StorySeed): Promise<GenerationManifest>;
}
export declare function runAndios(seed?: StorySeed, config?: Partial<AndiosConfig>): Promise<GenerationManifest>;
export declare function createCharacterDef(id: string, name: string, bodyType?: BodyType, colors?: CharacterColors, accessories?: Character['accessories']): Character;
//# sourceMappingURL=index.d.ts.map