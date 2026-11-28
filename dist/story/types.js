/**
 * andios — Story Generation Types
 * Story templates and uwu-ifier utility.
 */
// ============================================================================
// Predefined Templates (Roblox Video Tropes)
// ============================================================================
export const STORY_TEMPLATES = [
    {
        id: 'obby_failure',
        name: 'Obby Fail Comedy',
        theme: 'obby',
        beats: [
            { phase: 'start', description: 'Character confidently approaches a difficult obby' },
            { phase: 'climax', description: 'Character fails spectacularly at the same jump 5 times' },
            { phase: 'ending', description: 'Character finally passes but gets flung into the void' },
        ],
        dialogueTemplates: [
            {
                characterRole: 'protagonist',
                emotion: 'excited',
                lines: [
                    'This obby is so easy uwu!',
                    'Watch me speedrun this!',
                    'I\'m literally a parkour master!',
                ],
                triggerPhase: 'start',
            },
            {
                characterRole: 'protagonist',
                emotion: 'angry',
                lines: [
                    'WHY WON\'T THIS WORK?!',
                    'THE HITBOX IS BROKEN!',
                    'ROBLOX PHYSICS MOMENT!',
                ],
                triggerPhase: 'climax',
            },
            {
                characterRole: 'protagonist',
                emotion: 'sad',
                lines: [
                    'I hate this game...',
                    'Wait I did it! Wait why am I flying-',
                    'uwu...',
                ],
                triggerPhase: 'ending',
            },
        ],
        minDuration: 30,
        maxDuration: 50,
    },
    {
        id: 'friendship_moment',
        name: 'Wholesome Friendship',
        theme: 'friendship',
        beats: [
            { phase: 'start', description: 'Two friends meet at spawn, plan an adventure' },
            { phase: 'climax', description: 'One friend saves the other from a dangerous situation' },
            { phase: 'ending', description: 'They sit on a hill watching sunset, promise to play tomorrow' },
        ],
        dialogueTemplates: [
            {
                characterRole: 'protagonist',
                emotion: 'excited',
                lines: [
                    'Hey bestie! Wanna explore? uwu',
                    'I found a secret place!',
                    'Come with me!!',
                ],
                triggerPhase: 'start',
            },
            {
                characterRole: 'sidekick',
                emotion: 'surprised',
                lines: [
                    'W-wait for me!',
                    'That was so close...',
                    'You saved me uwu',
                ],
                triggerPhase: 'climax',
            },
            {
                characterRole: 'protagonist',
                emotion: 'uwu',
                lines: [
                    'Best friends forever!',
                    'Same time tomorrow?',
                    'Love you bestie! <3',
                ],
                triggerPhase: 'ending',
            },
        ],
        minDuration: 35,
        maxDuration: 55,
    },
    {
        id: 'tycoon_rivals',
        name: 'Tycoon Rivalry',
        theme: 'tycoon',
        beats: [
            { phase: 'start', description: 'Two players start competing tycoons next to each other' },
            { phase: 'climax', description: 'Sabotage, stealing droppers, buying walls to block each other' },
            { phase: 'ending', description: 'Both realize they could merge and make a mega tycoon' },
        ],
        dialogueTemplates: [
            {
                characterRole: 'protagonist',
                emotion: 'excited',
                lines: [
                    'I\'m gonna be the richest!',
                    'My droppers are better than yours!',
                    'Checkmate uwu',
                ],
                triggerPhase: 'start',
            },
            {
                characterRole: 'antagonist',
                emotion: 'angry',
                lines: [
                    'HEY THAT\'S MY MONEY!',
                    'I\'M BUYING THE WALL!',
                    'THIS IS WAR!',
                ],
                triggerPhase: 'climax',
            },
            {
                characterRole: 'protagonist',
                emotion: 'neutral',
                lines: [
                    'Truce?',
                    'Merge tycoons?',
                    'We\'d be unstoppable uwu',
                ],
                triggerPhase: 'ending',
            },
        ],
        minDuration: 40,
        maxDuration: 60,
    },
    {
        id: 'roleplay_twist',
        name: 'Roleplay Plot Twist',
        theme: 'roleplay',
        beats: [
            { phase: 'start', description: 'Normal family RP dinner scene' },
            { phase: 'climax', description: 'Dad reveals he\'s actually a secret agent / alien / the mailman' },
            { phase: 'ending', description: 'Family accepts it, continues eating pancakes' },
        ],
        dialogueTemplates: [
            {
                characterRole: 'protagonist',
                emotion: 'neutral',
                lines: [
                    'Pass the syrup please uwu',
                    'How was work today dad?',
                    'This is nice...',
                ],
                triggerPhase: 'start',
            },
            {
                characterRole: 'antagonist',
                emotion: 'surprised',
                lines: [
                    'Actually... I\'m not a dad.',
                    'I\'M A SECRET AGENT!',
                    'THE PANCAKES ARE A LIE!',
                ],
                triggerPhase: 'climax',
            },
            {
                characterRole: 'sidekick',
                emotion: 'uwu',
                lines: [
                    'Cool! More pancakes for me!',
                    'Can you teleport us to Disney World?',
                    'Love you anyway dad uwu',
                ],
                triggerPhase: 'ending',
            },
        ],
        minDuration: 30,
        maxDuration: 50,
    },
];
// ============================================================================
// UwU-ifier Utility
// ============================================================================
export function uwuify(text, intensity = 0.3) {
    if (intensity <= 0)
        return text;
    let result = text;
    // Stutter
    if (Math.random() < intensity * 0.5) {
        const words = result.split(' ');
        if (words.length > 1) {
            const idx = Math.floor(Math.random() * words.length);
            words[idx] = words[idx][0] + '-' + words[idx];
            result = words.join(' ');
        }
    }
    // Replace r/l with w
    if (Math.random() < intensity) {
        result = result.replace(/[rl]/gi, (m) => (m === m.toUpperCase() ? 'W' : 'w'));
    }
    // Add uwu-isms
    const uwuEndings = [' uwu', ' >w<', ' :3', ' owo', ' ^w^'];
    if (Math.random() < intensity * 0.7) {
        result += uwuEndings[Math.floor(Math.random() * uwuEndings.length)];
    }
    return result;
}
export function addUwuToDialogue(lines, intensity = 0.4) {
    return lines.map((line) => ({
        ...line,
        line: line.emotion === 'uwu' ? uwuify(line.line, intensity) : line.line,
    }));
}
//# sourceMappingURL=types.js.map