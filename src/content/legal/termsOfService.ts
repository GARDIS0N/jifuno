import { LAST_UPDATED_DATE, LEGAL_VERSION, legalContactLine } from './constants.js';
import { LegalDocument } from './privacyPolicy.js';

export const TERMS_OF_SERVICE: LegalDocument = {
  title: 'Terms of Use',
  subtitle: 'Terms governing use of Jifuno by parents, legal guardians, and Grades 1–9 learners in Kenya',
  lastUpdated: LAST_UPDATED_DATE,
  version: LEGAL_VERSION,
  summary: [
    'Jifuno is designed for learners in Grades 1 to 9 (Lower Primary, Upper Primary, and Junior School) in Kenya, with accounts authorized by parents or legal guardians.',
    'Parents and legal guardians enter into these Terms on behalf of learners under 18 and provide explicit consent before saving an account.',
    'Core learning features include a free tier (3 daily lessons), with optional paid plans billed in Kenyan Shillings (KES) via Safaricom M-Pesa STK Push.',
    'You may choose not to renew at any time with zero cancellation fees; expired plans return to the free tier without losing earned badges, coins, or learning history.',
    'Jifuno is an independent educational tool aligned with KICD curriculum designs and is not an official government agency.',
    'Parents may delete their learner’s account at any time, and Jifuno may suspend accounts that breach acceptable use or security rules.',
    'Governed by the Laws of the Republic of Kenya.'
  ],
  childSummarySw: [
    'Jifuno inahudumia wanafunzi wa Gredi ya 1 hadi Gredi ya 9 nchini Kenya kwa idhini ya mzazi au mlezi.',
    'Wazazi na walezi ndio wanaokubali masharti haya kwa niaba ya wanafunzi walio chini ya miaka 18.',
    'Programu hii ni ya kujitegemea inayofuata miundo ya KICD, lakini si taasisi rasmi ya Serikali.',
    'Mzazi au mlezi anaweza kufuta akaunti na data ya masomo wakati wowote.'
  ],
  sections: [
    {
      id: 'parties-capacity',
      title: '1. Eligibility, Grades 1–9 Scope & Parental Authority',
      paragraphs: [
        'These Terms of Use ("Terms") govern access to and use of the Jifuno educational platform operated by Jifuno Learning Ltd. ("Jifuno", "we", "us").',
        'Jifuno is intended for learners in Grades 1 to 9 in Kenya (Lower Primary Grades 1–3, Upper Primary Grades 4–6, and Junior School Grades 7–9) and their parents or legal guardians ("you").',
        'Learners under 18 years of age may only create and persist an account with the affirmative confirmation, consent, and supervision of a parent or legal guardian. By confirming that you are a parent or guardian and agreeing during onboarding, or by initiating a paid subscription, you represent that you have legal authority under Kenyan law to agree to these Terms on behalf of the learner.'
      ]
    },
    {
      id: 'educational-nature-kicd',
      title: '2. Educational Content, Assessments & Independent KICD Disclaimer',
      paragraphs: [
        'Jifuno provides interactive CBC/CBE practice lessons, quizzes, adaptive diagnostics, and progress tracking across Kenyan Grades 1–9 learning areas, including Mathematics, English, Kiswahili, Environmental Activities, Science & Technology, Integrated Science, Social Studies, Agriculture & Nutrition, and Pre-Technical Studies (where published and reviewed for each grade).',
        'Official KICD Disclaimer: Jifuno’s learning content is independently developed to align with curriculum designs published by the Kenya Institute of Curriculum Development (KICD). Jifuno is an independent educational technology platform and is NOT an official agency, branch, or subsidiary of KICD, KNEC, or the Ministry of Education of Kenya.',
        'Practice scores, XP, streaks, and diagnostic baselines are formative study aids only. They do not replace formal school attendance, teacher instruction, or official national assessments (such as KPSEA or KJSEA).'
      ]
    },
    {
      id: 'billing-mpesa-plans',
      title: '3. Subscriptions, M-Pesa Payments & Refunds',
      paragraphs: [
        'Free Tier & Optional Paid Plans: Jifuno offers free daily practice (up to 3 daily lessons) alongside optional paid plans (such as Weekly, Monthly, or Termly/Family plans) denominated in Kenyan Shillings (KES). Where a 7-day free trial is offered, trial terms are displayed before activation.',
        'M-Pesa STK Push: Paid subscriptions are processed through Safaricom Daraja M-Pesa STK Push. Jifuno never collects or stores your M-Pesa PIN.',
        'Refunds & Billing Errors: Because digital access to unlimited practice and parent analytics begins immediately upon payment confirmation, subscription fees are generally non-refundable once a billing period starts, except where required under Kenyan consumer protection law or in cases of verified duplicate charges or technical billing errors.',
        'Cancellation & Progress Retention: You may cancel or choose not to renew at any time with zero cancellation fees. When a paid period ends, the learner account transitions to the free tier without deleting earned badges, coins, or learning history.'
      ]
    },
    {
      id: 'acceptable-use',
      title: '4. Learner Accounts & Acceptable Use',
      paragraphs: [
        'Parents and guardians are responsible for keeping their Parent PIN confidential and ensuring learner accounts are used safely. Users agree not to:'
      ],
      bullets: [
        'Submit abusive, harmful, defamatory, or inappropriate content in nicknames, problem reports, or tutor prompts.',
        'Attempt to bypass the Parent Gate, Parent PIN, server-side answer verification, or subscription access controls.',
        'Use bots, automated scripts, or scrapers to extract questions, lessons, or platform data.',
        'Attempt unauthorized access, probe security boundaries, or disrupt Jifuno servers or databases.'
      ]
    },
    {
      id: 'intellectual-property',
      title: '5. Intellectual Property',
      paragraphs: [
        'All Jifuno software, interface designs, original practice questions, explanations, illustrations, mascots, and brand assets are owned by or licensed to Jifuno Learning Ltd. Public Kenyan CBC/CBE curriculum frameworks remain the property of KICD.',
        'We grant parents, guardians, and authorized Grades 1–9 learners a limited, personal, non-exclusive, non-transferable license to use Jifuno for non-commercial educational purposes. Copying, redistributing, reselling, or commercially republishing Jifuno content without written permission is prohibited.'
      ]
    },
    {
      id: 'parental-termination',
      title: '6. Account Suspension, Termination & Right to Delete',
      paragraphs: [
        'Parent-Initiated Deletion: You may terminate your family’s account and request permanent deletion of learner data at any time without penalty via Me Profile > Delete My Learning Data or at /delete-account.',
        'Platform Suspension or Termination: Jifuno may temporarily suspend or terminate accounts that materially breach these Terms, abuse payment or authentication systems, or pose a security risk to other users or platform infrastructure. Where reasonable, we will notify the registered parent or guardian.'
      ]
    },
    {
      id: 'limitation-of-liability',
      title: '7. Disclaimers & Limitation of Liability',
      paragraphs: [
        'Jifuno is provided on an "as is" and "as available" basis. While we work to keep educational content accurate and the platform reliable, we cannot guarantee uninterrupted availability or specific examination results.',
        'To the maximum extent permitted under Kenyan law, Jifuno shall not be liable for indirect, incidental, or consequential damages arising from mobile network outages, device issues, or service interruptions, and aggregate direct liability shall not exceed the total fees paid by you to Jifuno in the three (3) months preceding the claim.'
      ]
    },
    {
      id: 'governing-law',
      title: '8. Changes to These Terms & Governing Law',
      paragraphs: [
        'We may update these Terms as Jifuno evolves across Grades 1–9. Material updates will be reflected by an updated document version and effective date on this page.',
        'These Terms of Use and any disputes arising from them are governed by the Laws of the Republic of Kenya, subject to the jurisdiction of the competent courts of Kenya, following good-faith attempts at amicable resolution.'
      ]
    }
  ],
  contactLine: legalContactLine()
};
