export const LEGAL_VERSION = '2026-10-22';
export const LAST_UPDATED_DATE = '22 October 2026';

function getEnv(key: string): string | undefined {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env[key]) {
      return (import.meta as any).env[key];
    }
  } catch (_) {}
  return undefined;
}

export function getLegalEntityName(): string {
  const val = getEnv('VITE_LEGAL_ENTITY_NAME') || getEnv('LEGAL_ENTITY_NAME');
  if (val && val.trim()) return val.trim();
  const isProd = getEnv('NODE_ENV') === 'production';
  return isProd ? 'Jifuno Learning Ltd. (Registration in progress)' : 'Jifuno Learning Ltd.';
}

export function getLegalContactEmail(): string {
  const val = getEnv('VITE_LEGAL_CONTACT_EMAIL') || getEnv('LEGAL_CONTACT_EMAIL');
  if (val && val.trim()) return val.trim();
  const isProd = getEnv('NODE_ENV') === 'production';
  return isProd ? 'privacy@jifuno.ac.ke' : 'privacy@jifuno.ac.ke';
}

export function getLegalAddress(): string {
  const val = getEnv('VITE_LEGAL_ADDRESS') || getEnv('LEGAL_ADDRESS');
  if (val && val.trim()) return val.trim();
  const isProd = getEnv('NODE_ENV') === 'production';
  return isProd ? 'Nairobi, Kenya' : 'P.O. Box 00100 Nairobi, Kenya';
}

export function getOdpcRegistrationNumber(): string {
  const val = getEnv('VITE_ODPC_REGISTRATION_NUMBER') || getEnv('ODPC_REGISTRATION_NUMBER');
  if (val && val.trim()) return val.trim();
  const isProd = getEnv('NODE_ENV') === 'production';
  return isProd ? 'ODPC/CR/PENDING (Filing in progress)' : 'ODPC/CR/PENDING';
}

/**
 * Checks whether all legal identity environment variables are set without TODOs or placeholders.
 */
export function isLegalIdentityComplete(): boolean {
  const entity = getEnv('VITE_LEGAL_ENTITY_NAME') || getEnv('LEGAL_ENTITY_NAME');
  const email = getEnv('VITE_LEGAL_CONTACT_EMAIL') || getEnv('LEGAL_CONTACT_EMAIL');
  const address = getEnv('VITE_LEGAL_ADDRESS') || getEnv('LEGAL_ADDRESS');
  const odpc = getEnv('VITE_ODPC_REGISTRATION_NUMBER') || getEnv('ODPC_REGISTRATION_NUMBER');

  if (!entity || !email || !address || !odpc) return false;
  const combined = `${entity} ${email} ${address} ${odpc}`.toUpperCase();
  return (
    !combined.includes('TODO') &&
    !combined.includes('PLACEHOLDER') &&
    !combined.includes('XXXXX') &&
    !combined.includes('PENDING') &&
    !combined.includes('IN PROGRESS')
  );
}

/**
 * Single formatted contact attribution line for legal documents and parent disclosures.
 */
export function legalContactLine(): string {
  return `${getLegalEntityName()} • Office of the Data Protection Commissioner (ODPC) Ref: ${getOdpcRegistrationNumber()} • Contact: ${getLegalContactEmail()} • Address: ${getLegalAddress()}`;
}
