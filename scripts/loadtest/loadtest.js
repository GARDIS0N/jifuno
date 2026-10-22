import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

/**
 * Jifuno Scalability & Load Test Script (k6)
 * Simulates 1,000 concurrent primary school learners on low-end connections.
 *
 * User Journey:
 * 1. Learner session check / Auth resolution
 * 2. Fetch curriculum structure & learning areas
 * 3. Fetch CDN-versioned question pack for Grade 4
 * 4. Submit question attempt answer check
 * 5. Pondering / think-time pause (1-3s)
 */

export const errorRate = new Rate('jifuno_error_rate');
export const lessonFetchLatency = new Trend('jifuno_lesson_fetch_latency');
export const answerCheckLatency = new Trend('jifuno_answer_check_latency');
export const completedLearnerFlows = new Counter('jifuno_completed_flows');

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '30s', target: 200 },   // Ramp up to 200 learners
    { duration: '1m', target: 500 },    // Ramp up to 500 learners
    { duration: '2m', target: 1000 },   // Peak at 1,000 concurrent learners
    { duration: '2m', target: 1000 },   // Sustain 1,000 learners
    { duration: '30s', target: 0 },     // Ramp down gracefully
  ],
  thresholds: {
    // 95% of requests must complete under 500ms, 99% under 1500ms
    http_req_duration: ['p(95)<500', 'p(99)<1500'],
    // Overall HTTP errors must remain strictly below 1%
    http_req_failed: ['rate<0.01'],
    jifuno_error_rate: ['rate<0.01'],
  },
};

export default function () {
  const learnerId = `learner-vu-${__VU}-${__ITER}`;
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'x-learner-id': learnerId,
      'User-Agent': 'k6-load-test/1.0 (Android 11; TECNO Spark 7)',
    },
  };

  // 1. Session resolution
  const authRes = http.get(`${BASE_URL}/api/auth/me`, params);
  const authSuccess = check(authRes, {
    'auth/me returns 200': (r) => r.status === 200,
  });
  errorRate.add(!authSuccess);

  // 2. Fetch Curriculum Grades
  const gradesRes = http.get(`${BASE_URL}/api/curriculum/grades`, params);
  const gradesSuccess = check(gradesRes, {
    'curriculum/grades returns 200': (r) => r.status === 200,
  });
  errorRate.add(!gradesSuccess);

  // 3. Fetch CDN Versioned Question Pack (Grade 4)
  const packStart = Date.now();
  const packRes = http.get(`${BASE_URL}/content/packs/v1/grade-4-questions.json`, params);
  lessonFetchLatency.add(Date.now() - packStart);
  const packSuccess = check(packRes, {
    'grade pack returns 200 or 304': (r) => r.status === 200 || r.status === 304,
  });
  errorRate.add(!packSuccess);

  // 4. Submit Answer Check (e.g. Baraka at Kongowea Market question)
  const answerPayload = JSON.stringify({
    questionId: 'q-curr-01',
    userAnswer: 'opt-2',
    questionType: 'MULTIPLE_CHOICE',
    learnerId: learnerId,
    lessonId: 'lesson-curr-market',
    timeSpentMs: 3800,
  });

  const checkStart = Date.now();
  const answerRes = http.post(`${BASE_URL}/api/learning/check-answer`, answerPayload, params);
  answerCheckLatency.add(Date.now() - checkStart);
  const answerSuccess = check(answerRes, {
    'check-answer returns 200': (r) => r.status === 200,
    'answer response has evaluation': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.isCorrect !== undefined || body.success !== undefined;
      } catch (_) {
        return false;
      }
    },
  });
  errorRate.add(!answerSuccess);

  if (authSuccess && gradesSuccess && packSuccess && answerSuccess) {
    completedLearnerFlows.add(1);
  }

  // Realistic learner pause between lessons (1 to 2.5 seconds)
  sleep(1 + Math.random() * 1.5);
}
