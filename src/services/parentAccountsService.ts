import { BuddyAccessory, BuddyCharacter, getBuddyForGrade } from '../components/mascot/Buddy.js';
import { LEGAL_VERSION } from '../content/legal/constants.js';

export type ParentSignInMethod = 'phone_otp' | 'email_magic_link' | 'google';

export interface ManagedChildProfile {
  id: string;
  nickname: string;
  gradeId: string;
  buddyId: BuddyCharacter;
  buddyAccessory: BuddyAccessory;
  createdAt: string;
}

export interface ParentConsentRecord {
  version: string;
  parentMethod: ParentSignInMethod;
  consentedAt: string;
}

export interface ParentAuthProvider {
  signInWithPhoneOtp(phone: string, otpCode?: string): Promise<{ ok: boolean; message: string }>;
  signInWithEmailMagicLink(email: string): Promise<{ ok: boolean; message: string }>;
  signInWithGoogle(): Promise<{ ok: boolean; message: string }>;
}

const CHILDREN_STORAGE_KEY = 'jifuno_parent_managed_children';
const ACTIVE_CHILD_STORAGE_KEY = 'jifuno_parent_active_child_id';
const CONSENT_STORAGE_KEY = 'jifuno_parent_consent_record';

const memoryMap = new Map<string, string>();
function getStoreItem(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch {
    // fallback
  }
  return memoryMap.get(key) || null;
}

function setStoreItem(key: string, value: string): void {
  memoryMap.set(key, value);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

/**
 * Clean mock/swappable auth provider ready to back onto Supabase Auth OTP/Magic Link/OAuth.
 */
export const mockParentAuthProvider: ParentAuthProvider = {
  async signInWithPhoneOtp(phone: string) {
    const clean = phone.replace(/\s+/g, '');
    if (clean.length < 9) {
      return { ok: false, message: 'Enter a valid Kenyan phone number.' };
    }
    return { ok: true, message: 'Verification code ready.' };
  },
  async signInWithEmailMagicLink(email: string) {
    if (!email.includes('@')) {
      return { ok: false, message: 'Enter a valid parent email address.' };
    }
    return { ok: true, message: 'Magic sign-in link sent to parent email.' };
  },
  async signInWithGoogle() {
    return { ok: true, message: 'Google parent sign-in ready.' };
  }
};

export function getManagedChildProfiles(): ManagedChildProfile[] {
  const raw = getStoreItem(CHILDREN_STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as ManagedChildProfile[];
  } catch {
    return [];
  }
}

/**
 * Adds a child profile under a parent account.
 * Privacy rule: NEVER stores phone numbers or emails on child records.
 */
export function addChildProfile(input: {
  nickname: string;
  gradeId: string;
  buddyAccessory?: BuddyAccessory;
}): ManagedChildProfile {
  const cleanNickname = input.nickname.trim().slice(0, 24) || 'Learner';
  const gradeId = input.gradeId || 'grade-3';
  const buddyId = getBuddyForGrade(gradeId);
  const profile: ManagedChildProfile = {
    id: `child-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nickname: cleanNickname,
    gradeId,
    buddyId,
    buddyAccessory: input.buddyAccessory || 'none',
    createdAt: new Date().toISOString()
  };

  const existing = getManagedChildProfiles();
  const next = [...existing, profile];
  setStoreItem(CHILDREN_STORAGE_KEY, JSON.stringify(next));
  if (!getStoreItem(ACTIVE_CHILD_STORAGE_KEY)) {
    setStoreItem(ACTIVE_CHILD_STORAGE_KEY, profile.id);
  }
  return profile;
}

export function switchActiveChildProfile(childId: string): ManagedChildProfile | null {
  const all = getManagedChildProfiles();
  const found = all.find(c => c.id === childId) || null;
  if (found) {
    setStoreItem(ACTIVE_CHILD_STORAGE_KEY, found.id);
  }
  return found;
}

export function getActiveChildProfile(): ManagedChildProfile | null {
  const all = getManagedChildProfiles();
  if (all.length === 0) return null;
  const activeId = getStoreItem(ACTIVE_CHILD_STORAGE_KEY);
  return all.find(c => c.id === activeId) || all[0];
}

export function removeChildProfile(childId: string): ManagedChildProfile[] {
  const next = getManagedChildProfiles().filter(c => c.id !== childId);
  setStoreItem(CHILDREN_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function recordParentConsent(input: {
  version?: string;
  parentMethod: ParentSignInMethod;
}): ParentConsentRecord {
  const rec: ParentConsentRecord = {
    version: input.version || LEGAL_VERSION,
    parentMethod: input.parentMethod,
    consentedAt: new Date().toISOString()
  };
  setStoreItem(CONSENT_STORAGE_KEY, JSON.stringify(rec));
  return rec;
}

export function getRecordedParentConsent(): ParentConsentRecord | null {
  const raw = getStoreItem(CONSENT_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ParentConsentRecord;
  } catch {
    return null;
  }
}

/**
 * Guest learners should see a gentle reminder for a parent to sign in after day 3 (>= 72 hours).
 */
export function shouldShowGuestDay3Reminder(
  firstSessionIso: string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!firstSessionIso) return false;
  const startMs = Date.parse(firstSessionIso);
  if (!Number.isFinite(startMs)) return false;
  const elapsedDays = (now.getTime() - startMs) / 86_400_000;
  return elapsedDays >= 3;
}
