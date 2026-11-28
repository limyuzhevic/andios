/**
 * andios v2 — vicX Render Script
 * CLI entry point for rendering animations to MP4
 */

import { vicxCLI } from '../vicx-engine/index.js';

await vicxCLI(process.argv.slice(2));