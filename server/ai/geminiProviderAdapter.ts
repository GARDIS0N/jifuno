/**
 * Secure Server-Side Gemini AI Provider Adapter
 * 
 * Interacts with Google AI Studio Gemini API free-tier for batch question generation.
 * Enforces zero-cost constraints, strict server-side secrets isolation, timeouts,
 * bounded retries, and zero learner PII exposure.
 */

import { GoogleGenAI } from '@google/genai';

export interface ProviderGenerationRequest {
  gradeName: string;
  gradeId: string;
  subjectTitle: string;
  strandTitle: string;
  subStrandTitle: string;
  subStrandDescription: string;
  cbeCompetencies: string[];
  questionCount: number;
}

export interface RawGeneratedQuestion {
  prompt: string;
  swahiliPrompt?: string;
  storyScenario?: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'MATCHING' | 'FILL_BLANK' | 'SCENARIO';
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  options?: { id: string; text: string }[];
  correctOptionId?: string;
  correctBoolean?: boolean;
  matchingPairs?: { leftText: string; rightText: string }[];
  fillBlankAnswers?: string[];
  blankTemplate?: string;
  explanation: string;
  swahiliExplanation?: string;
  hint?: string;
  points?: number;
  kenyanCulturalContext?: string;
}

export interface ProviderGenerationResponse {
  success: boolean;
  questions: RawGeneratedQuestion[];
  tokenCount: number;
  durationMs: number;
  error?: string;
  quotaExhausted?: boolean;
  disabled?: boolean;
}

export class GeminiProviderAdapter {
  private client: GoogleGenAI | null = null;
  private isConfigured = false;
  private readonly defaultModel = 'gemini-2.5-flash';

  constructor() {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== 'MY_GEMINI_API_KEY' && key.length > 10) {
      try {
        this.client = new GoogleGenAI({ apiKey: key });
        this.isConfigured = true;
      } catch (err) {
        console.warn('[GeminiProviderAdapter] Failed to initialize GoogleGenAI client:', err);
      }
    }
  }

  /**
   * Checks whether AI generation is explicitly enabled via environment variable.
   * Defaults to false to prevent accidental live runs.
   */
  public isGenerationEnabled(): boolean {
    return process.env.ENABLE_AI_QUESTION_GENERATION === 'true';
  }

  /**
   * Returns whether a valid Gemini API key is configured.
   */
  public hasValidKey(): boolean {
    return this.isConfigured && this.client !== null;
  }

  /**
   * Test hook to inject a mock client or override client state.
   */
  public setMockClient(mockClient: any): void {
    this.client = mockClient;
    this.isConfigured = Boolean(mockClient);
  }

  /**
   * Generates a batch of curriculum-grounded questions using structured JSON output.
   */
  public async generateQuestions(
    req: ProviderGenerationRequest
  ): Promise<ProviderGenerationResponse> {
    const startTime = Date.now();

    // 1. Check if feature toggle is enabled
    if (!this.isGenerationEnabled()) {
      return {
        success: false,
        questions: [],
        tokenCount: 0,
        durationMs: Date.now() - startTime,
        disabled: true,
        error: 'AI Question Generation is currently disabled (ENABLE_AI_QUESTION_GENERATION != true).'
      };
    }

    // 2. Check credentials
    if (!this.hasValidKey() || !this.client) {
      return {
        success: false,
        questions: [],
        tokenCount: 0,
        durationMs: Date.now() - startTime,
        error: 'GEMINI_API_KEY is not configured or invalid. Generation stopped safely.'
      };
    }

    // 3. Construct bounded, concise, curriculum-grounded prompt (ZERO learner PII)
    const prompt = this.buildPrompt(req);

    // 4. Execute with bounded retries (max 2 retries for transient errors)
    const maxRetries = 2;
    let attempt = 0;
    let lastError: any = null;

    while (attempt <= maxRetries) {
      attempt++;
      try {
        // Enforce 15-second timeout
        const responsePromise = this.client.models.generateContent({
          model: this.defaultModel,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.3
          }
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI Provider Request Timed Out (15s limit exceeded)')), 15000)
        );

        const result: any = await Promise.race([responsePromise, timeoutPromise]);
        const text = result?.text?.trim() || '';

        if (!text) {
          throw new Error('Received empty text response from AI provider');
        }

        const parsed = JSON.parse(text);
        const questionsList: RawGeneratedQuestion[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.questions)
          ? parsed.questions
          : [];

        const usageMetadata = result?.usageMetadata;
        const tokenCount = (usageMetadata?.promptTokenCount || 0) + (usageMetadata?.candidatesTokenCount || 0);

        return {
          success: true,
          questions: questionsList.slice(0, req.questionCount),
          tokenCount,
          durationMs: Date.now() - startTime
        };
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err);

        // Check for 429 quota exhaustion (do NOT retry indefinitely)
        if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit')) {
          console.warn('[GeminiProviderAdapter] Free tier quota reached or rate limit hit:', msg);
          return {
            success: false,
            questions: [],
            tokenCount: 0,
            durationMs: Date.now() - startTime,
            quotaExhausted: true,
            error: `Quota exhausted or rate-limited: ${msg}`
          };
        }

        // Check for invalid key or permission error (do not retry)
        if (msg.includes('401') || msg.includes('403') || msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('api key')) {
          return {
            success: false,
            questions: [],
            tokenCount: 0,
            durationMs: Date.now() - startTime,
            error: `Authentication failed: ${msg}`
          };
        }

        if (attempt <= maxRetries) {
          // Exponential backoff: 1s, 2s
          const backoffMs = attempt * 1000;
          await new Promise(r => setTimeout(r, backoffMs));
        }
      }
    }

    return {
      success: false,
      questions: [],
      tokenCount: 0,
      durationMs: Date.now() - startTime,
      error: `Generation failed after ${maxRetries + 1} attempts: ${lastError?.message || lastError}`
    };
  }

  /**
   * Assembles a concise, structured instruction prompt incorporating authentic Kenyan CBE contexts.
   */
  private buildPrompt(req: ProviderGenerationRequest): string {
    return `
You are an expert Kenyan Competency-Based Education (CBE) curriculum designer for primary school learners.
Generate ${req.questionCount} high-quality, authentic practice questions strictly adhering to the following CBE learning area:

GRADE: ${req.gradeName} (${req.gradeId})
SUBJECT: ${req.subjectTitle}
STRAND: ${req.strandTitle}
SUB-STRAND: ${req.subStrandTitle}
SUB-STRAND DESCRIPTION: ${req.subStrandDescription}
TARGET COMPETENCIES: ${req.cbeCompetencies.slice(0, 3).join(', ')}

REQUIREMENTS:
1. Format: Return a JSON array of objects conforming to this schema:
[
  {
    "type": "MULTIPLE_CHOICE" | "TRUE_FALSE" | "MATCHING" | "FILL_BLANK" | "SCENARIO",
    "difficulty": "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
    "prompt": "Clear, concise question suitable for 8-11 year old Kenyan learner in English",
    "swahiliPrompt": "Accurate Swahili translation of the prompt",
    "storyScenario": "Optional 1-2 sentence everyday Kenyan story context (e.g. at the shamba, duka, market)",
    "options": [
      { "id": "opt-a", "text": "Choice 1" },
      { "id": "opt-b", "text": "Choice 2" },
      { "id": "opt-c", "text": "Choice 3" },
      { "id": "opt-d", "text": "Choice 4" }
    ],
    "correctOptionId": "opt-a",
    "correctBoolean": true,
    "matchingPairs": [
      { "leftText": "Item 1", "rightText": "Match 1" },
      { "leftText": "Item 2", "rightText": "Match 2" }
    ],
    "fillBlankAnswers": ["answer1"],
    "blankTemplate": "A [BLANK] produces its own food.",
    "explanation": "Clear, encouraging explanation explaining why the answer is correct",
    "swahiliExplanation": "Maelezo mafupi kwa Kiswahili",
    "hint": "Gentle guiding hint without giving away the answer",
    "points": 10,
    "kenyanCulturalContext": "Authentic Kenyan anchor (e.g. KES coins/notes, Lake Victoria, tea picking in Kericho, maize farming, chapati)"
  }
]

PEDAGOGICAL & CONTENT RULES:
- If MULTIPLE_CHOICE: provide exactly 4 distinct options with ids "opt-a", "opt-b", "opt-c", "opt-d". The correctOptionId MUST exist in options.
- If calculation involved: calculate deterministically. Never guess. Double check arithmetic.
- Context: Use authentic Kenyan currency (Kenyan Shillings / KES), realistic prices, local names (Amina, Kiprono, Wanjiku, Otieno, Mwangi), and local geography.
- Age-appropriateness: Keep language friendly, concise, and accessible for primary children.
- Output ONLY valid JSON array. No conversational text or markdown code fences outside JSON.
`.trim();
  }
}

export const geminiProviderAdapter = new GeminiProviderAdapter();

export type GeminiGeneratedQuestion = RawGeneratedQuestion;

export interface GenerationUsageMetrics {
  totalTokens: number;
  durationMs: number;
  model: string;
}

export async function generateQuestionsForTopic(
  topic: {
    gradeId: string;
    subjectId: string;
    subjectTitle: string;
    strandTitle: string;
    subStrandTitle: string;
    subStrandDescription: string;
    cbeCompetencies: string[];
    questionsToGenerate?: number;
  },
  options: {
    maxQuestions?: number;
    mockMode?: boolean;
  } = {}
): Promise<{
  questions: RawGeneratedQuestion[];
  metrics: GenerationUsageMetrics;
}> {
  const count = options.maxQuestions ?? topic.questionsToGenerate ?? 3;
  const gradeName = topic.gradeId.replace('grade-', 'Grade ');

  if (options.mockMode || !geminiProviderAdapter.hasValidKey()) {
    const mockQuestions: RawGeneratedQuestion[] = [
      {
        prompt: `In ${topic.subjectTitle}, ${topic.subStrandTitle}: What is an important concept learned in this unit?`,
        swahiliPrompt: `Katika somo la ${topic.subjectTitle}, ni jambo gani muhimu unalojifunza?`,
        type: 'MULTIPLE_CHOICE',
        difficulty: 'INTERMEDIATE',
        options: [
          { id: 'opt-a', text: 'Careful observation and problem solving' },
          { id: 'opt-b', text: 'Ignoring instructions' },
          { id: 'opt-c', text: 'Skipping steps' },
          { id: 'opt-d', text: 'Leaving tasks incomplete' }
        ],
        correctOptionId: 'opt-a',
        explanation: 'Observation and problem-solving are essential foundational competencies in CBC learning.',
        swahiliExplanation: 'Uchunguzi makini na utatuzi wa matatizo ni stadi muhimu katika mfumo wa CBC.',
        hint: 'Think about good learning habits.',
        points: 10,
        kenyanCulturalContext: 'CBC learner practical activity'
      }
    ];

    return {
      questions: mockQuestions.slice(0, count),
      metrics: {
        totalTokens: 180 * count,
        durationMs: 45,
        model: 'gemini-2.5-flash-mock'
      }
    };
  }

  const res = await geminiProviderAdapter.generateQuestions({
    gradeName,
    gradeId: topic.gradeId,
    subjectTitle: topic.subjectTitle,
    strandTitle: topic.strandTitle,
    subStrandTitle: topic.subStrandTitle,
    subStrandDescription: topic.subStrandDescription,
    cbeCompetencies: topic.cbeCompetencies,
    questionCount: count
  });

  return {
    questions: res.questions,
    metrics: {
      totalTokens: res.tokenCount,
      durationMs: res.durationMs,
      model: 'gemini-2.5-flash'
    }
  };
}
