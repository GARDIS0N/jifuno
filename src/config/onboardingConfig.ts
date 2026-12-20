/**
 * Jifuno Config-Driven Onboarding Flow Configuration
 * 
 * Allows A/B testing step order, enabling/disabling steps,
 * and modifying copy without altering screen components.
 */

export type OnboardingStepId =
  | 'WELCOME'
  | 'GRADE'
  | 'NAME'
  | 'INTERESTS'
  | 'LEVEL_CHECK'
  | 'FIRST_LESSON'
  | 'DAILY_GOAL'
  | 'SAVE_PROGRESS'
  | 'PARENT_STEP'
  | 'HOME';

export interface OnboardingStepConfig {
  id: OnboardingStepId;
  enabled: boolean;
  skippable: boolean;
  allowBack: boolean;
  showProgressBar: boolean;
  title: {
    en: string;
    sw: string;
  };
  subtitle?: {
    en: string;
    sw: string;
  };
}

export interface InterestSubjectOption {
  id: string;
  code: string; // Used to match learningArea in curriculum
  nameEn: string;
  nameSw: string;
  taglineEn: string;
  taglineSw: string;
  icon: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}

export interface DailyGoalOption {
  minutes: number;
  labelEn: string;
  labelSw: string;
  tierEn: string;
  tierSw: string;
  icon: string;
  xpExpected: number;
}

export const ONBOARDING_STEPS_CONFIG: OnboardingStepConfig[] = [
  {
    id: 'WELCOME',
    enabled: true,
    skippable: false,
    allowBack: false,
    showProgressBar: false,
    title: {
      en: "Hi! I'm Rafiki",
      sw: "Jambo! Mimi ni Rafiki"
    },
    subtitle: {
      en: "Learn Kenya's CBC curriculum through fun games and daily quests!",
      sw: "Jifunze mtaala wa CBC wa Kenya kupitia michezo na changamoto za kila siku!"
    }
  },
  {
    id: 'GRADE',
    enabled: true,
    skippable: false,
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "Which grade are you in?",
      sw: "Uko gredi gani?"
    },
    subtitle: {
      en: "We'll pick the right quests for your CBC curriculum.",
      sw: "Tutachagua masomo sahihi kulingana na mtaala wako."
    }
  },
  {
    id: 'NAME',
    enabled: true,
    skippable: false, // The step has its own inline "Skip for now" link
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "What should Rafiki call you?",
      sw: "Rafiki akuitaje nani?"
    },
    subtitle: {
      en: "A first name or nickname is fine.",
      sw: "Jina la kwanza au jina la utani linatosha."
    }
  },
  {
    id: 'INTERESTS',
    enabled: true,
    skippable: false,
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "What do you want to start with?",
      sw: "Ungependa kuanza na nini?"
    },
    subtitle: {
      en: "Pick one. You can try the others later.",
      sw: "Chagua moja. Utajaribu zingine baadaye."
    }
  },
  {
    id: 'LEVEL_CHECK',
    enabled: true,
    skippable: true,
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "Quick level check!",
      sw: "Jaribio fupi la kuanzia!"
    },
    subtitle: {
      en: "Answer 3 quick questions. Rafiki knows you've got this!",
      sw: "Jibu maswali 3 mafupi. Rafiki anajua unaweza!"
    }
  },
  {
    id: 'FIRST_LESSON',
    enabled: true,
    skippable: false,
    allowBack: false, // The lesson itself is immersive
    showProgressBar: true,
    title: {
      en: "Your First Quest!",
      sw: "Somo Lako la Kwanza!"
    },
    subtitle: {
      en: "5 fun questions to earn your first XP and start your streak.",
      sw: "Maswali 5 ya kufurahisha ili kupata XP yako ya kwanza."
    }
  },
  {
    id: 'DAILY_GOAL',
    enabled: true,
    skippable: false,
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "Pick your daily learning target",
      sw: "Chagua lengo lako la kila siku"
    },
    subtitle: {
      en: "Just a few minutes each day keeps your streak flame burning!",
      sw: "Dakika chache tu kila siku huwasha moto wa ushindi wako!"
    }
  },
  {
    id: 'SAVE_PROGRESS',
    enabled: true,
    skippable: true,
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "Save your progress!",
      sw: "Hifadhi ushindi wako!"
    },
    subtitle: {
      en: "You earned XP and started your streak. Keep it safe with a parent.",
      sw: "Umepata XP na kuanza mfululizo. Hifadhi matokeo yako na mzazi."
    }
  },
  {
    id: 'PARENT_STEP',
    enabled: true,
    skippable: true,
    allowBack: true,
    showProgressBar: true,
    title: {
      en: "Parent / Guardian Save",
      sw: "Mzazi / Mlezi Kuhifadhi"
    },
    subtitle: {
      en: "Enter a phone number and 4-digit PIN to lock in your child's progress.",
      sw: "Weka nambari ya simu na PIN ya tarakimu 4 ili kulinda maendeleo ya mwanao."
    }
  },
  {
    id: 'HOME',
    enabled: true,
    skippable: false,
    allowBack: false,
    showProgressBar: false,
    title: {
      en: "Welcome to Jifuno!",
      sw: "Karibu Jifuno!"
    }
  }
];

export const INTEREST_SUBJECTS: InterestSubjectOption[] = [
  {
    id: 'math',
    code: 'math',
    nameEn: 'Numbers & Puzzles',
    nameSw: 'Hesabu na Mafumbo',
    taglineEn: 'Shapes, money, and fast problem solving',
    taglineSw: 'Maumbo, pesa, na hesabu za haraka',
    icon: '🔢',
    colorClass: 'text-emerald-400',
    bgClass: 'bg-emerald-950/40 hover:bg-emerald-900/40',
    borderClass: 'border-emerald-500/40 hover:border-emerald-400'
  },
  {
    id: 'english',
    code: 'english',
    nameEn: 'Stories & Words',
    nameSw: 'Hadithi na Maneno',
    taglineEn: 'Reading, vocabulary, and confident speaking',
    taglineSw: 'Kusoma, msamiati, na kuzungumza kwa ujasiri',
    icon: '📖',
    colorClass: 'text-amber-400',
    bgClass: 'bg-amber-950/40 hover:bg-amber-900/40',
    borderClass: 'border-amber-500/40 hover:border-amber-400'
  },
  {
    id: 'kiswahili',
    code: 'kiswahili',
    nameEn: 'Kiswahili Fasaha',
    nameSw: 'Kiswahili Fasaha',
    taglineEn: 'Lugha yetu, methali, na ngeli za Kiswahili',
    taglineSw: 'Lugha yetu, methali, na ngeli za Kiswahili',
    icon: '🇰🇪',
    colorClass: 'text-teal-400',
    bgClass: 'bg-teal-950/40 hover:bg-teal-900/40',
    borderClass: 'border-teal-500/40 hover:border-teal-400'
  },
  {
    id: 'science',
    code: 'science',
    nameEn: 'Science & Discovery',
    nameSw: 'Sayansi na Ugunduzi',
    taglineEn: 'Plants, animals, tech, and the human body',
    taglineSw: 'Mimea, wanyama, teknolojia, na mwili wa binadamu',
    icon: '🔬',
    colorClass: 'text-cyan-400',
    bgClass: 'bg-cyan-950/40 hover:bg-cyan-900/40',
    borderClass: 'border-cyan-500/40 hover:border-cyan-400'
  },
  {
    id: 'social',
    code: 'social',
    nameEn: 'Our Community',
    nameSw: 'Jamii Yetu',
    taglineEn: 'Our culture, resources, and Kenyan heroes',
    taglineSw: 'Utamaduni, mazingira, na mashujaa wetu',
    icon: '🌍',
    colorClass: 'text-purple-400',
    bgClass: 'bg-purple-950/40 hover:bg-purple-900/40',
    borderClass: 'border-purple-500/40 hover:border-purple-400'
  }
];

export const DAILY_GOAL_OPTIONS: DailyGoalOption[] = [
  {
    minutes: 5,
    labelEn: '5 min / day',
    labelSw: 'Dakika 5 / siku',
    tierEn: 'Easy',
    tierSw: 'Rahisi',
    icon: '🌱',
    xpExpected: 25
  },
  {
    minutes: 10,
    labelEn: '10 min / day',
    labelSw: 'Dakika 10 / siku',
    tierEn: 'Regular',
    tierSw: 'Kawaida',
    icon: '⚡',
    xpExpected: 50
  },
  {
    minutes: 15,
    labelEn: '15 min / day',
    labelSw: 'Dakika 15 / siku',
    tierEn: 'Serious',
    tierSw: 'Makini',
    icon: '🔥',
    xpExpected: 80
  }
];

export type OnboardingGradeBand = 'lower_primary' | 'upper_primary' | 'junior_school';

export interface OnboardingProfileChoice {
  id: string;
  labelEn: string;
  labelSw: string;
}

export interface OnboardingProfilePrompt {
  id: string;
  band: OnboardingGradeBand;
  questionEn: string;
  questionSw: string;
  choices: OnboardingProfileChoice[];
}

export function getOnboardingGradeNumber(gradeId?: string): number {
  const match = String(gradeId || '').match(/([1-9])/);
  return match ? parseInt(match[1], 10) : 3;
}

export function getOnboardingGradeBand(gradeId?: string): OnboardingGradeBand {
  const num = getOnboardingGradeNumber(gradeId);
  if (num <= 3) return 'lower_primary';
  if (num <= 6) return 'upper_primary';
  return 'junior_school';
}

const GRADE_BAND_INTEREST_SUBJECTS: Record<OnboardingGradeBand, InterestSubjectOption[]> = {
  lower_primary: [
    {
      id: 'math',
      code: 'math',
      nameEn: 'Counting & Numbers',
      nameSw: 'Kuhesabu na Nambari',
      taglineEn: 'Count, add, shapes, and fun number games',
      taglineSw: 'Kuhesabu, kujumlisha, maumbo na michezo ya nambari',
      icon: '🔢',
      colorClass: 'text-emerald-400',
      bgClass: 'bg-emerald-950/40 hover:bg-emerald-900/40',
      borderClass: 'border-emerald-500/40 hover:border-emerald-400'
    },
    {
      id: 'english',
      code: 'english',
      nameEn: 'Reading & Words',
      nameSw: 'Kusoma na Maneno',
      taglineEn: 'Sounds, picture words, and short stories',
      taglineSw: 'Sauti, maneno rahisi na hadithi fupi',
      icon: '📖',
      colorClass: 'text-amber-400',
      bgClass: 'bg-amber-950/40 hover:bg-amber-900/40',
      borderClass: 'border-amber-500/40 hover:border-amber-400'
    },
    {
      id: 'kiswahili',
      code: 'kiswahili',
      nameEn: 'Kiswahili Rahisi',
      nameSw: 'Kiswahili Rahisi',
      taglineEn: 'Salamu, maneno ya kila siku na hadithi fupi',
      taglineSw: 'Salamu, maneno ya kila siku na hadithi fupi',
      icon: '🇰🇪',
      colorClass: 'text-teal-400',
      bgClass: 'bg-teal-950/40 hover:bg-teal-900/40',
      borderClass: 'border-teal-500/40 hover:border-teal-400'
    },
    {
      id: 'science',
      code: 'science',
      nameEn: 'Nature & Plants',
      nameSw: 'Mazingira na Mimea',
      taglineEn: 'Animals, weather, and caring for our home',
      taglineSw: 'Wanyama, hali ya hewa na kutunza mazingira',
      icon: '🔬',
      colorClass: 'text-cyan-400',
      bgClass: 'bg-cyan-950/40 hover:bg-cyan-900/40',
      borderClass: 'border-cyan-500/40 hover:border-cyan-400'
    },
    {
      id: 'social',
      code: 'social',
      nameEn: 'Family & Creative Fun',
      nameSw: 'Familia na Sanaa',
      taglineEn: 'Helping others, songs, drawing, and Kenya',
      taglineSw: 'Kusaidiana, nyimbo, kuchora na Kenya yetu',
      icon: '🌍',
      colorClass: 'text-purple-400',
      bgClass: 'bg-purple-950/40 hover:bg-purple-900/40',
      borderClass: 'border-purple-500/40 hover:border-purple-400'
    }
  ],
  upper_primary: [
    {
      id: 'math',
      code: 'math',
      nameEn: 'Mathematics',
      nameSw: 'Hisabati',
      taglineEn: 'Fractions, decimals, geometry, and Kenyan shillings',
      taglineSw: 'Sehemu, desimali, maumbo na fedha za Kenya',
      icon: '🔢',
      colorClass: 'text-emerald-400',
      bgClass: 'bg-emerald-950/40 hover:bg-emerald-900/40',
      borderClass: 'border-emerald-500/40 hover:border-emerald-400'
    },
    {
      id: 'english',
      code: 'english',
      nameEn: 'English Language',
      nameSw: 'Kiingereza',
      taglineEn: 'Comprehension, grammar, and confident writing',
      taglineSw: 'Ufahamu, sarufi na uandishi bora',
      icon: '📖',
      colorClass: 'text-amber-400',
      bgClass: 'bg-amber-950/40 hover:bg-amber-900/40',
      borderClass: 'border-amber-500/40 hover:border-amber-400'
    },
    {
      id: 'kiswahili',
      code: 'kiswahili',
      nameEn: 'Kiswahili Fasaha',
      nameSw: 'Kiswahili Fasaha',
      taglineEn: 'Ngeli, methali, ufahamu na insha',
      taglineSw: 'Ngeli, methali, ufahamu na insha',
      icon: '🇰🇪',
      colorClass: 'text-teal-400',
      bgClass: 'bg-teal-950/40 hover:bg-teal-900/40',
      borderClass: 'border-teal-500/40 hover:border-teal-400'
    },
    {
      id: 'science',
      code: 'science',
      nameEn: 'Science & Technology',
      nameSw: 'Sayansi na Teknolojia',
      taglineEn: 'Matter, human body, digital skills, and experiments',
      taglineSw: 'Maada, mwili wa binadamu, teknolojia na majaribio',
      icon: '🔬',
      colorClass: 'text-cyan-400',
      bgClass: 'bg-cyan-950/40 hover:bg-cyan-900/40',
      borderClass: 'border-cyan-500/40 hover:border-cyan-400'
    },
    {
      id: 'social',
      code: 'social',
      nameEn: 'Social Studies & Agriculture',
      nameSw: 'Jamii na Kilimo',
      taglineEn: 'Kenyan counties, farming, culture, and citizenship',
      taglineSw: 'Kaunti za Kenya, kilimo, utamaduni na uraia',
      icon: '🌍',
      colorClass: 'text-purple-400',
      bgClass: 'bg-purple-950/40 hover:bg-purple-900/40',
      borderClass: 'border-purple-500/40 hover:border-purple-400'
    }
  ],
  junior_school: [
    {
      id: 'math',
      code: 'math',
      nameEn: 'Junior School Mathematics',
      nameSw: 'Hisabati (Shule ya Sekondari Msingi)',
      taglineEn: 'Algebra, integers, ratios, geometry, and KJSEA prep',
      taglineSw: 'Aljebra, nambari kamili, uwiano na maandalizi ya KJSEA',
      icon: '🔢',
      colorClass: 'text-emerald-400',
      bgClass: 'bg-emerald-950/40 hover:bg-emerald-900/40',
      borderClass: 'border-emerald-500/40 hover:border-emerald-400'
    },
    {
      id: 'english',
      code: 'english',
      nameEn: 'English & Literature',
      nameSw: 'Kiingereza na Fasihi',
      taglineEn: 'Critical reading, essays, syntax, and formal writing',
      taglineSw: 'Ufahamu wa kina, insha, sarufi na uandishi rasmi',
      icon: '📖',
      colorClass: 'text-amber-400',
      bgClass: 'bg-amber-950/40 hover:bg-amber-900/40',
      borderClass: 'border-amber-500/40 hover:border-amber-400'
    },
    {
      id: 'kiswahili',
      code: 'kiswahili',
      nameEn: 'Kiswahili na Fasihi',
      nameSw: 'Kiswahili na Fasihi',
      taglineEn: 'Fasihi simulizi, tamathali za usemi na uchambuzi',
      taglineSw: 'Fasihi simulizi, tamathali za usemi na uchambuzi',
      icon: '🇰🇪',
      colorClass: 'text-teal-400',
      bgClass: 'bg-teal-950/40 hover:bg-teal-900/40',
      borderClass: 'border-teal-500/40 hover:border-teal-400'
    },
    {
      id: 'science',
      code: 'science',
      nameEn: 'Integrated Science',
      nameSw: 'Sayansi Jumuishi',
      taglineEn: 'Biology, chemistry, physics, and scientific inquiry',
      taglineSw: 'Biolojia, kemia, fizikia na uchunguzi wa kisayansi',
      icon: '🔬',
      colorClass: 'text-cyan-400',
      bgClass: 'bg-cyan-950/40 hover:bg-cyan-900/40',
      borderClass: 'border-cyan-500/40 hover:border-cyan-400'
    },
    {
      id: 'social',
      code: 'social',
      nameEn: 'Social Studies & Pre-Technical',
      nameSw: 'Jamii na Masomo ya Kiufundi',
      taglineEn: 'History, geography, digital literacy, and career skills',
      taglineSw: 'Historia, jiografia, ujuzi wa kidijitali na taaluma',
      icon: '🌍',
      colorClass: 'text-purple-400',
      bgClass: 'bg-purple-950/40 hover:bg-purple-900/40',
      borderClass: 'border-purple-500/40 hover:border-purple-400'
    }
  ]
};

export function getInterestSubjectsForGrade(gradeId?: string): InterestSubjectOption[] {
  const band = getOnboardingGradeBand(gradeId);
  return GRADE_BAND_INTEREST_SUBJECTS[band].map(s => ({ ...s }));
}

const GRADE_BAND_PROFILE_PROMPTS: Record<OnboardingGradeBand, OnboardingProfilePrompt> = {
  lower_primary: {
    id: 'lp-learning-style',
    band: 'lower_primary',
    questionEn: 'How do you like to play and learn?',
    questionSw: 'Unapenda kujifunza vipi?',
    choices: [
      { id: 'stories', labelEn: 'Fun stories', labelSw: 'Hadithi nzuri' },
      { id: 'games', labelEn: 'Quick games', labelSw: 'Michezo fupi' },
      { id: 'listen', labelEn: 'Listen & repeat', labelSw: 'Kusikiliza' }
    ]
  },
  upper_primary: {
    id: 'up-support-style',
    band: 'upper_primary',
    questionEn: 'What helps you feel most confident in a topic?',
    questionSw: 'Nini hukusaidia kujiamini zaidi katika somo?',
    choices: [
      { id: 'step_hints', labelEn: 'Step-by-step hints', labelSw: 'Vidokezo hatua kwa hatua' },
      { id: 'challenges', labelEn: 'Fast challenges', labelSw: 'Changamoto za haraka' },
      { id: 'kenyan_examples', labelEn: 'Real-life examples', labelSw: 'Mifano halisi' }
    ]
  },
  junior_school: {
    id: 'js-study-goal',
    band: 'junior_school',
    questionEn: 'What is your main study goal this term?',
    questionSw: 'Lengo lako kuu la masomo muhula huu ni lipi?',
    choices: [
      { id: 'master_tough', labelEn: 'Fix tricky topics', labelSw: 'Kumudu mada ngumu' },
      { id: 'daily_habit', labelEn: 'Build daily study habits', labelSw: 'Kujenga ratiba ya kila siku' },
      { id: 'exam_prep', labelEn: 'Prepare for KJSEA & exams', labelSw: 'Kujiandaa kwa KJSEA na mitihani' }
    ]
  }
};

export function getOnboardingProfilePromptForGrade(gradeId?: string): OnboardingProfilePrompt {
  const band = getOnboardingGradeBand(gradeId);
  const prompt = GRADE_BAND_PROFILE_PROMPTS[band];
  return {
    ...prompt,
    choices: prompt.choices.map(c => ({ ...c }))
  };
}

export function getInterestsCopyForGrade(gradeId?: string): {
  headingEn: string;
  headingSw: string;
  subtitleEn: string;
  subtitleSw: string;
} {
  const num = getOnboardingGradeNumber(gradeId);
  const band = getOnboardingGradeBand(gradeId);
  if (band === 'lower_primary') {
    return {
      headingEn: `What do you want to try first, Grade ${num}?`,
      headingSw: `Ungependa kuanza na nini, Gredi ya ${num}?`,
      subtitleEn: 'Tap a fun topic to begin!',
      subtitleSw: 'Gusa somo moja ili uanze!'
    };
  }
  if (band === 'upper_primary') {
    return {
      headingEn: `Pick your Grade ${num} starting subject`,
      headingSw: `Chagua somo la kuanza kwa Gredi ya ${num}`,
      subtitleEn: 'Choose how you learn best, then tap a CBC subject.',
      subtitleSw: 'Chagua njia unayopenda, kisha gusa somo la CBC.'
    };
  }
  return {
    headingEn: `Personalise your Grade ${num} study path`,
    headingSw: `Panga njia yako ya masomo ya Gredi ya ${num}`,
    subtitleEn: 'Set your focus for this term, then choose your starting subject.',
    subtitleSw: 'Weka lengo lako la muhula huu, kisha chagua somo la kuanza.'
  };
}

export function getLevelCheckCopyForGrade(gradeId?: string): {
  badgeEn: string;
  badgeSw: string;
} {
  const num = getOnboardingGradeNumber(gradeId);
  const band = getOnboardingGradeBand(gradeId);
  if (band === 'lower_primary') {
    return {
      badgeEn: `Grade ${num} Warm-Up`,
      badgeSw: `Mazoezi ya Gredi ${num}`
    };
  }
  if (band === 'upper_primary') {
    return {
      badgeEn: `Grade ${num} Quick Check`,
      badgeSw: `Uhakiki wa Gredi ${num}`
    };
  }
  return {
    badgeEn: `Grade ${num} Diagnostic`,
    badgeSw: `Tathmini ya Gredi ${num}`
  };
}

export function getDailyGoalOptionsForGrade(gradeId?: string): DailyGoalOption[] {
  const band = getOnboardingGradeBand(gradeId);
  if (band === 'lower_primary') {
    return [
      { minutes: 5, labelEn: '5 min / day', labelSw: 'Dakika 5 / siku', tierEn: 'Playful', tierSw: 'Rahisi', icon: '🌱', xpExpected: 25 },
      { minutes: 10, labelEn: '10 min / day', labelSw: 'Dakika 10 / siku', tierEn: 'Steady', tierSw: 'Kawaida', icon: '⚡', xpExpected: 50 },
      { minutes: 15, labelEn: '15 min / day', labelSw: 'Dakika 15 / siku', tierEn: 'Superstar', tierSw: 'Bingwa', icon: '🔥', xpExpected: 80 }
    ];
  }
  if (band === 'junior_school') {
    return [
      { minutes: 10, labelEn: '10 min / day', labelSw: 'Dakika 10 / siku', tierEn: 'Focused Warm-Up', tierSw: 'Kawaida', icon: '🌱', xpExpected: 50 },
      { minutes: 15, labelEn: '15 min / day', labelSw: 'Dakika 15 / siku', tierEn: 'Exam Ready', tierSw: 'Makini', icon: '⚡', xpExpected: 80 },
      { minutes: 25, labelEn: '25 min / day', labelSw: 'Dakika 25 / siku', tierEn: 'KJSEA Mastery', tierSw: 'Umahiri wa KJSEA', icon: '🔥', xpExpected: 130 }
    ];
  }
  return DAILY_GOAL_OPTIONS.map(o => ({ ...o }));
}

export type OnboardingSkipAction =
  | { type: 'LEVEL_CHECK_SKIP' }
  | { type: 'FINISH_GUEST' }
  | { type: 'GO_TO_STEP'; targetStep: OnboardingStepId }
  | { type: 'OPEN_LOGIN' }
  | { type: 'NONE' };

/**
 * Resolves the previous interactive onboarding step when navigating Back.
 * Skips FIRST_LESSON (full-screen DuolingoLessonModal) when stepping back
 * from DAILY_GOAL so learners never get trapped in a DAILY_GOAL <-> modal loop.
 */
export function resolvePrevOnboardingStep(
  fromStep: OnboardingStepId,
  enabledStepIds: OnboardingStepId[] = ONBOARDING_STEPS_CONFIG.filter(s => s.enabled).map(s => s.id)
): OnboardingStepId | null {
  let idx = enabledStepIds.indexOf(fromStep) - 1;
  while (idx >= 0) {
    const candidate = enabledStepIds[idx];
    if (candidate !== 'FIRST_LESSON') {
      return candidate;
    }
    idx--;
  }
  return null;
}

/**
 * Resolves the safe, non-no-op outcome for the onboarding Skip control.
 * - In production (!demoModeEnabled):
 *   * PARENT_STEP -> returns to SAVE_PROGRESS (never a no-op back to PARENT_STEP)
 *   * SAVE_PROGRESS -> opens the Login / Sign Up screen cleanly
 * - In demo mode (demoModeEnabled):
 *   * SAVE_PROGRESS / PARENT_STEP -> finishes onboarding as guest
 */
export function resolveSkipOnboardingAction(
  currentStep: OnboardingStepId,
  demoModeEnabled: boolean
): OnboardingSkipAction {
  if (currentStep === 'LEVEL_CHECK') {
    return { type: 'LEVEL_CHECK_SKIP' };
  }
  if (currentStep === 'PARENT_STEP') {
    return demoModeEnabled
      ? { type: 'FINISH_GUEST' }
      : { type: 'GO_TO_STEP', targetStep: 'SAVE_PROGRESS' };
  }
  if (currentStep === 'SAVE_PROGRESS') {
    return demoModeEnabled
      ? { type: 'FINISH_GUEST' }
      : { type: 'OPEN_LOGIN' };
  }
  return { type: 'NONE' };
}
