/**
 * Generates versioned static question bank JSON packs on the CDN / public directory.
 * Avoids per-lesson API round trips over patchy mobile data.
 */

import fs from 'fs';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'cbe_database.json');
const PACKS_DIR = path.join(process.cwd(), 'public', 'content', 'packs', 'v1');

export function generateQuestionPacks() {
  console.log('Generating versioned static question packs (v1)...');

  if (!fs.existsSync(PACKS_DIR)) {
    fs.mkdirSync(PACKS_DIR, { recursive: true });
  }

  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const db = JSON.parse(raw);

  const questions: any[] = db.questions || [];
  const lessons: any[] = db.lessons || [];
  const subStrands: any[] = db.subStrands || [];
  const strands: any[] = db.strands || [];
  const learningAreas: any[] = db.learningAreas || [];

  // Map subStrandId -> gradeId
  const subStrandToGrade = new Map<string, string>();
  for (const ss of subStrands) {
    const strand = strands.find((s: any) => s.id === ss.strandId);
    const la = learningAreas.find((l: any) => l.id === strand?.learningAreaId);
    if (la?.gradeId) {
      subStrandToGrade.set(ss.id, la.gradeId);
    }
  }

  // Also map lessonId question mappings
  const lessonToGrade = new Map<string, string>();
  for (const l of lessons) {
    const g = subStrandToGrade.get(l.subStrandId) || 'grade-4';
    lessonToGrade.set(l.id, g);
  }

  const gradePacks: Record<string, any[]> = {
    'grade-3': [],
    'grade-4': [],
    'grade-5': [],
    'grade-6': []
  };

  for (const q of questions) {
    let grade = subStrandToGrade.get(q.subStrandId);
    if (!grade) {
      // Find lesson containing this question
      const containingLesson = lessons.find((l: any) => l.questionIds?.includes(q.id));
      if (containingLesson) {
        grade = lessonToGrade.get(containingLesson.id);
      }
    }

    if (!grade || !gradePacks[grade]) {
      grade = 'grade-4'; // Default to grade-4 CBC baseline
    }

    gradePacks[grade].push(q);
  }

  for (const [gradeId, qs] of Object.entries(gradePacks)) {
    const filePath = path.join(PACKS_DIR, `${gradeId}-questions.json`);
    fs.writeFileSync(filePath, JSON.stringify({
      version: '1.0.0',
      gradeId,
      totalQuestions: qs.length,
      generatedAt: new Date().toISOString(),
      questions: qs
    }, null, 2));
    console.log(`- Created ${gradeId}-questions.json (${qs.length} questions)`);
  }

  // Master manifest
  const manifestPath = path.join(PACKS_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify({
    version: '1.0.0',
    grades: Object.keys(gradePacks),
    totalPacks: Object.keys(gradePacks).length,
    generatedAt: new Date().toISOString()
  }, null, 2));

  console.log('🎉 Static question packs created successfully!\n');
}

if (process.argv[1]?.endsWith('generate_question_packs.ts')) {
  generateQuestionPacks();
}
