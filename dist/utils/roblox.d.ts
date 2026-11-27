/**
 * andios — Roblox Utilities
 * Color palette, stud measurements, R6/R15 rig definitions.
 */
import type { CharacterColors, BodyType } from '../types.js';
export declare const ROBLOX_COLORS: {
    readonly brightRed: "#e01b24";
    readonly brightBlue: "#0066cc";
    readonly brightYellow: "#fdfd00";
    readonly brightGreen: "#00a800";
    readonly brightOrange: "#ff8c00";
    readonly brightPurple: "#8b00ff";
    readonly brightPink: "#ff69b4";
    readonly brightTeal: "#00ffff";
    readonly mediumRed: "#c41e3a";
    readonly mediumBlue: "#0055aa";
    readonly mediumGreen: "#008800";
    readonly mediumYellow: "#e6e600";
    readonly black: "#0d0d0d";
    readonly darkGray: "#3a3a3a";
    readonly mediumGray: "#7a7a7a";
    readonly lightGray: "#bdbdbd";
    readonly white: "#f0f0f0";
    readonly skinLight: "#f5cdab";
    readonly skinMedium: "#e0a87a";
    readonly skinDark: "#c4875a";
    readonly neonGreen: "#39ff14";
    readonly neonPink: "#ff10f0";
    readonly neonBlue: "#00ffff";
    readonly gold: "#ffd700";
    readonly silver: "#c0c0c0";
};
export type RobloxColorName = keyof typeof ROBLOX_COLORS;
export declare const STUD = 1;
export declare const STUD_METERS = 0.28;
export declare const R6_DIMENSIONS: {
    readonly head: {
        readonly width: 1;
        readonly height: 1;
        readonly depth: 1;
    };
    readonly torso: {
        readonly width: 1;
        readonly height: 1.2;
        readonly depth: 0.6;
    };
    readonly leftArm: {
        readonly width: 0.4;
        readonly height: 1.2;
        readonly depth: 0.4;
    };
    readonly rightArm: {
        readonly width: 0.4;
        readonly height: 1.2;
        readonly depth: 0.4;
    };
    readonly leftLeg: {
        readonly width: 0.4;
        readonly height: 1.4;
        readonly depth: 0.4;
    };
    readonly rightLeg: {
        readonly width: 0.4;
        readonly height: 1.4;
        readonly depth: 0.4;
    };
    readonly joints: {
        readonly neck: {
            readonly x: 0;
            readonly y: 0.7;
            readonly z: 0;
        };
        readonly leftShoulder: {
            readonly x: -0.7;
            readonly y: 0.4;
            readonly z: 0;
        };
        readonly rightShoulder: {
            readonly x: 0.7;
            readonly y: 0.4;
            readonly z: 0;
        };
        readonly leftHip: {
            readonly x: -0.3;
            readonly y: -0.7;
            readonly z: 0;
        };
        readonly rightHip: {
            readonly x: 0.3;
            readonly y: -0.7;
            readonly z: 0;
        };
    };
    readonly pivots: {
        readonly head: {
            readonly x: 0;
            readonly y: -0.5;
            readonly z: 0;
        };
        readonly leftArm: {
            readonly x: 0;
            readonly y: 0.6;
            readonly z: 0;
        };
        readonly rightArm: {
            readonly x: 0;
            readonly y: 0.6;
            readonly z: 0;
        };
        readonly leftLeg: {
            readonly x: 0;
            readonly y: 0.7;
            readonly z: 0;
        };
        readonly rightLeg: {
            readonly x: 0;
            readonly y: 0.7;
            readonly z: 0;
        };
    };
};
export declare const R15_DIMENSIONS: {
    readonly head: {
        readonly width: 1;
        readonly height: 1;
        readonly depth: 1;
    };
    readonly upperTorso: {
        readonly width: 1;
        readonly height: 0.7;
        readonly depth: 0.5;
    };
    readonly lowerTorso: {
        readonly width: 1;
        readonly height: 0.5;
        readonly depth: 0.5;
    };
    readonly leftUpperArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly leftLowerArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly leftHand: {
        readonly width: 0.4;
        readonly height: 0.4;
        readonly depth: 0.4;
    };
    readonly rightUpperArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly rightLowerArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly rightHand: {
        readonly width: 0.4;
        readonly height: 0.4;
        readonly depth: 0.4;
    };
    readonly leftUpperLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly leftLowerLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly leftFoot: {
        readonly width: 0.4;
        readonly height: 0.3;
        readonly depth: 0.5;
    };
    readonly rightUpperLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly rightLowerLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly rightFoot: {
        readonly width: 0.4;
        readonly height: 0.3;
        readonly depth: 0.5;
    };
    readonly joints: {
        readonly neck: {
            readonly x: 0;
            readonly y: 0.55;
            readonly z: 0;
        };
        readonly waist: {
            readonly x: 0;
            readonly y: 0.1;
            readonly z: 0;
        };
        readonly leftShoulder: {
            readonly x: -0.55;
            readonly y: 0.35;
            readonly z: 0;
        };
        readonly rightShoulder: {
            readonly x: 0.55;
            readonly y: 0.35;
            readonly z: 0;
        };
        readonly leftElbow: {
            readonly x: 0;
            readonly y: -0.3;
            readonly z: 0;
        };
        readonly rightElbow: {
            readonly x: 0;
            readonly y: -0.3;
            readonly z: 0;
        };
        readonly leftHip: {
            readonly x: -0.25;
            readonly y: -0.25;
            readonly z: 0;
        };
        readonly rightHip: {
            readonly x: 0.25;
            readonly y: -0.25;
            readonly z: 0;
        };
        readonly leftKnee: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
        readonly rightKnee: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
        readonly leftAnkle: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
        readonly rightAnkle: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
    };
};
export declare function getRigDimensions(bodyType: BodyType): {
    readonly head: {
        readonly width: 1;
        readonly height: 1;
        readonly depth: 1;
    };
    readonly torso: {
        readonly width: 1;
        readonly height: 1.2;
        readonly depth: 0.6;
    };
    readonly leftArm: {
        readonly width: 0.4;
        readonly height: 1.2;
        readonly depth: 0.4;
    };
    readonly rightArm: {
        readonly width: 0.4;
        readonly height: 1.2;
        readonly depth: 0.4;
    };
    readonly leftLeg: {
        readonly width: 0.4;
        readonly height: 1.4;
        readonly depth: 0.4;
    };
    readonly rightLeg: {
        readonly width: 0.4;
        readonly height: 1.4;
        readonly depth: 0.4;
    };
    readonly joints: {
        readonly neck: {
            readonly x: 0;
            readonly y: 0.7;
            readonly z: 0;
        };
        readonly leftShoulder: {
            readonly x: -0.7;
            readonly y: 0.4;
            readonly z: 0;
        };
        readonly rightShoulder: {
            readonly x: 0.7;
            readonly y: 0.4;
            readonly z: 0;
        };
        readonly leftHip: {
            readonly x: -0.3;
            readonly y: -0.7;
            readonly z: 0;
        };
        readonly rightHip: {
            readonly x: 0.3;
            readonly y: -0.7;
            readonly z: 0;
        };
    };
    readonly pivots: {
        readonly head: {
            readonly x: 0;
            readonly y: -0.5;
            readonly z: 0;
        };
        readonly leftArm: {
            readonly x: 0;
            readonly y: 0.6;
            readonly z: 0;
        };
        readonly rightArm: {
            readonly x: 0;
            readonly y: 0.6;
            readonly z: 0;
        };
        readonly leftLeg: {
            readonly x: 0;
            readonly y: 0.7;
            readonly z: 0;
        };
        readonly rightLeg: {
            readonly x: 0;
            readonly y: 0.7;
            readonly z: 0;
        };
    };
} | {
    readonly head: {
        readonly width: 1;
        readonly height: 1;
        readonly depth: 1;
    };
    readonly upperTorso: {
        readonly width: 1;
        readonly height: 0.7;
        readonly depth: 0.5;
    };
    readonly lowerTorso: {
        readonly width: 1;
        readonly height: 0.5;
        readonly depth: 0.5;
    };
    readonly leftUpperArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly leftLowerArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly leftHand: {
        readonly width: 0.4;
        readonly height: 0.4;
        readonly depth: 0.4;
    };
    readonly rightUpperArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly rightLowerArm: {
        readonly width: 0.4;
        readonly height: 0.6;
        readonly depth: 0.4;
    };
    readonly rightHand: {
        readonly width: 0.4;
        readonly height: 0.4;
        readonly depth: 0.4;
    };
    readonly leftUpperLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly leftLowerLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly leftFoot: {
        readonly width: 0.4;
        readonly height: 0.3;
        readonly depth: 0.5;
    };
    readonly rightUpperLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly rightLowerLeg: {
        readonly width: 0.4;
        readonly height: 0.7;
        readonly depth: 0.4;
    };
    readonly rightFoot: {
        readonly width: 0.4;
        readonly height: 0.3;
        readonly depth: 0.5;
    };
    readonly joints: {
        readonly neck: {
            readonly x: 0;
            readonly y: 0.55;
            readonly z: 0;
        };
        readonly waist: {
            readonly x: 0;
            readonly y: 0.1;
            readonly z: 0;
        };
        readonly leftShoulder: {
            readonly x: -0.55;
            readonly y: 0.35;
            readonly z: 0;
        };
        readonly rightShoulder: {
            readonly x: 0.55;
            readonly y: 0.35;
            readonly z: 0;
        };
        readonly leftElbow: {
            readonly x: 0;
            readonly y: -0.3;
            readonly z: 0;
        };
        readonly rightElbow: {
            readonly x: 0;
            readonly y: -0.3;
            readonly z: 0;
        };
        readonly leftHip: {
            readonly x: -0.25;
            readonly y: -0.25;
            readonly z: 0;
        };
        readonly rightHip: {
            readonly x: 0.25;
            readonly y: -0.25;
            readonly z: 0;
        };
        readonly leftKnee: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
        readonly rightKnee: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
        readonly leftAnkle: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
        readonly rightAnkle: {
            readonly x: 0;
            readonly y: -0.35;
            readonly z: 0;
        };
    };
};
export declare function getRandomSkinTone(): string;
export declare function getRandomBrightColor(): string;
export declare function generateCharacterColors(bodyType: BodyType, theme?: 'random' | 'coordinated'): CharacterColors;
export declare function hexToThreeColor(hex: string): number;
export declare function snapToStud(value: number): number;
export declare function snapVector3(v: {
    x: number;
    y: number;
    z: number;
}): {
    x: number;
    y: number;
    z: number;
};
export declare const ROBLOX_FPS = 12;
export declare const ROBLOX_FRAME_TIME: number;
export declare function quantizeTime(time: number): number;
export declare function framesToSeconds(frames: number): number;
export declare function secondsToFrames(seconds: number): number;
//# sourceMappingURL=roblox.d.ts.map