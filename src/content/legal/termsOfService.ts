import { LAST_UPDATED_DATE, LEGAL_VERSION, legalContactLine } from './constants.js';
import { LegalDocument } from './privacyPolicy.js';

export const TERMS_OF_SERVICE: LegalDocument = {
  title: 'Terms of Service',
  subtitle: 'Legal agreement for parents, guardians, and educators using Jifuno',
  lastUpdated: LAST_UPDATED_DATE,
  version: LEGAL_VERSION,
  summary: [
    'Parents and legal guardians enter this agreement on behalf of their primary school children.',
    'Jifuno offers CBC curriculum practice for Grades 3 to 6 across Kenya.',
    'Subscriptions are billed in Kenyan Shillings (KES) via Safaricom M-Pesa.',
    'Payments are non-refundable once a billing cycle begins, but you may cancel anytime with zero cancellation fees.',
    'Jifuno is an independent educational tool aligned with KICD designs, not an official government entity.',
    'Parents retain the unilateral right to terminate the account and permanently delete all child data at any time.',
    'Governed exclusively by the laws of the Republic of Kenya.'
  ],
  childSummarySw: [
    'Wazazi na walezi ndio wanaokubali masharti haya kwa niaba ya watoto wao.',
    'Jifuno husaidia kuelewa mtaala wa CBC kwa njia ya michezo na changamoto za kirafiki.',
    'Programu hii ni ya kujitegemea na hufuata miundo ya KICD lakini si mali ya Serikali kuu.',
    'Unaweza kufuta akaunti yako wakati wowote kupitia sehemu ya wasifu.'
  ],
  sections: [
    {
      id: 'parties-capacity',
      title: '1. Contracting Parties & Parental Authority',
      paragraphs: [
        'These Terms of Service constitute a legally binding agreement between Jifuno Learning Ltd. ("Jifuno", "we", "us") and the parent or legal guardian ("you") entering this agreement on behalf of your dependent child or ward.',
        'Primary school pupils (under 18 years of age) may use Jifuno only with the affirmative consent and supervision of their parent or legal guardian.',
        'By completing registration or initiating an M-Pesa subscription, you represent and warrant that you are of legal age in Kenya and possess the legal authority to bind yourself and your child to these Terms.'
      ]
    },
    {
      id: 'educational-nature-kicd',
      title: '2. Educational Purpose & Independent CBC Alignment Disclaimer',
      paragraphs: [
        'Jifuno is designed to supplement and reinforce primary school competencies across Kenyan CBC learning areas including Mathematics, Science and Technology, Kiswahili, English, and Agriculture.',
        'Official KICD Disclaimer: Jifuno’s curriculum quests and strands are independently curated to align with public curriculum designs published by the Kenya Institute of Curriculum Development (KICD).',
        'However, unless expressly stated otherwise in a formal partnership agreement, Jifuno is an independent digital learning tool and is NOT an official agency, branch, or subsidiary of KICD or the Ministry of Education of Kenya, nor does it replace mandatory schooling, official assessments, or teacher instruction.'
      ]
    },
    {
      id: 'billing-mpesa-plans',
      title: '3. Subscription Billing, M-Pesa Payments & Refund Policy',
      paragraphs: [
        'Pricing & Currency: All premium plans (Weekly Sprint, Monthly Champion, Termly Scholar) are denominated and billed strictly in Kenyan Shillings (KES).',
        'M-Pesa STK Push: Primary payments are processed securely via Safaricom Daraja STK Push. Jifuno never stores or handles your secret 4-digit M-Pesa PIN.',
        'Payment Finality & Refunds: Because digital access to unlimited curriculum quests, questions, and automated progress reports is granted immediately upon transaction confirmation, subscription fees are non-refundable once the billing period has commenced, except where required by applicable Kenyan consumer protection statutes or in cases of proven unauthorized transaction errors.',
        'Cancellation: You may choose not to renew at any time. When a subscription expires, your child smoothly transitions to our generous free tier (3 free daily lessons) with zero loss of earned badges, coins, or learning history.'
      ]
    },
    {
      id: 'acceptable-use',
      title: '4. Acceptable Use & Child Safety Rules',
      paragraphs: [
        'To ensure a respectful and safe community for all Kenyan children, you and your child agree not to:'
      ],
      bullets: [
        'Introduce harmful, abusive, defamatory, or inappropriate text into any input field or tutor inquiry.',
        'Attempt to circumvent the adult Parent Gate or bypass subscription restrictions.',
        'Deploy automated bots, spiders, or scrapers to extract Jifuno question banks or proprietary curriculum designs.',
        'Engage in unauthorized access, reverse-engineering, or interference with our cloud systems or servers.'
      ]
    },
    {
      id: 'parental-termination',
      title: '5. Account Termination & Right to Delete',
      paragraphs: [
        'You have the unilateral right to terminate your family’s account at any time without penalty.',
        'Upon requesting data deletion (via Me Profile > Delete My Learning Data or our public portal at /delete-account), all student progress, quiz attempts, and parent contact identifiers are permanently deleted from active production systems within twenty-four (24) hours.'
      ]
    },
    {
      id: 'limitation-of-liability',
      title: '6. Limitation of Liability',
      paragraphs: [
        'To the maximum extent permitted under Kenyan law, Jifuno shall not be liable for any indirect, incidental, or consequential damages resulting from platform downtime, local mobile network interruptions, or device incompatibilities.',
        'Our aggregate liability for any direct claim arising under these Terms shall not exceed the total fees paid by you to Jifuno in the three (3) months preceding the claim.'
      ]
    },
    {
      id: 'governing-law',
      title: '7. Governing Law & Dispute Resolution',
      paragraphs: [
        'These Terms of Service and any contractual or non-contractual disputes arising hereunder shall be governed by and construed in accordance with the Laws of the Republic of Kenya.',
        'Both parties agree to submit to the exclusive jurisdiction of the competent courts of Kenya, with Nairobi as the primary seat of dispute resolution, following good-faith amicable negotiation.'
      ]
    }
  ],
  contactLine: legalContactLine()
};
