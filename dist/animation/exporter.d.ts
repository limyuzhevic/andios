/**
 * andios — Animation Exporter
 * Writes the generated animation code and manifest to disk.
 */
import type { GenerationManifest, Story, Character } from '../types.js';
import { LoadedAssets } from '../assets/loader.js';
export interface ExportOptions {
    outputDir: string;
    story: Story;
    characters: Character[];
    assets: LoadedAssets;
}
export declare class AnimationExporter {
    private options;
    constructor(options: ExportOptions);
    export(): Promise<GenerationManifest>;
    private collectAssetPaths;
    private writeFile;
}
export declare function exportAnimation(options: ExportOptions): Promise<GenerationManifest>;
//# sourceMappingURL=exporter.d.ts.map