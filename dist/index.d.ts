/**
 * andios v2 — Main Entry Point
 * Complete pipeline: Story → Characters → Animation → Audio → Export
 */
import type { StorySeed } from './generation/story.js';
import type { Character, GenerationManifest, CharacterColors, BodyType } from './types';
export interface AndiosConfig {
    outputDir: string;
    setDir: string;
    defaultDuration: number;
    defaultFps: number;
    defaultBodyType: BodyType;
    enableTTS: boolean;
    enablePreview: boolean;
}
export declare const DEFAULT_CONFIG: AndiosConfig;
export declare class AndiosPipeline {
    private config;
    private assets;
    constructor(config?: Partial<AndiosConfig>);
    run(seed?: StorySeed): Promise<GenerationManifest>;
    private generateCharacters;
    private createCharacterFromDialogue;
    private generateColorsForEmotion;
    private getAccessoriesForEmotion;
    private getSpawnPosition;
    private buildTimeline;
    private beatToAnimation;
    private exportAll;
    private collectAssetPaths;
    private generateAudioManifest;
    private generateAnimationCode;
    private generatePreviewHtml;
}
export declare function runAndios(seed?: StorySeed, config?: Partial<AndiosConfig>): Promise<GenerationManifest>;
export declare function createCharacterDef(id: string, name: string, bodyType?: BodyType, colors?: CharacterColors): Character;
export { VicXEngine, renderAnimation, getVicXEngine, vicxCLI, type VicXConfig, type RenderJob, DEFAULT_VICX_CONFIG } from './vicx-engine/index.js';
//# sourceMappingURL=index.d.ts.map