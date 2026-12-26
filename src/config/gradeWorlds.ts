import { GradeTheme, normalizeGrade } from '../utils/themeManager.js';

/**
 * Official Jifuno Brand Colour System (Visual Universe Standard)
 */
export const JIFUNO_BRAND_COLORS = {
  forestGreen: '#14532D',
  forestGreenLight: '#166534',
  sunshineYellow: '#FACC15',
  sunshineYellowDark: '#CA8A04',
  warmCream: '#FFFDF2',
  kiswahiliTeal: '#0D9488',
  kiswahiliTealLight: '#14B8A6'
} as const;

export type VisualAssetStatus = 'APPROVED' | 'UNDER_REVIEW';

export interface GradeWorldConfig {
  grade: GradeTheme;
  gradeNumber: number;
  gradeId: string;
  worldId: string;
  worldName: string;
  worldNameSw: string;
  environmentTitle: string;
  tagline: string;
  taglineSw: string;
  ageStage: 'early_years' | 'upper_primary' | 'junior_school';
  /** High-contrast CSS gradient for world hero banners (fallback & overlay backdrop) */
  heroGradient: string;
  /** Text colour guaranteed >= 4.5:1 over heroGradient */
  heroTextColor: string;
  /** Primary accent colour for world chips & highlights */
  accentColor: string;
  /** Secondary highlight colour */
  secondaryAccent: string;
  /** Kasuku's grade-specific outfit/gear description */
  kasukuGear: string;
  /** Named locations along the grade's learning path */
  locations: readonly string[];
  /** Official approval status of this grade's dedicated Drive artwork pack */
  assetStatus: VisualAssetStatus;
}

export const GRADE_WORLDS: Record<GradeTheme, GradeWorldConfig> = {
  '1': {
    grade: '1',
    gradeNumber: 1,
    gradeId: 'grade-1',
    worldId: 'G1_LITTLE_EXPLORERS',
    worldName: 'Little Explorers',
    worldNameSw: 'Wachunguzi Wadogo',
    environmentTitle: 'Magical Tropical Jungle',
    tagline: 'Discover numbers, words & nature in the jungle!',
    taglineSw: 'Gundua nambari, maneno na mazingira msituni!',
    ageStage: 'early_years',
    heroGradient: 'linear-gradient(135deg, #14532D 0%, #166534 55%, #0D9488 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#4ADE80',
    kasukuGear: 'Tan explorer backpack & jungle leaf badge',
    locations: ['Welcome Clearing', 'Knowledge Tree', 'Wonder Falls', 'Treasure Grove'],
    assetStatus: 'APPROVED'
  },
  '2': {
    grade: '2',
    gradeNumber: 2,
    gradeId: 'grade-2',
    worldId: 'G2_OCEAN_ADVENTURERS',
    worldName: 'Ocean Adventurers',
    worldNameSw: 'Wasafiri wa Bahari',
    environmentTitle: 'Colourful Underwater Kingdom',
    tagline: 'Dive into coral reefs of reading & discovery!',
    taglineSw: 'Piga mbizi kwenye miamba ya matumbawe ya maarifa!',
    ageStage: 'early_years',
    heroGradient: 'linear-gradient(135deg, #0C4A6E 0%, #0D9488 60%, #0284C7 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#38BDF8',
    kasukuGear: 'Ocean explorer goggles & reef compass',
    locations: ['Coral Cove', 'Bubble Bay', 'Pearl Library', 'Reef Reward Lagoon'],
    assetStatus: 'UNDER_REVIEW'
  },
  '3': {
    grade: '3',
    gradeNumber: 3,
    gradeId: 'grade-3',
    worldId: 'G3_WONDER_GARDEN',
    worldName: 'Wonder Garden',
    worldNameSw: 'Bustani ya Maajabu',
    environmentTitle: 'Magical Garden',
    tagline: 'Grow curiosity through quests, stories & puzzles!',
    taglineSw: 'Kuza udadisi kupitia hadithi na mafumbo!',
    ageStage: 'early_years',
    heroGradient: 'linear-gradient(135deg, #14532D 0%, #15803D 55%, #CA8A04 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#86EFAC',
    kasukuGear: 'Sunhat & golden watering can satchel',
    locations: ['Sunbeam Gate', 'Butterfly Meadow', 'Story Greenhouse', 'Golden Orchard'],
    assetStatus: 'UNDER_REVIEW'
  },
  '4': {
    grade: '4',
    gradeNumber: 4,
    gradeId: 'grade-4',
    worldId: 'G4_SAFARI_QUEST',
    worldName: 'Safari Quest',
    worldNameSw: 'Msafara wa Safari',
    environmentTitle: 'East African Savannah',
    tagline: 'Journey across the Kenyan savannah mastering CBC skills!',
    taglineSw: 'Safiri mbugani ukijifunza ujuzi wa CBC!',
    ageStage: 'upper_primary',
    heroGradient: 'linear-gradient(135deg, #7C2D12 0%, #C2410C 55%, #CA8A04 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#FB923C',
    kasukuGear: 'Savannah scout scarf & binoculars',
    locations: ['Acacia Outpost', 'Rift Overlook', 'Baobab Camp', 'Summit Reserve'],
    assetStatus: 'UNDER_REVIEW'
  },
  '5': {
    grade: '5',
    gradeNumber: 5,
    gradeId: 'grade-5',
    worldId: 'G5_DISCOVERY_KINGDOM',
    worldName: 'Discovery Kingdom',
    worldNameSw: 'Ufalme wa Ugunduzi',
    environmentTitle: 'Fantasy Discovery World',
    tagline: 'Unlock new kingdoms of science, math & language!',
    taglineSw: 'Fungua falme mpya za sayansi, hisabati na lugha!',
    ageStage: 'upper_primary',
    heroGradient: 'linear-gradient(135deg, #0F5C4D 0%, #14532D 55%, #0D9488 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#5EEAD4',
    kasukuGear: 'Explorer jacket, map case & compass pin',
    locations: ['Citadel Bridge', 'Alchemist Hall', 'Starlight Archive', 'Crown Pavilion'],
    assetStatus: 'UNDER_REVIEW'
  },
  '6': {
    grade: '6',
    gradeNumber: 6,
    gradeId: 'grade-6',
    worldId: 'G6_GALAXY_ACADEMY',
    worldName: 'Galaxy Academy',
    worldNameSw: 'Chuo cha Galaksi',
    environmentTitle: 'Space Exploration',
    tagline: 'Launch into KPSEA mastery across the cosmos!',
    taglineSw: 'Paa angani ukijiandaa kwa umahiri wa KPSEA!',
    ageStage: 'upper_primary',
    heroGradient: 'linear-gradient(135deg, #0B1F4B 0%, #1E3A8A 55%, #0F766E 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#38BDF8',
    kasukuGear: 'Astronaut visor & star-cadet flight badge',
    locations: ['Launchpad Alpha', 'Nebula Observatory', 'Orbital Lab', 'Supernova Hall'],
    assetStatus: 'UNDER_REVIEW'
  },
  '7': {
    grade: '7',
    gradeNumber: 7,
    gradeId: 'grade-7',
    worldId: 'G7_FUTURE_INNOVATORS',
    worldName: 'Future Innovators',
    worldNameSw: 'Wabunifu wa Baadaye',
    environmentTitle: 'Futuristic Innovation City',
    tagline: 'Design, solve & innovate in Junior School!',
    taglineSw: 'Buni, tatua na uendeleze ujuzi katika Shule ya Sekondari ya Msingi!',
    ageStage: 'junior_school',
    heroGradient: 'linear-gradient(135deg, #172554 0%, #1E40AF 55%, #0D9488 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#38BDF8',
    kasukuGear: 'Smart-tech visor & innovation tablet',
    locations: ['Maker Plaza', 'Logic Foundry', 'Solar Spire', 'Design Summit'],
    assetStatus: 'UNDER_REVIEW'
  },
  '8': {
    grade: '8',
    gradeNumber: 8,
    gradeId: 'grade-8',
    worldId: 'G8_SCIENCE_FRONTIER',
    worldName: 'Science Frontier',
    worldNameSw: 'Mpaka wa Sayansi',
    environmentTitle: 'Advanced Research Campus',
    tagline: 'Experiment, analyze & conquer complex challenges!',
    taglineSw: 'Fanya majaribio, chambua na shinda changamoto ngumu!',
    ageStage: 'junior_school',
    heroGradient: 'linear-gradient(135deg, #0D3B3E 0%, #14532D 55%, #0F766E 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#2DD4BF',
    kasukuGear: 'Research lab coat & holographic field pad',
    locations: ['Bio-Dome Atrium', 'Quantum Wing', 'Field Observatory', 'Discovery Vault'],
    assetStatus: 'UNDER_REVIEW'
  },
  '9': {
    grade: '9',
    gradeNumber: 9,
    gradeId: 'grade-9',
    worldId: 'G9_FUTURE_LEGENDS',
    worldName: 'Future Legends',
    worldNameSw: 'Mashujaa wa Baadaye',
    environmentTitle: 'Futuristic African Metropolis',
    tagline: 'Master Grade 9 & step boldly into Senior School!',
    taglineSw: 'Kamilisha Gredi ya 9 na uingie Shule ya Sekondari kwa ujasiri!',
    ageStage: 'junior_school',
    heroGradient: 'linear-gradient(135deg, #141B41 0%, #1E293B 50%, #14532D 100%)',
    heroTextColor: '#FFFDF2',
    accentColor: '#FACC15',
    secondaryAccent: '#2DD4BF',
    kasukuGear: 'Futuristic emerald-and-gold scholar jacket',
    locations: ['Nairobi Skyway', 'Scholars Nexus', 'Apex Arena', 'Legends Citadel'],
    assetStatus: 'UNDER_REVIEW'
  }
};

export function getGradeWorld(grade: GradeTheme | string | number | null | undefined): GradeWorldConfig {
  const normalized = normalizeGrade(grade == null ? undefined : String(grade));
  return GRADE_WORLDS[normalized];
}

export const ALL_GRADE_WORLDS: GradeWorldConfig[] = (
  ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as GradeTheme[]
).map(g => GRADE_WORLDS[g]);
