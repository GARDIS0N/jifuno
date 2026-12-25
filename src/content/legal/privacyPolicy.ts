import { LAST_UPDATED_DATE, LEGAL_VERSION, legalContactLine } from './constants.js';

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  subtitle: string;
  lastUpdated: string;
  version: string;
  summary: string[];
  childSummarySw: string[];
  sections: LegalSection[];
  contactLine: string;
}

export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  subtitle: 'Learner privacy and data protection for Kenyan CBC/CBE Grades 1–9 under the Kenya Data Protection Act, 2019',
  lastUpdated: LAST_UPDATED_DATE,
  version: LEGAL_VERSION,
  summary: [
    'Jifuno serves learners in Kenya across Grades 1 to 9 (Lower Primary, Upper Primary, and Junior School, ages approximately 6 to 15) and their parents or legal guardians.',
    'Explicit parent or guardian consent is required before a learner account is saved or persisted.',
    'We collect only the minimum information needed: parent phone or email, learner nickname, grade level (Grades 1–9), optional learning preferences, and learning progress.',
    'Zero third-party behavioral ads, zero tracking pixels, and we never sell learner or parent data.',
    'Data is stored in Supabase Postgres (EU region) using encryption in transit and at rest, with cross-border safeguards intended to align with Section 48 of Kenya\'s Data Protection Act, 2019.',
    'Parents and guardians can access, correct, or permanently delete learner data at any time in the app or at /delete-account.'
  ],
  childSummarySw: [
    'Jifuno ni programu salama ya masomo ya CBC/CBE kwa wanafunzi wa Kenya kuanzia Gredi ya 1 hadi Gredi ya 9.',
    'Kumbuka: Hatutawahi kuuza data yako wala kukuonyesha matangazo yoyote ya kibiashara.',
    'Tunahifadhi tu jina lako la utani, gredi yako, na maendeleo yako ya masomo ili kukusaidia kujifunza vyema.',
    'Mzazi au mlezi wako anaweza kuangalia, kurekebisha, au kufuta data yako yote wakati wowote.'
  ],
  sections: [
    {
      id: 'childrens-privacy-consent',
      title: '1. Scope (Grades 1–9), Children’s Privacy & Parental Consent',
      paragraphs: [
        'Jifuno Learning Technologies ("Jifuno", "we", "us") provides digital Competency-Based Curriculum / Competency-Based Education (CBC/CBE) learning support for learners in Grades 1 to 9 in Kenya (Lower Primary Grades 1–3, Upper Primary Grades 4–6, and Junior School Grades 7–9, typically ages 6 to 15) and their parents or legal guardians.',
        'In accordance with Section 33 of the Kenya Data Protection Act, 2019 (Processing of Personal Data Relating to Children), Jifuno requires affirmative confirmation and explicit consent from a parent or legal guardian before saving a learner account.',
        'During onboarding, we ask whether the person completing setup is a parent or guardian and require explicit agreement before recording consent and creating the account. If a learner indicates they are not a parent or guardian, consent is not recorded and the learner is guided to hand the device to a parent or guardian.',
        'Parents and guardians are responsible for supervising their child’s use of Jifuno, safeguarding the 4-digit Parent PIN, and managing account settings and consent decisions.'
      ]
    },
    {
      id: 'data-minimization',
      title: '2. Information We Collect & How It Is Used',
      paragraphs: [
        'We follow data minimization principles and collect only what is necessary to operate Jifuno for Grades 1–9 learners and their guardians:'
      ],
      bullets: [
        'Parent / Guardian Information: Mobile phone number (used for account recovery, Parent PIN authentication, and optional M-Pesa subscription billing) and/or email address (for authentication, password reset, and optional weekly learning summaries), plus recorded consent timestamp and document version.',
        'Learner Profile Information: First name or nickname (we ask learners not to enter full legal names, home addresses, phone numbers, or emails), selected CBC grade (Grades 1–9), chosen buddy/avatar and accessory, optional county or religious education stream (CRE/IRE/HRE), and optional onboarding learning preferences or study goals.',
        'Learning Progress & Assessment Records: Subjects and strands practiced, question attempts, server-verified scores, XP, coins, streaks, mastery levels, daily learning targets, and spaced-repetition schedules. Limited sanitized progress and offline queues may also be cached locally in browser storage/IndexedDB on the device to support low-connectivity learning.',
        'Socratic Tutor Inquiries (Optional): When the AI Tutor feature is used, learning prompts are processed to generate age-appropriate hints. Personal identifiers such as names, phone numbers, and email addresses are stripped before sending prompts.'
      ]
    },
    {
      id: 'what-we-never-collect',
      title: '3. What We Never Collect or Do',
      paragraphs: [
        'To protect learners across Grades 1–9, Jifuno maintains strict technical prohibitions:'
      ],
      bullets: [
        'No Third-Party Advertising: We do not run ad networks, banner ads, or commercial targeting aimed at children.',
        'No Tracking Pixels or Cross-Site Profiling: We do not embed third-party behavioral trackers, social media pixels, or data broker beacons.',
        'No Sale of Child Data: We never sell, rent, lease, or trade learner or parent data to third parties.',
        'No Camera, Microphone, or Geolocation Collection: Jifuno does not request or collect device camera feeds, microphone recordings, biometric identifiers, or GPS location.'
      ]
    },
    {
      id: 'third-party-services',
      title: '4. Third-Party Services & Integrations',
      paragraphs: [
        'Jifuno relies on a limited set of infrastructure and service providers to operate the platform securely. Each provider receives only the data required for its specific function:'
      ],
      bullets: [
        'Supabase (Authentication & Database): Hosts learner and parent account records, authentication sessions, and PostgreSQL data using Row-Level Security (RLS) and server-side access controls.',
        'Vercel (Application & API Hosting): Serves the Jifuno web application and backend API endpoints over HTTPS.',
        'Safaricom Daraja M-Pesa (Optional Payments): Processes optional subscription payments in Kenyan Shillings (KES) via STK Push. Jifuno never sees or stores your M-Pesa PIN.',
        'Google Gemini API (Optional AI Tutor): Generates educational hints when the Socratic AI Tutor is enabled, using prompts stripped of personal identifiers.',
        'Sentry (Optional Error Monitoring): Collects technical crash diagnostics (without PII or session replay) when enabled to help us detect and fix bugs.',
        'Telegram Bot API (Optional Daily Quizzes): Used only if a parent or user explicitly opts in to receive CBC practice polls via Telegram.'
      ]
    },
    {
      id: 'cross-border-transfers',
      title: '5. Security & Cross-Border Data Transfers (Section 48 DPA 2019)',
      paragraphs: [
        'Jifuno uses Supabase Postgres infrastructure hosted in European Union (EU) data centers (Ireland / Frankfurt regions) with encryption in transit (TLS) and encryption at rest (AES-256), role-based access controls, rate limiting, and hashed Parent PIN credentials.',
        'In alignment with Section 48 of Kenya’s Data Protection Act, 2019 (Conditions for Transfer of Personal Data Outside Kenya), cross-border storage and processing rely on technical and organizational safeguards designed to protect personal data and preserve data subject rights.'
      ]
    },
    {
      id: 'data-retention-deletion',
      title: '6. Data Retention & Account Deletion',
      paragraphs: [
        'We retain learner and parent data only for as long as needed to support ongoing learning across Grades 1–9 and maintain account continuity.',
        'Automated Inactive Cleanup: Accounts that remain inactive for a continuous period of twenty-four (24) months are scheduled for cleanup and permanent removal from active databases.',
        'Right to Erasure: Parents and guardians may permanently delete learner records at any time through in-app profile settings (protected by the Parent Gate / Parent PIN) or by following the instructions at /delete-account. Note: Certain billing or audit records may be retained only where strictly required by Kenyan tax, accounting, or statutory obligations.'
      ]
    },
    {
      id: 'breach-notification',
      title: '7. Data Breach Notification Commitment',
      paragraphs: [
        'In accordance with Section 43 of the Kenya Data Protection Act, 2019, if we become aware of a personal data breach that poses a real risk of harm, Jifuno commits to:',
        '1. Notifying the Office of the Data Protection Commissioner (ODPC) within seventy-two (72) hours of becoming aware of the breach.',
        '2. Notifying affected parents and guardians without undue delay via registered contact details with practical steps to protect their account.'
      ]
    },
    {
      id: 'parental-rights',
      title: '8. Your Privacy Rights Under Kenya’s Data Protection Act, 2019',
      paragraphs: [
        'Under the Kenya Data Protection Act, 2019, parents and guardians acting on behalf of their children have the right to:'
      ],
      bullets: [
        'Right to Be Informed: Know how learner and parent data is collected, used, and shared.',
        'Right of Access: Request access to stored learner progress and parent account details.',
        'Right to Rectification: Correct inaccurate or outdated grade, profile, or contact information.',
        'Right to Erasure: Request permanent deletion of learner records and account data.',
        'Right to Restrict or Object: Object to or request restriction of specific data processing activities, or withdraw parental consent at any time.',
        'Right to Lodge a Complaint: Contact Jifuno’s privacy contact first, or lodge a complaint with the Office of the Data Protection Commissioner (ODPC) in Kenya.'
      ]
    },
    {
      id: 'child-friendly-summary',
      title: '9. Learner-Friendly Summary / Ujumbe Rahisi kwa Wanafunzi',
      paragraphs: [
        'English: Jifuno is your safe space to practice Kenya’s CBC/CBE subjects from Grade 1 to Grade 9. We never show you ads, we never ask for your home address or photos, and your parent or guardian stays in control of your account.',
        'Kiswahili: Jifuno ni uwanja wako salama wa kujifunzia masomo ya CBC/CBE kuanzia Gredi ya 1 hadi Gredi ya 9 nchini Kenya. Kumbuka: Hatutawahi kuuza data yako wala kukuonyesha matangazo yoyote ya kibiashara. Tunalinda maendeleo yako na mzazi au mlezi wako ana udhibiti kamili wa akaunti yako.'
      ]
    }
  ],
  contactLine: legalContactLine()
};
