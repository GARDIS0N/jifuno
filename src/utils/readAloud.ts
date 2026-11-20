import { GradeTheme, normalizeGrade } from './themeManager.js';

export type ReadAloudSpeed = 'slow' | 'normal' | 'fast';
export type ReadAloudStatus = 'idle' | 'speaking' | 'paused';
export type ReadAloudPart = 'scenario' | 'question' | 'option-0' | 'option-1' | 'option-2' | 'option-3' | null;

export const SPEED_RATES: Record<ReadAloudSpeed, number> = {
  slow: 0.78,
  normal: 0.96,
  fast: 1.15
};

export interface ReadAloudPolicy {
  autoPlay: boolean;
  showButtonOnQuestion: boolean;
  inSettings: boolean;
  defaultSpeed: ReadAloudSpeed;
}

export interface SpeakQuestionOptions {
  lessonId?: string;
  scenario?: string;
  question: string;
  options?: string[];
  lang: 'en' | 'sw';
  speed?: ReadAloudSpeed;
  fallbackAudioUrl?: string;
  onPartChange?: (part: ReadAloudPart) => void;
  onStateChange?: (state: ReadAloudStatus) => void;
  onFallbackNotice?: (message: string) => void;
}

/**
 * Grade policy for Read Aloud (Prompt 20):
 * - Grade 3: auto-plays on question load at slow speed.
 * - Grades 4 & 5: button on every question.
 * - Grade 6: moved to Settings by default.
 */
export function getReadAloudPolicy(
  grade: GradeTheme | string | null | undefined,
  grade6ReadAloudEnabled = false
): ReadAloudPolicy {
  const g = normalizeGrade(grade);
  if (g === '3') {
    return {
      autoPlay: true,
      showButtonOnQuestion: true,
      inSettings: true,
      defaultSpeed: 'slow'
    };
  }
  if (g === '4' || g === '5') {
    return {
      autoPlay: false,
      showButtonOnQuestion: true,
      inSettings: true,
      defaultSpeed: 'normal'
    };
  }
  return {
    autoPlay: false,
    showButtonOnQuestion: grade6ReadAloudEnabled,
    inSettings: true,
    defaultSpeed: 'normal'
  };
}

export function hasKiswahiliVoice(
  voices?: Array<{ lang?: string; name?: string }>
): boolean {
  const list =
    voices ??
    (typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis.getVoices()
      : []);
  return list.some(v => (v.lang || '').toLowerCase().startsWith('sw'));
}

export class ReadAloudController {
  private runToken = 0;
  private status: ReadAloudStatus = 'idle';
  private activeAudio: HTMLAudioElement | null = null;
  private onStateCb?: (s: ReadAloudStatus) => void;
  private onPartCb?: (p: ReadAloudPart) => void;

  public getStatus(): ReadAloudStatus {
    return this.status;
  }

  public stop(): void {
    this.runToken++;
    this.status = 'idle';
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio = null;
    }
    this.onPartCb?.(null);
    this.onStateCb?.('idle');
  }

  public pause(): void {
    if (this.status !== 'speaking') return;
    this.status = 'paused';
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
    this.activeAudio?.pause();
    this.onStateCb?.('paused');
  }

  public resume(): void {
    if (this.status !== 'paused') return;
    this.status = 'speaking';
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
    this.activeAudio?.play().catch(() => {});
    this.onStateCb?.('speaking');
  }

  public async cacheLessonAudio(urls: string[]): Promise<number> {
    if (typeof caches === 'undefined' || !urls.length) return 0;
    try {
      const cache = await caches.open('jifuno-lesson-audio-v1');
      let cachedCount = 0;
      for (const url of urls) {
        try {
          await cache.add(url);
          cachedCount++;
        } catch {
          // ignore unavailable asset
        }
      }
      return cachedCount;
    } catch {
      return 0;
    }
  }

  public async speakQuestionParts(opts: SpeakQuestionOptions): Promise<void> {
    this.stop();
    const myToken = this.runToken;
    this.onStateCb = opts.onStateChange;
    this.onPartCb = opts.onPartChange;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    // Check Kiswahili voice availability and surface fallback notice if needed
    if (opts.lang === 'sw' && !hasKiswahiliVoice()) {
      opts.onFallbackNotice?.(
        'Sauti ya Kiswahili haipo kwenye kifaa; pakua sauti za somo kwa matumizi ya nje ya mtandao.'
      );
      if (opts.fallbackAudioUrl && typeof Audio !== 'undefined') {
        try {
          this.status = 'speaking';
          this.onStateCb?.('speaking');
          this.onPartCb?.('question');
          const audio = new Audio(opts.fallbackAudioUrl);
          this.activeAudio = audio;
          audio.onended = () => {
            if (myToken === this.runToken) this.stop();
          };
          audio.onerror = () => {
            if (myToken === this.runToken) this.stop();
          };
          await audio.play();
          return;
        } catch {
          // fall through to TTS attempt
        }
      }
    }

    const parts: Array<{ part: ReadAloudPart; text: string }> = [];
    if (opts.scenario?.trim()) {
      parts.push({ part: 'scenario', text: opts.scenario.trim() });
    }
    parts.push({ part: 'question', text: opts.question.trim() });

    (opts.options || []).slice(0, 4).forEach((text, idx) => {
      const letter = String.fromCharCode(65 + idx);
      const optionPart = (`option-${idx}`) as ReadAloudPart;
      const prefix = opts.lang === 'sw' ? `Chaguo ${letter}:` : `Option ${letter}:`;
      parts.push({ part: optionPart, text: `${prefix} ${text}` });
    });

    const rate = SPEED_RATES[opts.speed || 'normal'];
    this.status = 'speaking';
    this.onStateCb?.('speaking');

    const speakNext = (index: number) => {
      if (myToken !== this.runToken) return;
      if (index >= parts.length) {
        this.stop();
        return;
      }

      const item = parts[index];
      this.onPartCb?.(item.part);

      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.lang = opts.lang === 'sw' ? 'sw-KE' : 'en-KE';
      utterance.onend = () => {
        if (myToken === this.runToken) {
          speakNext(index + 1);
        }
      };
      utterance.onerror = () => {
        if (myToken === this.runToken) {
          this.stop();
        }
      };

      window.speechSynthesis.speak(utterance);
    };

    speakNext(0);
  }
}

export const readAloudController = new ReadAloudController();
