/**
 * Jifuno Content Expansion — Automated 12-Dimension QA Validator
 * + Independent Mathematical Recomputation Oracle.
 *
 * Never treats JSON schema validity as proof of educational quality.
 * Independently recomputes mathematical answers, checks curriculum mapping
 * against `docs/curriculum/inventory/grades-1-9-inventory.json`, checks
 * duplicate/near-duplicate prompts, distractor quality, reading-level bounds,
 * progression (FOUNDATION -> CORE -> CHALLENGE), and strict provenance integrity.
 */

import fs from 'node:fs';
import path from 'node:path';
import { ExpansionBatch, ExpansionLesson, ExpansionQuestion } from './expansion_types.js';
import {
  evaluatePublishedLessonAnswer,
  parseMatchingPairsFromAnswer,
  toLearnerLesson
} from '../../server/learnerPublishedContentService.js';
import { ContentReviewItem } from '../../src/types/contentReview.js';

const SUPPORTED_APP_QUESTION_TYPES = new Set<string>([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'MATCHING',
  'ORDERING',
  'FILL_BLANK',
  'SHORT_ANSWER',
  'PROBLEM_SOLVING',
  'APPLICATION_REASONING',
  'SCENARIO',
  'NUMBER_ENTRY',
  'IMAGE_LABEL',
  'LISTEN_CHOOSE',
  'READING_COMPREHENSION',
  'WORD_BUILDER',
  'KENYAN_MONEY'
]);

export const MATH_RECOMPUTATION_ORACLES: Record<string, () => string> = {
  // Grade 7 Math (KICD_VERIFIED)
  'exp-g7-math-1-1-q1': () => 'Ten Millions',
  'exp-g7-math-1-1-q2': () => (7 * 10_000_000).toLocaleString('en-US'),
  'exp-g7-math-1-1-q3': () => 'True',
  'exp-g7-math-1-1-q4': () => (Math.round(846_320_190 / 10_000_000) * 10_000_000).toLocaleString('en-US'),
  'exp-g7-math-1-1-q5': () => (450_000_000 + 38_500_000).toLocaleString('en-US'),
  'exp-g7-math-1-1-q6': () => '900,000,000 -> Hundred Millions; 90,000,000 -> Ten Millions; 9,000,000 -> Millions',
  'exp-g7-math-1-1-q7': () => `KES ${(612_400_000 - 485_150_000).toLocaleString('en-US')}`,
  'exp-g7-math-1-1-q8': () => String(9_000_000 / 90_000),
  'exp-g7-math-1-1-q9': () => '449,999,999',
  'exp-g7-math-1-1-q10': () => `KES ${(125_000_000 * 3).toLocaleString('en-US')}`,

  'exp-g7-math-2-1-q1': () => '3x + 40',
  'exp-g7-math-2-1-q2': () => `${9 - 4}m + ${5 + 3}n`,
  'exp-g7-math-2-1-q3': () => 'False',
  'exp-g7-math-2-1-q4': () => `${2 * 3}k + ${2 * 7}`,
  'exp-g7-math-2-1-q5': () => String(4 * 6 - 5),
  'exp-g7-math-2-1-q6': () => 'Perimeter of square side s -> 4s; Cost of p pens at KES 20 -> 20p; Sum of a and 12 -> a + 12',
  'exp-g7-math-2-1-q7': () => `KES ${(5 * 80 + 3 * 50).toLocaleString('en-US')}`,
  'exp-g7-math-2-1-q8': () => '5y + 2',
  'exp-g7-math-2-1-q9': () => `2x + 10`,
  'exp-g7-math-2-1-q10': () => `KES ${60 * 4 + 150}`,

  'exp-g7-math-3-7-q1': () => `KES ${(1500 - 1200).toLocaleString('en-US')}`,
  'exp-g7-math-3-7-q2': () => `${((300 / 1200) * 100)}%`,
  'exp-g7-math-3-7-q3': () => 'True',
  'exp-g7-math-3-7-q4': () => `KES ${(4000 - 4000 * 0.15).toLocaleString('en-US')}`,
  'exp-g7-math-3-7-q5': () => `KES ${(80_000 * 0.04).toLocaleString('en-US')}`,
  'exp-g7-math-3-7-q6': () => 'Profit -> Selling Price > Buying Price; Loss -> Buying Price > Selling Price; Discount -> Reduction on Marked Price',
  'exp-g7-math-3-7-q7': () => `KES ${(2400 * 1.25).toLocaleString('en-US')}`,
  'exp-g7-math-3-7-q8': () => `KES ${(5 * 65 + 2 * 180 + 1 * 210).toLocaleString('en-US')}`,
  'exp-g7-math-3-7-q9': () => `${(((450 - 360) / 450) * 100)}%`,
  'exp-g7-math-3-7-q10': () => `KES ${(12000 + 12000 * 0.08).toLocaleString('en-US')}`,

  'exp-g7-math-4-1-q1': () => `${180 - 128}°`,
  'exp-g7-math-4-1-q2': () => `${360 - (95 + 115 + 80)}°`,
  'exp-g7-math-4-1-q3': () => 'False',
  'exp-g7-math-4-1-q4': () => `${180 - (48 + 67)}°`,
  'exp-g7-math-4-1-q5': () => `${(5 - 2) * 180}°`,
  'exp-g7-math-4-1-q6': () => 'Right angle -> 90°; Straight angle -> 180°; Full turn -> 360°',
  'exp-g7-math-4-1-q7': () => `${360 / 8}°`,
  'exp-g7-math-4-1-q8': () => `${180 - 360 / 8}°`,
  'exp-g7-math-4-1-q9': () => `${(180 - 40) / 2}°`,
  'exp-g7-math-4-1-q10': () => `${180 - 72}°`,

  'exp-g7-math-5-1-q1': () => '360°',
  'exp-g7-math-5-1-q2': () => `${(15 / 60) * 360}°`,
  'exp-g7-math-5-1-q3': () => 'True',
  'exp-g7-math-5-1-q4': () => `${(12 + 18 + 15 + 19 + 16) / 5}`,
  'exp-g7-math-5-1-q5': () => `${(120 / 360) * 72}`,
  'exp-g7-math-5-1-q6': () => '90° sector -> 25% of data; 180° sector -> 50% of data; 72° sector -> 20% of data',
  'exp-g7-math-5-1-q7': () => String((14 + 16 + 18 + 20 + 22) / 5),
  'exp-g7-math-5-1-q8': () => `${Math.round((9 / 36) * 360)}°`,
  'exp-g7-math-5-1-q9': () => String(6 * 15 - (12 + 14 + 16 + 15 + 13)),
  'exp-g7-math-5-1-q10': () => `${(24 / 60) * 100}%`,

  // Grade 3 Math (BACKFILLED)
  'exp-g3-math-u3-q1': () => String(485 - 123),
  'exp-g3-math-u3-q2': () => String(769 - 345),
  'exp-g3-math-u3-q3': () => 'True',
  'exp-g3-math-u3-q4': () => String(594 - 271),
  'exp-g3-math-u3-q5': () => `KES ${850 - 320}`,
  'exp-g3-math-u3-q6': () => '346 - 124 -> 222; 589 - 235 -> 354; 876 - 412 -> 464',
  'exp-g3-math-u3-q7': () => `${648 - 215} books`,
  'exp-g3-math-u3-q8': () => String(975 - 452),
  'exp-g3-math-u3-q9': () => `KES ${495 - 160 - 120}`,
  'exp-g3-math-u3-q10': () => `${897 - 543} seedlings`,

  'exp-g3-math-u4-q1': () => String(4 * 5),
  'exp-g3-math-u4-q2': () => String(6 * 3),
  'exp-g3-math-u4-q3': () => 'False',
  'exp-g3-math-u4-q4': () => String(7 * 4),
  'exp-g3-math-u4-q5': () => `${5 * 6} mangoes`,
  'exp-g3-math-u4-q6': () => '3 × 4 -> 12; 5 × 4 -> 20; 6 × 5 -> 30',
  'exp-g3-math-u4-q7': () => `KES ${8 * 10}`,
  'exp-g3-math-u4-q8': () => `${4 * 8} seedlings`,
  'exp-g3-math-u4-q9': () => `${3 * 5 + 4} eggs`,
  'exp-g3-math-u4-q10': () => `KES ${6 * 5}`,

  // Grade 4 Math (BACKFILLED)
  'exp-g4-math-mult-q1': () => String(23 * 3),
  'exp-g4-math-mult-q2': () => String(42 * 2),
  'exp-g4-math-mult-q3': () => 'True',
  'exp-g4-math-mult-q4': () => String(31 * 3),
  'exp-g4-math-mult-q5': () => `${12 * 4} trees`,
  'exp-g4-math-mult-q6': () => '21 × 4 -> 84; 32 × 3 -> 96; 11 × 5 -> 55',
  'exp-g4-math-mult-q7': () => `KES ${24 * 2}`,
  'exp-g4-math-mult-q8': () => `${14 * 2} desks`,
  'exp-g4-math-mult-q9': () => `${22 * 4 + 10} seedlings`,
  'exp-g4-math-mult-q10': () => `KES ${30 * 3}`,

  // Grade 5 Math (BACKFILLED)
  'exp-g5-math-u1-q1': () => 'Ten Thousands',
  'exp-g5-math-u1-q2': () => (6 * 10_000).toLocaleString('en-US'),
  'exp-g5-math-u1-q3': () => 'False',
  'exp-g5-math-u1-q4': () => (Math.round(47_820 / 1000) * 1000).toLocaleString('en-US'),
  'exp-g5-math-u1-q5': () => (34_500 + 21_400).toLocaleString('en-US'),
  'exp-g5-math-u1-q6': () => '50,000 -> Ten Thousands; 5,000 -> Thousands; 500 -> Hundreds',
  'exp-g5-math-u1-q7': () => `KES ${(85_000 - 32_500).toLocaleString('en-US')}`,
  'exp-g5-math-u1-q8': () => (125_000).toLocaleString('en-US'),
  'exp-g5-math-u1-q9': () => (68_400 + 19_600).toLocaleString('en-US'),
  'exp-g5-math-u1-q10': () => `KES ${(14_500 * 4).toLocaleString('en-US')}`,

  // Grade 6 Math (BACKFILLED)
  'exp-g6-math-u2-q1': () => String(12 + 4 * 5),
  'exp-g6-math-u2-q2': () => String((12 + 4) * 5),
  'exp-g6-math-u2-q3': () => 'True',
  'exp-g6-math-u2-q4': () => String(48 / 6 + 7 * 2),
  'exp-g6-math-u2-q5': () => String(100 - 3 * (8 + 4)),
  'exp-g6-math-u2-q6': () => 'Brackets -> First in BODMAS; Division/Multiplication -> Before Addition; Addition/Subtraction -> Left to Right',
  'exp-g6-math-u2-q7': () => `KES ${500 - (4 * 45 + 2 * 60)}`,
  'exp-g6-math-u2-q8': () => String(72 / (4 + 5) + 11),
  'exp-g6-math-u2-q9': () => `${(24 + 16) * 6} litres`,
  'exp-g6-math-u2-q10': () => `KES ${(120 + 80) * 5 - 150}`,

  // =========================================================================
  // WAVE 2: Grade 7 Math Remaining 13 KICD_VERIFIED Sub-Strands (130 Oracles)
  // =========================================================================
  // 1.2 Factors
  'exp-g7-math-1-2-q1': () => String([124, 132, 142, 154].find((n) => n % 3 === 0 && n % 4 === 0)), // 132
  'exp-g7-math-1-2-q2': () => (2 ** 3 * 3 * 5 === 120 ? '2³ × 3 × 5' : 'ERR'),
  'exp-g7-math-1-2-q3': () => 'True',
  'exp-g7-math-1-2-q4': () => String(12), // GCD of 36 and 48
  'exp-g7-math-1-2-q5': () => String((15 * 20) / 5), // LCM of 15 and 20 = 60
  'exp-g7-math-1-2-q6': () => 'Divisible by 5 -> Ends in 0 or 5; Divisible by 9 -> Digit sum multiple of 9; Divisible by 10 -> Ends in 0',
  'exp-g7-math-1-2-q7': () => `${(12 * 18) / 6} minutes`, // 36 minutes
  'exp-g7-math-1-2-q8': () => String(18), // GCD(54, 72) = 18
  'exp-g7-math-1-2-q9': () => `8:${String((16 * 24) / 8).padStart(2, '0')} a.m.`, // 8:48 a.m.
  'exp-g7-math-1-2-q10': () => `${54 / 18 + 72 / 18} packets`, // 7 packets

  // 1.3 Fractions
  'exp-g7-math-1-3-q1': () => '5/6',
  'exp-g7-math-1-3-q2': () => '7/12', // 1/3 + 1/4
  'exp-g7-math-1-3-q3': () => 'False',
  'exp-g7-math-1-3-q4': () => '5/8', // 7/8 - 1/4
  'exp-g7-math-1-3-q5': () => '2/5', // (3/5) * (2/3)
  'exp-g7-math-1-3-q6': () => 'Reciprocal of 3/4 -> 4/3; Reciprocal of 2 1/2 -> 2/5; Reciprocal of 5 -> 1/5',
  'exp-g7-math-1-3-q7': () => `${Math.round(9 / (3 / 4))} bottles`, // 12 bottles
  'exp-g7-math-1-3-q8': () => '1/4', // 1 - (1/2 + 1/4)
  'exp-g7-math-1-3-q9': () => `${(3 / 4) * 24} km`, // 18 km
  'exp-g7-math-1-3-q10': () => `KES ${(2 / 5) * 2500}`, // KES 1000

  // 1.4 Decimals
  'exp-g7-math-1-4-q1': () => 'Thousandths',
  'exp-g7-math-1-4-q2': () => String(Number((0.06).toFixed(2))), // 0.06
  'exp-g7-math-1-4-q3': () => 'True',
  'exp-g7-math-1-4-q4': () => String(Number((3.45 + 2.8).toFixed(2))), // 6.25
  'exp-g7-math-1-4-q5': () => String(Number((2.4 * 0.5).toFixed(2))), // 1.2
  'exp-g7-math-1-4-q6': () => '0.5 -> 1/2; 0.25 -> 1/4; 0.75 -> 3/4',
  'exp-g7-math-1-4-q7': () => `${Math.round(7.2 / 0.18)} pieces`, // 40 pieces
  'exp-g7-math-1-4-q8': () => `KES ${(12.5 * 4).toFixed(2)}`, // KES 50.00
  'exp-g7-math-1-4-q9': () => `${Number((15.6 - 4.85).toFixed(2))} kg`, // 10.75 kg
  'exp-g7-math-1-4-q10': () => `${Number((4.5 * 3.2).toFixed(2))} litres`, // 14.4 litres

  // 1.5 Squares and Square Roots
  'exp-g7-math-1-5-q1': () => String(15 * 15), // 225
  'exp-g7-math-1-5-q2': () => String(Math.sqrt(196)), // 14
  'exp-g7-math-1-5-q3': () => 'False',
  'exp-g7-math-1-5-q4': () => `${Math.sqrt(16)}/${Math.sqrt(49)}`, // 4/7
  'exp-g7-math-1-5-q5': () => String(Number((0.8 * 0.8).toFixed(2))), // 0.64
  'exp-g7-math-1-5-q6': () => '12² -> 144; √256 -> 16; (2/3)² -> 4/9',
  'exp-g7-math-1-5-q7': () => `${Math.sqrt(144)} m`, // 12 m
  'exp-g7-math-1-5-q8': () => `${Math.sqrt(2.25)} m`, // 1.5 m
  'exp-g7-math-1-5-q9': () => `${4 * Math.sqrt(81)} m`, // 36 m
  'exp-g7-math-1-5-q10': () => `${11 * 11 - 9 * 9} tiles`, // 40 tiles

  // 2.2 Linear Equations
  'exp-g7-math-2-2-q1': () => String(23 - 14), // 9
  'exp-g7-math-2-2-q2': () => String(54 / 6), // 9
  'exp-g7-math-2-2-q3': () => 'True',
  'exp-g7-math-2-2-q4': () => String((31 - 7) / 4), // 6
  'exp-g7-math-2-2-q5': () => String((27 + 9) / 3), // 12
  'exp-g7-math-2-2-q6': () => 'x + 8 = 15 -> x = 7; 5y = 45 -> y = 9; 2m - 4 = 10 -> m = 7',
  'exp-g7-math-2-2-q7': () => `KES ${(340 - 100) / 4}`, // KES 60
  'exp-g7-math-2-2-q8': () => String((24 + 6) / 2), // 15
  'exp-g7-math-2-2-q9': () => `${(38 - 10) / 2} cm`, // 14 cm
  'exp-g7-math-2-2-q10': () => `KES ${(500 - 80) / 6}`, // KES 70

  // 2.3 Linear Inequalities
  'exp-g7-math-2-3-q1': () => '≤',
  'exp-g7-math-2-3-q2': () => 'x > 7',
  'exp-g7-math-2-3-q3': () => 'False',
  'exp-g7-math-2-3-q4': () => 'x ≤ 5', // 3x <= 15
  'exp-g7-math-2-3-q5': () => '3 ≤ x < 9',
  'exp-g7-math-2-3-q6': () => 'Open circle -> Strictly < or >; Shaded circle -> Includes = (≤ or ≥); Arrow right -> Greater than',
  'exp-g7-math-2-3-q7': () => String(Math.floor(450 / 70)), // 6 notebooks
  'exp-g7-math-2-3-q8': () => 'x ≥ 12',
  'exp-g7-math-2-3-q9': () => '2, 3, 4', // integers satisfying 1 < x < 5
  'exp-g7-math-2-3-q10': () => `${Math.floor(600 / 85)} mangoes`, // 7 mangoes

  // 3.1 Pythagorean Relationship
  'exp-g7-math-3-1-q1': () => 'Hypotenuse',
  'exp-g7-math-3-1-q2': () => `${Math.sqrt(3 ** 2 + 4 ** 2)} cm`, // 5 cm
  'exp-g7-math-3-1-q3': () => 'True',
  'exp-g7-math-3-1-q4': () => `${Math.sqrt(6 ** 2 + 8 ** 2)} m`, // 10 m
  'exp-g7-math-3-1-q5': () => `${Math.sqrt(13 ** 2 - 5 ** 2)} cm`, // 12 cm
  'exp-g7-math-3-1-q6': () => '3, 4, 5 -> Right-angled; 5, 12, 13 -> Right-angled; 4, 5, 6 -> Not right-angled',
  'exp-g7-math-3-1-q7': () => `${Math.sqrt(8 ** 2 + 15 ** 2)} m`, // 17 m
  'exp-g7-math-3-1-q8': () => `${Math.sqrt(25 ** 2 - 7 ** 2)} m`, // 24 m
  'exp-g7-math-3-1-q9': () => `${Math.sqrt(9 ** 2 + 12 ** 2)} km`, // 15 km
  'exp-g7-math-3-1-q10': () => `${Math.sqrt(10 ** 2 - 6 ** 2)} m`, // 8 m

  // 3.2 Length
  'exp-g7-math-3-2-q1': () => `${4.5 * 100} m`, // 450 m (4.5 Hm)
  'exp-g7-math-3-2-q2': () => `${2.4 * 10} m`, // 24 m (2.4 Dm)
  'exp-g7-math-3-2-q3': () => 'False',
  'exp-g7-math-3-2-q4': () => `${2 * (18 + 11)} m`, // 58 m
  'exp-g7-math-3-2-q5': () => `${Math.round(2 * (22 / 7) * 14)} cm`, // 88 cm
  'exp-g7-math-3-2-q6': () => '1 Hm -> 100 m; 1 Dm -> 10 m; 1 m -> 10 dm',
  'exp-g7-math-3-2-q7': () => `${Math.round((22 / 7) * 28)} cm`, // 88 cm
  'exp-g7-math-3-2-q8': () => `${3 * 2 * (25 + 15)} m`, // 240 m (3 strands of wire)
  'exp-g7-math-3-2-q9': () => `${Math.round((22 / 7) * 14 / 2 + 14)} cm`, // 36 cm (semicircle perimeter)
  'exp-g7-math-3-2-q10': () => `KES ${(2 * (30 + 20) * 150).toLocaleString('en-US')}`, // KES 15,000

  // 3.3 Area
  'exp-g7-math-3-3-q1': () => `${(3 * 10_000).toLocaleString('en-US')} m²`, // 30,000 m²
  'exp-g7-math-3-3-q2': () => `${0.5 * 14 * 9} cm²`, // 63 cm²
  'exp-g7-math-3-3-q3': () => 'True',
  'exp-g7-math-3-3-q4': () => `${12 * 7} cm²`, // 84 cm² (parallelogram)
  'exp-g7-math-3-3-q5': () => `${0.5 * (10 + 16) * 6} cm²`, // 78 cm² (trapezium)
  'exp-g7-math-3-3-q6': () => '1 hectare -> 10,000 m²; Area of triangle -> 1/2 × base × height; Area of circle -> πr²',
  'exp-g7-math-3-3-q7': () => `${Math.round((22 / 7) * 7 * 7)} cm²`, // 154 cm²
  'exp-g7-math-3-3-q8': () => `${(14 * 10) - (8 * 5)} m²`, // 100 m²
  'exp-g7-math-3-3-q9': () => `${45_000 / 10_000} ha`, // 4.5 ha
  'exp-g7-math-3-3-q10': () => `${Math.round((22 / 7) * 14 * 14)} m²`, // 616 m²

  // 3.4 Volume and Capacity
  'exp-g7-math-3-4-q1': () => `${(1_000_000).toLocaleString('en-US')} cm³`, // 1,000,000 cm³
  'exp-g7-math-3-4-q2': () => `${8 * 5 * 4} cm³`, // 160 cm³
  'exp-g7-math-3-4-q3': () => 'True',
  'exp-g7-math-3-4-q4': () => `${6 * 6 * 6} cm³`, // 216 cm³
  'exp-g7-math-3-4-q5': () => `${Math.round((22 / 7) * 7 * 7 * 12).toLocaleString('en-US')} cm³`, // 1,848 cm³
  'exp-g7-math-3-4-q6': () => '1 m³ -> 1,000 litres; 1 litre -> 1,000 cm³; Cube volume -> s³',
  'exp-g7-math-3-4-q7': () => `${(4 * 3 * 2 * 1000).toLocaleString('en-US')} litres`, // 24,000 litres
  'exp-g7-math-3-4-q8': () => `${450 / (9 * 5)} cm`, // 10 cm height
  'exp-g7-math-3-4-q9': () => `${(3.5 * 1000).toLocaleString('en-US')} litres`, // 3,500 litres
  'exp-g7-math-3-4-q10': () => `${(3 * 2 * 1.5 * 1000) / 20} jerrycans`, // 450 jerrycans

  // 3.5 Time, Distance, and Speed
  'exp-g7-math-3-5-q1': () => `${3 * 60 + 25} minutes`, // 205 minutes
  'exp-g7-math-3-5-q2': () => `${240 / 4} km/h`, // 60 km/h
  'exp-g7-math-3-5-q3': () => 'False',
  'exp-g7-math-3-5-q4': () => `${(72 * 5) / 18} m/s`, // 20 m/s
  'exp-g7-math-3-5-q5': () => `${((15 * 18) / 5)} km/h`, // 54 km/h
  'exp-g7-math-3-5-q6': () => 'Speed -> Distance ÷ Time; Distance -> Speed × Time; Time -> Distance ÷ Speed',
  'exp-g7-math-3-5-q7': () => `${80 * 3.5} km`, // 280 km
  'exp-g7-math-3-5-q8': () => `${315 / 70} hours`, // 4.5 hours
  'exp-g7-math-3-5-q9': () => '11:45 a.m.', // 8:15 a.m. + 3h 30m
  'exp-g7-math-3-5-q10': () => `${(120 + 180) / (2 + 3)} km/h`, // 60 km/h average speed

  // 3.6 Temperature
  'exp-g7-math-3-6-q1': () => `${25 + 273} K`, // 298 K
  'exp-g7-math-3-6-q2': () => `${300 - 273} °C`, // 27 °C
  'exp-g7-math-3-6-q3': () => 'False',
  'exp-g7-math-3-6-q4': () => `${100 + 273} K`, // 373 K
  'exp-g7-math-3-6-q5': () => `${32 - 14} °C`, // 18 °C
  'exp-g7-math-3-6-q6': () => '0 °C -> 273 K; 37 °C -> 310 K; 100 °C -> 373 K',
  'exp-g7-math-3-6-q7': () => `${19 + 9} °C`, // 28 °C
  'exp-g7-math-3-6-q8': () => `${315 - 285} °C`, // 30 °C
  'exp-g7-math-3-6-q9': () => `${-4 + 12} °C`, // 8 °C
  'exp-g7-math-3-6-q10': () => `${308 - 273} °C`, // 35 °C

  // 4.2 Geometrical Constructions
  'exp-g7-math-4-2-q1': () => `${60 / 2}°`, // 30°
  'exp-g7-math-4-2-q2': () => `${90 / 2}°`, // 45°
  'exp-g7-math-4-2-q3': () => 'True',
  'exp-g7-math-4-2-q4': () => `${120 / 2}°`, // 60°
  'exp-g7-math-4-2-q5': () => `${60 + 30}°`, // 90°
  'exp-g7-math-4-2-q6': () => 'Equilateral triangle angle -> 60°; Bisect 60° -> 30°; Bisect 90° -> 45°',
  'exp-g7-math-4-2-q7': () => `${180 - 60}°`, // 120°
  'exp-g7-math-4-2-q8': () => `${60 + 15}°`, // 75°
  'exp-g7-math-4-2-q9': () => `${90 + 45}°`, // 135°
  'exp-g7-math-4-2-q10': () => `${12 / 2} cm`, // 6 cm (perpendicular bisector)

  // WAVE 2: Grade 4 Fractions & Grade 6 Whole Numbers / Roman Numerals (20 Oracles)
  'exp-g4-math-frac-q1': () => '1/4',
  'exp-g4-math-frac-q2': () => '3/4',
  'exp-g4-math-frac-q3': () => 'True',
  'exp-g4-math-frac-q4': () => '1/2',
  'exp-g4-math-frac-q5': () => `${12 / 4} oranges`, // 3 oranges
  'exp-g4-math-frac-q6': () => '1/2 -> One of two equal parts; 1/4 -> One of four equal parts; 3/4 -> Three of four equal parts',
  'exp-g4-math-frac-q7': () => `${(3 / 4) * 16} mangoes`, // 12 mangoes
  'exp-g4-math-frac-q8': () => '2/4',
  'exp-g4-math-frac-q9': () => `${20 / 2} slices`, // 10 slices
  'exp-g4-math-frac-q10': () => `KES ${400 / 4}`, // KES 100

  'exp-g6-math-u1-q1': () => 'Hundred Thousands',
  'exp-g6-math-u1-q2': () => (8 * 100_000).toLocaleString('en-US'), // 800,000
  'exp-g6-math-u1-q3': () => 'False',
  'exp-g6-math-u1-q4': () => (Math.round(648_720 / 10_000) * 10_000).toLocaleString('en-US'), // 650,000
  'exp-g6-math-u1-q5': () => 'XCIV', // 94 in Roman numerals
  'exp-g6-math-u1-q6': () => 'XL -> 40; XC -> 90; CD -> 400',
  'exp-g6-math-u1-q7': () => `${(725_400 + 184_600).toLocaleString('en-US')}`, // 910,000
  'exp-g6-math-u1-q8': () => String(100 - 10 + 5 + 3), // XCVIII = 98
  'exp-g6-math-u1-q9': () => `KES ${(950_000 - 375_000).toLocaleString('en-US')}`, // KES 575,000
  'exp-g6-math-u1-q10': () => 'DCCL', // 750 in Roman numerals

  // =========================================================================
  // WAVE 3: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Division (Equal Sharing & Grouping)
  'exp-g3-math-u5-q1': () => String(20 / 4), // 5
  'exp-g3-math-u5-q2': () => String(24 / 6), // 4
  'exp-g3-math-u5-q3': () => 'True',
  'exp-g3-math-u5-q4': () => String(35 / 5), // 7
  'exp-g3-math-u5-q5': () => `${18 / 3} bananas`, // 6 bananas
  'exp-g3-math-u5-q6': () => '12 ÷ 3 -> 4; 16 ÷ 4 -> 4; 30 ÷ 5 -> 6',
  'exp-g3-math-u5-q7': () => `${28 / 4} learners`, // 7 learners
  'exp-g3-math-u5-q8': () => String(42 / 7), // 6
  'exp-g3-math-u5-q9': () => `${36 / 6} crates`, // 6 crates
  'exp-g3-math-u5-q10': () => `${45 / 5} books`, // 9 books

  // Grade 4 Kenyan Shillings & Market Change
  'exp-g4-math-curr-q1': () => `KES ${100 - 65}`, // KES 35
  'exp-g4-math-curr-q2': () => `KES ${50 + 20 + 20 + 10}`, // KES 100
  'exp-g4-math-curr-q3': () => 'True',
  'exp-g4-math-curr-q4': () => `KES ${200 - 135}`, // KES 65
  'exp-g4-math-curr-q5': () => `KES ${500 - 340}`, // KES 160
  'exp-g4-math-curr-q6': () => 'Two KES 50 notes -> KES 100; Five KES 20 coins -> KES 100; Two KES 200 notes -> KES 400',
  'exp-g4-math-curr-q7': () => `KES ${500 - (120 + 85 + 45)}`, // KES 250
  'exp-g4-math-curr-q8': () => `KES ${1000 - (3 * 150)}`, // KES 550
  'exp-g4-math-curr-q9': () => `${200 / 20} coins`, // 10 coins
  'exp-g4-math-curr-q10': () => `KES ${1000 - (240 + 180 + 130)}`, // KES 450

  // Grade 5 Addition & Subtraction up to 6 Digits
  'exp-g5-math-u2-q1': () => (245_310 + 132_480).toLocaleString('en-US'), // 377,790
  'exp-g5-math-u2-q2': () => (684_500 - 251_300).toLocaleString('en-US'), // 433,200
  'exp-g5-math-u2-q3': () => 'False',
  'exp-g5-math-u2-q4': () => (418_750 + 265_250).toLocaleString('en-US'), // 684,000
  'exp-g5-math-u2-q5': () => (500_000 - 175_400).toLocaleString('en-US'), // 324,600
  'exp-g5-math-u2-q6': () => 'Sum -> Result of addition; Difference -> Result of subtraction; Regrouping -> Carrying or borrowing across places',
  'exp-g5-math-u2-q7': () => `KES ${(345_600 + 289_400).toLocaleString('en-US')}`, // KES 635,000
  'exp-g5-math-u2-q8': () => `${(812_450 - 468_200).toLocaleString('en-US')} seedlings`, // 344,250 seedlings
  'exp-g5-math-u2-q9': () => (900_000 - 345_600 - 254_400).toLocaleString('en-US'), // 300,000
  'exp-g5-math-u2-q10': () => `KES ${(750_000 - 418_500 + 120_000).toLocaleString('en-US')}`, // KES 451,500

  // Grade 6 Divisibility, Prime Factorisation, Squares & Square Roots
  'exp-g6-math-u3-q1': () => String([214, 234, 248, 262].find((n) => n % 2 === 0 && n % 3 === 0)), // 234
  'exp-g6-math-u3-q2': () => (2 ** 2 * 3 ** 2 === 36 ? '2² × 3²' : 'ERR'),
  'exp-g6-math-u3-q3': () => 'True',
  'exp-g6-math-u3-q4': () => String(14 * 14), // 196
  'exp-g6-math-u3-q5': () => String(Math.sqrt(225)), // 15
  'exp-g6-math-u3-q6': () => '13² -> 169; √144 -> 12; Prime factors of 18 -> 2 × 3²',
  'exp-g6-math-u3-q7': () => `${Math.sqrt(169)} m`, // 13 m
  'exp-g6-math-u3-q8': () => String(16 * 16 - 12 * 12), // 112
  'exp-g6-math-u3-q9': () => `${4 * Math.sqrt(256)} m`, // 64 m
  'exp-g6-math-u3-q10': () => `${Math.sqrt(324)} rows`, // 18 rows

  // =========================================================================
  // WAVE 4: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Fractions (Halves, Quarters & Eighths)
  'exp-g3-math-u6-q1': () => '1/2',
  'exp-g3-math-u6-q2': () => '1/8',
  'exp-g3-math-u6-q3': () => 'True',
  'exp-g3-math-u6-q4': () => String(8 / 2), // 4
  'exp-g3-math-u6-q5': () => `${16 / 4} pieces`, // 4 pieces
  'exp-g3-math-u6-q6': () => '1/2 -> One of 2 equal parts; 1/4 -> One of 4 equal parts; 1/8 -> One of 8 equal parts',
  'exp-g3-math-u6-q7': () => `${24 / 8} apples`, // 3 apples
  'exp-g3-math-u6-q8': () => '1/2', // larger than 1/4 and 1/8
  'exp-g3-math-u6-q9': () => `${12 / 4} chapatis`, // 3 chapatis
  'exp-g3-math-u6-q10': () => `${32 / 8} slices`, // 4 slices

  // Grade 4 Whole Numbers up to 10,000
  'exp-g4-math-u1-q1': () => 'Thousands',
  'exp-g4-math-u1-q2': () => (7 * 1000).toLocaleString('en-US'), // 7,000
  'exp-g4-math-u1-q3': () => 'False',
  'exp-g4-math-u1-q4': () => (Math.round(4680 / 100) * 100).toLocaleString('en-US'), // 4,700
  'exp-g4-math-u1-q5': () => (3450 + 2310).toLocaleString('en-US'), // 5,760
  'exp-g4-math-u1-q6': () => '8,000 -> Thousands; 800 -> Hundreds; 80 -> Tens',
  'exp-g4-math-u1-q7': () => `KES ${(9500 - 3250).toLocaleString('en-US')}`, // KES 6,250
  'exp-g4-math-u1-q8': () => (6042).toLocaleString('en-US'), // 6,042
  'exp-g4-math-u1-q9': () => `${(2850 + 3150).toLocaleString('en-US')} books`, // 6,000 books
  'exp-g4-math-u1-q10': () => `KES ${(8400 - 4900).toLocaleString('en-US')}`, // KES 3,500

  // Grade 5 Multiplication & Division of Whole Numbers
  'exp-g5-math-u3-q1': () => (125 * 4).toLocaleString('en-US'), // 500
  'exp-g5-math-u3-q2': () => String(360 / 9), // 40
  'exp-g5-math-u3-q3': () => 'True',
  'exp-g5-math-u3-q4': () => (240 * 15).toLocaleString('en-US'), // 3,600
  'exp-g5-math-u3-q5': () => String(960 / 12), // 80
  'exp-g5-math-u3-q6': () => '25 × 8 -> 200; 480 ÷ 6 -> 80; 15 × 12 -> 180',
  'exp-g5-math-u3-q7': () => `KES ${(45 * 24).toLocaleString('en-US')}`, // KES 1,080
  'exp-g5-math-u3-q8': () => `${750 / 25} boxes`, // 30 boxes
  'exp-g5-math-u3-q9': () => `${18 * 32} desks`, // 576 desks
  'exp-g5-math-u3-q10': () => `${1440 / 16} trays`, // 90 trays

  // Grade 6 Fractions, Decimals, Percentages & Rate of Change
  'exp-g6-math-u4-q1': () => '75%', // 3/4
  'exp-g6-math-u4-q2': () => '0.4', // 2/5
  'exp-g6-math-u4-q3': () => 'True',
  'exp-g6-math-u4-q4': () => `${(0.2 * 450)}`, // 90
  'exp-g6-math-u4-q5': () => '3/5', // 60% as simplest fraction
  'exp-g6-math-u4-q6': () => '25% -> 1/4; 50% -> 0.5; 80% -> 4/5',
  'exp-g6-math-u4-q7': () => `KES ${(2500 - 2500 * 0.2).toLocaleString('en-US')}`, // KES 2,000
  'exp-g6-math-u4-q8': () => `${((600 - 500) / 500) * 100}%`, // 20% increase
  'exp-g6-math-u4-q9': () => `${(36 / 45) * 100}%`, // 80%
  'exp-g6-math-u4-q10': () => `KES ${(1800 + 1800 * 0.15).toLocaleString('en-US')}`, // KES 2,070

  // =========================================================================
  // WAVE 5: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Length (Non-Standard Units & The Metre)
  'exp-g3-math-u7-q1': () => 'Metre',
  'exp-g3-math-u7-q2': () => `${12 + 8} m`, // 20 m
  'exp-g3-math-u7-q3': () => 'True',
  'exp-g3-math-u7-q4': () => `${25 - 9} m`, // 16 m
  'exp-g3-math-u7-q5': () => `${3 * 5} m`, // 15 m
  'exp-g3-math-u7-q6': () => 'Metre rule -> Standard unit; Hand span -> Non-standard unit; Stride -> Non-standard unit',
  'exp-g3-math-u7-q7': () => `${14 + 14 + 6 + 6} m`, // 40 m
  'exp-g3-math-u7-q8': () => `${30 - 12} m`, // 18 m
  'exp-g3-math-u7-q9': () => `${4 * 7} m`, // 28 m
  'exp-g3-math-u7-q10': () => `${18 + 15 + 12} m`, // 45 m

  // Grade 4 Addition of Whole Numbers
  'exp-g4-math-u2-q1': () => (2435 + 1342).toLocaleString('en-US'), // 3,777
  'exp-g4-math-u2-q2': () => (4568 + 2375).toLocaleString('en-US'), // 6,943
  'exp-g4-math-u2-q3': () => 'True',
  'exp-g4-math-u2-q4': () => (3890 + 4210).toLocaleString('en-US'), // 8,100
  'exp-g4-math-u2-q5': () => `KES ${(2750 + 3450).toLocaleString('en-US')}`, // KES 6,200
  'exp-g4-math-u2-q6': () => '1,200 + 800 -> 2,000; 3,500 + 2,500 -> 6,000; 4,250 + 1,750 -> 6,000',
  'exp-g4-math-u2-q7': () => `${(3640 + 2890).toLocaleString('en-US')} seedlings`, // 6,530 seedlings
  'exp-g4-math-u2-q8': () => `KES ${(1850 + 2450 + 1700).toLocaleString('en-US')}`, // KES 6,000
  'exp-g4-math-u2-q9': () => `${(4325 + 3785).toLocaleString('en-US')} books`, // 8,110 books
  'exp-g4-math-u2-q10': () => `KES ${(3950 + 2650 + 1400).toLocaleString('en-US')}`, // KES 8,000

  // Grade 5 Divisibility Tests, Factors, Multiples, GCD & LCM
  'exp-g5-math-u4-q1': () => String([123, 134, 145, 152].find((n) => n % 5 === 0)), // 145
  'exp-g5-math-u4-q2': () => String(6), // GCD of 18 and 24
  'exp-g5-math-u4-q3': () => 'False',
  'exp-g5-math-u4-q4': () => String((8 * 12) / 4), // LCM of 8 and 12 = 24
  'exp-g5-math-u4-q5': () => String(9), // GCD of 27 and 36
  'exp-g5-math-u4-q6': () => 'Divisible by 2 -> Even last digit; Divisible by 3 -> Digit sum multiple of 3; Divisible by 10 -> Last digit 0',
  'exp-g5-math-u4-q7': () => `${(10 * 15) / 5} minutes`, // 30 minutes
  'exp-g5-math-u4-q8': () => `${12} learners`, // GCD(24, 36) = 12
  'exp-g5-math-u4-q9': () => `7:${String((8 * 10) / 2).padStart(2, '0')} a.m.`, // 7:40 a.m.
  'exp-g5-math-u4-q10': () => `${(6 * 9) / 3} days`, // 18 days

  // Grade 6 Length, Perimeter, Parts of Circles & Circumference
  'exp-g6-math-u5-q1': () => `${2 * 7} cm`, // 14 cm (diameter = 2r)
  'exp-g6-math-u5-q2': () => `${Math.round((22 / 7) * 14)} cm`, // 44 cm
  'exp-g6-math-u5-q3': () => 'True',
  'exp-g6-math-u5-q4': () => `${2 * (35 + 22)} m`, // 114 m
  'exp-g6-math-u5-q5': () => `${Math.round(2 * (22 / 7) * 21)} cm`, // 132 cm
  'exp-g6-math-u5-q6': () => 'Radius -> Centre to circumference; Diameter -> Twice the radius; Circumference -> Distance around circle',
  'exp-g6-math-u5-q7': () => `${Math.round((22 / 7) * 42)} m`, // 132 m
  'exp-g6-math-u5-q8': () => `${4 * 28} m`, // 112 m (square perimeter)
  'exp-g6-math-u5-q9': () => `${Math.round((22 / 7) * 70 * 10 / 100)} m`, // 22 m (10 revolutions of 70cm wheel = 2200 cm = 22 m)
  'exp-g6-math-u5-q10': () => `KES ${(2 * (45 + 30) * 200).toLocaleString('en-US')}`, // KES 30,000

  // =========================================================================
  // WAVE 6: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Mass (Comparing Mass & The Kilogram)
  'exp-g3-math-u8-q1': () => 'Kilogram',
  'exp-g3-math-u8-q2': () => `${6 + 9} kg`, // 15 kg
  'exp-g3-math-u8-q3': () => 'True',
  'exp-g3-math-u8-q4': () => `${20 - 7} kg`, // 13 kg
  'exp-g3-math-u8-q5': () => `${4 * 3} kg`, // 12 kg
  'exp-g3-math-u8-q6': () => '1 kg sugar -> Standard mass; Beam balance -> Compares mass; 5 kg flour -> Heavier than 2 kg rice',
  'exp-g3-math-u8-q7': () => `${14 + 11} kg`, // 25 kg
  'exp-g3-math-u8-q8': () => `${18 - 5} kg`, // 13 kg
  'exp-g3-math-u8-q9': () => `${5 * 2 + 4} kg`, // 14 kg
  'exp-g3-math-u8-q10': () => `${50 - 18 - 12} kg`, // 20 kg

  // Grade 4 Subtraction of Whole Numbers
  'exp-g4-math-u3-q1': () => (5846 - 2314).toLocaleString('en-US'), // 3,532
  'exp-g4-math-u3-q2': () => (7420 - 3185).toLocaleString('en-US'), // 4,235
  'exp-g4-math-u3-q3': () => 'False',
  'exp-g4-math-u3-q4': () => (6000 - 2450).toLocaleString('en-US'), // 3,550
  'exp-g4-math-u3-q5': () => `KES ${(8500 - 4750).toLocaleString('en-US')}`, // KES 3,750
  'exp-g4-math-u3-q6': () => '4,500 - 1,500 -> 3,000; 7,200 - 2,200 -> 5,000; 9,000 - 3,500 -> 5,500',
  'exp-g4-math-u3-q7': () => `${(6350 - 2875).toLocaleString('en-US')} bricks`, // 3,475 bricks
  'exp-g4-math-u3-q8': () => `KES ${(9200 - 3650 - 1550).toLocaleString('en-US')}`, // KES 4,000
  'exp-g4-math-u3-q9': () => `${(5400 - 1850).toLocaleString('en-US')} litres`, // 3,550 litres
  'exp-g4-math-u3-q10': () => `KES ${(10000 - 4250 - 2750).toLocaleString('en-US')}`, // KES 3,000

  // Grade 5 Fractions: Operations and Problem Solving
  'exp-g5-math-u5-q1': () => '5/8', // 3/8 + 2/8
  'exp-g5-math-u5-q2': () => '5/6', // 1/2 + 1/3
  'exp-g5-math-u5-q3': () => 'True',
  'exp-g5-math-u5-q4': () => '1/4', // 3/4 - 1/2
  'exp-g5-math-u5-q5': () => '3/10', // (3/5) * (1/2)
  'exp-g5-math-u5-q6': () => '1/2 + 1/4 -> 3/4; 5/6 - 1/3 -> 1/2; 2/3 × 3/4 -> 1/2',
  'exp-g5-math-u5-q7': () => `${(3 / 5) * 40} learners`, // 24 learners
  'exp-g5-math-u5-q8': () => '1/6', // 1 - (1/2 + 1/3)
  'exp-g5-math-u5-q9': () => `${(2 / 3) * 18} litres`, // 12 litres
  'exp-g5-math-u5-q10': () => `KES ${(3 / 4) * 1600}`, // KES 1200

  // Grade 6 Area of Plane Figures (Triangles, Parallelograms, Trapezia & Circles)
  'exp-g6-math-u6-q1': () => `${0.5 * 16 * 9} cm²`, // 72 cm²
  'exp-g6-math-u6-q2': () => `${15 * 8} cm²`, // 120 cm² (parallelogram)
  'exp-g6-math-u6-q3': () => 'True',
  'exp-g6-math-u6-q4': () => `${0.5 * (12 + 18) * 7} cm²`, // 105 cm² (trapezium)
  'exp-g6-math-u6-q5': () => `${Math.round((22 / 7) * 7 * 7)} cm²`, // 154 cm² (circle r=7)
  'exp-g6-math-u6-q6': () => 'Triangle area -> 1/2 × b × h; Parallelogram area -> b × h; Trapezium area -> 1/2 × (a + b) × h',
  'exp-g6-math-u6-q7': () => `${Math.round((22 / 7) * 14 * 14)} m²`, // 616 m²
  'exp-g6-math-u6-q8': () => `${(20 * 14) - (0.5 * 10 * 8)} m²`, // 240 m²
  'exp-g6-math-u6-q9': () => `${(2 * 96) / 16} cm`, // 12 cm height of triangle
  'exp-g6-math-u6-q10': () => `${Math.round(0.5 * (22 / 7) * 14 * 14)} m²`, // 308 m² (semicircle r=14)

  // =========================================================================
  // WAVE 7: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Capacity (Comparing & The Litre)
  'exp-g3-math-u9-q1': () => 'Litre',
  'exp-g3-math-u9-q2': () => `${5 + 7} litres`, // 12 litres
  'exp-g3-math-u9-q3': () => 'True',
  'exp-g3-math-u9-q4': () => `${20 - 8} litres`, // 12 litres
  'exp-g3-math-u9-q5': () => `${3 * 4} litres`, // 12 litres
  'exp-g3-math-u9-q6': () => '1 litre bottle -> Standard capacity; Cup -> Smaller than 1 litre; 20-litre jerrycan -> Holds twenty 1-litre bottles',
  'exp-g3-math-u9-q7': () => `${15 + 9} litres`, // 24 litres
  'exp-g3-math-u9-q8': () => `${30 - 14} litres`, // 16 litres
  'exp-g3-math-u9-q9': () => `${5 * 4} litres`, // 20 litres
  'exp-g3-math-u9-q10': () => `${40 - 15 - 10} litres`, // 15 litres

  // Grade 4 Multiplication of 2-Digit Numbers
  'exp-g4-math-u4-q1': () => String(12 * 11), // 132
  'exp-g4-math-u4-q2': () => String(24 * 12), // 288
  'exp-g4-math-u4-q3': () => 'True',
  'exp-g4-math-u4-q4': () => String(15 * 14), // 210
  'exp-g4-math-u4-q5': () => `${25 * 12} seedlings`, // 300 seedlings
  'exp-g4-math-u4-q6': () => '10 × 23 -> 230; 20 × 15 -> 300; 12 × 12 -> 144',
  'exp-g4-math-u4-q7': () => `KES ${(35 * 12).toLocaleString('en-US')}`, // KES 420
  'exp-g4-math-u4-q8': () => `${18 * 15} books`, // 270 books
  'exp-g4-math-u4-q9': () => `${22 * 16} chairs`, // 352 chairs
  'exp-g4-math-u4-q10': () => `KES ${(40 * 25).toLocaleString('en-US')}`, // KES 1,000

  // Grade 5 Decimals and Percentages
  'exp-g5-math-u6-q1': () => 'Tenths',
  'exp-g5-math-u6-q2': () => String(Number((4.35 + 2.45).toFixed(2))), // 6.8
  'exp-g5-math-u6-q3': () => 'False',
  'exp-g5-math-u6-q4': () => String(Number((9.5 - 3.75).toFixed(2))), // 5.75
  'exp-g5-math-u6-q5': () => '25%', // 0.25 as percentage
  'exp-g5-math-u6-q6': () => '0.5 -> 50%; 0.25 -> 25%; 0.75 -> 75%',
  'exp-g5-math-u6-q7': () => `KES ${(12.5 + 18.75 + 8.75).toFixed(2)}`, // KES 40.00
  'exp-g5-math-u6-q8': () => `${(30 / 100) * 200} trees`, // 60 trees
  'exp-g5-math-u6-q9': () => `${Number((15.4 - 6.85).toFixed(2))} kg`, // 8.55 kg
  'exp-g5-math-u6-q10': () => `${(40 / 50) * 100}%`, // 80%

  // Grade 6 Volume, Capacity, Mass & Density Conversions
  'exp-g6-math-u7-q1': () => `${6 * 5 * 4} cm³`, // 120 cm³
  'exp-g6-math-u7-q2': () => `${(3.5 * 1000).toLocaleString('en-US')} g`, // 3,500 g
  'exp-g6-math-u7-q3': () => 'True',
  'exp-g6-math-u7-q4': () => `${(4.2 * 1000).toLocaleString('en-US')} ml`, // 4,200 ml
  'exp-g6-math-u7-q5': () => `${2.5} tonnes`, // 2,500 kg in tonnes
  'exp-g6-math-u7-q6': () => '1 kg -> 1,000 g; 1 tonne -> 1,000 kg; 1 litre -> 1,000 ml',
  'exp-g6-math-u7-q7': () => `${(10 * 5 * 4)} cm³`, // 200 cm³
  'exp-g6-math-u7-q8': () => `${(2.5 * 1000) / 250} packets`, // 10 packets
  'exp-g6-math-u7-q9': () => `${(6 * 4 * 3 * 1000).toLocaleString('en-US')} litres`, // 72,000 litres
  'exp-g6-math-u7-q10': () => `${(1800 / 900)} g/cm³`, // 2 g/cm³

  // =========================================================================
  // WAVE 8: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Time (Clock Faces, Days & Months)
  'exp-g3-math-u10-q1': () => '7 days',
  'exp-g3-math-u10-q2': () => '12 months',
  'exp-g3-math-u10-q3': () => 'True',
  'exp-g3-math-u10-q4': () => '60 minutes',
  'exp-g3-math-u10-q5': () => '3:30',
  'exp-g3-math-u10-q6': () => '1 week -> 7 days; 1 day -> 24 hours; 1 hour -> 60 minutes',
  'exp-g3-math-u10-q7': () => `${2 * 7} days`, // 14 days
  'exp-g3-math-u10-q8': () => '10:00 a.m.', // 8:00 a.m. + 2 hours
  'exp-g3-math-u10-q9': () => '31 days', // March has 31 days
  'exp-g3-math-u10-q10': () => `${4 * 7} days`, // 28 days

  // Grade 4 Division of Whole Numbers
  'exp-g4-math-u5-q1': () => String(64 / 8), // 8
  'exp-g4-math-u5-q2': () => String(84 / 4), // 21
  'exp-g4-math-u5-q3': () => 'False',
  'exp-g4-math-u5-q4': () => String(96 / 3), // 32
  'exp-g4-math-u5-q5': () => `${75 / 5} books`, // 15 books
  'exp-g4-math-u5-q6': () => '60 ÷ 5 -> 12; 72 ÷ 6 -> 12; 90 ÷ 9 -> 10',
  'exp-g4-math-u5-q7': () => `${120 / 6} seedlings`, // 20 seedlings
  'exp-g4-math-u5-q8': () => '13 remainder 2', // 67 ÷ 5
  'exp-g4-math-u5-q9': () => `KES ${480 / 8}`, // KES 60
  'exp-g4-math-u5-q10': () => `${144 / 12} crates`, // 12 crates

  // Grade 5 Length, Perimeter, and Area
  'exp-g5-math-u7-q1': () => `${(3.5 * 1000).toLocaleString('en-US')} m`, // 3,500 m
  'exp-g5-math-u7-q2': () => `${2 * (14 + 9)} m`, // 46 m
  'exp-g5-math-u7-q3': () => 'True',
  'exp-g5-math-u7-q4': () => `${16 * 8} cm²`, // 128 cm²
  'exp-g5-math-u7-q5': () => `${11 * 11} m²`, // 121 m²
  'exp-g5-math-u7-q6': () => '1 km -> 1,000 m; Rectangle perimeter -> 2(l + w); Rectangle area -> l × w',
  'exp-g5-math-u7-q7': () => `${4 * 15} m`, // 60 m (square perimeter)
  'exp-g5-math-u7-q8': () => `${96 / 12} cm`, // 8 cm width
  'exp-g5-math-u7-q9': () => `${2 * (25 + 15) * 2} m`, // 160 m (2 rounds of wire)
  'exp-g5-math-u7-q10': () => `${(18 * 12) - (6 * 4)} m²`, // 192 m²

  // Grade 6 Time, 24-Hour Clock, Speed, Distance & Travel Graphs
  'exp-g6-math-u8-q1': () => '15:30', // 3:30 p.m. in 24-hour clock
  'exp-g6-math-u8-q2': () => '7:45 p.m.', // 19:45 in 12-hour clock
  'exp-g6-math-u8-q3': () => 'True',
  'exp-g6-math-u8-q4': () => `${300 / 5} km/h`, // 60 km/h
  'exp-g6-math-u8-q5': () => `${75 * 4} km`, // 300 km
  'exp-g6-math-u8-q6': () => '08:00 -> 8:00 a.m.; 14:15 -> 2:15 p.m.; 22:30 -> 10:30 p.m.',
  'exp-g6-math-u8-q7': () => `${360 / 90} hours`, // 4 hours
  'exp-g6-math-u8-q8': () => '13:15', // 09:45 + 3h 30m = 13:15
  'exp-g6-math-u8-q9': () => `${(140 + 160) / (2 + 3)} km/h`, // 60 km/h average speed
  'exp-g6-math-u8-q10': () => 'The vehicle stopped to rest',

  // =========================================================================
  // WAVE 9: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Kenyan Currency & Shopping within KES 1,000
  'exp-g3-math-u11-q1': () => `KES ${2 * 20 + 10}`, // KES 50
  'exp-g3-math-u11-q2': () => `KES ${2 * 50}`, // KES 100
  'exp-g3-math-u11-q3': () => 'True',
  'exp-g3-math-u11-q4': () => `KES ${150 + 200}`, // KES 350
  'exp-g3-math-u11-q5': () => `KES ${200 - 80}`, // KES 120
  'exp-g3-math-u11-q6': () => '2 × KES 50 -> KES 100; 5 × KES 20 -> KES 100; 2 × KES 500 -> KES 1,000',
  'exp-g3-math-u11-q7': () => `KES ${3 * 150}`, // KES 450
  'exp-g3-math-u11-q8': () => `KES ${500 - (140 + 90)}`, // KES 270
  'exp-g3-math-u11-q9': () => `KES ${250 + 180 + 250}`, // KES 680
  'exp-g3-math-u11-q10': () => `KES ${1000 - (420 + 370)}`, // KES 210

  // Grade 4 Fractions: Proper, Equivalent & Comparing
  'exp-g4-math-u6-q1': () => '3/4',
  'exp-g4-math-u6-q2': () => '2/4',
  'exp-g4-math-u6-q3': () => 'True',
  'exp-g4-math-u6-q4': () => '6/8',
  'exp-g4-math-u6-q5': () => '5/6',
  'exp-g4-math-u6-q6': () => '1/2 -> 4/8; 1/3 -> 2/6; 2/5 -> 4/10',
  'exp-g4-math-u6-q7': () => '2/3',
  'exp-g4-math-u6-q8': () => '3/5',
  'exp-g4-math-u6-q9': () => '5/8',
  'exp-g4-math-u6-q10': () => '3/4',

  // Grade 5 Volume, Capacity, and Mass
  'exp-g5-math-u8-q1': () => `${(1 * 1000).toLocaleString('en-US')} ml`, // 1,000 ml
  'exp-g5-math-u8-q2': () => `${(4.5 * 1000).toLocaleString('en-US')} g`, // 4,500 g
  'exp-g5-math-u8-q3': () => 'True',
  'exp-g5-math-u8-q4': () => `${8 * 6 * 5} cm³`, // 240 cm³
  'exp-g5-math-u8-q5': () => `${3500 / 1000} litres`, // 3.5 litres
  'exp-g5-math-u8-q6': () => '1 litre -> 1,000 ml; 1 kg -> 1,000 g; Volume of cuboid -> l × w × h',
  'exp-g5-math-u8-q7': () => `${5 * 5 * 5} cm³`, // 125 cm³
  'exp-g5-math-u8-q8': () => `${3000 / 250} bottles`, // 12 bottles
  'exp-g5-math-u8-q9': () => `${1.5 + 1.25} kg`, // 2.75 kg
  'exp-g5-math-u8-q10': () => `${15 * 8 * 5} cm³`, // 600 cm³

  // Grade 6 Financial Literacy, Bills, Profit & Loss, Simple Interest & Postal Rates
  'exp-g6-math-u9-q1': () => `KES ${800 - 650}`, // KES 150
  'exp-g6-math-u9-q2': () => `KES ${900 - 780}`, // KES 120
  'exp-g6-math-u9-q3': () => 'True',
  'exp-g6-math-u9-q4': () => `KES ${(5000 * 6 * 2) / 100}`, // KES 600
  'exp-g6-math-u9-q5': () => `KES ${3 * 180 + 2 * 130 + 150}`, // KES 950
  'exp-g6-math-u9-q6': () => 'Profit -> Selling Price - Buying Price; Loss -> Buying Price - Selling Price; Simple Interest -> (P × R × T) ÷ 100',
  'exp-g6-math-u9-q7': () => `${((500 - 400) / 400) * 100}%`, // 25%
  'exp-g6-math-u9-q8': () => `KES ${(3000 + (3000 * 6 * 2) / 100).toLocaleString('en-US')}`, // KES 3,360
  'exp-g6-math-u9-q9': () => `KES ${180 + 4 * 60}`, // KES 420
  'exp-g6-math-u9-q10': () => `KES ${2000 - (4 * 125 + 2 * 275 + 400)}`, // KES 550

  // =========================================================================
  // WAVE 10: Grades 3–6 Mathematics Oracles (40 Oracles)
  // =========================================================================
  // Grade 3 Lines (Straight & Curved Lines)
  'exp-g3-math-u12-q1': () => 'Straight line',
  'exp-g3-math-u12-q2': () => 'Curved line',
  'exp-g3-math-u12-q3': () => 'True',
  'exp-g3-math-u12-q4': () => 'Ruler',
  'exp-g3-math-u12-q5': () => `${4} straight lines`, // 4 straight lines on a rectangle/square
  'exp-g3-math-u12-q6': () => 'Edge of a desk -> Straight line; Bicycle wheel rim -> Curved line; Chalkboard frame -> Straight line',
  'exp-g3-math-u12-q7': () => `${3} straight lines`, // 3 straight lines on a triangle
  'exp-g3-math-u12-q8': () => 'Curved line', // Path of a football rolling around a circular track
  'exp-g3-math-u12-q9': () => `${4 + 3} straight lines`, // 7 straight lines (rectangle + triangle)
  'exp-g3-math-u12-q10': () => 'Both straight and curved lines',

  // Grade 4 Decimals: Introduction to Tenths
  'exp-g4-math-u7-q1': () => String(3 / 10), // 0.3
  'exp-g4-math-u7-q2': () => '7/10', // 0.7 as a fraction
  'exp-g4-math-u7-q3': () => 'True', // 10 tenths make 1 whole
  'exp-g4-math-u7-q4': () => (1 + 4 / 10).toFixed(1), // 1.4
  'exp-g4-math-u7-q5': () => '0.8', // Greater of 0.8 and 0.5
  'exp-g4-math-u7-q6': () => '1/10 -> 0.1; 5/10 -> 0.5; 9/10 -> 0.9',
  'exp-g4-math-u7-q7': () => (0.4 + 0.3).toFixed(1), // 0.7
  'exp-g4-math-u7-q8': () => (1.0 - 0.6).toFixed(1), // 0.4
  'exp-g4-math-u7-q9': () => `${(2.3 + 1.4).toFixed(1)} m`, // 3.7 m
  'exp-g4-math-u7-q10': () => `${(5.8 - 2.3).toFixed(1)} litres`, // 3.5 litres

  // Grade 5 Time, Travel, and Financial Literacy
  'exp-g5-math-u9-q1': () => `${2 * 60 + 30} minutes`, // 150 minutes
  'exp-g5-math-u9-q2': () => '14:00', // 2:00 p.m. in 24-hour clock
  'exp-g5-math-u9-q3': () => 'True', // Budget helps track income and expenses
  'exp-g5-math-u9-q4': () => `${240 / 4} km/h`, // 60 km/h
  'exp-g5-math-u9-q5': () => `KES ${500 - 345}`, // KES 155 change
  'exp-g5-math-u9-q6': () => '1 hour -> 60 minutes; 09:00 -> 9:00 a.m.; 18:00 -> 6:00 p.m.',
  'exp-g5-math-u9-q7': () => '11:45 a.m.', // 08:15 a.m. + 3h 30m
  'exp-g5-math-u9-q8': () => `KES ${4 * 85 + 2 * 120}`, // KES 580 total bill
  'exp-g5-math-u9-q9': () => `${65 * 3} km`, // 195 km distance
  'exp-g5-math-u9-q10': () => `KES ${1500 - (4 * 180 + 3 * 160)}`, // KES 300 saved

  // Grade 6 Angles, Parallel Lines, Transversals & Polygons
  'exp-g6-math-u10-q1': () => `${90}°`, // Right angle
  'exp-g6-math-u10-q2': () => `${180 - 65}°`, // 115° (supplementary angle)
  'exp-g6-math-u10-q3': () => 'True', // Angles in a triangle add up to 180°
  'exp-g6-math-u10-q4': () => `${180 - (50 + 60)}°`, // 70° (third angle of triangle)
  'exp-g6-math-u10-q5': () => `${360 - (90 + 90 + 110)}°`, // 70° (fourth angle of quadrilateral)
  'exp-g6-math-u10-q6': () => 'Acute angle -> Less than 90°; Right angle -> Exactly 90°; Obtuse angle -> Between 90° and 180°',
  'exp-g6-math-u10-q7': () => `${(5 - 2) * 180}°`, // 540° (interior angle sum of a pentagon)
  'exp-g6-math-u10-q8': () => `${65}°`, // Alternate interior angle equals 65°
  'exp-g6-math-u10-q9': () => `${((6 - 2) * 180) / 6}°`, // 120° (each interior angle of a regular hexagon)
  'exp-g6-math-u10-q10': () => `${180 - 125}°` // 55° (co-interior angle on parallel railway lines)
};

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const sa = tokenize(a);
  const sb = tokenize(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter++;
  return inter / (sa.size + sb.size - inter);
}

function avgWordsPerSentence(text: string): number {
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return 0;
  const totalWords = sentences.reduce((acc, s) => acc + s.split(/\s+/).length, 0);
  return totalWords / sentences.length;
}

export interface LessonQaResult {
  lessonId: string;
  gradeId: string;
  learningArea: string;
  subStrand: string;
  verificationStatus: string;
  questionCount: number;
  questionsPassed: number;
  mathOraclesChecked: number;
  mathOraclesPassed: number;
  passed: boolean;
  failures: string[];
}

export interface BatchQualityGateResult {
  batchId: string;
  passed: boolean;
  tfTotal: number;
  tfTrueCount: number;
  tfTruePct: number | null;
  fourOptTotal: number;
  longestCorrectCount: number;
  longestCorrectPct: number | null;
  shortestCorrectCount: number;
  shortestCorrectPct: number | null;
  lengthTieLongestCount: number;
  lengthTieShortestCount: number;
  lengthTieAnyCount: number;
  lengthTieAnyPct: number | null;
  positionCounts: [number, number, number, number];
  maxPositionLabel: string | null;
  maxPositionPct: number | null;
  unrenderableOrUngradableCount: number;
  failures: string[];
}

export interface AnswerLengthGroupResult {
  group: string;
  textFourOptTotal: number;
  numericFourOptSkipped: number;
  judged: boolean;
  longestCorrectCount: number;
  longestCorrectPct: number | null;
  longestOrTiedCount: number;
  longestOrTiedPct: number | null;
  shortestCorrectCount: number;
  shortestCorrectPct: number | null;
  shortestOrTiedCount: number;
  shortestOrTiedPct: number | null;
  lengthTieLongestCount: number;
  lengthTieShortestCount: number;
  lengthTieAnyCount: number;
  lengthTieAnyPct: number | null;
  passed: boolean;
  failures: string[];
}

export interface CorpusAnswerLengthGate {
  passed: boolean;
  overall: AnswerLengthGroupResult;
  byGrade: AnswerLengthGroupResult[];
  bySubject: AnswerLengthGroupResult[];
}

export function isNumericOrMathOption(opt: string): boolean {
  const s = opt.trim();
  if (!s) return false;
  // Pure Roman numerals (e.g. XCIV, DCCL)
  if (/^[IVXLCDM]+$/.test(s)) return true;
  // Strip leading currency (KES / Ksh) and/or a single trailing measurement/countable unit
  const stripped = s
    .replace(/^(?:KES|Ksh\.?|Kshs\.?|Sh\.?)\s+/i, '')
    .replace(/\s+(?:cm²|cm³|m²|m³|km\/h|m\/s|a\.m\.|p\.m\.|°C|ha|km|cm|mm|dm|m|kg|g|ml|l|K|litres?|hours?|minutes?|seconds?|days?|weeks?|months?|years?|trees?|mangoes?|oranges?|bananas?|eggs?|desks?|books?|seedlings?|learners?|packets?|bottles?|pieces?|tiles?|jerrycans?|crates?|slices?|shillings?|notes?|coins?|pupils?|bags?|sacks?|metres?|kilometres?|centimetres?|grams?|kilograms?)$/i, '')
    .trim();
  // Pure number, decimal, thousands-grouped number, fraction, percentage, degree, time, or short math expression containing digits
  if (/\d/.test(stripped) && /^[+-]?[\d,.\s/×÷+\-^²³√°%≤≥<>:=()a-zA-Z]{1,18}$/.test(stripped)) {
    // Reject prose phrases that just happen to contain a digit (e.g. "Step 1: Add the ones")
    const wordTokens = stripped.match(/[A-Za-z]{3,}/g) || [];
    if (wordTokens.length === 0) return true;
  }
  return false;
}

export interface BatchQaSummary {
  generatedAt: string;
  verdict: 'PASS' | 'FAIL';
  totalBatches: number;
  batchesPassed: number;
  totalLessons: number;
  lessonsPassed: number;
  totalQuestions: number;
  questionsPassed: number;
  mathOraclesChecked: number;
  mathOraclesPassed: number;
  corpusAnswerLengthGate: CorpusAnswerLengthGate;
  batchResults: BatchQualityGateResult[];
  lessonResults: LessonQaResult[];
}

function buildSyntheticPublishedItem(lesson: ExpansionLesson): ContentReviewItem {
  const now = new Date().toISOString();
  return {
    id: lesson.id,
    itemType: 'LESSON',
    gradeId: lesson.gradeId,
    learningArea: lesson.learningArea,
    strand: lesson.strand,
    subStrand: lesson.subStrand,
    topicId: lesson.subStrandCode,
    topicTitle: lesson.title,
    scopeStatus: lesson.provenance.verificationStatus === 'KICD_VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
    scopeSourceUrls: [lesson.provenance.sourceUrlOrDocId],
    difficulty: lesson.difficulty,
    status: 'PUBLISHED',
    currentVersion: 1,
    publishedVersion: 1,
    publishedVersionId: `${lesson.id}-v1-qa`,
    publishedContentHash: 'qa-check',
    content: {
      title: lesson.title,
      introduction: lesson.introduction,
      learningObjectives: [lesson.learningOutcome],
      learning_objectives: [lesson.learningOutcome],
      explanation: lesson.explanation,
      workedExamples: lesson.workedExamples,
      practiceQuestions: lesson.practiceQuestions
    },
    qualityChecks: {
      checks_passed: true,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0,
      similarity_sources_compared: [],
      similarity_note: 'QA check',
      kenyan_context_ok: true,
      scope_status: lesson.provenance.verificationStatus === 'KICD_VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
      failure_reasons: []
    },
    provenance: {
      source_ids: [lesson.inventoryRecordId],
      scope_use_only: lesson.provenance.verificationStatus !== 'KICD_VERIFIED',
      licence: 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: lesson.provenance.generatedAt,
      model: 'qa-check',
      reviewer: 'qa-check-admin',
      status: 'PUBLISHED'
    },
    createdAt: now,
    updatedAt: now
  };
}

export function validateExpansionBatches(
  batches: ExpansionBatch[],
  inventoryPath = path.resolve(process.cwd(), 'docs/curriculum/inventory/grades-1-9-inventory.json')
): BatchQaSummary {
  const invRaw = JSON.parse(fs.readFileSync(inventoryPath, 'utf-8'));
  const invRecords: any[] = invRaw.records || invRaw;
  const invById = new Map<string, any>();
  for (const r of invRecords) invById.set(r.id, r);

  const seenLessonIds = new Set<string>();
  const seenQuestionIds = new Set<string>();
  const allPrompts: Array<{ id: string; prompt: string }> = [];
  const lessonResults: LessonQaResult[] = [];
  const batchResults: BatchQualityGateResult[] = [];

  let totalQuestions = 0;
  let totalQuestionsPassed = 0;
  let totalMathChecked = 0;
  let totalMathPassed = 0;

  type LengthAcc = {
    textFourOptTotal: number;
    numericFourOptSkipped: number;
    longestCorrectCount: number;
    shortestCorrectCount: number;
    lengthTieLongestCount: number;
    lengthTieShortestCount: number;
    lengthTieAnyCount: number;
  };
  const emptyAcc = (): LengthAcc => ({
    textFourOptTotal: 0,
    numericFourOptSkipped: 0,
    longestCorrectCount: 0,
    shortestCorrectCount: 0,
    lengthTieLongestCount: 0,
    lengthTieShortestCount: 0,
    lengthTieAnyCount: 0
  });
  const overallLengthAcc = emptyAcc();
  const byGradeLengthAcc = new Map<string, LengthAcc>();
  const bySubjectLengthAcc = new Map<string, LengthAcc>();
  const getOrInit = (map: Map<string, LengthAcc>, key: string): LengthAcc => {
    let acc = map.get(key);
    if (!acc) {
      acc = emptyAcc();
      map.set(key, acc);
    }
    return acc;
  };

  for (const batch of batches) {
    let tfTotal = 0;
    let tfTrueCount = 0;
    let fourOptTotal = 0;
    let longestCorrectCount = 0;
    let shortestCorrectCount = 0;
    let lengthTieLongestCount = 0;
    let lengthTieShortestCount = 0;
    let lengthTieAnyCount = 0;
    const positionCounts: [number, number, number, number] = [0, 0, 0, 0];
    let unrenderableOrUngradableCount = 0;
    const batchFailures: string[] = [];

    for (const lesson of batch.lessons) {
      const failures: string[] = [];
      const syntheticPublished = buildSyntheticPublishedItem(lesson);
      const learnerDto = toLearnerLesson(syntheticPublished);
      const learnerQById = new Map(learnerDto.practiceQuestions.map((lq) => [lq.id, lq]));

      // 1. Unique Lesson ID
      if (seenLessonIds.has(lesson.id)) failures.push(`Duplicate lesson ID: ${lesson.id}`);
      seenLessonIds.add(lesson.id);

      // 2. Curriculum mapping validity against inventory
      const invRec = invById.get(lesson.inventoryRecordId);
      if (!invRec) {
        failures.push(`Inventory record not found: ${lesson.inventoryRecordId}`);
      } else {
        if (invRec.grade_id !== lesson.gradeId) {
          failures.push(`Grade mismatch: lesson=${lesson.gradeId}, inventory=${invRec.grade_id}`);
        }
        // 12. Unsupported curriculum claims guard
        if (
          lesson.provenance.verificationStatus === 'KICD_VERIFIED' &&
          invRec.verification_status !== 'KICD_VERIFIED'
        ) {
          failures.push(
            `UNSUPPORTED CLAIM: Lesson claims KICD_VERIFIED but inventory record is ${invRec.verification_status}`
          );
        }
        if (lesson.provenance.verificationStatus !== invRec.verification_status) {
          failures.push(
            `Provenance mismatch: lesson=${lesson.provenance.verificationStatus}, inventory=${invRec.verification_status}`
          );
        }
      }

      // 3. Required 16 lesson fields completeness
      if (!lesson.title || lesson.title.length < 6) failures.push('Missing or too-short title');
      if (!lesson.introduction || lesson.introduction.length < 30) failures.push('Missing/short introduction');
      if (!lesson.explanation || lesson.explanation.length < 80) failures.push('Missing/short explanation');
      if (!lesson.workedExamples || lesson.workedExamples.length < 2) failures.push('Need >= 2 worked examples');
      if (!lesson.kenyanContext || lesson.kenyanContext.length < 25) failures.push('Missing/short Kenyan context');
      if (!lesson.guidedPractice?.instructions) failures.push('Missing guidedPractice');
      if (!lesson.independentPractice?.instructions) failures.push('Missing independentPractice');
      if (!lesson.keyTakeaways || lesson.keyTakeaways.length < 3) failures.push('Need >= 3 keyTakeaways');
      if (!lesson.estimatedDurationMinutes || lesson.estimatedDurationMinutes < 5) failures.push('Invalid duration');
      if (!lesson.provenance?.sourceUrlOrDocId) failures.push('Missing source provenance URL/doc ID');

      // 4. Reading-level appropriateness (sentence length bounds by grade)
      const gradeNum = Number(lesson.gradeId.replace('grade-', '')) || 5;
      const avgSent = avgWordsPerSentence(`${lesson.introduction} ${lesson.explanation}`);
      if (gradeNum <= 3 && avgSent > 24) {
        failures.push(`Reading level too dense for Grade ${gradeNum} (avg ${avgSent.toFixed(1)} words/sentence)`);
      }

      // 5. Question bank completeness & progression
      const qs = lesson.practiceQuestions || [];
      if (qs.length < 10) failures.push(`Expected >= 10 quality questions, found ${qs.length}`);

      const diffs = new Set(qs.map((q) => q.difficulty));
      if (!diffs.has('FOUNDATION') || !diffs.has('CORE') || !diffs.has('CHALLENGE')) {
        failures.push('Missing FOUNDATION / CORE / CHALLENGE progression');
      }
      const qTypes = new Set(qs.map((q) => q.type));
      if (qTypes.size < 4) {
        failures.push(`Expected diverse question types (>= 4), found ${qTypes.size}`);
      }

      let qPassed = 0;
      let mathChecked = 0;
      let mathPassed = 0;

      for (const q of qs) {
        totalQuestions++;
        const qErrors: string[] = [];

        if (seenQuestionIds.has(q.id)) qErrors.push(`Duplicate question ID ${q.id}`);
        seenQuestionIds.add(q.id);

        if (!q.prompt || q.prompt.length < 12) qErrors.push(`Short/missing prompt in ${q.id}`);
        if (!q.correctAnswer || !q.correctAnswer.trim()) qErrors.push(`Missing correctAnswer in ${q.id}`);
        if (!q.explanation || q.explanation.length < 15) qErrors.push(`Missing explanation in ${q.id}`);
        if (!q.commonMisconception || q.commonMisconception.length < 10) {
          qErrors.push(`Missing commonMisconception in ${q.id}`);
        }
        if (!q.outcomeCode) qErrors.push(`Missing outcomeCode in ${q.id}`);
        if (!q.marks || q.marks < 1) qErrors.push(`Invalid marks in ${q.id}`);

        // Distractor quality & single correct answer validation
        const choiceTypes = new Set([
          'MULTIPLE_CHOICE',
          'TRUE_FALSE',
          'PROBLEM_SOLVING',
          'APPLICATION_REASONING',
          'SCENARIO'
        ]);
        if (choiceTypes.has(q.type)) {
          const opts = q.options || [];
          const minOpts = q.type === 'TRUE_FALSE' ? 2 : 4;
          if (opts.length < minOpts) qErrors.push(`${q.id}: expected >= ${minOpts} options`);
          if (new Set(opts.map((o) => o.trim().toLowerCase())).size !== opts.length) {
            qErrors.push(`${q.id}: duplicate distractors detected`);
          }
          const exactMatches = opts.filter((o) => o === q.correctAnswer).length;
          if (exactMatches !== 1) {
            qErrors.push(`${q.id}: expected exactly 1 exact option match for correctAnswer, found ${exactMatches}`);
          }
          if (opts.some((o) => /all of the above|none of the above/i.test(o))) {
            qErrors.push(`${q.id}: weak distractor ("all/none of the above")`);
          }
        }

        // Independent mathematical recomputation
        const oracleFn = MATH_RECOMPUTATION_ORACLES[q.oracleKey || q.id];
        if (oracleFn) {
          mathChecked++;
          totalMathChecked++;
          const recomputed = oracleFn();
          if (recomputed !== q.correctAnswer) {
            qErrors.push(`${q.id}: MATH MISMATCH stored="${q.correctAnswer}" vs recomputed="${recomputed}"`);
          } else {
            mathPassed++;
            totalMathPassed++;
          }
        }

        // App renderability & server-authoritative gradability check
        let appCheckFailed = false;
        if (!SUPPORTED_APP_QUESTION_TYPES.has(q.type)) {
          qErrors.push(`${q.id}: APP_UNRENDERABLE unsupported question type "${q.type}"`);
          appCheckFailed = true;
        } else {
          const lq = learnerQById.get(q.id);
          if (!lq) {
            qErrors.push(`${q.id}: APP_UNRENDERABLE missing from toLearnerLesson() practiceQuestions`);
            appCheckFailed = true;
          } else if (q.type === 'MATCHING') {
            const parsed = parseMatchingPairsFromAnswer(q.correctAnswer);
            if (lq.inputMode !== 'MATCHING' || !lq.matchingItems || parsed.length < 2) {
              qErrors.push(`${q.id}: APP_UNRENDERABLE MATCHING question cannot parse >= 2 matchingPairs`);
              appCheckFailed = true;
            } else {
              const structuredAns = parsed.map((p) => ({ leftId: p.leftId, rightId: p.rightId }));
              const goodEval = evaluatePublishedLessonAnswer(syntheticPublished, q.id, structuredAns);
              const badEval = evaluatePublishedLessonAnswer(syntheticPublished, q.id, [{ leftId: 'left-1', rightId: 'wrong' }]);
              if (!goodEval?.isCorrect || badEval?.isCorrect !== false) {
                qErrors.push(`${q.id}: APP_UNGRADABLE MATCHING failed structured grading check`);
                appCheckFailed = true;
              }
            }
          } else {
            if (lq.inputMode === 'OPTIONS' && (!lq.options || lq.options.length < 2)) {
              qErrors.push(`${q.id}: APP_UNRENDERABLE OPTIONS question has < 2 options`);
              appCheckFailed = true;
            } else {
              const goodEval = evaluatePublishedLessonAnswer(syntheticPublished, q.id, q.correctAnswer);
              const badEval = evaluatePublishedLessonAnswer(syntheticPublished, q.id, '__IMPOSSIBLE_WRONG_ANSWER__');
              if (!goodEval?.isCorrect || badEval?.isCorrect !== false) {
                qErrors.push(`${q.id}: APP_UNGRADABLE failed canonical/wrong grading check`);
                appCheckFailed = true;
              }
            }
          }
        }
        if (appCheckFailed) unrenderableOrUngradableCount++;

        // Track batch-level psychometric bias metrics
        if (q.type === 'TRUE_FALSE') {
          tfTotal++;
          if (q.correctAnswer.trim().toLowerCase() === 'true') tfTrueCount++;
        }
        if (Array.isArray(q.options) && q.options.length === 4) {
          fourOptTotal++;
          const correctIdx = q.options.findIndex((o) => o === q.correctAnswer);
          if (correctIdx >= 0 && correctIdx <= 3) {
            positionCounts[correctIdx]++;
            const numericQuestion = q.options.every((o) => isNumericOrMathOption(o));
            const gradeAcc = getOrInit(byGradeLengthAcc, lesson.gradeId);
            const subjAcc = getOrInit(bySubjectLengthAcc, lesson.learningArea);
            if (numericQuestion) {
              overallLengthAcc.numericFourOptSkipped++;
              gradeAcc.numericFourOptSkipped++;
              subjAcc.numericFourOptSkipped++;
            } else {
              const correctLen = q.correctAnswer.trim().length;
              const otherLens = q.options
                .filter((_, idx) => idx !== correctIdx)
                .map((o) => o.trim().length);
              const maxOtherLen = Math.max(...otherLens);
              const minOtherLen = Math.min(...otherLens);
              const isLong = correctLen > maxOtherLen;
              const isTieLong = correctLen === maxOtherLen;
              const isShort = correctLen < minOtherLen;
              const isTieShort = correctLen === minOtherLen;
              const isTieAny = otherLens.some((l) => l === correctLen);

              if (isLong) longestCorrectCount++;
              else if (isTieLong) lengthTieLongestCount++;
              if (isShort) shortestCorrectCount++;
              else if (isTieShort) lengthTieShortestCount++;
              if (isTieAny) lengthTieAnyCount++;

              for (const acc of [overallLengthAcc, gradeAcc, subjAcc]) {
                acc.textFourOptTotal++;
                if (isLong) acc.longestCorrectCount++;
                else if (isTieLong) acc.lengthTieLongestCount++;
                if (isShort) acc.shortestCorrectCount++;
                else if (isTieShort) acc.lengthTieShortestCount++;
                if (isTieAny) acc.lengthTieAnyCount++;
              }
            }
          }
        }

        // Duplicate / near-duplicate prompt detection
        for (const prev of allPrompts) {
          if (prev.prompt.toLowerCase() === q.prompt.toLowerCase()) {
            qErrors.push(`${q.id}: exact duplicate prompt with ${prev.id}`);
          } else if (jaccardSimilarity(prev.prompt, q.prompt) >= 0.78) {
            qErrors.push(`${q.id}: near-duplicate prompt with ${prev.id}`);
          }
        }
        allPrompts.push({ id: q.id, prompt: q.prompt });

        if (qErrors.length === 0) {
          qPassed++;
          totalQuestionsPassed++;
        } else {
          failures.push(...qErrors);
        }
      }

      lessonResults.push({
        lessonId: lesson.id,
        gradeId: lesson.gradeId,
        learningArea: lesson.learningArea,
        subStrand: lesson.subStrand,
        verificationStatus: lesson.provenance.verificationStatus,
        questionCount: qs.length,
        questionsPassed: qPassed,
        mathOraclesChecked: mathChecked,
        mathOraclesPassed: mathPassed,
        passed: failures.length === 0,
        failures
      });
    }

    // Batch-level psychometric & app-compatibility gates
    const tfTruePct = tfTotal > 0 ? Math.round((tfTrueCount / tfTotal) * 1000) / 10 : null;
    if (tfTotal > 0 && (tfTrueCount / tfTotal < 0.4 || tfTrueCount / tfTotal > 0.6)) {
      batchFailures.push(
        `TF_BIAS: True answers = ${tfTrueCount}/${tfTotal} (${tfTruePct}%) outside allowed 40%-60% range`
      );
    }

    const longestCorrectPct =
      fourOptTotal > 0 ? Math.round((longestCorrectCount / fourOptTotal) * 1000) / 10 : null;
    const shortestCorrectPct =
      fourOptTotal > 0 ? Math.round((shortestCorrectCount / fourOptTotal) * 1000) / 10 : null;
    const lengthTieAnyPct =
      fourOptTotal > 0 ? Math.round((lengthTieAnyCount / fourOptTotal) * 1000) / 10 : null;

    const posLabels = ['A', 'B', 'C', 'D'];
    let maxPosIdx = 0;
    for (let i = 1; i < 4; i++) {
      if (positionCounts[i] > positionCounts[maxPosIdx]) maxPosIdx = i;
    }
    const maxPosCount = positionCounts[maxPosIdx];
    const maxPositionPct = fourOptTotal > 0 ? Math.round((maxPosCount / fourOptTotal) * 1000) / 10 : null;
    if (fourOptTotal > 0 && maxPosCount / fourOptTotal > 0.35) {
      batchFailures.push(
        `POSITION_BIAS: Position ${posLabels[maxPosIdx]} holds ${maxPosCount}/${fourOptTotal} (${maxPositionPct}%) of 4-option correct answers (> 35%)`
      );
    }

    if (unrenderableOrUngradableCount > 0) {
      batchFailures.push(
        `APP_RENDER_GRADE_FAIL: ${unrenderableOrUngradableCount} question(s) cannot be rendered and graded by the app`
      );
    }

    batchResults.push({
      batchId: batch.batchId,
      passed: batchFailures.length === 0,
      tfTotal,
      tfTrueCount,
      tfTruePct,
      fourOptTotal,
      longestCorrectCount,
      longestCorrectPct,
      shortestCorrectCount,
      shortestCorrectPct,
      lengthTieLongestCount,
      lengthTieShortestCount,
      lengthTieAnyCount,
      lengthTieAnyPct,
      positionCounts,
      maxPositionLabel: fourOptTotal > 0 ? posLabels[maxPosIdx] : null,
      maxPositionPct,
      unrenderableOrUngradableCount,
      failures: batchFailures
    });
  }

  const finalizeLengthGroup = (group: string, acc: LengthAcc): AnswerLengthGroupResult => {
    const n = acc.textFourOptTotal;
    const judged = n >= 100;
    const longestCorrectPct = n > 0 ? Math.round((acc.longestCorrectCount / n) * 1000) / 10 : null;
    const longestOrTiedCount = acc.longestCorrectCount + acc.lengthTieLongestCount;
    const longestOrTiedPct = n > 0 ? Math.round((longestOrTiedCount / n) * 1000) / 10 : null;
    const shortestCorrectPct = n > 0 ? Math.round((acc.shortestCorrectCount / n) * 1000) / 10 : null;
    const shortestOrTiedCount = acc.shortestCorrectCount + acc.lengthTieShortestCount;
    const shortestOrTiedPct = n > 0 ? Math.round((shortestOrTiedCount / n) * 1000) / 10 : null;
    const lengthTieAnyPct = n > 0 ? Math.round((acc.lengthTieAnyCount / n) * 1000) / 10 : null;
    const failures: string[] = [];
    if (judged) {
      if (longestOrTiedCount / n > 0.4) {
        failures.push(
          `LONGEST_OR_TIED_BIAS: ${longestOrTiedCount}/${n} (${longestOrTiedPct}%) > 40%`
        );
      }
      if (shortestOrTiedCount / n > 0.4) {
        failures.push(
          `SHORTEST_OR_TIED_BIAS: ${shortestOrTiedCount}/${n} (${shortestOrTiedPct}%) > 40%`
        );
      }
    }
    return {
      group,
      textFourOptTotal: n,
      numericFourOptSkipped: acc.numericFourOptSkipped,
      judged,
      longestCorrectCount: acc.longestCorrectCount,
      longestCorrectPct,
      longestOrTiedCount,
      longestOrTiedPct,
      shortestCorrectCount: acc.shortestCorrectCount,
      shortestCorrectPct,
      shortestOrTiedCount,
      shortestOrTiedPct,
      lengthTieLongestCount: acc.lengthTieLongestCount,
      lengthTieShortestCount: acc.lengthTieShortestCount,
      lengthTieAnyCount: acc.lengthTieAnyCount,
      lengthTieAnyPct,
      passed: failures.length === 0,
      failures
    };
  };

  const overallLength = finalizeLengthGroup('ALL_CORPUS', overallLengthAcc);
  const byGradeLength = Array.from(byGradeLengthAcc.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([g, acc]) => finalizeLengthGroup(g, acc));
  const bySubjectLength = Array.from(bySubjectLengthAcc.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([s, acc]) => finalizeLengthGroup(s, acc));
  const corpusAnswerLengthGate: CorpusAnswerLengthGate = {
    passed:
      overallLength.passed &&
      byGradeLength.every((r) => r.passed) &&
      bySubjectLength.every((r) => r.passed),
    overall: overallLength,
    byGrade: byGradeLength,
    bySubject: bySubjectLength
  };

  const lessonsPassed = lessonResults.filter((r) => r.passed).length;
  const batchesPassed = batchResults.filter((r) => r.passed).length;
  return {
    generatedAt: new Date().toISOString(),
    verdict:
      lessonsPassed === lessonResults.length &&
      totalQuestionsPassed === totalQuestions &&
      batchesPassed === batchResults.length &&
      corpusAnswerLengthGate.passed
        ? 'PASS'
        : 'FAIL',
    totalBatches: batches.length,
    batchesPassed,
    totalLessons: lessonResults.length,
    lessonsPassed,
    totalQuestions,
    questionsPassed: totalQuestionsPassed,
    mathOraclesChecked: totalMathChecked,
    mathOraclesPassed: totalMathPassed,
    corpusAnswerLengthGate,
    batchResults,
    lessonResults
  };
}
