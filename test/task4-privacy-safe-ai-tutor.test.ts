import assert from 'node:assert';
import {
  redactPersonalDetails,
  isExternalLlmEnabled,
  tutorEngine
} from '../server/tutorEngine.js';
import { checkRequiredServerEnv } from '../server/envCheck.js';
import { tutorChatLimiter } from '../server/rateLimiter.js';

console.log('🧪 Starting Task 4: AI Tutor Opt-In & Child Privacy Safeguards Test Suite...\n');

// 1. Redact Personal Details & Length Cap
console.log('Test 1: redactPersonalDetails sanitization & length truncation');
{
  // Test email redaction
  const emailInput = 'My parent email is parent@jifuno.ac.ke please email them';
  const emailRedacted = redactPersonalDetails(emailInput);
  assert.ok(!emailRedacted.includes('parent@jifuno.ac.ke'), 'Email address must be redacted');
  assert.ok(emailRedacted.includes('[REDACTED_EMAIL]'), 'Redaction placeholder should be present');

  // Test Kenyan phone number redaction (+254 and 07/01)
  const phoneInput1 = 'Call my mother at +254712345678 or 0722000000';
  const phoneRedacted1 = redactPersonalDetails(phoneInput1);
  assert.ok(!phoneRedacted1.includes('254712345678'), 'Kenyan +254 phone number must be redacted');
  assert.ok(!phoneRedacted1.includes('0722000000'), 'Kenyan 07 phone number must be redacted');

  // Test 7+ digit number sequences
  const numberInput = 'My registration code is 1234567890';
  const numberRedacted = redactPersonalDetails(numberInput);
  assert.ok(!numberRedacted.includes('1234567890'), '7+ digit numbers must be redacted');

  // Test 500 character truncation
  const longText = 'A'.repeat(800);
  const truncated = redactPersonalDetails(longText);
  assert.strictEqual(truncated.length, 500, 'Inputs exceeding 500 chars must be truncated to 500 chars');

  console.log('  ✓ Personal identifiers and 7+ digit numbers redacted; 500 char cap enforced');
}

// 2. External LLM Opt-in Flag
console.log('Test 2: isExternalLlmEnabled() strict opt-in evaluation');
{
  const origFlag = process.env.ENABLE_AI_TUTOR_LLM;

  delete process.env.ENABLE_AI_TUTOR_LLM;
  assert.strictEqual(isExternalLlmEnabled(), false, 'External LLM must be disabled by default');

  process.env.ENABLE_AI_TUTOR_LLM = 'false';
  assert.strictEqual(isExternalLlmEnabled(), false, 'External LLM must be disabled when flag is false');

  process.env.ENABLE_AI_TUTOR_LLM = 'true';
  assert.strictEqual(isExternalLlmEnabled(), true, 'External LLM must be enabled only when flag is strictly true');

  if (origFlag !== undefined) process.env.ENABLE_AI_TUTOR_LLM = origFlag;
  else delete process.env.ENABLE_AI_TUTOR_LLM;

  console.log('  ✓ External LLM strictly disabled by default (COPPA & under-18 API compliance)');
}

// 3. Default Socratic Engine Execution & Source Attribution
console.log('Test 3: Local Socratic Engine fallback & source tagging');
(async () => {
  const origFlag = process.env.ENABLE_AI_TUTOR_LLM;
  delete process.env.ENABLE_AI_TUTOR_LLM;

  const result = await tutorEngine.askTutor('How do fractions work with chapatis?', {
    studentName: 'Amina',
    gradeName: 'Grade 4'
  });

  assert.strictEqual(result.source, 'LOCAL_SOCRATIC_ENGINE', 'Default source must be LOCAL_SOCRATIC_ENGINE');
  assert.ok(result.response.toLowerCase().includes('chapati'), 'Local Socratic engine must explain using chapatis');

  if (origFlag !== undefined) process.env.ENABLE_AI_TUTOR_LLM = origFlag;

  console.log('  ✓ Built-in Socratic engine delivers Kenyan CBC analogies with true source labeling');
})().then(() => {
  // 4. GEMINI_API_KEY optional when flag is off
  console.log('Test 4: envCheck treats GEMINI_API_KEY as optional when ENABLE_AI_TUTOR_LLM is off');
  {
    const origFlag = process.env.ENABLE_AI_TUTOR_LLM;
    const origKey = process.env.GEMINI_API_KEY;

    delete process.env.ENABLE_AI_TUTOR_LLM;
    delete process.env.GEMINI_API_KEY;

    const envResult = checkRequiredServerEnv();
    assert.ok(
      !envResult.missingRequired.includes('GEMINI_API_KEY'),
      'GEMINI_API_KEY must NOT be required when ENABLE_AI_TUTOR_LLM is off'
    );

    process.env.ENABLE_AI_TUTOR_LLM = 'true';
    const envResultRequired = checkRequiredServerEnv();
    assert.ok(
      envResultRequired.missingRequired.includes('GEMINI_API_KEY'),
      'GEMINI_API_KEY must be required when ENABLE_AI_TUTOR_LLM=true'
    );

    if (origFlag !== undefined) process.env.ENABLE_AI_TUTOR_LLM = origFlag;
    else delete process.env.ENABLE_AI_TUTOR_LLM;
    if (origKey !== undefined) process.env.GEMINI_API_KEY = origKey;
    else delete process.env.GEMINI_API_KEY;

    console.log('  ✓ GEMINI_API_KEY requirement conditionally tied to ENABLE_AI_TUTOR_LLM');
  }

  // 5. Rate Limiter Definition
  console.log('Test 5: tutorChatLimiter existence and rate limit safety');
  {
    assert.ok(typeof tutorChatLimiter === 'function', 'tutorChatLimiter must be an express middleware function');
    console.log('  ✓ tutorChatLimiter middleware successfully verified');
  }

  console.log('\n🎉 All Task 4 AI Tutor child privacy safeguards verified!\n');
});
