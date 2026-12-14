export const comprehensiveGrade5: any = {
  "id": "grade-5",
  "code": "G5",
  "name": {
    "en": "Grade 5",
    "sw": "Gredi ya 5"
  },
  "band": "UPPER_PRIMARY",
  "description": {
    "en": "Intermediate problem-solving, science, technology, agriculture, and languages.",
    "sw": "Mtaala wa Grade 5 kulingana na KICD."
  },
  "order": 5,
  "subjects": [
    {
      "id": "la-math-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-MATH",
      "title": {
        "en": "Mathematics",
        "sw": "Hisabati"
      },
      "description": {
        "en": "Large whole numbers, operations, factors & multiples, fractions & decimals, measurements, geometry, data handling, and financial budgeting.",
        "sw": "Mtaala wa Hisabati kwa Grade 5"
      },
      "icon": "Calculator",
      "color": "#10b981",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 1,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-math-numbers",
          "subjectId": "la-math-g5",
          "code": "MATH-G5-STR-01",
          "title": {
            "en": "Numbers and Operations",
            "sw": "Nambari na Matendo Yake"
          },
          "description": {
            "en": "Whole numbers up to 1,000,000, operations, divisibility, factors, multiples, fractions, decimals, percentages, and Roman numerals.",
            "sw": "Nambari na Matendo Yake"
          },
          "icon": "hash",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-math-u1",
              "strandId": "strand-g5-math-numbers",
              "code": "MATH-G5-STR-01-SS1",
              "title": {
                "en": "Whole Numbers: Place Value, Rounding & Roman Numerals",
                "sw": "Whole Numbers: Place Value, Rounding & Roman Numerals"
              },
              "description": {
                "en": "Counting, reading, and writing numbers up to 1,000,000 in symbols and words; identifying place value and total value of digits in numbers up to 1,000,000; rounding off large numbers to the nearest tens, hundreds, thousands, and ten thousands; reading and writing Roman numerals up to C (100) using addition and subtraction principles (I, V, X, L, C).",
                "sw": "Counting, reading, and writing numbers up to 1,000,000 in symbols and words; identifying place value and total value of digits in numbers up to 1,000,000; rounding off large numbers to the nearest tens, hundreds, thousands, and ten thousands; reading and writing Roman numerals up to C (100) using addition and subtraction principles (I, V, X, L, C)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u1-m1",
                  "subStrandId": "substrand-g5-math-u1",
                  "order": 1,
                  "title": {
                    "en": "Millionaire Number Explorer Quest",
                    "sw": "Millionaire Number Explorer Quest"
                  },
                  "description": {
                    "en": "Venture into large numbers up to 1,000,000, decode place value charts from Kenyan county census records, and master total values!",
                    "sw": "Millionaire Number Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Venture into large numbers up to 1,000,000, decode place value charts from Kenyan county census records, and master total values!",
                    "sw": "Millionaire Number Explorer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-million-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u1-m2",
                  "subStrandId": "substrand-g5-math-u1",
                  "order": 2,
                  "title": {
                    "en": "Rounding Master & Roman Century Quest",
                    "sw": "Rounding Master & Roman Century Quest"
                  },
                  "description": {
                    "en": "Round off large quantities to estimate budgets accurately and crack ancient Roman numerals all the way to C (100)!",
                    "sw": "Rounding Master & Roman Century Quest"
                  },
                  "storyContext": {
                    "en": "Round off large quantities to estimate budgets accurately and crack ancient Roman numerals all the way to C (100)!",
                    "sw": "Rounding Master & Roman Century Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-roman-centurion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u2",
              "strandId": "strand-g5-math-numbers",
              "code": "MATH-G5-STR-01-SS2",
              "title": {
                "en": "Addition and Subtraction of Whole Numbers up to 6 Digits",
                "sw": "Addition and Subtraction of Whole Numbers up to 6 Digits"
              },
              "description": {
                "en": "Performing addition of up to 6-digit numbers with and without regrouping; performing subtraction of up to 6-digit numbers with and without regrouping; solving multi-step word problems involving real-life Kenyan situations such as coffee cooperative revenues, school textbook distribution, road construction budgets, and tree planting campaigns; estimating sums and differences using rounding off.",
                "sw": "Performing addition of up to 6-digit numbers with and without regrouping; performing subtraction of up to 6-digit numbers with and without regrouping; solving multi-step word problems involving real-life Kenyan situations such as coffee cooperative revenues, school textbook distribution, road construction budgets, and tree planting campaigns; estimating sums and differences using rounding off."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u2-m1",
                  "subStrandId": "substrand-g5-math-u2",
                  "order": 1,
                  "title": {
                    "en": "Six-Digit Sum Safari Quest",
                    "sw": "Six-Digit Sum Safari Quest"
                  },
                  "description": {
                    "en": "Combine massive harvest totals and county figures with flawless regrouping up to 1,000,000!",
                    "sw": "Six-Digit Sum Safari Quest"
                  },
                  "storyContext": {
                    "en": "Combine massive harvest totals and county figures with flawless regrouping up to 1,000,000!",
                    "sw": "Six-Digit Sum Safari Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sum-safari",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u2-m2",
                  "subStrandId": "substrand-g5-math-u2",
                  "order": 2,
                  "title": {
                    "en": "Cooperative Budget & Difference Solver Quest",
                    "sw": "Cooperative Budget & Difference Solver Quest"
                  },
                  "description": {
                    "en": "Conquer borrowing across zeros and balance agricultural cooperative accounts with precision!",
                    "sw": "Cooperative Budget & Difference Solver Quest"
                  },
                  "storyContext": {
                    "en": "Conquer borrowing across zeros and balance agricultural cooperative accounts with precision!",
                    "sw": "Cooperative Budget & Difference Solver Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-budget-balancer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u3",
              "strandId": "strand-g5-math-numbers",
              "code": "MATH-G5-STR-01-SS3",
              "title": {
                "en": "Multiplication and Division of Whole Numbers",
                "sw": "Multiplication and Division of Whole Numbers"
              },
              "description": {
                "en": "Multiplying up to 3-digit numbers by 2-digit numbers using standard long multiplication and distributive methods; dividing up to 4-digit numbers by 2-digit numbers with and without remainders; interpreting quotients and remainders in everyday Kenyan situations (packaging avocado crates, distributing seedlings, calculating bus seats); estimating products and quotients.",
                "sw": "Multiplying up to 3-digit numbers by 2-digit numbers using standard long multiplication and distributive methods; dividing up to 4-digit numbers by 2-digit numbers with and without remainders; interpreting quotients and remainders in everyday Kenyan situations (packaging avocado crates, distributing seedlings, calculating bus seats); estimating products and quotients."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u3-m1",
                  "subStrandId": "substrand-g5-math-u3",
                  "order": 1,
                  "title": {
                    "en": "Avocado Crate & Product Master Quest",
                    "sw": "Avocado Crate & Product Master Quest"
                  },
                  "description": {
                    "en": "Multiply 3-digit quantities by 2-digit packs, master partial products, and calculate export warehouse shipments!",
                    "sw": "Avocado Crate & Product Master Quest"
                  },
                  "storyContext": {
                    "en": "Multiply 3-digit quantities by 2-digit packs, master partial products, and calculate export warehouse shipments!",
                    "sw": "Avocado Crate & Product Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-product-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u3-m2",
                  "subStrandId": "substrand-g5-math-u3",
                  "order": 2,
                  "title": {
                    "en": "Fair Share & Long Division Pioneer Quest",
                    "sw": "Fair Share & Long Division Pioneer Quest"
                  },
                  "description": {
                    "en": "Divide 4-digit harvests by 2-digit numbers, master remainders, and calculate fleet capacity with precision!",
                    "sw": "Fair Share & Long Division Pioneer Quest"
                  },
                  "storyContext": {
                    "en": "Divide 4-digit harvests by 2-digit numbers, master remainders, and calculate fleet capacity with precision!",
                    "sw": "Fair Share & Long Division Pioneer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-division-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u4",
              "strandId": "strand-g5-math-numbers",
              "code": "MATH-G5-STR-01-SS4",
              "title": {
                "en": "Divisibility Tests, Factors, Multiples, GCD & LCM",
                "sw": "Divisibility Tests, Factors, Multiples, GCD & LCM"
              },
              "description": {
                "en": "Applying divisibility tests for 2, 3, 4, 5, 6, 9, and 10; identifying prime and composite numbers up to 100; finding prime factors of numbers using factor trees; calculating the Greatest Common Divisor (GCD) / Highest Common Factor (HCF); calculating the Least Common Multiple (LCM); solving practical word problems involving sharing into equal groups and synchronizing repeating cycles (e.g. traffic lights, church bells, farming intervals).",
                "sw": "Applying divisibility tests for 2, 3, 4, 5, 6, 9, and 10; identifying prime and composite numbers up to 100; finding prime factors of numbers using factor trees; calculating the Greatest Common Divisor (GCD) / Highest Common Factor (HCF); calculating the Least Common Multiple (LCM); solving practical word problems involving sharing into equal groups and synchronizing repeating cycles (e.g. traffic lights, church bells, farming intervals)."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u4-m1",
                  "subStrandId": "substrand-g5-math-u4",
                  "order": 1,
                  "title": {
                    "en": "Divisibility Detective & Prime Factor Tree Quest",
                    "sw": "Divisibility Detective & Prime Factor Tree Quest"
                  },
                  "description": {
                    "en": "Crack divisibility tests for 2, 3, 4, 5, 6, 9, 10 and grow factor trees to uncover prime secrets!",
                    "sw": "Divisibility Detective & Prime Factor Tree Quest"
                  },
                  "storyContext": {
                    "en": "Crack divisibility tests for 2, 3, 4, 5, 6, 9, 10 and grow factor trees to uncover prime secrets!",
                    "sw": "Divisibility Detective & Prime Factor Tree Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-prime-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u4-m2",
                  "subStrandId": "substrand-g5-math-u4",
                  "order": 2,
                  "title": {
                    "en": "GCD Champion & LCM Synchronizer Quest",
                    "sw": "GCD Champion & LCM Synchronizer Quest"
                  },
                  "description": {
                    "en": "Find the greatest common factor for equal sharing and calculate the least common multiple to synchronize matatu schedules!",
                    "sw": "GCD Champion & LCM Synchronizer Quest"
                  },
                  "storyContext": {
                    "en": "Find the greatest common factor for equal sharing and calculate the least common multiple to synchronize matatu schedules!",
                    "sw": "GCD Champion & LCM Synchronizer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-lcm-synchronizer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u5",
              "strandId": "strand-g5-math-numbers",
              "code": "MATH-G5-STR-01-SS5",
              "title": {
                "en": "Fractions: Operations and Problem Solving",
                "sw": "Fractions: Operations and Problem Solving"
              },
              "description": {
                "en": "Understanding proper, improper fractions and mixed numbers; converting between improper fractions and mixed numbers; equivalent fractions and simplification; comparing and ordering fractions; addition and subtraction of fractions with like and unlike denominators and mixed numbers; multiplying whole numbers and fractions by fractions; solving real-world Kenyan word problems involving land partitions, dairy cooperatives, and food recipe measurements.",
                "sw": "Understanding proper, improper fractions and mixed numbers; converting between improper fractions and mixed numbers; equivalent fractions and simplification; comparing and ordering fractions; addition and subtraction of fractions with like and unlike denominators and mixed numbers; multiplying whole numbers and fractions by fractions; solving real-world Kenyan word problems involving land partitions, dairy cooperatives, and food recipe measurements."
              },
              "order": 5,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u5-m1",
                  "subStrandId": "substrand-g5-math-u5",
                  "order": 1,
                  "title": {
                    "en": "Fraction Navigator & Mixed Number Quest",
                    "sw": "Fraction Navigator & Mixed Number Quest"
                  },
                  "description": {
                    "en": "Convert improper fractions, simplify fractions to lowest terms, and add or subtract fractions and mixed numbers with ease!",
                    "sw": "Fraction Navigator & Mixed Number Quest"
                  },
                  "storyContext": {
                    "en": "Convert improper fractions, simplify fractions to lowest terms, and add or subtract fractions and mixed numbers with ease!",
                    "sw": "Fraction Navigator & Mixed Number Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-fraction-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u5-m2",
                  "subStrandId": "substrand-g5-math-u5",
                  "order": 2,
                  "title": {
                    "en": "Fraction Multiplier & Shamba Partition Quest",
                    "sw": "Fraction Multiplier & Shamba Partition Quest"
                  },
                  "description": {
                    "en": "Multiply fractions by whole numbers and fractions, solve real-world farm partitioning problems, and master reciprocals!",
                    "sw": "Fraction Multiplier & Shamba Partition Quest"
                  },
                  "storyContext": {
                    "en": "Multiply fractions by whole numbers and fractions, solve real-world farm partitioning problems, and master reciprocals!",
                    "sw": "Fraction Multiplier & Shamba Partition Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-fraction-multiplier",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u6",
              "strandId": "strand-g5-math-numbers",
              "code": "MATH-G5-STR-01-SS6",
              "title": {
                "en": "Decimals and Percentages",
                "sw": "Decimals and Percentages"
              },
              "description": {
                "en": "Identifying decimal place values up to thousandths; reading, writing, and comparing decimal numbers; converting fractions to decimals and decimals to fractions; adding and subtracting decimals up to 3 decimal places; multiplying decimals by whole numbers and powers of 10; understanding percentages as hundredths; converting between percentages, fractions, and decimals; calculating discounts, SACCO deposits, and percentages in authentic Kenyan daily life.",
                "sw": "Identifying decimal place values up to thousandths; reading, writing, and comparing decimal numbers; converting fractions to decimals and decimals to fractions; adding and subtracting decimals up to 3 decimal places; multiplying decimals by whole numbers and powers of 10; understanding percentages as hundredths; converting between percentages, fractions, and decimals; calculating discounts, SACCO deposits, and percentages in authentic Kenyan daily life."
              },
              "order": 6,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u6-m1",
                  "subStrandId": "substrand-g5-math-u6",
                  "order": 1,
                  "title": {
                    "en": "Decimal Precision & Thousandths Quest",
                    "sw": "Decimal Precision & Thousandths Quest"
                  },
                  "description": {
                    "en": "Master place values up to thousandths, compare decimals, line up decimal points for addition and subtraction, and multiply by powers of 10!",
                    "sw": "Decimal Precision & Thousandths Quest"
                  },
                  "storyContext": {
                    "en": "Master place values up to thousandths, compare decimals, line up decimal points for addition and subtraction, and multiply by powers of 10!",
                    "sw": "Decimal Precision & Thousandths Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-decimal-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u6-m2",
                  "subStrandId": "substrand-g5-math-u6",
                  "order": 2,
                  "title": {
                    "en": "Percentage Pro & Discount Whiz Quest",
                    "sw": "Percentage Pro & Discount Whiz Quest"
                  },
                  "description": {
                    "en": "Convert between percentages, fractions, and decimals, calculate supermarket discounts, and solve SACCO deposit percentages!",
                    "sw": "Percentage Pro & Discount Whiz Quest"
                  },
                  "storyContext": {
                    "en": "Convert between percentages, fractions, and decimals, calculate supermarket discounts, and solve SACCO deposit percentages!",
                    "sw": "Percentage Pro & Discount Whiz Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-percentage-pro",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-math-measurement",
          "subjectId": "la-math-g5",
          "code": "MATH-G5-STR-02",
          "title": {
            "en": "Measurement and Financial Literacy",
            "sw": "Vipimo na Fedha"
          },
          "description": {
            "en": "Perimeter, area, volume, capacity, mass, 12-hour and 24-hour time, travel timetables, profit and loss, and Kenyan currency budgeting.",
            "sw": "Vipimo na Fedha"
          },
          "icon": "ruler",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-math-u7",
              "strandId": "strand-g5-math-measurement",
              "code": "MATH-G5-STR-02-SS1",
              "title": {
                "en": "Length, Perimeter, and Area",
                "sw": "Length, Perimeter, and Area"
              },
              "description": {
                "en": "Converting units of length (mm, cm, m, km); measuring and calculating perimeter of regular polygons, triangles, rectangles, and composite shapes; calculating area of squares and rectangles using standard formulas (A = l × w); estimating area using grid squares; solving authentic Kenyan practical problems involving shamba fencing, sports fields (such as Nyayo or Kasarani), and floor tile installation.",
                "sw": "Converting units of length (mm, cm, m, km); measuring and calculating perimeter of regular polygons, triangles, rectangles, and composite shapes; calculating area of squares and rectangles using standard formulas (A = l × w); estimating area using grid squares; solving authentic Kenyan practical problems involving shamba fencing, sports fields (such as Nyayo or Kasarani), and floor tile installation."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u7-m1",
                  "subStrandId": "substrand-g5-math-u7",
                  "order": 1,
                  "title": {
                    "en": "Length & Shamba Fencing Quest",
                    "sw": "Length & Shamba Fencing Quest"
                  },
                  "description": {
                    "en": "Convert metric units of length, calculate perimeters of school compounds and shamba plots, and measure boundaries with accuracy!",
                    "sw": "Length & Shamba Fencing Quest"
                  },
                  "storyContext": {
                    "en": "Convert metric units of length, calculate perimeters of school compounds and shamba plots, and measure boundaries with accuracy!",
                    "sw": "Length & Shamba Fencing Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-fencing-surveyor",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u7-m2",
                  "subStrandId": "substrand-g5-math-u7",
                  "order": 2,
                  "title": {
                    "en": "Area Architect & Flooring Quest",
                    "sw": "Area Architect & Flooring Quest"
                  },
                  "description": {
                    "en": "Calculate areas of rectangular fields and classroom floors, estimate surfaces, and partition compound shapes!",
                    "sw": "Area Architect & Flooring Quest"
                  },
                  "storyContext": {
                    "en": "Calculate areas of rectangular fields and classroom floors, estimate surfaces, and partition compound shapes!",
                    "sw": "Area Architect & Flooring Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-area-architect",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u8",
              "strandId": "strand-g5-math-measurement",
              "code": "MATH-G5-STR-02-SS2",
              "title": {
                "en": "Volume, Capacity, and Mass",
                "sw": "Volume, Capacity, and Mass"
              },
              "description": {
                "en": "Calculating volume of cubes and cuboids using unit cubes and formula (V = l × w × h); converting units of capacity (litres, millilitres) and linking capacity to volume (1 litre = 1,000 cm³); converting units of mass (grams, kilograms, tonnes); solving practical Kenyan scenarios involving dairy processing, domestic rainwater harvesting tanks, tea harvest weighing, and commercial transport loads.",
                "sw": "Calculating volume of cubes and cuboids using unit cubes and formula (V = l × w × h); converting units of capacity (litres, millilitres) and linking capacity to volume (1 litre = 1,000 cm³); converting units of mass (grams, kilograms, tonnes); solving practical Kenyan scenarios involving dairy processing, domestic rainwater harvesting tanks, tea harvest weighing, and commercial transport loads."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u8-m1",
                  "subStrandId": "substrand-g5-math-u8",
                  "order": 1,
                  "title": {
                    "en": "Cubic Volume & Water Tank Quest",
                    "sw": "Cubic Volume & Water Tank Quest"
                  },
                  "description": {
                    "en": "Master cubic units, compute volumes of water tanks and brick stacks, and understand 3D space measurements!",
                    "sw": "Cubic Volume & Water Tank Quest"
                  },
                  "storyContext": {
                    "en": "Master cubic units, compute volumes of water tanks and brick stacks, and understand 3D space measurements!",
                    "sw": "Cubic Volume & Water Tank Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-volume-engineer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u8-m2",
                  "subStrandId": "substrand-g5-math-u8",
                  "order": 2,
                  "title": {
                    "en": "Capacity & Harvest Mass Quest",
                    "sw": "Capacity & Harvest Mass Quest"
                  },
                  "description": {
                    "en": "Convert litres to millilitres, calculate milk tank capacity, and convert kilograms to metric tonnes for commercial cargo!",
                    "sw": "Capacity & Harvest Mass Quest"
                  },
                  "storyContext": {
                    "en": "Convert litres to millilitres, calculate milk tank capacity, and convert kilograms to metric tonnes for commercial cargo!",
                    "sw": "Capacity & Harvest Mass Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-mass-capacity-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u9",
              "strandId": "strand-g5-math-measurement",
              "code": "MATH-G5-STR-02-SS3",
              "title": {
                "en": "Time, Travel, and Financial Literacy",
                "sw": "Time, Travel, and Financial Literacy"
              },
              "description": {
                "en": "Converting between 12-hour and 24-hour clock systems; calculating time intervals and travel durations; interpreting transport timetables (SGR Madaraka Express, matatus, domestic flights); calculating buying price, selling price, profit, and loss in Kenyan Shillings (KES); preparing simple family budgets and understanding SACCO savings.",
                "sw": "Converting between 12-hour and 24-hour clock systems; calculating time intervals and travel durations; interpreting transport timetables (SGR Madaraka Express, matatus, domestic flights); calculating buying price, selling price, profit, and loss in Kenyan Shillings (KES); preparing simple family budgets and understanding SACCO savings."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u9-m1",
                  "subStrandId": "substrand-g5-math-u9",
                  "order": 1,
                  "title": {
                    "en": "Time Traveler & SGR Journey Quest",
                    "sw": "Time Traveler & SGR Journey Quest"
                  },
                  "description": {
                    "en": "Master the 24-hour clock, calculate journey durations for SGR and matatus, and read transport timetables like a pro!",
                    "sw": "Time Traveler & SGR Journey Quest"
                  },
                  "storyContext": {
                    "en": "Master the 24-hour clock, calculate journey durations for SGR and matatus, and read transport timetables like a pro!",
                    "sw": "Time Traveler & SGR Journey Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-time-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u9-m2",
                  "subStrandId": "substrand-g5-math-u9",
                  "order": 2,
                  "title": {
                    "en": "Financial Whiz & Profit Quest",
                    "sw": "Financial Whiz & Profit Quest"
                  },
                  "description": {
                    "en": "Calculate buying and selling prices, determine profit and loss in Kenyan Shillings, and balance family budgets!",
                    "sw": "Financial Whiz & Profit Quest"
                  },
                  "storyContext": {
                    "en": "Calculate buying and selling prices, determine profit and loss in Kenyan Shillings, and balance family budgets!",
                    "sw": "Financial Whiz & Profit Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-financial-whiz",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-math-geometry",
          "subjectId": "la-math-g5",
          "code": "MATH-G5-STR-03",
          "title": {
            "en": "Geometry",
            "sw": "Jiometria"
          },
          "description": {
            "en": "Lines (parallel, perpendicular, intersecting), angle classification and protractor measurement, properties of 2D triangles and quadrilaterals, and 3D solids and nets.",
            "sw": "Jiometria"
          },
          "icon": "shapes",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-math-u10",
              "strandId": "strand-g5-math-geometry",
              "code": "MATH-G5-STR-03-SS1",
              "title": {
                "en": "Geometry: Lines, Angles, and Polygons",
                "sw": "Geometry: Lines, Angles, and Polygons"
              },
              "description": {
                "en": "Identifying and drawing parallel, perpendicular, and intersecting lines; classifying angles (acute, right, obtuse, straight, and reflex) using a protractor; calculating interior angles of triangles (summing to 180°) and quadrilaterals (summing to 360°); identifying properties of equilateral, isosceles, and scalene triangles, and various quadrilaterals.",
                "sw": "Identifying and drawing parallel, perpendicular, and intersecting lines; classifying angles (acute, right, obtuse, straight, and reflex) using a protractor; calculating interior angles of triangles (summing to 180°) and quadrilaterals (summing to 360°); identifying properties of equilateral, isosceles, and scalene triangles, and various quadrilaterals."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u10-m1",
                  "subStrandId": "substrand-g5-math-u10",
                  "order": 1,
                  "title": {
                    "en": "Angle Master & Line Navigator Quest",
                    "sw": "Angle Master & Line Navigator Quest"
                  },
                  "description": {
                    "en": "Identify parallel and perpendicular lines, measure angles with a protractor, and classify acute, right, obtuse, and reflex angles!",
                    "sw": "Angle Master & Line Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Identify parallel and perpendicular lines, measure angles with a protractor, and classify acute, right, obtuse, and reflex angles!",
                    "sw": "Angle Master & Line Navigator Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-angle-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u10-m2",
                  "subStrandId": "substrand-g5-math-u10",
                  "order": 2,
                  "title": {
                    "en": "Polygon Pioneer & Triangle Explorer Quest",
                    "sw": "Polygon Pioneer & Triangle Explorer Quest"
                  },
                  "description": {
                    "en": "Explore equilateral, isosceles, and scalene triangles, calculate unknown interior angles, and unlock quadrilateral secrets!",
                    "sw": "Polygon Pioneer & Triangle Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Explore equilateral, isosceles, and scalene triangles, calculate unknown interior angles, and unlock quadrilateral secrets!",
                    "sw": "Polygon Pioneer & Triangle Explorer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-polygon-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-math-u11",
              "strandId": "strand-g5-math-geometry",
              "code": "MATH-G5-STR-03-SS2",
              "title": {
                "en": "3D Solids and Nets",
                "sw": "3D Solids and Nets"
              },
              "description": {
                "en": "Identifying and classifying three-dimensional geometric solids (cubes, cuboids, cylinders, cones, triangular prisms, square-based pyramids, spheres); determining the number of faces, edges, and vertices of polyhedra; verifying Euler's formula (F + V - E = 2); identifying and folding 2D nets into 3D shapes; exploring everyday Kenyan packaging solutions (cereal boxes, milk cartons, unga bales, and grain silos).",
                "sw": "Identifying and classifying three-dimensional geometric solids (cubes, cuboids, cylinders, cones, triangular prisms, square-based pyramids, spheres); determining the number of faces, edges, and vertices of polyhedra; verifying Euler's formula (F + V - E = 2); identifying and folding 2D nets into 3D shapes; exploring everyday Kenyan packaging solutions (cereal boxes, milk cartons, unga bales, and grain silos)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u11-m1",
                  "subStrandId": "substrand-g5-math-u11",
                  "order": 1,
                  "title": {
                    "en": "3D Solid Scout & Polyhedron Quest",
                    "sw": "3D Solid Scout & Polyhedron Quest"
                  },
                  "description": {
                    "en": "Count faces, edges, and vertices of 3D solids, verify Euler's formula, and distinguish prisms from pyramids!",
                    "sw": "3D Solid Scout & Polyhedron Quest"
                  },
                  "storyContext": {
                    "en": "Count faces, edges, and vertices of 3D solids, verify Euler's formula, and distinguish prisms from pyramids!",
                    "sw": "3D Solid Scout & Polyhedron Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-solid-scout",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u11-m2",
                  "subStrandId": "substrand-g5-math-u11",
                  "order": 2,
                  "title": {
                    "en": "Net Architect & Packaging Designer Quest",
                    "sw": "Net Architect & Packaging Designer Quest"
                  },
                  "description": {
                    "en": "Fold flat 2D nets into cubes, cylinders, and pyramids, and design commercial cartons for Kenyan products!",
                    "sw": "Net Architect & Packaging Designer Quest"
                  },
                  "storyContext": {
                    "en": "Fold flat 2D nets into cubes, cylinders, and pyramids, and design commercial cartons for Kenyan products!",
                    "sw": "Net Architect & Packaging Designer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-net-architect",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-math-data",
          "subjectId": "la-math-g5",
          "code": "MATH-G5-STR-04",
          "title": {
            "en": "Data Handling and Patterns",
            "sw": "Takwimu na Mifumo"
          },
          "description": {
            "en": "Data collection with tally marks, frequency tables, pictographs, bar graphs, line graphs, number patterns, and simple algebraic equations.",
            "sw": "Takwimu na Mifumo"
          },
          "icon": "bar-chart",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-math-u12",
              "strandId": "strand-g5-math-data",
              "code": "MATH-G5-STR-04-SS1",
              "title": {
                "en": "Data Handling, Patterns and Simple Algebra",
                "sw": "Data Handling, Patterns and Simple Algebra"
              },
              "description": {
                "en": "Collecting and recording data using tally marks and frequency tables; constructing and interpreting pictographs with scales; constructing and analyzing vertical and horizontal bar graphs; identifying rules in number sequences and arithmetic patterns; formulating simple algebraic expressions and solving one-step linear equations involving addition, subtraction, and multiplication in practical everyday situations.",
                "sw": "Collecting and recording data using tally marks and frequency tables; constructing and interpreting pictographs with scales; constructing and analyzing vertical and horizontal bar graphs; identifying rules in number sequences and arithmetic patterns; formulating simple algebraic expressions and solving one-step linear equations involving addition, subtraction, and multiplication in practical everyday situations."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-math-u12-m1",
                  "subStrandId": "substrand-g5-math-u12",
                  "order": 1,
                  "title": {
                    "en": "Data Detective & Chart Explorer Quest",
                    "sw": "Data Detective & Chart Explorer Quest"
                  },
                  "description": {
                    "en": "Tally field survey counts, interpret pictograph symbols, and read bar graphs to make smart data-driven decisions!",
                    "sw": "Data Detective & Chart Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Tally field survey counts, interpret pictograph symbols, and read bar graphs to make smart data-driven decisions!",
                    "sw": "Data Detective & Chart Explorer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-data-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-math-u12-m2",
                  "subStrandId": "substrand-g5-math-u12",
                  "order": 2,
                  "title": {
                    "en": "Algebra Ace & Pattern Master Quest",
                    "sw": "Algebra Ace & Pattern Master Quest"
                  },
                  "description": {
                    "en": "Discover hidden sequence rules, calculate future terms, and solve one-step linear equations like an algebra master!",
                    "sw": "Algebra Ace & Pattern Master Quest"
                  },
                  "storyContext": {
                    "en": "Discover hidden sequence rules, calculate future terms, and solve one-step linear equations like an algebra master!",
                    "sw": "Algebra Ace & Pattern Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-algebra-ace",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-english-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-ENGL",
      "title": {
        "en": "English Language",
        "sw": "Lugha ya Kiingereza"
      },
      "description": {
        "en": "Reading comprehension, oral communication, grammar mechanics, vocabulary expansion, and creative writing.",
        "sw": "Mtaala wa Lugha ya Kiingereza kwa Grade 5"
      },
      "icon": "BookOpen",
      "color": "#3b82f6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 2,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-eng-listening",
          "subjectId": "la-english-g5",
          "code": "ENG-G5-STR-01",
          "title": {
            "en": "Listening and Speaking",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Oral fluency, active listening, polite conversation, oral narratives, speeches, and debates in everyday Kenyan contexts.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-eng-u3",
              "strandId": "strand-g5-eng-listening",
              "code": "ENG-G5-STR-01-SS1",
              "title": {
                "en": "Good Manners and Digital Etiquette",
                "sw": "Good Manners and Digital Etiquette"
              },
              "description": {
                "en": "Practicing courteous dialogue, telephone etiquette, and responsible internet citizenship (netiquette); mastering modal verbs for polite requests and permission (could, would, may, might, should); expressing polite agreement and respectful disagreement in classroom discussions; promoting cyber-safety and anti-bullying in everyday communication.",
                "sw": "Practicing courteous dialogue, telephone etiquette, and responsible internet citizenship (netiquette); mastering modal verbs for polite requests and permission (could, would, may, might, should); expressing polite agreement and respectful disagreement in classroom discussions; promoting cyber-safety and anti-bullying in everyday communication."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u3-m1",
                  "subStrandId": "substrand-g5-eng-u3",
                  "order": 1,
                  "title": {
                    "en": "Etiquette Ambassador & Polite Request Quest",
                    "sw": "Etiquette Ambassador & Polite Request Quest"
                  },
                  "description": {
                    "en": "Turn blunt commands into polite requests using could, would, and may, and master courteous conversational etiquette!",
                    "sw": "Etiquette Ambassador & Polite Request Quest"
                  },
                  "storyContext": {
                    "en": "Turn blunt commands into polite requests using could, would, and may, and master courteous conversational etiquette!",
                    "sw": "Etiquette Ambassador & Polite Request Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-etiquette-ambassador",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u3-m2",
                  "subStrandId": "substrand-g5-eng-u3",
                  "order": 2,
                  "title": {
                    "en": "Digital Citizen & Netiquette Champion Quest",
                    "sw": "Digital Citizen & Netiquette Champion Quest"
                  },
                  "description": {
                    "en": "Promote online respect, protect digital passwords, prevent cyber-bullying, and communicate responsibly in the digital world!",
                    "sw": "Digital Citizen & Netiquette Champion Quest"
                  },
                  "storyContext": {
                    "en": "Promote online respect, protect digital passwords, prevent cyber-bullying, and communicate responsibly in the digital world!",
                    "sw": "Digital Citizen & Netiquette Champion Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-netiquette-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-eng-reading",
          "subjectId": "la-english-g5",
          "code": "ENG-G5-STR-02",
          "title": {
            "en": "Reading and Comprehension",
            "sw": "Kusoma na Ufahamu"
          },
          "description": {
            "en": "Fluency, informational reading, inferential comprehension, context clue vocabulary, and critical textual analysis.",
            "sw": "Kusoma na Ufahamu"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-eng-u5",
              "strandId": "strand-g5-eng-reading",
              "code": "ENG-G5-STR-02-SS1",
              "title": {
                "en": "Kenyan Wildlife and Marine Conservation",
                "sw": "Kenyan Wildlife and Marine Conservation"
              },
              "description": {
                "en": "Reading informational texts and narratives on Kenya's world-famous wildlife sanctuaries (Maasai Mara, Amboseli, Tsavo) and Indian Ocean marine reserves (Watamu, Kisite-Mpunguti); forming and comparing regular and irregular degrees of adjectives (positive, comparative, superlative); analyzing environmental conservation efforts to protect endangered species and coral reefs; expanding descriptive and conservation vocabulary.",
                "sw": "Reading informational texts and narratives on Kenya's world-famous wildlife sanctuaries (Maasai Mara, Amboseli, Tsavo) and Indian Ocean marine reserves (Watamu, Kisite-Mpunguti); forming and comparing regular and irregular degrees of adjectives (positive, comparative, superlative); analyzing environmental conservation efforts to protect endangered species and coral reefs; expanding descriptive and conservation vocabulary."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u5-m1",
                  "subStrandId": "substrand-g5-eng-u5",
                  "order": 1,
                  "title": {
                    "en": "Wildlife Ranger & Safari Adjective Quest",
                    "sw": "Wildlife Ranger & Safari Adjective Quest"
                  },
                  "description": {
                    "en": "Compare savannah animals using -er, -est, more, and most, identify cheetah speeds, and explore Nairobi National Park!",
                    "sw": "Wildlife Ranger & Safari Adjective Quest"
                  },
                  "storyContext": {
                    "en": "Compare savannah animals using -er, -est, more, and most, identify cheetah speeds, and explore Nairobi National Park!",
                    "sw": "Wildlife Ranger & Safari Adjective Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-safari-ranger",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u5-m2",
                  "subStrandId": "substrand-g5-eng-u5",
                  "order": 2,
                  "title": {
                    "en": "Marine Guardian & Superlative Coral Quest",
                    "sw": "Marine Guardian & Superlative Coral Quest"
                  },
                  "description": {
                    "en": "Master irregular comparison (good, better, best; bad, worse, worst), protect sea turtles in Watamu, and conserve marine habitats!",
                    "sw": "Marine Guardian & Superlative Coral Quest"
                  },
                  "storyContext": {
                    "en": "Master irregular comparison (good, better, best; bad, worse, worst), protect sea turtles in Watamu, and conserve marine habitats!",
                    "sw": "Marine Guardian & Superlative Coral Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-marine-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-eng-u7",
              "strandId": "strand-g5-eng-reading",
              "code": "ENG-G5-STR-02-SS2",
              "title": {
                "en": "Travel, Tourism and National Landmarks",
                "sw": "Travel, Tourism and National Landmarks"
              },
              "description": {
                "en": "Reading about Kenyan travel adventures by train (SGR Madaraka Express), bus, and coastal ferry; discovering historical and geographical landmarks (Fort Jesus, Great Rift Valley, Mount Kenya, Vasco da Gama Pillar, Lake Victoria); mastering prepositions of place, direction, and movement (across, through, along, past, towards, into, onto, between, among); giving and following navigational travel directions in English.",
                "sw": "Reading about Kenyan travel adventures by train (SGR Madaraka Express), bus, and coastal ferry; discovering historical and geographical landmarks (Fort Jesus, Great Rift Valley, Mount Kenya, Vasco da Gama Pillar, Lake Victoria); mastering prepositions of place, direction, and movement (across, through, along, past, towards, into, onto, between, among); giving and following navigational travel directions in English."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u7-m1",
                  "subStrandId": "substrand-g5-eng-u7",
                  "order": 1,
                  "title": {
                    "en": "Kenyan Explorer & Landmark Preposition Quest",
                    "sw": "Kenyan Explorer & Landmark Preposition Quest"
                  },
                  "description": {
                    "en": "Travel through national parks, navigate across lakes, speed along highways, and master prepositions of movement!",
                    "sw": "Kenyan Explorer & Landmark Preposition Quest"
                  },
                  "storyContext": {
                    "en": "Travel through national parks, navigate across lakes, speed along highways, and master prepositions of movement!",
                    "sw": "Kenyan Explorer & Landmark Preposition Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-landmark-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u7-m2",
                  "subStrandId": "substrand-g5-eng-u7",
                  "order": 2,
                  "title": {
                    "en": "Coastal Voyage & Direction Guide Quest",
                    "sw": "Coastal Voyage & Direction Guide Quest"
                  },
                  "description": {
                    "en": "Master between and among, tour Fort Jesus in Mombasa, discover Gedi ruins, and give clear travel directions!",
                    "sw": "Coastal Voyage & Direction Guide Quest"
                  },
                  "storyContext": {
                    "en": "Master between and among, tour Fort Jesus in Mombasa, discover Gedi ruins, and give clear travel directions!",
                    "sw": "Coastal Voyage & Direction Guide Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-coastal-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-eng-grammar",
          "subjectId": "la-english-g5",
          "code": "ENG-G5-STR-03",
          "title": {
            "en": "Language Structures and Functions",
            "sw": "Muundo wa Lugha na Sarufi"
          },
          "description": {
            "en": "Nouns, quantifiers, pronouns, verb tenses, adjectives, conjunctions, prepositions, adverbs, and punctuation.",
            "sw": "Muundo wa Lugha na Sarufi"
          },
          "icon": "puzzle",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-eng-u1",
              "strandId": "strand-g5-eng-grammar",
              "code": "ENG-G5-STR-03-SS1",
              "title": {
                "en": "School and Community Service",
                "sw": "School and Community Service"
              },
              "description": {
                "en": "Participating in community service projects, tree planting campaigns, and school clubs; distinguishing between concrete and abstract nouns; applying quantifiers (much, many, few, little, several, plenty of) accurately with countable and uncountable nouns; expanding civic vocabulary in everyday school and community dialogue.",
                "sw": "Participating in community service projects, tree planting campaigns, and school clubs; distinguishing between concrete and abstract nouns; applying quantifiers (much, many, few, little, several, plenty of) accurately with countable and uncountable nouns; expanding civic vocabulary in everyday school and community dialogue."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u1-m1",
                  "subStrandId": "substrand-g5-eng-u1",
                  "order": 1,
                  "title": {
                    "en": "Community Champions & Noun Detective Quest",
                    "sw": "Community Champions & Noun Detective Quest"
                  },
                  "description": {
                    "en": "Distinguish concrete objects from abstract virtues, identify suffix noun patterns, and champion community cleanup projects!",
                    "sw": "Community Champions & Noun Detective Quest"
                  },
                  "storyContext": {
                    "en": "Distinguish concrete objects from abstract virtues, identify suffix noun patterns, and champion community cleanup projects!",
                    "sw": "Community Champions & Noun Detective Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-noun-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u1-m2",
                  "subStrandId": "substrand-g5-eng-u1",
                  "order": 2,
                  "title": {
                    "en": "Quantifier Master & Tree Planting Quest",
                    "sw": "Quantifier Master & Tree Planting Quest"
                  },
                  "description": {
                    "en": "Master much, many, few, and little, measure seedlings and garden resources accurately, and speak with precision!",
                    "sw": "Quantifier Master & Tree Planting Quest"
                  },
                  "storyContext": {
                    "en": "Master much, many, few, and little, measure seedlings and garden resources accurately, and speak with precision!",
                    "sw": "Quantifier Master & Tree Planting Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-quantifier-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-eng-u2",
              "strandId": "strand-g5-eng-grammar",
              "code": "ENG-G5-STR-03-SS2",
              "title": {
                "en": "Family Celebrations and Cultural Heritage",
                "sw": "Family Celebrations and Cultural Heritage"
              },
              "description": {
                "en": "Describing family traditions, national cultural days (such as Utamaduni Day), and traditional festivities; using personal and possessive pronouns (mine, yours, his, hers, ours, theirs); mastering reflexive pronouns (myself, himself, herself, ourselves, themselves); appreciating Kenyan cultural diversity and heritage through expressive oral and written English.",
                "sw": "Describing family traditions, national cultural days (such as Utamaduni Day), and traditional festivities; using personal and possessive pronouns (mine, yours, his, hers, ours, theirs); mastering reflexive pronouns (myself, himself, herself, ourselves, themselves); appreciating Kenyan cultural diversity and heritage through expressive oral and written English."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u2-m1",
                  "subStrandId": "substrand-g5-eng-u2",
                  "order": 1,
                  "title": {
                    "en": "Heritage Explorer & Pronoun Pioneer Quest",
                    "sw": "Heritage Explorer & Pronoun Pioneer Quest"
                  },
                  "description": {
                    "en": "Master possessive pronouns, differentiate mine and ours from possessive adjectives, and celebrate Kenyan cultural days!",
                    "sw": "Heritage Explorer & Pronoun Pioneer Quest"
                  },
                  "storyContext": {
                    "en": "Master possessive pronouns, differentiate mine and ours from possessive adjectives, and celebrate Kenyan cultural days!",
                    "sw": "Heritage Explorer & Pronoun Pioneer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-pronoun-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u2-m2",
                  "subStrandId": "substrand-g5-eng-u2",
                  "order": 2,
                  "title": {
                    "en": "Reflexive Pronoun & Cultural Festivities Quest",
                    "sw": "Reflexive Pronoun & Cultural Festivities Quest"
                  },
                  "description": {
                    "en": "Use myself, ourselves, and themselves accurately, banish grammar errors, and tell inspiring family festival stories!",
                    "sw": "Reflexive Pronoun & Cultural Festivities Quest"
                  },
                  "storyContext": {
                    "en": "Use myself, ourselves, and themselves accurately, banish grammar errors, and tell inspiring family festival stories!",
                    "sw": "Reflexive Pronoun & Cultural Festivities Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-reflexive-scholar",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-eng-u4",
              "strandId": "strand-g5-eng-grammar",
              "code": "ENG-G5-STR-03-SS3",
              "title": {
                "en": "Food, Balanced Diet and Culinary Arts",
                "sw": "Food, Balanced Diet and Culinary Arts"
              },
              "description": {
                "en": "Discussing indigenous Kenyan foods, balanced nutrition, and food hygiene; contrasting the simple past tense with the past continuous tense (was/were + -ing) in narrative storytelling; using time conjunctions (while, when) to connect simultaneous and interrupted past actions; expanding culinary and recipe vocabulary in English.",
                "sw": "Discussing indigenous Kenyan foods, balanced nutrition, and food hygiene; contrasting the simple past tense with the past continuous tense (was/were + -ing) in narrative storytelling; using time conjunctions (while, when) to connect simultaneous and interrupted past actions; expanding culinary and recipe vocabulary in English."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u4-m1",
                  "subStrandId": "substrand-g5-eng-u4",
                  "order": 1,
                  "title": {
                    "en": "Culinary Explorer & Past Tense Chef Quest",
                    "sw": "Culinary Explorer & Past Tense Chef Quest"
                  },
                  "description": {
                    "en": "Master regular and irregular past tense verbs, write delicious Kenyan recipe accounts, and celebrate balanced diets!",
                    "sw": "Culinary Explorer & Past Tense Chef Quest"
                  },
                  "storyContext": {
                    "en": "Master regular and irregular past tense verbs, write delicious Kenyan recipe accounts, and celebrate balanced diets!",
                    "sw": "Culinary Explorer & Past Tense Chef Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-past-tense-chef",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u4-m2",
                  "subStrandId": "substrand-g5-eng-u4",
                  "order": 2,
                  "title": {
                    "en": "Past Continuous & Feast Preparation Quest",
                    "sw": "Past Continuous & Feast Preparation Quest"
                  },
                  "description": {
                    "en": "Form was/were + -ing constructions, join simultaneous actions with while, and connect thrilling interruptions with when!",
                    "sw": "Past Continuous & Feast Preparation Quest"
                  },
                  "storyContext": {
                    "en": "Form was/were + -ing constructions, join simultaneous actions with while, and connect thrilling interruptions with when!",
                    "sw": "Past Continuous & Feast Preparation Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-continuous-storyteller",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-eng-u6",
              "strandId": "strand-g5-eng-grammar",
              "code": "ENG-G5-STR-03-SS4",
              "title": {
                "en": "Digital Learning and Modern Inventions",
                "sw": "Digital Learning and Modern Inventions"
              },
              "description": {
                "en": "Discussing the role of educational tablets, computer coding, digital encyclopedias, and modern technological tools in Kenyan classrooms; connecting ideas using coordinating and subordinating conjunctions of reason, contrast, and condition (because, since, so, although, even though, if, unless); mastering logical sentence structure and technical digital vocabulary.",
                "sw": "Discussing the role of educational tablets, computer coding, digital encyclopedias, and modern technological tools in Kenyan classrooms; connecting ideas using coordinating and subordinating conjunctions of reason, contrast, and condition (because, since, so, although, even though, if, unless); mastering logical sentence structure and technical digital vocabulary."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u6-m1",
                  "subStrandId": "substrand-g5-eng-u6",
                  "order": 1,
                  "title": {
                    "en": "Tech Innovator & Conjunction Logic Quest",
                    "sw": "Tech Innovator & Conjunction Logic Quest"
                  },
                  "description": {
                    "en": "Connect digital ideas using because, since, and so, avoid double-conjunction errors, and power school weather stations!",
                    "sw": "Tech Innovator & Conjunction Logic Quest"
                  },
                  "storyContext": {
                    "en": "Connect digital ideas using because, since, and so, avoid double-conjunction errors, and power school weather stations!",
                    "sw": "Tech Innovator & Conjunction Logic Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-tech-innovator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u6-m2",
                  "subStrandId": "substrand-g5-eng-u6",
                  "order": 2,
                  "title": {
                    "en": "Digital Pioneer & Conditional Coding Quest",
                    "sw": "Digital Pioneer & Conditional Coding Quest"
                  },
                  "description": {
                    "en": "Master although, even though, if, and unless, write smart conditional sentences, and code interactive school animations!",
                    "sw": "Digital Pioneer & Conditional Coding Quest"
                  },
                  "storyContext": {
                    "en": "Master although, even though, if, and unless, write smart conditional sentences, and code interactive school animations!",
                    "sw": "Digital Pioneer & Conditional Coding Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-digital-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-eng-u8",
              "strandId": "strand-g5-eng-grammar",
              "code": "ENG-G5-STR-03-SS5",
              "title": {
                "en": "Environmental Protection and Climate Action",
                "sw": "Environmental Protection and Climate Action"
              },
              "description": {
                "en": "Discussing environmental conservation, forest restoration (honoring Nobel Laureate Prof. Wangari Maathai), plastic pollution prevention, and renewable energy (Olkaria geothermal, Lake Turkana wind power); mastering adverbs of manner (forming adverbs from adjectives by adding -ly), adverbs of time, and adverbs of frequency (always, often, rarely, seldom); expanding climate and eco-action vocabulary.",
                "sw": "Discussing environmental conservation, forest restoration (honoring Nobel Laureate Prof. Wangari Maathai), plastic pollution prevention, and renewable energy (Olkaria geothermal, Lake Turkana wind power); mastering adverbs of manner (forming adverbs from adjectives by adding -ly), adverbs of time, and adverbs of frequency (always, often, rarely, seldom); expanding climate and eco-action vocabulary."
              },
              "order": 5,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u8-m1",
                  "subStrandId": "substrand-g5-eng-u8",
                  "order": 1,
                  "title": {
                    "en": "Eco Champion & Adverb of Manner Quest",
                    "sw": "Eco Champion & Adverb of Manner Quest"
                  },
                  "description": {
                    "en": "Transform adjectives into adverbs with -ly, plant trees diligently with Wangari Maathai's legacy, and write with flair!",
                    "sw": "Eco Champion & Adverb of Manner Quest"
                  },
                  "storyContext": {
                    "en": "Transform adjectives into adverbs with -ly, plant trees diligently with Wangari Maathai's legacy, and write with flair!",
                    "sw": "Eco Champion & Adverb of Manner Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-eco-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u8-m2",
                  "subStrandId": "substrand-g5-eng-u8",
                  "order": 2,
                  "title": {
                    "en": "Climate Crusader & Frequency Adverb Quest",
                    "sw": "Climate Crusader & Frequency Adverb Quest"
                  },
                  "description": {
                    "en": "Master always, usually, often, and rarely, explore Olkaria geothermal energy, and champion clean green power!",
                    "sw": "Climate Crusader & Frequency Adverb Quest"
                  },
                  "storyContext": {
                    "en": "Master always, usually, often, and rarely, explore Olkaria geothermal energy, and champion clean green power!",
                    "sw": "Climate Crusader & Frequency Adverb Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-climate-crusader",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-eng-u9",
              "strandId": "strand-g5-eng-grammar",
              "code": "ENG-G5-STR-03-SS6",
              "title": {
                "en": "Talents, Occupations and Entrepreneurship",
                "sw": "Talents, Occupations and Entrepreneurship"
              },
              "description": {
                "en": "Exploring career paths (agronomy, aviation, software development, medicine, craftsmanship, journalism); expressing planned and spontaneous future intentions using \"will/shall\" and \"be going to\"; mastering question tags for verification and polite conversation; understanding the value of thrift, entrepreneurship, and integrity in trade.",
                "sw": "Exploring career paths (agronomy, aviation, software development, medicine, craftsmanship, journalism); expressing planned and spontaneous future intentions using \"will/shall\" and \"be going to\"; mastering question tags for verification and polite conversation; understanding the value of thrift, entrepreneurship, and integrity in trade."
              },
              "order": 6,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u9-m1",
                  "subStrandId": "substrand-g5-eng-u9",
                  "order": 1,
                  "title": {
                    "en": "Career Pioneer & Future Vision Quest",
                    "sw": "Career Pioneer & Future Vision Quest"
                  },
                  "description": {
                    "en": "Express future dreams with will and going to, explore aviation and agronomy, and chart an inspiring career pathway!",
                    "sw": "Career Pioneer & Future Vision Quest"
                  },
                  "storyContext": {
                    "en": "Express future dreams with will and going to, explore aviation and agronomy, and chart an inspiring career pathway!",
                    "sw": "Career Pioneer & Future Vision Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-career-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u9-m2",
                  "subStrandId": "substrand-g5-eng-u9",
                  "order": 2,
                  "title": {
                    "en": "Tag Master & Entrepreneurship Quest",
                    "sw": "Tag Master & Entrepreneurship Quest"
                  },
                  "description": {
                    "en": "Master positive and negative question tags, manage craft sales with confidence, and converse like a seasoned entrepreneur!",
                    "sw": "Tag Master & Entrepreneurship Quest"
                  },
                  "storyContext": {
                    "en": "Master positive and negative question tags, manage craft sales with confidence, and converse like a seasoned entrepreneur!",
                    "sw": "Tag Master & Entrepreneurship Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-tag-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-eng-writing",
          "subjectId": "la-english-g5",
          "code": "ENG-G5-STR-04",
          "title": {
            "en": "Writing and Composition",
            "sw": "Kuandika na Utunzi"
          },
          "description": {
            "en": "Guided composition, friendly letters, diary entries, thank-you notes, paragraph cohesion, and creative writing.",
            "sw": "Kuandika na Utunzi"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-eng-u10",
              "strandId": "strand-g5-eng-writing",
              "code": "ENG-G5-STR-04-SS1",
              "title": {
                "en": "Children's Rights, Leadership and Functional Writing",
                "sw": "Children's Rights, Leadership and Functional Writing"
              },
              "description": {
                "en": "Understanding child protection, fundamental rights (education, health, shelter, expression), and civic responsibilities; mastering punctuation mechanics (apostrophes in contractions and possession, quotation marks in direct speech); writing structured informal friendly letters, diary reflections, and thank-you notes with appropriate register.",
                "sw": "Understanding child protection, fundamental rights (education, health, shelter, expression), and civic responsibilities; mastering punctuation mechanics (apostrophes in contractions and possession, quotation marks in direct speech); writing structured informal friendly letters, diary reflections, and thank-you notes with appropriate register."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-eng-u10-m1",
                  "subStrandId": "substrand-g5-eng-u10",
                  "order": 1,
                  "title": {
                    "en": "Rights Defender & Punctuation Champion Quest",
                    "sw": "Rights Defender & Punctuation Champion Quest"
                  },
                  "description": {
                    "en": "Master apostrophes in contractions and possession, punctuate direct speech with precision, and champion children's rights!",
                    "sw": "Rights Defender & Punctuation Champion Quest"
                  },
                  "storyContext": {
                    "en": "Master apostrophes in contractions and possession, punctuate direct speech with precision, and champion children's rights!",
                    "sw": "Rights Defender & Punctuation Champion Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-punctuation-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-eng-u10-m2",
                  "subStrandId": "substrand-g5-eng-u10",
                  "order": 2,
                  "title": {
                    "en": "Young Leader & Friendly Letter Quest",
                    "sw": "Young Leader & Friendly Letter Quest"
                  },
                  "description": {
                    "en": "Structure 5-part friendly letters, craft meaningful diary reflections, and lead with empathy, courage, and integrity!",
                    "sw": "Young Leader & Friendly Letter Quest"
                  },
                  "storyContext": {
                    "en": "Structure 5-part friendly letters, craft meaningful diary reflections, and lead with empathy, courage, and integrity!",
                    "sw": "Young Leader & Friendly Letter Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-young-leader",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-science-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-SCIE",
      "title": {
        "en": "Science & Technology",
        "sw": "Sayansi na Teknolojia"
      },
      "description": {
        "en": "Inquiry-based investigation into fungi and bacteria, plant reproduction, invertebrates, the human respiratory system, mixtures, light, heat, word processing, and mechanics.",
        "sw": "Mtaala wa Sayansi na Teknolojia kwa Grade 5"
      },
      "icon": "Microscope",
      "color": "#06b6d4",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 3,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-sci-living",
          "subjectId": "la-science-g5",
          "code": "SCI-G5-STR-01",
          "title": {
            "en": "Living Things and Environment",
            "sw": "Viumbe Hai na Mazingira"
          },
          "description": {
            "en": "Fungi, bacteria, flowering and non-flowering plants, flower structures, pollination, and classification of invertebrates.",
            "sw": "Viumbe Hai na Mazingira"
          },
          "icon": "leaf",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-sci-u1",
              "strandId": "strand-g5-sci-living",
              "code": "SCI-G5-STR-01-SS1",
              "title": {
                "en": "Fungi and Bacteria",
                "sw": "Fungi and Bacteria"
              },
              "description": {
                "en": "Investigating the characteristics of fungi (mushrooms, yeast, moulds) and microscopic bacteria; distinguishing between useful and harmful fungi/bacteria; exploring biological processes such as decomposition, milk fermentation (mursik/yoghurt), and dough rising; understanding safety precautions when handling unknown moulds and mushrooms in the environment.",
                "sw": "Investigating the characteristics of fungi (mushrooms, yeast, moulds) and microscopic bacteria; distinguishing between useful and harmful fungi/bacteria; exploring biological processes such as decomposition, milk fermentation (mursik/yoghurt), and dough rising; understanding safety precautions when handling unknown moulds and mushrooms in the environment."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u1-m1",
                  "subStrandId": "substrand-g5-sci-u1",
                  "order": 1,
                  "title": {
                    "en": "Mushroom Explorer & Fungi Investigator Quest",
                    "sw": "Mushroom Explorer & Fungi Investigator Quest"
                  },
                  "description": {
                    "en": "Dissect the anatomy of a mushroom, examine cap, gills, and spores, and learn strict safety protocols for handling fungi!",
                    "sw": "Mushroom Explorer & Fungi Investigator Quest"
                  },
                  "storyContext": {
                    "en": "Dissect the anatomy of a mushroom, examine cap, gills, and spores, and learn strict safety protocols for handling fungi!",
                    "sw": "Mushroom Explorer & Fungi Investigator Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-fungi-investigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u1-m2",
                  "subStrandId": "substrand-g5-sci-u1",
                  "order": 2,
                  "title": {
                    "en": "Microbe Detective & Fermentation Master Quest",
                    "sw": "Microbe Detective & Fermentation Master Quest"
                  },
                  "description": {
                    "en": "Explore beneficial bacteria in traditional mursik, master yeast fermentation in bread, and combat harmful pathogens!",
                    "sw": "Microbe Detective & Fermentation Master Quest"
                  },
                  "storyContext": {
                    "en": "Explore beneficial bacteria in traditional mursik, master yeast fermentation in bread, and combat harmful pathogens!",
                    "sw": "Microbe Detective & Fermentation Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-microbe-detective",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-sci-u2",
              "strandId": "strand-g5-sci-living",
              "code": "SCI-G5-STR-01-SS2",
              "title": {
                "en": "Flowering and Non-Flowering Plants",
                "sw": "Flowering and Non-Flowering Plants"
              },
              "description": {
                "en": "Classifying plants into flowering plants (maize, beans, sunflowers) and non-flowering plants (ferns, mosses, pine/conifers); examining the reproductive anatomy of a complete flower (sepals, petals, stamen, pistil); investigating wind and insect pollination adaptations; understanding fertilization and seed formation in flowering plants.",
                "sw": "Classifying plants into flowering plants (maize, beans, sunflowers) and non-flowering plants (ferns, mosses, pine/conifers); examining the reproductive anatomy of a complete flower (sepals, petals, stamen, pistil); investigating wind and insect pollination adaptations; understanding fertilization and seed formation in flowering plants."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u2-m1",
                  "subStrandId": "substrand-g5-sci-u2",
                  "order": 1,
                  "title": {
                    "en": "Botanical Scout & Flower Anatomy Quest",
                    "sw": "Botanical Scout & Flower Anatomy Quest"
                  },
                  "description": {
                    "en": "Classify flowering vs non-flowering flora, dissect stamen and pistil parts, and explore spore reproduction in ferns!",
                    "sw": "Botanical Scout & Flower Anatomy Quest"
                  },
                  "storyContext": {
                    "en": "Classify flowering vs non-flowering flora, dissect stamen and pistil parts, and explore spore reproduction in ferns!",
                    "sw": "Botanical Scout & Flower Anatomy Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-botanical-scout",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u2-m2",
                  "subStrandId": "substrand-g5-sci-u2",
                  "order": 2,
                  "title": {
                    "en": "Pollination Pioneer & Seed Creator Quest",
                    "sw": "Pollination Pioneer & Seed Creator Quest"
                  },
                  "description": {
                    "en": "Compare wind vs insect pollination, track bee foraging behavior, and discover how ovules become fertile seeds!",
                    "sw": "Pollination Pioneer & Seed Creator Quest"
                  },
                  "storyContext": {
                    "en": "Compare wind vs insect pollination, track bee foraging behavior, and discover how ovules become fertile seeds!",
                    "sw": "Pollination Pioneer & Seed Creator Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-pollination-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-sci-u3",
              "strandId": "strand-g5-sci-living",
              "code": "SCI-G5-STR-01-SS3",
              "title": {
                "en": "Invertebrates and Insect Metamorphosis",
                "sw": "Invertebrates and Insect Metamorphosis"
              },
              "description": {
                "en": "Classifying common invertebrates (insects, arachnids, myriapods, molluscs, worms); examining physical characteristics such as body parts and leg counts; comparing complete and incomplete insect metamorphosis; investigating ecological and agricultural roles of invertebrates in Kenyan habitats.",
                "sw": "Classifying common invertebrates (insects, arachnids, myriapods, molluscs, worms); examining physical characteristics such as body parts and leg counts; comparing complete and incomplete insect metamorphosis; investigating ecological and agricultural roles of invertebrates in Kenyan habitats."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u3-m1",
                  "subStrandId": "substrand-g5-sci-u3",
                  "order": 1,
                  "title": {
                    "en": "Invertebrate Safari & Classification Quest",
                    "sw": "Invertebrate Safari & Classification Quest"
                  },
                  "description": {
                    "en": "Explore the miniature animal kingdom, count legs and body segments, and classify insects, arachnids, myriapods, and molluscs!",
                    "sw": "Invertebrate Safari & Classification Quest"
                  },
                  "storyContext": {
                    "en": "Explore the miniature animal kingdom, count legs and body segments, and classify insects, arachnids, myriapods, and molluscs!",
                    "sw": "Invertebrate Safari & Classification Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-invertebrate-safari",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u3-m2",
                  "subStrandId": "substrand-g5-sci-u3",
                  "order": 2,
                  "title": {
                    "en": "Metamorphosis & Insect Life Cycle Quest",
                    "sw": "Metamorphosis & Insect Life Cycle Quest"
                  },
                  "description": {
                    "en": "Follow the life transformations of butterflies and grasshoppers, and investigate both beneficial and pest insects in Kenya!",
                    "sw": "Metamorphosis & Insect Life Cycle Quest"
                  },
                  "storyContext": {
                    "en": "Follow the life transformations of butterflies and grasshoppers, and investigate both beneficial and pest insects in Kenya!",
                    "sw": "Metamorphosis & Insect Life Cycle Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-metamorphosis-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-sci-human-body",
          "subjectId": "la-science-g5",
          "code": "SCI-G5-STR-02",
          "title": {
            "en": "Human Body and Health",
            "sw": "Mwili wa Binadamu na Afya"
          },
          "description": {
            "en": "Human respiratory system, lungs and breathing mechanics, sense organs and sensory hygiene, and communicable respiratory illness prevention.",
            "sw": "Mwili wa Binadamu na Afya"
          },
          "icon": "activity",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-sci-u4",
              "strandId": "strand-g5-sci-human-body",
              "code": "SCI-G5-STR-02-SS1",
              "title": {
                "en": "Human Breathing System",
                "sw": "Human Breathing System"
              },
              "description": {
                "en": "Identifying organs of the respiratory system (nose, trachea, bronchi, bronchioles, alveoli, lungs, diaphragm); analyzing the mechanics of inhalation and exhalation; demonstrating gas exchange concepts; cultivating respiratory hygiene and habits that maintain lung health.",
                "sw": "Identifying organs of the respiratory system (nose, trachea, bronchi, bronchioles, alveoli, lungs, diaphragm); analyzing the mechanics of inhalation and exhalation; demonstrating gas exchange concepts; cultivating respiratory hygiene and habits that maintain lung health."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u4-m1",
                  "subStrandId": "substrand-g5-sci-u4",
                  "order": 1,
                  "title": {
                    "en": "Respiratory Anatomy & Airway Journey Quest",
                    "sw": "Respiratory Anatomy & Airway Journey Quest"
                  },
                  "description": {
                    "en": "Trace the path of oxygen through the nasal cavity, trachea, bronchi, and microscopic alveoli deep inside the human lungs!",
                    "sw": "Respiratory Anatomy & Airway Journey Quest"
                  },
                  "storyContext": {
                    "en": "Trace the path of oxygen through the nasal cavity, trachea, bronchi, and microscopic alveoli deep inside the human lungs!",
                    "sw": "Respiratory Anatomy & Airway Journey Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-airway-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u4-m2",
                  "subStrandId": "substrand-g5-sci-u4",
                  "order": 2,
                  "title": {
                    "en": "Inhalation Mechanics & Lung Health Quest",
                    "sw": "Inhalation Mechanics & Lung Health Quest"
                  },
                  "description": {
                    "en": "Master the physics of lung expansion, diaphragm movements, and best practices for protecting respiratory organs!",
                    "sw": "Inhalation Mechanics & Lung Health Quest"
                  },
                  "storyContext": {
                    "en": "Master the physics of lung expansion, diaphragm movements, and best practices for protecting respiratory organs!",
                    "sw": "Inhalation Mechanics & Lung Health Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-respiratory-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-sci-u5",
              "strandId": "strand-g5-sci-human-body",
              "code": "SCI-G5-STR-02-SS2",
              "title": {
                "en": "Human Sense Organs and Sensory Care",
                "sw": "Human Sense Organs and Sensory Care"
              },
              "description": {
                "en": "Investigating the five human sense organs (eyes, ears, nose, tongue, skin); exploring sensory receptors and their specific stimuli (light, sound, chemicals, touch, temperature); practicing daily sensory hygiene; adopting protective measures against noise pollution, sharp objects, and eye hazards.",
                "sw": "Investigating the five human sense organs (eyes, ears, nose, tongue, skin); exploring sensory receptors and their specific stimuli (light, sound, chemicals, touch, temperature); practicing daily sensory hygiene; adopting protective measures against noise pollution, sharp objects, and eye hazards."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u5-m1",
                  "subStrandId": "substrand-g5-sci-u5",
                  "order": 1,
                  "title": {
                    "en": "Five Senses Explorer Quest",
                    "sw": "Five Senses Explorer Quest"
                  },
                  "description": {
                    "en": "Investigate how eyes, ears, nose, tongue, and skin capture stimuli and relay vital information to your brain!",
                    "sw": "Five Senses Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Investigate how eyes, ears, nose, tongue, and skin capture stimuli and relay vital information to your brain!",
                    "sw": "Five Senses Explorer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-five-senses-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u5-m2",
                  "subStrandId": "substrand-g5-sci-u5",
                  "order": 2,
                  "title": {
                    "en": "Sensory Care & Hygiene Guardian Quest",
                    "sw": "Sensory Care & Hygiene Guardian Quest"
                  },
                  "description": {
                    "en": "Master everyday safety rules to safeguard delicate eardrums, protect eyesight, and practice inclusive support for others!",
                    "sw": "Sensory Care & Hygiene Guardian Quest"
                  },
                  "storyContext": {
                    "en": "Master everyday safety rules to safeguard delicate eardrums, protect eyesight, and practice inclusive support for others!",
                    "sw": "Sensory Care & Hygiene Guardian Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sensory-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-sci-matter-energy",
          "subjectId": "la-science-g5",
          "code": "SCI-G5-STR-03",
          "title": {
            "en": "Matter and Energy",
            "sw": "Mada na Nishati"
          },
          "description": {
            "en": "Mixtures and separation techniques, properties of light, reflection, shadows, heat transfer methods, conductors, and temperature measurement.",
            "sw": "Mada na Nishati"
          },
          "icon": "zap",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-sci-u6",
              "strandId": "strand-g5-sci-matter-energy",
              "code": "SCI-G5-STR-03-SS1",
              "title": {
                "en": "Mixtures and Separation Techniques",
                "sw": "Mixtures and Separation Techniques"
              },
              "description": {
                "en": "Categorizing homogeneous and heterogeneous mixtures (solid-solid, solid-liquid, liquid-liquid); experimenting with practical separation methods (sieving, winnowing, hand-picking, filtration, decantation, evaporation, magnetic separation); relating separation processes to Kenyan farming, domestic, and industrial practices.",
                "sw": "Categorizing homogeneous and heterogeneous mixtures (solid-solid, solid-liquid, liquid-liquid); experimenting with practical separation methods (sieving, winnowing, hand-picking, filtration, decantation, evaporation, magnetic separation); relating separation processes to Kenyan farming, domestic, and industrial practices."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u6-m1",
                  "subStrandId": "substrand-g5-sci-u6",
                  "order": 1,
                  "title": {
                    "en": "Mixture Investigation Lab Quest",
                    "sw": "Mixture Investigation Lab Quest"
                  },
                  "description": {
                    "en": "Classify mixtures into solutions and suspensions across solid, liquid, and gas combinations in everyday Kenyan life!",
                    "sw": "Mixture Investigation Lab Quest"
                  },
                  "storyContext": {
                    "en": "Classify mixtures into solutions and suspensions across solid, liquid, and gas combinations in everyday Kenyan life!",
                    "sw": "Mixture Investigation Lab Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-mixture-investigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u6-m2",
                  "subStrandId": "substrand-g5-sci-u6",
                  "order": 2,
                  "title": {
                    "en": "Separation Master Quest",
                    "sw": "Separation Master Quest"
                  },
                  "description": {
                    "en": "Harness sieving, winnowing, filtration, decantation, and evaporation to separate practical mixtures with scientific precision!",
                    "sw": "Separation Master Quest"
                  },
                  "storyContext": {
                    "en": "Harness sieving, winnowing, filtration, decantation, and evaporation to separate practical mixtures with scientific precision!",
                    "sw": "Separation Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-separation-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-sci-u7",
              "strandId": "strand-g5-sci-matter-energy",
              "code": "SCI-G5-STR-03-SS2",
              "title": {
                "en": "Light Energy, Shadows and Reflection",
                "sw": "Light Energy, Shadows and Reflection"
              },
              "description": {
                "en": "Investigating sources of light; demonstrating that light travels in straight lines (rectilinear propagation); classifying materials as transparent, translucent, or opaque; exploring shadow formation and factors affecting shadow size; investigating plane mirror reflection and making simple optical devices like periscopes.",
                "sw": "Investigating sources of light; demonstrating that light travels in straight lines (rectilinear propagation); classifying materials as transparent, translucent, or opaque; exploring shadow formation and factors affecting shadow size; investigating plane mirror reflection and making simple optical devices like periscopes."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u7-m1",
                  "subStrandId": "substrand-g5-sci-u7",
                  "order": 1,
                  "title": {
                    "en": "Light Ray & Shadow Investigator Quest",
                    "sw": "Light Ray & Shadow Investigator Quest"
                  },
                  "description": {
                    "en": "Verify rectilinear propagation with pinholes, test transparent versus opaque materials, and manipulate shadow shapes!",
                    "sw": "Light Ray & Shadow Investigator Quest"
                  },
                  "storyContext": {
                    "en": "Verify rectilinear propagation with pinholes, test transparent versus opaque materials, and manipulate shadow shapes!",
                    "sw": "Light Ray & Shadow Investigator Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-light-ray-investigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u7-m2",
                  "subStrandId": "substrand-g5-sci-u7",
                  "order": 2,
                  "title": {
                    "en": "Reflection & Optical Tools Master Quest",
                    "sw": "Reflection & Optical Tools Master Quest"
                  },
                  "description": {
                    "en": "Explore plane mirrors, lateral inversion, angles of reflection, and construct working periscopes for real-world missions!",
                    "sw": "Reflection & Optical Tools Master Quest"
                  },
                  "storyContext": {
                    "en": "Explore plane mirrors, lateral inversion, angles of reflection, and construct working periscopes for real-world missions!",
                    "sw": "Reflection & Optical Tools Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-reflection-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-sci-u8",
              "strandId": "strand-g5-sci-matter-energy",
              "code": "SCI-G5-STR-03-SS3",
              "title": {
                "en": "Heat Energy, Transfer and Temperature",
                "sw": "Heat Energy, Transfer and Temperature"
              },
              "description": {
                "en": "Exploring modes of heat transfer (conduction in solids, convection in fluids, radiation across space); differentiating between thermal conductors and insulators; investigating thermal expansion and contraction; measuring temperature accurately in degrees Celsius; applying heat conservation in Kenyan energy-saving jikos and cooking practices.",
                "sw": "Exploring modes of heat transfer (conduction in solids, convection in fluids, radiation across space); differentiating between thermal conductors and insulators; investigating thermal expansion and contraction; measuring temperature accurately in degrees Celsius; applying heat conservation in Kenyan energy-saving jikos and cooking practices."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u8-m1",
                  "subStrandId": "substrand-g5-sci-u8",
                  "order": 1,
                  "title": {
                    "en": "Thermal Energy & Heat Transfer Quest",
                    "sw": "Thermal Energy & Heat Transfer Quest"
                  },
                  "description": {
                    "en": "Investigate heat movement through conduction, convection currents, and radiant thermal waves in domestic settings!",
                    "sw": "Thermal Energy & Heat Transfer Quest"
                  },
                  "storyContext": {
                    "en": "Investigate heat movement through conduction, convection currents, and radiant thermal waves in domestic settings!",
                    "sw": "Thermal Energy & Heat Transfer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-heat-transfer-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u8-m2",
                  "subStrandId": "substrand-g5-sci-u8",
                  "order": 2,
                  "title": {
                    "en": "Temperature & Energy Conservation Quest",
                    "sw": "Temperature & Energy Conservation Quest"
                  },
                  "description": {
                    "en": "Read thermometers accurately, understand thermal expansion in engineering, and evaluate Kenya Ceramic Jikos!",
                    "sw": "Temperature & Energy Conservation Quest"
                  },
                  "storyContext": {
                    "en": "Read thermometers accurately, understand thermal expansion in engineering, and evaluate Kenya Ceramic Jikos!",
                    "sw": "Temperature & Energy Conservation Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-thermal-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-sci-tech",
          "subjectId": "la-science-g5",
          "code": "SCI-G5-STR-04",
          "title": {
            "en": "Digital Technology and Mechanics",
            "sw": "Teknolojia ya Kidijitali na Mitambo"
          },
          "description": {
            "en": "Word processing, document formatting, typing ergonomics, classes of levers, pulleys, and friction in simple machines.",
            "sw": "Teknolojia ya Kidijitali na Mitambo"
          },
          "icon": "cpu",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-sci-u9",
              "strandId": "strand-g5-sci-tech",
              "code": "SCI-G5-STR-04-SS1",
              "title": {
                "en": "Word Processing and Digital Tools",
                "sw": "Word Processing and Digital Tools"
              },
              "description": {
                "en": "Navigating word processing applications; creating, editing, and formatting documents (font styles, sizes, colours, alignment, bullet points); inserting images and tables; practicing safe file saving and storage; applying healthy typing ergonomics and practicing cybersecurity ethics.",
                "sw": "Navigating word processing applications; creating, editing, and formatting documents (font styles, sizes, colours, alignment, bullet points); inserting images and tables; practicing safe file saving and storage; applying healthy typing ergonomics and practicing cybersecurity ethics."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u9-m1",
                  "subStrandId": "substrand-g5-sci-u9",
                  "order": 1,
                  "title": {
                    "en": "Digital Scribe & Text Formatting Quest",
                    "sw": "Digital Scribe & Text Formatting Quest"
                  },
                  "description": {
                    "en": "Master keyboard shortcuts, text styling, paragraph alignment, and edit documents with word processing power!",
                    "sw": "Digital Scribe & Text Formatting Quest"
                  },
                  "storyContext": {
                    "en": "Master keyboard shortcuts, text styling, paragraph alignment, and edit documents with word processing power!",
                    "sw": "Digital Scribe & Text Formatting Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-digital-scribe",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u9-m2",
                  "subStrandId": "substrand-g5-sci-u9",
                  "order": 2,
                  "title": {
                    "en": "Document Architect & Cyber Safety Quest",
                    "sw": "Document Architect & Cyber Safety Quest"
                  },
                  "description": {
                    "en": "Organize files, insert tables and graphics, practice perfect ergonomic posture, and protect online privacy!",
                    "sw": "Document Architect & Cyber Safety Quest"
                  },
                  "storyContext": {
                    "en": "Organize files, insert tables and graphics, practice perfect ergonomic posture, and protect online privacy!",
                    "sw": "Document Architect & Cyber Safety Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cyber-safety-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-sci-u10",
              "strandId": "strand-g5-sci-tech",
              "code": "SCI-G5-STR-04-SS2",
              "title": {
                "en": "Levers, Pulleys and Friction",
                "sw": "Levers, Pulleys and Friction"
              },
              "description": {
                "en": "Investigating simple machines; identifying parts of a lever (fulcrum, load, effort); classifying first, second, and third class levers; exploring fixed and movable pulleys; analyzing friction as an opposing force, its everyday advantages, disadvantages, and methods of reducing or increasing friction in machines.",
                "sw": "Investigating simple machines; identifying parts of a lever (fulcrum, load, effort); classifying first, second, and third class levers; exploring fixed and movable pulleys; analyzing friction as an opposing force, its everyday advantages, disadvantages, and methods of reducing or increasing friction in machines."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-sci-u10-m1",
                  "subStrandId": "substrand-g5-sci-u10",
                  "order": 1,
                  "title": {
                    "en": "Master of Levers & Pulleys Quest",
                    "sw": "Master of Levers & Pulleys Quest"
                  },
                  "description": {
                    "en": "Identify pivots, loads, and efforts across all 3 lever classes and hoist heavy weights using simple pulleys!",
                    "sw": "Master of Levers & Pulleys Quest"
                  },
                  "storyContext": {
                    "en": "Identify pivots, loads, and efforts across all 3 lever classes and hoist heavy weights using simple pulleys!",
                    "sw": "Master of Levers & Pulleys Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-lever-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-sci-u10-m2",
                  "subStrandId": "substrand-g5-sci-u10",
                  "order": 2,
                  "title": {
                    "en": "Friction Mechanic & Force Optimizer Quest",
                    "sw": "Friction Mechanic & Force Optimizer Quest"
                  },
                  "description": {
                    "en": "Diagnose friction in machines, apply lubricants to squeaky parts, and engineer tire grips for road safety!",
                    "sw": "Friction Mechanic & Force Optimizer Quest"
                  },
                  "storyContext": {
                    "en": "Diagnose friction in machines, apply lubricants to squeaky parts, and engineer tire grips for road safety!",
                    "sw": "Friction Mechanic & Force Optimizer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-friction-mechanic",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-agri-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-AGRI",
      "title": {
        "en": "Agriculture & Nutrition",
        "sw": "Kilimo na Lishe Bora"
      },
      "description": {
        "en": "Soil recovery and conservation, organic composting, container gardening, caring for small domestic animals, balanced nutrition and traditional food preservation in Kenya.",
        "sw": "Mtaala wa Kilimo na Lishe Bora kwa Grade 5"
      },
      "icon": "Sprout",
      "color": "#84cc16",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 4,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-agri-soil",
          "subjectId": "la-agri-g5",
          "code": "AGRI-G5-STR-01",
          "title": {
            "en": "Conserving Agricultural Environment",
            "sw": "Uhifadhi wa Mazingira ya Kilimo"
          },
          "description": {
            "en": "Soil recovery from deposition sites, types of soil erosion and control methods, organic compost preparation, and soil fertility management.",
            "sw": "Uhifadhi wa Mazingira ya Kilimo"
          },
          "icon": "globe",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-agri-u1",
              "strandId": "strand-g5-agri-soil",
              "code": "AGRI-G5-STR-01-SS1",
              "title": {
                "en": "Soil Recovery and Erosion Control",
                "sw": "Soil Recovery and Erosion Control"
              },
              "description": {
                "en": "Identifying types of soil erosion (splash, sheet, rill, gully); investigating causes such as steep slopes, overgrazing, and deforestation; collecting and recovering topsoil from deposition sites; demonstrating soil conservation measures including contour farming, mulching, vetiver grass strips, and check dams across Kenyan agricultural landscapes.",
                "sw": "Identifying types of soil erosion (splash, sheet, rill, gully); investigating causes such as steep slopes, overgrazing, and deforestation; collecting and recovering topsoil from deposition sites; demonstrating soil conservation measures including contour farming, mulching, vetiver grass strips, and check dams across Kenyan agricultural landscapes."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u1-m1",
                  "subStrandId": "substrand-g5-agri-u1",
                  "order": 1,
                  "title": {
                    "en": "Soil Erosion Detective Quest",
                    "sw": "Soil Erosion Detective Quest"
                  },
                  "description": {
                    "en": "Investigate splash, sheet, rill, and gully erosion across farmlands and pinpoint destructive causes of soil loss!",
                    "sw": "Soil Erosion Detective Quest"
                  },
                  "storyContext": {
                    "en": "Investigate splash, sheet, rill, and gully erosion across farmlands and pinpoint destructive causes of soil loss!",
                    "sw": "Soil Erosion Detective Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-erosion-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u1-m2",
                  "subStrandId": "substrand-g5-agri-u1",
                  "order": 2,
                  "title": {
                    "en": "Soil Recovery & Conservation Hero Quest",
                    "sw": "Soil Recovery & Conservation Hero Quest"
                  },
                  "description": {
                    "en": "Recover washed away topsoil from ditches, construct stone check dams, and plant grass strips on steep slopes!",
                    "sw": "Soil Recovery & Conservation Hero Quest"
                  },
                  "storyContext": {
                    "en": "Recover washed away topsoil from ditches, construct stone check dams, and plant grass strips on steep slopes!",
                    "sw": "Soil Recovery & Conservation Hero Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-soil-conservator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-agri-u2",
              "strandId": "strand-g5-agri-soil",
              "code": "AGRI-G5-STR-01-SS2",
              "title": {
                "en": "Organic Compost and Soil Fertility",
                "sw": "Organic Compost and Soil Fertility"
              },
              "description": {
                "en": "Exploring composting methods (pit method and heap method); selecting suitable organic materials (crop residues, animal manure, green grass, wood ash); constructing layered compost piles; managing decomposition through aeration and watering; testing compost maturity and applying finished organic humus to vegetable plots.",
                "sw": "Exploring composting methods (pit method and heap method); selecting suitable organic materials (crop residues, animal manure, green grass, wood ash); constructing layered compost piles; managing decomposition through aeration and watering; testing compost maturity and applying finished organic humus to vegetable plots."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u2-m1",
                  "subStrandId": "substrand-g5-agri-u2",
                  "order": 1,
                  "title": {
                    "en": "Compost Builder & Waste Recycler Quest",
                    "sw": "Compost Builder & Waste Recycler Quest"
                  },
                  "description": {
                    "en": "Gather organic crop waste, farmyard manure, and ash to design high-efficiency compost heaps and pits!",
                    "sw": "Compost Builder & Waste Recycler Quest"
                  },
                  "storyContext": {
                    "en": "Gather organic crop waste, farmyard manure, and ash to design high-efficiency compost heaps and pits!",
                    "sw": "Compost Builder & Waste Recycler Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-compost-builder",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u2-m2",
                  "subStrandId": "substrand-g5-agri-u2",
                  "order": 2,
                  "title": {
                    "en": "Humus Master & Soil Fertility Quest",
                    "sw": "Humus Master & Soil Fertility Quest"
                  },
                  "description": {
                    "en": "Master temperature checks, turning schedules, maturity testing, and feed crops with rich organic manure!",
                    "sw": "Humus Master & Soil Fertility Quest"
                  },
                  "storyContext": {
                    "en": "Master temperature checks, turning schedules, maturity testing, and feed crops with rich organic manure!",
                    "sw": "Humus Master & Soil Fertility Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-humus-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-agri-crops",
          "subjectId": "la-agri-g5",
          "code": "AGRI-G5-STR-02",
          "title": {
            "en": "Crop Production & Innovative Gardening",
            "sw": "Kilimo cha Mazao na Bustani za Ubunifu"
          },
          "description": {
            "en": "Container and vertical gardening, multi-storey sack gardens, vegetative crop propagation, nursery management, and seedling care.",
            "sw": "Kilimo cha Mazao na Bustani za Ubunifu"
          },
          "icon": "sun",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-agri-u3",
              "strandId": "strand-g5-agri-crops",
              "code": "AGRI-G5-STR-02-SS1",
              "title": {
                "en": "Container Gardening and Innovative Cropping",
                "sw": "Container Gardening and Innovative Cropping"
              },
              "description": {
                "en": "Designing innovative small-space cropping systems (container gardens, multi-storey sack gardens, vertical wall gardens, tyre gardens); preparing suitable potting soil mixtures (topsoil, organic manure, sand); planting and managing vegetables (sukuma wiki, spinach, coriander, capsicum); utilizing micro-irrigation and practicing progressive leaf harvesting in urban and peri-urban Kenyan homesteads.",
                "sw": "Designing innovative small-space cropping systems (container gardens, multi-storey sack gardens, vertical wall gardens, tyre gardens); preparing suitable potting soil mixtures (topsoil, organic manure, sand); planting and managing vegetables (sukuma wiki, spinach, coriander, capsicum); utilizing micro-irrigation and practicing progressive leaf harvesting in urban and peri-urban Kenyan homesteads."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u3-m1",
                  "subStrandId": "substrand-g5-agri-u3",
                  "order": 1,
                  "title": {
                    "en": "Innovative Container Gardener Quest",
                    "sw": "Innovative Container Gardener Quest"
                  },
                  "description": {
                    "en": "Transform discarded containers, tyres, and buckets into vibrant food-growing micro-gardens for urban homesteads!",
                    "sw": "Innovative Container Gardener Quest"
                  },
                  "storyContext": {
                    "en": "Transform discarded containers, tyres, and buckets into vibrant food-growing micro-gardens for urban homesteads!",
                    "sw": "Innovative Container Gardener Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-container-gardener",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u3-m2",
                  "subStrandId": "substrand-g5-agri-u3",
                  "order": 2,
                  "title": {
                    "en": "Multi-Storey Sack & Vertical Crop Quest",
                    "sw": "Multi-Storey Sack & Vertical Crop Quest"
                  },
                  "description": {
                    "en": "Engineer high-density vertical sack gardens with stone core drainage, micro-mulch, and harvest fresh greens continuously!",
                    "sw": "Multi-Storey Sack & Vertical Crop Quest"
                  },
                  "storyContext": {
                    "en": "Engineer high-density vertical sack gardens with stone core drainage, micro-mulch, and harvest fresh greens continuously!",
                    "sw": "Multi-Storey Sack & Vertical Crop Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-vertical-gardener",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-agri-u4",
              "strandId": "strand-g5-agri-crops",
              "code": "AGRI-G5-STR-02-SS2",
              "title": {
                "en": "Vegetative Crop Propagation and Nursery Care",
                "sw": "Vegetative Crop Propagation and Nursery Care"
              },
              "description": {
                "en": "Investigating vegetative asexual plant propagation using stem cuttings (cassava, sweet potatoes, sugarcane), suckers (banana, pineapple), splits (pyrethrum), and tubers (Irish potatoes); managing seedling nursery beds (watering, shading, thinning, pricking out, weeding, hardening off); transplanting healthy seedlings at late afternoon to minimize transplant shock.",
                "sw": "Investigating vegetative asexual plant propagation using stem cuttings (cassava, sweet potatoes, sugarcane), suckers (banana, pineapple), splits (pyrethrum), and tubers (Irish potatoes); managing seedling nursery beds (watering, shading, thinning, pricking out, weeding, hardening off); transplanting healthy seedlings at late afternoon to minimize transplant shock."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u4-m1",
                  "subStrandId": "substrand-g5-agri-u4",
                  "order": 1,
                  "title": {
                    "en": "Vegetative Propagation Specialist Quest",
                    "sw": "Vegetative Propagation Specialist Quest"
                  },
                  "description": {
                    "en": "Master asexual propagation using stem cuttings, banana suckers, pyrethrum splits, and potato tubers!",
                    "sw": "Vegetative Propagation Specialist Quest"
                  },
                  "storyContext": {
                    "en": "Master asexual propagation using stem cuttings, banana suckers, pyrethrum splits, and potato tubers!",
                    "sw": "Vegetative Propagation Specialist Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-propagation-specialist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u4-m2",
                  "subStrandId": "substrand-g5-agri-u4",
                  "order": 2,
                  "title": {
                    "en": "Nursery Bed Master & Transplanting Hero Quest",
                    "sw": "Nursery Bed Master & Transplanting Hero Quest"
                  },
                  "description": {
                    "en": "Care for delicate seedlings with fine-rose watering, thinning, hardening off, and transplant without wilting shock!",
                    "sw": "Nursery Bed Master & Transplanting Hero Quest"
                  },
                  "storyContext": {
                    "en": "Care for delicate seedlings with fine-rose watering, thinning, hardening off, and transplant without wilting shock!",
                    "sw": "Nursery Bed Master & Transplanting Hero Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-nursery-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-agri-animals",
          "subjectId": "la-agri-g5",
          "code": "AGRI-G5-STR-03",
          "title": {
            "en": "Domestic Animal Production & Welfare",
            "sw": "Ufugaji wa Wanyama na Utunzaji Bora"
          },
          "description": {
            "en": "Rearing small domestic animals including poultry and rabbits, housing requirements, feeding, hygiene, and compassionate animal welfare.",
            "sw": "Ufugaji wa Wanyama na Utunzaji Bora"
          },
          "icon": "paw",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-agri-u5",
              "strandId": "strand-g5-agri-animals",
              "code": "AGRI-G5-STR-03-SS1",
              "title": {
                "en": "Rearing Small Domestic Animals",
                "sw": "Rearing Small Domestic Animals"
              },
              "description": {
                "en": "Identifying small domestic animals reared on Kenyan farms (rabbits, poultry, guinea pigs); designing proper housing (hutches, chicken coops, ventilation, predator protection); providing balanced feeds (greens, grains, pellets) and clean water; applying humane animal handling and welfare practices in accordance with Kenyan guidelines.",
                "sw": "Identifying small domestic animals reared on Kenyan farms (rabbits, poultry, guinea pigs); designing proper housing (hutches, chicken coops, ventilation, predator protection); providing balanced feeds (greens, grains, pellets) and clean water; applying humane animal handling and welfare practices in accordance with Kenyan guidelines."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u5-m1",
                  "subStrandId": "substrand-g5-agri-u5",
                  "order": 1,
                  "title": {
                    "en": "Small Animal Caretaker Quest",
                    "sw": "Small Animal Caretaker Quest"
                  },
                  "description": {
                    "en": "Design predator-proof raised hutches, well-ventilated poultry coops, and master basic husbandry for rabbits and birds!",
                    "sw": "Small Animal Caretaker Quest"
                  },
                  "storyContext": {
                    "en": "Design predator-proof raised hutches, well-ventilated poultry coops, and master basic husbandry for rabbits and birds!",
                    "sw": "Small Animal Caretaker Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-animal-caretaker",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u5-m2",
                  "subStrandId": "substrand-g5-agri-u5",
                  "order": 2,
                  "title": {
                    "en": "Animal Welfare & Nutrition Master Quest",
                    "sw": "Animal Welfare & Nutrition Master Quest"
                  },
                  "description": {
                    "en": "Formulate balanced rabbit and poultry rations, prevent digestive bloat, and handle small domestic animals with gentle compassion!",
                    "sw": "Animal Welfare & Nutrition Master Quest"
                  },
                  "storyContext": {
                    "en": "Formulate balanced rabbit and poultry rations, prevent digestive bloat, and handle small domestic animals with gentle compassion!",
                    "sw": "Animal Welfare & Nutrition Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-animal-welfare-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-agri-u6",
              "strandId": "strand-g5-agri-animals",
              "code": "AGRI-G5-STR-03-SS2",
              "title": {
                "en": "Small Animal Health and Hygiene",
                "sw": "Small Animal Health and Hygiene"
              },
              "description": {
                "en": "Distinguishing between healthy and diseased small animals through vital signs and behaviour; identifying common external parasites (fleas, mites, lice) and internal parasites (worms); executing routine hygiene and pest control (dusting, cleaning feeding troughs, pen disinfection); practicing biosecurity measures including isolation and sanitary carcass disposal.",
                "sw": "Distinguishing between healthy and diseased small animals through vital signs and behaviour; identifying common external parasites (fleas, mites, lice) and internal parasites (worms); executing routine hygiene and pest control (dusting, cleaning feeding troughs, pen disinfection); practicing biosecurity measures including isolation and sanitary carcass disposal."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u6-m1",
                  "subStrandId": "substrand-g5-agri-u6",
                  "order": 1,
                  "title": {
                    "en": "Small Animal Health Detective Quest",
                    "sw": "Small Animal Health Detective Quest"
                  },
                  "description": {
                    "en": "Conduct visual health inspections, recognize abnormal symptoms in poultry and rabbits, and isolate sick stock promptly!",
                    "sw": "Small Animal Health Detective Quest"
                  },
                  "storyContext": {
                    "en": "Conduct visual health inspections, recognize abnormal symptoms in poultry and rabbits, and isolate sick stock promptly!",
                    "sw": "Small Animal Health Detective Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-animal-health-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u6-m2",
                  "subStrandId": "substrand-g5-agri-u6",
                  "order": 2,
                  "title": {
                    "en": "Biosecurity & Hygiene Guardian Quest",
                    "sw": "Biosecurity & Hygiene Guardian Quest"
                  },
                  "description": {
                    "en": "Eradicate external mites and internal worms, sanitize animal housing, and enforce rigorous homestead biosecurity!",
                    "sw": "Biosecurity & Hygiene Guardian Quest"
                  },
                  "storyContext": {
                    "en": "Eradicate external mites and internal worms, sanitize animal housing, and enforce rigorous homestead biosecurity!",
                    "sw": "Biosecurity & Hygiene Guardian Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-biosecurity-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-agri-nutrition",
          "subjectId": "la-agri-g5",
          "code": "AGRI-G5-STR-04",
          "title": {
            "en": "Food, Nutrition & Kitchen Hygiene",
            "sw": "Chakula, Lishe na Usafi wa Jikoni"
          },
          "description": {
            "en": "Nutritional food groups, balanced meal planning, conserving nutrients during cooking, indigenous food crops, and traditional food preservation.",
            "sw": "Chakula, Lishe na Usafi wa Jikoni"
          },
          "icon": "utensils",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-agri-u7",
              "strandId": "strand-g5-agri-nutrition",
              "code": "AGRI-G5-STR-04-SS1",
              "title": {
                "en": "Balanced Diet and Healthy Eating",
                "sw": "Balanced Diet and Healthy Eating"
              },
              "description": {
                "en": "Categorizing foods into three major functional food groups (energy-giving carbohydrates & fats, body-building proteins, and protective vitamins & minerals); understanding the vital roles of dietary fibre and drinking water; planning balanced everyday Kenyan meals; promoting indigenous nutrient-rich food crops (millet, sorghum, managu, terere, nduma); preventing nutritional deficiency disorders (kwashiorkor, marasmus, rickets, anemia, scurvy).",
                "sw": "Categorizing foods into three major functional food groups (energy-giving carbohydrates & fats, body-building proteins, and protective vitamins & minerals); understanding the vital roles of dietary fibre and drinking water; planning balanced everyday Kenyan meals; promoting indigenous nutrient-rich food crops (millet, sorghum, managu, terere, nduma); preventing nutritional deficiency disorders (kwashiorkor, marasmus, rickets, anemia, scurvy)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u7-m1",
                  "subStrandId": "substrand-g5-agri-u7",
                  "order": 1,
                  "title": {
                    "en": "Nutritious Meal Architect Quest",
                    "sw": "Nutritious Meal Architect Quest"
                  },
                  "description": {
                    "en": "Classify foods into energy, body-building, and protective groups, and balance every meal for peak vitality!",
                    "sw": "Nutritious Meal Architect Quest"
                  },
                  "storyContext": {
                    "en": "Classify foods into energy, body-building, and protective groups, and balance every meal for peak vitality!",
                    "sw": "Nutritious Meal Architect Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-meal-architect",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u7-m2",
                  "subStrandId": "substrand-g5-agri-u7",
                  "order": 2,
                  "title": {
                    "en": "Indigenous Superfoods & Health Champion Quest",
                    "sw": "Indigenous Superfoods & Health Champion Quest"
                  },
                  "description": {
                    "en": "Discover nutrient-dense traditional Kenyan crops, conquer nutritional deficiencies, and champion community health!",
                    "sw": "Indigenous Superfoods & Health Champion Quest"
                  },
                  "storyContext": {
                    "en": "Discover nutrient-dense traditional Kenyan crops, conquer nutritional deficiencies, and champion community health!",
                    "sw": "Indigenous Superfoods & Health Champion Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-health-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-agri-u8",
              "strandId": "strand-g5-agri-nutrition",
              "code": "AGRI-G5-STR-04-SS2",
              "title": {
                "en": "Nutritive Value and Cooking Methods",
                "sw": "Nutritive Value and Cooking Methods"
              },
              "description": {
                "en": "Investigating cooking methods (boiling, steaming, roasting, shallow frying); analyzing the effect of heat and cooking duration on food nutrients; practicing nutrient conservation techniques (washing vegetables prior to chopping, covering cooking pots, avoiding overcooking); demonstrating strict food hygiene, safe clean water handling, and domestic kitchen sanitation.",
                "sw": "Investigating cooking methods (boiling, steaming, roasting, shallow frying); analyzing the effect of heat and cooking duration on food nutrients; practicing nutrient conservation techniques (washing vegetables prior to chopping, covering cooking pots, avoiding overcooking); demonstrating strict food hygiene, safe clean water handling, and domestic kitchen sanitation."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u8-m1",
                  "subStrandId": "substrand-g5-agri-u8",
                  "order": 1,
                  "title": {
                    "en": "Master Chef & Nutrient Guardian Quest",
                    "sw": "Master Chef & Nutrient Guardian Quest"
                  },
                  "description": {
                    "en": "Master boiling, steaming, and roasting techniques that preserve vital heat-sensitive vitamins and minerals in family meals!",
                    "sw": "Master Chef & Nutrient Guardian Quest"
                  },
                  "storyContext": {
                    "en": "Master boiling, steaming, and roasting techniques that preserve vital heat-sensitive vitamins and minerals in family meals!",
                    "sw": "Master Chef & Nutrient Guardian Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-nutrient-guardian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u8-m2",
                  "subStrandId": "substrand-g5-agri-u8",
                  "order": 2,
                  "title": {
                    "en": "Kitchen Hygiene & Safety Officer Quest",
                    "sw": "Kitchen Hygiene & Safety Officer Quest"
                  },
                  "description": {
                    "en": "Enforce sanitary vegetable washing rules, secure food against contamination, and practice safe water hygiene in every kitchen!",
                    "sw": "Kitchen Hygiene & Safety Officer Quest"
                  },
                  "storyContext": {
                    "en": "Enforce sanitary vegetable washing rules, secure food against contamination, and practice safe water hygiene in every kitchen!",
                    "sw": "Kitchen Hygiene & Safety Officer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kitchen-officer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-agri-u9",
              "strandId": "strand-g5-agri-nutrition",
              "code": "AGRI-G5-STR-04-SS3",
              "title": {
                "en": "Food Preservation Techniques",
                "sw": "Food Preservation Techniques"
              },
              "description": {
                "en": "Investigating causes of food spoilage (bacteria, moulds, yeasts, enzymes, moisture); mastering traditional Kenyan preservation methods (sun drying of vegetables, grains, and fish; smoking; salting; milk fermentation); applying modern hermetic grain storage (PICS bags, airtight containers, ash treatment) to eliminate storage pests without toxic chemicals.",
                "sw": "Investigating causes of food spoilage (bacteria, moulds, yeasts, enzymes, moisture); mastering traditional Kenyan preservation methods (sun drying of vegetables, grains, and fish; smoking; salting; milk fermentation); applying modern hermetic grain storage (PICS bags, airtight containers, ash treatment) to eliminate storage pests without toxic chemicals."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u9-m1",
                  "subStrandId": "substrand-g5-agri-u9",
                  "order": 1,
                  "title": {
                    "en": "Sun, Salt & Smoke Preserver Quest",
                    "sw": "Sun, Salt & Smoke Preserver Quest"
                  },
                  "description": {
                    "en": "Harness sun drying, osmotic salting, wood smoking, and milk fermentation to preserve precious harvests for months!",
                    "sw": "Sun, Salt & Smoke Preserver Quest"
                  },
                  "storyContext": {
                    "en": "Harness sun drying, osmotic salting, wood smoking, and milk fermentation to preserve precious harvests for months!",
                    "sw": "Sun, Salt & Smoke Preserver Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-food-preserver",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u9-m2",
                  "subStrandId": "substrand-g5-agri-u9",
                  "order": 2,
                  "title": {
                    "en": "Granary Guardian & Hermetic Storage Quest",
                    "sw": "Granary Guardian & Hermetic Storage Quest"
                  },
                  "description": {
                    "en": "Guard granaries against maize weevils and larger grain borers using airtight PICS bags and clean wood ash!",
                    "sw": "Granary Guardian & Hermetic Storage Quest"
                  },
                  "storyContext": {
                    "en": "Guard granaries against maize weevils and larger grain borers using airtight PICS bags and clean wood ash!",
                    "sw": "Granary Guardian & Hermetic Storage Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-granary-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-agri-u10",
              "strandId": "strand-g5-agri-nutrition",
              "code": "AGRI-G5-STR-04-SS4",
              "title": {
                "en": "Kitchen Gardening and Household Food Security",
                "sw": "Kitchen Gardening and Household Food Security"
              },
              "description": {
                "en": "Designing sustainable household kitchen gardens; establishing continuous crop rotation, companion planting, and safe greywater reuse; reducing post-harvest losses and food wastage; exploring value addition of farm surplus; promoting household nutritional self-sufficiency and communal zero-hunger ethics across Kenyan communities.",
                "sw": "Designing sustainable household kitchen gardens; establishing continuous crop rotation, companion planting, and safe greywater reuse; reducing post-harvest losses and food wastage; exploring value addition of farm surplus; promoting household nutritional self-sufficiency and communal zero-hunger ethics across Kenyan communities."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-agri-u10-m1",
                  "subStrandId": "substrand-g5-agri-u10",
                  "order": 1,
                  "title": {
                    "en": "Kitchen Garden Designer Quest",
                    "sw": "Kitchen Garden Designer Quest"
                  },
                  "description": {
                    "en": "Layout year-round crop rotations, plant companion insect repellents, and recycle kitchen greywater safely!",
                    "sw": "Kitchen Garden Designer Quest"
                  },
                  "storyContext": {
                    "en": "Layout year-round crop rotations, plant companion insect repellents, and recycle kitchen greywater safely!",
                    "sw": "Kitchen Garden Designer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kitchen-garden-designer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-agri-u10-m2",
                  "subStrandId": "substrand-g5-agri-u10",
                  "order": 2,
                  "title": {
                    "en": "Food Security Champion & Zero Waste Quest",
                    "sw": "Food Security Champion & Zero Waste Quest"
                  },
                  "description": {
                    "en": "Eliminate post-harvest losses, add value to farm surpluses, and champion the noble goal of Zero Hunger in Kenya!",
                    "sw": "Food Security Champion & Zero Waste Quest"
                  },
                  "storyContext": {
                    "en": "Eliminate post-harvest losses, add value to farm surpluses, and champion the noble goal of Zero Hunger in Kenya!",
                    "sw": "Food Security Champion & Zero Waste Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-zero-hunger-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-social-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-SOCI",
      "title": {
        "en": "Social Studies",
        "sw": "Masomo ya Jamii"
      },
      "description": {
        "en": "Kenyan physical geography, historical migrations and communities, economic activities and resources, governance, citizenship, and national integration.",
        "sw": "Mtaala wa Masomo ya Jamii kwa Grade 5"
      },
      "icon": "Compass",
      "color": "#ec4899",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 5,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-soc-environment",
          "subjectId": "la-social-g5",
          "code": "SOC-G5-STR-01",
          "title": {
            "en": "Natural and Built Environments",
            "sw": "Mazingira Asilia na Yaliyojengwa"
          },
          "description": {
            "en": "Maps, compass direction and position of Kenya, relief and physical features, rivers and lakes, weather elements and climatic zones.",
            "sw": "Mazingira Asilia na Yaliyojengwa"
          },
          "icon": "compass",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-soc-u1",
              "strandId": "strand-g5-soc-environment",
              "code": "SOC-G5-STR-01-SS1",
              "title": {
                "en": "Maps, Map Reading, Position & Size of Kenya",
                "sw": "Maps, Map Reading, Position & Size of Kenya"
              },
              "description": {
                "en": "Navigating using an 8-point compass; interpreting key map elements (title, frame, scale, key/legend, north arrow); identifying conventional topographical map symbols; locating the geographical position of Kenya on the globe using latitude (Equator) and longitude; defining Kenya’s approximate surface area; identifying neighboring nations (Uganda, Tanzania, South Sudan, Ethiopia, Somalia) and international boundaries.",
                "sw": "Navigating using an 8-point compass; interpreting key map elements (title, frame, scale, key/legend, north arrow); identifying conventional topographical map symbols; locating the geographical position of Kenya on the globe using latitude (Equator) and longitude; defining Kenya’s approximate surface area; identifying neighboring nations (Uganda, Tanzania, South Sudan, Ethiopia, Somalia) and international boundaries."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u1-m1",
                  "subStrandId": "substrand-g5-soc-u1",
                  "order": 1,
                  "title": {
                    "en": "Compass Navigator & Map Master Quest",
                    "sw": "Compass Navigator & Map Master Quest"
                  },
                  "description": {
                    "en": "Navigate using an 8-point compass, unlock map titles, scales, frames, and decode topographical symbols like a seasoned cartographer!",
                    "sw": "Compass Navigator & Map Master Quest"
                  },
                  "storyContext": {
                    "en": "Navigate using an 8-point compass, unlock map titles, scales, frames, and decode topographical symbols like a seasoned cartographer!",
                    "sw": "Compass Navigator & Map Master Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-map-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u1-m2",
                  "subStrandId": "substrand-g5-soc-u1",
                  "order": 2,
                  "title": {
                    "en": "Kenya's Borders & Geography Scout Quest",
                    "sw": "Kenya's Borders & Geography Scout Quest"
                  },
                  "description": {
                    "en": "Track the Equator line across Kenyan towns, calculate national land size, and survey all 5 neighboring countries and ocean frontiers!",
                    "sw": "Kenya's Borders & Geography Scout Quest"
                  },
                  "storyContext": {
                    "en": "Track the Equator line across Kenyan towns, calculate national land size, and survey all 5 neighboring countries and ocean frontiers!",
                    "sw": "Kenya's Borders & Geography Scout Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kenya-scout",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-soc-u2",
              "strandId": "strand-g5-soc-environment",
              "code": "SOC-G5-STR-01-SS2",
              "title": {
                "en": "Physical Features and Drainage in Kenya",
                "sw": "Physical Features and Drainage in Kenya"
              },
              "description": {
                "en": "Exploring relief features of Kenya (mountains, Great Rift Valley, plateaus, plains, valleys, coastal lowlands); identifying major mountains (Mount Kenya, Mount Elgon); investigating drainage systems including major rivers (Tana, Athi, Nzoia, Ewaso Ng’iro) and their destinations; classifying Rift Valley freshwater lakes (Naivasha, Baringo) and soda lakes (Nakuru, Bogoria, Magadi, Elementaita); evaluating the economic importance and conservation of drainage basins.",
                "sw": "Exploring relief features of Kenya (mountains, Great Rift Valley, plateaus, plains, valleys, coastal lowlands); identifying major mountains (Mount Kenya, Mount Elgon); investigating drainage systems including major rivers (Tana, Athi, Nzoia, Ewaso Ng’iro) and their destinations; classifying Rift Valley freshwater lakes (Naivasha, Baringo) and soda lakes (Nakuru, Bogoria, Magadi, Elementaita); evaluating the economic importance and conservation of drainage basins."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u2-m1",
                  "subStrandId": "substrand-g5-soc-u2",
                  "order": 1,
                  "title": {
                    "en": "Highland Peaks & Rift Valley Explorer Quest",
                    "sw": "Highland Peaks & Rift Valley Explorer Quest"
                  },
                  "description": {
                    "en": "Ascend the peaks of Mount Kenya, peer across the Great Rift Valley escarpments, and survey the world-record Yatta Plateau!",
                    "sw": "Highland Peaks & Rift Valley Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Ascend the peaks of Mount Kenya, peer across the Great Rift Valley escarpments, and survey the world-record Yatta Plateau!",
                    "sw": "Highland Peaks & Rift Valley Explorer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-highland-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u2-m2",
                  "subStrandId": "substrand-g5-soc-u2",
                  "order": 2,
                  "title": {
                    "en": "Kenyan Waters & Great Lakes Navigator Quest",
                    "sw": "Kenyan Waters & Great Lakes Navigator Quest"
                  },
                  "description": {
                    "en": "Chart River Tana from the Aberdares to the sea, explore Lake Victoria freshwater, and inspect the soda lakes of the Rift Valley!",
                    "sw": "Kenyan Waters & Great Lakes Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Chart River Tana from the Aberdares to the sea, explore Lake Victoria freshwater, and inspect the soda lakes of the Rift Valley!",
                    "sw": "Kenyan Waters & Great Lakes Navigator Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-water-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-soc-u3",
              "strandId": "strand-g5-soc-environment",
              "code": "SOC-G5-STR-01-SS3",
              "title": {
                "en": "Weather and Climate of Kenya",
                "sw": "Weather and Climate of Kenya"
              },
              "description": {
                "en": "Investigating weather elements (temperature, rainfall, wind direction, wind speed, air pressure, cloud cover) and measuring instruments (thermometer, rain gauge, wind vane, anemometer, barometer, hygrometer); distinguishing between weather and climate; identifying climatic zones of Kenya (Equatorial, Modified Equatorial/Highland, Tropical, Semi-Arid, and Arid); analyzing factors influencing climate; and examining climate change impacts and adaptation measures across Kenya.",
                "sw": "Investigating weather elements (temperature, rainfall, wind direction, wind speed, air pressure, cloud cover) and measuring instruments (thermometer, rain gauge, wind vane, anemometer, barometer, hygrometer); distinguishing between weather and climate; identifying climatic zones of Kenya (Equatorial, Modified Equatorial/Highland, Tropical, Semi-Arid, and Arid); analyzing factors influencing climate; and examining climate change impacts and adaptation measures across Kenya."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u3-m1",
                  "subStrandId": "substrand-g5-soc-u3",
                  "order": 1,
                  "title": {
                    "en": "Weather Watch & Instruments Field Quest",
                    "sw": "Weather Watch & Instruments Field Quest"
                  },
                  "description": {
                    "en": "Master weather instruments, examine Stevenson Screen scientific housing, and interpret meteorological recordings at Kenya Met Department stations!",
                    "sw": "Weather Watch & Instruments Field Quest"
                  },
                  "storyContext": {
                    "en": "Master weather instruments, examine Stevenson Screen scientific housing, and interpret meteorological recordings at Kenya Met Department stations!",
                    "sw": "Weather Watch & Instruments Field Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-weather-watcher",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u3-m2",
                  "subStrandId": "substrand-g5-soc-u3",
                  "order": 2,
                  "title": {
                    "en": "Kenya Climatic Zones & Climate Change Quest",
                    "sw": "Kenya Climatic Zones & Climate Change Quest"
                  },
                  "description": {
                    "en": "Explore the 5 climatic zones of Kenya from cool Kericho tea highlands to the Chalbi desert, and champion climate resilience against droughts and floods!",
                    "sw": "Kenya Climatic Zones & Climate Change Quest"
                  },
                  "storyContext": {
                    "en": "Explore the 5 climatic zones of Kenya from cool Kericho tea highlands to the Chalbi desert, and champion climate resilience against droughts and floods!",
                    "sw": "Kenya Climatic Zones & Climate Change Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-climate-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-soc-people-culture",
          "subjectId": "la-social-g5",
          "code": "SOC-G5-STR-02",
          "title": {
            "en": "People, Population and Culture",
            "sw": "Watu, Idadi ya Watu na Utamaduni"
          },
          "description": {
            "en": "Historical migration and settlement of Bantu, Nilotes, and Cushites, traditional social organization, age-sets, councils of elders, and cultural heritage.",
            "sw": "Watu, Idadi ya Watu na Utamaduni"
          },
          "icon": "users",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-soc-u4",
              "strandId": "strand-g5-soc-people-culture",
              "code": "SOC-G5-STR-02-SS1",
              "title": {
                "en": "Migration and Settlement of Kenyan Communities",
                "sw": "Migration and Settlement of Kenyan Communities"
              },
              "description": {
                "en": "Tracing historical origins, migration routes, and entry points of major Kenyan language groups (Bantu, Nilotes - River-Lake, Plains, Highland, and Cushites); examining reasons for migration (famine, drought, search for pasture/farmland, internal conflicts, population pressure); analyzing historical settlement patterns across geographic regions; and appreciating inter-community interactions (trade, intermarriage, cultural exchange) that fostered peaceful coexistence.",
                "sw": "Tracing historical origins, migration routes, and entry points of major Kenyan language groups (Bantu, Nilotes - River-Lake, Plains, Highland, and Cushites); examining reasons for migration (famine, drought, search for pasture/farmland, internal conflicts, population pressure); analyzing historical settlement patterns across geographic regions; and appreciating inter-community interactions (trade, intermarriage, cultural exchange) that fostered peaceful coexistence."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u4-m1",
                  "subStrandId": "substrand-g5-soc-u4",
                  "order": 1,
                  "title": {
                    "en": "Cradle of Origins & Migration Trails Quest",
                    "sw": "Cradle of Origins & Migration Trails Quest"
                  },
                  "description": {
                    "en": "Retrace the historical migration routes of Bantu from the Congo Basin, Nilotes from Bahr-el-Ghazal, and Cushites from the Horn of Africa into Kenya!",
                    "sw": "Cradle of Origins & Migration Trails Quest"
                  },
                  "storyContext": {
                    "en": "Retrace the historical migration routes of Bantu from the Congo Basin, Nilotes from Bahr-el-Ghazal, and Cushites from the Horn of Africa into Kenya!",
                    "sw": "Cradle of Origins & Migration Trails Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-trailblazer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u4-m2",
                  "subStrandId": "substrand-g5-soc-u4",
                  "order": 2,
                  "title": {
                    "en": "Kenyan Peoples & Cultural Settlement Quest",
                    "sw": "Kenyan Peoples & Cultural Settlement Quest"
                  },
                  "description": {
                    "en": "Investigate how geographic settlements, barter trade, cultural borrowing, and mutual cooperation shaped Kenya’s united national family!",
                    "sw": "Kenyan Peoples & Cultural Settlement Quest"
                  },
                  "storyContext": {
                    "en": "Investigate how geographic settlements, barter trade, cultural borrowing, and mutual cooperation shaped Kenya’s united national family!",
                    "sw": "Kenyan Peoples & Cultural Settlement Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-unity-explorer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-soc-u5",
              "strandId": "strand-g5-soc-people-culture",
              "code": "SOC-G5-STR-02-SS2",
              "title": {
                "en": "Culture, Social Organization and Traditional Governance",
                "sw": "Culture, Social Organization and Traditional Governance"
              },
              "description": {
                "en": "Examining indigenous education systems (oral traditions, proverbs, apprenticeships, rites of passage); exploring social structures including family, clan, age-groups, and age-sets; analyzing traditional systems of governance (councils of elders such as Njuri Ncheke, Kiama, Kambi); and celebrating prominent historical leaders (Koitalel Arap Samoei, Mekatilili wa Menza, Nabongo Mumia, Masaku, Waiyaki wa Hinga) who shaped Kenya’s heritage.",
                "sw": "Examining indigenous education systems (oral traditions, proverbs, apprenticeships, rites of passage); exploring social structures including family, clan, age-groups, and age-sets; analyzing traditional systems of governance (councils of elders such as Njuri Ncheke, Kiama, Kambi); and celebrating prominent historical leaders (Koitalel Arap Samoei, Mekatilili wa Menza, Nabongo Mumia, Masaku, Waiyaki wa Hinga) who shaped Kenya’s heritage."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u5-m1",
                  "subStrandId": "substrand-g5-soc-u5",
                  "order": 1,
                  "title": {
                    "en": "Traditional Wisdom & Council of Elders Quest",
                    "sw": "Traditional Wisdom & Council of Elders Quest"
                  },
                  "description": {
                    "en": "Explore the fireside proverbs of African education, apprenticeship crafts, clan age-sets, and customary councils of elders like Njuri Ncheke!",
                    "sw": "Traditional Wisdom & Council of Elders Quest"
                  },
                  "storyContext": {
                    "en": "Explore the fireside proverbs of African education, apprenticeship crafts, clan age-sets, and customary councils of elders like Njuri Ncheke!",
                    "sw": "Traditional Wisdom & Council of Elders Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-traditional-wisdom",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u5-m2",
                  "subStrandId": "substrand-g5-soc-u5",
                  "order": 2,
                  "title": {
                    "en": "Legendary Kenyan Leaders & Heritage Quest",
                    "sw": "Legendary Kenyan Leaders & Heritage Quest"
                  },
                  "description": {
                    "en": "Salute iconic freedom icons like Koitalel Arap Samoei, Mekatilili wa Menza, Nabongo Mumia, Masaku, and Waiyaki wa Hinga on Mashujaa Day!",
                    "sw": "Legendary Kenyan Leaders & Heritage Quest"
                  },
                  "storyContext": {
                    "en": "Salute iconic freedom icons like Koitalel Arap Samoei, Mekatilili wa Menza, Nabongo Mumia, Masaku, and Waiyaki wa Hinga on Mashujaa Day!",
                    "sw": "Legendary Kenyan Leaders & Heritage Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-heritage-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-soc-resources",
          "subjectId": "la-social-g5",
          "code": "SOC-G5-STR-03",
          "title": {
            "en": "Resources and Economic Activities",
            "sw": "Rasilimali na Shughuli za Kiuchumi"
          },
          "description": {
            "en": "Cash crop farming, irrigation schemes, dairy and pastoralism, inland and marine fishing, wildlife and tourism, mining, forestry, and trade.",
            "sw": "Rasilimali na Shughuli za Kiuchumi"
          },
          "icon": "briefcase",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-soc-u6",
              "strandId": "strand-g5-soc-resources",
              "code": "SOC-G5-STR-03-SS1",
              "title": {
                "en": "Agriculture and Crop Farming in Kenya",
                "sw": "Agriculture and Crop Farming in Kenya"
              },
              "description": {
                "en": "Distinguishing between subsistence and commercial farming; identifying major cash crops (tea, coffee, sugarcane, pyrethrum, cotton, flowers/horticulture) and their geographical growing zones; investigating major national irrigation schemes (Mwea Tebere, Perkerra, Ahero, Bura); evaluating the economic contribution of agriculture to Kenya’s GDP, employment, and food security; and identifying solutions to modern agricultural challenges.",
                "sw": "Distinguishing between subsistence and commercial farming; identifying major cash crops (tea, coffee, sugarcane, pyrethrum, cotton, flowers/horticulture) and their geographical growing zones; investigating major national irrigation schemes (Mwea Tebere, Perkerra, Ahero, Bura); evaluating the economic contribution of agriculture to Kenya’s GDP, employment, and food security; and identifying solutions to modern agricultural challenges."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u6-m1",
                  "subStrandId": "substrand-g5-soc-u6",
                  "order": 1,
                  "title": {
                    "en": "Kenya Cash Crops & Green Horizons Quest",
                    "sw": "Kenya Cash Crops & Green Horizons Quest"
                  },
                  "description": {
                    "en": "Tour Kericho tea estates, Nyeri coffee farms, Muhoroni sugar mills, and Naivasha flower greenhouses fueling Kenya’s export economy!",
                    "sw": "Kenya Cash Crops & Green Horizons Quest"
                  },
                  "storyContext": {
                    "en": "Tour Kericho tea estates, Nyeri coffee farms, Muhoroni sugar mills, and Naivasha flower greenhouses fueling Kenya’s export economy!",
                    "sw": "Kenya Cash Crops & Green Horizons Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cash-crop-expert",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u6-m2",
                  "subStrandId": "substrand-g5-soc-u6",
                  "order": 2,
                  "title": {
                    "en": "Irrigation Schemes & Food Security Quest",
                    "sw": "Irrigation Schemes & Food Security Quest"
                  },
                  "description": {
                    "en": "Survey Mwea Tebere rice fields, Perkerra seed maize canals, and River Tana irrigation schemes driving national food self-sufficiency!",
                    "sw": "Irrigation Schemes & Food Security Quest"
                  },
                  "storyContext": {
                    "en": "Survey Mwea Tebere rice fields, Perkerra seed maize canals, and River Tana irrigation schemes driving national food self-sufficiency!",
                    "sw": "Irrigation Schemes & Food Security Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-irrigation-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-soc-u7",
              "strandId": "strand-g5-soc-resources",
              "code": "SOC-G5-STR-03-SS2",
              "title": {
                "en": "Livestock Farming, Fishing and Wildlife in Kenya",
                "sw": "Livestock Farming, Fishing and Wildlife in Kenya"
              },
              "description": {
                "en": "Investigating pastoralism, commercial dairy and beef ranching across Kenya; examining freshwater inland fishing (Lake Victoria, Lake Naivasha, aquaculture ponds) and marine fishing along the Indian Ocean coast; exploring wildlife conservation, National Parks (Tsavo, Nairobi, Amboseli), National Reserves (Maasai Mara), and marine sanctuaries; and analyzing strategies for sustainable resource use and human-wildlife conflict mitigation.",
                "sw": "Investigating pastoralism, commercial dairy and beef ranching across Kenya; examining freshwater inland fishing (Lake Victoria, Lake Naivasha, aquaculture ponds) and marine fishing along the Indian Ocean coast; exploring wildlife conservation, National Parks (Tsavo, Nairobi, Amboseli), National Reserves (Maasai Mara), and marine sanctuaries; and analyzing strategies for sustainable resource use and human-wildlife conflict mitigation."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u7-m1",
                  "subStrandId": "substrand-g5-soc-u7",
                  "order": 1,
                  "title": {
                    "en": "Livestock Heritage & Ranching Quest",
                    "sw": "Livestock Heritage & Ranching Quest"
                  },
                  "description": {
                    "en": "Explore pastoral traditions in northern ASAL counties, high-tech zero-grazing dairy farms in Kiambu, and commercial beef ranches in Laikipia!",
                    "sw": "Livestock Heritage & Ranching Quest"
                  },
                  "storyContext": {
                    "en": "Explore pastoral traditions in northern ASAL counties, high-tech zero-grazing dairy farms in Kiambu, and commercial beef ranches in Laikipia!",
                    "sw": "Livestock Heritage & Ranching Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-pastoral-rancher",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u7-m2",
                  "subStrandId": "substrand-g5-soc-u7",
                  "order": 2,
                  "title": {
                    "en": "Blue Economy & Wildlife Safari Quest",
                    "sw": "Blue Economy & Wildlife Safari Quest"
                  },
                  "description": {
                    "en": "Set sail across Lake Victoria for tilapia, patrol marine fisheries along Shimoni coast, and witness the Great Wildebeest Migration in Maasai Mara!",
                    "sw": "Blue Economy & Wildlife Safari Quest"
                  },
                  "storyContext": {
                    "en": "Set sail across Lake Victoria for tilapia, patrol marine fisheries along Shimoni coast, and witness the Great Wildebeest Migration in Maasai Mara!",
                    "sw": "Blue Economy & Wildlife Safari Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-safari-ranger",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-soc-u8",
              "strandId": "strand-g5-soc-resources",
              "code": "SOC-G5-STR-03-SS3",
              "title": {
                "en": "Mining, Forestry and Trade in Kenya",
                "sw": "Mining, Forestry and Trade in Kenya"
              },
              "description": {
                "en": "Examining major mineral deposits (soda ash at Lake Magadi, titanium in Kwale, limestone at Bamburi/Athi River, diatomite at Kariandusi, gemstones in Taita Taveta, crude oil in Turkana) and extraction methods; investigating indigenous water towers (Mau, Mount Kenya, Aberdares, Kakamega Forest) versus plantation forestry; and analyzing domestic and regional trade (exports of tea/flowers, imports of petroleum/machinery, and the East African Community market).",
                "sw": "Examining major mineral deposits (soda ash at Lake Magadi, titanium in Kwale, limestone at Bamburi/Athi River, diatomite at Kariandusi, gemstones in Taita Taveta, crude oil in Turkana) and extraction methods; investigating indigenous water towers (Mau, Mount Kenya, Aberdares, Kakamega Forest) versus plantation forestry; and analyzing domestic and regional trade (exports of tea/flowers, imports of petroleum/machinery, and the East African Community market)."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u8-m1",
                  "subStrandId": "substrand-g5-soc-u8",
                  "order": 1,
                  "title": {
                    "en": "Minerals & Underground Wealth Quest",
                    "sw": "Minerals & Underground Wealth Quest"
                  },
                  "description": {
                    "en": "Dredge soda ash at Lake Magadi, inspect Kwale titanium mines, quarry Bamburi limestone, and visit the historic Haller Park eco-restoration!",
                    "sw": "Minerals & Underground Wealth Quest"
                  },
                  "storyContext": {
                    "en": "Dredge soda ash at Lake Magadi, inspect Kwale titanium mines, quarry Bamburi limestone, and visit the historic Haller Park eco-restoration!",
                    "sw": "Minerals & Underground Wealth Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-mineral-miner",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u8-m2",
                  "subStrandId": "substrand-g5-soc-u8",
                  "order": 2,
                  "title": {
                    "en": "Forest Water Towers & Trade Corridors Quest",
                    "sw": "Forest Water Towers & Trade Corridors Quest"
                  },
                  "description": {
                    "en": "Protect ancient water towers from Mount Kenya to Mau Forest, and trace export airfreight routes connecting Kenya to the East African Community!",
                    "sw": "Forest Water Towers & Trade Corridors Quest"
                  },
                  "storyContext": {
                    "en": "Protect ancient water towers from Mount Kenya to Mau Forest, and trace export airfreight routes connecting Kenya to the East African Community!",
                    "sw": "Forest Water Towers & Trade Corridors Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-trade-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-soc-citizenship",
          "subjectId": "la-social-g5",
          "code": "SOC-G5-STR-04",
          "title": {
            "en": "Governance, Citizenship and Democracy",
            "sw": "Uongozi, Uraia na Demokrasia"
          },
          "description": {
            "en": "National symbols, rights and responsibilities of citizens, national unity, arms of government, county administration, and democratic processes.",
            "sw": "Uongozi, Uraia na Demokrasia"
          },
          "icon": "scale",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-soc-u9",
              "strandId": "strand-g5-soc-citizenship",
              "code": "SOC-G5-STR-04-SS1",
              "title": {
                "en": "Citizenship, Human Rights and National Unity",
                "sw": "Citizenship, Human Rights and National Unity"
              },
              "description": {
                "en": "Understanding Kenyan citizenship (citizenship by birth and registration); exploring the Bill of Rights (civil, political, economic, and social rights); understanding citizen responsibilities (tax compliance, lawfulness, environmental protection); upholding children’s rights and protection from abuse; examining national symbols (National Flag, National Anthem, Coat of Arms, Public Seal); and championing factors promoting national unity while rejecting tribalism and discrimination.",
                "sw": "Understanding Kenyan citizenship (citizenship by birth and registration); exploring the Bill of Rights (civil, political, economic, and social rights); understanding citizen responsibilities (tax compliance, lawfulness, environmental protection); upholding children’s rights and protection from abuse; examining national symbols (National Flag, National Anthem, Coat of Arms, Public Seal); and championing factors promoting national unity while rejecting tribalism and discrimination."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u9-m1",
                  "subStrandId": "substrand-g5-soc-u9",
                  "order": 1,
                  "title": {
                    "en": "Kenyan Citizen & Bill of Rights Quest",
                    "sw": "Kenyan Citizen & Bill of Rights Quest"
                  },
                  "description": {
                    "en": "Master ways of acquiring Kenyan citizenship, defend the constitutional Bill of Rights, and champion children’s protection against abuse!",
                    "sw": "Kenyan Citizen & Bill of Rights Quest"
                  },
                  "storyContext": {
                    "en": "Master ways of acquiring Kenyan citizenship, defend the constitutional Bill of Rights, and champion children’s protection against abuse!",
                    "sw": "Kenyan Citizen & Bill of Rights Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-civic-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u9-m2",
                  "subStrandId": "substrand-g5-soc-u9",
                  "order": 2,
                  "title": {
                    "en": "National Symbols & Unity Ambassadors Quest",
                    "sw": "National Symbols & Unity Ambassadors Quest"
                  },
                  "description": {
                    "en": "Decipher the deep meanings of the National Flag, sing the National Anthem prayer, and become an ambassador for national integration and cohesion!",
                    "sw": "National Symbols & Unity Ambassadors Quest"
                  },
                  "storyContext": {
                    "en": "Decipher the deep meanings of the National Flag, sing the National Anthem prayer, and become an ambassador for national integration and cohesion!",
                    "sw": "National Symbols & Unity Ambassadors Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-unity-ambassador",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-soc-u10",
              "strandId": "strand-g5-soc-citizenship",
              "code": "SOC-G5-STR-04-SS2",
              "title": {
                "en": "Governance, Democracy and Rule of Law in Kenya",
                "sw": "Governance, Democracy and Rule of Law in Kenya"
              },
              "description": {
                "en": "Demystifying the democratic system of government in Kenya; exploring the two levels of government (National Government and 47 County Governments); analyzing the three arms of national government (Legislature, Executive, and Judiciary); examining county governance (Governor, County Executive Committee, and County Assembly); understanding the electoral process administered by the IEBC; and appreciating principles of good governance (transparency, accountability, rule of law, and public participation).",
                "sw": "Demystifying the democratic system of government in Kenya; exploring the two levels of government (National Government and 47 County Governments); analyzing the three arms of national government (Legislature, Executive, and Judiciary); examining county governance (Governor, County Executive Committee, and County Assembly); understanding the electoral process administered by the IEBC; and appreciating principles of good governance (transparency, accountability, rule of law, and public participation)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-soc-u10-m1",
                  "subStrandId": "substrand-g5-soc-u10",
                  "order": 1,
                  "title": {
                    "en": "Arms of Government & Devolution Quest",
                    "sw": "Arms of Government & Devolution Quest"
                  },
                  "description": {
                    "en": "Inspect the 3 arms of the National Government in Parliament, State House, and the Supreme Court, and tour Kenya’s 47 devolved county governments!",
                    "sw": "Arms of Government & Devolution Quest"
                  },
                  "storyContext": {
                    "en": "Inspect the 3 arms of the National Government in Parliament, State House, and the Supreme Court, and tour Kenya’s 47 devolved county governments!",
                    "sw": "Arms of Government & Devolution Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-constitution-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-soc-u10-m2",
                  "subStrandId": "substrand-g5-soc-u10",
                  "order": 2,
                  "title": {
                    "en": "Democracy, Elections & Good Governance Quest",
                    "sw": "Democracy, Elections & Good Governance Quest"
                  },
                  "description": {
                    "en": "Cast your secret ballot in the IEBC general elections, uphold the rule of law, and champion public participation and integrity!",
                    "sw": "Democracy, Elections & Good Governance Quest"
                  },
                  "storyContext": {
                    "en": "Cast your secret ballot in the IEBC general elections, uphold the rule of law, and champion public participation and integrity!",
                    "sw": "Democracy, Elections & Good Governance Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-democracy-torch",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-creative-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-CREA",
      "title": {
        "en": "Creative Arts and Sports",
        "sw": "Sanaa za Ubunifu na Michezo"
      },
      "description": {
        "en": "Visual arts, indigenous crafts, traditional Kenyan music, dance performances, athletics, ball games, and physical fitness.",
        "sw": "Mtaala wa Sanaa za Ubunifu na Michezo kwa Grade 5"
      },
      "icon": "Palette",
      "color": "#8b5cf6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 6,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-ca-art",
          "subjectId": "la-creative-g5",
          "code": "CA-G5-STR-01",
          "title": {
            "en": "Art and Craft",
            "sw": "Sanaa na Ufundi"
          },
          "description": {
            "en": "Drawing, perspective, tonal variation, painting, color harmony, montage, pottery, clay sculpting, weaving, and indigenous crafts.",
            "sw": "Sanaa na Ufundi"
          },
          "icon": "palette",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ca-u1",
              "strandId": "strand-g5-ca-art",
              "code": "CA-G5-STR-01-SS1",
              "title": {
                "en": "Drawing, Perspective, Tonal Variation & Still Life Composition",
                "sw": "Drawing, Perspective, Tonal Variation & Still Life Composition"
              },
              "description": {
                "en": "Exploring elements of art (line, shape, form, texture, value/tone, space) and principles of design (balance, proportion, rhythm, emphasis); mastering tonal gradation techniques (cross-hatching, stippling, smudging); sketching still life compositions featuring authentic Kenyan items (traditional gourds, earthenware pots, tropical fruits); applying one-point linear perspective (horizon line, vanishing point, converging lines); and caring for artistic drawing instruments.",
                "sw": "Exploring elements of art (line, shape, form, texture, value/tone, space) and principles of design (balance, proportion, rhythm, emphasis); mastering tonal gradation techniques (cross-hatching, stippling, smudging); sketching still life compositions featuring authentic Kenyan items (traditional gourds, earthenware pots, tropical fruits); applying one-point linear perspective (horizon line, vanishing point, converging lines); and caring for artistic drawing instruments."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u1-m1",
                  "subStrandId": "substrand-g5-ca-u1",
                  "order": 1,
                  "title": {
                    "en": "Shading & Tonal Values Studio Quest",
                    "sw": "Shading & Tonal Values Studio Quest"
                  },
                  "description": {
                    "en": "Master tonal gradation, cross-hatching, stippling, and soft smudge blending to give three-dimensional volume to clay pots and mangoes!",
                    "sw": "Shading & Tonal Values Studio Quest"
                  },
                  "storyContext": {
                    "en": "Master tonal gradation, cross-hatching, stippling, and soft smudge blending to give three-dimensional volume to clay pots and mangoes!",
                    "sw": "Shading & Tonal Values Studio Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sketch-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u1-m2",
                  "subStrandId": "substrand-g5-ca-u1",
                  "order": 2,
                  "title": {
                    "en": "Still Life & Perspective Studio Quest",
                    "sw": "Still Life & Perspective Studio Quest"
                  },
                  "description": {
                    "en": "Arrange authentic Kenyan gourds, earthenware pots, and kiondo baskets, and apply one-point vanishing perspective to create lifelike depth!",
                    "sw": "Still Life & Perspective Studio Quest"
                  },
                  "storyContext": {
                    "en": "Arrange authentic Kenyan gourds, earthenware pots, and kiondo baskets, and apply one-point vanishing perspective to create lifelike depth!",
                    "sw": "Still Life & Perspective Studio Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-perspective-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u2",
              "strandId": "strand-g5-ca-art",
              "code": "CA-G5-STR-01-SS2",
              "title": {
                "en": "Painting, Color Harmony, Collage & Montage",
                "sw": "Painting, Color Harmony, Collage & Montage"
              },
              "description": {
                "en": "Investigating color theory (primary, secondary, tertiary hues, warm and cool color palettes); mixing tints (adding white) and shades (adding black) to render three-dimensional depth; painting expressive Kenyan landscape scenes; creating textured mixed-media collages using local found materials (banana fibres, sand, eggshells, dried grass); and designing thematic photo montages advocating environmental conservation and national values.",
                "sw": "Investigating color theory (primary, secondary, tertiary hues, warm and cool color palettes); mixing tints (adding white) and shades (adding black) to render three-dimensional depth; painting expressive Kenyan landscape scenes; creating textured mixed-media collages using local found materials (banana fibres, sand, eggshells, dried grass); and designing thematic photo montages advocating environmental conservation and national values."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u2-m1",
                  "subStrandId": "substrand-g5-ca-u2",
                  "order": 1,
                  "title": {
                    "en": "Palette Maestro & Color Harmonies Quest",
                    "sw": "Palette Maestro & Color Harmonies Quest"
                  },
                  "description": {
                    "en": "Mix primary and secondary pigments, create atmospheric tints and shades, and paint breathtaking Kenyan savannah and mountain vistas!",
                    "sw": "Palette Maestro & Color Harmonies Quest"
                  },
                  "storyContext": {
                    "en": "Mix primary and secondary pigments, create atmospheric tints and shades, and paint breathtaking Kenyan savannah and mountain vistas!",
                    "sw": "Palette Maestro & Color Harmonies Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-color-maestro",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u2-m2",
                  "subStrandId": "substrand-g5-ca-u2",
                  "order": 2,
                  "title": {
                    "en": "Collage Craft & Montage Mosaic Quest",
                    "sw": "Collage Craft & Montage Mosaic Quest"
                  },
                  "description": {
                    "en": "Transform banana fibers, eggshells, and kitenge fabrics into textured collages and cut photo clippings to design impactful social message montages!",
                    "sw": "Collage Craft & Montage Mosaic Quest"
                  },
                  "storyContext": {
                    "en": "Transform banana fibers, eggshells, and kitenge fabrics into textured collages and cut photo clippings to design impactful social message montages!",
                    "sw": "Collage Craft & Montage Mosaic Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-collage-creator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u3",
              "strandId": "strand-g5-ca-art",
              "code": "CA-G5-STR-01-SS3",
              "title": {
                "en": "Clay Modeling, Coil / Slab Pottery, Carving & Sculpting",
                "sw": "Clay Modeling, Coil / Slab Pottery, Carving & Sculpting"
              },
              "description": {
                "en": "Preparing natural clay (slaking, sieving, wedging to expel air bubbles); mastering hand-building pottery techniques (pinch, coil with slip and scoring, slab construction); applying surface decorations (incising, stamping, burnishing); exploring open-pit and kiln firing; carving subtractive sculptures from soft wood or authentic Kisii soapstone (steatite); using gouges, rasps, and sandpaper; and finishing surfaces with wax or polish.",
                "sw": "Preparing natural clay (slaking, sieving, wedging to expel air bubbles); mastering hand-building pottery techniques (pinch, coil with slip and scoring, slab construction); applying surface decorations (incising, stamping, burnishing); exploring open-pit and kiln firing; carving subtractive sculptures from soft wood or authentic Kisii soapstone (steatite); using gouges, rasps, and sandpaper; and finishing surfaces with wax or polish."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u3-m1",
                  "subStrandId": "substrand-g5-ca-u3",
                  "order": 1,
                  "title": {
                    "en": "Master Potter & Clay Guild Quest",
                    "sw": "Master Potter & Clay Guild Quest"
                  },
                  "description": {
                    "en": "Slake and wedge riverbed clay to purge air pockets, roll uniform coils, and join pots securely using score-and-slip craftsmanship!",
                    "sw": "Master Potter & Clay Guild Quest"
                  },
                  "storyContext": {
                    "en": "Slake and wedge riverbed clay to purge air pockets, roll uniform coils, and join pots securely using score-and-slip craftsmanship!",
                    "sw": "Master Potter & Clay Guild Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-clay-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u3-m2",
                  "subStrandId": "substrand-g5-ca-u3",
                  "order": 2,
                  "title": {
                    "en": "Sculpting Chisels & Kisii Soapstone Quest",
                    "sw": "Sculpting Chisels & Kisii Soapstone Quest"
                  },
                  "description": {
                    "en": "Burnish pottery with river stones, fire earthenware in traditional kilns, and chisel silky Kisii soapstone sculptures in Tabaka!",
                    "sw": "Sculpting Chisels & Kisii Soapstone Quest"
                  },
                  "storyContext": {
                    "en": "Burnish pottery with river stones, fire earthenware in traditional kilns, and chisel silky Kisii soapstone sculptures in Tabaka!",
                    "sw": "Sculpting Chisels & Kisii Soapstone Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-stone-sculptor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u4",
              "strandId": "strand-g5-ca-art",
              "code": "CA-G5-STR-01-SS4",
              "title": {
                "en": "Indigenous Kenyan Crafts: Basketry, Leather Craft & Traditional Beadwork",
                "sw": "Indigenous Kenyan Crafts: Basketry, Leather Craft & Traditional Beadwork"
              },
              "description": {
                "en": "Exploring indigenous basket weaving using sisal fibers, palm leaves, and reed grasses; dyeing sisal with natural plant pigments; weaving traditional Kenyan kiondo baskets (twining, coiling, plaiting); working with leather (cutting, awl punching, thonging, tooling); and crafting authentic beaded cultural ornaments (Maasai and Samburu necklaces, wristbands) while understanding ethnic color symbolism and cultural preservation.",
                "sw": "Exploring indigenous basket weaving using sisal fibers, palm leaves, and reed grasses; dyeing sisal with natural plant pigments; weaving traditional Kenyan kiondo baskets (twining, coiling, plaiting); working with leather (cutting, awl punching, thonging, tooling); and crafting authentic beaded cultural ornaments (Maasai and Samburu necklaces, wristbands) while understanding ethnic color symbolism and cultural preservation."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u4-m1",
                  "subStrandId": "substrand-g5-ca-u4",
                  "order": 1,
                  "title": {
                    "en": "Kiondo Weaving & Natural Fiber Guild Quest",
                    "sw": "Kiondo Weaving & Natural Fiber Guild Quest"
                  },
                  "description": {
                    "en": "Boil indigenous plant dyes, twist white sisal fibers, and master warp-and-weft twining to weave authentic Kenyan kiondo baskets!",
                    "sw": "Kiondo Weaving & Natural Fiber Guild Quest"
                  },
                  "storyContext": {
                    "en": "Boil indigenous plant dyes, twist white sisal fibers, and master warp-and-weft twining to weave authentic Kenyan kiondo baskets!",
                    "sw": "Kiondo Weaving & Natural Fiber Guild Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kiondo-weaver",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u4-m2",
                  "subStrandId": "substrand-g5-ca-u4",
                  "order": 2,
                  "title": {
                    "en": "Leatherwork Awl & Maasai Beadwork Quest",
                    "sw": "Leatherwork Awl & Maasai Beadwork Quest"
                  },
                  "description": {
                    "en": "Punch leather stitch holes with an awl, lace durable akala sandals, and string Maasai cultural bead patterns with symbolic colors!",
                    "sw": "Leatherwork Awl & Maasai Beadwork Quest"
                  },
                  "storyContext": {
                    "en": "Punch leather stitch holes with an awl, lace durable akala sandals, and string Maasai cultural bead patterns with symbolic colors!",
                    "sw": "Leatherwork Awl & Maasai Beadwork Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-beadwork-artisan",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-ca-music",
          "subjectId": "la-creative-g5",
          "code": "CA-G5-STR-02",
          "title": {
            "en": "Music and Performing Arts",
            "sw": "Muziki na Sanaa za Maonyesho"
          },
          "description": {
            "en": "Musical rhythm, staff notation, sol-fa, traditional Kenyan instruments, folk songs, dance choreography, and cultural festivals.",
            "sw": "Muziki na Sanaa za Maonyesho"
          },
          "icon": "music",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ca-u5",
              "strandId": "strand-g5-ca-music",
              "code": "CA-G5-STR-02-SS1",
              "title": {
                "en": "Musical Rhythms, Staff Notation, Sol-fa & Vocal Performance of Folk Songs",
                "sw": "Musical Rhythms, Staff Notation, Sol-fa & Vocal Performance of Folk Songs"
              },
              "description": {
                "en": "Mastering rhythm and meter in simple time (2/4, 3/4, 4/4); identifying musical notes (semibreve, minim, crotchet, quaver) and rests; using French time names (taa, taa-aa, ta-te); reading the five-line musical stave in treble clef; signing tonic sol-fa with Curwen hand signs; practicing vocal techniques (breath support, diction, posture); classifying indigenous Kenyan folk songs (lullabies, work songs, initiation songs, celebration songs); and performing two-part choral harmony with expressive dynamics.",
                "sw": "Mastering rhythm and meter in simple time (2/4, 3/4, 4/4); identifying musical notes (semibreve, minim, crotchet, quaver) and rests; using French time names (taa, taa-aa, ta-te); reading the five-line musical stave in treble clef; signing tonic sol-fa with Curwen hand signs; practicing vocal techniques (breath support, diction, posture); classifying indigenous Kenyan folk songs (lullabies, work songs, initiation songs, celebration songs); and performing two-part choral harmony with expressive dynamics."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u5-m1",
                  "subStrandId": "substrand-g5-ca-u5",
                  "order": 1,
                  "title": {
                    "en": "Rhythmic Beats & Staff Notation Maestro Quest",
                    "sw": "Rhythmic Beats & Staff Notation Maestro Quest"
                  },
                  "description": {
                    "en": "Decode 2/4 and 4/4 simple time signatures, clap French time names (taa, ta-te), and read treble clef notes on lines and spaces like FACE!",
                    "sw": "Rhythmic Beats & Staff Notation Maestro Quest"
                  },
                  "storyContext": {
                    "en": "Decode 2/4 and 4/4 simple time signatures, clap French time names (taa, ta-te), and read treble clef notes on lines and spaces like FACE!",
                    "sw": "Rhythmic Beats & Staff Notation Maestro Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-rhythm-maestro",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u5-m2",
                  "subStrandId": "substrand-g5-ca-u5",
                  "order": 2,
                  "title": {
                    "en": "Tonic Sol-fa & Kenyan Folk Song Choir Quest",
                    "sw": "Tonic Sol-fa & Kenyan Folk Song Choir Quest"
                  },
                  "description": {
                    "en": "Sign Curwen hand signals from doh to doh', practice diaphragmatic vocal breath control, and perform authentic Kenyan work and lullaby folk songs!",
                    "sw": "Tonic Sol-fa & Kenyan Folk Song Choir Quest"
                  },
                  "storyContext": {
                    "en": "Sign Curwen hand signals from doh to doh', practice diaphragmatic vocal breath control, and perform authentic Kenyan work and lullaby folk songs!",
                    "sw": "Tonic Sol-fa & Kenyan Folk Song Choir Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-folk-singer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u6",
              "strandId": "strand-g5-ca-music",
              "code": "CA-G5-STR-02-SS2",
              "title": {
                "en": "Traditional Kenyan Musical Instruments",
                "sw": "Traditional Kenyan Musical Instruments"
              },
              "description": {
                "en": "Classifying indigenous musical instruments into four organological families: Aerophones (flutes like Chivoti, horns like Abu and Coro), Chordophones (lyres like Nyatiti and Obokano, fiddles like Wandindi, arched harps like Adeudeu), Idiophones (Kayamba reed shakers, Kigamba leg bells), and Membranophones (Isukuti drums, Ohangla drums, Chapuo); examining natural building materials and acoustics; and mastering instrument tuning and preservation.",
                "sw": "Classifying indigenous musical instruments into four organological families: Aerophones (flutes like Chivoti, horns like Abu and Coro), Chordophones (lyres like Nyatiti and Obokano, fiddles like Wandindi, arched harps like Adeudeu), Idiophones (Kayamba reed shakers, Kigamba leg bells), and Membranophones (Isukuti drums, Ohangla drums, Chapuo); examining natural building materials and acoustics; and mastering instrument tuning and preservation."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u6-m1",
                  "subStrandId": "substrand-g5-ca-u6",
                  "order": 1,
                  "title": {
                    "en": "Indigenous Wind & String Virtuoso Quest",
                    "sw": "Indigenous Wind & String Virtuoso Quest"
                  },
                  "description": {
                    "en": "Play the Chivoti flute, blow the sacred gourd Abu horn, pluck the 8-string Luo Nyatiti, and bow the Kikuyu Wandindi fiddle!",
                    "sw": "Indigenous Wind & String Virtuoso Quest"
                  },
                  "storyContext": {
                    "en": "Play the Chivoti flute, blow the sacred gourd Abu horn, pluck the 8-string Luo Nyatiti, and bow the Kikuyu Wandindi fiddle!",
                    "sw": "Indigenous Wind & String Virtuoso Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-instrument-virtuoso",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u6-m2",
                  "subStrandId": "substrand-g5-ca-u6",
                  "order": 2,
                  "title": {
                    "en": "Percussion Drums & Rhythm Shakers Quest",
                    "sw": "Percussion Drums & Rhythm Shakers Quest"
                  },
                  "description": {
                    "en": "Shake the Mijikenda Kayamba reed rattle, tie Kigamba leg bells, beat UNESCO-honored Isukuti drums, and tune cowhide membranes by warming embers!",
                    "sw": "Percussion Drums & Rhythm Shakers Quest"
                  },
                  "storyContext": {
                    "en": "Shake the Mijikenda Kayamba reed rattle, tie Kigamba leg bells, beat UNESCO-honored Isukuti drums, and tune cowhide membranes by warming embers!",
                    "sw": "Percussion Drums & Rhythm Shakers Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-drum-beat-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u7",
              "strandId": "strand-g5-ca-music",
              "code": "CA-G5-STR-02-SS3",
              "title": {
                "en": "Indigenous Kenyan Dances, Body Adornments, Costumes & Choreography",
                "sw": "Indigenous Kenyan Dances, Body Adornments, Costumes & Choreography"
              },
              "description": {
                "en": "Exploring traditional Kenyan folk dances across diverse communities (Mwomboko, Isukuti, Kamabeka, Gonda, Sengenya, Dodo); analyzing dance elements (body movement, space, rhythm, dynamics, relationship); designing choreography with varied geometric floor formations (circles, diagonals, serpentine lines); examining traditional dance regalia (sisal skirts, colobus monkey skins, ostrich feather headdresses, beaded headbands); and appreciating props (flywhisks, shields, walking sticks) in cultural storytelling.",
                "sw": "Exploring traditional Kenyan folk dances across diverse communities (Mwomboko, Isukuti, Kamabeka, Gonda, Sengenya, Dodo); analyzing dance elements (body movement, space, rhythm, dynamics, relationship); designing choreography with varied geometric floor formations (circles, diagonals, serpentine lines); examining traditional dance regalia (sisal skirts, colobus monkey skins, ostrich feather headdresses, beaded headbands); and appreciating props (flywhisks, shields, walking sticks) in cultural storytelling."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u7-m1",
                  "subStrandId": "substrand-g5-ca-u7",
                  "order": 1,
                  "title": {
                    "en": "Kenyan Folk Dance Choreography Quest",
                    "sw": "Kenyan Folk Dance Choreography Quest"
                  },
                  "description": {
                    "en": "Step into the partnered Mwomboko with walking sticks, shake shoulders in the Isukuti, and execute circular and serpentine group formations!",
                    "sw": "Kenyan Folk Dance Choreography Quest"
                  },
                  "storyContext": {
                    "en": "Step into the partnered Mwomboko with walking sticks, shake shoulders in the Isukuti, and execute circular and serpentine group formations!",
                    "sw": "Kenyan Folk Dance Choreography Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-dance-choreographer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u7-m2",
                  "subStrandId": "substrand-g5-ca-u7",
                  "order": 2,
                  "title": {
                    "en": "Traditional Costumes & Cultural Regalia Quest",
                    "sw": "Traditional Costumes & Cultural Regalia Quest"
                  },
                  "description": {
                    "en": "Adorn sisal skirts, adjust tall ostrich feather lunyasi headdresses, wave elder flywhisks, and safeguard sacred performance regalia!",
                    "sw": "Traditional Costumes & Cultural Regalia Quest"
                  },
                  "storyContext": {
                    "en": "Adorn sisal skirts, adjust tall ostrich feather lunyasi headdresses, wave elder flywhisks, and safeguard sacred performance regalia!",
                    "sw": "Traditional Costumes & Cultural Regalia Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cultural-regalia",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-ca-sports",
          "subjectId": "la-creative-g5",
          "code": "CA-G5-STR-03",
          "title": {
            "en": "Physical Education and Sports",
            "sw": "Elimu ya Kimwili na Michezo"
          },
          "description": {
            "en": "Track athletics, sprints, relays, hurdles, middle distance, long jump, football, netball, volleyball, gymnastics, swimming, and sportsmanship.",
            "sw": "Elimu ya Kimwili na Michezo"
          },
          "icon": "activity",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ca-u8",
              "strandId": "strand-g5-ca-sports",
              "code": "CA-G5-STR-03-SS1",
              "title": {
                "en": "Track Athletics: Sprint Starts, Relay Batons, Hurdles & Middle-Distance Running",
                "sw": "Track Athletics: Sprint Starts, Relay Batons, Hurdles & Middle-Distance Running"
              },
              "description": {
                "en": "Mastering track athletics: sprint crouch starts (\"On your marks\", \"Set\", \"Go / Gunshot\"); acceleration mechanics and finish-line lean; executing relay baton exchanges (non-visual handover in 4x100m, visual handover in 4x400m, upsweep vs downsweep techniques within the 20-meter changeover box); practicing standing starts and aerobic pacing in 800m and 1500m middle-distance running; studying Kenyan world athletic champions; and adhering to track safety and sportsmanship.",
                "sw": "Mastering track athletics: sprint crouch starts (\"On your marks\", \"Set\", \"Go / Gunshot\"); acceleration mechanics and finish-line lean; executing relay baton exchanges (non-visual handover in 4x100m, visual handover in 4x400m, upsweep vs downsweep techniques within the 20-meter changeover box); practicing standing starts and aerobic pacing in 800m and 1500m middle-distance running; studying Kenyan world athletic champions; and adhering to track safety and sportsmanship."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u8-m1",
                  "subStrandId": "substrand-g5-ca-u8",
                  "order": 1,
                  "title": {
                    "en": "Sprint Speed & Relay Baton Mastery Quest",
                    "sw": "Sprint Speed & Relay Baton Mastery Quest"
                  },
                  "description": {
                    "en": "Explode from starting blocks on \"Set-Go!\", master non-visual baton passing in the 20m takeover zone, and lean for sprint glory!",
                    "sw": "Sprint Speed & Relay Baton Mastery Quest"
                  },
                  "storyContext": {
                    "en": "Explode from starting blocks on \"Set-Go!\", master non-visual baton passing in the 20m takeover zone, and lean for sprint glory!",
                    "sw": "Sprint Speed & Relay Baton Mastery Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-relay-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u8-m2",
                  "subStrandId": "substrand-g5-ca-u8",
                  "order": 2,
                  "title": {
                    "en": "Middle-Distance Pacing & Track Legend Quest",
                    "sw": "Middle-Distance Pacing & Track Legend Quest"
                  },
                  "description": {
                    "en": "Pace your 800m and 1500m laps like David Rudisha and Faith Kipyegon, conserve aerobic oxygen, and unleash a blistering final sprint kick!",
                    "sw": "Middle-Distance Pacing & Track Legend Quest"
                  },
                  "storyContext": {
                    "en": "Pace your 800m and 1500m laps like David Rudisha and Faith Kipyegon, conserve aerobic oxygen, and unleash a blistering final sprint kick!",
                    "sw": "Middle-Distance Pacing & Track Legend Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-track-legend",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u9",
              "strandId": "strand-g5-ca-sports",
              "code": "CA-G5-STR-03-SS2",
              "title": {
                "en": "Field Athletics & Ball Games: Long Jump, Football, Netball & Volleyball",
                "sw": "Field Athletics & Ball Games: Long Jump, Football, Netball & Volleyball"
              },
              "description": {
                "en": "Mastering field athletics: executing long jump phases (run-up approach, take-off board mechanics, flight technique, and soft sand pit landing); refining core skills in major team ball games: Football (instep passing, dribbling, shooting, legal throw-ins, and fair play); Netball (footwork rule, chest/bounce passes, goal shooting, and court positions); and Volleyball (underhand service, overhead set, forearm bump/dig pass, and team rotation).",
                "sw": "Mastering field athletics: executing long jump phases (run-up approach, take-off board mechanics, flight technique, and soft sand pit landing); refining core skills in major team ball games: Football (instep passing, dribbling, shooting, legal throw-ins, and fair play); Netball (footwork rule, chest/bounce passes, goal shooting, and court positions); and Volleyball (underhand service, overhead set, forearm bump/dig pass, and team rotation)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u9-m1",
                  "subStrandId": "substrand-g5-ca-u9",
                  "order": 1,
                  "title": {
                    "en": "Long Jump Sand Pit & Football Pitch Prodigy Quest",
                    "sw": "Long Jump Sand Pit & Football Pitch Prodigy Quest"
                  },
                  "description": {
                    "en": "Sprint the runway approach for a soaring long jump landing, master instep football passes, and execute legal two-handed throw-ins!",
                    "sw": "Long Jump Sand Pit & Football Pitch Prodigy Quest"
                  },
                  "storyContext": {
                    "en": "Sprint the runway approach for a soaring long jump landing, master instep football passes, and execute legal two-handed throw-ins!",
                    "sw": "Long Jump Sand Pit & Football Pitch Prodigy Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-pitch-prodigy",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u9-m2",
                  "subStrandId": "substrand-g5-ca-u9",
                  "order": 2,
                  "title": {
                    "en": "Netball Rings & Malkia Strikers Spikers Quest",
                    "sw": "Netball Rings & Malkia Strikers Spikers Quest"
                  },
                  "description": {
                    "en": "Master netball footwork landing rules, shoot netball hoops within 3 seconds, and execute forearm bump passes like Kenya’s Malkia Strikers!",
                    "sw": "Netball Rings & Malkia Strikers Spikers Quest"
                  },
                  "storyContext": {
                    "en": "Master netball footwork landing rules, shoot netball hoops within 3 seconds, and execute forearm bump passes like Kenya’s Malkia Strikers!",
                    "sw": "Netball Rings & Malkia Strikers Spikers Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-court-ace",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ca-u10",
              "strandId": "strand-g5-ca-sports",
              "code": "CA-G5-STR-03-SS3",
              "title": {
                "en": "Gymnastics, Rope Skipping, Water Safety, First Aid & Healthy Lifestyle",
                "sw": "Gymnastics, Rope Skipping, Water Safety, First Aid & Healthy Lifestyle"
              },
              "description": {
                "en": "Practicing educational gymnastics (forward and backward rolls with tucked chin, static balances like V-sit, arabesque, and supported headstand); mastering skipping rope agility (single bounce, double under, cross-over); upholding water safety guidelines and non-contact drowning rescue (reach or throw, don’t jump); administering sports First Aid for sprains and strains using the R.I.C.E. protocol (Rest, Ice, Compression, Elevation); and promoting lifelong physical fitness and clean health.",
                "sw": "Practicing educational gymnastics (forward and backward rolls with tucked chin, static balances like V-sit, arabesque, and supported headstand); mastering skipping rope agility (single bounce, double under, cross-over); upholding water safety guidelines and non-contact drowning rescue (reach or throw, don’t jump); administering sports First Aid for sprains and strains using the R.I.C.E. protocol (Rest, Ice, Compression, Elevation); and promoting lifelong physical fitness and clean health."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ca-u10-m1",
                  "subStrandId": "substrand-g5-ca-u10",
                  "order": 1,
                  "title": {
                    "en": "Gymnastics Floor Agility & Rope Skipping Quest",
                    "sw": "Gymnastics Floor Agility & Rope Skipping Quest"
                  },
                  "description": {
                    "en": "Tuck your chin for smooth gymnastic rolls, freeze in a 5-second arabesque balance, and master criss-cross jump rope rhythms!",
                    "sw": "Gymnastics Floor Agility & Rope Skipping Quest"
                  },
                  "storyContext": {
                    "en": "Tuck your chin for smooth gymnastic rolls, freeze in a 5-second arabesque balance, and master criss-cross jump rope rhythms!",
                    "sw": "Gymnastics Floor Agility & Rope Skipping Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-gymnastics-agility",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ca-u10-m2",
                  "subStrandId": "substrand-g5-ca-u10",
                  "order": 2,
                  "title": {
                    "en": "Aquatic Lifesaver & Sports First Aid Hero Quest",
                    "sw": "Aquatic Lifesaver & Sports First Aid Hero Quest"
                  },
                  "description": {
                    "en": "Enforce pool safety, execute non-contact \"Reach or Throw\" water rescues, and treat ankle sprains with the life-saving R.I.C.E. protocol!",
                    "sw": "Aquatic Lifesaver & Sports First Aid Hero Quest"
                  },
                  "storyContext": {
                    "en": "Enforce pool safety, execute non-contact \"Reach or Throw\" water rescues, and treat ankle sprains with the life-saving R.I.C.E. protocol!",
                    "sw": "Aquatic Lifesaver & Sports First Aid Hero Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-lifesaver-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-cre-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-CHRI",
      "title": {
        "en": "Christian Religious Education",
        "sw": "Elimu ya Dini ya Kikristo"
      },
      "description": {
        "en": "Deepening biblical literacy, spiritual maturity, moral discernment, environmental stewardship, the life, miracles, parables and sacrificial love of Jesus Christ, and living Christian values of peace, unity, integrity, and servant leadership in Kenya.",
        "sw": "Mtaala wa Elimu ya Dini ya Kikristo kwa Grade 5"
      },
      "icon": "Heart",
      "color": "#f97316",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 7,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-cre-creation",
          "subjectId": "la-cre-g5",
          "code": "CRE-G5-STR-01",
          "title": {
            "en": "Creation and the Environment",
            "sw": "Uumbaji na Mazingira"
          },
          "description": {
            "en": "Human responsibility in God’s creation, caring for domestic and wild animals, planting indigenous trees, combating pollution, and conserving Kenya’s water towers.",
            "sw": "Uumbaji na Mazingira"
          },
          "icon": "sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-cre-u1",
              "strandId": "strand-g5-cre-creation",
              "code": "CRE-G5-STR-01-SS1",
              "title": {
                "en": "Creation, Human Stewardship and Environmental Conservation",
                "sw": "Creation, Human Stewardship and Environmental Conservation"
              },
              "description": {
                "en": "Understanding God’s purpose in creating humanity in His image and likeness; human duty as stewards to cultivate, tend, and protect the earth (Genesis 1 & 2); conserving Kenyan flora, fauna, and water catchment towers (Mau Forest, Mount Kenya); combating environmental degradation, plastic pollution, and soil erosion; and demonstrating compassion for domestic livestock and wildlife.",
                "sw": "Understanding God’s purpose in creating humanity in His image and likeness; human duty as stewards to cultivate, tend, and protect the earth (Genesis 1 & 2); conserving Kenyan flora, fauna, and water catchment towers (Mau Forest, Mount Kenya); combating environmental degradation, plastic pollution, and soil erosion; and demonstrating compassion for domestic livestock and wildlife."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u1-m1",
                  "subStrandId": "substrand-g5-cre-u1",
                  "order": 1,
                  "title": {
                    "en": "Keepers of the Garden Quest",
                    "sw": "Keepers of the Garden Quest"
                  },
                  "description": {
                    "en": "Explore Genesis accounts of creation, discover humanity’s sacred mandate as stewards of the earth, and embrace your calling to care for God’s beautiful world!",
                    "sw": "Keepers of the Garden Quest"
                  },
                  "storyContext": {
                    "en": "Explore Genesis accounts of creation, discover humanity’s sacred mandate as stewards of the earth, and embrace your calling to care for God’s beautiful world!",
                    "sw": "Keepers of the Garden Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-creation-steward",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u1-m2",
                  "subStrandId": "substrand-g5-cre-u1",
                  "order": 2,
                  "title": {
                    "en": "Kenya Water Towers & Wildlife Champions Challenge",
                    "sw": "Kenya Water Towers & Wildlife Champions Challenge"
                  },
                  "description": {
                    "en": "Put your Christian faith into environmental action by conserving Kenya’s rivers, protecting indigenous forests, and defending vulnerable wildlife from harm!",
                    "sw": "Kenya Water Towers & Wildlife Champions Challenge"
                  },
                  "storyContext": {
                    "en": "Put your Christian faith into environmental action by conserving Kenya’s rivers, protecting indigenous forests, and defending vulnerable wildlife from harm!",
                    "sw": "Kenya Water Towers & Wildlife Champions Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-water-tower-defender",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-cre-bible",
          "subjectId": "la-cre-g5",
          "code": "CRE-G5-STR-02",
          "title": {
            "en": "The Holy Bible and Biblical Leadership",
            "sw": "Biblia Takatifu na Uongozi wa Kibiblia"
          },
          "description": {
            "en": "Structure, divisions, and books of the Old and New Testaments, handling scripture with reverence, and the faith and obedience of Old Testament leaders.",
            "sw": "Biblia Takatifu na Uongozi wa Kibiblia"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-cre-u2",
              "strandId": "strand-g5-cre-bible",
              "code": "CRE-G5-STR-02-SS1",
              "title": {
                "en": "The Holy Bible: Structure, Divisions, Translations & Sacred Guidance",
                "sw": "The Holy Bible: Structure, Divisions, Translations & Sacred Guidance"
              },
              "description": {
                "en": "Exploring the 66 books of the Holy Bible; differentiating the Old Testament (39 books: Law, History, Poetry, Major Prophets, Minor Prophets) and the New Testament (27 books: Gospels, Acts, Epistles, Revelation); appreciating the role of the Bible Society of Kenya in translating scripture into indigenous Kenyan languages; handling the Bible with reverence; and memorizing key scriptures to guide daily moral decision-making.",
                "sw": "Exploring the 66 books of the Holy Bible; differentiating the Old Testament (39 books: Law, History, Poetry, Major Prophets, Minor Prophets) and the New Testament (27 books: Gospels, Acts, Epistles, Revelation); appreciating the role of the Bible Society of Kenya in translating scripture into indigenous Kenyan languages; handling the Bible with reverence; and memorizing key scriptures to guide daily moral decision-making."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u2-m1",
                  "subStrandId": "substrand-g5-cre-u2",
                  "order": 1,
                  "title": {
                    "en": "Sacred Canon & Testament Navigator Quest",
                    "sw": "Sacred Canon & Testament Navigator Quest"
                  },
                  "description": {
                    "en": "Navigate the 66 inspired books of the Holy Bible, master Old and New Testament divisions, and unlock the timeless wisdom of God’s sacred Word!",
                    "sw": "Sacred Canon & Testament Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Navigate the 66 inspired books of the Holy Bible, master Old and New Testament divisions, and unlock the timeless wisdom of God’s sacred Word!",
                    "sw": "Sacred Canon & Testament Navigator Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-bible-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u2-m2",
                  "subStrandId": "substrand-g5-cre-u2",
                  "order": 2,
                  "title": {
                    "en": "Lamp Unto My Feet Scripture & Translation Challenge",
                    "sw": "Lamp Unto My Feet Scripture & Translation Challenge"
                  },
                  "description": {
                    "en": "Discover how the Bible was translated into Kenyan indigenous tongues, practice respectful scripture handling, and apply God’s word in daily ethical choices!",
                    "sw": "Lamp Unto My Feet Scripture & Translation Challenge"
                  },
                  "storyContext": {
                    "en": "Discover how the Bible was translated into Kenyan indigenous tongues, practice respectful scripture handling, and apply God’s word in daily ethical choices!",
                    "sw": "Lamp Unto My Feet Scripture & Translation Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-lamp-unto-my-feet",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-cre-u3",
              "strandId": "strand-g5-cre-bible",
              "code": "CRE-G5-STR-02-SS2",
              "title": {
                "en": "Faith and Obedience: Old Testament Heroes and Leaders",
                "sw": "Faith and Obedience: Old Testament Heroes and Leaders"
              },
              "description": {
                "en": "Examining inspiring faith and obedience through Old Testament heroes and leaders: Abraham’s faith journey and covenant obedience (Genesis 12 & 17); Moses’ courage and servant leadership in leading the Israelites across the Red Sea (Exodus 14); the boy Samuel hearing and responding to God’s call in Shiloh (1 Samuel 3); and Prophet Elijah standing boldly for truth against false prophets on Mount Carmel (1 Kings 18).",
                "sw": "Examining inspiring faith and obedience through Old Testament heroes and leaders: Abraham’s faith journey and covenant obedience (Genesis 12 & 17); Moses’ courage and servant leadership in leading the Israelites across the Red Sea (Exodus 14); the boy Samuel hearing and responding to God’s call in Shiloh (1 Samuel 3); and Prophet Elijah standing boldly for truth against false prophets on Mount Carmel (1 Kings 18)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u3-m1",
                  "subStrandId": "substrand-g5-cre-u3",
                  "order": 1,
                  "title": {
                    "en": "Pioneers of Covenant Faith Quest",
                    "sw": "Pioneers of Covenant Faith Quest"
                  },
                  "description": {
                    "en": "Walk in the footsteps of Abraham leaving his homeland in trusting obedience, and stand beside Moses parting the Red Sea to deliver God’s people from bondage!",
                    "sw": "Pioneers of Covenant Faith Quest"
                  },
                  "storyContext": {
                    "en": "Walk in the footsteps of Abraham leaving his homeland in trusting obedience, and stand beside Moses parting the Red Sea to deliver God’s people from bondage!",
                    "sw": "Pioneers of Covenant Faith Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-covenant-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u3-m2",
                  "subStrandId": "substrand-g5-cre-u3",
                  "order": 2,
                  "title": {
                    "en": "Voices of Courage & Truth Challenge",
                    "sw": "Voices of Courage & Truth Challenge"
                  },
                  "description": {
                    "en": "Answer God’s call like the boy Samuel in the temple of Shiloh, and witness Prophet Elijah’s bold triumph over 450 prophets of Baal on Mount Carmel!",
                    "sw": "Voices of Courage & Truth Challenge"
                  },
                  "storyContext": {
                    "en": "Answer God’s call like the boy Samuel in the temple of Shiloh, and witness Prophet Elijah’s bold triumph over 450 prophets of Baal on Mount Carmel!",
                    "sw": "Voices of Courage & Truth Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-courageous-voice",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-cre-jesus",
          "subjectId": "la-cre-g5",
          "code": "CRE-G5-STR-03",
          "title": {
            "en": "The Life, Ministry, and Teachings of Jesus Christ",
            "sw": "Maisha, Huduma na Mafundisho ya Yesu Kristo"
          },
          "description": {
            "en": "The early life, baptism, and temptations of Jesus; compassionate miracles; kingdom parables; and the passion, crucifixion, resurrection, and Great Commission.",
            "sw": "Maisha, Huduma na Mafundisho ya Yesu Kristo"
          },
          "icon": "heart",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-cre-u4",
              "strandId": "strand-g5-cre-jesus",
              "code": "CRE-G5-STR-03-SS1",
              "title": {
                "en": "The Early Life, Baptism, and Temptation of Jesus Christ",
                "sw": "The Early Life, Baptism, and Temptation of Jesus Christ"
              },
              "description": {
                "en": "Investigating the early life and milestones of Jesus Christ: the Annunciation to Mary by Angel Gabriel (Luke 1); the humble birth in Bethlehem and visitation of the shepherds and wise men (Luke 2, Matthew 2); boyhood of Jesus in Nazareth and discussions in the Jerusalem Temple at age twelve; the baptism of Jesus by John the Baptist in the River Jordan and the descent of the Holy Spirit; and overcoming the threefold temptations in the wilderness by quoting Scripture (Matthew 4:1-11).",
                "sw": "Investigating the early life and milestones of Jesus Christ: the Annunciation to Mary by Angel Gabriel (Luke 1); the humble birth in Bethlehem and visitation of the shepherds and wise men (Luke 2, Matthew 2); boyhood of Jesus in Nazareth and discussions in the Jerusalem Temple at age twelve; the baptism of Jesus by John the Baptist in the River Jordan and the descent of the Holy Spirit; and overcoming the threefold temptations in the wilderness by quoting Scripture (Matthew 4:1-11)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u4-m1",
                  "subStrandId": "substrand-g5-cre-u4",
                  "order": 1,
                  "title": {
                    "en": "Bethlehem to the Temple Quest",
                    "sw": "Bethlehem to the Temple Quest"
                  },
                  "description": {
                    "en": "Relive the miraculous Annunciation to Mary, the humble birth in Bethlehem’s manger, and young Jesus astounding temple teachers with His divine wisdom!",
                    "sw": "Bethlehem to the Temple Quest"
                  },
                  "storyContext": {
                    "en": "Relive the miraculous Annunciation to Mary, the humble birth in Bethlehem’s manger, and young Jesus astounding temple teachers with His divine wisdom!",
                    "sw": "Bethlehem to the Temple Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-bethlehem-star",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u4-m2",
                  "subStrandId": "substrand-g5-cre-u4",
                  "order": 2,
                  "title": {
                    "en": "Jordan Waters & Wilderness Victory Challenge",
                    "sw": "Jordan Waters & Wilderness Victory Challenge"
                  },
                  "description": {
                    "en": "Stand by River Jordan as Jesus is baptized and anointed by the Holy Spirit, then learn how Jesus wielded God’s Word to crush the devil’s wilderness temptations!",
                    "sw": "Jordan Waters & Wilderness Victory Challenge"
                  },
                  "storyContext": {
                    "en": "Stand by River Jordan as Jesus is baptized and anointed by the Holy Spirit, then learn how Jesus wielded God’s Word to crush the devil’s wilderness temptations!",
                    "sw": "Jordan Waters & Wilderness Victory Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-wilderness-victor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-cre-u5",
              "strandId": "strand-g5-cre-jesus",
              "code": "CRE-G5-STR-03-SS2",
              "title": {
                "en": "Miracles and Parables of Jesus Christ",
                "sw": "Miracles and Parables of Jesus Christ"
              },
              "description": {
                "en": "Exploring the compassion and divine power of Jesus through His miracles and kingdom parables: Healing miracles (healing the centurion’s servant - Luke 7, raising Jairus’ daughter - Luke 8, healing the blind Bartimaeus - Mark 10); Nature miracles (calming the storm on Lake Galilee - Luke 8, feeding the five thousand - John 6); Parables of the Kingdom and love for neighbor (The Parable of the Good Samaritan - Luke 10, The Parable of the Lost Sheep - Luke 15, The Parable of the Talents - Matthew 25); applying compassion, inclusive love, and faithful stewardship of personal talents.",
                "sw": "Exploring the compassion and divine power of Jesus through His miracles and kingdom parables: Healing miracles (healing the centurion’s servant - Luke 7, raising Jairus’ daughter - Luke 8, healing the blind Bartimaeus - Mark 10); Nature miracles (calming the storm on Lake Galilee - Luke 8, feeding the five thousand - John 6); Parables of the Kingdom and love for neighbor (The Parable of the Good Samaritan - Luke 10, The Parable of the Lost Sheep - Luke 15, The Parable of the Talents - Matthew 25); applying compassion, inclusive love, and faithful stewardship of personal talents."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u5-m1",
                  "subStrandId": "substrand-g5-cre-u5",
                  "order": 1,
                  "title": {
                    "en": "Signs of Divine Compassion Quest",
                    "sw": "Signs of Divine Compassion Quest"
                  },
                  "description": {
                    "en": "Witness Jesus healing the Roman centurion’s paralyzed servant, calming the raging storm on Lake Galilee, and multiplying a boy’s five loaves and two fish to feed 5,000 hungry souls!",
                    "sw": "Signs of Divine Compassion Quest"
                  },
                  "storyContext": {
                    "en": "Witness Jesus healing the Roman centurion’s paralyzed servant, calming the raging storm on Lake Galilee, and multiplying a boy’s five loaves and two fish to feed 5,000 hungry souls!",
                    "sw": "Signs of Divine Compassion Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-compassion-miracles",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u5-m2",
                  "subStrandId": "substrand-g5-cre-u5",
                  "order": 2,
                  "title": {
                    "en": "Kingdom Parables & Stewardship Challenge",
                    "sw": "Kingdom Parables & Stewardship Challenge"
                  },
                  "description": {
                    "en": "Discover true neighborliness with the Good Samaritan, celebrate God’s relentless search for the lost sheep, and multiply your God-given talents to serve your school and nation!",
                    "sw": "Kingdom Parables & Stewardship Challenge"
                  },
                  "storyContext": {
                    "en": "Discover true neighborliness with the Good Samaritan, celebrate God’s relentless search for the lost sheep, and multiply your God-given talents to serve your school and nation!",
                    "sw": "Kingdom Parables & Stewardship Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-good-samaritan",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-cre-u6",
              "strandId": "strand-g5-cre-jesus",
              "code": "CRE-G5-STR-03-SS3",
              "title": {
                "en": "The Passion, Death, Resurrection & Ascension of Jesus Christ",
                "sw": "The Passion, Death, Resurrection & Ascension of Jesus Christ"
              },
              "description": {
                "en": "Examining the ultimate sacrifice and victory of Jesus Christ: The Triumphal Entry into Jerusalem on Palm Sunday (Luke 19); the Last Supper and the New Covenant of communion (Luke 22); fervent prayer and submission in the Garden of Gethsemane; the trial, crucifixion, and forgiveness on the Cross at Golgotha (\"Father, forgive them\" - Luke 23); the glorious Resurrection on Easter Sunday (Luke 24); the Emmaus Road encounter; and the Great Commission and Ascension into heaven (Matthew 28, Acts 1).",
                "sw": "Examining the ultimate sacrifice and victory of Jesus Christ: The Triumphal Entry into Jerusalem on Palm Sunday (Luke 19); the Last Supper and the New Covenant of communion (Luke 22); fervent prayer and submission in the Garden of Gethsemane; the trial, crucifixion, and forgiveness on the Cross at Golgotha (\"Father, forgive them\" - Luke 23); the glorious Resurrection on Easter Sunday (Luke 24); the Emmaus Road encounter; and the Great Commission and Ascension into heaven (Matthew 28, Acts 1)."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u6-m1",
                  "subStrandId": "substrand-g5-cre-u6",
                  "order": 1,
                  "title": {
                    "en": "Gethsemane to Golgotha Sacrificial Love Quest",
                    "sw": "Gethsemane to Golgotha Sacrificial Love Quest"
                  },
                  "description": {
                    "en": "Follow Jesus riding into Jerusalem on Palm Sunday, remember the New Covenant instituted at the Last Supper, and kneel in Gethsemane as Jesus surrenders fully to the Father’s will!",
                    "sw": "Gethsemane to Golgotha Sacrificial Love Quest"
                  },
                  "storyContext": {
                    "en": "Follow Jesus riding into Jerusalem on Palm Sunday, remember the New Covenant instituted at the Last Supper, and kneel in Gethsemane as Jesus surrenders fully to the Father’s will!",
                    "sw": "Gethsemane to Golgotha Sacrificial Love Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-last-supper",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u6-m2",
                  "subStrandId": "substrand-g5-cre-u6",
                  "order": 2,
                  "title": {
                    "en": "Easter Triumph & Great Commission Challenge",
                    "sw": "Easter Triumph & Great Commission Challenge"
                  },
                  "description": {
                    "en": "Celebrate the empty tomb on Easter Sunday, rejoice in the triumph over death, and step up to fulfill the Great Commission by sharing Christ’s message across Kenya and the nations!",
                    "sw": "Easter Triumph & Great Commission Challenge"
                  },
                  "storyContext": {
                    "en": "Celebrate the empty tomb on Easter Sunday, rejoice in the triumph over death, and step up to fulfill the Great Commission by sharing Christ’s message across Kenya and the nations!",
                    "sw": "Easter Triumph & Great Commission Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-easter-conqueror",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-cre-living",
          "subjectId": "la-cre-g5",
          "code": "CRE-G5-STR-04",
          "title": {
            "en": "Christian Living, Moral Values, and Community Stewardship",
            "sw": "Maisha ya Kikristo, Maadili na Utumishi wa Jamii"
          },
          "description": {
            "en": "The Holy Spirit and early church fellowship, Christian family values, respecting elders, resisting negative peer influence, caring for the needy and persons with disabilities, and upholding justice, peace, and national unity in Kenya.",
            "sw": "Maisha ya Kikristo, Maadili na Utumishi wa Jamii"
          },
          "icon": "users",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-cre-u7",
              "strandId": "strand-g5-cre-living",
              "code": "CRE-G5-STR-04-SS1",
              "title": {
                "en": "The Holy Spirit, Spiritual Gifts & The Early Church Community",
                "sw": "The Holy Spirit, Spiritual Gifts & The Early Church Community"
              },
              "description": {
                "en": "Understanding the role of the Holy Spirit in the believer’s life and the fellowship of the early Christian community: The Day of Pentecost (Acts 2:1-13 - sound of rushing wind, tongues of fire, speaking in other tongues, Peter’s bold sermon and 3,000 believers baptized); The Fruits of the Holy Spirit (Galatians 5:22-23 - love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control); The Gifts of the Holy Spirit for building the Church (1 Corinthians 12); Fellowship, unity, and communal sharing in the Early Church (Acts 2:42-47, Acts 4:32-35); resolving disagreements peacefully in Christian fellowship.",
                "sw": "Understanding the role of the Holy Spirit in the believer’s life and the fellowship of the early Christian community: The Day of Pentecost (Acts 2:1-13 - sound of rushing wind, tongues of fire, speaking in other tongues, Peter’s bold sermon and 3,000 believers baptized); The Fruits of the Holy Spirit (Galatians 5:22-23 - love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control); The Gifts of the Holy Spirit for building the Church (1 Corinthians 12); Fellowship, unity, and communal sharing in the Early Church (Acts 2:42-47, Acts 4:32-35); resolving disagreements peacefully in Christian fellowship."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u7-m1",
                  "subStrandId": "substrand-g5-cre-u7",
                  "order": 1,
                  "title": {
                    "en": "Pentecost Fire & Divine Power Quest",
                    "sw": "Pentecost Fire & Divine Power Quest"
                  },
                  "description": {
                    "en": "Experience the mighty rushing wind and tongues of fire on the Day of Pentecost, witness Peter’s bold preaching, and celebrate the birth of the Christian Church as 3,000 believers are baptized!",
                    "sw": "Pentecost Fire & Divine Power Quest"
                  },
                  "storyContext": {
                    "en": "Experience the mighty rushing wind and tongues of fire on the Day of Pentecost, witness Peter’s bold preaching, and celebrate the birth of the Christian Church as 3,000 believers are baptized!",
                    "sw": "Pentecost Fire & Divine Power Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-pentecost-fire",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u7-m2",
                  "subStrandId": "substrand-g5-cre-u7",
                  "order": 2,
                  "title": {
                    "en": "Fruits of the Spirit & Early Church Unity Challenge",
                    "sw": "Fruits of the Spirit & Early Church Unity Challenge"
                  },
                  "description": {
                    "en": "Cultivate the nine virtues of the Fruit of the Holy Spirit, discover spiritual gifts, and step into the radical love and joyful sharing of the Early Church community!",
                    "sw": "Fruits of the Spirit & Early Church Unity Challenge"
                  },
                  "storyContext": {
                    "en": "Cultivate the nine virtues of the Fruit of the Holy Spirit, discover spiritual gifts, and step into the radical love and joyful sharing of the Early Church community!",
                    "sw": "Fruits of the Spirit & Early Church Unity Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-spiritual-fruit",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-cre-u8",
              "strandId": "strand-g5-cre-living",
              "code": "CRE-G5-STR-04-SS2",
              "title": {
                "en": "Christian Living, Family Relationships, and Moral Values",
                "sw": "Christian Living, Family Relationships, and Moral Values"
              },
              "description": {
                "en": "Developing Christian character, strong family relationships, and moral values in daily life: Honoring parents and guardians (Ephesians 6:1-3, Exodus 20:12); respect for elders and teachers; healthy friendships and positive peer influence (Proverbs 13:20, 1 Corinthians 15:33); managing emotions like anger and jealousy constructively (Ephesians 4:26-27, Proverbs 15:1); honesty, truthfulness, and integrity in academic work and chores; resisting modern vices (cheating, lying, stealing, cyberbullying, drug abuse).",
                "sw": "Developing Christian character, strong family relationships, and moral values in daily life: Honoring parents and guardians (Ephesians 6:1-3, Exodus 20:12); respect for elders and teachers; healthy friendships and positive peer influence (Proverbs 13:20, 1 Corinthians 15:33); managing emotions like anger and jealousy constructively (Ephesians 4:26-27, Proverbs 15:1); honesty, truthfulness, and integrity in academic work and chores; resisting modern vices (cheating, lying, stealing, cyberbullying, drug abuse)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u8-m1",
                  "subStrandId": "substrand-g5-cre-u8",
                  "order": 1,
                  "title": {
                    "en": "Faithful Home & Family Pillars Quest",
                    "sw": "Faithful Home & Family Pillars Quest"
                  },
                  "description": {
                    "en": "Honor your father and mother with obedience and respect, discover God’s promise of blessing and long life, and build a peaceful, loving Christian home!",
                    "sw": "Faithful Home & Family Pillars Quest"
                  },
                  "storyContext": {
                    "en": "Honor your father and mother with obedience and respect, discover God’s promise of blessing and long life, and build a peaceful, loving Christian home!",
                    "sw": "Faithful Home & Family Pillars Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-family-pillar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u8-m2",
                  "subStrandId": "substrand-g5-cre-u8",
                  "order": 2,
                  "title": {
                    "en": "Moral Shield & Wise Friendship Challenge",
                    "sw": "Moral Shield & Wise Friendship Challenge"
                  },
                  "description": {
                    "en": "Choose wise companions who build up your character, conquer anger with gentle words, stand firm in honesty against peer pressure, and live with spotless integrity!",
                    "sw": "Moral Shield & Wise Friendship Challenge"
                  },
                  "storyContext": {
                    "en": "Choose wise companions who build up your character, conquer anger with gentle words, stand firm in honesty against peer pressure, and live with spotless integrity!",
                    "sw": "Moral Shield & Wise Friendship Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-moral-shield",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-cre-u9",
              "strandId": "strand-g5-cre-living",
              "code": "CRE-G5-STR-04-SS3",
              "title": {
                "en": "Compassion, Inclusion & Serving the Vulnerable in the Community",
                "sw": "Compassion, Inclusion & Serving the Vulnerable in the Community"
              },
              "description": {
                "en": "Practicing Christ-like compassion, inclusion, and service toward vulnerable populations in Kenya: Caring for orphans and vulnerable children (James 1:27, Psalm 82:3-4); supporting widows and elderly persons (1 Timothy 5:3-4); welcoming and including persons living with disabilities (Luke 14:12-14 - the great banquet feast); showing love and hospitality to refugees, displaced persons, and immigrants (Leviticus 19:33-34, Matthew 25:35); Christian response to poverty, hunger, and disease; community service initiatives (visiting hospitals, community cleanups, charity donations).",
                "sw": "Practicing Christ-like compassion, inclusion, and service toward vulnerable populations in Kenya: Caring for orphans and vulnerable children (James 1:27, Psalm 82:3-4); supporting widows and elderly persons (1 Timothy 5:3-4); welcoming and including persons living with disabilities (Luke 14:12-14 - the great banquet feast); showing love and hospitality to refugees, displaced persons, and immigrants (Leviticus 19:33-34, Matthew 25:35); Christian response to poverty, hunger, and disease; community service initiatives (visiting hospitals, community cleanups, charity donations)."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u9-m1",
                  "subStrandId": "substrand-g5-cre-u9",
                  "order": 1,
                  "title": {
                    "en": "Hands of Mercy & Orphan Care Quest",
                    "sw": "Hands of Mercy & Orphan Care Quest"
                  },
                  "description": {
                    "en": "Put pure religion into practice by defending orphans, honoring widows, and bringing God’s compassionate warmth to the elderly in our Kenyan villages and towns!",
                    "sw": "Hands of Mercy & Orphan Care Quest"
                  },
                  "storyContext": {
                    "en": "Put pure religion into practice by defending orphans, honoring widows, and bringing God’s compassionate warmth to the elderly in our Kenyan villages and towns!",
                    "sw": "Hands of Mercy & Orphan Care Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-pure-religion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u9-m2",
                  "subStrandId": "substrand-g5-cre-u9",
                  "order": 2,
                  "title": {
                    "en": "Radical Inclusion & Hospitality Challenge",
                    "sw": "Radical Inclusion & Hospitality Challenge"
                  },
                  "description": {
                    "en": "Throw open the banquet doors for persons with disabilities, welcome displaced refugees with open arms, and serve Christ by uplifting the least of our brothers and sisters!",
                    "sw": "Radical Inclusion & Hospitality Challenge"
                  },
                  "storyContext": {
                    "en": "Throw open the banquet doors for persons with disabilities, welcome displaced refugees with open arms, and serve Christ by uplifting the least of our brothers and sisters!",
                    "sw": "Radical Inclusion & Hospitality Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-radical-inclusion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-cre-u10",
              "strandId": "strand-g5-cre-living",
              "code": "CRE-G5-STR-04-SS4",
              "title": {
                "en": "Justice, Peace, Integrity & Nation Building in Kenya",
                "sw": "Justice, Peace, Integrity & Nation Building in Kenya"
              },
              "description": {
                "en": "Living as faithful Christian citizens in Kenya: Upholding justice, fairness, and the rule of law (Micah 6:8, Amos 5:24); rejecting corruption, bribery, tribalism, and favoritism (Proverbs 17:23, Exodus 23:8); promoting national cohesion and ethnic harmony (Galatians 3:28 - all are one in Christ); obeying lawful authority and paying taxes conscientiously (Romans 13:1-7, Matthew 22:21); peacebuilding, conflict resolution, and patriotism in our schools, villages, and nation; the role of the Church in promoting integrity and social transformation in Kenya.",
                "sw": "Living as faithful Christian citizens in Kenya: Upholding justice, fairness, and the rule of law (Micah 6:8, Amos 5:24); rejecting corruption, bribery, tribalism, and favoritism (Proverbs 17:23, Exodus 23:8); promoting national cohesion and ethnic harmony (Galatians 3:28 - all are one in Christ); obeying lawful authority and paying taxes conscientiously (Romans 13:1-7, Matthew 22:21); peacebuilding, conflict resolution, and patriotism in our schools, villages, and nation; the role of the Church in promoting integrity and social transformation in Kenya."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-cre-u10-m1",
                  "subStrandId": "substrand-g5-cre-u10",
                  "order": 1,
                  "title": {
                    "en": "Champions of Justice & Anti-Corruption Quest",
                    "sw": "Champions of Justice & Anti-Corruption Quest"
                  },
                  "description": {
                    "en": "Answer the call of Micah and Amos: act justly, love mercy, reject every form of bribery, and stand as an unshakeable pillar of integrity in Kenya!",
                    "sw": "Champions of Justice & Anti-Corruption Quest"
                  },
                  "storyContext": {
                    "en": "Answer the call of Micah and Amos: act justly, love mercy, reject every form of bribery, and stand as an unshakeable pillar of integrity in Kenya!",
                    "sw": "Champions of Justice & Anti-Corruption Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-justice-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-cre-u10-m2",
                  "subStrandId": "substrand-g5-cre-u10",
                  "order": 2,
                  "title": {
                    "en": "Kenya Cohesion & Peacebuilders Challenge",
                    "sw": "Kenya Cohesion & Peacebuilders Challenge"
                  },
                  "description": {
                    "en": "Celebrate our oneness in Christ across all forty-plus ethnic communities, break down tribal walls, and unite as peacemakers to build a peaceful, prosperous Kenya!",
                    "sw": "Kenya Cohesion & Peacebuilders Challenge"
                  },
                  "storyContext": {
                    "en": "Celebrate our oneness in Christ across all forty-plus ethnic communities, break down tribal walls, and unite as peacemakers to build a peaceful, prosperous Kenya!",
                    "sw": "Kenya Cohesion & Peacebuilders Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-cre-kenya-peacebuilder",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-ire-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-ISLA",
      "title": {
        "en": "Islamic Religious Education",
        "sw": "Elimu ya Dini ya Kiislamu"
      },
      "description": {
        "en": "Recitation and reflection on selected Surahs (Al-Humazah, Al-Asr, At-Takathur, Al-Qari’ah), prophetic Hadith, the Makkan phase of Sirah and persecution, belief in divine scriptures and angels, Taharah and Sunnah prayers, Sawm and Zakat, and Islamic moral living (Akhlaq) in Kenya.",
        "sw": "Mtaala wa Elimu ya Dini ya Kiislamu kwa Grade 5"
      },
      "icon": "Moon",
      "color": "#14b8a6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 8,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-ire-quran",
          "subjectId": "la-ire-g5",
          "code": "IRE-G5-STR-01",
          "title": {
            "en": "The Holy Qur’an and Hadith",
            "sw": "Qur’ani Tukufu na Hadithi"
          },
          "description": {
            "en": "Recitation, memorization, and moral reflection on selected Makkan Surahs (Al-Humazah, Al-Asr, At-Takathur, Al-Qari’ah), and studying prophetic Hadith on charity, anger management, and neighborliness.",
            "sw": "Qur’ani Tukufu na Hadithi"
          },
          "icon": "book",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ire-u1",
              "strandId": "strand-g5-ire-quran",
              "code": "IRE-G5-STR-01-SS1",
              "title": {
                "en": "Surah Al-Humazah and Surah Al-Asr: Speech Etiquette and Time Stewardship",
                "sw": "Surah Al-Humazah and Surah Al-Asr: Speech Etiquette and Time Stewardship"
              },
              "description": {
                "en": "Recitation and comprehension of Surah Al-Humazah (warning against slander, backbiting, and hoarding wealth) and Surah Al-Asr (swearing by time, the four conditions for salvation: faith, righteous deeds, advising truth, and advising patience); applying ethical speech and diligent time management in school and daily life.",
                "sw": "Recitation and comprehension of Surah Al-Humazah (warning against slander, backbiting, and hoarding wealth) and Surah Al-Asr (swearing by time, the four conditions for salvation: faith, righteous deeds, advising truth, and advising patience); applying ethical speech and diligent time management in school and daily life."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u1-m1",
                  "subStrandId": "substrand-g5-ire-u1",
                  "order": 1,
                  "title": {
                    "en": "Guardians of Noble Speech Quest",
                    "sw": "Guardians of Noble Speech Quest"
                  },
                  "description": {
                    "en": "Explore the divine warnings of Surah Al-Humazah, learn to protect your tongue from slander and backbiting, and discover the true purpose of wealth in serving humanity!",
                    "sw": "Guardians of Noble Speech Quest"
                  },
                  "storyContext": {
                    "en": "Explore the divine warnings of Surah Al-Humazah, learn to protect your tongue from slander and backbiting, and discover the true purpose of wealth in serving humanity!",
                    "sw": "Guardians of Noble Speech Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-noble-speech",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u1-m2",
                  "subStrandId": "substrand-g5-ire-u1",
                  "order": 2,
                  "title": {
                    "en": "Masters of Time & Perseverance Challenge",
                    "sw": "Masters of Time & Perseverance Challenge"
                  },
                  "description": {
                    "en": "Unlock the four divine pillars of salvation in Surah Al-Asr: cultivate sincere faith, perform righteous deeds, stand for truth, and practice steadfast patience every day!",
                    "sw": "Masters of Time & Perseverance Challenge"
                  },
                  "storyContext": {
                    "en": "Unlock the four divine pillars of salvation in Surah Al-Asr: cultivate sincere faith, perform righteous deeds, stand for truth, and practice steadfast patience every day!",
                    "sw": "Masters of Time & Perseverance Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-time-steward",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ire-u2",
              "strandId": "strand-g5-ire-quran",
              "code": "IRE-G5-STR-01-SS2",
              "title": {
                "en": "Surah At-Takathur and Surah Al-Qari’ah: Material Rivalry and the Day of Judgment",
                "sw": "Surah At-Takathur and Surah Al-Qari’ah: Material Rivalry and the Day of Judgment"
              },
              "description": {
                "en": "Recitation and reflection on Surah At-Takathur (warning against obsessive worldly competition and reminder of gratitude) and Surah Al-Qari’ah (the striking hour of resurrection, mountains like wool, and the heavy scales of good deeds); cultivating contentment, accountability, and active good deeds.",
                "sw": "Recitation and reflection on Surah At-Takathur (warning against obsessive worldly competition and reminder of gratitude) and Surah Al-Qari’ah (the striking hour of resurrection, mountains like wool, and the heavy scales of good deeds); cultivating contentment, accountability, and active good deeds."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u2-m1",
                  "subStrandId": "substrand-g5-ire-u2",
                  "order": 1,
                  "title": {
                    "en": "Contentment Over Worldly Rivalry Quest",
                    "sw": "Contentment Over Worldly Rivalry Quest"
                  },
                  "description": {
                    "en": "Reflect upon the warnings of Surah At-Takathur, overcome material jealousy, practice sincere gratitude (Shukr), and prepare for accountability for every divine blessing!",
                    "sw": "Contentment Over Worldly Rivalry Quest"
                  },
                  "storyContext": {
                    "en": "Reflect upon the warnings of Surah At-Takathur, overcome material jealousy, practice sincere gratitude (Shukr), and prepare for accountability for every divine blessing!",
                    "sw": "Contentment Over Worldly Rivalry Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-content-heart",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u2-m2",
                  "subStrandId": "substrand-g5-ire-u2",
                  "order": 2,
                  "title": {
                    "en": "The Great Scales of Good Deeds Challenge",
                    "sw": "The Great Scales of Good Deeds Challenge"
                  },
                  "description": {
                    "en": "Visualize the striking day in Surah Al-Qari’ah, weigh your daily deeds on the divine Mizan, and stack your scales with righteous acts, kindness, and honest living!",
                    "sw": "The Great Scales of Good Deeds Challenge"
                  },
                  "storyContext": {
                    "en": "Visualize the striking day in Surah Al-Qari’ah, weigh your daily deeds on the divine Mizan, and stack your scales with righteous acts, kindness, and honest living!",
                    "sw": "The Great Scales of Good Deeds Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-heavy-scales",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ire-u3",
              "strandId": "strand-g5-ire-quran",
              "code": "IRE-G5-STR-01-SS3",
              "title": {
                "en": "Selected Hadith: Acts of Charity, Emotional Self-Control & Social Kindness",
                "sw": "Selected Hadith: Acts of Charity, Emotional Self-Control & Social Kindness"
              },
              "description": {
                "en": "Examining authentic prophetic traditions (Hadith): Hadith on every good deed being charity (Sadaqah - e.g. smiling at a brother, speaking a good word, removing harmful objects from the road); Hadith on anger management (\"The strong person is not the good wrestler, but the one who controls himself when angry\"); Hadith on honoring neighbors and guests (\"Whoever believes in Allah and the Last Day should honor his neighbor/guest\"); understanding the structure of a Hadith (Isnad - chain of narrators, and Matn - text); applying prophetic character in school, home, and community.",
                "sw": "Examining authentic prophetic traditions (Hadith): Hadith on every good deed being charity (Sadaqah - e.g. smiling at a brother, speaking a good word, removing harmful objects from the road); Hadith on anger management (\"The strong person is not the good wrestler, but the one who controls himself when angry\"); Hadith on honoring neighbors and guests (\"Whoever believes in Allah and the Last Day should honor his neighbor/guest\"); understanding the structure of a Hadith (Isnad - chain of narrators, and Matn - text); applying prophetic character in school, home, and community."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u3-m1",
                  "subStrandId": "substrand-g5-ire-u3",
                  "order": 1,
                  "title": {
                    "en": "Every Smile is Charity Quest",
                    "sw": "Every Smile is Charity Quest"
                  },
                  "description": {
                    "en": "Learn the two essential parts of Hadith (Isnad and Matn), embrace prophetic teachings that every good deed is Sadaqah, and practice removing obstacles and sharing smiles in your community!",
                    "sw": "Every Smile is Charity Quest"
                  },
                  "storyContext": {
                    "en": "Learn the two essential parts of Hadith (Isnad and Matn), embrace prophetic teachings that every good deed is Sadaqah, and practice removing obstacles and sharing smiles in your community!",
                    "sw": "Every Smile is Charity Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-daily-sadaqah",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u3-m2",
                  "subStrandId": "substrand-g5-ire-u3",
                  "order": 2,
                  "title": {
                    "en": "Master of Calm & Gracious Neighbor Challenge",
                    "sw": "Master of Calm & Gracious Neighbor Challenge"
                  },
                  "description": {
                    "en": "Master the Sunnah art of anger self-control, discover that true strength lies in patience, and live the golden rule of honoring neighbors and welcoming guests in Kenya!",
                    "sw": "Master of Calm & Gracious Neighbor Challenge"
                  },
                  "storyContext": {
                    "en": "Master the Sunnah art of anger self-control, discover that true strength lies in patience, and live the golden rule of honoring neighbors and welcoming guests in Kenya!",
                    "sw": "Master of Calm & Gracious Neighbor Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-peaceful-neighbor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-ire-sirah",
          "subjectId": "la-ire-g5",
          "code": "IRE-G5-STR-02",
          "title": {
            "en": "Sirah (Life of Prophet Muhammad SAW)",
            "sw": "Sirah (Maisha ya Mtume Muhammad SAW)"
          },
          "description": {
            "en": "First divine revelation at Cave Hira, early private and public Da’wah, perseverance under Quraysh boycott and persecution, and the migration to Abyssinia.",
            "sw": "Sirah (Maisha ya Mtume Muhammad SAW)"
          },
          "icon": "moon",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ire-u4",
              "strandId": "strand-g5-ire-sirah",
              "code": "IRE-G5-STR-02-SS1",
              "title": {
                "en": "The Call to Prophethood (Bi’thah) and Early Secret Da’wah in Makkah",
                "sw": "The Call to Prophethood (Bi’thah) and Early Secret Da’wah in Makkah"
              },
              "description": {
                "en": "Investigating the inception of Islam: The Prophet’s retreats for contemplation in Cave Hira on Mount Nur (Jabal an-Nur); the descent of Archangel Jibril with the first revelation (Surah Al-Alaq 96:1-5 - \"Iqra / Read in the name of your Lord\"); the comforting role of Sayyidatna Khadijah (RA) and consultation with Waraqah ibn Nawfal; the first converts to Islam (Khadijah - first woman, Abu Bakr - first free adult male, Ali ibn Abi Talib - first youth/child, Zayd ibn Harithah - first freed slave); the three years of secret Da’wah (Da’wah Sirriyyah) and the sanctuary of Dar al-Arqam.",
                "sw": "Investigating the inception of Islam: The Prophet’s retreats for contemplation in Cave Hira on Mount Nur (Jabal an-Nur); the descent of Archangel Jibril with the first revelation (Surah Al-Alaq 96:1-5 - \"Iqra / Read in the name of your Lord\"); the comforting role of Sayyidatna Khadijah (RA) and consultation with Waraqah ibn Nawfal; the first converts to Islam (Khadijah - first woman, Abu Bakr - first free adult male, Ali ibn Abi Talib - first youth/child, Zayd ibn Harithah - first freed slave); the three years of secret Da’wah (Da’wah Sirriyyah) and the sanctuary of Dar al-Arqam."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u4-m1",
                  "subStrandId": "substrand-g5-ire-u4",
                  "order": 1,
                  "title": {
                    "en": "The Light of Cave Hira Quest",
                    "sw": "The Light of Cave Hira Quest"
                  },
                  "description": {
                    "en": "Climb Mount Nur to the tranquil Cave of Hira, witness the historic command \"Iqra\" from Archangel Jibril, and hear Sayyidatna Khadijah’s profound comfort to the Messenger of Allah!",
                    "sw": "The Light of Cave Hira Quest"
                  },
                  "storyContext": {
                    "en": "Climb Mount Nur to the tranquil Cave of Hira, witness the historic command \"Iqra\" from Archangel Jibril, and hear Sayyidatna Khadijah’s profound comfort to the Messenger of Allah!",
                    "sw": "The Light of Cave Hira Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-cave-hira",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u4-m2",
                  "subStrandId": "substrand-g5-ire-u4",
                  "order": 2,
                  "title": {
                    "en": "Pioneers of Dar al-Arqam Challenge",
                    "sw": "Pioneers of Dar al-Arqam Challenge"
                  },
                  "description": {
                    "en": "Meet the four pioneer believers of Islam—Khadijah, Abu Bakr, young Ali, and Zayd—and enter the secret sanctuary of Dar al-Arqam where brotherhood and faith were forged!",
                    "sw": "Pioneers of Dar al-Arqam Challenge"
                  },
                  "storyContext": {
                    "en": "Meet the four pioneer believers of Islam—Khadijah, Abu Bakr, young Ali, and Zayd—and enter the secret sanctuary of Dar al-Arqam where brotherhood and faith were forged!",
                    "sw": "Pioneers of Dar al-Arqam Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-dar-al-arqam",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ire-u5",
              "strandId": "strand-g5-ire-sirah",
              "code": "IRE-G5-STR-02-SS2",
              "title": {
                "en": "The Open Proclamation of Islam (Da’wah Jahriyyah) and Early Persecutions",
                "sw": "The Open Proclamation of Islam (Da’wah Jahriyyah) and Early Persecutions"
              },
              "description": {
                "en": "Tracing the prophetic mission from the secret phase to the public proclamation: The divine command to openly invite people to Islam (Surah Al-Hijr 15:94 and Surah Ash-Shu'ara 26:214); the public address from Mount Safa and the reaction of the Quraysh clans; opposition from Abu Lahab and revelation of Surah Al-Masad; persecution of early vulnerable Muslims (Bilal ibn Rabah, Sumayyah bint Khayyat, Yasir ibn Amir, Ammar ibn Yasir, Khabbab ibn al-Aratt); steadfastness (Sabr) in faith; the first and second migrations to Abyssinia (Habashah); the justice of King Negus (Ashamah an-Najashi); and Ja’far ibn Abi Talib’s recitation of Surah Maryam.",
                "sw": "Tracing the prophetic mission from the secret phase to the public proclamation: The divine command to openly invite people to Islam (Surah Al-Hijr 15:94 and Surah Ash-Shu'ara 26:214); the public address from Mount Safa and the reaction of the Quraysh clans; opposition from Abu Lahab and revelation of Surah Al-Masad; persecution of early vulnerable Muslims (Bilal ibn Rabah, Sumayyah bint Khayyat, Yasir ibn Amir, Ammar ibn Yasir, Khabbab ibn al-Aratt); steadfastness (Sabr) in faith; the first and second migrations to Abyssinia (Habashah); the justice of King Negus (Ashamah an-Najashi); and Ja’far ibn Abi Talib’s recitation of Surah Maryam."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u5-m1",
                  "subStrandId": "substrand-g5-ire-u5",
                  "order": 1,
                  "title": {
                    "en": "Mount Safa Public Proclamation Quest",
                    "sw": "Mount Safa Public Proclamation Quest"
                  },
                  "description": {
                    "en": "Accompany Prophet Muhammad (SAW) as he ascends Mount Safa to declare the message of Tawhid to the Quraysh, confronting tribal arrogance with unwavering truth!",
                    "sw": "Mount Safa Public Proclamation Quest"
                  },
                  "storyContext": {
                    "en": "Accompany Prophet Muhammad (SAW) as he ascends Mount Safa to declare the message of Tawhid to the Quraysh, confronting tribal arrogance with unwavering truth!",
                    "sw": "Mount Safa Public Proclamation Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-safa-herald",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u5-m2",
                  "subStrandId": "substrand-g5-ire-u5",
                  "order": 2,
                  "title": {
                    "en": "Abyssinian Sanctuary and Steadfastness Trial",
                    "sw": "Abyssinian Sanctuary and Steadfastness Trial"
                  },
                  "description": {
                    "en": "Witness the heroic steadfastness of Bilal and Sumayyah under Makkan torture, and follow Ja’far ibn Abi Talib to the court of King Negus in Abyssinia!",
                    "sw": "Abyssinian Sanctuary and Steadfastness Trial"
                  },
                  "storyContext": {
                    "en": "Witness the heroic steadfastness of Bilal and Sumayyah under Makkan torture, and follow Ja’far ibn Abi Talib to the court of King Negus in Abyssinia!",
                    "sw": "Abyssinian Sanctuary and Steadfastness Trial"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-abyssinia-shield",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-ire-ibadah",
          "subjectId": "la-ire-g5",
          "code": "IRE-G5-STR-03",
          "title": {
            "en": "Pillars of Iman and Acts of Worship (Ibadah)",
            "sw": "Nguzo za Imani na Ibada"
          },
          "description": {
            "en": "Belief in revealed divine scriptures and archangels; cleansing from impurities (Taharah) and Tayammum; performing Sunnah prayers; and virtues and rules of Sawm and Zakat.",
            "sw": "Nguzo za Imani na Ibada"
          },
          "icon": "star",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ire-u6",
              "strandId": "strand-g5-ire-ibadah",
              "code": "IRE-G5-STR-03-SS1",
              "title": {
                "en": "Belief in Revealed Divine Scriptures (Kutub) and the Archangels (Mala’ikah)",
                "sw": "Belief in Revealed Divine Scriptures (Kutub) and the Archangels (Mala’ikah)"
              },
              "description": {
                "en": "Exploring two essential Pillars of Iman: Belief in the revealed Divine Books (Tawrat to Musa AS, Zabur to Dawud AS, Injil to Isa AS, and the Holy Qur’an to Muhammad SAW; the Scrolls/Suhuf of Ibrahim and Musa AS; the Holy Qur’an as the final, unchanged, preserved guidance for all humanity); and Belief in the Angels (Mala’ikah) created from light, their obedience without sin or fatigue, and specific roles of major Archangels (Jibril, Mika’il, Israfil, Malak al-Mawt, Kiraman Katibin - Raqib and Atid, Malik, Ridwan, Munkar and Nakir).",
                "sw": "Exploring two essential Pillars of Iman: Belief in the revealed Divine Books (Tawrat to Musa AS, Zabur to Dawud AS, Injil to Isa AS, and the Holy Qur’an to Muhammad SAW; the Scrolls/Suhuf of Ibrahim and Musa AS; the Holy Qur’an as the final, unchanged, preserved guidance for all humanity); and Belief in the Angels (Mala’ikah) created from light, their obedience without sin or fatigue, and specific roles of major Archangels (Jibril, Mika’il, Israfil, Malak al-Mawt, Kiraman Katibin - Raqib and Atid, Malik, Ridwan, Munkar and Nakir)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u6-m1",
                  "subStrandId": "substrand-g5-ire-u6",
                  "order": 1,
                  "title": {
                    "en": "Guardians of the Holy Scriptures Quest",
                    "sw": "Guardians of the Holy Scriptures Quest"
                  },
                  "description": {
                    "en": "Discover the divine books revealed to Allah's messengers—Tawrat, Zabur, Injil, and the Holy Qur’an—and understand why the Qur’an remains eternally preserved!",
                    "sw": "Guardians of the Holy Scriptures Quest"
                  },
                  "storyContext": {
                    "en": "Discover the divine books revealed to Allah's messengers—Tawrat, Zabur, Injil, and the Holy Qur’an—and understand why the Qur’an remains eternally preserved!",
                    "sw": "Guardians of the Holy Scriptures Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-divine-books",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u6-m2",
                  "subStrandId": "substrand-g5-ire-u6",
                  "order": 2,
                  "title": {
                    "en": "Archangels of Light Challenge",
                    "sw": "Archangels of Light Challenge"
                  },
                  "description": {
                    "en": "Explore the celestial realm of Allah’s angels created from light, their divine missions, and how the recording angels shape our everyday integrity!",
                    "sw": "Archangels of Light Challenge"
                  },
                  "storyContext": {
                    "en": "Explore the celestial realm of Allah’s angels created from light, their divine missions, and how the recording angels shape our everyday integrity!",
                    "sw": "Archangels of Light Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-archangels",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ire-u7",
              "strandId": "strand-g5-ire-ibadah",
              "code": "IRE-G5-STR-03-SS2",
              "title": {
                "en": "Purification (Taharah: Najasaat & Tayammum) and Selected Sunnah Prayers",
                "sw": "Purification (Taharah: Najasaat & Tayammum) and Selected Sunnah Prayers"
              },
              "description": {
                "en": "Understanding physical and ritual cleanliness in Islam: Classification of impurities (Najasaat: Mukhaffafah - light; Mutawassitah - medium; Mughalladhah - heavy); methods of cleansing each type; conditions, pillars, and performance of dry ablution (Tayammum) using clean soil/dust; exploring the spiritual virtues and practical performance of Sunnah prayers: Tahiyyat al-Masjid, Salat ad-Dhuha, Sunan ar-Rawatib (12 daily rak'ahs), and Salat al-Witr.",
                "sw": "Understanding physical and ritual cleanliness in Islam: Classification of impurities (Najasaat: Mukhaffafah - light; Mutawassitah - medium; Mughalladhah - heavy); methods of cleansing each type; conditions, pillars, and performance of dry ablution (Tayammum) using clean soil/dust; exploring the spiritual virtues and practical performance of Sunnah prayers: Tahiyyat al-Masjid, Salat ad-Dhuha, Sunan ar-Rawatib (12 daily rak'ahs), and Salat al-Witr."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u7-m1",
                  "subStrandId": "substrand-g5-ire-u7",
                  "order": 1,
                  "title": {
                    "en": "Purification and Dry Ablution (Tayammum) Quest",
                    "sw": "Purification and Dry Ablution (Tayammum) Quest"
                  },
                  "description": {
                    "en": "Master the three categories of physical impurities (Najasaat), their purification methods, and learn how to perform dry ablution (Tayammum) when water is scarce!",
                    "sw": "Purification and Dry Ablution (Tayammum) Quest"
                  },
                  "storyContext": {
                    "en": "Master the three categories of physical impurities (Najasaat), their purification methods, and learn how to perform dry ablution (Tayammum) when water is scarce!",
                    "sw": "Purification and Dry Ablution (Tayammum) Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-taharah-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u7-m2",
                  "subStrandId": "substrand-g5-ire-u7",
                  "order": 2,
                  "title": {
                    "en": "Sunnah Prayers and Heavenly Palaces Trial",
                    "sw": "Sunnah Prayers and Heavenly Palaces Trial"
                  },
                  "description": {
                    "en": "Unlock the tremendous spiritual rewards of voluntary prayers: Tahiyyat al-Masjid, forenoon Dhuha, the 12 regular Rawatib, and concluding night Witr!",
                    "sw": "Sunnah Prayers and Heavenly Palaces Trial"
                  },
                  "storyContext": {
                    "en": "Unlock the tremendous spiritual rewards of voluntary prayers: Tahiyyat al-Masjid, forenoon Dhuha, the 12 regular Rawatib, and concluding night Witr!",
                    "sw": "Sunnah Prayers and Heavenly Palaces Trial"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-sunnah-prayers",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ire-u8",
              "strandId": "strand-g5-ire-ibadah",
              "code": "IRE-G5-STR-03-SS3",
              "title": {
                "en": "The Pillar of Sawm (Fasting in Ramadan) and Zakat (Charity & Economic Justice)",
                "sw": "The Pillar of Sawm (Fasting in Ramadan) and Zakat (Charity & Economic Justice)"
              },
              "description": {
                "en": "Deepening understanding of two foundational pillars of Islam: Sawm (fasting in Ramadan from dawn to sunset): definition, conditions, pillars, nullifiers, permissible exemptions (illness, journey, nursing, pregnancy), Qadha vs. Fidyah, and spiritual virtues of Taqwa; and Zakat: Zakat al-Fitr (due before Eid al-Fitr prayer) and Zakat al-Maal (annual 2.5% calculated on qualifying wealth reaching Nisab), and the eight rightful categories of recipients specified in Surah At-Tawbah 9:60.",
                "sw": "Deepening understanding of two foundational pillars of Islam: Sawm (fasting in Ramadan from dawn to sunset): definition, conditions, pillars, nullifiers, permissible exemptions (illness, journey, nursing, pregnancy), Qadha vs. Fidyah, and spiritual virtues of Taqwa; and Zakat: Zakat al-Fitr (due before Eid al-Fitr prayer) and Zakat al-Maal (annual 2.5% calculated on qualifying wealth reaching Nisab), and the eight rightful categories of recipients specified in Surah At-Tawbah 9:60."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u8-m1",
                  "subStrandId": "substrand-g5-ire-u8",
                  "order": 1,
                  "title": {
                    "en": "Ramadan Shield and Sawm Mastery Quest",
                    "sw": "Ramadan Shield and Sawm Mastery Quest"
                  },
                  "description": {
                    "en": "Explore the divine obligation of fasting in Ramadan, identify actions that nullify or protect the fast, and understand compassionate exemptions for travelers and the sick!",
                    "sw": "Ramadan Shield and Sawm Mastery Quest"
                  },
                  "storyContext": {
                    "en": "Explore the divine obligation of fasting in Ramadan, identify actions that nullify or protect the fast, and understand compassionate exemptions for travelers and the sick!",
                    "sw": "Ramadan Shield and Sawm Mastery Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-ramadan-shield",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u8-m2",
                  "subStrandId": "substrand-g5-ire-u8",
                  "order": 2,
                  "title": {
                    "en": "Economic Justice and Zakat Recipients Challenge",
                    "sw": "Economic Justice and Zakat Recipients Challenge"
                  },
                  "description": {
                    "en": "Calculate Zakat al-Fitr staple food portions, examine the 2.5% rate of Zakat al-Maal, and master the eight rightful recipients mentioned in Surah At-Tawbah 60!",
                    "sw": "Economic Justice and Zakat Recipients Challenge"
                  },
                  "storyContext": {
                    "en": "Calculate Zakat al-Fitr staple food portions, examine the 2.5% rate of Zakat al-Maal, and master the eight rightful recipients mentioned in Surah At-Tawbah 60!",
                    "sw": "Economic Justice and Zakat Recipients Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-zakat-justice",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-ire-akhlaq",
          "subjectId": "la-ire-g5",
          "code": "IRE-G5-STR-04",
          "title": {
            "en": "Islamic Morals (Akhlaq), Family, and Nation Building",
            "sw": "Maadili ya Kiislamu, Familia na Ujenzi wa Taifa"
          },
          "description": {
            "en": "Islamic manners (eating, greeting, modesty), honoring parents and kinship, peaceful coexistence with neighbors of all faiths, environmental stewardship, and anti-corruption integrity in Kenya.",
            "sw": "Maadili ya Kiislamu, Familia na Ujenzi wa Taifa"
          },
          "icon": "shield",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-ire-u9",
              "strandId": "strand-g5-ire-akhlaq",
              "code": "IRE-G5-STR-04-SS1",
              "title": {
                "en": "Islamic Etiquette (Akhlaq), Modesty, and Honoring Family Ties",
                "sw": "Islamic Etiquette (Akhlaq), Modesty, and Honoring Family Ties"
              },
              "description": {
                "en": "Cultivating noble Islamic character: The comprehensive etiquette of Islamic greeting (As-Salamu 'Alaykum wa Rahmatullahi wa Barakatuh) and its spiritual virtues; prophetic table manners (saying Bismillah, eating with the right hand, eating from what is directly before you, sitting down to drink, not wasting food, saying Alhamdulillah); the virtue of modesty and moral dignity (Haya'); the duty of honoring parents (Birr al-Walidayn) emphasized in Surah Al-Isra 17:23-24 (not even saying \"Uff\" to them, speaking gently, making supplication for them); and preserving ties of kinship (Silat ar-Rahim) as a source of expanded sustenance and longevity.",
                "sw": "Cultivating noble Islamic character: The comprehensive etiquette of Islamic greeting (As-Salamu 'Alaykum wa Rahmatullahi wa Barakatuh) and its spiritual virtues; prophetic table manners (saying Bismillah, eating with the right hand, eating from what is directly before you, sitting down to drink, not wasting food, saying Alhamdulillah); the virtue of modesty and moral dignity (Haya'); the duty of honoring parents (Birr al-Walidayn) emphasized in Surah Al-Isra 17:23-24 (not even saying \"Uff\" to them, speaking gently, making supplication for them); and preserving ties of kinship (Silat ar-Rahim) as a source of expanded sustenance and longevity."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u9-m1",
                  "subStrandId": "substrand-g5-ire-u9",
                  "order": 1,
                  "title": {
                    "en": "Prophetic Etiquette and Table Manners Quest",
                    "sw": "Prophetic Etiquette and Table Manners Quest"
                  },
                  "description": {
                    "en": "Master the noble Islamic greetings of peace, practice the prophetic eating manners taught to young Umar, and embrace the shield of modesty (Haya')!",
                    "sw": "Prophetic Etiquette and Table Manners Quest"
                  },
                  "storyContext": {
                    "en": "Master the noble Islamic greetings of peace, practice the prophetic eating manners taught to young Umar, and embrace the shield of modesty (Haya')!",
                    "sw": "Prophetic Etiquette and Table Manners Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-prophetic-manners",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u9-m2",
                  "subStrandId": "substrand-g5-ire-u9",
                  "order": 2,
                  "title": {
                    "en": "Honoring Parents and Kinship Ties Trial",
                    "sw": "Honoring Parents and Kinship Ties Trial"
                  },
                  "description": {
                    "en": "Learn why the mother is honored three times, discover the Quranic prohibition of saying \"Uff\" to parents, and strengthen family bonds of Silat ar-Rahim!",
                    "sw": "Honoring Parents and Kinship Ties Trial"
                  },
                  "storyContext": {
                    "en": "Learn why the mother is honored three times, discover the Quranic prohibition of saying \"Uff\" to parents, and strengthen family bonds of Silat ar-Rahim!",
                    "sw": "Honoring Parents and Kinship Ties Trial"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-filial-piety",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-ire-u10",
              "strandId": "strand-g5-ire-akhlaq",
              "code": "IRE-G5-STR-04-SS2",
              "title": {
                "en": "Peaceful Coexistence, Environmental Stewardship, and Nation Building in Kenya",
                "sw": "Peaceful Coexistence, Environmental Stewardship, and Nation Building in Kenya"
              },
              "description": {
                "en": "Applying Islamic values in the multi-ethnic and multi-religious context of Kenya: Peaceful coexistence (Ta'ayush) and tolerance with non-Muslim neighbors and citizens of diverse faiths, following the example of the Charter of Madinah (Sahifat al-Madinah) and the Quranic command to deal kindly and equitably with peaceful people (Surah Al-Mumtahanah 60:8); environmental stewardship as stewards (Khulafa) of the Earth: water conservation during ablution even at a flowing river, planting trees as ongoing charity (Sadaqah Jariyah), preventing animal cruelty; and contributing actively to Kenyan national development through anti-corruption integrity, academic diligence, and peaceful civic engagement.",
                "sw": "Applying Islamic values in the multi-ethnic and multi-religious context of Kenya: Peaceful coexistence (Ta'ayush) and tolerance with non-Muslim neighbors and citizens of diverse faiths, following the example of the Charter of Madinah (Sahifat al-Madinah) and the Quranic command to deal kindly and equitably with peaceful people (Surah Al-Mumtahanah 60:8); environmental stewardship as stewards (Khulafa) of the Earth: water conservation during ablution even at a flowing river, planting trees as ongoing charity (Sadaqah Jariyah), preventing animal cruelty; and contributing actively to Kenyan national development through anti-corruption integrity, academic diligence, and peaceful civic engagement."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-ire-u10-m1",
                  "subStrandId": "substrand-g5-ire-u10",
                  "order": 1,
                  "title": {
                    "en": "Charter of Peace and Kenyan Coexistence Quest",
                    "sw": "Charter of Peace and Kenyan Coexistence Quest"
                  },
                  "description": {
                    "en": "Examine the historic Charter of Madinah, discover Quranic principles of interfaith justice in Surah Al-Mumtahanah, and build bridges of harmony across Kenya!",
                    "sw": "Charter of Peace and Kenyan Coexistence Quest"
                  },
                  "storyContext": {
                    "en": "Examine the historic Charter of Madinah, discover Quranic principles of interfaith justice in Surah Al-Mumtahanah, and build bridges of harmony across Kenya!",
                    "sw": "Charter of Peace and Kenyan Coexistence Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-peace-ambassador",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-ire-u10-m2",
                  "subStrandId": "substrand-g5-ire-u10",
                  "order": 2,
                  "title": {
                    "en": "Earth Stewards and Kenya Nation Builders Challenge",
                    "sw": "Earth Stewards and Kenya Nation Builders Challenge"
                  },
                  "description": {
                    "en": "Conserve water like the Prophet at the river bank, plant trees as ongoing Sadaqah Jariyah, and defeat corruption to build an honest and prosperous Kenya!",
                    "sw": "Earth Stewards and Kenya Nation Builders Challenge"
                  },
                  "storyContext": {
                    "en": "Conserve water like the Prophet at the river bank, plant trees as ongoing Sadaqah Jariyah, and defeat corruption to build an honest and prosperous Kenya!",
                    "sw": "Earth Stewards and Kenya Nation Builders Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ire-nation-builder",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-hre-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-HIND",
      "title": {
        "en": "Hindu Religious Education",
        "sw": "Elimu ya Dini ya Kihindu"
      },
      "description": {
        "en": "Exploring divine manifestations of Paramatma and the Avatars, Vedic scriptures and sacred mantras, moral virtues (Sadachar, Ahimsa, Sewa), the five sacred duties (Pancha Mahayajna), and joyful celebrations of Hindu festivals in Kenya.",
        "sw": "Mtaala wa Elimu ya Dini ya Kihindu kwa Grade 5"
      },
      "icon": "Sun",
      "color": "#eab308",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 9,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-hre-paramatma",
          "subjectId": "la-hre-g5",
          "code": "HRE-G5-STR-01",
          "title": {
            "en": "Paramatma, Divine Manifestations & Cosmic Order",
            "sw": "Paramatma, Miungu na Utaratibu wa Ulimwengu"
          },
          "description": {
            "en": "Divine attributes of Paramatma (Sarvavyapi, Sarvashaktiman, Sarvajna), cosmic balance (Rta), and the protective Dashavatara incarnations of Lord Vishnu.",
            "sw": "Paramatma, Miungu na Utaratibu wa Ulimwengu"
          },
          "icon": "sparkles",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-hre-u1",
              "strandId": "strand-g5-hre-paramatma",
              "code": "HRE-G5-STR-01-SS1",
              "title": {
                "en": "Attributes of Paramatma and the Cosmic Order (Rta)",
                "sw": "Attributes of Paramatma and the Cosmic Order (Rta)"
              },
              "description": {
                "en": "Exploring the infinite nature of Paramatma: Sarvavyapi (Omnipresent - existing everywhere and within every soul as Atman), Sarvashaktiman (Omnipotent - all-powerful creator and sustainer), and Sarvajna (Omniscient - all-knowing); the concept of Rta (the cosmic order, balance, and natural harmony governing nature and moral life); seeing divinity in nature and treating all living beings with reverence.",
                "sw": "Exploring the infinite nature of Paramatma: Sarvavyapi (Omnipresent - existing everywhere and within every soul as Atman), Sarvashaktiman (Omnipotent - all-powerful creator and sustainer), and Sarvajna (Omniscient - all-knowing); the concept of Rta (the cosmic order, balance, and natural harmony governing nature and moral life); seeing divinity in nature and treating all living beings with reverence."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u1-m1",
                  "subStrandId": "substrand-g5-hre-u1",
                  "order": 1,
                  "title": {
                    "en": "Paramatma Attributes and Divine Presence Quest",
                    "sw": "Paramatma Attributes and Divine Presence Quest"
                  },
                  "description": {
                    "en": "Explore the boundless nature of Paramatma through the sacred attributes of Sarvavyapi, Sarvashaktiman, and Sarvajna, recognizing the divine spark within all beings!",
                    "sw": "Paramatma Attributes and Divine Presence Quest"
                  },
                  "storyContext": {
                    "en": "Explore the boundless nature of Paramatma through the sacred attributes of Sarvavyapi, Sarvashaktiman, and Sarvajna, recognizing the divine spark within all beings!",
                    "sw": "Paramatma Attributes and Divine Presence Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-divine-presence",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u1-m2",
                  "subStrandId": "substrand-g5-hre-u1",
                  "order": 2,
                  "title": {
                    "en": "Rta Cosmic Balance and Nature Harmony Quest",
                    "sw": "Rta Cosmic Balance and Nature Harmony Quest"
                  },
                  "description": {
                    "en": "Discover the Vedic principle of Rta (cosmic order), understand how natural cycles reflect divine balance, and become an active custodian of Kenya’s environment!",
                    "sw": "Rta Cosmic Balance and Nature Harmony Quest"
                  },
                  "storyContext": {
                    "en": "Discover the Vedic principle of Rta (cosmic order), understand how natural cycles reflect divine balance, and become an active custodian of Kenya’s environment!",
                    "sw": "Rta Cosmic Balance and Nature Harmony Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-cosmic-rta",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-hre-u2",
              "strandId": "strand-g5-hre-paramatma",
              "code": "HRE-G5-STR-01-SS2",
              "title": {
                "en": "Avatars of Preservation: Early Incarnations of Lord Vishnu",
                "sw": "Avatars of Preservation: Early Incarnations of Lord Vishnu"
              },
              "description": {
                "en": "Investigating the purpose of divine descent (Avatar): upholding Dharma (righteousness) and protecting the virtuous when cosmic order is threatened (Bhagavad Gita 4:7-8); exploring early manifestations of Lord Vishnu from the Dashavatara: Matsya (the Fish Avatar rescuing King Manu and sacred herbs), Kurma (the Tortoise Avatar supporting Mount Mandara during cosmic ocean churning), Varaha (the Boar Avatar rescuing Mother Earth / Bhumi Devi), and Narasimha (the half-lion, half-human Avatar protecting child devotee Prahlada).",
                "sw": "Investigating the purpose of divine descent (Avatar): upholding Dharma (righteousness) and protecting the virtuous when cosmic order is threatened (Bhagavad Gita 4:7-8); exploring early manifestations of Lord Vishnu from the Dashavatara: Matsya (the Fish Avatar rescuing King Manu and sacred herbs), Kurma (the Tortoise Avatar supporting Mount Mandara during cosmic ocean churning), Varaha (the Boar Avatar rescuing Mother Earth / Bhumi Devi), and Narasimha (the half-lion, half-human Avatar protecting child devotee Prahlada)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u2-m1",
                  "subStrandId": "substrand-g5-hre-u2",
                  "order": 1,
                  "title": {
                    "en": "Matsya and Kurma Cosmic Saviors Quest",
                    "sw": "Matsya and Kurma Cosmic Saviors Quest"
                  },
                  "description": {
                    "en": "Witness the divine descent of Matsya the Fish Avatar rescuing the seeds of life, and Kurma the Tortoise supporting Mount Mandara during the cosmic churning!",
                    "sw": "Matsya and Kurma Cosmic Saviors Quest"
                  },
                  "storyContext": {
                    "en": "Witness the divine descent of Matsya the Fish Avatar rescuing the seeds of life, and Kurma the Tortoise supporting Mount Mandara during the cosmic churning!",
                    "sw": "Matsya and Kurma Cosmic Saviors Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-cosmic-saviors",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u2-m2",
                  "subStrandId": "substrand-g5-hre-u2",
                  "order": 2,
                  "title": {
                    "en": "Varaha and Narasimha Devotion Trial",
                    "sw": "Varaha and Narasimha Devotion Trial"
                  },
                  "description": {
                    "en": "Learn how Varaha the Boar Avatar lifted Mother Earth from cosmic waters, and stand alongside young Prahlada whose fearless faith summoned Narasimha!",
                    "sw": "Varaha and Narasimha Devotion Trial"
                  },
                  "storyContext": {
                    "en": "Learn how Varaha the Boar Avatar lifted Mother Earth from cosmic waters, and stand alongside young Prahlada whose fearless faith summoned Narasimha!",
                    "sw": "Varaha and Narasimha Devotion Trial"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-devotion-shield",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-hre-u3",
              "strandId": "strand-g5-hre-paramatma",
              "code": "HRE-G5-STR-01-SS3",
              "title": {
                "en": "Lord Rama: The Embodiment of Dharma and Righteous Leadership",
                "sw": "Lord Rama: The Embodiment of Dharma and Righteous Leadership"
              },
              "description": {
                "en": "Exploring the seventh Avatar of Lord Vishnu: Lord Rama as Maryada Purushottama (the ideal human maintaining moral boundaries); filial obedience to King Dasharatha; 14 years of forest exile; loyalty of brother Lakshmana and selfless detachment of Bharata; pure devotion (Bhakti) and selfless service of Shri Hanuman; vanquishing the tyrant Ravana; the reign of justice (Ramrajya); and moral lessons of truth, promise-keeping, and family harmony.",
                "sw": "Exploring the seventh Avatar of Lord Vishnu: Lord Rama as Maryada Purushottama (the ideal human maintaining moral boundaries); filial obedience to King Dasharatha; 14 years of forest exile; loyalty of brother Lakshmana and selfless detachment of Bharata; pure devotion (Bhakti) and selfless service of Shri Hanuman; vanquishing the tyrant Ravana; the reign of justice (Ramrajya); and moral lessons of truth, promise-keeping, and family harmony."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u3-m1",
                  "subStrandId": "substrand-g5-hre-u3",
                  "order": 1,
                  "title": {
                    "en": "Maryada Purushottama Quest",
                    "sw": "Maryada Purushottama Quest"
                  },
                  "description": {
                    "en": "Walk in the footsteps of Lord Rama as he honors his father's promise, embraces 14 years of forest exile, and models the ultimate ideal of selfless sibling love!",
                    "sw": "Maryada Purushottama Quest"
                  },
                  "storyContext": {
                    "en": "Walk in the footsteps of Lord Rama as he honors his father's promise, embraces 14 years of forest exile, and models the ultimate ideal of selfless sibling love!",
                    "sw": "Maryada Purushottama Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-rama-dharma",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u3-m2",
                  "subStrandId": "substrand-g5-hre-u3",
                  "order": 2,
                  "title": {
                    "en": "Devotion of Hanuman and Victory of Dharma Quest",
                    "sw": "Devotion of Hanuman and Victory of Dharma Quest"
                  },
                  "description": {
                    "en": "Experience the limitless devotion of Shri Hanuman, cross the ocean to Lanka, witness the fall of Ravana, and welcome the golden era of Ramrajya!",
                    "sw": "Devotion of Hanuman and Victory of Dharma Quest"
                  },
                  "storyContext": {
                    "en": "Experience the limitless devotion of Shri Hanuman, cross the ocean to Lanka, witness the fall of Ravana, and welcome the golden era of Ramrajya!",
                    "sw": "Devotion of Hanuman and Victory of Dharma Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-hanuman-bhakti",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-hre-u4",
              "strandId": "strand-g5-hre-paramatma",
              "code": "HRE-G5-STR-01-SS4",
              "title": {
                "en": "Lord Krishna: Joyful Leelas, Govardhan Hill, and Nature Stewardship",
                "sw": "Lord Krishna: Joyful Leelas, Govardhan Hill, and Nature Stewardship"
              },
              "description": {
                "en": "Exploring the eighth Avatar of Lord Vishnu: The birth of Lord Krishna in Mathura and upbringing in Gokul and Vrindavan; loving childhood Leelas (Makkhan Chor - teaching non-attachment to hoarding); lifting Mount Govardhan upon His little finger to protect villagers, cows, and nature from torrential storms, emphasizing the worship and care of local ecology over fear; compassion for cows (Gopala) and wildlife; and defeating the tyrant King Kamsa.",
                "sw": "Exploring the eighth Avatar of Lord Vishnu: The birth of Lord Krishna in Mathura and upbringing in Gokul and Vrindavan; loving childhood Leelas (Makkhan Chor - teaching non-attachment to hoarding); lifting Mount Govardhan upon His little finger to protect villagers, cows, and nature from torrential storms, emphasizing the worship and care of local ecology over fear; compassion for cows (Gopala) and wildlife; and defeating the tyrant King Kamsa."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u4-m1",
                  "subStrandId": "substrand-g5-hre-u4",
                  "order": 1,
                  "title": {
                    "en": "Gokul Leelas and Childlike Purity Quest",
                    "sw": "Gokul Leelas and Childlike Purity Quest"
                  },
                  "description": {
                    "en": "Join young Krishna in pastoral Gokul, discover the deeper lesson behind the butter thief, and look into the cosmic universe within Yashoda's child!",
                    "sw": "Gokul Leelas and Childlike Purity Quest"
                  },
                  "storyContext": {
                    "en": "Join young Krishna in pastoral Gokul, discover the deeper lesson behind the butter thief, and look into the cosmic universe within Yashoda's child!",
                    "sw": "Gokul Leelas and Childlike Purity Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-krishna-leela",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u4-m2",
                  "subStrandId": "substrand-g5-hre-u4",
                  "order": 2,
                  "title": {
                    "en": "Govardhan Ecology and Gopala Guardian Quest",
                    "sw": "Govardhan Ecology and Gopala Guardian Quest"
                  },
                  "description": {
                    "en": "Lift Mount Govardhan with young Krishna, humble the stormy pride of Indra, and champion the ecological reverence of forests, waters, and cattle!",
                    "sw": "Govardhan Ecology and Gopala Guardian Quest"
                  },
                  "storyContext": {
                    "en": "Lift Mount Govardhan with young Krishna, humble the stormy pride of Indra, and champion the ecological reverence of forests, waters, and cattle!",
                    "sw": "Govardhan Ecology and Gopala Guardian Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-govardhan-protector",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-hre-scriptures",
          "subjectId": "la-hre-g5",
          "code": "HRE-G5-STR-02",
          "title": {
            "en": "Sacred Scriptures, Mantras and Prayers",
            "sw": "Maandiko Matakatifu, Mantra na Sala"
          },
          "description": {
            "en": "The four Vedas, Upanishads, sacred epics (Ramayana & Mahabharata), and sacred chants including Gayatri Mantra and Shanti Mantra.",
            "sw": "Maandiko Matakatifu, Mantra na Sala"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-hre-u5",
              "strandId": "strand-g5-hre-scriptures",
              "code": "HRE-G5-STR-02-SS1",
              "title": {
                "en": "The Sacred Scriptures: The Four Vedas and Philosophical Wisdom of the Upanishads",
                "sw": "The Sacred Scriptures: The Four Vedas and Philosophical Wisdom of the Upanishads"
              },
              "description": {
                "en": "Exploring the eternal scriptural foundation of Sanatana Dharma: The classification of scriptures into Shruti (revealed divine wisdom heard by ancient Rishis) and Smriti (remembered traditions and epics); the Four Vedas: Rigveda (hymns of praise to cosmic forces and creation), Samaveda (sacred melodies and musical chants), Yajurveda (rituals, prayers, and prose mantras), and Atharvaveda (practical sciences, medicine/Ayurveda, and everyday living); and the profound philosophical insights of the Upanishads (dialogues exploring Brahman the Ultimate Reality, Atman the individual soul, and their oneness).",
                "sw": "Exploring the eternal scriptural foundation of Sanatana Dharma: The classification of scriptures into Shruti (revealed divine wisdom heard by ancient Rishis) and Smriti (remembered traditions and epics); the Four Vedas: Rigveda (hymns of praise to cosmic forces and creation), Samaveda (sacred melodies and musical chants), Yajurveda (rituals, prayers, and prose mantras), and Atharvaveda (practical sciences, medicine/Ayurveda, and everyday living); and the profound philosophical insights of the Upanishads (dialogues exploring Brahman the Ultimate Reality, Atman the individual soul, and their oneness)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u5-m1",
                  "subStrandId": "substrand-g5-hre-u5",
                  "order": 1,
                  "title": {
                    "en": "Vedic Wisdom and Cosmic Hymns Quest",
                    "sw": "Vedic Wisdom and Cosmic Hymns Quest"
                  },
                  "description": {
                    "en": "Explore the eternal wisdom of the Four Vedas—Rigveda, Samaveda, Yajurveda, and Atharvaveda—and understand how ancient oral chanting preserved sacred knowledge!",
                    "sw": "Vedic Wisdom and Cosmic Hymns Quest"
                  },
                  "storyContext": {
                    "en": "Explore the eternal wisdom of the Four Vedas—Rigveda, Samaveda, Yajurveda, and Atharvaveda—and understand how ancient oral chanting preserved sacred knowledge!",
                    "sw": "Vedic Wisdom and Cosmic Hymns Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-vedic-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u5-m2",
                  "subStrandId": "substrand-g5-hre-u5",
                  "order": 2,
                  "title": {
                    "en": "Upanishadic Seekers of Truth Quest",
                    "sw": "Upanishadic Seekers of Truth Quest"
                  },
                  "description": {
                    "en": "Sit beside ancient sages in the Upanishads, explore the profound dialogue between Nachiketa and Yama, and discover the divine Atman within your own heart!",
                    "sw": "Upanishadic Seekers of Truth Quest"
                  },
                  "storyContext": {
                    "en": "Sit beside ancient sages in the Upanishads, explore the profound dialogue between Nachiketa and Yama, and discover the divine Atman within your own heart!",
                    "sw": "Upanishadic Seekers of Truth Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-upanishad-seeker",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-hre-u6",
              "strandId": "strand-g5-hre-scriptures",
              "code": "HRE-G5-STR-02-SS2",
              "title": {
                "en": "Sacred Mantras: Divine Vibrations of Aum, Gayatri, and Shanti Mantras",
                "sw": "Sacred Mantras: Divine Vibrations of Aum, Gayatri, and Shanti Mantras"
              },
              "description": {
                "en": "Investigating the spiritual science of sacred sound (Nada Brahma): The cosmic primordial sound \"Aum\" (Om) representing creation, preservation, and transformation across three states of consciousness (waking, dreaming, deep sleep); the universally revered Gayatri Mantra from the Rigveda (3:62:10) invoking Savitur (the divine sun) to illuminate human intellect with wisdom; the Shanti Mantras invoking universal peace for the heavens, earth, waters, and vegetation; and the practical benefits of daily mantra chanting for focus and calm.",
                "sw": "Investigating the spiritual science of sacred sound (Nada Brahma): The cosmic primordial sound \"Aum\" (Om) representing creation, preservation, and transformation across three states of consciousness (waking, dreaming, deep sleep); the universally revered Gayatri Mantra from the Rigveda (3:62:10) invoking Savitur (the divine sun) to illuminate human intellect with wisdom; the Shanti Mantras invoking universal peace for the heavens, earth, waters, and vegetation; and the practical benefits of daily mantra chanting for focus and calm."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u6-m1",
                  "subStrandId": "substrand-g5-hre-u6",
                  "order": 1,
                  "title": {
                    "en": "Aum Vibration and Gayatri Radiance Quest",
                    "sw": "Aum Vibration and Gayatri Radiance Quest"
                  },
                  "description": {
                    "en": "Master the cosmic resonance of Aum across the three states of consciousness, and chant the Gayatri Mantra to illuminate your intellect with clarity and wisdom!",
                    "sw": "Aum Vibration and Gayatri Radiance Quest"
                  },
                  "storyContext": {
                    "en": "Master the cosmic resonance of Aum across the three states of consciousness, and chant the Gayatri Mantra to illuminate your intellect with clarity and wisdom!",
                    "sw": "Aum Vibration and Gayatri Radiance Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-gayatri-light",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u6-m2",
                  "subStrandId": "substrand-g5-hre-u6",
                  "order": 2,
                  "title": {
                    "en": "Chants of Universal Peace (Shanti) Trial",
                    "sw": "Chants of Universal Peace (Shanti) Trial"
                  },
                  "description": {
                    "en": "Chant for peace across the three realms of existence, send vibrations of harmony to rivers and forests, and cultivate deep inner serenity for school and life!",
                    "sw": "Chants of Universal Peace (Shanti) Trial"
                  },
                  "storyContext": {
                    "en": "Chant for peace across the three realms of existence, send vibrations of harmony to rivers and forests, and cultivate deep inner serenity for school and life!",
                    "sw": "Chants of Universal Peace (Shanti) Trial"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-shanti-peace",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-hre-virtues",
          "subjectId": "la-hre-g5",
          "code": "HRE-G5-STR-03",
          "title": {
            "en": "Sadachar (Virtues), Pancha Mahayajna and Family Devotion",
            "sw": "Maadili (Sadachar), Wajibu wa Kila Siku na Heshima ya Familia"
          },
          "description": {
            "en": "Core moral virtues (Satya, Ahimsa, Asteya, Brahmacharya, Aparigraha), the five daily duties (Pancha Mahayajna), filial piety, and community Sewa.",
            "sw": "Maadili (Sadachar), Wajibu wa Kila Siku na Heshima ya Familia"
          },
          "icon": "heart",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-hre-u7",
              "strandId": "strand-g5-hre-virtues",
              "code": "HRE-G5-STR-03-SS1",
              "title": {
                "en": "Sadachar: The Five Yamas (Moral Restraints for Character Building)",
                "sw": "Sadachar: The Five Yamas (Moral Restraints for Character Building)"
              },
              "description": {
                "en": "Cultivating noble moral character (Sadachar) through the Five Yamas from Patanjali's Yoga Sutras: 1) Satya (truthfulness in speech, action, and digital life; avoiding gossip and lies); 2) Ahimsa (non-violence in thought, word, and deed; gentle speech, opposing bullying, and compassion for all living beings); 3) Asteya (non-stealing; respecting others' property, ideas, and academic honesty); 4) Brahmacharya (purity of thought, focus, self-control, and channeling energy into studies); and 5) Aparigraha (non-possessiveness, freedom from greed, sharing resources, and simple living).",
                "sw": "Cultivating noble moral character (Sadachar) through the Five Yamas from Patanjali's Yoga Sutras: 1) Satya (truthfulness in speech, action, and digital life; avoiding gossip and lies); 2) Ahimsa (non-violence in thought, word, and deed; gentle speech, opposing bullying, and compassion for all living beings); 3) Asteya (non-stealing; respecting others' property, ideas, and academic honesty); 4) Brahmacharya (purity of thought, focus, self-control, and channeling energy into studies); and 5) Aparigraha (non-possessiveness, freedom from greed, sharing resources, and simple living)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u7-m1",
                  "subStrandId": "substrand-g5-hre-u7",
                  "order": 1,
                  "title": {
                    "en": "Pillars of Satya and Ahimsa Quest",
                    "sw": "Pillars of Satya and Ahimsa Quest"
                  },
                  "description": {
                    "en": "Master the supreme virtues of universal non-violence (Ahimsa Paramo Dharmah) and truthfulness (Satya), walking the path of moral courage charted by Mahatma Gandhi!",
                    "sw": "Pillars of Satya and Ahimsa Quest"
                  },
                  "storyContext": {
                    "en": "Master the supreme virtues of universal non-violence (Ahimsa Paramo Dharmah) and truthfulness (Satya), walking the path of moral courage charted by Mahatma Gandhi!",
                    "sw": "Pillars of Satya and Ahimsa Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-ahimsa-satya",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u7-m2",
                  "subStrandId": "substrand-g5-hre-u7",
                  "order": 2,
                  "title": {
                    "en": "Integrity of Asteya and Aparigraha Quest",
                    "sw": "Integrity of Asteya and Aparigraha Quest"
                  },
                  "description": {
                    "en": "Practice academic honesty through Asteya (non-stealing), channel mental focus with Brahmacharya, and embrace contentment and simple living through Aparigraha!",
                    "sw": "Integrity of Asteya and Aparigraha Quest"
                  },
                  "storyContext": {
                    "en": "Practice academic honesty through Asteya (non-stealing), channel mental focus with Brahmacharya, and embrace contentment and simple living through Aparigraha!",
                    "sw": "Integrity of Asteya and Aparigraha Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-asteya-integrity",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-hre-u8",
              "strandId": "strand-g5-hre-virtues",
              "code": "HRE-G5-STR-03-SS2",
              "title": {
                "en": "Pancha Mahayajna: The Five Daily Sacred Duties of Gratitude and Interconnection",
                "sw": "Pancha Mahayajna: The Five Daily Sacred Duties of Gratitude and Interconnection"
              },
              "description": {
                "en": "Exploring the five foundational daily duties (Pancha Mahayajna) through which a Hindu expresses gratitude to the cosmos and lives selflessly: 1) Deva Yajna (gratitude to the Divine and cosmic forces through prayer, offering, and reverence for nature); 2) Rishi / Brahma Yajna (gratitude to ancient sages, teachers, and knowledge through daily study and learning); 3) Pitru Yajna (gratitude and respectful service to parents, elders, and ancestors); 4) Manushya / Nri Yajna (gratitude and service to fellow human beings through hospitality, feeding guests, and helping the poor); and 5) Bhuta Yajna (gratitude and compassion toward animals, birds, insects, and plant life by feeding them and protecting habitats).",
                "sw": "Exploring the five foundational daily duties (Pancha Mahayajna) through which a Hindu expresses gratitude to the cosmos and lives selflessly: 1) Deva Yajna (gratitude to the Divine and cosmic forces through prayer, offering, and reverence for nature); 2) Rishi / Brahma Yajna (gratitude to ancient sages, teachers, and knowledge through daily study and learning); 3) Pitru Yajna (gratitude and respectful service to parents, elders, and ancestors); 4) Manushya / Nri Yajna (gratitude and service to fellow human beings through hospitality, feeding guests, and helping the poor); and 5) Bhuta Yajna (gratitude and compassion toward animals, birds, insects, and plant life by feeding them and protecting habitats)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u8-m1",
                  "subStrandId": "substrand-g5-hre-u8",
                  "order": 1,
                  "title": {
                    "en": "Deva and Rishi Sacred Gratitude Quest",
                    "sw": "Deva and Rishi Sacred Gratitude Quest"
                  },
                  "description": {
                    "en": "Repay the cosmic debt of gratitude through Deva Yajna to the Divine, and honor ancient sages and teachers through daily study in Rishi Yajna!",
                    "sw": "Deva and Rishi Sacred Gratitude Quest"
                  },
                  "storyContext": {
                    "en": "Repay the cosmic debt of gratitude through Deva Yajna to the Divine, and honor ancient sages and teachers through daily study in Rishi Yajna!",
                    "sw": "Deva and Rishi Sacred Gratitude Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-deva-rishi",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u8-m2",
                  "subStrandId": "substrand-g5-hre-u8",
                  "order": 2,
                  "title": {
                    "en": "Pitru, Manushya and Bhuta Compassion Quest",
                    "sw": "Pitru, Manushya and Bhuta Compassion Quest"
                  },
                  "description": {
                    "en": "Honor parents with Pitru Yajna, serve humanity with warm hospitality in Manushya Yajna, and care for animals and plants in daily Bhuta Yajna!",
                    "sw": "Pitru, Manushya and Bhuta Compassion Quest"
                  },
                  "storyContext": {
                    "en": "Honor parents with Pitru Yajna, serve humanity with warm hospitality in Manushya Yajna, and care for animals and plants in daily Bhuta Yajna!",
                    "sw": "Pitru, Manushya and Bhuta Compassion Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-universal-compassion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-hre-u9",
              "strandId": "strand-g5-hre-virtues",
              "code": "HRE-G5-STR-03-SS3",
              "title": {
                "en": "Family Devotion, Guru Vandana, and Sewa (Selfless Community Service)",
                "sw": "Family Devotion, Guru Vandana, and Sewa (Selfless Community Service)"
              },
              "description": {
                "en": "Exploring family values, spiritual mentorship, and selfless community action: The sacred bond of family unity and reverence for parents and grandparents (Kula Dharma); Guru Vandana (expressing deep reverence to spiritual and academic mentors); the principle of Sewa (selfless service without expectation of reward / Nishkama Karma); various forms of Sewa: Tan (physical service), Man (mental/emotional comfort and prayer), and Dhan (charitable sharing of financial resources); and the inspiring history of Hindu community Sewa in Kenya (founding hospitals, schools, famine relief, eye clinics, and tree nurseries).",
                "sw": "Exploring family values, spiritual mentorship, and selfless community action: The sacred bond of family unity and reverence for parents and grandparents (Kula Dharma); Guru Vandana (expressing deep reverence to spiritual and academic mentors); the principle of Sewa (selfless service without expectation of reward / Nishkama Karma); various forms of Sewa: Tan (physical service), Man (mental/emotional comfort and prayer), and Dhan (charitable sharing of financial resources); and the inspiring history of Hindu community Sewa in Kenya (founding hospitals, schools, famine relief, eye clinics, and tree nurseries)."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u9-m1",
                  "subStrandId": "substrand-g5-hre-u9",
                  "order": 1,
                  "title": {
                    "en": "Kula Dharma and Guru Vandana Quest",
                    "sw": "Kula Dharma and Guru Vandana Quest"
                  },
                  "description": {
                    "en": "Honor family unity and seek elders' blessings through Charan Sparsh, and pay heartfelt tribute to teachers who dispel ignorance through Guru Vandana!",
                    "sw": "Kula Dharma and Guru Vandana Quest"
                  },
                  "storyContext": {
                    "en": "Honor family unity and seek elders' blessings through Charan Sparsh, and pay heartfelt tribute to teachers who dispel ignorance through Guru Vandana!",
                    "sw": "Kula Dharma and Guru Vandana Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-kula-dharma",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u9-m2",
                  "subStrandId": "substrand-g5-hre-u9",
                  "order": 2,
                  "title": {
                    "en": "Champions of Kenyan Community Sewa Quest",
                    "sw": "Champions of Kenyan Community Sewa Quest"
                  },
                  "description": {
                    "en": "Put selfless service into action through Tan, Man, and Dhan, and trace the inspiring humanitarian legacy of Hindu medical and relief Sewa across Kenya!",
                    "sw": "Champions of Kenyan Community Sewa Quest"
                  },
                  "storyContext": {
                    "en": "Put selfless service into action through Tan, Man, and Dhan, and trace the inspiring humanitarian legacy of Hindu medical and relief Sewa across Kenya!",
                    "sw": "Champions of Kenyan Community Sewa Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-sewa-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-hre-festivals",
          "subjectId": "la-hre-g5",
          "code": "HRE-G5-STR-04",
          "title": {
            "en": "Sacred Festivals and Kenyan Community Harmony",
            "sw": "Sherehe Takatifu na Umoja wa Jamii nchini Kenya"
          },
          "description": {
            "en": "Joyful celebrations of Navratri, Janmashtami, Maha Shivratri, Guru Purnima, and Hindu charitable contributions to education, health, and national unity in Kenya.",
            "sw": "Sherehe Takatifu na Umoja wa Jamii nchini Kenya"
          },
          "icon": "sun",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-hre-u10",
              "strandId": "strand-g5-hre-festivals",
              "code": "HRE-G5-STR-04-SS1",
              "title": {
                "en": "Sacred Festivals, Cultural Heritage, and National Coexistence in Kenya",
                "sw": "Sacred Festivals, Cultural Heritage, and National Coexistence in Kenya"
              },
              "description": {
                "en": "Celebrating major Hindu festivals and active participation in Kenyan nation-building: 1) Navratri (celebrating nine nights of divine feminine energy / Shakti, triumph of righteousness over Mahishasura, and joyful Garba/Dandiya folk dances); 2) Maha Shivratri (the night of Lord Shiva: meditation, fasting, self-discipline, and conquering negative impulses); 3) Guru Purnima (honoring Sage Vyasa and all educators who dispel ignorance); and 4) Peaceful coexistence, interfaith collaboration with Christian, Muslim, and indigenous Kenyan citizens, environmental stewardship, and anti-corruption integrity in nation-building.",
                "sw": "Celebrating major Hindu festivals and active participation in Kenyan nation-building: 1) Navratri (celebrating nine nights of divine feminine energy / Shakti, triumph of righteousness over Mahishasura, and joyful Garba/Dandiya folk dances); 2) Maha Shivratri (the night of Lord Shiva: meditation, fasting, self-discipline, and conquering negative impulses); 3) Guru Purnima (honoring Sage Vyasa and all educators who dispel ignorance); and 4) Peaceful coexistence, interfaith collaboration with Christian, Muslim, and indigenous Kenyan citizens, environmental stewardship, and anti-corruption integrity in nation-building."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-hre-u10-m1",
                  "subStrandId": "substrand-g5-hre-u10",
                  "order": 1,
                  "title": {
                    "en": "Festivals of Divine Radiance Quest",
                    "sw": "Festivals of Divine Radiance Quest"
                  },
                  "description": {
                    "en": "Celebrate the nine vibrant nights of Navratri Garba, experience the silent meditative peace of Maha Shivratri, and honor mentors on Guru Purnima!",
                    "sw": "Festivals of Divine Radiance Quest"
                  },
                  "storyContext": {
                    "en": "Celebrate the nine vibrant nights of Navratri Garba, experience the silent meditative peace of Maha Shivratri, and honor mentors on Guru Purnima!",
                    "sw": "Festivals of Divine Radiance Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-festival-radiance",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-hre-u10-m2",
                  "subStrandId": "substrand-g5-hre-u10",
                  "order": 2,
                  "title": {
                    "en": "National Coexistence and Kenyan Harmony Quest",
                    "sw": "National Coexistence and Kenyan Harmony Quest"
                  },
                  "description": {
                    "en": "Stand as a patriotic ambassador of interfaith harmony, plant trees for Kenya’s future, defeat corruption with integrity, and build a unified nation!",
                    "sw": "National Coexistence and Kenyan Harmony Quest"
                  },
                  "storyContext": {
                    "en": "Stand as a patriotic ambassador of interfaith harmony, plant trees for Kenya’s future, defeat corruption with integrity, and build a unified nation!",
                    "sw": "National Coexistence and Kenyan Harmony Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hre-kenya-patriot",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "la-kiswahili-g5",
      "gradeId": "grade-5",
      "code": "GRADE-5-KISW",
      "title": {
        "en": "Kiswahili",
        "sw": "Kiswahili Sanifu"
      },
      "description": {
        "en": "Kusikiliza na kuzungumza, kusoma kwa ufahamu, uandishi wa insha, sarufi ya ngeli, na matumizi fasaha ya Kiswahili.",
        "sw": "Mtaala wa Kiswahili Sanifu kwa Grade 5"
      },
      "icon": "Languages",
      "color": "#0D9488",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 10,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g5-kisw-kusikiliza",
          "subjectId": "la-kiswahili-g5",
          "code": "KISW-G5-STR-01",
          "title": {
            "en": "Kusikiliza na Kuzungumza",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Adabu za maamkizi, mazungumzo ya heshima kulingana na umri na muktadha, na usikilizaji makini wa hadithi na maelekezo.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-kisw-u1",
              "strandId": "strand-g5-kisw-kusikiliza",
              "code": "KISW-G5-STR-01-SS1",
              "title": {
                "en": "Maamkizi, Adabu za Kijamii na Ngeli ya U-I",
                "sw": "Maamkizi, Adabu za Kijamii na Ngeli ya U-I"
              },
              "description": {
                "en": "Kutambua maamkizi mbalimbali kulingana na wakati na umri (Sabalkheri, Masalkheri, Chei chei, Shikamoo); kuonyesha adabu za heshima mezani na hadharani; kuelewa ngeli ya U-I, nomino zake (mti/miti, mkate/mikate), na upatanisho sahihi wa kisarufi.",
                "sw": "Kutambua maamkizi mbalimbali kulingana na wakati na umri (Sabalkheri, Masalkheri, Chei chei, Shikamoo); kuonyesha adabu za heshima mezani na hadharani; kuelewa ngeli ya U-I, nomino zake (mti/miti, mkate/mikate), na upatanisho sahihi wa kisarufi."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u1-m1",
                  "subStrandId": "substrand-g5-kisw-u1",
                  "order": 1,
                  "title": {
                    "en": "Uwanja wa Maamkizi na Adabu za Mazungumzo",
                    "sw": "Uwanja wa Maamkizi na Adabu za Mazungumzo"
                  },
                  "description": {
                    "en": "Bobea katika maamkizi ya heshima kulingana na wakati na hadhi ya watu, na dhihirisha lugha ya staha katika jamii!",
                    "sw": "Uwanja wa Maamkizi na Adabu za Mazungumzo"
                  },
                  "storyContext": {
                    "en": "Bobea katika maamkizi ya heshima kulingana na wakati na hadhi ya watu, na dhihirisha lugha ya staha katika jamii!",
                    "sw": "Uwanja wa Maamkizi na Adabu za Mazungumzo"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-maamkizi-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u1-m2",
                  "subStrandId": "substrand-g5-kisw-u1",
                  "order": 2,
                  "title": {
                    "en": "Msako wa Ngeli ya U-I na Upatanisho wa Kisarufi",
                    "sw": "Msako wa Ngeli ya U-I na Upatanisho wa Kisarufi"
                  },
                  "description": {
                    "en": "Chambua nomino za miti na vitu, tambua upatanisho wa umoja (U-) na wingi (I-), na jenga sentensi fasaha za Kiswahili!",
                    "sw": "Msako wa Ngeli ya U-I na Upatanisho wa Kisarufi"
                  },
                  "storyContext": {
                    "en": "Chambua nomino za miti na vitu, tambua upatanisho wa umoja (U-) na wingi (I-), na jenga sentensi fasaha za Kiswahili!",
                    "sw": "Msako wa Ngeli ya U-I na Upatanisho wa Kisarufi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ngeli-u-i",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-kisw-kusoma",
          "subjectId": "la-kiswahili-g5",
          "code": "KISW-G5-STR-02",
          "title": {
            "en": "Kusoma na Kuelewa",
            "sw": "Kusoma na Ufahamu"
          },
          "description": {
            "en": "Kusoma makala, hadithi zenye mafunzo, ushairi wa watoto, vitendawili, na methali kwa ufasaha na utambuzi wa kina.",
            "sw": "Kusoma na Ufahamu"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-kisw-u6",
              "strandId": "strand-g5-kisw-kusoma",
              "code": "KISW-G5-STR-02-SS1",
              "title": {
                "en": "Wanyamapori Wetu, Misitu na Ngeli ya U-YA / U-ZI",
                "sw": "Wanyamapori Wetu, Misitu na Ngeli ya U-YA / U-ZI"
              },
              "description": {
                "en": "Kusoma taarifa kuhusu urithi wa wanyamapori wa Kenya (simba, ndovu, kifaru, chui, twiga), makinda yao, na huduma ya KWS; kuelewa umuhimu wa mbuga za kitaifa (Maasai Mara, Amboseli, Tsavo); kubainisha nomino za ngeli ya U-YA na U-ZI (ukuta/kuta, ufa/nyufa, wimbo/nyimbo, ua/maua) na upatanisho wake wa kisarufi.",
                "sw": "Kusoma taarifa kuhusu urithi wa wanyamapori wa Kenya (simba, ndovu, kifaru, chui, twiga), makinda yao, na huduma ya KWS; kuelewa umuhimu wa mbuga za kitaifa (Maasai Mara, Amboseli, Tsavo); kubainisha nomino za ngeli ya U-YA na U-ZI (ukuta/kuta, ufa/nyufa, wimbo/nyimbo, ua/maua) na upatanisho wake wa kisarufi."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u6-m1",
                  "subStrandId": "substrand-g5-kisw-u6",
                  "order": 1,
                  "title": {
                    "en": "Safari ya Hifadhi za Wanyamapori na Makinda Yao",
                    "sw": "Safari ya Hifadhi za Wanyamapori na Makinda Yao"
                  },
                  "description": {
                    "en": "Tambua wanyama wakubwa watano, jifunze majina sahihi ya watoto wa wanyama (shibli, ndama), na thamini kazi ya KWS!",
                    "sw": "Safari ya Hifadhi za Wanyamapori na Makinda Yao"
                  },
                  "storyContext": {
                    "en": "Tambua wanyama wakubwa watano, jifunze majina sahihi ya watoto wa wanyama (shibli, ndama), na thamini kazi ya KWS!",
                    "sw": "Safari ya Hifadhi za Wanyamapori na Makinda Yao"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-wanyamapori-mlinzi",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u6-m2",
                  "subStrandId": "substrand-g5-kisw-u6",
                  "order": 2,
                  "title": {
                    "en": "Ustadi wa Ngeli ya U-YA na U-ZI katika Sarufi",
                    "sw": "Ustadi wa Ngeli ya U-YA na U-ZI katika Sarufi"
                  },
                  "description": {
                    "en": "Pambanua nomino za ukuta/kuta, wimbo/nyimbo, ua/maua, na dhibiti upatanisho wa kisarufi katika sentensi!",
                    "sw": "Ustadi wa Ngeli ya U-YA na U-ZI katika Sarufi"
                  },
                  "storyContext": {
                    "en": "Pambanua nomino za ukuta/kuta, wimbo/nyimbo, ua/maua, na dhibiti upatanisho wa kisarufi katika sentensi!",
                    "sw": "Ustadi wa Ngeli ya U-YA na U-ZI katika Sarufi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ngeli-u-ya-zi",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-kisw-u8",
              "strandId": "strand-g5-kisw-kusoma",
              "code": "KISW-G5-STR-02-SS2",
              "title": {
                "en": "Ushairi, Fasihi Simulizi na Vinyume vya Maneno",
                "sw": "Ushairi, Fasihi Simulizi na Vinyume vya Maneno"
              },
              "description": {
                "en": "Kusoma na kuelewa mashairi ya watoto (ubeti, mshororo, vina, mizani); kutegua vitendawili na kueleza maana ya methali za kimaadili; kubainisha vinyume vya nomino, vivumishi, na vitendo (inuka/keti, fungua/funga, mrefu/mfupi, rafiki/adui, cheka/lia) katika matini mbalimbali.",
                "sw": "Kusoma na kuelewa mashairi ya watoto (ubeti, mshororo, vina, mizani); kutegua vitendawili na kueleza maana ya methali za kimaadili; kubainisha vinyume vya nomino, vivumishi, na vitendo (inuka/keti, fungua/funga, mrefu/mfupi, rafiki/adui, cheka/lia) katika matini mbalimbali."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u8-m1",
                  "subStrandId": "substrand-g5-kisw-u8",
                  "order": 1,
                  "title": {
                    "en": "Washairi Chipukizi na Wategua Vitendawili",
                    "sw": "Washairi Chipukizi na Wategua Vitendawili"
                  },
                  "description": {
                    "en": "Chambua beti, mishororo, vina na mizani katika ushairi; tegua vitendawili vya hekima; na dhihirisha mafunzo ya methali!",
                    "sw": "Washairi Chipukizi na Wategua Vitendawili"
                  },
                  "storyContext": {
                    "en": "Chambua beti, mishororo, vina na mizani katika ushairi; tegua vitendawili vya hekima; na dhihirisha mafunzo ya methali!",
                    "sw": "Washairi Chipukizi na Wategua Vitendawili"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ushairi-fasihi",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u8-m2",
                  "subStrandId": "substrand-g5-kisw-u8",
                  "order": 2,
                  "title": {
                    "en": "Ulimwengu wa Vinyume vya Maneno na Sarufi",
                    "sw": "Ulimwengu wa Vinyume vya Maneno na Sarufi"
                  },
                  "description": {
                    "en": "Bainisha vinyume vya vitendo (inuka/keti, funga/fungua) na vinyume vya sifa na nomino ili kutajirisha msamiati wako!",
                    "sw": "Ulimwengu wa Vinyume vya Maneno na Sarufi"
                  },
                  "storyContext": {
                    "en": "Bainisha vinyume vya vitendo (inuka/keti, funga/fungua) na vinyume vya sifa na nomino ili kutajirisha msamiati wako!",
                    "sw": "Ulimwengu wa Vinyume vya Maneno na Sarufi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-vinyume-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-kisw-kuandika",
          "subjectId": "la-kiswahili-g5",
          "code": "KISW-G5-STR-03",
          "title": {
            "en": "Kuandika",
            "sw": "Kuandika"
          },
          "description": {
            "en": "Mwandiko nadhifu wa mtiririko, uakifishaji sahihi, insha za maelezo, na muundo wa barua ya kirafiki.",
            "sw": "Kuandika"
          },
          "icon": "edit-3",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-kisw-u10",
              "strandId": "strand-g5-kisw-kuandika",
              "code": "KISW-G5-STR-03-SS1",
              "title": {
                "en": "Haki za Mtoto, Uongozi na Uandishi wa Barua ya Kirafiki",
                "sw": "Haki za Mtoto, Uongozi na Uandishi wa Barua ya Kirafiki"
              },
              "description": {
                "en": "Kutambua haki za msingi za mtoto (elimu, afya, ulinzi dhidi ya dhuluma, kutobaguliwa) na wajibu wake kulingana na Sheria ya Watoto ya Kenya; kuelewa sifa za kiongozi mwadilifu; kutumia alama za uakifishaji (kikomo, koma, alama ya kuuliza, alama ya hisi); na kujifunza muundo kamili wa barua ya kirafiki (anwani, tarehe, maamkizi, mwili wa barua, na hitimisho).",
                "sw": "Kutambua haki za msingi za mtoto (elimu, afya, ulinzi dhidi ya dhuluma, kutobaguliwa) na wajibu wake kulingana na Sheria ya Watoto ya Kenya; kuelewa sifa za kiongozi mwadilifu; kutumia alama za uakifishaji (kikomo, koma, alama ya kuuliza, alama ya hisi); na kujifunza muundo kamili wa barua ya kirafiki (anwani, tarehe, maamkizi, mwili wa barua, na hitimisho)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u10-m1",
                  "subStrandId": "substrand-g5-kisw-u10",
                  "order": 1,
                  "title": {
                    "en": "Watetezi wa Haki za Watoto na Uongozi Bora",
                    "sw": "Watetezi wa Haki za Watoto na Uongozi Bora"
                  },
                  "description": {
                    "en": "Tetea haki za watoto chini ya Katiba ya Kenya, kamilisha wajibu wako shuleni na nyumbani, na dhihirisha uadilifu wa uongozi!",
                    "sw": "Watetezi wa Haki za Watoto na Uongozi Bora"
                  },
                  "storyContext": {
                    "en": "Tetea haki za watoto chini ya Katiba ya Kenya, kamilisha wajibu wako shuleni na nyumbani, na dhihirisha uadilifu wa uongozi!",
                    "sw": "Watetezi wa Haki za Watoto na Uongozi Bora"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-haki-watoto",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u10-m2",
                  "subStrandId": "substrand-g5-kisw-u10",
                  "order": 2,
                  "title": {
                    "en": "Waandishi Mahiri wa Barua ya Kirafiki na Uakifishaji",
                    "sw": "Waandishi Mahiri wa Barua ya Kirafiki na Uakifishaji"
                  },
                  "description": {
                    "en": "Dhibiti uakifishaji sahihi (koma, kikomo, hisi), pangilia anwani na muundo wa barua ya kirafiki, na kamilisha safari ya Gredi ya 5!",
                    "sw": "Waandishi Mahiri wa Barua ya Kirafiki na Uakifishaji"
                  },
                  "storyContext": {
                    "en": "Dhibiti uakifishaji sahihi (koma, kikomo, hisi), pangilia anwani na muundo wa barua ya kirafiki, na kamilisha safari ya Gredi ya 5!",
                    "sw": "Waandishi Mahiri wa Barua ya Kirafiki na Uakifishaji"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-barua-kirafiki",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g5-kisw-sarufi",
          "subjectId": "la-kiswahili-g5",
          "code": "KISW-G5-STR-04",
          "title": {
            "en": "Sarufi na Matumizi ya Lugha",
            "sw": "Sarufi"
          },
          "description": {
            "en": "Ngeli za nomino (U-I, YA-YA, I-ZI, U-YA), nyakati na hali, vivumishi, kauli za vitenzi, na vinyume vya maneno.",
            "sw": "Sarufi"
          },
          "icon": "bookmark",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g5-kisw-u2",
              "strandId": "strand-g5-kisw-sarufi",
              "code": "KISW-G5-STR-04-SS1",
              "title": {
                "en": "Lishe Bora, Usafi wa Mazingira na Ngeli ya YA-YA / Vihusishi",
                "sw": "Lishe Bora, Usafi wa Mazingira na Ngeli ya YA-YA / Vihusishi"
              },
              "description": {
                "en": "Kusoma na kuelewa umuhimu wa lishe bora na usafi wa mazingira; kutambua msamiati wa vyakula na afya; kubainisha nomino za ngeli ya YA-YA (maji, maziwa, mafuta, marashi) na matumizi ya vihusishi vya mahali na nafasi (ndani ya, nje ya, kando ya, juu ya).",
                "sw": "Kusoma na kuelewa umuhimu wa lishe bora na usafi wa mazingira; kutambua msamiati wa vyakula na afya; kubainisha nomino za ngeli ya YA-YA (maji, maziwa, mafuta, marashi) na matumizi ya vihusishi vya mahali na nafasi (ndani ya, nje ya, kando ya, juu ya)."
              },
              "order": 1,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u2-m1",
                  "subStrandId": "substrand-g5-kisw-u2",
                  "order": 1,
                  "title": {
                    "en": "Mabingwa wa Lishe Bora na Mazingira Safi",
                    "sw": "Mabingwa wa Lishe Bora na Mazingira Safi"
                  },
                  "description": {
                    "en": "Tambua makundi matatu ya mlo kamili, tekeleza kanuni za usafi wa kibinafsi na mazingira, na jikinge na magonjwa!",
                    "sw": "Mabingwa wa Lishe Bora na Mazingira Safi"
                  },
                  "storyContext": {
                    "en": "Tambua makundi matatu ya mlo kamili, tekeleza kanuni za usafi wa kibinafsi na mazingira, na jikinge na magonjwa!",
                    "sw": "Mabingwa wa Lishe Bora na Mazingira Safi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-lishe-bora",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u2-m2",
                  "subStrandId": "substrand-g5-kisw-u2",
                  "order": 2,
                  "title": {
                    "en": "Umahiri wa Ngeli ya YA-YA na Vihusishi vya Mahali",
                    "sw": "Umahiri wa Ngeli ya YA-YA na Vihusishi vya Mahali"
                  },
                  "description": {
                    "en": "Tumia nomino za majimaji katika ngeli ya YA-YA, na pangilia vihusishi vya mahali kwa ustadi na umakinifu!",
                    "sw": "Umahiri wa Ngeli ya YA-YA na Vihusishi vya Mahali"
                  },
                  "storyContext": {
                    "en": "Tumia nomino za majimaji katika ngeli ya YA-YA, na pangilia vihusishi vya mahali kwa ustadi na umakinifu!",
                    "sw": "Umahiri wa Ngeli ya YA-YA na Vihusishi vya Mahali"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ngeli-ya-ya",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-kisw-u3",
              "strandId": "strand-g5-kisw-sarufi",
              "code": "KISW-G5-STR-04-SS2",
              "title": {
                "en": "Shule Yetu, Masomo na Teknolojia ya Kidijitali (Ngeli ya I-ZI)",
                "sw": "Shule Yetu, Masomo na Teknolojia ya Kidijitali (Ngeli ya I-ZI)"
              },
              "description": {
                "en": "Kutambua msamiati wa vifaa vya kidijitali shuleni (tarakilishi, kishikwambi, mtandao, projekta); kuzingatia usalama na maadili mtandaoni; kubainisha nomino za ngeli ya I-ZI (kalamu/kalamu, simu/simu, nyumba/nyumba) na upatanisho wa kisarufi wa I- (umoja) na ZI- (wingi).",
                "sw": "Kutambua msamiati wa vifaa vya kidijitali shuleni (tarakilishi, kishikwambi, mtandao, projekta); kuzingatia usalama na maadili mtandaoni; kubainisha nomino za ngeli ya I-ZI (kalamu/kalamu, simu/simu, nyumba/nyumba) na upatanisho wa kisarufi wa I- (umoja) na ZI- (wingi)."
              },
              "order": 2,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u3-m1",
                  "subStrandId": "substrand-g5-kisw-u3",
                  "order": 1,
                  "title": {
                    "en": "Mabingwa wa Teknolojia na Maadili Mtandaoni",
                    "sw": "Mabingwa wa Teknolojia na Maadili Mtandaoni"
                  },
                  "description": {
                    "en": "Bobea katika msamiati wa vifaa vya kidijitali, tumia tarakilishi na vishikwambi kwa usalama, na dhihirisha maadili ya mawasiliano!",
                    "sw": "Mabingwa wa Teknolojia na Maadili Mtandaoni"
                  },
                  "storyContext": {
                    "en": "Bobea katika msamiati wa vifaa vya kidijitali, tumia tarakilishi na vishikwambi kwa usalama, na dhihirisha maadili ya mawasiliano!",
                    "sw": "Mabingwa wa Teknolojia na Maadili Mtandaoni"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-dijitali-shujaa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u3-m2",
                  "subStrandId": "substrand-g5-kisw-u3",
                  "order": 2,
                  "title": {
                    "en": "Umahiri wa Ngeli ya I-ZI na Upatanisho wa Vifaa",
                    "sw": "Umahiri wa Ngeli ya I-ZI na Upatanisho wa Vifaa"
                  },
                  "description": {
                    "en": "Tambua sifa za ngeli ya I-ZI, pambanua umoja (I-) na wingi (ZI-), na thibitisha usahihi wa sentensi za Kiswahili Sanifu!",
                    "sw": "Umahiri wa Ngeli ya I-ZI na Upatanisho wa Vifaa"
                  },
                  "storyContext": {
                    "en": "Tambua sifa za ngeli ya I-ZI, pambanua umoja (I-) na wingi (ZI-), na thibitisha usahihi wa sentensi za Kiswahili Sanifu!",
                    "sw": "Umahiri wa Ngeli ya I-ZI na Upatanisho wa Vifaa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ngeli-i-zi",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-kisw-u4",
              "strandId": "strand-g5-kisw-sarufi",
              "code": "KISW-G5-STR-04-SS3",
              "title": {
                "en": "Kilimo cha Kisasa, Uhifadhi wa Udongo na Hali ya Mazoea (-hu-)",
                "sw": "Kilimo cha Kisasa, Uhifadhi wa Udongo na Hali ya Mazoea (-hu-)"
              },
              "description": {
                "en": "Kusoma kuhusu mbinu za kilimo bora nchini Kenya (umwagiliaji, samadi, upandaji miti ya matunda); kuelewa zana za kilimo; kubainisha matumizi ya hali ya mazoea kwa kiambishi \"hu-\" (mkulima hulima, mimea hustawi) na kuitumia katika sentensi zenye mtiririko sahihi.",
                "sw": "Kusoma kuhusu mbinu za kilimo bora nchini Kenya (umwagiliaji, samadi, upandaji miti ya matunda); kuelewa zana za kilimo; kubainisha matumizi ya hali ya mazoea kwa kiambishi \"hu-\" (mkulima hulima, mimea hustawi) na kuitumia katika sentensi zenye mtiririko sahihi."
              },
              "order": 3,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u4-m1",
                  "subStrandId": "substrand-g5-kisw-u4",
                  "order": 1,
                  "title": {
                    "en": "Mashujaa wa Kilimo cha Kisasa na Uhifadhi wa Ardhi",
                    "sw": "Mashujaa wa Kilimo cha Kisasa na Uhifadhi wa Ardhi"
                  },
                  "description": {
                    "en": "Tambua zana sahihi za kilimo, eleza manufaa ya unyunyiziaji wa matone na samadi, na linda ardhi dhidi ya mmomonyoko!",
                    "sw": "Mashujaa wa Kilimo cha Kisasa na Uhifadhi wa Ardhi"
                  },
                  "storyContext": {
                    "en": "Tambua zana sahihi za kilimo, eleza manufaa ya unyunyiziaji wa matone na samadi, na linda ardhi dhidi ya mmomonyoko!",
                    "sw": "Mashujaa wa Kilimo cha Kisasa na Uhifadhi wa Ardhi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kilimo-bora",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u4-m2",
                  "subStrandId": "substrand-g5-kisw-u4",
                  "order": 2,
                  "title": {
                    "en": "Ustadi wa Hali ya Mazoea na Kiambishi \"hu-\"",
                    "sw": "Ustadi wa Hali ya Mazoea na Kiambishi \"hu-\""
                  },
                  "description": {
                    "en": "Jifunze kueleza desturi na kanuni za maumbile ukitumia hali ya mazoea, na jenga sentensi sahihi zisizo na kasoro!",
                    "sw": "Ustadi wa Hali ya Mazoea na Kiambishi \"hu-\""
                  },
                  "storyContext": {
                    "en": "Jifunze kueleza desturi na kanuni za maumbile ukitumia hali ya mazoea, na jenga sentensi sahihi zisizo na kasoro!",
                    "sw": "Ustadi wa Hali ya Mazoea na Kiambishi \"hu-\""
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-hali-ya-mazoea",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-kisw-u5",
              "strandId": "strand-g5-kisw-sarufi",
              "code": "KISW-G5-STR-04-SS4",
              "title": {
                "en": "Usalama Barabarani na Vivumishi Visivyobadilika",
                "sw": "Usalama Barabarani na Vivumishi Visivyobadilika"
              },
              "description": {
                "en": "Kusoma kuhusu kanuni za usalama barabarani na alama za trafiki nchini Kenya; kutambua msamiati wa usafiri (kivukio cha watembea kwa miguu, taa za trafiki, matatu, feri, gari-moshi); kubainisha vivumishi vya sifa (-zuri, -baya, -refu) na vivumishi visivyobadilika (safi, bora, ghali, tele, duni, kamili) katika sentensi fasaha.",
                "sw": "Kusoma kuhusu kanuni za usalama barabarani na alama za trafiki nchini Kenya; kutambua msamiati wa usafiri (kivukio cha watembea kwa miguu, taa za trafiki, matatu, feri, gari-moshi); kubainisha vivumishi vya sifa (-zuri, -baya, -refu) na vivumishi visivyobadilika (safi, bora, ghali, tele, duni, kamili) katika sentensi fasaha."
              },
              "order": 4,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u5-m1",
                  "subStrandId": "substrand-g5-kisw-u5",
                  "order": 1,
                  "title": {
                    "en": "Walinzi wa Usalama Barabarani na Sheria za Trafiki",
                    "sw": "Walinzi wa Usalama Barabarani na Sheria za Trafiki"
                  },
                  "description": {
                    "en": "Tambua alama za barabarani, zingatia taa za trafiki na vivukio vya pundamilia, na dhibitisha usalama wa jamii kote Kenya!",
                    "sw": "Walinzi wa Usalama Barabarani na Sheria za Trafiki"
                  },
                  "storyContext": {
                    "en": "Tambua alama za barabarani, zingatia taa za trafiki na vivukio vya pundamilia, na dhibitisha usalama wa jamii kote Kenya!",
                    "sw": "Walinzi wa Usalama Barabarani na Sheria za Trafiki"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-usalama-barabarani",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u5-m2",
                  "subStrandId": "substrand-g5-kisw-u5",
                  "order": 2,
                  "title": {
                    "en": "Umahiri wa Vivumishi Visivyobadilika na vya Sifa",
                    "sw": "Umahiri wa Vivumishi Visivyobadilika na vya Sifa"
                  },
                  "description": {
                    "en": "Chambua vivumishi visivyobadilika (safi, bora, ghali, tele) na vivumishi asilia vya sifa, na unda sentensi sanifu!",
                    "sw": "Umahiri wa Vivumishi Visivyobadilika na vya Sifa"
                  },
                  "storyContext": {
                    "en": "Chambua vivumishi visivyobadilika (safi, bora, ghali, tele) na vivumishi asilia vya sifa, na unda sentensi sanifu!",
                    "sw": "Umahiri wa Vivumishi Visivyobadilika na vya Sifa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-vivumishi-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-kisw-u7",
              "strandId": "strand-g5-kisw-sarufi",
              "code": "KISW-G5-STR-04-SS5",
              "title": {
                "en": "Sanaa za Kiasili, Utamaduni Wetu na Kauli za Vitenzi",
                "sw": "Sanaa za Kiasili, Utamaduni Wetu na Kauli za Vitenzi"
              },
              "description": {
                "en": "Kuthamini utamaduni na sanaa za jamii za Kenya (vyungu, vikapu, mikuki, shanga, leso, kikoi); kutambua sherehe za kitamaduni na maonyesho ya Bomas of Kenya; kubainisha kauli za vitenzi: Kutenda, Kutendea (-ia/-ea), na Kutendewa (-iwa/-ewa) na kuzitumia katika sentensi zenye upatanisho sahihi.",
                "sw": "Kuthamini utamaduni na sanaa za jamii za Kenya (vyungu, vikapu, mikuki, shanga, leso, kikoi); kutambua sherehe za kitamaduni na maonyesho ya Bomas of Kenya; kubainisha kauli za vitenzi: Kutenda, Kutendea (-ia/-ea), na Kutendewa (-iwa/-ewa) na kuzitumia katika sentensi zenye upatanisho sahihi."
              },
              "order": 5,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u7-m1",
                  "subStrandId": "substrand-g5-kisw-u7",
                  "order": 1,
                  "title": {
                    "en": "Mabingwa wa Utamaduni na Sanaa za Kiasili",
                    "sw": "Mabingwa wa Utamaduni na Sanaa za Kiasili"
                  },
                  "description": {
                    "en": "Chunguza urithi wa vyungu, vikapu vya viondo, mavazi ya kikoi na shuka za Kimasai, na thamini utambulisho wa Wakenya!",
                    "sw": "Mabingwa wa Utamaduni na Sanaa za Kiasili"
                  },
                  "storyContext": {
                    "en": "Chunguza urithi wa vyungu, vikapu vya viondo, mavazi ya kikoi na shuka za Kimasai, na thamini utambulisho wa Wakenya!",
                    "sw": "Mabingwa wa Utamaduni na Sanaa za Kiasili"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sanaa-asili",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u7-m2",
                  "subStrandId": "substrand-g5-kisw-u7",
                  "order": 2,
                  "title": {
                    "en": "Ustadi wa Kauli za Vitenzi: Kutendea na Kutendewa",
                    "sw": "Ustadi wa Kauli za Vitenzi: Kutendea na Kutendewa"
                  },
                  "description": {
                    "en": "Nyumbua vitenzi kwa kanuni za irabu (-ia/-ea na -iwa/-ewa), tambua watendaji na watendewa, na jenga sentensi sanifu!",
                    "sw": "Ustadi wa Kauli za Vitenzi: Kutendea na Kutendewa"
                  },
                  "storyContext": {
                    "en": "Nyumbua vitenzi kwa kanuni za irabu (-ia/-ea na -iwa/-ewa), tambua watendaji na watendewa, na jenga sentensi sanifu!",
                    "sw": "Ustadi wa Kauli za Vitenzi: Kutendea na Kutendewa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kauli-vitenzi",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g5-kisw-u9",
              "strandId": "strand-g5-kisw-sarufi",
              "code": "KISW-G5-STR-04-SS6",
              "title": {
                "en": "Biashara, Akiba, Ujasiriamali na Hali ya Masharti (\"ki-\")",
                "sw": "Biashara, Akiba, Ujasiriamali na Hali ya Masharti (\"ki-\")"
              },
              "description": {
                "en": "Kuelewa dhana za biashara, ununuzi, uuzaji, akiba ya kifedha (kibubu, benki, M-Pesa), na ujasiriamali nchini Kenya; kutambua msamiati wa kibiashara (faida, hasara, bei, risiti); kubainisha matumizi ya hali ya masharti kwa kiambishi \"ki-\" (ukisoma kwa bidii utafaulu; mvua ikinyesha tutalima) na ukanusho wake katika sentensi fasaha.",
                "sw": "Kuelewa dhana za biashara, ununuzi, uuzaji, akiba ya kifedha (kibubu, benki, M-Pesa), na ujasiriamali nchini Kenya; kutambua msamiati wa kibiashara (faida, hasara, bei, risiti); kubainisha matumizi ya hali ya masharti kwa kiambishi \"ki-\" (ukisoma kwa bidii utafaulu; mvua ikinyesha tutalima) na ukanusho wake katika sentensi fasaha."
              },
              "order": 6,
              "prerequisiteIds": [],
              "cbeCompetencies": [
                "Problem Solving",
                "Learning to Learn"
              ],
              "cbeValues": [
                "Integrity",
                "Love"
              ],
              "estimatedMinutes": 10,
              "sourceStatus": "OFFICIAL_KICD",
              "quests": [
                {
                  "id": "mission-g5-kisw-u9-m1",
                  "subStrandId": "substrand-g5-kisw-u9",
                  "order": 1,
                  "title": {
                    "en": "Wajasiriamali Chipukizi na Akiba ya Kibubu",
                    "sw": "Wajasiriamali Chipukizi na Akiba ya Kibubu"
                  },
                  "description": {
                    "en": "Chambua faida, hasara na risiti sokoni; fumbua siri ya akiba kwenye kibubu na M-Pesa; na jenga ujuzi wa kifedha!",
                    "sw": "Wajasiriamali Chipukizi na Akiba ya Kibubu"
                  },
                  "storyContext": {
                    "en": "Chambua faida, hasara na risiti sokoni; fumbua siri ya akiba kwenye kibubu na M-Pesa; na jenga ujuzi wa kifedha!",
                    "sw": "Wajasiriamali Chipukizi na Akiba ya Kibubu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-akiba-mjasiriamali",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g5-kisw-u9-m2",
                  "subStrandId": "substrand-g5-kisw-u9",
                  "order": 2,
                  "title": {
                    "en": "Mabingwa wa Hali ya Masharti (\"ki-\")",
                    "sw": "Mabingwa wa Hali ya Masharti (\"ki-\")"
                  },
                  "description": {
                    "en": "Bobea katika kanuni za masharti na tokeo, unganisha sentensi kwa kiambishi \"ki-\", na kanusha kwa usahihi ukitumia \"-sipo-\"!",
                    "sw": "Mabingwa wa Hali ya Masharti (\"ki-\")"
                  },
                  "storyContext": {
                    "en": "Bobea katika kanuni za masharti na tokeo, unganisha sentensi kwa kiambishi \"ki-\", na kanusha kwa usahihi ukitumia \"-sipo-\"!",
                    "sw": "Mabingwa wa Hali ya Masharti (\"ki-\")"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-masharti-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};
