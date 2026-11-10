/**
 * Jifuno Visual Saturation & Contrast Verification Script
 * Viewport: 360x800 (standard low-end Android device profile)
 * 
 * Verifies:
 * - Background saturation >= 85%
 * - Tile saturation >= 75%
 * - Near-white area <= 35%
 * - Text contrast ratio >= 4.5:1 (normal text) and >= 3.0:1 (large text)
 */

import { spawn } from 'child_process';
import path from 'path';

async function run() {
  console.log('===========================================================');
  console.log('📱 JIFUNO SATURATION & CONTRAST VERIFICATION (360x800)');
  console.log('===========================================================\n');

  const scriptPath = path.join(process.cwd(), 'test', 'saturation-patch-verification.js');
  
  const proc = spawn(process.execPath, [scriptPath], {
    stdio: 'inherit'
  });

  proc.on('close', (code) => {
    if (code === 0) {
      console.log('\n✅ Visual saturation & contrast verification completed successfully!');
      process.exit(0);
    } else {
      console.error(`\n❌ Visual verification exited with code ${code}`);
      process.exit(code || 1);
    }
  });
}

run().catch((err) => {
  console.error('Fatal error running saturation verification:', err);
  process.exit(1);
});
