import fs from 'node:fs';
import crypto from 'node:crypto';

const FILES = [
  'public/content/packs/v1/grade-3-questions.json',
  'public/content/packs/v1/grade-4-questions.json',
  'public/content/packs/v1/grade-5-questions.json',
  'public/content/packs/v1/grade-6-questions.json',
];

function deterministicShuffle(arr, seed) {
  return arr
    .map((item, idx) => ({
      item,
      hash: crypto.createHash('sha256').update(`${seed}:${idx}`).digest('hex'),
    }))
    .sort((a, b) => a.hash.localeCompare(b.hash))
    .map((x) => x.item);
}

function sanitizeQuestion(q) {
  const safe = {
    id: q.id,
    gradeId: q.gradeId || q.grade_id,
    subStrandId: q.subStrandId || q.sub_strand_id,
    type: q.type,
    difficulty: q.difficulty,
    prompt: q.prompt,
    swahiliPrompt: q.swahiliPrompt || q.swahili_prompt,
    storyScenario: q.storyScenario || q.story_scenario,
    swahiliStoryScenario: q.swahiliStoryScenario || q.swahili_story_scenario,
    blankTemplate: q.blankTemplate || q.blank_template,
    socraticHint: q.socraticHint || q.hint,
    swahiliSocraticHint: q.swahiliSocraticHint || q.swahili_hint,
    points: q.points ?? 10,
  };

  if (Array.isArray(q.options)) {
    const cleanOpts = q.options.map((o, idx) => ({
      id: typeof o === 'string' ? `opt-${idx + 1}` : o.id || `opt-${idx + 1}`,
      text: typeof o === 'string' ? o : o.text || o.label || '',
    }));
    safe.options = q.type === 'ORDERING' ? deterministicShuffle(cleanOpts, `${q.id}:ord`) : cleanOpts;
  }

  const pairs = q.matchingPairs || q.matching_pairs || q.pairs;
  if (q.type === 'MATCHING' && Array.isArray(pairs)) {
    safe.matching_left = pairs.map((p, i) => ({
      leftId: p.leftId || p.left_id || p.id || `l-${i + 1}`,
      leftText: p.leftText || p.left_text || p.left || '',
    }));
    safe.matching_right = deterministicShuffle(
      pairs.map((p, i) => ({
        rightId: p.rightId || p.right_id || p.id || `r-${i + 1}`,
        rightText: p.rightText || p.right_text || p.right || '',
      })),
      `${q.id}:match`
    );
  }

  if (q.imageLabelData || q.metadata?.imageLabelData) {
    safe.imageLabelData = q.imageLabelData || q.metadata.imageLabelData;
  }
  if (q.readingPassage || q.metadata?.passage) {
    safe.readingPassage = q.readingPassage || q.metadata.passage;
  }
  if (q.audioSpeechPrompt) {
    safe.audioSpeechPrompt = q.audioSpeechPrompt;
  }

  for (const k of Object.keys(safe)) {
    if (safe[k] === undefined) delete safe[k];
  }
  return safe;
}

const FORBIDDEN = [
  '"correctOptionId"',
  '"correct_option_id"',
  '"correctBoolean"',
  '"correct_boolean"',
  '"fillBlankAnswers"',
  '"fill_blank_answers"',
  '"matchingPairs"',
  '"matching_pairs"',
  '"correctOrderIds"',
  '"correct_order_ids"',
  '"numericAnswer"',
  '"explanation"',
  '"swahiliExplanation"',
  '"why_wrong"',
];

for (const file of FILES) {
  if (!fs.existsSync(file)) continue;
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const list = Array.isArray(raw) ? raw : raw.questions || [];
  const sanitized = list.map(sanitizeQuestion);
  const out = Array.isArray(raw)
    ? sanitized
    : { ...raw, questions: sanitized, sanitizedVersion: 'v4-no-answer-keys' };
  const serialized = JSON.stringify(out);
  fs.writeFileSync(file, serialized, 'utf8');
  const leaks = FORBIDDEN.filter((token) => serialized.includes(token));
  console.log(`${file}: count=${sanitized.length}, sizeKB=${Math.round(serialized.length / 1024)}, leaks=${JSON.stringify(leaks)}`);
  if (leaks.length > 0) {
    process.exitCode = 1;
  }
}
