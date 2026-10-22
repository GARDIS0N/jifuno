/**
 * Jifuno Parent Gate Utility
 * COPPA & Kenya Data Protection Act Compliance Gate for protecting adult-only areas:
 * - Payment initiation & billing
 * - Child learning data deletion
 * - Modifying parent contact phone / PIN
 * 
 * Provides:
 * 1. A 3-digit word challenge in English and Kiswahili (e.g. "seven, three, two" -> "732")
 * 2. Fallback acceptance of the parent's 4-digit PIN from onboarding storage
 * 3. A 10-minute session unlock token stored safely in sessionStorage
 */

import { getOnboardingState } from '../services/onboardingStorage.js';

const STORAGE_UNLOCK_KEY = 'jifuno_parent_gate_unlocked_until';
const UNLOCK_DURATION_MS = 10 * 60 * 1000; // 10 minutes

const DIGIT_WORDS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const DIGIT_WORDS_SW = ['sifuri', 'moja', 'mbili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane', 'tisa'];

export interface ParentGateChallenge {
  digits: number[];
  numericAnswer: string;
  wordsEn: string;
  wordsSw: string;
  displayWords: string;
}

/**
 * Generates a random 3-digit challenge with word equivalents in English and Kiswahili.
 */
export function generateParentGateChallenge(language: 'en' | 'sw' = 'en'): ParentGateChallenge {
  const digits = [
    Math.floor(Math.random() * 10),
    Math.floor(Math.random() * 10),
    Math.floor(Math.random() * 10)
  ];

  const wordsEn = digits.map(d => DIGIT_WORDS_EN[d]).join(', ');
  const wordsSw = digits.map(d => DIGIT_WORDS_SW[d]).join(', ');
  const numericAnswer = digits.join('');
  const displayWords = language === 'sw' ? wordsSw : wordsEn;

  return {
    digits,
    numericAnswer,
    wordsEn,
    wordsSw,
    displayWords
  };
}

/**
 * Verifies if the user's answer matches the challenge OR the parent's stored 4-digit PIN.
 */
export function verifyParentGateAnswer(
  userInput: string,
  challenge: ParentGateChallenge
): boolean {
  if (!userInput) return false;
  const clean = userInput.replace(/[^0-9]/g, '');
  if (!clean) return false;

  // 1. Matches 3-digit challenge
  if (clean === challenge.numericAnswer) {
    return true;
  }

  // 2. Also accepts parent PIN from onboarding storage
  try {
    const onboarding = getOnboardingState();
    const storedPin = onboarding.guestProgress?.parentPin;
    if (storedPin && storedPin.length === 4 && clean === storedPin) {
      return true;
    }
  } catch (err) {
    console.warn('[ParentGate] Failed reading onboarding PIN:', err);
  }

  return false;
}

/**
 * Checks if the parent gate is currently unlocked in sessionStorage.
 */
export function isParentGateUnlocked(): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return false;
    const raw = sessionStorage.getItem(STORAGE_UNLOCK_KEY);
    if (!raw) return false;
    const expiresAt = parseInt(raw, 10);
    if (isNaN(expiresAt)) return false;
    return Date.now() < expiresAt;
  } catch (err) {
    return false;
  }
}

/**
 * Unlocks the parent gate for 10 minutes.
 */
export function unlockParentGate(durationMs: number = UNLOCK_DURATION_MS): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const expiresAt = Date.now() + durationMs;
    sessionStorage.setItem(STORAGE_UNLOCK_KEY, String(expiresAt));
  } catch (err) {
    console.warn('[ParentGate] Failed writing unlock to sessionStorage:', err);
  }
}

/**
 * Relocks the parent gate immediately.
 */
export function lockParentGate(): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(STORAGE_UNLOCK_KEY);
  } catch (err) {
    // ignore
  }
}
