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
  subtitle: 'Child safety and data protection under the Kenya Data Protection Act, 2019',
  lastUpdated: LAST_UPDATED_DATE,
  version: LEGAL_VERSION,
  summary: [
    'Jifuno is built specifically for Kenyan primary learners in Grades 3 to 6 (ages approximately 8 to 12).',
    'Parent or guardian consent is strictly required before any child account is saved or persisted.',
    'We collect only the bare minimum data: parent phone or email, child nickname, grade level, and quiz learning progress.',
    'Zero third-party behavioral ads, zero tracking pixels, and we never sell learner data under any circumstance.',
    'Data is stored securely in Supabase Postgres in accordance with Section 48 (cross-border transfers) of Kenya\'s Data Protection Act, 2019.',
    'Parents hold full rights to view, correct, export, or permanently delete all child data at any time.'
  ],
  childSummarySw: [
    'Jifuno ni programu salama ya masomo ya CBC kwa watoto wa Kenya (Ghorofa ya 3 hadi 6).',
    'Kumbuka: Hatutawahi kuuza data yako wala kukuonyesha matangazo yoyote ya kibiashara.',
    'Tunahifadhi tu jina lako la utani, darasa lako, na alama zako za masomo ili kufanya masomo yawe ya kufurahisha.',
    'Mzazi au mlezi wako anaweza kuangalia au kufuta data yako yote wakati wowote ule.'
  ],
  sections: [
    {
      id: 'childrens-privacy-consent',
      title: '1. Children’s Privacy and Mandatory Parental Consent',
      paragraphs: [
        'Jifuno is an educational platform crafted exclusively for primary school children aged 8 to 12 in Kenya.',
        'In strict adherence to the Kenya Data Protection Act, 2019 (Section 33 on Processing of Personal Data Relating to Children) and international child privacy standards (COPPA), no account or personal record of a child is saved without verified parent or legal guardian consent.',
        'Parents must provide authorization before registering. Children are never asked for real legal surnames, home addresses, government IDs, photos, or biometric data.'
      ]
    },
    {
      id: 'data-minimization',
      title: '2. Data Minimization: What We Collect and Why',
      paragraphs: [
        'We adhere to strict data minimization principles. We only store the absolute minimum necessary to deliver CBC curriculum quests and keep parents informed:'
      ],
      bullets: [
        'Parent / Guardian Contact: Parent mobile phone number (for M-Pesa subscription management and account recovery) and/or parent email address.',
        'Child Learner Profile: Nickname or first name (e.g., "Amina"), chosen CBC Grade (Grade 3, 4, 5, or 6), avatar selection, and optional school county.',
        'Learning Progress Records: Strands attempted, questions answered, XP points, coin rewards, quiz mastery scores, daily streak counts, and spaced-repetition schedules.',
        'Socratic Guidance Logs: Ephemeral queries sent to Mwalimu Rafiki to formulate contextual hints. Personal details (names, numbers, emails) are stripped before tutor processing.'
      ]
    },
    {
      id: 'what-we-never-collect',
      title: '3. What We Deliberately Never Collect or Do',
      paragraphs: [
        'To guarantee a safe digital sanctuary for young minds, Jifuno maintains strict technical prohibitions:'
      ],
      bullets: [
        'No Third-Party Advertising: We do not permit ad networks, banner ads, commercial sponsors, or sponsored content.',
        'No Tracking Pixels or Cross-Site Profiling: We do not employ third-party behavioral trackers, social media pixels, or data broker beacons.',
        'No Sale of Child Data: We never sell, lease, rent, or trade student or parent information to any commercial entity.',
        'No Camera, Microphone, or Geolocation Access: Jifuno does not require or request device camera, microphone, or GPS coordinates.'
      ]
    },
    {
      id: 'cross-border-transfers',
      title: '4. Infrastructure & Cross-Border Data Transfers (Section 48 DPA 2019)',
      paragraphs: [
        'Jifuno utilizes enterprise-grade Supabase Postgres infrastructure hosted within secure European Union (EU) data centers (Frankfurt/Ireland region), equipped with strict encryption at rest (AES-256) and in transit (TLS 1.3).',
        'In compliance with Section 48 of Kenya’s Data Protection Act, 2019 (Conditions for Transfer of Personal Data Outside Kenya), cross-border transfers occur pursuant to appropriate technical safeguards and data protection frameworks comparable to Kenyan law, ensuring full enforceability of data subject rights.'
      ]
    },
    {
      id: 'data-retention-deletion',
      title: '5. Data Retention & 24-Month Inactive Cleanup',
      paragraphs: [
        'We retain learner data only for as long as necessary to support the child’s ongoing CBC academic progression.',
        'Automated Inactive Cleanup: Accounts that show zero activity for a continuous period of twenty-four (24) months are automatically flagged, queued, and permanently purged from active databases and backups.',
        'Right to Erasure (Right to Be Forgotten): Parents may at any time permanently delete their child’s learning records directly within the app profile settings or via our public deletion page at /delete-account.'
      ]
    },
    {
      id: 'breach-notification',
      title: '6. 72-Hour Data Breach Notification Commitment',
      paragraphs: [
        'In compliance with Section 43 of the Kenya Data Protection Act, 2019, in the unlikely event of a security breach involving personal data that poses a real risk of harm, Jifuno commits to:',
        '1. Formally notifying the Office of the Data Protection Commissioner (ODPC) within seventy-two (72) hours of becoming aware of the breach.',
        '2. Promptly notifying affected parents and guardians via registered email or SMS with clear guidance on mitigation steps.'
      ]
    },
    {
      id: 'parental-rights',
      title: '7. Your Statutory Rights Under Kenyan Law',
      paragraphs: [
        'Under the Kenya Data Protection Act, 2019, parents and guardians exercising rights on behalf of their children are entitled to:'
      ],
      bullets: [
        'Right of Access: Request a copy of all stored learning attempts and account details.',
        'Right to Rectification: Correct inaccurate or outdated student grade or contact information.',
        'Right to Erasure: Request permanent deletion of all account records and history.',
        'Right to Object: Object to any automated decision-making or specific processing activity.'
      ]
    },
    {
      id: 'child-friendly-summary',
      title: '8. Child-Friendly Summary / Ujumbe Rahisi kwa Watoto',
      paragraphs: [
        'English: Jifuno is your safe space to learn and explore Kenya’s CBC curriculum. We never show you ads, we never ask for your real address or pictures, and we protect your learning stars and badges so you can become a champion learner.',
        'Kiswahili: Jifuno ni uwanja wako salama wa kujifunzia mtaala wa CBC nchini Kenya. Kumbuka: Hatutawahi kuuza data yako wala kukuonyesha matangazo yoyote ya kibiashara. Tunalinda alama zako na maendeleo yako ili ufaulu katika masomo yako!'
      ]
    }
  ],
  contactLine: legalContactLine()
};
