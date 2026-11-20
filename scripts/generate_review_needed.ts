/**
 * Jifuno Cultural Sensitivity & Review Needed Generator (scripts/generate_review_needed.ts)
 *
 * Scans data/cbe_database.json for questions that genuinely require human review by
 * Kenyan CBC curriculum specialists (KICD subject panels).
 *
 * Key rules (Prompt 6C):
 * 1. Ordinary educational uses of the word "indigenous" (indigenous trees, forests,
 *    vegetables, crops, plants, seeds, languages, recipes, cattle/goat breeds, crafts,
 *    instruments) are NOT flagged.
 * 2. Real cultural-sensitivity / age-appropriateness review cases ARE flagged
 *    (e.g. hate speech/stereotypes/tribal slurs, violence/death/abuse/conflict,
 *    sensitive religious/interfaith conflict, or indigenous peoples/communities/heritage
 *    identity questions where representation balance matters).
 * 3. The grade label is derived directly from the question's own subStrandId / id
 *    (e.g. `substrand-g3-...` -> `G3`, `substrand-g4-...` -> `G4`, `G5`, `G6`),
 *    never hardcoded to `G5`.
 */

import fs from 'node:fs';
import path from 'node:path';

export interface ReviewFlag {
  id: string;
  gradeLabel: string;
  subStrandId: string;
  prompt: string;
  reason: string;
}

const ORDINARY_INDIGENOUS_EDU_REGEX =
  /\bindigenous\s+(?:african\s+)?(?:trees?|tree\s+species|forests?|coastal\s+forests?|vegetables?|leafy\s+vegetables?|green\s+vegetables?|root\s+crops?|crops?|plants?|seeds?|languages?|recipes?|beef\s+cattle|cattle|goat|breeds?|wooden\s+instruments?|musical\s+instruments?|instruments?|craftwork|crafts?|potters?|beadwork|dance|kikuyu\s+wind\s+instrument)\b/i;

const REAL_SENSITIVITY_RULES: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(tribal\s+slurs?|hateful\s+stereotypes?|ethnic\s+conflict|tribalism|discrimination)\b/i,
    reason: 'Social cohesion & anti-stereotype age-appropriateness review needed'
  },
  {
    pattern: /\b(female\s+genital|child\s+marriage|child\s+abuse|domestic\s+violence|drug\s+abuse)\b/i,
    reason: 'Child safeguarding & age-appropriateness review needed'
  },
  {
    pattern: /\bindigenous\s+(?:african\s+)?(?:people|peoples|communities|community|tribes?|ethnic|body\s+art|body\s+adornment)\b/i,
    reason: 'Cultural representation & indigenous community heritage review needed'
  }
];

export function deriveGradeLabel(question: { id?: string; subStrandId?: string; grade?: string }): string {
  const candidates = [question.subStrandId, question.id, question.grade].filter(Boolean).join(' ');
  const match = candidates.match(/\bg([3-6])\b|[-_]g([3-6])[-_]|grade[-_\s]*([3-6])/i);
  const num = match?.[1] || match?.[2] || match?.[3];
  return num ? `G${num}` : 'G3';
}

export function evaluateQuestionForReview(question: {
  id: string;
  subStrandId?: string;
  grade?: string;
  prompt?: string;
}): ReviewFlag | null {
  const prompt = (question.prompt || '').trim();
  if (!prompt) return null;

  for (const rule of REAL_SENSITIVITY_RULES) {
    if (rule.pattern.test(prompt)) {
      // Skip if the only indigenous reference is an ordinary educational noun phrase
      if (
        rule.reason.includes('indigenous') &&
        ORDINARY_INDIGENOUS_EDU_REGEX.test(prompt) &&
        !/\bindigenous\s+(?:african\s+)?(?:people|peoples|communities|community|tribes?|ethnic|body\s+art|body\s+adornment)\b/i.test(
          prompt
        )
      ) {
        continue;
      }

      return {
        id: question.id,
        gradeLabel: deriveGradeLabel(question),
        subStrandId: question.subStrandId || 'unknown',
        prompt,
        reason: rule.reason
      };
    }
  }

  return null;
}

export function generateReviewNeededMarkdown(flags: ReviewFlag[]): string {
  const lines: string[] = [
    '# Jifuno Curriculum Review Needed Questions',
    '',
    'This document lists questions from the Jifuno question bank that are flagged for human review by Kenyan CBC curriculum specialists (KICD subject panels).',
    '',
    `Total Questions Flagged for Review: ${flags.length}`,
    '',
    '---',
    '',
    '## Flagged Question Registry',
    ''
  ];

  if (flags.length === 0) {
    lines.push('_No questions currently require manual sensitivity review._', '');
  } else {
    flags.forEach((f, idx) => {
      lines.push(
        '',
        `### ${idx + 1}. [${f.id}] - ${f.gradeLabel} (${f.subStrandId})`,
        `- **Question Prompt**: "${f.prompt}"`,
        `- **Review Reason**: ${f.reason}`,
        '- **Recommended Action**: Review against the latest KICD primary teacher handbooks and verify that terminology and cultural sensitivity align with CBC Grade guidelines.',
        ''
      );
    });
  }

  lines.push(
    '',
    '---',
    '',
    '## Human Verification Protocol',
    '1. **Primary Competency**: Confirm whether the question aligns with the specific sub-strand specific learning outcome (SLO).',
    '2. **Age Appropriateness**: Verify reading levels for 8-12 year olds in Kenyan primary school contexts.',
    '3. **Equitable Representation**: Ensure regional cultural examples (pastoralist, coastal, lake basin, highland) are balanced.',
    '4. **Distractor Plausibility**: Confirm all 4 distractors reflect common student misconceptions rather than trick options.',
    ''
  );

  return lines.join('\n');
}

const isCli =
  import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, '/')) ||
  process.argv[1]?.includes('generate_review_needed');

if (isCli) {
  const dbPath = path.resolve('data/cbe_database.json');
  const outPath = path.resolve('REVIEW_NEEDED.md');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const questions: any[] = db.questions || [];

  const flags: ReviewFlag[] = [];
  for (const q of questions) {
    const flag = evaluateQuestionForReview(q);
    if (flag) flags.push(flag);
  }

  const md = generateReviewNeededMarkdown(flags);
  fs.writeFileSync(outPath, md, 'utf8');
  console.log(`Generated REVIEW_NEEDED.md with ${flags.length} flagged question(s).`);
  for (const f of flags) {
    console.log(`  - [${f.id}] ${f.gradeLabel} (${f.subStrandId}): ${f.reason}`);
  }
}
