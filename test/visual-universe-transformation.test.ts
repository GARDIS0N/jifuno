import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  ALL_GRADE_WORLDS,
  GRADE_WORLDS,
  getGradeWorld,
  JIFUNO_BRAND_COLORS
} from '../src/config/gradeWorlds.js';
import {
  APPROVED_VISUAL_ASSETS,
  getApprovedKasukuPortrait,
  getApprovedLocationBackdrop,
  getApprovedRewardAsset,
  getApprovedSubjectIcon,
  getApprovedWorldBanner,
  normalizeSubjectAssetKey
} from '../src/config/visualUniverseManifest.js';

test('Jifuno Brand Colours match official Visual Universe specification', () => {
  assert.equal(JIFUNO_BRAND_COLORS.forestGreen, '#14532D');
  assert.equal(JIFUNO_BRAND_COLORS.sunshineYellow, '#FACC15');
  assert.equal(JIFUNO_BRAND_COLORS.warmCream, '#FFFDF2');
  assert.equal(JIFUNO_BRAND_COLORS.kiswahiliTeal, '#0D9488');
});

test('All 9 Grade Worlds (Grades 1–9) are defined with official world names and 4 landmarks each', () => {
  assert.equal(ALL_GRADE_WORLDS.length, 9);
  const expectedNames: Record<string, string> = {
    '1': 'Little Explorers',
    '2': 'Ocean Adventurers',
    '3': 'Wonder Garden',
    '4': 'Safari Quest',
    '5': 'Discovery Kingdom',
    '6': 'Galaxy Academy',
    '7': 'Future Innovators',
    '8': 'Science Frontier',
    '9': 'Future Legends'
  };

  for (const [grade, worldName] of Object.entries(expectedNames)) {
    const world = getGradeWorld(`grade-${grade}`);
    assert.equal(world.gradeNumber, Number(grade));
    assert.equal(world.worldName, worldName);
    assert.equal(world.locations.length, 4, `Grade ${grade} must define 4 world locations`);
    assert.ok(world.heroGradient.includes('linear-gradient'), `Grade ${grade} must have a CSS fallback gradient`);
  }
});

test('Visual Universe manifest strictly separates APPROVED Grade 1/Global assets from UNDER_REVIEW Grades 2–9', () => {
  assert.equal(GRADE_WORLDS['1'].assetStatus, 'APPROVED');
  for (const g of ['2', '3', '4', '5', '6', '7', '8', '9'] as const) {
    assert.equal(GRADE_WORLDS[g].assetStatus, 'UNDER_REVIEW');
    assert.equal(getApprovedWorldBanner(g), null, `Grade ${g} must not reference unapproved world banners`);
    assert.equal(getApprovedLocationBackdrop(g, 0), null);
    assert.equal(getApprovedSubjectIcon(g, 'mathematics'), null);
  }

  // Grade 1 approved assets resolve cleanly
  assert.equal(getApprovedWorldBanner('1')?.id, 'G1_WLD_01');
  assert.equal(getApprovedLocationBackdrop('1', 0)?.id, 'G1_LOC_01');
  assert.equal(getApprovedLocationBackdrop('1', 3)?.id, 'G1_LOC_04');
  assert.equal(getApprovedSubjectIcon('1', 'Kiswahili')?.id, 'G1_SUB_03');
  assert.equal(getApprovedKasukuPortrait('1', 'welcome').id, 'G1_POS_01');
  assert.equal(getApprovedKasukuPortrait('9', 'master').id, 'GLOBAL_K00');
  assert.equal(getApprovedRewardAsset('treasure_chest', '1')?.id, 'G1_RWD_06');
});

test('Subject asset key normalizer handles Kenyan CBC English & Kiswahili subject names', () => {
  assert.equal(normalizeSubjectAssetKey('Mathematics Activities'), 'mathematics');
  assert.equal(normalizeSubjectAssetKey('Hisabati'), 'mathematics');
  assert.equal(normalizeSubjectAssetKey('Kiswahili Lugha'), 'kiswahili');
  assert.equal(normalizeSubjectAssetKey('English Language'), 'english');
  assert.equal(normalizeSubjectAssetKey('Environmental Activities'), 'environmental');
  assert.equal(normalizeSubjectAssetKey('Christian Religious Education'), 'religious_education');
  assert.equal(normalizeSubjectAssetKey('Integrated Science'), 'science');
  assert.equal(normalizeSubjectAssetKey('Creative Arts & Sports'), 'creative_arts');
  assert.equal(normalizeSubjectAssetKey('creative Creative Arts & Sports'), 'creative_arts');
});

test('VerifiedGradeLearningPath uses high-contrast subject filter pills across dark and light themes', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/path/VerifiedGradeLearningPath.tsx'),
    'utf8'
  );
  assert.ok(
    src.includes('bg-[#F8FAFC] text-[#14532D]'),
    'Unselected subject pills must use high-contrast light surface + forest-green text on all grade themes'
  );
  assert.ok(
    src.includes('`${subj.key} ${subj.name}`'),
    'Subject emblem lookup must pass both subj.key and subj.name so Creative Arts & Sports matches'
  );
});

test('All approved local Visual Universe WebP assets exist on disk and are optimized for mobile', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const allEntries = [
    APPROVED_VISUAL_ASSETS.global.kasukuMaster,
    APPROVED_VISUAL_ASSETS.grade1.worldMaster,
    APPROVED_VISUAL_ASSETS.grade1.kasukuWelcome,
    ...APPROVED_VISUAL_ASSETS.grade1.locations,
    ...Object.values(APPROVED_VISUAL_ASSETS.grade1.subjects).filter(Boolean),
    ...Object.values(APPROVED_VISUAL_ASSETS.grade1.rewards).filter(Boolean)
  ];
  assert.equal(allEntries.length, 23, 'Expected all 23 approved local WebP assets on disk');

  for (const entry of allEntries) {
    assert.equal(entry.status, 'APPROVED');
    assert.ok(!entry.path.includes('drive.google.com'), 'Must never reference private Google Drive URLs');
    const diskPath = path.join(publicDir, entry.path.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing approved visual asset on disk: ${entry.path}`);
    const sizeBytes = fs.statSync(diskPath).size;
    assert.ok(sizeBytes > 1024, `Asset ${entry.path} is unexpectedly empty (${sizeBytes} bytes)`);
    assert.ok(sizeBytes < 350 * 1024, `Asset ${entry.path} exceeds 350KB mobile budget (${sizeBytes} bytes)`);
  }
});
