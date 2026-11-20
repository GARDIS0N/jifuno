import assert from 'node:assert/strict';
import { evaluateAnswer, getCorrectOptionId } from '../src/utils/answerValidation.js';
import { Question } from '../src/types/cbe.js';

console.log('--- Running True/False & Option Feedback Unit Tests ---');

// 1. TRUE_FALSE question with correctBoolean = true
const tfTrueQuestion: Question = {
  id: 'q-tf-true-001',
  subStrandId: 'substrand-g3-math-numbers',
  type: 'TRUE_FALSE',
  difficulty: 1,
  prompt: 'True or False: 150 + 50 = 200',
  options: [
    { id: 'opt-true', text: 'True' },
    { id: 'opt-false', text: 'False' }
  ],
  correctBoolean: true,
  explanation: '150 plus 50 equals 200.',
  socraticHint: 'Add the tens together.'
};

assert.equal(getCorrectOptionId(tfTrueQuestion), 'opt-true', 'TRUE_FALSE with correctBoolean=true must return opt-true');
assert.equal(evaluateAnswer(tfTrueQuestion, 'opt-true'), true, 'evaluateAnswer(tfTrueQuestion, opt-true) must be true');
assert.equal(evaluateAnswer(tfTrueQuestion, 'opt-false'), false, 'evaluateAnswer(tfTrueQuestion, opt-false) must be false');
console.log('✅ Case 1 passed: TRUE_FALSE with correctBoolean=true');

// 2. TRUE_FALSE question with correctBoolean = false
const tfFalseQuestion: Question = {
  id: 'q-tf-false-002',
  subStrandId: 'substrand-g3-math-numbers',
  type: 'TRUE_FALSE',
  difficulty: 1,
  prompt: 'True or False: 100 + 20 = 150',
  options: [
    { id: 'opt-true', text: 'True' },
    { id: 'opt-false', text: 'False' }
  ],
  correctBoolean: false,
  explanation: '100 plus 20 equals 120, not 150.',
  socraticHint: 'Add 20 to 100.'
};

assert.equal(getCorrectOptionId(tfFalseQuestion), 'opt-false', 'TRUE_FALSE with correctBoolean=false must return opt-false');
assert.equal(evaluateAnswer(tfFalseQuestion, 'opt-false'), true, 'evaluateAnswer(tfFalseQuestion, opt-false) must be true');
assert.equal(evaluateAnswer(tfFalseQuestion, 'opt-true'), false, 'evaluateAnswer(tfFalseQuestion, opt-true) must be false');
console.log('✅ Case 2 passed: TRUE_FALSE with correctBoolean=false');

// 3. MULTIPLE_CHOICE question
const mcqQuestion: Question = {
  id: 'q-mcq-003',
  subStrandId: 'substrand-g4-math-numbers',
  type: 'MULTIPLE_CHOICE',
  difficulty: 1,
  prompt: 'What is 320 + 140?',
  options: [
    { id: 'opt-1', text: '440' },
    { id: 'opt-2', text: '460' },
    { id: 'opt-3', text: '480' },
    { id: 'opt-4', text: '500' }
  ],
  correctOptionId: 'opt-2',
  explanation: '320 + 140 = 460.',
  socraticHint: 'Add hundreds, then tens.'
};

assert.equal(getCorrectOptionId(mcqQuestion), 'opt-2', 'MULTIPLE_CHOICE must return question.correctOptionId');
assert.equal(evaluateAnswer(mcqQuestion, 'opt-2'), true, 'evaluateAnswer(mcqQuestion, opt-2) must be true');
assert.equal(evaluateAnswer(mcqQuestion, 'opt-1'), false, 'evaluateAnswer(mcqQuestion, opt-1) must be false');
console.log('✅ Case 3 passed: MULTIPLE_CHOICE question');

console.log('🎉 All True/False feedback tests passed!');
