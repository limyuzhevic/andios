/**
 * andios — Story Generation Types
 * Story templates and uwu-ifier utility.
 */
import type { DialogueLine, Emotion, StoryTemplate } from '../types.js';
export interface DialogueTemplate {
    characterRole: 'protagonist' | 'sidekick' | 'narrator' | 'antagonist';
    emotion: Emotion;
    lines: string[];
    triggerPhase: 'start' | 'climax' | 'ending';
}
export declare const STORY_TEMPLATES: StoryTemplate[];
export declare function uwuify(text: string, intensity?: number): string;
export declare function addUwuToDialogue(lines: DialogueLine[], intensity?: number): DialogueLine[];
//# sourceMappingURL=types.d.ts.map