/**
 * Child-safe nickname validation & curated suggestions (Prompt 6).
 * Prevents learners from accidentally typing full names, phone numbers,
 * email addresses, or blocked/inappropriate words during onboarding.
 */

export const FRIENDLY_NICKNAMES: readonly string[] = [
  'Simba',
  'Nyota',
  'Kipepeo',
  'Taji',
  'Mwezi',
  'Malkia',
  'Jua',
  'Safi'
];

// Lowercase whole-word block list (child safety filter)
const BLOCKED_WORDS = new Set([
  'admin',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'damn',
  'crap',
  'dick',
  'pussy',
  'slut',
  'whore',
  'idiot',
  'stupid',
  'dumb',
  'loser',
  'hate',
  'kill',
  'murder',
  'drug',
  'sex',
  'porn',
  'nude',
  'mjinga',
  'pumbavu',
  'malaya',
  'shenzi',
  'matako',
  'tombwa'
]);

export type NicknameRejectReason =
  | 'empty'
  | 'too_long'
  | 'email'
  | 'phone'
  | 'full_name'
  | 'blocked';

export interface NicknameValidationResult {
  valid: boolean;
  cleaned: string;
  reason?: NicknameRejectReason;
}

export function validateChildNickname(raw: string): NicknameValidationResult {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (!collapsed) {
    return { valid: false, cleaned: '', reason: 'empty' };
  }

  if (collapsed.length > 16) {
    return { valid: false, cleaned: collapsed, reason: 'too_long' };
  }

  // Reject anything that looks like an email address
  if (
    collapsed.includes('@') ||
    /[a-z0-9._%+-]+\.[a-z]{2,}/i.test(collapsed)
  ) {
    return { valid: false, cleaned: collapsed, reason: 'email' };
  }

  // Reject anything that looks like a phone number (6+ digits or +254 / 07xx / 01xx patterns)
  const digitsOnly = collapsed.replace(/\D/g, '');
  if (
    digitsOnly.length >= 6 ||
    /^(?:\+?254|0[17])\d*/.test(collapsed.replace(/[\s-]/g, ''))
  ) {
    return { valid: false, cleaned: collapsed, reason: 'phone' };
  }

  // Check every token against the block list
  const words = collapsed.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  for (const w of words) {
    if (BLOCKED_WORDS.has(w)) {
      return { valid: false, cleaned: collapsed, reason: 'blocked' };
    }
  }

  // Reject two or more alphabetic words that look like a full name ("Amina Kiprono", "john doe")
  const alphaTokens = collapsed.split(' ').filter(tok => /^[a-zA-Z]{2,}$/.test(tok));
  if (alphaTokens.length >= 2) {
    return { valid: false, cleaned: collapsed, reason: 'full_name' };
  }

  return { valid: true, cleaned: collapsed };
}

export function getNicknameErrorMessage(
  reason: NicknameRejectReason | undefined,
  language: 'en' | 'sw' = 'en'
): string {
  if (language === 'sw') {
    switch (reason) {
      case 'email':
        return 'Tafadhali usiweke barua pepe. Tumia jina fupi la utani tu.';
      case 'phone':
        return 'Tafadhali usiweke nambari ya simu. Chagua jina fupi la utani.';
      case 'full_name':
        return 'Weka jina moja fupi la utani tu, si majina yako yote.';
      case 'blocked':
        return 'Tafadhali chagua jina la utani lenye heshima na urafiki.';
      case 'too_long':
        return 'Jina la utani liwe fupi (herufi 16 au chini).';
      default:
        return 'Chagua au andika jina fupi la utani.';
    }
  }

  switch (reason) {
    case 'email':
      return 'Do not type an email address. Pick a fun nickname instead!';
    case 'phone':
      return 'Do not type a phone number. Pick a short nickname instead!';
    case 'full_name':
      return 'Use just one short nickname (not your full name) to stay safe!';
    case 'blocked':
      return 'Let us pick a kind and friendly nickname!';
    case 'too_long':
      return 'Keep your nickname short (16 letters or fewer).';
    default:
      return 'Pick or type a short nickname to continue.';
  }
}
