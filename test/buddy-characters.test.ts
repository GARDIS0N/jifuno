import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Buddy,
  BUDDY_ACCESSORIES,
  BUDDY_CHARACTERS,
  BUDDY_EMOTIONS,
  BUDDY_META,
  getBuddyForGrade
} from '../src/components/mascot/Buddy.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompt 5: Buddy Characters Verification ===');

check('getBuddyForGrade maps Grades 3–6 to Duma, Sungura, Twiga, Tai', () => {
  assert.equal(getBuddyForGrade('3'), 'duma');
  assert.equal(getBuddyForGrade('grade-4'), 'sungura');
  assert.equal(getBuddyForGrade('5'), 'twiga');
  assert.equal(getBuddyForGrade('grade-6'), 'tai');
  assert.equal(getBuddyForGrade(null), 'duma');
  assert.equal(Object.keys(BUDDY_META).length, 4);
});

check('Each Buddy SVG component file is strictly under 15 KB and uses >= 3px strokes', () => {
  const svgFiles = ['DumaSvg.tsx', 'SunguraSvg.tsx', 'TwigaSvg.tsx', 'TaiSvg.tsx', 'AccessoriesOverlay.tsx'];
  for (const file of svgFiles) {
    const fullPath = path.resolve('src/components/mascot/buddies', file);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size < 15 * 1024, `${file} is ${stat.size} bytes, must be < 15360 bytes`);

    const src = fs.readFileSync(fullPath, 'utf8');
    const strokeMatches = [...src.matchAll(/strokeWidth="([0-9.]+)"/g)];
    for (const m of strokeMatches) {
      const width = parseFloat(m[1]);
      assert.ok(width >= 3, `${file} has strokeWidth="${m[1]}" thinner than 3px`);
    }
    assert.ok(!/[\u{1FA70}-\u{1FAFF}]/u.test(src), `${file} must not contain Unicode 13+ emoji`);
  }
});

check('Buddy renders cleanly across all 4 characters x 6 emotions x 4 accessories (96 combinations)', () => {
  for (const character of BUDDY_CHARACTERS) {
    for (const emotion of BUDDY_EMOTIONS) {
      for (const accessory of BUDDY_ACCESSORIES) {
        const html = renderToStaticMarkup(
          React.createElement(Buddy, {
            character,
            emotion,
            accessory,
            size: 'md',
            reducedMotionOverride: true,
            speechText: emotion === 'happy' ? 'Habari!' : undefined
          })
        );
        assert.ok(html.includes('<svg'), `Missing <svg> for ${character}/${emotion}/${accessory}`);
        assert.ok(html.includes(`data-buddy="${character}"`), `Missing data-buddy for ${character}`);
        assert.ok(html.includes(`data-emotion="${emotion}"`), `Missing data-emotion for ${emotion}`);
        if (accessory !== 'none') {
          assert.ok(
            html.includes(`data-accessory="${accessory}"`),
            `Missing accessory overlay ${accessory} on ${character}`
          );
        }
      }
    }
  }
});

console.log(`\n✅ All ${passed} Prompt 5 Buddy checks passed!`);
