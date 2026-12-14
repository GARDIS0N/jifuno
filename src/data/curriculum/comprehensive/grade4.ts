export const comprehensiveGrade4: any = {
  "id": "grade-4",
  "code": "G4",
  "name": {
    "en": "Grade 4",
    "sw": "Gredi ya 4"
  },
  "band": "UPPER_PRIMARY",
  "description": {
    "en": "Upper primary transition focusing on core CBE competencies and practical inquiry.",
    "sw": "Mtaala wa Grade 4 kulingana na KICD."
  },
  "order": 4,
  "subjects": [
    {
      "id": "la-math-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-MATH",
      "title": {
        "en": "Mathematics",
        "sw": "Hisabati"
      },
      "description": {
        "en": "Numbers, fractions, Kenyan currency, measurements and practical problem solving.",
        "sw": "Mtaala wa Hisabati kwa Grade 4"
      },
      "icon": "Calculator",
      "color": "#10b981",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 1,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-math-numbers",
          "subjectId": "la-math-g4",
          "code": "MATH-STR-01",
          "title": {
            "en": "Numbers & Operations",
            "sw": "Nambari na Matendo Yake"
          },
          "description": {
            "en": "Whole numbers, multiplication, division, and fractions with practical daily models.",
            "sw": "Nambari na Matendo Yake"
          },
          "icon": "hash",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-multiplication",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS1",
              "title": {
                "en": "Multiplication & Rows",
                "sw": "Multiplication & Rows"
              },
              "description": {
                "en": "Multiplication as repeated addition and equal grouping in agriculture and markets.",
                "sw": "Multiplication as repeated addition and equal grouping in agriculture and markets."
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
                  "id": "mission-01-seedlings",
                  "subStrandId": "substrand-multiplication",
                  "order": 1,
                  "title": {
                    "en": "Help Amina Plant Seedlings",
                    "sw": "Msaidie Amina Kupanda Mimea"
                  },
                  "description": {
                    "en": "Amina needs 20 sukuma wiki seedlings in her garden bed. Help her calculate rows and total counts quickly before the afternoon sun gets hot!",
                    "sw": "Msaidie Amina Kupanda Mimea"
                  },
                  "storyContext": {
                    "en": "Amina needs 20 sukuma wiki seedlings in her garden bed. Help her calculate rows and total counts quickly before the afternoon sun gets hot!",
                    "sw": "Msaidie Amina Kupanda Mimea"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 1,
                  "xpReward": 35,
                  "coinReward": 15,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-seedling-starter",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-05-math-boss",
                  "subStrandId": "substrand-multiplication",
                  "order": 2,
                  "title": {
                    "en": "The Rift Valley Math Arena Challenge",
                    "sw": "Mshindani Mkuu wa Bonde la Ufa"
                  },
                  "description": {
                    "en": "Put all your skills together! Combine multiplication arrays, Kenyan shillings, and fractions to defeat the Arena Guardian.",
                    "sw": "Mshindani Mkuu wa Bonde la Ufa"
                  },
                  "storyContext": {
                    "en": "Put all your skills together! Combine multiplication arrays, Kenyan shillings, and fractions to defeat the Arena Guardian.",
                    "sw": "Mshindani Mkuu wa Bonde la Ufa"
                  },
                  "characterName": "Mwalimu Ochieng",
                  "characterAvatar": "elephant",
                  "difficulty": 3,
                  "xpReward": 100,
                  "coinReward": 50,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-rift-valley-champion",
                  "isBossChallenge": true,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-fractions",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS2",
              "title": {
                "en": "Fractions of a Whole (Chapatis & Fruit)",
                "sw": "Fractions of a Whole (Chapatis & Fruit)"
              },
              "description": {
                "en": "Halves, quarters, eighths using physical models like chapatis and oranges.",
                "sw": "Halves, quarters, eighths using physical models like chapatis and oranges."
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
                  "id": "mission-03-chapati-fractions",
                  "subStrandId": "substrand-fractions",
                  "order": 1,
                  "title": {
                    "en": "The Great Chapati Fraction Feast",
                    "sw": "Kushiriki Chapati kwa Haki"
                  },
                  "description": {
                    "en": "Mama Amina baked round chapatis for the family. Divide them fairly among cousins and calculate equivalent fractions!",
                    "sw": "Kushiriki Chapati kwa Haki"
                  },
                  "storyContext": {
                    "en": "Mama Amina baked round chapatis for the family. Divide them fairly among cousins and calculate equivalent fractions!",
                    "sw": "Kushiriki Chapati kwa Haki"
                  },
                  "characterName": "Mama Amina",
                  "characterAvatar": "owl",
                  "difficulty": 3,
                  "xpReward": 55,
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
                  "badgeUnlockId": "badge-chapati-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u1",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS3",
              "title": {
                "en": "Whole Numbers up to 10,000",
                "sw": "Whole Numbers up to 10,000"
              },
              "description": {
                "en": "Place value and total value up to 10,000, reading and writing numbers in symbols and words, rounding off to nearest 10, and even and odd numbers.",
                "sw": "Place value and total value up to 10,000, reading and writing numbers in symbols and words, rounding off to nearest 10, and even and odd numbers."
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
                  "id": "mission-g4-math-u1-m1",
                  "subStrandId": "substrand-g4-math-u1",
                  "order": 1,
                  "title": {
                    "en": "The Great Thousands Expedition",
                    "sw": "The Great Thousands Expedition"
                  },
                  "description": {
                    "en": "Master place value, total value, and reading 4-digit numbers in everyday Kenyan settings.",
                    "sw": "The Great Thousands Expedition"
                  },
                  "storyContext": {
                    "en": "Master place value, total value, and reading 4-digit numbers in everyday Kenyan settings.",
                    "sw": "The Great Thousands Expedition"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u1-m2",
                  "subStrandId": "substrand-g4-math-u1",
                  "order": 2,
                  "title": {
                    "en": "Rounding & Value Champion",
                    "sw": "Rounding & Value Champion"
                  },
                  "description": {
                    "en": "Conquer rounding off to the nearest 10 and sorting even and odd numbers.",
                    "sw": "Rounding & Value Champion"
                  },
                  "storyContext": {
                    "en": "Conquer rounding off to the nearest 10 and sorting even and odd numbers.",
                    "sw": "Rounding & Value Champion"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u2",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS4",
              "title": {
                "en": "Addition of Whole Numbers",
                "sw": "Addition of Whole Numbers"
              },
              "description": {
                "en": "Adding 4-digit and 5-digit numbers without and with regrouping, and solving authentic addition word problems in Kenyan economic contexts.",
                "sw": "Adding 4-digit and 5-digit numbers without and with regrouping, and solving authentic addition word problems in Kenyan economic contexts."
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
                  "id": "mission-g4-math-u2-m1",
                  "subStrandId": "substrand-g4-math-u2",
                  "order": 1,
                  "title": {
                    "en": "The Sum Safari Quest",
                    "sw": "The Sum Safari Quest"
                  },
                  "description": {
                    "en": "Practice adding 4-digit numbers column by column without regrouping.",
                    "sw": "The Sum Safari Quest"
                  },
                  "storyContext": {
                    "en": "Practice adding 4-digit numbers column by column without regrouping.",
                    "sw": "The Sum Safari Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u2-m2",
                  "subStrandId": "substrand-g4-math-u2",
                  "order": 2,
                  "title": {
                    "en": "Regrouping Summit Challenge",
                    "sw": "Regrouping Summit Challenge"
                  },
                  "description": {
                    "en": "Conquer advanced addition with carrying over across thousands and hundreds.",
                    "sw": "Regrouping Summit Challenge"
                  },
                  "storyContext": {
                    "en": "Conquer advanced addition with carrying over across thousands and hundreds.",
                    "sw": "Regrouping Summit Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u3",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS5",
              "title": {
                "en": "Subtraction of Whole Numbers",
                "sw": "Subtraction of Whole Numbers"
              },
              "description": {
                "en": "Subtracting 4-digit and 5-digit numbers without and with regrouping across zeros, and solving real-world subtraction problems in Kenyan economic settings.",
                "sw": "Subtracting 4-digit and 5-digit numbers without and with regrouping across zeros, and solving real-world subtraction problems in Kenyan economic settings."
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
                  "id": "mission-g4-math-u3-m1",
                  "subStrandId": "substrand-g4-math-u3",
                  "order": 1,
                  "title": {
                    "en": "Subtraction Safari",
                    "sw": "Subtraction Safari"
                  },
                  "description": {
                    "en": "Master column subtraction without regrouping across 4-digit numbers.",
                    "sw": "Subtraction Safari"
                  },
                  "storyContext": {
                    "en": "Master column subtraction without regrouping across 4-digit numbers.",
                    "sw": "Subtraction Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u3-m2",
                  "subStrandId": "substrand-g4-math-u3",
                  "order": 2,
                  "title": {
                    "en": "Regrouping Fortress",
                    "sw": "Regrouping Fortress"
                  },
                  "description": {
                    "en": "Tackle challenging multi-column borrowing and subtraction across zeros.",
                    "sw": "Regrouping Fortress"
                  },
                  "storyContext": {
                    "en": "Tackle challenging multi-column borrowing and subtraction across zeros.",
                    "sw": "Regrouping Fortress"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u4",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS6",
              "title": {
                "en": "Multiplication of 2-Digit Numbers",
                "sw": "Multiplication of 2-Digit Numbers"
              },
              "description": {
                "en": "Multiplying 2-digit numbers by 1-digit and 2-digit numbers, multiplying by multiples of 10, and solving real-world multiplication problems in Kenyan commerce and farming.",
                "sw": "Multiplying 2-digit numbers by 1-digit and 2-digit numbers, multiplying by multiples of 10, and solving real-world multiplication problems in Kenyan commerce and farming."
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
                  "id": "mission-g4-math-u4-m1",
                  "subStrandId": "substrand-g4-math-u4",
                  "order": 1,
                  "title": {
                    "en": "Multiplication Meadow",
                    "sw": "Multiplication Meadow"
                  },
                  "description": {
                    "en": "Practice multiplying 2-digit numbers by single-digit numbers with carrying.",
                    "sw": "Multiplication Meadow"
                  },
                  "storyContext": {
                    "en": "Practice multiplying 2-digit numbers by single-digit numbers with carrying.",
                    "sw": "Multiplication Meadow"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u4-m2",
                  "subStrandId": "substrand-g4-math-u4",
                  "order": 2,
                  "title": {
                    "en": "Factor Factory Challenge",
                    "sw": "Factor Factory Challenge"
                  },
                  "description": {
                    "en": "Conquer 2-digit by 2-digit multiplication and multiples of 10.",
                    "sw": "Factor Factory Challenge"
                  },
                  "storyContext": {
                    "en": "Conquer 2-digit by 2-digit multiplication and multiples of 10.",
                    "sw": "Factor Factory Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u5",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS7",
              "title": {
                "en": "Division of Whole Numbers",
                "sw": "Division of Whole Numbers"
              },
              "description": {
                "en": "Dividing 2-digit numbers by 1-digit numbers with and without remainders, relationship between multiplication and division, and practical sharing problems in Kenyan schools and shambas.",
                "sw": "Dividing 2-digit numbers by 1-digit numbers with and without remainders, relationship between multiplication and division, and practical sharing problems in Kenyan schools and shambas."
              },
              "order": 7,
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
                  "id": "mission-g4-math-u5-m1",
                  "subStrandId": "substrand-g4-math-u5",
                  "order": 1,
                  "title": {
                    "en": "Equal Sharing Safari",
                    "sw": "Equal Sharing Safari"
                  },
                  "description": {
                    "en": "Practice exact division without remainder and connect division to multiplication.",
                    "sw": "Equal Sharing Safari"
                  },
                  "storyContext": {
                    "en": "Practice exact division without remainder and connect division to multiplication.",
                    "sw": "Equal Sharing Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u5-m2",
                  "subStrandId": "substrand-g4-math-u5",
                  "order": 2,
                  "title": {
                    "en": "Remainder Riddle Challenge",
                    "sw": "Remainder Riddle Challenge"
                  },
                  "description": {
                    "en": "Master division with remainders and solve real-world leftover problems.",
                    "sw": "Remainder Riddle Challenge"
                  },
                  "storyContext": {
                    "en": "Master division with remainders and solve real-world leftover problems.",
                    "sw": "Remainder Riddle Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u6",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS8",
              "title": {
                "en": "Fractions: Proper, Equivalent & Comparing",
                "sw": "Fractions: Proper, Equivalent & Comparing"
              },
              "description": {
                "en": "Identifying proper and improper fractions, finding equivalent fractions, comparing fractions with like and unlike denominators, and solving real-world sharing problems.",
                "sw": "Identifying proper and improper fractions, finding equivalent fractions, comparing fractions with like and unlike denominators, and solving real-world sharing problems."
              },
              "order": 8,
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
                  "id": "mission-g4-math-u6-m1",
                  "subStrandId": "substrand-g4-math-u6",
                  "order": 1,
                  "title": {
                    "en": "Chapati Fractions Safari",
                    "sw": "Chapati Fractions Safari"
                  },
                  "description": {
                    "en": "Master numerators, denominators, and proper and improper fractions.",
                    "sw": "Chapati Fractions Safari"
                  },
                  "storyContext": {
                    "en": "Master numerators, denominators, and proper and improper fractions.",
                    "sw": "Chapati Fractions Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u6-m2",
                  "subStrandId": "substrand-g4-math-u6",
                  "order": 2,
                  "title": {
                    "en": "Fraction Mastery Challenge",
                    "sw": "Fraction Mastery Challenge"
                  },
                  "description": {
                    "en": "Conquer equivalent fractions, comparing fractions, and practical word problems.",
                    "sw": "Fraction Mastery Challenge"
                  },
                  "storyContext": {
                    "en": "Conquer equivalent fractions, comparing fractions, and practical word problems.",
                    "sw": "Fraction Mastery Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u7",
              "strandId": "strand-math-numbers",
              "code": "MATH-STR-01-SS9",
              "title": {
                "en": "Decimals: Introduction to Tenths",
                "sw": "Decimals: Introduction to Tenths"
              },
              "description": {
                "en": "Understanding tenths as fractions and decimals, decimal place value, reading, writing, comparing, and adding and subtracting tenths in Kenyan real-life measurements.",
                "sw": "Understanding tenths as fractions and decimals, decimal place value, reading, writing, comparing, and adding and subtracting tenths in Kenyan real-life measurements."
              },
              "order": 9,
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
                  "id": "mission-g4-math-u7-m1",
                  "subStrandId": "substrand-g4-math-u7",
                  "order": 1,
                  "title": {
                    "en": "The Decimal Point Trail",
                    "sw": "The Decimal Point Trail"
                  },
                  "description": {
                    "en": "Explore tenths, decimal place value, and converting fractions to decimals.",
                    "sw": "The Decimal Point Trail"
                  },
                  "storyContext": {
                    "en": "Explore tenths, decimal place value, and converting fractions to decimals.",
                    "sw": "The Decimal Point Trail"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u7-m2",
                  "subStrandId": "substrand-g4-math-u7",
                  "order": 2,
                  "title": {
                    "en": "Tenths Precision Challenge",
                    "sw": "Tenths Precision Challenge"
                  },
                  "description": {
                    "en": "Master adding, subtracting, and comparing decimals in athletics and markets.",
                    "sw": "Tenths Precision Challenge"
                  },
                  "storyContext": {
                    "en": "Master adding, subtracting, and comparing decimals in athletics and markets.",
                    "sw": "Tenths Precision Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-math-money",
          "subjectId": "la-math-g4",
          "code": "MATH-STR-02",
          "title": {
            "en": "Measurement & Kenyan Currency",
            "sw": "Upimaji na Fedha za Kenya"
          },
          "description": {
            "en": "Kenyan Shillings (KES), buying, selling, budgeting and practical market calculations.",
            "sw": "Upimaji na Fedha za Kenya"
          },
          "icon": "banknote",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-currency",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS1",
              "title": {
                "en": "Kenyan Shillings & Market Change",
                "sw": "Kenyan Shillings & Market Change"
              },
              "description": {
                "en": "Coins (KES 1, 5, 10, 20) and notes (KES 50, 100, 200, 500, 1000) in everyday shopping.",
                "sw": "Coins (KES 1, 5, 10, 20) and notes (KES 50, 100, 200, 500, 1000) in everyday shopping."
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
                  "id": "mission-02-market-shillings",
                  "subStrandId": "substrand-currency",
                  "order": 1,
                  "title": {
                    "en": "Baraka at Kongowea Market",
                    "sw": "Baraka Sokoni Kongowea"
                  },
                  "description": {
                    "en": "Baraka is sent with Kenyan currency to buy fruits for his family. Calculate costs and balance to ensure he gets the right change!",
                    "sw": "Baraka Sokoni Kongowea"
                  },
                  "storyContext": {
                    "en": "Baraka is sent with Kenyan currency to buy fruits for his family. Calculate costs and balance to ensure he gets the right change!",
                    "sw": "Baraka Sokoni Kongowea"
                  },
                  "characterName": "Baraka",
                  "characterAvatar": "lion",
                  "difficulty": 2,
                  "xpReward": 45,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-shilling-saver",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-04-matatu-math",
                  "subStrandId": "substrand-currency",
                  "order": 2,
                  "title": {
                    "en": "Matatu Fare Challenge",
                    "sw": "Hesabu za Nauli ya Matatu"
                  },
                  "description": {
                    "en": "Passengers board a matatu from Nairobi CBD to Rongai. Help conductor Kip calculate fares for groups and give change accurately!",
                    "sw": "Hesabu za Nauli ya Matatu"
                  },
                  "storyContext": {
                    "en": "Passengers board a matatu from Nairobi CBD to Rongai. Help conductor Kip calculate fares for groups and give change accurately!",
                    "sw": "Hesabu za Nauli ya Matatu"
                  },
                  "characterName": "Kiprono",
                  "characterAvatar": "eagle",
                  "difficulty": 3,
                  "xpReward": 70,
                  "coinReward": 30,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-matatu-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u8",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS2",
              "title": {
                "en": "Length: Metres and Centimetres",
                "sw": "Length: Metres and Centimetres"
              },
              "description": {
                "en": "Measuring length using standard units (metres and centimetres), converting between m and cm, and adding, subtracting, and solving real-world length problems.",
                "sw": "Measuring length using standard units (metres and centimetres), converting between m and cm, and adding, subtracting, and solving real-world length problems."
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
                  "id": "mission-g4-math-u8-m1",
                  "subStrandId": "substrand-g4-math-u8",
                  "order": 1,
                  "title": {
                    "en": "The Metre Ruler Quest",
                    "sw": "The Metre Ruler Quest"
                  },
                  "description": {
                    "en": "Master measuring tools, unit symbols, and converting between metres and centimetres.",
                    "sw": "The Metre Ruler Quest"
                  },
                  "storyContext": {
                    "en": "Master measuring tools, unit symbols, and converting between metres and centimetres.",
                    "sw": "The Metre Ruler Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u8-m2",
                  "subStrandId": "substrand-g4-math-u8",
                  "order": 2,
                  "title": {
                    "en": "Length Measurement Master",
                    "sw": "Length Measurement Master"
                  },
                  "description": {
                    "en": "Conquer addition and subtraction of mixed metres and centimetres with regrouping.",
                    "sw": "Length Measurement Master"
                  },
                  "storyContext": {
                    "en": "Conquer addition and subtraction of mixed metres and centimetres with regrouping.",
                    "sw": "Length Measurement Master"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u9",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS3",
              "title": {
                "en": "Mass: Kilograms and Grams",
                "sw": "Mass: Kilograms and Grams"
              },
              "description": {
                "en": "Measuring mass in kilograms (kg) and grams (g), converting between kg and g, understanding fractions of a kilogram, and solving addition and subtraction mass problems in Kenyan markets and farms.",
                "sw": "Measuring mass in kilograms (kg) and grams (g), converting between kg and g, understanding fractions of a kilogram, and solving addition and subtraction mass problems in Kenyan markets and farms."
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
                  "id": "mission-g4-math-u9-m1",
                  "subStrandId": "substrand-g4-math-u9",
                  "order": 1,
                  "title": {
                    "en": "The Market Scale Quest",
                    "sw": "The Market Scale Quest"
                  },
                  "description": {
                    "en": "Explore kilograms, grams, fractions of a kilogram, and conversions.",
                    "sw": "The Market Scale Quest"
                  },
                  "storyContext": {
                    "en": "Explore kilograms, grams, fractions of a kilogram, and conversions.",
                    "sw": "The Market Scale Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u9-m2",
                  "subStrandId": "substrand-g4-math-u9",
                  "order": 2,
                  "title": {
                    "en": "Mass Balancer Challenge",
                    "sw": "Mass Balancer Challenge"
                  },
                  "description": {
                    "en": "Conquer addition and subtraction of mixed kilograms and grams with regrouping.",
                    "sw": "Mass Balancer Challenge"
                  },
                  "storyContext": {
                    "en": "Conquer addition and subtraction of mixed kilograms and grams with regrouping.",
                    "sw": "Mass Balancer Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u10",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS4",
              "title": {
                "en": "Capacity: Litres and Millilitres",
                "sw": "Capacity: Litres and Millilitres"
              },
              "description": {
                "en": "Measuring liquid capacity in litres (l) and millilitres (ml), converting between l and ml, understanding fractions of a litre, and solving real-world capacity problems in Kenyan homes and agriculture.",
                "sw": "Measuring liquid capacity in litres (l) and millilitres (ml), converting between l and ml, understanding fractions of a litre, and solving real-world capacity problems in Kenyan homes and agriculture."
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
                  "id": "mission-g4-math-u10-m1",
                  "subStrandId": "substrand-g4-math-u10",
                  "order": 1,
                  "title": {
                    "en": "The Jerrycan Jug Safari",
                    "sw": "The Jerrycan Jug Safari"
                  },
                  "description": {
                    "en": "Explore litres, millilitres, fractions of a litre, and conversions.",
                    "sw": "The Jerrycan Jug Safari"
                  },
                  "storyContext": {
                    "en": "Explore litres, millilitres, fractions of a litre, and conversions.",
                    "sw": "The Jerrycan Jug Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u10-m2",
                  "subStrandId": "substrand-g4-math-u10",
                  "order": 2,
                  "title": {
                    "en": "Capacity Champion Challenge",
                    "sw": "Capacity Champion Challenge"
                  },
                  "description": {
                    "en": "Conquer mixed litres and millilitres addition, subtraction, and regrouping.",
                    "sw": "Capacity Champion Challenge"
                  },
                  "storyContext": {
                    "en": "Conquer mixed litres and millilitres addition, subtraction, and regrouping.",
                    "sw": "Capacity Champion Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u11",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS5",
              "title": {
                "en": "Time: Reading Clocks and Time Intervals",
                "sw": "Time: Reading Clocks and Time Intervals"
              },
              "description": {
                "en": "Reading analogue and digital clocks to the minute, converting between hours, minutes, and seconds, and calculating time intervals in everyday Kenyan life.",
                "sw": "Reading analogue and digital clocks to the minute, converting between hours, minutes, and seconds, and calculating time intervals in everyday Kenyan life."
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
                  "id": "mission-g4-math-u11-m1",
                  "subStrandId": "substrand-g4-math-u11",
                  "order": 1,
                  "title": {
                    "en": "The Clockface Safari",
                    "sw": "The Clockface Safari"
                  },
                  "description": {
                    "en": "Read analogue and digital clocks, learn clock hands, and convert hours to minutes.",
                    "sw": "The Clockface Safari"
                  },
                  "storyContext": {
                    "en": "Read analogue and digital clocks, learn clock hands, and convert hours to minutes.",
                    "sw": "The Clockface Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u11-m2",
                  "subStrandId": "substrand-g4-math-u11",
                  "order": 2,
                  "title": {
                    "en": "Time Interval Challenge",
                    "sw": "Time Interval Challenge"
                  },
                  "description": {
                    "en": "Calculate elapsed time, journey durations, and convert minutes to seconds.",
                    "sw": "Time Interval Challenge"
                  },
                  "storyContext": {
                    "en": "Calculate elapsed time, journey durations, and convert minutes to seconds.",
                    "sw": "Time Interval Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u12",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS6",
              "title": {
                "en": "Kenyan Money: Budgeting, Change & Profit",
                "sw": "Kenyan Money: Budgeting, Change & Profit"
              },
              "description": {
                "en": "Recognizing Kenyan currency up to KES 1,000, preparing budgets, calculating change from transactions, and computing simple profit and loss in local markets.",
                "sw": "Recognizing Kenyan currency up to KES 1,000, preparing budgets, calculating change from transactions, and computing simple profit and loss in local markets."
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
                  "id": "mission-g4-math-u12-m1",
                  "subStrandId": "substrand-g4-math-u12",
                  "order": 1,
                  "title": {
                    "en": "The Shilling Safari",
                    "sw": "The Shilling Safari"
                  },
                  "description": {
                    "en": "Identify Kenyan currency notes and coins, count money, and calculate change.",
                    "sw": "The Shilling Safari"
                  },
                  "storyContext": {
                    "en": "Identify Kenyan currency notes and coins, count money, and calculate change.",
                    "sw": "The Shilling Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u12-m2",
                  "subStrandId": "substrand-g4-math-u12",
                  "order": 2,
                  "title": {
                    "en": "Young Entrepreneur Challenge",
                    "sw": "Young Entrepreneur Challenge"
                  },
                  "description": {
                    "en": "Manage shopping budgets and calculate profit and loss in market trades.",
                    "sw": "Young Entrepreneur Challenge"
                  },
                  "storyContext": {
                    "en": "Manage shopping budgets and calculate profit and loss in market trades.",
                    "sw": "Young Entrepreneur Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u13",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS7",
              "title": {
                "en": "Area: Counting Unit Squares",
                "sw": "Area: Counting Unit Squares"
              },
              "description": {
                "en": "Understanding area as flat surface coverage, counting full and half unit squares on grids, calculating area of rectangles and squares, and solving area problems for garden beds, floors, and mats.",
                "sw": "Understanding area as flat surface coverage, counting full and half unit squares on grids, calculating area of rectangles and squares, and solving area problems for garden beds, floors, and mats."
              },
              "order": 7,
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
                  "id": "mission-g4-math-u13-m1",
                  "subStrandId": "substrand-g4-math-u13",
                  "order": 1,
                  "title": {
                    "en": "The Grid Detective Quest",
                    "sw": "The Grid Detective Quest"
                  },
                  "description": {
                    "en": "Count whole and half unit squares to find the area of flat shapes on grids.",
                    "sw": "The Grid Detective Quest"
                  },
                  "storyContext": {
                    "en": "Count whole and half unit squares to find the area of flat shapes on grids.",
                    "sw": "The Grid Detective Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u13-m2",
                  "subStrandId": "substrand-g4-math-u13",
                  "order": 2,
                  "title": {
                    "en": "Area Architect Challenge",
                    "sw": "Area Architect Challenge"
                  },
                  "description": {
                    "en": "Calculate area of squares and rectangles and solve farm and classroom area problems.",
                    "sw": "Area Architect Challenge"
                  },
                  "storyContext": {
                    "en": "Calculate area of squares and rectangles and solve farm and classroom area problems.",
                    "sw": "Area Architect Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u14",
              "strandId": "strand-math-money",
              "code": "MATH-STR-02-SS8",
              "title": {
                "en": "Volume: Counting Unit Cubes",
                "sw": "Volume: Counting Unit Cubes"
              },
              "description": {
                "en": "Understanding volume as 3D space occupancy, counting 1 cm³ unit cubes, and calculating volume of cubes and cuboids using Length × Width × Height.",
                "sw": "Understanding volume as 3D space occupancy, counting 1 cm³ unit cubes, and calculating volume of cubes and cuboids using Length × Width × Height."
              },
              "order": 8,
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
                  "id": "mission-g4-math-u14-m1",
                  "subStrandId": "substrand-g4-math-u14",
                  "order": 1,
                  "title": {
                    "en": "The Cube Stacker Safari",
                    "sw": "The Cube Stacker Safari"
                  },
                  "description": {
                    "en": "Count unit cubes in layers and stacks to determine 3D solid volumes.",
                    "sw": "The Cube Stacker Safari"
                  },
                  "storyContext": {
                    "en": "Count unit cubes in layers and stacks to determine 3D solid volumes.",
                    "sw": "The Cube Stacker Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u14-m2",
                  "subStrandId": "substrand-g4-math-u14",
                  "order": 2,
                  "title": {
                    "en": "3D Volume Master",
                    "sw": "3D Volume Master"
                  },
                  "description": {
                    "en": "Calculate volume using Length × Width × Height for real-world boxes and cartons.",
                    "sw": "3D Volume Master"
                  },
                  "storyContext": {
                    "en": "Calculate volume using Length × Width × Height for real-world boxes and cartons.",
                    "sw": "3D Volume Master"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-math-geometry",
          "subjectId": "la-math-g4",
          "code": "MATH-STR-03",
          "title": {
            "en": "Geometry & Spatial Sense",
            "sw": "Jiometria na Maumbo"
          },
          "description": {
            "en": "2D/3D shapes, perimeter of school gardens, and angles in the environment.",
            "sw": "Jiometria na Maumbo"
          },
          "icon": "shapes",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-math-u15",
              "strandId": "strand-math-geometry",
              "code": "MATH-STR-03-SS1",
              "title": {
                "en": "Lines and Angles",
                "sw": "Lines and Angles"
              },
              "description": {
                "en": "Identifying straight, curved, horizontal, vertical, parallel, and perpendicular lines, and recognizing right angles in Kenyan structures and environment.",
                "sw": "Identifying straight, curved, horizontal, vertical, parallel, and perpendicular lines, and recognizing right angles in Kenyan structures and environment."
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
                  "id": "mission-g4-math-u15-m1",
                  "subStrandId": "substrand-g4-math-u15",
                  "order": 1,
                  "title": {
                    "en": "The Railway Line Safari",
                    "sw": "The Railway Line Safari"
                  },
                  "description": {
                    "en": "Identify horizontal, vertical, parallel, and perpendicular lines.",
                    "sw": "The Railway Line Safari"
                  },
                  "storyContext": {
                    "en": "Identify horizontal, vertical, parallel, and perpendicular lines.",
                    "sw": "The Railway Line Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u15-m2",
                  "subStrandId": "substrand-g4-math-u15",
                  "order": 2,
                  "title": {
                    "en": "Right Angle Detective",
                    "sw": "Right Angle Detective"
                  },
                  "description": {
                    "en": "Spot right angles, square corners, and geometric orientations in nature and architecture.",
                    "sw": "Right Angle Detective"
                  },
                  "storyContext": {
                    "en": "Spot right angles, square corners, and geometric orientations in nature and architecture.",
                    "sw": "Right Angle Detective"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-math-u16",
              "strandId": "strand-math-geometry",
              "code": "MATH-STR-03-SS2",
              "title": {
                "en": "2D and 3D Shapes",
                "sw": "2D and 3D Shapes"
              },
              "description": {
                "en": "Identify, classify, and describe properties of two-dimensional shapes (triangles, squares, rectangles, circles) and three-dimensional objects (cubes, cuboids, cylinders, spheres, cones) in the Kenyan environment.",
                "sw": "Identify, classify, and describe properties of two-dimensional shapes (triangles, squares, rectangles, circles) and three-dimensional objects (cubes, cuboids, cylinders, spheres, cones) in the Kenyan environment."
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
                  "id": "mission-g4-math-u16-m1",
                  "subStrandId": "substrand-g4-math-u16",
                  "order": 1,
                  "title": {
                    "en": "The 2D Shape Detective",
                    "sw": "The 2D Shape Detective"
                  },
                  "description": {
                    "en": "Investigate flat shapes around Kenya, count sides and vertices, and master the differences between squares and rectangles!",
                    "sw": "The 2D Shape Detective"
                  },
                  "storyContext": {
                    "en": "Investigate flat shapes around Kenya, count sides and vertices, and master the differences between squares and rectangles!",
                    "sw": "The 2D Shape Detective"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u16-m2",
                  "subStrandId": "substrand-g4-math-u16",
                  "order": 2,
                  "title": {
                    "en": "Master Builder's 3D Vault",
                    "sw": "Master Builder's 3D Vault"
                  },
                  "description": {
                    "en": "Inspect solid objects, count faces, edges, and vertices, and match everyday items to their geometric 3D shapes!",
                    "sw": "Master Builder's 3D Vault"
                  },
                  "storyContext": {
                    "en": "Inspect solid objects, count faces, edges, and vertices, and match everyday items to their geometric 3D shapes!",
                    "sw": "Master Builder's 3D Vault"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-math-data",
          "subjectId": "la-math-g4",
          "code": "MATH-STR-04",
          "title": {
            "en": "Data Handling",
            "sw": "Ushughulikiaji wa Data"
          },
          "description": {
            "en": "Collecting, organizing, recording in tally tables, and representing information using frequency tables and pictographs.",
            "sw": "Ushughulikiaji wa Data"
          },
          "icon": "bar-chart-2",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-math-u17",
              "strandId": "strand-math-data",
              "code": "MATH-STR-04-SS1",
              "title": {
                "en": "Data Handling and Presentation",
                "sw": "Data Handling and Presentation"
              },
              "description": {
                "en": "Collecting real-life data, organizing using tally marks, preparing frequency tables, and creating and interpreting pictographs with scales.",
                "sw": "Collecting real-life data, organizing using tally marks, preparing frequency tables, and creating and interpreting pictographs with scales."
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
                  "id": "mission-g4-math-u17-m1",
                  "subStrandId": "substrand-g4-math-u17",
                  "order": 1,
                  "title": {
                    "en": "The Safari Tally Counter",
                    "sw": "The Safari Tally Counter"
                  },
                  "description": {
                    "en": "Count items using tally marks, build frequency tables, and calculate totals from real-life counts.",
                    "sw": "The Safari Tally Counter"
                  },
                  "storyContext": {
                    "en": "Count items using tally marks, build frequency tables, and calculate totals from real-life counts.",
                    "sw": "The Safari Tally Counter"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-math-u17-m2",
                  "subStrandId": "substrand-g4-math-u17",
                  "order": 2,
                  "title": {
                    "en": "The Market Pictograph Quest",
                    "sw": "The Market Pictograph Quest"
                  },
                  "description": {
                    "en": "Interpret pictographs using keys and scales, compute quantities, and solve comparison word problems.",
                    "sw": "The Market Pictograph Quest"
                  },
                  "storyContext": {
                    "en": "Interpret pictographs using keys and scales, compute quantities, and solve comparison word problems.",
                    "sw": "The Market Pictograph Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-science-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-SCIE",
      "title": {
        "en": "Science & Technology",
        "sw": "Sayansi na Teknolojia"
      },
      "description": {
        "en": "Living things, Kenyan habitats, environmental conservation and digital devices.",
        "sw": "Mtaala wa Sayansi na Teknolojia kwa Grade 4"
      },
      "icon": "Microscope",
      "color": "#06b6d4",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 2,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-sci-living",
          "subjectId": "la-science-g4",
          "code": "SCI-STR-01",
          "title": {
            "en": "Living Things & Environment",
            "sw": "Viumbe Hai na Mazingira"
          },
          "description": {
            "en": "Plant life cycles, seed germination, Kenyan wildlife and conservation.",
            "sw": "Viumbe Hai na Mazingira"
          },
          "icon": "leaf",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-germination",
              "strandId": "strand-sci-living",
              "code": "SCI-STR-01-SS1",
              "title": {
                "en": "Plant Germination & Conditions",
                "sw": "Plant Germination & Conditions"
              },
              "description": {
                "en": "Factors necessary for seeds to sprout: water, warmth, air and fertile soil.",
                "sw": "Factors necessary for seeds to sprout: water, warmth, air and fertile soil."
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
                  "id": "mission-sci-01-seeds",
                  "subStrandId": "substrand-germination",
                  "order": 1,
                  "title": {
                    "en": "The Seed Sprout Mystery",
                    "sw": "Fumbo la Kuota kwa Mbegu"
                  },
                  "description": {
                    "en": "Why did Wanjiku’s bean seed sprout while Mwangi’s stayed dry? Conduct controlled experiments in the science lab to unlock the secret of plant life!",
                    "sw": "Fumbo la Kuota kwa Mbegu"
                  },
                  "storyContext": {
                    "en": "Why did Wanjiku’s bean seed sprout while Mwangi’s stayed dry? Conduct controlled experiments in the science lab to unlock the secret of plant life!",
                    "sw": "Fumbo la Kuota kwa Mbegu"
                  },
                  "characterName": "Wanjiku",
                  "characterAvatar": "gazelle",
                  "difficulty": 2,
                  "xpReward": 40,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-science-detective",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-habitats",
              "strandId": "strand-sci-living",
              "code": "SCI-STR-01-SS2",
              "title": {
                "en": "Kenyan Wildlife & National Parks",
                "sw": "Kenyan Wildlife & National Parks"
              },
              "description": {
                "en": "Herbivores, carnivores and their habitats in Maasai Mara, Tsavo, and Lake Nakuru.",
                "sw": "Herbivores, carnivores and their habitats in Maasai Mara, Tsavo, and Lake Nakuru."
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
                  "id": "mission-sci-02-habitats",
                  "subStrandId": "substrand-habitats",
                  "order": 1,
                  "title": {
                    "en": "Wildlife Safari in Tsavo & Mara",
                    "sw": "Safari ya Wanyamapori"
                  },
                  "description": {
                    "en": "Classify animals across Kenyan savannas, river basins, and forests. Learn how herbivores and carnivores thrive in our national parks!",
                    "sw": "Safari ya Wanyamapori"
                  },
                  "storyContext": {
                    "en": "Classify animals across Kenyan savannas, river basins, and forests. Learn how herbivores and carnivores thrive in our national parks!",
                    "sw": "Safari ya Wanyamapori"
                  },
                  "characterName": "Baraka",
                  "characterAvatar": "lion",
                  "difficulty": 3,
                  "xpReward": 50,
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
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u1",
              "strandId": "strand-sci-living",
              "code": "SCI-STR-01-SS3",
              "title": {
                "en": "Living Things: Plants & Fungi",
                "sw": "Living Things: Plants & Fungi"
              },
              "description": {
                "en": "Identify and classify plants into flowering and non-flowering, examine fungi such as mushrooms and mould, and practice safety precautions when handling unfamiliar plants and fungi.",
                "sw": "Identify and classify plants into flowering and non-flowering, examine fungi such as mushrooms and mould, and practice safety precautions when handling unfamiliar plants and fungi."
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
                  "id": "mission-g4-sci-u1-m1",
                  "subStrandId": "substrand-g4-sci-u1",
                  "order": 1,
                  "title": {
                    "en": "Plant Kingdom Detectives",
                    "sw": "Plant Kingdom Detectives"
                  },
                  "description": {
                    "en": "Explore the school garden to classify plants into flowering and non-flowering groups!",
                    "sw": "Plant Kingdom Detectives"
                  },
                  "storyContext": {
                    "en": "Explore the school garden to classify plants into flowering and non-flowering groups!",
                    "sw": "Plant Kingdom Detectives"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u1-m2",
                  "subStrandId": "substrand-g4-sci-u1",
                  "order": 2,
                  "title": {
                    "en": "Fungi & Safety Lab",
                    "sw": "Fungi & Safety Lab"
                  },
                  "description": {
                    "en": "Investigate mushrooms, moulds, and yeast while mastering lab safety rules!",
                    "sw": "Fungi & Safety Lab"
                  },
                  "storyContext": {
                    "en": "Investigate mushrooms, moulds, and yeast while mastering lab safety rules!",
                    "sw": "Fungi & Safety Lab"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u2",
              "strandId": "strand-sci-living",
              "code": "SCI-STR-01-SS4",
              "title": {
                "en": "Living Things: Animals",
                "sw": "Living Things: Animals"
              },
              "description": {
                "en": "Classify animals into vertebrates (mammals, birds, reptiles, amphibians, fish) and invertebrates (insects, spiders, worms, snails), observe external body coverings, and practice safety around stinging animals.",
                "sw": "Classify animals into vertebrates (mammals, birds, reptiles, amphibians, fish) and invertebrates (insects, spiders, worms, snails), observe external body coverings, and practice safety around stinging animals."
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
                  "id": "mission-g4-sci-u2-m1",
                  "subStrandId": "substrand-g4-sci-u2",
                  "order": 1,
                  "title": {
                    "en": "Vertebrate Safari",
                    "sw": "Vertebrate Safari"
                  },
                  "description": {
                    "en": "Investigate mammals, birds, reptiles, amphibians, and fish across Kenya's rich ecosystems!",
                    "sw": "Vertebrate Safari"
                  },
                  "storyContext": {
                    "en": "Investigate mammals, birds, reptiles, amphibians, and fish across Kenya's rich ecosystems!",
                    "sw": "Vertebrate Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u2-m2",
                  "subStrandId": "substrand-g4-sci-u2",
                  "order": 2,
                  "title": {
                    "en": "Bug Lab & Invertebrate Safety",
                    "sw": "Bug Lab & Invertebrate Safety"
                  },
                  "description": {
                    "en": "Examine insect body anatomy and practice field safety when encountering stinging creatures!",
                    "sw": "Bug Lab & Invertebrate Safety"
                  },
                  "storyContext": {
                    "en": "Examine insect body anatomy and practice field safety when encountering stinging creatures!",
                    "sw": "Bug Lab & Invertebrate Safety"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u5",
              "strandId": "strand-sci-living",
              "code": "SCI-STR-01-SS5",
              "title": {
                "en": "Environment & Health: Pollution",
                "sw": "Environment & Health: Pollution"
              },
              "description": {
                "en": "Identify types of environmental pollution (air, water, soil, noise), investigate their sources and harmful effects on living things, and adopt pollution control practices including the 3Rs (Reduce, Reuse, Recycle).",
                "sw": "Identify types of environmental pollution (air, water, soil, noise), investigate their sources and harmful effects on living things, and adopt pollution control practices including the 3Rs (Reduce, Reuse, Recycle)."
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
                  "id": "mission-g4-sci-u5-m1",
                  "subStrandId": "substrand-g4-sci-u5",
                  "order": 1,
                  "title": {
                    "en": "Pollution Patrol & Sources",
                    "sw": "Pollution Patrol & Sources"
                  },
                  "description": {
                    "en": "Identify pollutants affecting air, water, soil, and ears in urban and rural settings!",
                    "sw": "Pollution Patrol & Sources"
                  },
                  "storyContext": {
                    "en": "Identify pollutants affecting air, water, soil, and ears in urban and rural settings!",
                    "sw": "Pollution Patrol & Sources"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u5-m2",
                  "subStrandId": "substrand-g4-sci-u5",
                  "order": 2,
                  "title": {
                    "en": "The 3Rs Clean Earth Mission",
                    "sw": "The 3Rs Clean Earth Mission"
                  },
                  "description": {
                    "en": "Champion waste reduction, reuse, and recycling to protect Kenyan communities and waterways!",
                    "sw": "The 3Rs Clean Earth Mission"
                  },
                  "storyContext": {
                    "en": "Champion waste reduction, reuse, and recycling to protect Kenyan communities and waterways!",
                    "sw": "The 3Rs Clean Earth Mission"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u6",
              "strandId": "strand-sci-living",
              "code": "SCI-STR-01-SS6",
              "title": {
                "en": "Environment & Health: Water & Conservation",
                "sw": "Environment & Health: Water & Conservation"
              },
              "description": {
                "en": "Examine the vital uses and natural sources of water, design water conservation strategies, and construct simple sand-charcoal filters to purify drinking water.",
                "sw": "Examine the vital uses and natural sources of water, design water conservation strategies, and construct simple sand-charcoal filters to purify drinking water."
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
                  "id": "mission-g4-sci-u6-m1",
                  "subStrandId": "substrand-g4-sci-u6",
                  "order": 1,
                  "title": {
                    "en": "Water Guardians & Conservation",
                    "sw": "Water Guardians & Conservation"
                  },
                  "description": {
                    "en": "Explore Kenya's water towers, river basins, and master water-saving techniques at home and school!",
                    "sw": "Water Guardians & Conservation"
                  },
                  "storyContext": {
                    "en": "Explore Kenya's water towers, river basins, and master water-saving techniques at home and school!",
                    "sw": "Water Guardians & Conservation"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u6-m2",
                  "subStrandId": "substrand-g4-sci-u6",
                  "order": 2,
                  "title": {
                    "en": "Water Filtration & Safety Lab",
                    "sw": "Water Filtration & Safety Lab"
                  },
                  "description": {
                    "en": "Build a multi-layered sand filter and discover how boiling eliminates waterborne pathogens!",
                    "sw": "Water Filtration & Safety Lab"
                  },
                  "storyContext": {
                    "en": "Build a multi-layered sand filter and discover how boiling eliminates waterborne pathogens!",
                    "sw": "Water Filtration & Safety Lab"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-sci-tech",
          "subjectId": "la-science-g4",
          "code": "SCI-STR-02",
          "title": {
            "en": "Digital Technology & Coding",
            "sw": "Teknolojia ya Kidijitali"
          },
          "description": {
            "en": "Input/output devices, algorithms, Internet safety and digital tools.",
            "sw": "Teknolojia ya Kidijitali"
          },
          "icon": "cpu",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-sci-u7",
              "strandId": "strand-sci-tech",
              "code": "SCI-STR-02-SS1",
              "title": {
                "en": "Digital Technology: Devices & Components",
                "sw": "Digital Technology: Devices & Components"
              },
              "description": {
                "en": "Identify and categorize common digital devices, explore the main hardware components of a computer system (input, processing, output, and storage), and demonstrate safe care and handling of technology tools.",
                "sw": "Identify and categorize common digital devices, explore the main hardware components of a computer system (input, processing, output, and storage), and demonstrate safe care and handling of technology tools."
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
                  "id": "mission-g4-sci-u7-m1",
                  "subStrandId": "substrand-g4-sci-u7",
                  "order": 1,
                  "title": {
                    "en": "Digital Device Lab & Anatomy",
                    "sw": "Digital Device Lab & Anatomy"
                  },
                  "description": {
                    "en": "Explore desktop computers, laptops, and tablets while identifying key hardware components!",
                    "sw": "Digital Device Lab & Anatomy"
                  },
                  "storyContext": {
                    "en": "Explore desktop computers, laptops, and tablets while identifying key hardware components!",
                    "sw": "Digital Device Lab & Anatomy"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u7-m2",
                  "subStrandId": "substrand-g4-sci-u7",
                  "order": 2,
                  "title": {
                    "en": "Input, Output & Device Care",
                    "sw": "Input, Output & Device Care"
                  },
                  "description": {
                    "en": "Categorize input, processing, and output devices while mastering tech care guidelines!",
                    "sw": "Input, Output & Device Care"
                  },
                  "storyContext": {
                    "en": "Categorize input, processing, and output devices while mastering tech care guidelines!",
                    "sw": "Input, Output & Device Care"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u8",
              "strandId": "strand-sci-tech",
              "code": "SCI-STR-02-SS2",
              "title": {
                "en": "Digital Technology: Online Safety & Interaction",
                "sw": "Digital Technology: Online Safety & Interaction"
              },
              "description": {
                "en": "Navigate digital applications (word processing, drawing, camera), develop typing and mouse skills, and master internet safety principles including protecting passwords, identifying cyberbullying, and practicing digital ergonomics.",
                "sw": "Navigate digital applications (word processing, drawing, camera), develop typing and mouse skills, and master internet safety principles including protecting passwords, identifying cyberbullying, and practicing digital ergonomics."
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
                  "id": "mission-g4-sci-u8-m1",
                  "subStrandId": "substrand-g4-sci-u8",
                  "order": 1,
                  "title": {
                    "en": "Digital Creators & App Masters",
                    "sw": "Digital Creators & App Masters"
                  },
                  "description": {
                    "en": "Launch applications, type text, capture photos, and save digital projects with precision!",
                    "sw": "Digital Creators & App Masters"
                  },
                  "storyContext": {
                    "en": "Launch applications, type text, capture photos, and save digital projects with precision!",
                    "sw": "Digital Creators & App Masters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u8-m2",
                  "subStrandId": "substrand-g4-sci-u8",
                  "order": 2,
                  "title": {
                    "en": "Cyber Shield & Safe Surfers",
                    "sw": "Cyber Shield & Safe Surfers"
                  },
                  "description": {
                    "en": "Guard personal passwords, stop cyberbullies, and practice healthy ergonomics!",
                    "sw": "Cyber Shield & Safe Surfers"
                  },
                  "storyContext": {
                    "en": "Guard personal passwords, stop cyberbullies, and practice healthy ergonomics!",
                    "sw": "Cyber Shield & Safe Surfers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-sci-human-body",
          "subjectId": "la-science-g4",
          "code": "SCI-STR-03",
          "title": {
            "en": "Human Body & Health",
            "sw": "Mwili wa Binadamu na Afya"
          },
          "description": {
            "en": "Human teeth types, dental hygiene, shedding and replacement, and digestive system organs.",
            "sw": "Mwili wa Binadamu na Afya"
          },
          "icon": "activity",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-sci-u3",
              "strandId": "strand-sci-human-body",
              "code": "SCI-STR-03-SS1",
              "title": {
                "en": "Human Body: Teeth & Dental Hygiene",
                "sw": "Human Body: Teeth & Dental Hygiene"
              },
              "description": {
                "en": "Identify the four types of human teeth, describe their functions, understand shedding and replacement of milk teeth, and practice effective dental hygiene.",
                "sw": "Identify the four types of human teeth, describe their functions, understand shedding and replacement of milk teeth, and practice effective dental hygiene."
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
                  "id": "mission-g4-sci-u3-m1",
                  "subStrandId": "substrand-g4-sci-u3",
                  "order": 1,
                  "title": {
                    "en": "Dental Anatomy Explorers",
                    "sw": "Dental Anatomy Explorers"
                  },
                  "description": {
                    "en": "Discover incisors, canines, premolars, and molars, and trace how milk teeth are replaced!",
                    "sw": "Dental Anatomy Explorers"
                  },
                  "storyContext": {
                    "en": "Discover incisors, canines, premolars, and molars, and trace how milk teeth are replaced!",
                    "sw": "Dental Anatomy Explorers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u3-m2",
                  "subStrandId": "substrand-g4-sci-u3",
                  "order": 2,
                  "title": {
                    "en": "Tooth Defenders & Oral Hygiene",
                    "sw": "Tooth Defenders & Oral Hygiene"
                  },
                  "description": {
                    "en": "Fight plaque and cavities while mastering proper tooth brushing habits and dental care!",
                    "sw": "Tooth Defenders & Oral Hygiene"
                  },
                  "storyContext": {
                    "en": "Fight plaque and cavities while mastering proper tooth brushing habits and dental care!",
                    "sw": "Tooth Defenders & Oral Hygiene"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u4",
              "strandId": "strand-sci-human-body",
              "code": "SCI-STR-03-SS2",
              "title": {
                "en": "Human Body: Digestive System",
                "sw": "Human Body: Digestive System"
              },
              "description": {
                "en": "Identify the main organs of the human digestive system, describe their functions in the digestion and absorption of nutrients, and adopt healthy dietary habits that support digestive health.",
                "sw": "Identify the main organs of the human digestive system, describe their functions in the digestion and absorption of nutrients, and adopt healthy dietary habits that support digestive health."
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
                  "id": "mission-g4-sci-u4-m1",
                  "subStrandId": "substrand-g4-sci-u4",
                  "order": 1,
                  "title": {
                    "en": "Journey Through the Digestive Tract",
                    "sw": "Journey Through the Digestive Tract"
                  },
                  "description": {
                    "en": "Follow the amazing path of food from the mouth down to the small and large intestines!",
                    "sw": "Journey Through the Digestive Tract"
                  },
                  "storyContext": {
                    "en": "Follow the amazing path of food from the mouth down to the small and large intestines!",
                    "sw": "Journey Through the Digestive Tract"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u4-m2",
                  "subStrandId": "substrand-g4-sci-u4",
                  "order": 2,
                  "title": {
                    "en": "Healthy Digestion & Nutrition Champion",
                    "sw": "Healthy Digestion & Nutrition Champion"
                  },
                  "description": {
                    "en": "Master nutrient absorption, water balance, and dietary habits that keep your tummy happy!",
                    "sw": "Healthy Digestion & Nutrition Champion"
                  },
                  "storyContext": {
                    "en": "Master nutrient absorption, water balance, and dietary habits that keep your tummy happy!",
                    "sw": "Healthy Digestion & Nutrition Champion"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-sci-matter-energy",
          "subjectId": "la-science-g4",
          "code": "SCI-STR-04",
          "title": {
            "en": "Matter, Force & Energy",
            "sw": "Mada, Kani na Nishati"
          },
          "description": {
            "en": "States of matter, changes of state, forces (pushes and pulls), and simple machines.",
            "sw": "Mada, Kani na Nishati"
          },
          "icon": "zap",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-sci-u9",
              "strandId": "strand-sci-matter-energy",
              "code": "SCI-STR-04-SS1",
              "title": {
                "en": "States of Matter: Solids, Liquids & Gases",
                "sw": "States of Matter: Solids, Liquids & Gases"
              },
              "description": {
                "en": "Identify and classify common substances into solids, liquids, and gases based on observable properties; investigate changes of state including melting, freezing, evaporation, and condensation through heat transfer; and apply these concepts to everyday Kenyan practical situations.",
                "sw": "Identify and classify common substances into solids, liquids, and gases based on observable properties; investigate changes of state including melting, freezing, evaporation, and condensation through heat transfer; and apply these concepts to everyday Kenyan practical situations."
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
                  "id": "mission-g4-sci-u9-m1",
                  "subStrandId": "substrand-g4-sci-u9",
                  "order": 1,
                  "title": {
                    "en": "States of Matter Explorers",
                    "sw": "States of Matter Explorers"
                  },
                  "description": {
                    "en": "Investigate solids, liquids, and gases, discovering their distinctive shapes, volumes, and flow properties!",
                    "sw": "States of Matter Explorers"
                  },
                  "storyContext": {
                    "en": "Investigate solids, liquids, and gases, discovering their distinctive shapes, volumes, and flow properties!",
                    "sw": "States of Matter Explorers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u9-m2",
                  "subStrandId": "substrand-g4-sci-u9",
                  "order": 2,
                  "title": {
                    "en": "Change of State Champions",
                    "sw": "Change of State Champions"
                  },
                  "description": {
                    "en": "Master melting, freezing, evaporation, and condensation across Kenyan homes, farms, and science labs!",
                    "sw": "Change of State Champions"
                  },
                  "storyContext": {
                    "en": "Master melting, freezing, evaporation, and condensation across Kenyan homes, farms, and science labs!",
                    "sw": "Change of State Champions"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-sci-u10",
              "strandId": "strand-sci-matter-energy",
              "code": "SCI-STR-04-SS2",
              "title": {
                "en": "Force & Simple Machines",
                "sw": "Force & Simple Machines"
              },
              "description": {
                "en": "Explore forces in the immediate environment including pushes, pulls, friction, and gravity; investigate how forces change the motion, speed, direction, and shape of objects; construct and use simple machines such as levers, inclined planes, and wheelbarrows to make work easier while maintaining strict tool safety.",
                "sw": "Explore forces in the immediate environment including pushes, pulls, friction, and gravity; investigate how forces change the motion, speed, direction, and shape of objects; construct and use simple machines such as levers, inclined planes, and wheelbarrows to make work easier while maintaining strict tool safety."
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
                  "id": "mission-g4-sci-u10-m1",
                  "subStrandId": "substrand-g4-sci-u10",
                  "order": 1,
                  "title": {
                    "en": "Force Pioneers & Motion Detectives",
                    "sw": "Force Pioneers & Motion Detectives"
                  },
                  "description": {
                    "en": "Investigate pushes, pulls, friction, and gravity to discover how forces shape and control everyday motion!",
                    "sw": "Force Pioneers & Motion Detectives"
                  },
                  "storyContext": {
                    "en": "Investigate pushes, pulls, friction, and gravity to discover how forces shape and control everyday motion!",
                    "sw": "Force Pioneers & Motion Detectives"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-sci-u10-m2",
                  "subStrandId": "substrand-g4-sci-u10",
                  "order": 2,
                  "title": {
                    "en": "Master of Simple Machines",
                    "sw": "Master of Simple Machines"
                  },
                  "description": {
                    "en": "Harness ramps, levers, and wheelbarrows to conquer heavy loads with ease and practice workbench safety!",
                    "sw": "Master of Simple Machines"
                  },
                  "storyContext": {
                    "en": "Harness ramps, levers, and wheelbarrows to conquer heavy loads with ease and practice workbench safety!",
                    "sw": "Master of Simple Machines"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-kiswahili-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-KISW",
      "title": {
        "en": "Kiswahili",
        "sw": "Kiswahili Sanifu"
      },
      "description": {
        "en": "Kusoma, sarufi, msamiati na utamaduni wa jamii zetu nchini Kenya.",
        "sw": "Mtaala wa Kiswahili Sanifu kwa Grade 4"
      },
      "icon": "Languages",
      "color": "#0D9488",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 3,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-kisw-sarufi",
          "subjectId": "la-kiswahili-g4",
          "code": "KISW-STR-01",
          "title": {
            "en": "Sarufi na Matumizi ya Lugha",
            "sw": "Sarufi"
          },
          "description": {
            "en": "Nomino (ngeli), vitendo, nyakati, na vihusishi katika lugha yetu.",
            "sw": "Sarufi"
          },
          "icon": "book",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-ngeli",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS1",
              "title": {
                "en": "Ngeli za Nomino (A-WA & KI-VI)",
                "sw": "Ngeli za Nomino (A-WA & KI-VI)"
              },
              "description": {
                "en": "Kutambua ngeli za viumbe hai na vitu visivyo na uhai katika sentensi.",
                "sw": "Kutambua ngeli za viumbe hai na vitu visivyo na uhai katika sentensi."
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
                  "id": "mission-kisw-01-ngeli",
                  "subStrandId": "substrand-ngeli",
                  "order": 1,
                  "title": {
                    "en": "Bingwa wa Ngeli za Kiswahili",
                    "sw": "Safari ya Ngeli za Kiswahili"
                  },
                  "description": {
                    "en": "Chunguza sentensi fasaha ukitumia ngeli ya A-WA na KI-VI. Jenga sentensi sahihi zinazompendeza Mwalimu!",
                    "sw": "Safari ya Ngeli za Kiswahili"
                  },
                  "storyContext": {
                    "en": "Chunguza sentensi fasaha ukitumia ngeli ya A-WA na KI-VI. Jenga sentensi sahihi zinazompendeza Mwalimu!",
                    "sw": "Safari ya Ngeli za Kiswahili"
                  },
                  "characterName": "Juma",
                  "characterAvatar": "monkey",
                  "difficulty": 2,
                  "xpReward": 40,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kiswahili-star",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u1",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS2",
              "title": {
                "en": "Usafi wa Mwili na Mavazi",
                "sw": "Usafi wa Mwili na Mavazi"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa usafi wa kibinafsi, viwakilishi nafsi (mimi, wewe, yeye, sisi, ninyi, wao), na upatanisho wa kisarufi katika ngeli ya A-WA.",
                "sw": "Kutambua na kutumia msamiati wa usafi wa kibinafsi, viwakilishi nafsi (mimi, wewe, yeye, sisi, ninyi, wao), na upatanisho wa kisarufi katika ngeli ya A-WA."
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
                  "id": "mission-g4-kisw-u1-m1",
                  "subStrandId": "substrand-g4-kisw-u1",
                  "order": 1,
                  "title": {
                    "en": "Msako wa Usafi na Vifaa vya Mwili",
                    "sw": "Msako wa Usafi na Vifaa vya Mwili"
                  },
                  "description": {
                    "en": "Tambua vifaa vya usafi, shinda maswali ya msamiati, na ujifunze kanuni bora za afya ya mwili!",
                    "sw": "Msako wa Usafi na Vifaa vya Mwili"
                  },
                  "storyContext": {
                    "en": "Tambua vifaa vya usafi, shinda maswali ya msamiati, na ujifunze kanuni bora za afya ya mwili!",
                    "sw": "Msako wa Usafi na Vifaa vya Mwili"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u1-m2",
                  "subStrandId": "substrand-g4-kisw-u1",
                  "order": 2,
                  "title": {
                    "en": "Safari ya Nafsi na Ngeli ya A-WA",
                    "sw": "Safari ya Nafsi na Ngeli ya A-WA"
                  },
                  "description": {
                    "en": "Jizoeze viwakilishi nafsi (mimi, wewe, yeye, sisi) na upatanisho wa ngeli ya A-WA katika sentensi sahihi!",
                    "sw": "Safari ya Nafsi na Ngeli ya A-WA"
                  },
                  "storyContext": {
                    "en": "Jizoeze viwakilishi nafsi (mimi, wewe, yeye, sisi) na upatanisho wa ngeli ya A-WA katika sentensi sahihi!",
                    "sw": "Safari ya Nafsi na Ngeli ya A-WA"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u2",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS3",
              "title": {
                "en": "Familia Yetu",
                "sw": "Familia Yetu"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa mahusiano katika familia ya kinasaba na ya kupanuka, pamoja na vivumishi viashiria (vionyeshi) na heshima ya kifamilia.",
                "sw": "Kutambua na kutumia msamiati wa mahusiano katika familia ya kinasaba na ya kupanuka, pamoja na vivumishi viashiria (vionyeshi) na heshima ya kifamilia."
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
                  "id": "mission-g4-kisw-u2-m1",
                  "subStrandId": "substrand-g4-kisw-u2",
                  "order": 1,
                  "title": {
                    "en": "Ukoo Wetu na Mahusiano Bora",
                    "sw": "Ukoo Wetu na Mahusiano Bora"
                  },
                  "description": {
                    "en": "Jifunze majina ya ndugu na jamaa katika familia ya msingi na familia ya kupanuka!",
                    "sw": "Ukoo Wetu na Mahusiano Bora"
                  },
                  "storyContext": {
                    "en": "Jifunze majina ya ndugu na jamaa katika familia ya msingi na familia ya kupanuka!",
                    "sw": "Ukoo Wetu na Mahusiano Bora"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u2-m2",
                  "subStrandId": "substrand-g4-kisw-u2",
                  "order": 2,
                  "title": {
                    "en": "Ustadi wa Vivumishi Viashiria",
                    "sw": "Ustadi wa Vivumishi Viashiria"
                  },
                  "description": {
                    "en": "Tambua na utumie viashiria vya ukaribu na umbali kwa ufasaha katika ngeli tofauti!",
                    "sw": "Ustadi wa Vivumishi Viashiria"
                  },
                  "storyContext": {
                    "en": "Tambua na utumie viashiria vya ukaribu na umbali kwa ufasaha katika ngeli tofauti!",
                    "sw": "Ustadi wa Vivumishi Viashiria"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u3",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS4",
              "title": {
                "en": "Shule Yetu",
                "sw": "Shule Yetu"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa mazingira ya shule, vifaa vya masomo, majukumu ya viongozi wa shule, pamoja na kanuni za umoja na wingi katika ngeli mbalimbali.",
                "sw": "Kutambua na kutumia msamiati wa mazingira ya shule, vifaa vya masomo, majukumu ya viongozi wa shule, pamoja na kanuni za umoja na wingi katika ngeli mbalimbali."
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
                  "id": "mission-g4-kisw-u3-m1",
                  "subStrandId": "substrand-g4-kisw-u3",
                  "order": 1,
                  "title": {
                    "en": "Ziara ya Shuleni na Vifaa vya Darasa",
                    "sw": "Ziara ya Shuleni na Vifaa vya Darasa"
                  },
                  "description": {
                    "en": "Tambua sehemu mbalimbali za shule na vifaa muhimu vinavyotumiwa darasani!",
                    "sw": "Ziara ya Shuleni na Vifaa vya Darasa"
                  },
                  "storyContext": {
                    "en": "Tambua sehemu mbalimbali za shule na vifaa muhimu vinavyotumiwa darasani!",
                    "sw": "Ziara ya Shuleni na Vifaa vya Darasa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u3-m2",
                  "subStrandId": "substrand-g4-kisw-u3",
                  "order": 2,
                  "title": {
                    "en": "Ubingwa wa Umoja na Wingi",
                    "sw": "Ubingwa wa Umoja na Wingi"
                  },
                  "description": {
                    "en": "Badilisha maneno na sentensi kwa usahihi kutoka umoja hadi wingi katika ngeli mbalimbali!",
                    "sw": "Ubingwa wa Umoja na Wingi"
                  },
                  "storyContext": {
                    "en": "Badilisha maneno na sentensi kwa usahihi kutoka umoja hadi wingi katika ngeli mbalimbali!",
                    "sw": "Ubingwa wa Umoja na Wingi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u4",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS5",
              "title": {
                "en": "Mavazi na Vyakula vya Asili",
                "sw": "Mavazi na Vyakula vya Asili"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa mavazi ya kitamaduni na kisasa, vyakula asilia vya jamii mbalimbali nchini Kenya, pamoja na upatanisho wa kisarufi katika ngeli ya KI-VI.",
                "sw": "Kutambua na kutumia msamiati wa mavazi ya kitamaduni na kisasa, vyakula asilia vya jamii mbalimbali nchini Kenya, pamoja na upatanisho wa kisarufi katika ngeli ya KI-VI."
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
                  "id": "mission-g4-kisw-u4-m1",
                  "subStrandId": "substrand-g4-kisw-u4",
                  "order": 1,
                  "title": {
                    "en": "Utajiri wa Mavazi na Vyakula Asilia",
                    "sw": "Utajiri wa Mavazi na Vyakula Asilia"
                  },
                  "description": {
                    "en": "Tambua mavazi ya kitamaduni na vyakula asilia vya jamii tofauti za Kenya!",
                    "sw": "Utajiri wa Mavazi na Vyakula Asilia"
                  },
                  "storyContext": {
                    "en": "Tambua mavazi ya kitamaduni na vyakula asilia vya jamii tofauti za Kenya!",
                    "sw": "Utajiri wa Mavazi na Vyakula Asilia"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u4-m2",
                  "subStrandId": "substrand-g4-kisw-u4",
                  "order": 2,
                  "title": {
                    "en": "Ubingwa wa Ngeli ya KI-VI",
                    "sw": "Ubingwa wa Ngeli ya KI-VI"
                  },
                  "description": {
                    "en": "Tunga sentensi na kamilisha upatanisho sahihi wa kisarufi katika ngeli ya KI-VI!",
                    "sw": "Ubingwa wa Ngeli ya KI-VI"
                  },
                  "storyContext": {
                    "en": "Tunga sentensi na kamilisha upatanisho sahihi wa kisarufi katika ngeli ya KI-VI!",
                    "sw": "Ubingwa wa Ngeli ya KI-VI"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u5",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS6",
              "title": {
                "en": "Afya na Lishe Bora",
                "sw": "Afya na Lishe Bora"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa afya, mlo kamili, magonjwa na kinga, pamoja na matumizi sahihi ya vitenzi na nyakati: wakati uliopo (-na-), uliopita (-li-), na ujao (-ta-).",
                "sw": "Kutambua na kutumia msamiati wa afya, mlo kamili, magonjwa na kinga, pamoja na matumizi sahihi ya vitenzi na nyakati: wakati uliopo (-na-), uliopita (-li-), na ujao (-ta-)."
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
                  "id": "mission-g4-kisw-u5-m1",
                  "subStrandId": "substrand-g4-kisw-u5",
                  "order": 1,
                  "title": {
                    "en": "Klabu ya Afya na Mlo Kamili",
                    "sw": "Klabu ya Afya na Mlo Kamili"
                  },
                  "description": {
                    "en": "Jifunze makundi ya vyakula vya mlo kamili na majukumu ya wataalamu wa afya!",
                    "sw": "Klabu ya Afya na Mlo Kamili"
                  },
                  "storyContext": {
                    "en": "Jifunze makundi ya vyakula vya mlo kamili na majukumu ya wataalamu wa afya!",
                    "sw": "Klabu ya Afya na Mlo Kamili"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u5-m2",
                  "subStrandId": "substrand-g4-kisw-u5",
                  "order": 2,
                  "title": {
                    "en": "Umahiri wa Nyakati: NA, LI, TA",
                    "sw": "Umahiri wa Nyakati: NA, LI, TA"
                  },
                  "description": {
                    "en": "Tambua na utumie viambishi vya wakati uliopo, uliopita na ujao katika vitenzi!",
                    "sw": "Umahiri wa Nyakati: NA, LI, TA"
                  },
                  "storyContext": {
                    "en": "Tambua na utumie viambishi vya wakati uliopo, uliopita na ujao katika vitenzi!",
                    "sw": "Umahiri wa Nyakati: NA, LI, TA"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u6",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS7",
              "title": {
                "en": "Sokoni na Biashara",
                "sw": "Sokoni na Biashara"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa shughuli za kibiashara sokoni, matumizi ya pesa za Kenya, mizani na vipimo, pamoja na upatanisho sahihi wa ngeli ya LI-YA.",
                "sw": "Kutambua na kutumia msamiati wa shughuli za kibiashara sokoni, matumizi ya pesa za Kenya, mizani na vipimo, pamoja na upatanisho sahihi wa ngeli ya LI-YA."
              },
              "order": 7,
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
                  "id": "mission-g4-kisw-u6-m1",
                  "subStrandId": "substrand-g4-kisw-u6",
                  "order": 1,
                  "title": {
                    "en": "Shughuli za Kibiashara Sokoni",
                    "sw": "Shughuli za Kibiashara Sokoni"
                  },
                  "description": {
                    "en": "Tambua msamiati wa biashara, matumizi ya pesa, na heshima kati ya mnunuzi na muuzaji!",
                    "sw": "Shughuli za Kibiashara Sokoni"
                  },
                  "storyContext": {
                    "en": "Tambua msamiati wa biashara, matumizi ya pesa, na heshima kati ya mnunuzi na muuzaji!",
                    "sw": "Shughuli za Kibiashara Sokoni"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u6-m2",
                  "subStrandId": "substrand-g4-kisw-u6",
                  "order": 2,
                  "title": {
                    "en": "Ustadi wa Ngeli ya LI-YA",
                    "sw": "Ustadi wa Ngeli ya LI-YA"
                  },
                  "description": {
                    "en": "Tunga na badilisha sentensi kwa ufasaha katika umoja na wingi wa ngeli ya LI-YA!",
                    "sw": "Ustadi wa Ngeli ya LI-YA"
                  },
                  "storyContext": {
                    "en": "Tunga na badilisha sentensi kwa ufasaha katika umoja na wingi wa ngeli ya LI-YA!",
                    "sw": "Ustadi wa Ngeli ya LI-YA"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u7",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS8",
              "title": {
                "en": "Wanyamapori na Utalii",
                "sw": "Wanyamapori na Utalii"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa wanyamapori, hifadhi za kitaifa, faida za utalii nchini Kenya na utunzaji wa wanyama, pamoja na vivumishi vya sifa na upatanisho wake wa kisarufi.",
                "sw": "Kutambua na kutumia msamiati wa wanyamapori, hifadhi za kitaifa, faida za utalii nchini Kenya na utunzaji wa wanyama, pamoja na vivumishi vya sifa na upatanisho wake wa kisarufi."
              },
              "order": 8,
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
                  "id": "mission-g4-kisw-u7-m1",
                  "subStrandId": "substrand-g4-kisw-u7",
                  "order": 1,
                  "title": {
                    "en": "Safari ya Hifadhi za Wanyamapori",
                    "sw": "Safari ya Hifadhi za Wanyamapori"
                  },
                  "description": {
                    "en": "Gundua wanyamapori watano wakubwa wa Kenya na umuhimu wa kuwatunza!",
                    "sw": "Safari ya Hifadhi za Wanyamapori"
                  },
                  "storyContext": {
                    "en": "Gundua wanyamapori watano wakubwa wa Kenya na umuhimu wa kuwatunza!",
                    "sw": "Safari ya Hifadhi za Wanyamapori"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u7-m2",
                  "subStrandId": "substrand-g4-kisw-u7",
                  "order": 2,
                  "title": {
                    "en": "Ubingwa wa Vivumishi vya Sifa",
                    "sw": "Ubingwa wa Vivumishi vya Sifa"
                  },
                  "description": {
                    "en": "Tambua na utumie vivumishi vya sifa kwa usahihi wa kisarufi katika ngeli mbalimbali!",
                    "sw": "Ubingwa wa Vivumishi vya Sifa"
                  },
                  "storyContext": {
                    "en": "Tambua na utumie vivumishi vya sifa kwa usahihi wa kisarufi katika ngeli mbalimbali!",
                    "sw": "Ubingwa wa Vivumishi vya Sifa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u8",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS9",
              "title": {
                "en": "Mazingira Yetu na Upandaji Miti",
                "sw": "Mazingira Yetu na Upandaji Miti"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa uhifadhi wa mazingira, upandaji miti, kitalu cha miche, kuzuia mmomonyoko wa udongo, pamoja na kauli ya kutenda na kutendwa katika vitenzi.",
                "sw": "Kutambua na kutumia msamiati wa uhifadhi wa mazingira, upandaji miti, kitalu cha miche, kuzuia mmomonyoko wa udongo, pamoja na kauli ya kutenda na kutendwa katika vitenzi."
              },
              "order": 9,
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
                  "id": "mission-g4-kisw-u8-m1",
                  "subStrandId": "substrand-g4-kisw-u8",
                  "order": 1,
                  "title": {
                    "en": "Mashujaa wa Utunzaji Mazingira",
                    "sw": "Mashujaa wa Utunzaji Mazingira"
                  },
                  "description": {
                    "en": "Jifunze msamiati wa mazingira, kitalu cha miti na umuhimu wa kufuata nyayo za Wangari Maathai!",
                    "sw": "Mashujaa wa Utunzaji Mazingira"
                  },
                  "storyContext": {
                    "en": "Jifunze msamiati wa mazingira, kitalu cha miti na umuhimu wa kufuata nyayo za Wangari Maathai!",
                    "sw": "Mashujaa wa Utunzaji Mazingira"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u8-m2",
                  "subStrandId": "substrand-g4-kisw-u8",
                  "order": 2,
                  "title": {
                    "en": "Ubingwa wa Kutenda na Kutendwa",
                    "sw": "Ubingwa wa Kutenda na Kutendwa"
                  },
                  "description": {
                    "en": "Badilisha vitenzi na sentensi kutoka kauli ya kutenda hadi kauli ya kutendwa kwa usahihi!",
                    "sw": "Ubingwa wa Kutenda na Kutendwa"
                  },
                  "storyContext": {
                    "en": "Badilisha vitenzi na sentensi kutoka kauli ya kutenda hadi kauli ya kutendwa kwa usahihi!",
                    "sw": "Ubingwa wa Kutenda na Kutendwa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-kisw-u9",
              "strandId": "strand-kisw-sarufi",
              "code": "KISW-STR-01-SS10",
              "title": {
                "en": "Usafiri na Usalama Barabarani",
                "sw": "Usafiri na Usalama Barabarani"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa vyombo vya usafiri nchini Kenya, sheria za usalama barabarani, na vihusishi vya mahali na mwelekeo katika sentensi sahihi.",
                "sw": "Kutambua na kutumia msamiati wa vyombo vya usafiri nchini Kenya, sheria za usalama barabarani, na vihusishi vya mahali na mwelekeo katika sentensi sahihi."
              },
              "order": 10,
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
                  "id": "mission-g4-kisw-u9-m1",
                  "subStrandId": "substrand-g4-kisw-u9",
                  "order": 1,
                  "title": {
                    "en": "Mabingwa wa Usalama Barabarani",
                    "sw": "Mabingwa wa Usalama Barabarani"
                  },
                  "description": {
                    "en": "Tambua vyombo vya usafiri, sheria za trafiki na jinsi ya kuvuka barabara salama!",
                    "sw": "Mabingwa wa Usalama Barabarani"
                  },
                  "storyContext": {
                    "en": "Tambua vyombo vya usafiri, sheria za trafiki na jinsi ya kuvuka barabara salama!",
                    "sw": "Mabingwa wa Usalama Barabarani"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u9-m2",
                  "subStrandId": "substrand-g4-kisw-u9",
                  "order": 2,
                  "title": {
                    "en": "Ustadi wa Vihusishi vya Mahali",
                    "sw": "Ustadi wa Vihusishi vya Mahali"
                  },
                  "description": {
                    "en": "Tumia vihusishi vya mahali na mwelekeo kwa usahihi katika kueleza maeneo na mwendo!",
                    "sw": "Ustadi wa Vihusishi vya Mahali"
                  },
                  "storyContext": {
                    "en": "Tumia vihusishi vya mahali na mwelekeo kwa usahihi katika kueleza maeneo na mwendo!",
                    "sw": "Ustadi wa Vihusishi vya Mahali"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-kisw-kusoma",
          "subjectId": "la-kiswahili-g4",
          "code": "KISW-STR-02",
          "title": {
            "en": "Kusoma na Kuelewa",
            "sw": "Ufahamu"
          },
          "description": {
            "en": "Hadithi za kitamaduni, hekaya za Sungura na Fisi, na ufahamu wa kina.",
            "sw": "Ufahamu"
          },
          "icon": "bookmark",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": []
        },
        {
          "id": "strand-g4-kisw-kusikiliza",
          "subjectId": "la-kiswahili-g4",
          "code": "KISW-STR-03",
          "title": {
            "en": "Kusikiliza na Kuzungumza",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Kutamka sauti ipasavyo, maamkizi na mazungumzo ya heshima katika miktadha mbalimbali.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": []
        },
        {
          "id": "strand-g4-kisw-kuandika",
          "subjectId": "la-kiswahili-g4",
          "code": "KISW-STR-04",
          "title": {
            "en": "Kuandika",
            "sw": "Kuandika"
          },
          "description": {
            "en": "Mwandiko nadhifu, uakifishaji sahihi, insha za maelezo, na barua za kirafiki.",
            "sw": "Kuandika"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-kisw-u10",
              "strandId": "strand-g4-kisw-kuandika",
              "code": "KISW-STR-04-SS1",
              "title": {
                "en": "Haki za Watoto na Ushirikiano",
                "sw": "Haki za Watoto na Ushirikiano"
              },
              "description": {
                "en": "Kutambua na kutumia msamiati wa haki na wajibu wa mtoto nchini Kenya, matumizi ya viunganishi vya kisarufi (lakini, kwa sababu, ingawa, kwa hivyo), na muundo wa uandishi wa barua ya kirafiki.",
                "sw": "Kutambua na kutumia msamiati wa haki na wajibu wa mtoto nchini Kenya, matumizi ya viunganishi vya kisarufi (lakini, kwa sababu, ingawa, kwa hivyo), na muundo wa uandishi wa barua ya kirafiki."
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
                  "id": "mission-g4-kisw-u10-m1",
                  "subStrandId": "substrand-g4-kisw-u10",
                  "order": 1,
                  "title": {
                    "en": "Watetezi wa Haki za Watoto",
                    "sw": "Watetezi wa Haki za Watoto"
                  },
                  "description": {
                    "en": "Tambua haki zako za kikatiba na wajibu wako kama mtoto mwema na mzalendo!",
                    "sw": "Watetezi wa Haki za Watoto"
                  },
                  "storyContext": {
                    "en": "Tambua haki zako za kikatiba na wajibu wako kama mtoto mwema na mzalendo!",
                    "sw": "Watetezi wa Haki za Watoto"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-kisw-u10-m2",
                  "subStrandId": "substrand-g4-kisw-u10",
                  "order": 2,
                  "title": {
                    "en": "Ubingwa wa Viunganishi na Barua",
                    "sw": "Ubingwa wa Viunganishi na Barua"
                  },
                  "description": {
                    "en": "Unganisha sentensi kwa viunganishi sahihi na kamilisha sehemu za barua ya kirafiki!",
                    "sw": "Ubingwa wa Viunganishi na Barua"
                  },
                  "storyContext": {
                    "en": "Unganisha sentensi kwa viunganishi sahihi na kamilisha sehemu za barua ya kirafiki!",
                    "sw": "Ubingwa wa Viunganishi na Barua"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-english-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-ENGL",
      "title": {
        "en": "English Language",
        "sw": "Lugha ya Kiingereza"
      },
      "description": {
        "en": "Reading comprehension, grammar, creative storytelling and communication.",
        "sw": "Mtaala wa Lugha ya Kiingereza kwa Grade 4"
      },
      "icon": "BookOpen",
      "color": "#3b82f6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 4,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-eng-reading",
          "subjectId": "la-english-g4",
          "code": "ENG-STR-01",
          "title": {
            "en": "Reading & Comprehension",
            "sw": "Kusoma Kiingereza"
          },
          "description": {
            "en": "Informational texts, Kenyan wildlife sanctuaries, and moral fables.",
            "sw": "Kusoma Kiingereza"
          },
          "icon": "align-left",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": []
        },
        {
          "id": "strand-g4-eng-listening",
          "subjectId": "la-english-g4",
          "code": "ENG-STR-01",
          "title": {
            "en": "Listening and Speaking",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Pronunciation, oral fluency, attentive listening, conversational etiquette, and vocabulary in everyday Kenyan contexts.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": []
        },
        {
          "id": "strand-g4-eng-grammar",
          "subjectId": "la-english-g4",
          "code": "ENG-STR-03",
          "title": {
            "en": "Language Structures and Functions",
            "sw": "Miundo ya Lugha na Sarufi"
          },
          "description": {
            "en": "Mastering English grammar in use: common and proper nouns, articles, pronouns, verb tenses, adjectives, prepositions, and adverbs.",
            "sw": "Miundo ya Lugha na Sarufi"
          },
          "icon": "puzzle",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-eng-u1",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS1",
              "title": {
                "en": "You and Your School",
                "sw": "You and Your School"
              },
              "description": {
                "en": "Recognizing common and proper nouns, using articles 'a', 'an', and 'the' accurately, practicing polite classroom introductions, and observing school regulations.",
                "sw": "Recognizing common and proper nouns, using articles 'a', 'an', and 'the' accurately, practicing polite classroom introductions, and observing school regulations."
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
                  "id": "mission-g4-eng-u1-m1",
                  "subStrandId": "substrand-g4-eng-u1",
                  "order": 1,
                  "title": {
                    "en": "The School Compound Word Quest",
                    "sw": "The School Compound Word Quest"
                  },
                  "description": {
                    "en": "Hunt for common and proper nouns across the schoolyard, spot capital letters, and sort school items!",
                    "sw": "The School Compound Word Quest"
                  },
                  "storyContext": {
                    "en": "Hunt for common and proper nouns across the schoolyard, spot capital letters, and sort school items!",
                    "sw": "The School Compound Word Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u1-m2",
                  "subStrandId": "substrand-g4-eng-u1",
                  "order": 2,
                  "title": {
                    "en": "Master of Articles & School Grammar",
                    "sw": "Master of Articles & School Grammar"
                  },
                  "description": {
                    "en": "Master 'a', 'an', and 'the', build polite sentences, and practice courteous school etiquette!",
                    "sw": "Master of Articles & School Grammar"
                  },
                  "storyContext": {
                    "en": "Master 'a', 'an', and 'the', build polite sentences, and practice courteous school etiquette!",
                    "sw": "Master of Articles & School Grammar"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u2",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS2",
              "title": {
                "en": "Family and Home",
                "sw": "Family and Home"
              },
              "description": {
                "en": "Describing family relationships, using possessive adjectives (my, your, his, her, our, their), mastering simple present tense for daily household routines, and appreciating shared family responsibilities.",
                "sw": "Describing family relationships, using possessive adjectives (my, your, his, her, our, their), mastering simple present tense for daily household routines, and appreciating shared family responsibilities."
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
                  "id": "mission-g4-eng-u2-m1",
                  "subStrandId": "substrand-g4-eng-u2",
                  "order": 1,
                  "title": {
                    "en": "The Homestead Family Quest",
                    "sw": "The Homestead Family Quest"
                  },
                  "description": {
                    "en": "Explore family tree relationships, master possessive adjectives, and describe ownership around the home!",
                    "sw": "The Homestead Family Quest"
                  },
                  "storyContext": {
                    "en": "Explore family tree relationships, master possessive adjectives, and describe ownership around the home!",
                    "sw": "The Homestead Family Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u2-m2",
                  "subStrandId": "substrand-g4-eng-u2",
                  "order": 2,
                  "title": {
                    "en": "Home Chores & Present Tense Safari",
                    "sw": "Home Chores & Present Tense Safari"
                  },
                  "description": {
                    "en": "Apply correct verb endings (-s/-es) in the simple present tense and celebrate shared home duties!",
                    "sw": "Home Chores & Present Tense Safari"
                  },
                  "storyContext": {
                    "en": "Apply correct verb endings (-s/-es) in the simple present tense and celebrate shared home duties!",
                    "sw": "Home Chores & Present Tense Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u3",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS3",
              "title": {
                "en": "Etiquette and Good Manners",
                "sw": "Etiquette and Good Manners"
              },
              "description": {
                "en": "Using polite expressions (please, thank you, excuse me, sorry, you are welcome), modal verbs for courteous requests (may, can, could), respectful telephone etiquette, and showing respect to peers and elders.",
                "sw": "Using polite expressions (please, thank you, excuse me, sorry, you are welcome), modal verbs for courteous requests (may, can, could), respectful telephone etiquette, and showing respect to peers and elders."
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
                  "id": "mission-g4-eng-u3-m1",
                  "subStrandId": "substrand-g4-eng-u3",
                  "order": 1,
                  "title": {
                    "en": "The Magic Words Courteous Quest",
                    "sw": "The Magic Words Courteous Quest"
                  },
                  "description": {
                    "en": "Practice polite expressions, apologize gracefully, and show appreciation in everyday Kenyan situations!",
                    "sw": "The Magic Words Courteous Quest"
                  },
                  "storyContext": {
                    "en": "Practice polite expressions, apologize gracefully, and show appreciation in everyday Kenyan situations!",
                    "sw": "The Magic Words Courteous Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u3-m2",
                  "subStrandId": "substrand-g4-eng-u3",
                  "order": 2,
                  "title": {
                    "en": "Polite Requests & Phone Safari",
                    "sw": "Polite Requests & Phone Safari"
                  },
                  "description": {
                    "en": "Master 'May', 'Could', and 'Can', practice telephone etiquette, and speak respectfully to elders!",
                    "sw": "Polite Requests & Phone Safari"
                  },
                  "storyContext": {
                    "en": "Master 'May', 'Could', and 'Can', practice telephone etiquette, and speak respectfully to elders!",
                    "sw": "Polite Requests & Phone Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u4",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS4",
              "title": {
                "en": "Nutrition and Healthy Eating",
                "sw": "Nutrition and Healthy Eating"
              },
              "description": {
                "en": "Differentiating countable and uncountable food nouns, applying quantifiers (many, much, a few, a little, some, any), and understanding balanced diet vocabulary in Kenyan homes.",
                "sw": "Differentiating countable and uncountable food nouns, applying quantifiers (many, much, a few, a little, some, any), and understanding balanced diet vocabulary in Kenyan homes."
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
                  "id": "mission-g4-eng-u4-m1",
                  "subStrandId": "substrand-g4-eng-u4",
                  "order": 1,
                  "title": {
                    "en": "The Healthy Market Basket Quest",
                    "sw": "The Healthy Market Basket Quest"
                  },
                  "description": {
                    "en": "Sort market foods into countable and uncountable nouns, and master containers and measures!",
                    "sw": "The Healthy Market Basket Quest"
                  },
                  "storyContext": {
                    "en": "Sort market foods into countable and uncountable nouns, and master containers and measures!",
                    "sw": "The Healthy Market Basket Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u4-m2",
                  "subStrandId": "substrand-g4-eng-u4",
                  "order": 2,
                  "title": {
                    "en": "Master of Quantifiers & Food Safari",
                    "sw": "Master of Quantifiers & Food Safari"
                  },
                  "description": {
                    "en": "Use 'many', 'much', 'a few', and 'a little' accurately to plan delicious and nutritious Kenyan meals!",
                    "sw": "Master of Quantifiers & Food Safari"
                  },
                  "storyContext": {
                    "en": "Use 'many', 'much', 'a few', and 'a little' accurately to plan delicious and nutritious Kenyan meals!",
                    "sw": "Master of Quantifiers & Food Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u5",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS5",
              "title": {
                "en": "Wild Animals and Conservation",
                "sw": "Wild Animals and Conservation"
              },
              "description": {
                "en": "Comparing animals using regular and irregular comparative and superlative adjectives, understanding wildlife conservation, and valuing Kenyan national parks and game reserves.",
                "sw": "Comparing animals using regular and irregular comparative and superlative adjectives, understanding wildlife conservation, and valuing Kenyan national parks and game reserves."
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
                  "id": "mission-g4-eng-u5-m1",
                  "subStrandId": "substrand-g4-eng-u5",
                  "order": 1,
                  "title": {
                    "en": "The Great Safari Adjective Challenge",
                    "sw": "The Great Safari Adjective Challenge"
                  },
                  "description": {
                    "en": "Compare savanna animals using faster, heavier, biggest, and best, and master degrees of comparison!",
                    "sw": "The Great Safari Adjective Challenge"
                  },
                  "storyContext": {
                    "en": "Compare savanna animals using faster, heavier, biggest, and best, and master degrees of comparison!",
                    "sw": "The Great Safari Adjective Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u5-m2",
                  "subStrandId": "substrand-g4-eng-u5",
                  "order": 2,
                  "title": {
                    "en": "Wildlife Rangers Conservation Quest",
                    "sw": "Wildlife Rangers Conservation Quest"
                  },
                  "description": {
                    "en": "Learn about KWS rangers, national parks, anti-poaching rules, and protecting our natural heritage!",
                    "sw": "Wildlife Rangers Conservation Quest"
                  },
                  "storyContext": {
                    "en": "Learn about KWS rangers, national parks, anti-poaching rules, and protecting our natural heritage!",
                    "sw": "Wildlife Rangers Conservation Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u6",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS6",
              "title": {
                "en": "Technology and Communication",
                "sw": "Technology and Communication"
              },
              "description": {
                "en": "Using the past simple tense for regular (-ed/-d) and irregular verbs, exploring communication gadgets (smartphones, radio, TV, computers), and practicing safe digital citizenship.",
                "sw": "Using the past simple tense for regular (-ed/-d) and irregular verbs, exploring communication gadgets (smartphones, radio, TV, computers), and practicing safe digital citizenship."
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
                  "id": "mission-g4-eng-u6-m1",
                  "subStrandId": "substrand-g4-eng-u6",
                  "order": 1,
                  "title": {
                    "en": "The Digital Messenger Quest",
                    "sw": "The Digital Messenger Quest"
                  },
                  "description": {
                    "en": "Master regular past tense verbs (-ed/-d), explore communication gadgets, and compose clear messages!",
                    "sw": "The Digital Messenger Quest"
                  },
                  "storyContext": {
                    "en": "Master regular past tense verbs (-ed/-d), explore communication gadgets, and compose clear messages!",
                    "sw": "The Digital Messenger Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u6-m2",
                  "subStrandId": "substrand-g4-eng-u6",
                  "order": 2,
                  "title": {
                    "en": "Irregular Verbs & Cyber Safety Safari",
                    "sw": "Irregular Verbs & Cyber Safety Safari"
                  },
                  "description": {
                    "en": "Conquer tricky irregular verbs (sent, wrote, spoke, bought) and practice smart internet safety rules!",
                    "sw": "Irregular Verbs & Cyber Safety Safari"
                  },
                  "storyContext": {
                    "en": "Conquer tricky irregular verbs (sent, wrote, spoke, bought) and practice smart internet safety rules!",
                    "sw": "Irregular Verbs & Cyber Safety Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u7",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS7",
              "title": {
                "en": "Road Safety and Travel",
                "sw": "Road Safety and Travel"
              },
              "description": {
                "en": "Using prepositions of place and direction (across, along, over, into, through, opposite, between), understanding traffic rules, and practicing safe pedestrian and passenger habits in Kenya.",
                "sw": "Using prepositions of place and direction (across, along, over, into, through, opposite, between), understanding traffic rules, and practicing safe pedestrian and passenger habits in Kenya."
              },
              "order": 7,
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
                  "id": "mission-g4-eng-u7-m1",
                  "subStrandId": "substrand-g4-eng-u7",
                  "order": 1,
                  "title": {
                    "en": "The Safe Crossway Preposition Quest",
                    "sw": "The Safe Crossway Preposition Quest"
                  },
                  "description": {
                    "en": "Master prepositions of place and direction (across, along, over, through, opposite) to navigate roads safely!",
                    "sw": "The Safe Crossway Preposition Quest"
                  },
                  "storyContext": {
                    "en": "Master prepositions of place and direction (across, along, over, through, opposite) to navigate roads safely!",
                    "sw": "The Safe Crossway Preposition Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u7-m2",
                  "subStrandId": "substrand-g4-eng-u7",
                  "order": 2,
                  "title": {
                    "en": "Traffic Hero & Boda-Boda Safety Safari",
                    "sw": "Traffic Hero & Boda-Boda Safety Safari"
                  },
                  "description": {
                    "en": "Learn traffic signals, zebra crossing etiquette, seatbelt rules, and helmet safety on Kenyan roads!",
                    "sw": "Traffic Hero & Boda-Boda Safety Safari"
                  },
                  "storyContext": {
                    "en": "Learn traffic signals, zebra crossing etiquette, seatbelt rules, and helmet safety on Kenyan roads!",
                    "sw": "Traffic Hero & Boda-Boda Safety Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u8",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS8",
              "title": {
                "en": "The Environment and Cleanliness",
                "sw": "The Environment and Cleanliness"
              },
              "description": {
                "en": "Using the present continuous tense (is/are/am + verb-ing) for ongoing actions, using imperative sentences for environmental rules, and promoting clean communities and tree planting.",
                "sw": "Using the present continuous tense (is/are/am + verb-ing) for ongoing actions, using imperative sentences for environmental rules, and promoting clean communities and tree planting."
              },
              "order": 8,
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
                  "id": "mission-g4-eng-u8-m1",
                  "subStrandId": "substrand-g4-eng-u8",
                  "order": 1,
                  "title": {
                    "en": "The Green Compound Action Quest",
                    "sw": "The Green Compound Action Quest"
                  },
                  "description": {
                    "en": "Master present continuous verbs (is/are/am + -ing) while cleaning school compounds and tree nurseries!",
                    "sw": "The Green Compound Action Quest"
                  },
                  "storyContext": {
                    "en": "Master present continuous verbs (is/are/am + -ing) while cleaning school compounds and tree nurseries!",
                    "sw": "The Green Compound Action Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u8-m2",
                  "subStrandId": "substrand-g4-eng-u8",
                  "order": 2,
                  "title": {
                    "en": "Tree Planting & Clean Earth Safari",
                    "sw": "Tree Planting & Clean Earth Safari"
                  },
                  "description": {
                    "en": "Construct imperative commands (Plant trees! Do not litter!) and champion environmental conservation!",
                    "sw": "Tree Planting & Clean Earth Safari"
                  },
                  "storyContext": {
                    "en": "Construct imperative commands (Plant trees! Do not litter!) and champion environmental conservation!",
                    "sw": "Tree Planting & Clean Earth Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-eng-u9",
              "strandId": "strand-g4-eng-grammar",
              "code": "ENG-STR-03-SS9",
              "title": {
                "en": "Occupations and Talents",
                "sw": "Occupations and Talents"
              },
              "description": {
                "en": "Using adverbs of manner (neatly, quickly, carefully, skillfully, well, hard), exploring various Kenyan careers and professions, and appreciating the dignity of labor and talent development.",
                "sw": "Using adverbs of manner (neatly, quickly, carefully, skillfully, well, hard), exploring various Kenyan careers and professions, and appreciating the dignity of labor and talent development."
              },
              "order": 9,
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
                  "id": "mission-g4-eng-u9-m1",
                  "subStrandId": "substrand-g4-eng-u9",
                  "order": 1,
                  "title": {
                    "en": "The Master Artisan's Adverb Quest",
                    "sw": "The Master Artisan's Adverb Quest"
                  },
                  "description": {
                    "en": "Form and use adverbs of manner (-ly, well, hard, fast) to describe professional craftsmanship!",
                    "sw": "The Master Artisan's Adverb Quest"
                  },
                  "storyContext": {
                    "en": "Form and use adverbs of manner (-ly, well, hard, fast) to describe professional craftsmanship!",
                    "sw": "The Master Artisan's Adverb Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u9-m2",
                  "subStrandId": "substrand-g4-eng-u9",
                  "order": 2,
                  "title": {
                    "en": "Talents & Professions Champions Safari",
                    "sw": "Talents & Professions Champions Safari"
                  },
                  "description": {
                    "en": "Explore diverse Kenyan careers, respect honest labor, and celebrate national role models!",
                    "sw": "Talents & Professions Champions Safari"
                  },
                  "storyContext": {
                    "en": "Explore diverse Kenyan careers, respect honest labor, and celebrate national role models!",
                    "sw": "Talents & Professions Champions Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-eng-writing",
          "subjectId": "la-english-g4",
          "code": "ENG-STR-04",
          "title": {
            "en": "Writing",
            "sw": "Kuandika"
          },
          "description": {
            "en": "Capitalization, punctuation, sentence construction, spelling, guided composition, and creative paragraph writing.",
            "sw": "Kuandika"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-eng-u10",
              "strandId": "strand-g4-eng-writing",
              "code": "ENG-STR-04-SS1",
              "title": {
                "en": "Children's Rights and Responsibilities",
                "sw": "Children's Rights and Responsibilities"
              },
              "description": {
                "en": "Using conjunctions (and, but, because, so) to connect ideas, understanding constitutional children's rights and responsibilities, and composing friendly letters and guided paragraphs.",
                "sw": "Using conjunctions (and, but, because, so) to connect ideas, understanding constitutional children's rights and responsibilities, and composing friendly letters and guided paragraphs."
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
                  "id": "mission-g4-eng-u10-m1",
                  "subStrandId": "substrand-g4-eng-u10",
                  "order": 1,
                  "title": {
                    "en": "The Conjunction Connector Quest",
                    "sw": "The Conjunction Connector Quest"
                  },
                  "description": {
                    "en": "Link sentences seamlessly using 'and', 'but', 'because', and 'so' to express causes, contrasts, and results!",
                    "sw": "The Conjunction Connector Quest"
                  },
                  "storyContext": {
                    "en": "Link sentences seamlessly using 'and', 'but', 'because', and 'so' to express causes, contrasts, and results!",
                    "sw": "The Conjunction Connector Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-eng-u10-m2",
                  "subStrandId": "substrand-g4-eng-u10",
                  "order": 2,
                  "title": {
                    "en": "Children's Rights & Letter Safari",
                    "sw": "Children's Rights & Letter Safari"
                  },
                  "description": {
                    "en": "Explore child protection laws, practice civic duties, and master the art of friendly letter writing!",
                    "sw": "Children's Rights & Letter Safari"
                  },
                  "storyContext": {
                    "en": "Explore child protection laws, practice civic duties, and master the art of friendly letter writing!",
                    "sw": "Children's Rights & Letter Safari"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-agri-g4",
      "gradeId": "grade-4",
      "code": "AGRI-G4",
      "title": {
        "en": "Agriculture & Nutrition",
        "sw": "Kilimo na Lishe Bora"
      },
      "description": {
        "en": "Soil conservation, seedbed preparation, crop care and healthy traditional foods.",
        "sw": "Mtaala wa Kilimo na Lishe Bora kwa Grade 4"
      },
      "icon": "Sprout",
      "color": "#84cc16",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 5,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-agri-crops",
          "subjectId": "la-agri-g4",
          "code": "AGRI-STR-01",
          "title": {
            "en": "Crop Production & Gardening",
            "sw": "Kilimo cha Mazao"
          },
          "description": {
            "en": "Nursery beds, sukuma wiki planting, organic composting and soil management.",
            "sw": "Kilimo cha Mazao"
          },
          "icon": "sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-agri-u3",
              "strandId": "strand-agri-crops",
              "code": "AGRI-STR-01-SS1",
              "title": {
                "en": "Nursery Beds & Seedling Preparation",
                "sw": "Nursery Beds & Seedling Preparation"
              },
              "description": {
                "en": "Prepare fine-tilth nursery beds, sow tiny vegetable seeds (sukuma wiki, spinach, cabbage, tomatoes, onions), practice watering, weeding, thinning, shading, and hardening off seedlings prior to transplanting.",
                "sw": "Prepare fine-tilth nursery beds, sow tiny vegetable seeds (sukuma wiki, spinach, cabbage, tomatoes, onions), practice watering, weeding, thinning, shading, and hardening off seedlings prior to transplanting."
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
                  "id": "mission-g4-agri-u3-m1",
                  "subStrandId": "substrand-g4-agri-u3",
                  "order": 1,
                  "title": {
                    "en": "Nursery Architects & Seed Sowers",
                    "sw": "Nursery Architects & Seed Sowers"
                  },
                  "description": {
                    "en": "Till fine nursery soil, draw straight shallow drills, and sow sukuma wiki and tomato seeds with precision!",
                    "sw": "Nursery Architects & Seed Sowers"
                  },
                  "storyContext": {
                    "en": "Till fine nursery soil, draw straight shallow drills, and sow sukuma wiki and tomato seeds with precision!",
                    "sw": "Nursery Architects & Seed Sowers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u3-m2",
                  "subStrandId": "substrand-g4-agri-u3",
                  "order": 2,
                  "title": {
                    "en": "Seedling Protectors & Hardening Champions",
                    "sw": "Seedling Protectors & Hardening Champions"
                  },
                  "description": {
                    "en": "Thin out crowded sprouts, raise shade canopies, and harden off seedlings for open-field glory!",
                    "sw": "Seedling Protectors & Hardening Champions"
                  },
                  "storyContext": {
                    "en": "Thin out crowded sprouts, raise shade canopies, and harden off seedlings for open-field glory!",
                    "sw": "Seedling Protectors & Hardening Champions"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-agri-u4",
              "strandId": "strand-agri-crops",
              "code": "AGRI-STR-01-SS2",
              "title": {
                "en": "Crop Care & Vegetable Production",
                "sw": "Crop Care & Vegetable Production"
              },
              "description": {
                "en": "Transplant hardened seedlings from nursery to main seedbed; practice correct plant spacing, watering, weeding, mulching, earthing up, natural pest scouting, and harvesting indigenous vegetables (sukuma wiki, spinach, terere, managu).",
                "sw": "Transplant hardened seedlings from nursery to main seedbed; practice correct plant spacing, watering, weeding, mulching, earthing up, natural pest scouting, and harvesting indigenous vegetables (sukuma wiki, spinach, terere, managu)."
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
                  "id": "mission-g4-agri-u4-m1",
                  "subStrandId": "substrand-g4-agri-u4",
                  "order": 1,
                  "title": {
                    "en": "Transplanting Heroes & Field Managers",
                    "sw": "Transplanting Heroes & Field Managers"
                  },
                  "description": {
                    "en": "Lift seedlings with root soil balls, space them in rich garden rows, and mulch the shamba!",
                    "sw": "Transplanting Heroes & Field Managers"
                  },
                  "storyContext": {
                    "en": "Lift seedlings with root soil balls, space them in rich garden rows, and mulch the shamba!",
                    "sw": "Transplanting Heroes & Field Managers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u4-m2",
                  "subStrandId": "substrand-g4-agri-u4",
                  "order": 2,
                  "title": {
                    "en": "Organic Pest Detectives & Harvest Masters",
                    "sw": "Organic Pest Detectives & Harvest Masters"
                  },
                  "description": {
                    "en": "Scout for aphids and cutworms, apply neem and wood ash shields, and pick crisp organic greens!",
                    "sw": "Organic Pest Detectives & Harvest Masters"
                  },
                  "storyContext": {
                    "en": "Scout for aphids and cutworms, apply neem and wood ash shields, and pick crisp organic greens!",
                    "sw": "Organic Pest Detectives & Harvest Masters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-agri-u5",
              "strandId": "strand-agri-crops",
              "code": "AGRI-STR-01-SS3",
              "title": {
                "en": "Innovative Gardening & Container Gardening",
                "sw": "Innovative Gardening & Container Gardening"
              },
              "description": {
                "en": "Design and manage innovative vertical and container micro-gardens—including sack gardens, used tyres, hanging plastic bottles, and wooden crates—enabling households with small or urban spaces to produce fresh vegetables.",
                "sw": "Design and manage innovative vertical and container micro-gardens—including sack gardens, used tyres, hanging plastic bottles, and wooden crates—enabling households with small or urban spaces to produce fresh vegetables."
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
                  "id": "mission-g4-agri-u5-m1",
                  "subStrandId": "substrand-g4-agri-u5",
                  "order": 1,
                  "title": {
                    "en": "Urban Planters & Container Crafters",
                    "sw": "Urban Planters & Container Crafters"
                  },
                  "description": {
                    "en": "Turn buckets, crates, and tyres into thriving container gardens with perfect drainage holes!",
                    "sw": "Urban Planters & Container Crafters"
                  },
                  "storyContext": {
                    "en": "Turn buckets, crates, and tyres into thriving container gardens with perfect drainage holes!",
                    "sw": "Urban Planters & Container Crafters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u5-m2",
                  "subStrandId": "substrand-g4-agri-u5",
                  "order": 2,
                  "title": {
                    "en": "Sack Garden Architects & Vertical Farmers",
                    "sw": "Sack Garden Architects & Vertical Farmers"
                  },
                  "description": {
                    "en": "Build central gravel water cores, cut staggered slits, and plant dozens of greens in a single sack!",
                    "sw": "Sack Garden Architects & Vertical Farmers"
                  },
                  "storyContext": {
                    "en": "Build central gravel water cores, cut staggered slits, and plant dozens of greens in a single sack!",
                    "sw": "Sack Garden Architects & Vertical Farmers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-agri-soil",
          "subjectId": "la-agri-g4",
          "code": "AGRI-STR-02",
          "title": {
            "en": "Conserving Agricultural Environment",
            "sw": "Uhifadhi wa Mazingira ya Kilimo"
          },
          "description": {
            "en": "Soil management, erosion control, organic composting, and agricultural water conservation.",
            "sw": "Uhifadhi wa Mazingira ya Kilimo"
          },
          "icon": "globe",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-agri-u1",
              "strandId": "strand-agri-soil",
              "code": "AGRI-STR-02-SS1",
              "title": {
                "en": "Soil Conservation & Organic Compost",
                "sw": "Soil Conservation & Organic Compost"
              },
              "description": {
                "en": "Investigate soil composition in agricultural soils, identify causes and prevention of soil erosion in shambas, and prepare organic compost manure using kitchen and farm waste to restore soil fertility.",
                "sw": "Investigate soil composition in agricultural soils, identify causes and prevention of soil erosion in shambas, and prepare organic compost manure using kitchen and farm waste to restore soil fertility."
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
                  "id": "mission-g4-agri-u1-m1",
                  "subStrandId": "substrand-g4-agri-u1",
                  "order": 1,
                  "title": {
                    "en": "Soil Guardians & Erosion Busters",
                    "sw": "Soil Guardians & Erosion Busters"
                  },
                  "description": {
                    "en": "Protect fertile topsoil, spot causes of erosion on slopes, and install protective trash lines and mulch!",
                    "sw": "Soil Guardians & Erosion Busters"
                  },
                  "storyContext": {
                    "en": "Protect fertile topsoil, spot causes of erosion on slopes, and install protective trash lines and mulch!",
                    "sw": "Soil Guardians & Erosion Busters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u1-m2",
                  "subStrandId": "substrand-g4-agri-u1",
                  "order": 2,
                  "title": {
                    "en": "Compost Chemist & Organic Farmer",
                    "sw": "Compost Chemist & Organic Farmer"
                  },
                  "description": {
                    "en": "Layer kitchen scraps, dry leaves, and animal manure to brew rich organic fertilizer for the shamba!",
                    "sw": "Compost Chemist & Organic Farmer"
                  },
                  "storyContext": {
                    "en": "Layer kitchen scraps, dry leaves, and animal manure to brew rich organic fertilizer for the shamba!",
                    "sw": "Compost Chemist & Organic Farmer"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-agri-u2",
              "strandId": "strand-agri-soil",
              "code": "AGRI-STR-02-SS2",
              "title": {
                "en": "Water Conservation in the Shamba",
                "sw": "Water Conservation in the Shamba"
              },
              "description": {
                "en": "Explore methods of conserving water in crop farming including drip irrigation using perforated plastic bottles, mulching to reduce evaporation, shaded nursery canopies, rainwater harvesting from roofs, and timing watering routines.",
                "sw": "Explore methods of conserving water in crop farming including drip irrigation using perforated plastic bottles, mulching to reduce evaporation, shaded nursery canopies, rainwater harvesting from roofs, and timing watering routines."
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
                  "id": "mission-g4-agri-u2-m1",
                  "subStrandId": "substrand-g4-agri-u2",
                  "order": 1,
                  "title": {
                    "en": "Drip Irrigation & Moisture Masters",
                    "sw": "Drip Irrigation & Moisture Masters"
                  },
                  "description": {
                    "en": "Build recycled bottle drip systems, mulch vegetable roots, and conserve precious water in the shamba!",
                    "sw": "Drip Irrigation & Moisture Masters"
                  },
                  "storyContext": {
                    "en": "Build recycled bottle drip systems, mulch vegetable roots, and conserve precious water in the shamba!",
                    "sw": "Drip Irrigation & Moisture Masters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u2-m2",
                  "subStrandId": "substrand-g4-agri-u2",
                  "order": 2,
                  "title": {
                    "en": "Rain Catchers & Garden Irrigators",
                    "sw": "Rain Catchers & Garden Irrigators"
                  },
                  "description": {
                    "en": "Harvest roof runoff, time irrigation cycles, and apply watering can techniques to nourish crops!",
                    "sw": "Rain Catchers & Garden Irrigators"
                  },
                  "storyContext": {
                    "en": "Harvest roof runoff, time irrigation cycles, and apply watering can techniques to nourish crops!",
                    "sw": "Rain Catchers & Garden Irrigators"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-agri-animals",
          "subjectId": "la-agri-g4",
          "code": "AGRI-STR-03",
          "title": {
            "en": "Domestic Animal Production & Care",
            "sw": "Ufugaji wa Wanyama wa Nyumbani"
          },
          "description": {
            "en": "Domestic animals, poultry and rabbit rearing, animal feeds, housing, and animal welfare.",
            "sw": "Ufugaji wa Wanyama wa Nyumbani"
          },
          "icon": "paw",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-agri-u6",
              "strandId": "strand-agri-animals",
              "code": "AGRI-STR-03-SS1",
              "title": {
                "en": "Domestic Animals: Types, Uses & Handling",
                "sw": "Domestic Animals: Types, Uses & Handling"
              },
              "description": {
                "en": "Identify common domestic animals in Kenyan homesteads (cattle, sheep, goats, poultry, rabbits, donkeys, pigs); explore their economic and domestic uses (milk, meat, eggs, wool, draught power, farmyard manure); and practice gentle, humane handling.",
                "sw": "Identify common domestic animals in Kenyan homesteads (cattle, sheep, goats, poultry, rabbits, donkeys, pigs); explore their economic and domestic uses (milk, meat, eggs, wool, draught power, farmyard manure); and practice gentle, humane handling."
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
                  "id": "mission-g4-agri-u6-m1",
                  "subStrandId": "substrand-g4-agri-u6",
                  "order": 1,
                  "title": {
                    "en": "Livestock Scouts & Farm Producers",
                    "sw": "Livestock Scouts & Farm Producers"
                  },
                  "description": {
                    "en": "Explore cattle, goats, poultry, and rabbits to uncover the rich foods and materials they provide!",
                    "sw": "Livestock Scouts & Farm Producers"
                  },
                  "storyContext": {
                    "en": "Explore cattle, goats, poultry, and rabbits to uncover the rich foods and materials they provide!",
                    "sw": "Livestock Scouts & Farm Producers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u6-m2",
                  "subStrandId": "substrand-g4-agri-u6",
                  "order": 2,
                  "title": {
                    "en": "Animal Whisperer & Humane Handler",
                    "sw": "Animal Whisperer & Humane Handler"
                  },
                  "description": {
                    "en": "Master gentle rabbit handling, safe cattle guiding, and harness care for working animals!",
                    "sw": "Animal Whisperer & Humane Handler"
                  },
                  "storyContext": {
                    "en": "Master gentle rabbit handling, safe cattle guiding, and harness care for working animals!",
                    "sw": "Animal Whisperer & Humane Handler"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-agri-u7",
              "strandId": "strand-agri-animals",
              "code": "AGRI-STR-03-SS2",
              "title": {
                "en": "Animal Care: Feeding, Housing & Health",
                "sw": "Animal Care: Feeding, Housing & Health"
              },
              "description": {
                "en": "Investigate basic requirements of domestic animals: balanced feeding (pasture, forage, hay, concentrates, water), hygienic animal housing (sheds, coops, hutches), sanitation, parasite control (ticks, fleas), and routine health checks.",
                "sw": "Investigate basic requirements of domestic animals: balanced feeding (pasture, forage, hay, concentrates, water), hygienic animal housing (sheds, coops, hutches), sanitation, parasite control (ticks, fleas), and routine health checks."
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
                  "id": "mission-g4-agri-u7-m1",
                  "subStrandId": "substrand-g4-agri-u7",
                  "order": 1,
                  "title": {
                    "en": "Feed Masters & Hydration Heroes",
                    "sw": "Feed Masters & Hydration Heroes"
                  },
                  "description": {
                    "en": "Chop Napier grass, balance poultry rations, and serve fresh water troughs across the shamba!",
                    "sw": "Feed Masters & Hydration Heroes"
                  },
                  "storyContext": {
                    "en": "Chop Napier grass, balance poultry rations, and serve fresh water troughs across the shamba!",
                    "sw": "Feed Masters & Hydration Heroes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u7-m2",
                  "subStrandId": "substrand-g4-agri-u7",
                  "order": 2,
                  "title": {
                    "en": "Hutch Builders & Sanitation Champions",
                    "sw": "Hutch Builders & Sanitation Champions"
                  },
                  "description": {
                    "en": "Raise predator-proof coops, banish poultry mites and ticks, and spot symptoms of illness early!",
                    "sw": "Hutch Builders & Sanitation Champions"
                  },
                  "storyContext": {
                    "en": "Raise predator-proof coops, banish poultry mites and ticks, and spot symptoms of illness early!",
                    "sw": "Hutch Builders & Sanitation Champions"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-agri-nutrition",
          "subjectId": "la-agri-g4",
          "code": "AGRI-STR-04",
          "title": {
            "en": "Food, Nutrition & Kitchen Hygiene",
            "sw": "Chakula, Lishe na Usafi wa Jikoni"
          },
          "description": {
            "en": "Food nutrients, balanced meals, hygienic food preparation, cooking methods, and food preservation.",
            "sw": "Chakula, Lishe na Usafi wa Jikoni"
          },
          "icon": "utensils",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-agri-u8",
              "strandId": "strand-agri-nutrition",
              "code": "AGRI-STR-04-SS1",
              "title": {
                "en": "Food Nutrients & Balanced Diet",
                "sw": "Food Nutrients & Balanced Diet"
              },
              "description": {
                "en": "Classify foods into energy-giving, body-building, and protective nutrient groups; design balanced family meals using authentic Kenyan foods; and understand the role of water, roughage, and nutrition in preventing deficiency diseases.",
                "sw": "Classify foods into energy-giving, body-building, and protective nutrient groups; design balanced family meals using authentic Kenyan foods; and understand the role of water, roughage, and nutrition in preventing deficiency diseases."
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
                  "id": "mission-g4-agri-u8-m1",
                  "subStrandId": "substrand-g4-agri-u8",
                  "order": 1,
                  "title": {
                    "en": "Nutrient Detectives & Food Pioneers",
                    "sw": "Nutrient Detectives & Food Pioneers"
                  },
                  "description": {
                    "en": "Classify ugali, ndengu, managu, and omena into the three powerful nutrient families!",
                    "sw": "Nutrient Detectives & Food Pioneers"
                  },
                  "storyContext": {
                    "en": "Classify ugali, ndengu, managu, and omena into the three powerful nutrient families!",
                    "sw": "Nutrient Detectives & Food Pioneers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u8-m2",
                  "subStrandId": "substrand-g4-agri-u8",
                  "order": 2,
                  "title": {
                    "en": "Balanced Plate Champions & Health Guardians",
                    "sw": "Balanced Plate Champions & Health Guardians"
                  },
                  "description": {
                    "en": "Build rainbow balanced plates, banish kwashiorkor, and champion clean drinking water!",
                    "sw": "Balanced Plate Champions & Health Guardians"
                  },
                  "storyContext": {
                    "en": "Build rainbow balanced plates, banish kwashiorkor, and champion clean drinking water!",
                    "sw": "Balanced Plate Champions & Health Guardians"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-agri-u9",
              "strandId": "strand-agri-nutrition",
              "code": "AGRI-STR-04-SS2",
              "title": {
                "en": "Hygienic Food Handling & Simple Cooking Methods",
                "sw": "Hygienic Food Handling & Simple Cooking Methods"
              },
              "description": {
                "en": "Demonstrate strict kitchen and personal hygiene (handwashing, washing vegetables before chopping, clean aprons, clean work surfaces); practice healthy cooking methods (boiling, steaming, baking in embers) that preserve vital food nutrients; and adhere to kitchen fire and knife safety rules.",
                "sw": "Demonstrate strict kitchen and personal hygiene (handwashing, washing vegetables before chopping, clean aprons, clean work surfaces); practice healthy cooking methods (boiling, steaming, baking in embers) that preserve vital food nutrients; and adhere to kitchen fire and knife safety rules."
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
                  "id": "mission-g4-agri-u9-m1",
                  "subStrandId": "substrand-g4-agri-u9",
                  "order": 1,
                  "title": {
                    "en": "Kitchen Hygiene Champions & Prep Masters",
                    "sw": "Kitchen Hygiene Champions & Prep Masters"
                  },
                  "description": {
                    "en": "Master 20-second handwashing, protect water-soluble vitamins, and banish cross-contamination!",
                    "sw": "Kitchen Hygiene Champions & Prep Masters"
                  },
                  "storyContext": {
                    "en": "Master 20-second handwashing, protect water-soluble vitamins, and banish cross-contamination!",
                    "sw": "Kitchen Hygiene Champions & Prep Masters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u9-m2",
                  "subStrandId": "substrand-g4-agri-u9",
                  "order": 2,
                  "title": {
                    "en": "Steam Chefs & Kitchen Safety Heroes",
                    "sw": "Steam Chefs & Kitchen Safety Heroes"
                  },
                  "description": {
                    "en": "Steam crisp vegetables, turn pot handles inward, and master jiko ventilation safety!",
                    "sw": "Steam Chefs & Kitchen Safety Heroes"
                  },
                  "storyContext": {
                    "en": "Steam crisp vegetables, turn pot handles inward, and master jiko ventilation safety!",
                    "sw": "Steam Chefs & Kitchen Safety Heroes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-agri-u10",
              "strandId": "strand-agri-nutrition",
              "code": "AGRI-STR-04-SS3",
              "title": {
                "en": "Food Storage, Preservation & Waste Reduction",
                "sw": "Food Storage, Preservation & Waste Reduction"
              },
              "description": {
                "en": "Investigate causes of food spoilage (bacteria, moulds, moisture, weevils); demonstrate traditional and modern preservation methods (sun-drying grains and vegetables, smoking fish, airtight hermetic PICS bags, cooling); explore hygienic granary storage; and practice reducing household food waste.",
                "sw": "Investigate causes of food spoilage (bacteria, moulds, moisture, weevils); demonstrate traditional and modern preservation methods (sun-drying grains and vegetables, smoking fish, airtight hermetic PICS bags, cooling); explore hygienic granary storage; and practice reducing household food waste."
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
                  "id": "mission-g4-agri-u10-m1",
                  "subStrandId": "substrand-g4-agri-u10",
                  "order": 1,
                  "title": {
                    "en": "Food Preservers & Mould Busters",
                    "sw": "Food Preservers & Mould Busters"
                  },
                  "description": {
                    "en": "Sun-dry golden maize, smoke Lake Victoria fish, and seal airtight PICS bags to stop weevils!",
                    "sw": "Food Preservers & Mould Busters"
                  },
                  "storyContext": {
                    "en": "Sun-dry golden maize, smoke Lake Victoria fish, and seal airtight PICS bags to stop weevils!",
                    "sw": "Food Preservers & Mould Busters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-agri-u10-m2",
                  "subStrandId": "substrand-g4-agri-u10",
                  "order": 2,
                  "title": {
                    "en": "Granary Guardians & Zero Waste Heroes",
                    "sw": "Granary Guardians & Zero Waste Heroes"
                  },
                  "description": {
                    "en": "Elevate sacks on wooden pallets, manage food stores, and recycle kitchen scraps into garden gold!",
                    "sw": "Granary Guardians & Zero Waste Heroes"
                  },
                  "storyContext": {
                    "en": "Elevate sacks on wooden pallets, manage food stores, and recycle kitchen scraps into garden gold!",
                    "sw": "Granary Guardians & Zero Waste Heroes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-social-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-SOCI",
      "title": {
        "en": "Social Studies",
        "sw": "Masomo ya Jamii"
      },
      "description": {
        "en": "Kenyan counties, physical features, communities, and citizenship.",
        "sw": "Mtaala wa Masomo ya Jamii kwa Grade 4"
      },
      "icon": "Compass",
      "color": "#ec4899",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 6,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-soc-environment",
          "subjectId": "la-social-g4",
          "code": "SOC-STR-01",
          "title": {
            "en": "Natural and Built Environments",
            "sw": "Mazingira Asilia na Yaliyojengwa"
          },
          "description": {
            "en": "Maps, cardinal directions, physical features, weather patterns, and environmental stewardship.",
            "sw": "Mazingira Asilia na Yaliyojengwa"
          },
          "icon": "compass",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-soc-u1",
              "strandId": "strand-soc-environment",
              "code": "SOC-STR-01-SS1",
              "title": {
                "en": "Cardinal Points & Maps of the County",
                "sw": "Cardinal Points & Maps of the County"
              },
              "description": {
                "en": "Identify the 4 cardinal points (North, South, East, West) and 4 intermediate points (NE, SE, NW, SW); use the rising and setting sun and compasses to tell direction; identify elements of a map (title, frame, key/legend, compass rose, scale); and draw simple sketch maps of the school and county.",
                "sw": "Identify the 4 cardinal points (North, South, East, West) and 4 intermediate points (NE, SE, NW, SW); use the rising and setting sun and compasses to tell direction; identify elements of a map (title, frame, key/legend, compass rose, scale); and draw simple sketch maps of the school and county."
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
                  "id": "mission-g4-soc-u1-m1",
                  "subStrandId": "substrand-g4-soc-u1",
                  "order": 1,
                  "title": {
                    "en": "Compass Navigators & Cardinal Scouts",
                    "sw": "Compass Navigators & Cardinal Scouts"
                  },
                  "description": {
                    "en": "Face the morning sunrise, master North, South, East, and West, and chart intermediate compass points!",
                    "sw": "Compass Navigators & Cardinal Scouts"
                  },
                  "storyContext": {
                    "en": "Face the morning sunrise, master North, South, East, and West, and chart intermediate compass points!",
                    "sw": "Compass Navigators & Cardinal Scouts"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u1-m2",
                  "subStrandId": "substrand-g4-soc-u1",
                  "order": 2,
                  "title": {
                    "en": "Cartographers & Map Symbol Detectives",
                    "sw": "Cartographers & Map Symbol Detectives"
                  },
                  "description": {
                    "en": "Unlock map keys, trace compass roses, and measure distances across Kenyan counties!",
                    "sw": "Cartographers & Map Symbol Detectives"
                  },
                  "storyContext": {
                    "en": "Unlock map keys, trace compass roses, and measure distances across Kenyan counties!",
                    "sw": "Cartographers & Map Symbol Detectives"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-soc-u2",
              "strandId": "strand-soc-environment",
              "code": "SOC-STR-01-SS2",
              "title": {
                "en": "Physical Features in the County",
                "sw": "Physical Features in the County"
              },
              "description": {
                "en": "Identify relief features (mountains, hills, plains, valleys) and drainage features (rivers, lakes, swamps, oceans) in Kenyan counties; explain their economic and ecological importance; understand how they influence human settlements and activities; and practice environmental conservation of land and water bodies.",
                "sw": "Identify relief features (mountains, hills, plains, valleys) and drainage features (rivers, lakes, swamps, oceans) in Kenyan counties; explain their economic and ecological importance; understand how they influence human settlements and activities; and practice environmental conservation of land and water bodies."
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
                  "id": "mission-g4-soc-u2-m1",
                  "subStrandId": "substrand-g4-soc-u2",
                  "order": 1,
                  "title": {
                    "en": "Rift Valley & Highland Trekker",
                    "sw": "Rift Valley & Highland Trekker"
                  },
                  "description": {
                    "en": "Explore towering mountains, vast plains, winding rivers, and inland lakes across Kenyan counties!",
                    "sw": "Rift Valley & Highland Trekker"
                  },
                  "storyContext": {
                    "en": "Explore towering mountains, vast plains, winding rivers, and inland lakes across Kenyan counties!",
                    "sw": "Rift Valley & Highland Trekker"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u2-m2",
                  "subStrandId": "substrand-g4-soc-u2",
                  "order": 2,
                  "title": {
                    "en": "Guardians of Rivers and Hills",
                    "sw": "Guardians of Rivers and Hills"
                  },
                  "description": {
                    "en": "Discover the vital economic benefits of physical features and learn how to protect our water towers and wetlands!",
                    "sw": "Guardians of Rivers and Hills"
                  },
                  "storyContext": {
                    "en": "Discover the vital economic benefits of physical features and learn how to protect our water towers and wetlands!",
                    "sw": "Guardians of Rivers and Hills"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-soc-u3",
              "strandId": "strand-soc-environment",
              "code": "SOC-STR-01-SS3",
              "title": {
                "en": "Weather and Climate in the County",
                "sw": "Weather and Climate in the County"
              },
              "description": {
                "en": "Examine elements of weather (rainfall, temperature, wind, sunshine, cloud cover); operate and interpret weather recording instruments (rain gauge, thermometer, wind vane, windsock); distinguish between daily weather and long-term climate; analyze Kenyan rainfall seasons (long rains and short rains); and assess the impact of weather conditions on agriculture, shelter, and daily living.",
                "sw": "Examine elements of weather (rainfall, temperature, wind, sunshine, cloud cover); operate and interpret weather recording instruments (rain gauge, thermometer, wind vane, windsock); distinguish between daily weather and long-term climate; analyze Kenyan rainfall seasons (long rains and short rains); and assess the impact of weather conditions on agriculture, shelter, and daily living."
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
                  "id": "mission-g4-soc-u3-m1",
                  "subStrandId": "substrand-g4-soc-u3",
                  "order": 1,
                  "title": {
                    "en": "Skywatchers of Kenya",
                    "sw": "Skywatchers of Kenya"
                  },
                  "description": {
                    "en": "Step into the school weather station, master weather instruments, and decode atmospheric patterns!",
                    "sw": "Skywatchers of Kenya"
                  },
                  "storyContext": {
                    "en": "Step into the school weather station, master weather instruments, and decode atmospheric patterns!",
                    "sw": "Skywatchers of Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u3-m2",
                  "subStrandId": "substrand-g4-soc-u3",
                  "order": 2,
                  "title": {
                    "en": "Seasons & the Farmer's Calendar",
                    "sw": "Seasons & the Farmer's Calendar"
                  },
                  "description": {
                    "en": "Align planting schedules with long rains, adjust housing and clothing, and prepare for Kenya's seasonal shifts!",
                    "sw": "Seasons & the Farmer's Calendar"
                  },
                  "storyContext": {
                    "en": "Align planting schedules with long rains, adjust housing and clothing, and prepare for Kenya's seasonal shifts!",
                    "sw": "Seasons & the Farmer's Calendar"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-soc-people-culture",
          "subjectId": "la-social-g4",
          "code": "SOC-STR-02",
          "title": {
            "en": "People, Population and Culture",
            "sw": "Watu, Idadi ya Watu na Utamaduni"
          },
          "description": {
            "en": "Major language groups, historical migration and settlement, cultural traditions, indigenous artifacts, and national cohesion.",
            "sw": "Watu, Idadi ya Watu na Utamaduni"
          },
          "icon": "users",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-soc-u4",
              "strandId": "strand-soc-people-culture",
              "code": "SOC-STR-02-SS1",
              "title": {
                "en": "Historic Origins & Communities of Kenya",
                "sw": "Historic Origins & Communities of Kenya"
              },
              "description": {
                "en": "Identify the main language families in Kenya (Bantu, Nilotes, Cushites); examine their areas of origin and historical migration routes; analyze reasons for migration into Kenya; identify where communities settled across the 47 counties; and celebrate unity in diversity.",
                "sw": "Identify the main language families in Kenya (Bantu, Nilotes, Cushites); examine their areas of origin and historical migration routes; analyze reasons for migration into Kenya; identify where communities settled across the 47 counties; and celebrate unity in diversity."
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
                  "id": "mission-g4-soc-u4-m1",
                  "subStrandId": "substrand-g4-soc-u4",
                  "order": 1,
                  "title": {
                    "en": "The Great Migration Trails",
                    "sw": "The Great Migration Trails"
                  },
                  "description": {
                    "en": "Follow the ancient footprints of Bantus, Nilotes, and Cushites as they journeyed into Kenya!",
                    "sw": "The Great Migration Trails"
                  },
                  "storyContext": {
                    "en": "Follow the ancient footprints of Bantus, Nilotes, and Cushites as they journeyed into Kenya!",
                    "sw": "The Great Migration Trails"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u4-m2",
                  "subStrandId": "substrand-g4-soc-u4",
                  "order": 2,
                  "title": {
                    "en": "Mosaic of Kenyan Communities",
                    "sw": "Mosaic of Kenyan Communities"
                  },
                  "description": {
                    "en": "Celebrate cultural diversity, examine settlement reasons, and champion national cohesion!",
                    "sw": "Mosaic of Kenyan Communities"
                  },
                  "storyContext": {
                    "en": "Celebrate cultural diversity, examine settlement reasons, and champion national cohesion!",
                    "sw": "Mosaic of Kenyan Communities"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-soc-u5",
              "strandId": "strand-soc-people-culture",
              "code": "SOC-STR-02-SS2",
              "title": {
                "en": "Cultural Heritage & Traditional Artifacts",
                "sw": "Cultural Heritage & Traditional Artifacts"
              },
              "description": {
                "en": "Explore the meaning and components of culture (customary foods, attire, folk songs, traditional dwellings, rites of passage); classify indigenous artifacts (cooking utensils, hunting tools, defense weapons, musical instruments, beadwork ornaments); and understand methods of preserving our cultural heritage through elders, cultural centres (Bomas of Kenya), and the National Museums of Kenya.",
                "sw": "Explore the meaning and components of culture (customary foods, attire, folk songs, traditional dwellings, rites of passage); classify indigenous artifacts (cooking utensils, hunting tools, defense weapons, musical instruments, beadwork ornaments); and understand methods of preserving our cultural heritage through elders, cultural centres (Bomas of Kenya), and the National Museums of Kenya."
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
                  "id": "mission-g4-soc-u5-m1",
                  "subStrandId": "substrand-g4-soc-u5",
                  "order": 1,
                  "title": {
                    "en": "Living Traditions of Kenya",
                    "sw": "Living Traditions of Kenya"
                  },
                  "description": {
                    "en": "Explore diverse traditional cuisines, folk dances, indigenous clothing, and community values!",
                    "sw": "Living Traditions of Kenya"
                  },
                  "storyContext": {
                    "en": "Explore diverse traditional cuisines, folk dances, indigenous clothing, and community values!",
                    "sw": "Living Traditions of Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u5-m2",
                  "subStrandId": "substrand-g4-soc-u5",
                  "order": 2,
                  "title": {
                    "en": "Keepers of the Artifacts",
                    "sw": "Keepers of the Artifacts"
                  },
                  "description": {
                    "en": "Identify ancient household tools, hunting gear, and musical instruments, and learn how museums preserve our history!",
                    "sw": "Keepers of the Artifacts"
                  },
                  "storyContext": {
                    "en": "Identify ancient household tools, hunting gear, and musical instruments, and learn how museums preserve our history!",
                    "sw": "Keepers of the Artifacts"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-soc-resources",
          "subjectId": "la-social-g4",
          "code": "SOC-STR-03",
          "title": {
            "en": "Resources and Economic Activities",
            "sw": "Rasilimali na Shughuli za Kiuchumi"
          },
          "description": {
            "en": "Farming, trade, markets, transport systems, communication networks, forestry, and sustainable resource management across Kenyan counties.",
            "sw": "Rasilimali na Shughuli za Kiuchumi"
          },
          "icon": "briefcase",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-soc-u6",
              "strandId": "strand-soc-resources",
              "code": "SOC-STR-03-SS1",
              "title": {
                "en": "Economic Activities: Agriculture & Farming",
                "sw": "Economic Activities: Agriculture & Farming"
              },
              "description": {
                "en": "Differentiate subsistence crop farming from commercial cash crop farming; identify primary food crops and cash crops grown across Kenya's climatic zones; examine dairy and beef cattle, poultry, and camel livestock systems; analyze agriculture's vital contribution to county food security and GDP; and evaluate solutions to farming challenges like drought and pests.",
                "sw": "Differentiate subsistence crop farming from commercial cash crop farming; identify primary food crops and cash crops grown across Kenya's climatic zones; examine dairy and beef cattle, poultry, and camel livestock systems; analyze agriculture's vital contribution to county food security and GDP; and evaluate solutions to farming challenges like drought and pests."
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
                  "id": "mission-g4-soc-u6-m1",
                  "subStrandId": "substrand-g4-soc-u6",
                  "order": 1,
                  "title": {
                    "en": "Fields of Abundance",
                    "sw": "Fields of Abundance"
                  },
                  "description": {
                    "en": "Traverse tea estates, sugarcane plantations, and shamba plots across Kenya's rich agricultural counties!",
                    "sw": "Fields of Abundance"
                  },
                  "storyContext": {
                    "en": "Traverse tea estates, sugarcane plantations, and shamba plots across Kenya's rich agricultural counties!",
                    "sw": "Fields of Abundance"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u6-m2",
                  "subStrandId": "substrand-g4-soc-u6",
                  "order": 2,
                  "title": {
                    "en": "Ranchers & Harvesters",
                    "sw": "Ranchers & Harvesters"
                  },
                  "description": {
                    "en": "Inspect dairy cows, pastoral herds, and poultry farms, and discover innovative ways to solve farming challenges!",
                    "sw": "Ranchers & Harvesters"
                  },
                  "storyContext": {
                    "en": "Inspect dairy cows, pastoral herds, and poultry farms, and discover innovative ways to solve farming challenges!",
                    "sw": "Ranchers & Harvesters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-soc-u7",
              "strandId": "strand-soc-resources",
              "code": "SOC-STR-03-SS2",
              "title": {
                "en": "Trade, Markets & Enterprise",
                "sw": "Trade, Markets & Enterprise"
              },
              "description": {
                "en": "Explore the evolution of trade from barter exchange to modern monetary transactions using Kenyan Shillings and mobile money (M-Pesa); identify categories of trading centres (rural open-air markets, roadside kiosks, wholesale centres, supermarkets); evaluate how trade generates wealth and county tax revenue; and practice fundamental financial literacy (budgeting, saving, consumer rights, and business ethics).",
                "sw": "Explore the evolution of trade from barter exchange to modern monetary transactions using Kenyan Shillings and mobile money (M-Pesa); identify categories of trading centres (rural open-air markets, roadside kiosks, wholesale centres, supermarkets); evaluate how trade generates wealth and county tax revenue; and practice fundamental financial literacy (budgeting, saving, consumer rights, and business ethics)."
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
                  "id": "mission-g4-soc-u7-m1",
                  "subStrandId": "substrand-g4-soc-u7",
                  "order": 1,
                  "title": {
                    "en": "Bustling County Bazaars",
                    "sw": "Bustling County Bazaars"
                  },
                  "description": {
                    "en": "Tour famous open-air markets from Kongowea to Kibuye and master the mechanics of Kenyan commerce!",
                    "sw": "Bustling County Bazaars"
                  },
                  "storyContext": {
                    "en": "Tour famous open-air markets from Kongowea to Kibuye and master the mechanics of Kenyan commerce!",
                    "sw": "Bustling County Bazaars"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u7-m2",
                  "subStrandId": "substrand-g4-soc-u7",
                  "order": 2,
                  "title": {
                    "en": "Young Entrepreneurs of Kenya",
                    "sw": "Young Entrepreneurs of Kenya"
                  },
                  "description": {
                    "en": "Budget finances, separate needs from wants, save diligently, and champion business honesty!",
                    "sw": "Young Entrepreneurs of Kenya"
                  },
                  "storyContext": {
                    "en": "Budget finances, separate needs from wants, save diligently, and champion business honesty!",
                    "sw": "Young Entrepreneurs of Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-soc-u8",
              "strandId": "strand-soc-resources",
              "code": "SOC-STR-03-SS3",
              "title": {
                "en": "Transport & Communication in Kenya",
                "sw": "Transport & Communication in Kenya"
              },
              "description": {
                "en": "Examine road, railway (Madaraka Express / SGR), water (Likoni Ferry, Lake Victoria dhows), and air transport networks; master pedestrian road safety signs, zebra crossings, and traffic lights; trace the progression of communication from traditional horns, smoke, and drums to cellular smartphones, community radio, and the internet; and appreciate how transport and connectivity propel the national economy.",
                "sw": "Examine road, railway (Madaraka Express / SGR), water (Likoni Ferry, Lake Victoria dhows), and air transport networks; master pedestrian road safety signs, zebra crossings, and traffic lights; trace the progression of communication from traditional horns, smoke, and drums to cellular smartphones, community radio, and the internet; and appreciate how transport and connectivity propel the national economy."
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
                  "id": "mission-g4-soc-u8-m1",
                  "subStrandId": "substrand-g4-soc-u8",
                  "order": 1,
                  "title": {
                    "en": "Cross-Country Transits",
                    "sw": "Cross-Country Transits"
                  },
                  "description": {
                    "en": "Board the SGR, sail across Likoni channel, fly from JKIA, and master highway safety rules!",
                    "sw": "Cross-Country Transits"
                  },
                  "storyContext": {
                    "en": "Board the SGR, sail across Likoni channel, fly from JKIA, and master highway safety rules!",
                    "sw": "Cross-Country Transits"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u8-m2",
                  "subStrandId": "substrand-g4-soc-u8",
                  "order": 2,
                  "title": {
                    "en": "Signals Across the Savannah",
                    "sw": "Signals Across the Savannah"
                  },
                  "description": {
                    "en": "From ancestral horns and smoke signals to smartphones, radio waves, and fiber optics!",
                    "sw": "Signals Across the Savannah"
                  },
                  "storyContext": {
                    "en": "From ancestral horns and smoke signals to smartphones, radio waves, and fiber optics!",
                    "sw": "Signals Across the Savannah"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-soc-citizenship",
          "subjectId": "la-social-g4",
          "code": "SOC-STR-04",
          "title": {
            "en": "Governance, Citizenship and National Cohesion",
            "sw": "Uongozi, Uraia na Utangamano wa Kitaifa"
          },
          "description": {
            "en": "Devolution, County Government arms and leaders, national administration, constitutional democracy, national symbols, child rights, and patriotic citizenship.",
            "sw": "Uongozi, Uraia na Utangamano wa Kitaifa"
          },
          "icon": "scale",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-soc-u9",
              "strandId": "strand-soc-citizenship",
              "code": "SOC-STR-04-SS1",
              "title": {
                "en": "County Leadership & Governance",
                "sw": "County Leadership & Governance"
              },
              "description": {
                "en": "Examine the two arms of County Government under the Constitution of Kenya 2010 (County Executive led by Governor and County Assembly led by Speaker); analyze responsibilities of Members of County Assembly (MCAs) and County Executive Committee (CEC) members; differentiate devolved county government from national administration (County Commissioner, Chiefs); identify benchmarks of exemplary ethical leadership; and participate in school democracy.",
                "sw": "Examine the two arms of County Government under the Constitution of Kenya 2010 (County Executive led by Governor and County Assembly led by Speaker); analyze responsibilities of Members of County Assembly (MCAs) and County Executive Committee (CEC) members; differentiate devolved county government from national administration (County Commissioner, Chiefs); identify benchmarks of exemplary ethical leadership; and participate in school democracy."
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
                  "id": "mission-g4-soc-u9-m1",
                  "subStrandId": "substrand-g4-soc-u9",
                  "order": 1,
                  "title": {
                    "en": "The County Assembly Hall",
                    "sw": "The County Assembly Hall"
                  },
                  "description": {
                    "en": "Witness devolved democracy in action, track the roles of Governors, and follow MCAs debating county laws!",
                    "sw": "The County Assembly Hall"
                  },
                  "storyContext": {
                    "en": "Witness devolved democracy in action, track the roles of Governors, and follow MCAs debating county laws!",
                    "sw": "The County Assembly Hall"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u9-m2",
                  "subStrandId": "substrand-g4-soc-u9",
                  "order": 2,
                  "title": {
                    "en": "Servant Leaders in Action",
                    "sw": "Servant Leaders in Action"
                  },
                  "description": {
                    "en": "Distinguish county chiefs from commissioners, uphold constitutional ethics, and lead with empathy!",
                    "sw": "Servant Leaders in Action"
                  },
                  "storyContext": {
                    "en": "Distinguish county chiefs from commissioners, uphold constitutional ethics, and lead with empathy!",
                    "sw": "Servant Leaders in Action"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-soc-u10",
              "strandId": "strand-soc-citizenship",
              "code": "SOC-STR-04-SS2",
              "title": {
                "en": "Citizenship, National Symbols & Child Rights",
                "sw": "Citizenship, National Symbols & Child Rights"
              },
              "description": {
                "en": "Understand the concept of citizenship and pathways to acquiring Kenyan citizenship (by birth or registration); decode Kenya's sacred National Symbols (the National Flag and its four colors, the National Anthem stanzas, the Coat of Arms, and Public Seal); articulate the constitutional rights of Kenyan children (education, healthcare, shelter, safety from neglect and child labour); fulfill child responsibilities at home and school; and embody national patriotism.",
                "sw": "Understand the concept of citizenship and pathways to acquiring Kenyan citizenship (by birth or registration); decode Kenya's sacred National Symbols (the National Flag and its four colors, the National Anthem stanzas, the Coat of Arms, and Public Seal); articulate the constitutional rights of Kenyan children (education, healthcare, shelter, safety from neglect and child labour); fulfill child responsibilities at home and school; and embody national patriotism."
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
                  "id": "mission-g4-soc-u10-m1",
                  "subStrandId": "substrand-g4-soc-u10",
                  "order": 1,
                  "title": {
                    "en": "The National Crest",
                    "sw": "The National Crest"
                  },
                  "description": {
                    "en": "Decode the colors of the flag, stand at attention for the anthem, and study the Coat of Arms!",
                    "sw": "The National Crest"
                  },
                  "storyContext": {
                    "en": "Decode the colors of the flag, stand at attention for the anthem, and study the Coat of Arms!",
                    "sw": "The National Crest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-soc-u10-m2",
                  "subStrandId": "substrand-g4-soc-u10",
                  "order": 2,
                  "title": {
                    "en": "Young Kenyan Patriots",
                    "sw": "Young Kenyan Patriots"
                  },
                  "description": {
                    "en": "Champion children's rights, fulfill personal responsibilities, and protect the motherland with pride!",
                    "sw": "Young Kenyan Patriots"
                  },
                  "storyContext": {
                    "en": "Champion children's rights, fulfill personal responsibilities, and protect the motherland with pride!",
                    "sw": "Young Kenyan Patriots"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-creative-g4",
      "gradeId": "grade-4",
      "code": "CA-G4",
      "title": {
        "en": "Creative Activities",
        "sw": "Sanaa za Ubunifu"
      },
      "description": {
        "en": "Visual arts, crafts, traditional music, indigenous dance, and physical education & sports.",
        "sw": "Mtaala wa Sanaa za Ubunifu kwa Grade 4"
      },
      "icon": "Palette",
      "color": "#8b5cf6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 7,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g4-ca-art",
          "subjectId": "la-creative-g4",
          "code": "CA-G4-STR-01",
          "title": {
            "en": "Art and Craft",
            "sw": "Sanaa na Ufundi"
          },
          "description": {
            "en": "Drawing and still life, painting and color theory, collage and mosaic, clay modeling and pottery, and indigenous crafts including weaving, beadwork, and leatherwork.",
            "sw": "Sanaa na Ufundi"
          },
          "icon": "palette",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-cr-u1",
              "strandId": "strand-g4-ca-art",
              "code": "CA-G4-STR-01-SS1",
              "title": {
                "en": "Drawing, Shading & Still Life",
                "sw": "Drawing, Shading & Still Life"
              },
              "description": {
                "en": "Master elements of art in drawing (line, shape, form, texture, tonal value); execute pencil shading techniques including cross-hatching, stippling, smudging, and circular shading; arrange and draw still life compositions of authentic Kenyan objects (calabashes, clay cooking pots, mangoes, bananas); and illustrate light source, highlights, mid-tones, and cast shadows to produce three-dimensional realism.",
                "sw": "Master elements of art in drawing (line, shape, form, texture, tonal value); execute pencil shading techniques including cross-hatching, stippling, smudging, and circular shading; arrange and draw still life compositions of authentic Kenyan objects (calabashes, clay cooking pots, mangoes, bananas); and illustrate light source, highlights, mid-tones, and cast shadows to produce three-dimensional realism."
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
                  "id": "mission-g4-cr-u1-m1",
                  "subStrandId": "substrand-g4-cr-u1",
                  "order": 1,
                  "title": {
                    "en": "Master of the Pencil & Shading Strokes",
                    "sw": "Master of the Pencil & Shading Strokes"
                  },
                  "description": {
                    "en": "Explore line varieties, master cross-hatching, stippling, and tonal values, and turn flat shapes into 3D forms!",
                    "sw": "Master of the Pencil & Shading Strokes"
                  },
                  "storyContext": {
                    "en": "Explore line varieties, master cross-hatching, stippling, and tonal values, and turn flat shapes into 3D forms!",
                    "sw": "Master of the Pencil & Shading Strokes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u1-m2",
                  "subStrandId": "substrand-g4-cr-u1",
                  "order": 2,
                  "title": {
                    "en": "The Clay Pot & Calabash Still Life Studio",
                    "sw": "The Clay Pot & Calabash Still Life Studio"
                  },
                  "description": {
                    "en": "Set up balanced still life arrangements with traditional pots and fruits, trace light sources, and render realistic cast shadows!",
                    "sw": "The Clay Pot & Calabash Still Life Studio"
                  },
                  "storyContext": {
                    "en": "Set up balanced still life arrangements with traditional pots and fruits, trace light sources, and render realistic cast shadows!",
                    "sw": "The Clay Pot & Calabash Still Life Studio"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cr-u2",
              "strandId": "strand-g4-ca-art",
              "code": "CA-G4-STR-01-SS2",
              "title": {
                "en": "Painting, Color Mixing & Collage / Mosaic",
                "sw": "Painting, Color Mixing & Collage / Mosaic"
              },
              "description": {
                "en": "Explore color theory (primary, secondary, and tertiary colors); mix colors systematically on a palette; differentiate warm colors from cool colors; apply brushwork techniques using poster colors and natural pigments; and produce imaginative collage and mosaic artworks utilizing discarded paper scraps, eggshells, seeds, and fabric cut-outs.",
                "sw": "Explore color theory (primary, secondary, and tertiary colors); mix colors systematically on a palette; differentiate warm colors from cool colors; apply brushwork techniques using poster colors and natural pigments; and produce imaginative collage and mosaic artworks utilizing discarded paper scraps, eggshells, seeds, and fabric cut-outs."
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
                  "id": "mission-g4-cr-u2-m1",
                  "subStrandId": "substrand-g4-cr-u2",
                  "order": 1,
                  "title": {
                    "en": "The Color Alchemist's Palette",
                    "sw": "The Color Alchemist's Palette"
                  },
                  "description": {
                    "en": "Spin the color wheel, blend primary pigments into radiant secondaries, and contrast warm and cool hues!",
                    "sw": "The Color Alchemist's Palette"
                  },
                  "storyContext": {
                    "en": "Spin the color wheel, blend primary pigments into radiant secondaries, and contrast warm and cool hues!",
                    "sw": "The Color Alchemist's Palette"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u2-m2",
                  "subStrandId": "substrand-g4-cr-u2",
                  "order": 2,
                  "title": {
                    "en": "Mosaic & Collage Artisans",
                    "sw": "Mosaic & Collage Artisans"
                  },
                  "description": {
                    "en": "Transform crushed eggshells, fabric scraps, and banana bark into stunning textured Kenyan wildlife and landscapes!",
                    "sw": "Mosaic & Collage Artisans"
                  },
                  "storyContext": {
                    "en": "Transform crushed eggshells, fabric scraps, and banana bark into stunning textured Kenyan wildlife and landscapes!",
                    "sw": "Mosaic & Collage Artisans"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cr-u3",
              "strandId": "strand-g4-ca-art",
              "code": "CA-G4-STR-01-SS3",
              "title": {
                "en": "Clay Modeling, Pottery & Sculpting",
                "sw": "Clay Modeling, Pottery & Sculpting"
              },
              "description": {
                "en": "Harvest and process natural clay from local riverbanks (slaking, kneading, and wedging to eliminate trapped air bubbles); practice hand-building techniques including pinch pots, coil building, and slab construction; sculpt expressive three-dimensional figures of Kenyan domestic animals and wildlife; decorate surfaces through incising, stamping, and pebble burnishing; and follow safe slow shade-drying and firing methods.",
                "sw": "Harvest and process natural clay from local riverbanks (slaking, kneading, and wedging to eliminate trapped air bubbles); practice hand-building techniques including pinch pots, coil building, and slab construction; sculpt expressive three-dimensional figures of Kenyan domestic animals and wildlife; decorate surfaces through incising, stamping, and pebble burnishing; and follow safe slow shade-drying and firing methods."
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
                  "id": "mission-g4-cr-u3-m1",
                  "subStrandId": "substrand-g4-cr-u3",
                  "order": 1,
                  "title": {
                    "en": "The Master Potter's Wheel & Coils",
                    "sw": "The Master Potter's Wheel & Coils"
                  },
                  "description": {
                    "en": "Harvest riverbed clay, wedge out air bubbles, and craft pinch pots and coiled vessels like traditional master potters!",
                    "sw": "The Master Potter's Wheel & Coils"
                  },
                  "storyContext": {
                    "en": "Harvest riverbed clay, wedge out air bubbles, and craft pinch pots and coiled vessels like traditional master potters!",
                    "sw": "The Master Potter's Wheel & Coils"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u3-m2",
                  "subStrandId": "substrand-g4-cr-u3",
                  "order": 2,
                  "title": {
                    "en": "Clay Safari Sculptors",
                    "sw": "Clay Safari Sculptors"
                  },
                  "description": {
                    "en": "Model majestic African lions, elephants, and cattle, engrave traditional motifs, and master slow shade-drying!",
                    "sw": "Clay Safari Sculptors"
                  },
                  "storyContext": {
                    "en": "Model majestic African lions, elephants, and cattle, engrave traditional motifs, and master slow shade-drying!",
                    "sw": "Clay Safari Sculptors"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cr-u4",
              "strandId": "strand-g4-ca-art",
              "code": "CA-G4-STR-01-SS4",
              "title": {
                "en": "Indigenous Crafts: Weaving, Leatherwork & Beadwork",
                "sw": "Indigenous Crafts: Weaving, Leatherwork & Beadwork"
              },
              "description": {
                "en": "Explore Kenya's rich cultural crafts; master plain weave interlacing (warp and weft threads) on cardboard and wooden frame looms using sisal, banana fibres, and reeds; weave traditional baskets (kiondo) and floor mats (mkeka); thread authentic indigenous beadwork (bracelets and neck collars) decoding color symbolism (Maasai, Samburu, Turkana); practice leather punching and thonging; and appreciate the commercial livelihood of Kenyan cottage handicrafts.",
                "sw": "Explore Kenya's rich cultural crafts; master plain weave interlacing (warp and weft threads) on cardboard and wooden frame looms using sisal, banana fibres, and reeds; weave traditional baskets (kiondo) and floor mats (mkeka); thread authentic indigenous beadwork (bracelets and neck collars) decoding color symbolism (Maasai, Samburu, Turkana); practice leather punching and thonging; and appreciate the commercial livelihood of Kenyan cottage handicrafts."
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
                  "id": "mission-g4-cr-u4-m1",
                  "subStrandId": "substrand-g4-cr-u4",
                  "order": 1,
                  "title": {
                    "en": "The Kiondo Weaver's Loom",
                    "sw": "The Kiondo Weaver's Loom"
                  },
                  "description": {
                    "en": "Set up warp threads on cardboard looms, interlace vibrant weft strands, and craft traditional mats and kiondo coasters!",
                    "sw": "The Kiondo Weaver's Loom"
                  },
                  "storyContext": {
                    "en": "Set up warp threads on cardboard looms, interlace vibrant weft strands, and craft traditional mats and kiondo coasters!",
                    "sw": "The Kiondo Weaver's Loom"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u4-m2",
                  "subStrandId": "substrand-g4-cr-u4",
                  "order": 2,
                  "title": {
                    "en": "Maasai Beaders & Leather Guild",
                    "sw": "Maasai Beaders & Leather Guild"
                  },
                  "description": {
                    "en": "Thread colorful beadwork patterns, decode sacred cultural color symbolism, and master leather thonging techniques!",
                    "sw": "Maasai Beaders & Leather Guild"
                  },
                  "storyContext": {
                    "en": "Thread colorful beadwork patterns, decode sacred cultural color symbolism, and master leather thonging techniques!",
                    "sw": "Maasai Beaders & Leather Guild"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-ca-music",
          "subjectId": "la-creative-g4",
          "code": "CA-G4-STR-02",
          "title": {
            "en": "Music and Dance",
            "sw": "Muziki na Ngoma"
          },
          "description": {
            "en": "Elements of music (pitch, rhythm, tempo, dynamics), sol-fa notation, vocal techniques, authentic Kenyan folk songs, traditional musical instruments, and indigenous folk dance performances.",
            "sw": "Muziki na Ngoma"
          },
          "icon": "music",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-cr-u5",
              "strandId": "strand-g4-ca-music",
              "code": "CA-G4-STR-02-SS1",
              "title": {
                "en": "Rhythm, Pitch & Singing Kenyan Folk Songs",
                "sw": "Rhythm, Pitch & Singing Kenyan Folk Songs"
              },
              "description": {
                "en": "Explore the building blocks of music (pitch, rhythm, tempo, dynamics); practice pitch matching and hand signs using sol-fa syllables (doh, ray, me, fah, soh); maintain proper vocal hygiene and diaphragmatic breath support; categorize songs by social function (lullabies, heroic warrior chants, work songs, patriotic hymns); perform authentic Kenyan folk songs in call-and-response style; and exhibit stage etiquette.",
                "sw": "Explore the building blocks of music (pitch, rhythm, tempo, dynamics); practice pitch matching and hand signs using sol-fa syllables (doh, ray, me, fah, soh); maintain proper vocal hygiene and diaphragmatic breath support; categorize songs by social function (lullabies, heroic warrior chants, work songs, patriotic hymns); perform authentic Kenyan folk songs in call-and-response style; and exhibit stage etiquette."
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
                  "id": "mission-g4-cr-u5-m1",
                  "subStrandId": "substrand-g4-cr-u5",
                  "order": 1,
                  "title": {
                    "en": "Rhythms of the Highveld",
                    "sw": "Rhythms of the Highveld"
                  },
                  "description": {
                    "en": "Match sol-fa pitches, master tempo and dynamics, and warm up your vocal cords with Kodály hand signs!",
                    "sw": "Rhythms of the Highveld"
                  },
                  "storyContext": {
                    "en": "Match sol-fa pitches, master tempo and dynamics, and warm up your vocal cords with Kodály hand signs!",
                    "sw": "Rhythms of the Highveld"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u5-m2",
                  "subStrandId": "substrand-g4-cr-u5",
                  "order": 2,
                  "title": {
                    "en": "The Folk Chorus Jubilee",
                    "sw": "The Folk Chorus Jubilee"
                  },
                  "description": {
                    "en": "Lead call-and-response choruses, classify harvest lullabies, and sing authentic Kenyan patriotic harmonies!",
                    "sw": "The Folk Chorus Jubilee"
                  },
                  "storyContext": {
                    "en": "Lead call-and-response choruses, classify harvest lullabies, and sing authentic Kenyan patriotic harmonies!",
                    "sw": "The Folk Chorus Jubilee"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cr-u6",
              "strandId": "strand-g4-ca-music",
              "code": "CA-G4-STR-02-SS2",
              "title": {
                "en": "Traditional Musical Instruments & Folk Dance Performance",
                "sw": "Traditional Musical Instruments & Folk Dance Performance"
              },
              "description": {
                "en": "Classify traditional Kenyan musical instruments into membranophones (drums like Isukuti and Chapuo), chordophones (string instruments like Nyatiti, Wandindi, and Obokano), aerophones (wind instruments like Coro and Bung'o), and idiophones (self-sounding percussion like Kayamba and Njuga); demonstrate instrument care and tuning; choreograph indigenous folk dances (Chakacha, Isukuti, Kilumi, Kamabeka); execute dynamic spatial dance formations (circle, line, serpentine); and assemble authentic traditional costumes, headgear, and body ornaments.",
                "sw": "Classify traditional Kenyan musical instruments into membranophones (drums like Isukuti and Chapuo), chordophones (string instruments like Nyatiti, Wandindi, and Obokano), aerophones (wind instruments like Coro and Bung'o), and idiophones (self-sounding percussion like Kayamba and Njuga); demonstrate instrument care and tuning; choreograph indigenous folk dances (Chakacha, Isukuti, Kilumi, Kamabeka); execute dynamic spatial dance formations (circle, line, serpentine); and assemble authentic traditional costumes, headgear, and body ornaments."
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
                  "id": "mission-g4-cr-u6-m1",
                  "subStrandId": "substrand-g4-cr-u6",
                  "order": 1,
                  "title": {
                    "en": "The Symphony of Savannah Strings & Horns",
                    "sw": "The Symphony of Savannah Strings & Horns"
                  },
                  "description": {
                    "en": "Pluck the Nyatiti lyre, blow animal horns, beat the Isukuti drum, and categorize Kenya's great acoustic instruments!",
                    "sw": "The Symphony of Savannah Strings & Horns"
                  },
                  "storyContext": {
                    "en": "Pluck the Nyatiti lyre, blow animal horns, beat the Isukuti drum, and categorize Kenya's great acoustic instruments!",
                    "sw": "The Symphony of Savannah Strings & Horns"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u6-m2",
                  "subStrandId": "substrand-g4-cr-u6",
                  "order": 2,
                  "title": {
                    "en": "The Grand Folk Dance Arena",
                    "sw": "The Grand Folk Dance Arena"
                  },
                  "description": {
                    "en": "Step into the arena, execute Chakacha hip sways and Isukuti shoulder vibrations, and master dynamic circular formations!",
                    "sw": "The Grand Folk Dance Arena"
                  },
                  "storyContext": {
                    "en": "Step into the arena, execute Chakacha hip sways and Isukuti shoulder vibrations, and master dynamic circular formations!",
                    "sw": "The Grand Folk Dance Arena"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-ca-sports",
          "subjectId": "la-creative-g4",
          "code": "CA-G4-STR-03",
          "title": {
            "en": "Physical Education and Sports",
            "sw": "Elimu ya Kimwili na Michezo"
          },
          "description": {
            "en": "Track athletics and sprint starts, relay baton handovers, middle-distance pacing, field events, ball games, gymnastics agility, rope skipping, and swimming safety.",
            "sw": "Elimu ya Kimwili na Michezo"
          },
          "icon": "activity",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-cr-u7",
              "strandId": "strand-g4-ca-sports",
              "code": "CA-G4-STR-03-SS1",
              "title": {
                "en": "Athletics: Track, Field & Relay Running",
                "sw": "Athletics: Track, Field & Relay Running"
              },
              "description": {
                "en": "Master sprint running techniques (crouch start commands: 'On your marks', 'Set', whistle/gun; forward lean, high knee drive, vigorous arm swings); practice 4 x 100m relay running and seamless baton handovers (upsweep and downsweep passes within the 20-metre changeover zone); learn middle-distance aerobic pacing inspired by Kenyan athletic legends (Eliud Kipchoge, Faith Kipyegon); practice standing long jump and soft-ball throw; and observe sports safety (warm-ups, cooling down, hydration, and fair play).",
                "sw": "Master sprint running techniques (crouch start commands: 'On your marks', 'Set', whistle/gun; forward lean, high knee drive, vigorous arm swings); practice 4 x 100m relay running and seamless baton handovers (upsweep and downsweep passes within the 20-metre changeover zone); learn middle-distance aerobic pacing inspired by Kenyan athletic legends (Eliud Kipchoge, Faith Kipyegon); practice standing long jump and soft-ball throw; and observe sports safety (warm-ups, cooling down, hydration, and fair play)."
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
                  "id": "mission-g4-cr-u7-m1",
                  "subStrandId": "substrand-g4-cr-u7",
                  "order": 1,
                  "title": {
                    "en": "Chasing the Baton Lightning",
                    "sw": "Chasing the Baton Lightning"
                  },
                  "description": {
                    "en": "Launch from the crouch start blocks, accelerate down the lane, and execute seamless baton handovers!",
                    "sw": "Chasing the Baton Lightning"
                  },
                  "storyContext": {
                    "en": "Launch from the crouch start blocks, accelerate down the lane, and execute seamless baton handovers!",
                    "sw": "Chasing the Baton Lightning"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u7-m2",
                  "subStrandId": "substrand-g4-cr-u7",
                  "order": 2,
                  "title": {
                    "en": "Savanna Track Champions",
                    "sw": "Savanna Track Champions"
                  },
                  "description": {
                    "en": "Pace your laps like Kenyan distance legends, spring off the broad jump line, and champion sportsmanship!",
                    "sw": "Savanna Track Champions"
                  },
                  "storyContext": {
                    "en": "Pace your laps like Kenyan distance legends, spring off the broad jump line, and champion sportsmanship!",
                    "sw": "Savanna Track Champions"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cr-u8",
              "strandId": "strand-g4-ca-sports",
              "code": "CA-G4-STR-03-SS2",
              "title": {
                "en": "Ball Games & Team Sports (Football, Netball, Volleyball)",
                "sw": "Ball Games & Team Sports (Football, Netball, Volleyball)"
              },
              "description": {
                "en": "Develop ball handling and game execution in Kenya's primary team sports: Football (dribbling using inside and outside of feet, instep passing, trapping, goalkeeping, throw-ins, offside and fouls); Netball (chest pass, bounce pass, overhead shoulder pass, footwork rule, pivoting, goal shooting); Volleyball (underhand serve, forearm bump pass, overhead setting, court positioning); indigenous target and evasion ball games (Kati); and foster team communication and fair play.",
                "sw": "Develop ball handling and game execution in Kenya's primary team sports: Football (dribbling using inside and outside of feet, instep passing, trapping, goalkeeping, throw-ins, offside and fouls); Netball (chest pass, bounce pass, overhead shoulder pass, footwork rule, pivoting, goal shooting); Volleyball (underhand serve, forearm bump pass, overhead setting, court positioning); indigenous target and evasion ball games (Kati); and foster team communication and fair play."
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
                  "id": "mission-g4-cr-u8-m1",
                  "subStrandId": "substrand-g4-cr-u8",
                  "order": 1,
                  "title": {
                    "en": "Harambee Stars Pitch Prodigy",
                    "sw": "Harambee Stars Pitch Prodigy"
                  },
                  "description": {
                    "en": "Dribble past cones, deliver pinpoint push passes, master throw-ins, and score top-corner goals!",
                    "sw": "Harambee Stars Pitch Prodigy"
                  },
                  "storyContext": {
                    "en": "Dribble past cones, deliver pinpoint push passes, master throw-ins, and score top-corner goals!",
                    "sw": "Harambee Stars Pitch Prodigy"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u8-m2",
                  "subStrandId": "substrand-g4-cr-u8",
                  "order": 2,
                  "title": {
                    "en": "Court Aces & Volleyball Spikers",
                    "sw": "Court Aces & Volleyball Spikers"
                  },
                  "description": {
                    "en": "Pivot without traveling, execute crisp chest passes, bump volleyball rallies over the net, and dodge like a Kati legend!",
                    "sw": "Court Aces & Volleyball Spikers"
                  },
                  "storyContext": {
                    "en": "Pivot without traveling, execute crisp chest passes, bump volleyball rallies over the net, and dodge like a Kati legend!",
                    "sw": "Court Aces & Volleyball Spikers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cr-u9",
              "strandId": "strand-g4-ca-sports",
              "code": "CA-G4-STR-03-SS3",
              "title": {
                "en": "Gymnastics, Rope Skipping & Water / Swimming Safety",
                "sw": "Gymnastics, Rope Skipping & Water / Swimming Safety"
              },
              "description": {
                "en": "Execute educational gymnastics movements (static one-point and two-point balances, forward rolls on padded mats, pencil rolls, bunny hops over low obstacles); develop cardiovascular endurance and timing through individual and paired rope skipping routines; master lifesaving water safety rules around Kenyan rivers, lakes, dams, and swimming pools; learn flutter kicks and arm actions; and practice dry-land rescue techniques (reach or throw, never go in).",
                "sw": "Execute educational gymnastics movements (static one-point and two-point balances, forward rolls on padded mats, pencil rolls, bunny hops over low obstacles); develop cardiovascular endurance and timing through individual and paired rope skipping routines; master lifesaving water safety rules around Kenyan rivers, lakes, dams, and swimming pools; learn flutter kicks and arm actions; and practice dry-land rescue techniques (reach or throw, never go in)."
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
                  "id": "mission-g4-cr-u9-m1",
                  "subStrandId": "substrand-g4-cr-u9",
                  "order": 1,
                  "title": {
                    "en": "Acrobatic Floor Masters",
                    "sw": "Acrobatic Floor Masters"
                  },
                  "description": {
                    "en": "Hold rock-solid tripod balances, execute seamless forward rolls with tucked chins, and conquer the balance beam!",
                    "sw": "Acrobatic Floor Masters"
                  },
                  "storyContext": {
                    "en": "Hold rock-solid tripod balances, execute seamless forward rolls with tucked chins, and conquer the balance beam!",
                    "sw": "Acrobatic Floor Masters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cr-u9-m2",
                  "subStrandId": "substrand-g4-cr-u9",
                  "order": 2,
                  "title": {
                    "en": "Aquatic Sentinels & Skip Stars",
                    "sw": "Aquatic Sentinels & Skip Stars"
                  },
                  "description": {
                    "en": "Skip ropes with rhythm, master flutter kicks, and become certified water safety sentinels with 'Reach or Throw' rescues!",
                    "sw": "Aquatic Sentinels & Skip Stars"
                  },
                  "storyContext": {
                    "en": "Skip ropes with rhythm, master flutter kicks, and become certified water safety sentinels with 'Reach or Throw' rescues!",
                    "sw": "Aquatic Sentinels & Skip Stars"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 50,
                  "coinReward": 20,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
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
      "id": "la-cre-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-CHRI",
      "title": {
        "en": "Christian Religious Education",
        "sw": "Elimu ya Dini ya Kikristo"
      },
      "description": {
        "en": "Understanding self-worth as God’s unique creation, environmental stewardship, the structure and heroes of the Holy Bible, the ministry and parables of Jesus Christ, and living moral Christian values.",
        "sw": "Mtaala wa Elimu ya Dini ya Kikristo kwa Grade 4"
      },
      "icon": "Heart",
      "color": "#f97316",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 8,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g4-cre-creation",
          "subjectId": "la-cre-g4",
          "code": "CRE-G4-STR-01",
          "title": {
            "en": "Creation and the Environment",
            "sw": "Uumbaji na Mazingira"
          },
          "description": {
            "en": "Self-worth, God-given talents and emotions, and stewarding God’s creation through environmental conservation and wildlife protection.",
            "sw": "Uumbaji na Mazingira"
          },
          "icon": "sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-cre-u1",
              "strandId": "strand-g4-cre-creation",
              "code": "CRE-G4-STR-01-SS1",
              "title": {
                "en": "My Purpose, God-Given Talents & Emotional Well-Being",
                "sw": "My Purpose, God-Given Talents & Emotional Well-Being"
              },
              "description": {
                "en": "Appreciating human uniqueness as created in the image of God; identifying God-given gifts, abilities, and talents; using talents responsibly to serve family, school, and community; expressing and managing strong emotions (anger, fear, jealousy, sadness) through prayer, self-control, and biblical guidance.",
                "sw": "Appreciating human uniqueness as created in the image of God; identifying God-given gifts, abilities, and talents; using talents responsibly to serve family, school, and community; expressing and managing strong emotions (anger, fear, jealousy, sadness) through prayer, self-control, and biblical guidance."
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
                  "id": "mission-g4-cre-u1-m1",
                  "subStrandId": "substrand-g4-cre-u1",
                  "order": 1,
                  "title": {
                    "en": "Masterpiece of Purpose Quest",
                    "sw": "Masterpiece of Purpose Quest"
                  },
                  "description": {
                    "en": "Explore the wonder of God's creation, celebrate your unique gifts and talents, and learn how to use them to serve your school and community!",
                    "sw": "Masterpiece of Purpose Quest"
                  },
                  "storyContext": {
                    "en": "Explore the wonder of God's creation, celebrate your unique gifts and talents, and learn how to use them to serve your school and community!",
                    "sw": "Masterpiece of Purpose Quest"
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
                  "badgeUnlockId": "badge-unique-masterpiece",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cre-u1-m2",
                  "subStrandId": "substrand-g4-cre-u1",
                  "order": 2,
                  "title": {
                    "en": "Emotional Wisdom & Self-Control Quest",
                    "sw": "Emotional Wisdom & Self-Control Quest"
                  },
                  "description": {
                    "en": "Discover godly ways to handle anger, fear, and sorrow, choosing patience, prayer, and peaceful resolution in everyday situations.",
                    "sw": "Emotional Wisdom & Self-Control Quest"
                  },
                  "storyContext": {
                    "en": "Discover godly ways to handle anger, fear, and sorrow, choosing patience, prayer, and peaceful resolution in everyday situations.",
                    "sw": "Emotional Wisdom & Self-Control Quest"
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
                  "badgeUnlockId": "badge-peaceful-heart",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cre-u2",
              "strandId": "strand-g4-cre-creation",
              "code": "CRE-G4-STR-01-SS2",
              "title": {
                "en": "Caring for God’s Creation & Environmental Stewardship",
                "sw": "Caring for God’s Creation & Environmental Stewardship"
              },
              "description": {
                "en": "Recognizing God as the Creator of the natural world; understanding human responsibility to care for plants, domestic animals, wildlife, soil, and water bodies; engaging in practical conservation activities such as planting indigenous trees, avoiding plastic litter, conserving water, and protecting Kenya's rich wildlife heritage.",
                "sw": "Recognizing God as the Creator of the natural world; understanding human responsibility to care for plants, domestic animals, wildlife, soil, and water bodies; engaging in practical conservation activities such as planting indigenous trees, avoiding plastic litter, conserving water, and protecting Kenya's rich wildlife heritage."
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
                  "id": "mission-g4-cre-u2-m1",
                  "subStrandId": "substrand-g4-cre-u2",
                  "order": 1,
                  "title": {
                    "en": "Eden Stewards & Wildlife Guardians Quest",
                    "sw": "Eden Stewards & Wildlife Guardians Quest"
                  },
                  "description": {
                    "en": "Explore God's handiwork in nature, appreciate wild and domestic creatures, and embrace your role as a faithful caretaker of creation!",
                    "sw": "Eden Stewards & Wildlife Guardians Quest"
                  },
                  "storyContext": {
                    "en": "Explore God's handiwork in nature, appreciate wild and domestic creatures, and embrace your role as a faithful caretaker of creation!",
                    "sw": "Eden Stewards & Wildlife Guardians Quest"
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
                  "badgeUnlockId": "badge-wildlife-guardian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cre-u2-m2",
                  "subStrandId": "substrand-g4-cre-u2",
                  "order": 2,
                  "title": {
                    "en": "Green Shamba & Clean Water Stewardship Quest",
                    "sw": "Green Shamba & Clean Water Stewardship Quest"
                  },
                  "description": {
                    "en": "Engage in tree planting, clean school grounds, protect water sources, and show practical love for God by caring for His living world.",
                    "sw": "Green Shamba & Clean Water Stewardship Quest"
                  },
                  "storyContext": {
                    "en": "Engage in tree planting, clean school grounds, protect water sources, and show practical love for God by caring for His living world.",
                    "sw": "Green Shamba & Clean Water Stewardship Quest"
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
                  "badgeUnlockId": "badge-earth-steward",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-cre-bible",
          "subjectId": "la-cre-g4",
          "code": "CRE-G4-STR-02",
          "title": {
            "en": "The Holy Bible and Heroes of Faith",
            "sw": "Biblia Takatifu na Mashujaa wa Imani"
          },
          "description": {
            "en": "Structure and divisions of the Holy Bible (Old and New Testaments), respectful handling of scripture, and heroic faith journeys of Moses, Ruth, and David.",
            "sw": "Biblia Takatifu na Mashujaa wa Imani"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-cre-u3",
              "strandId": "strand-g4-cre-bible",
              "code": "CRE-G4-STR-02-SS1",
              "title": {
                "en": "Divisions, Structure & Reverence for the Holy Bible",
                "sw": "Divisions, Structure & Reverence for the Holy Bible"
              },
              "description": {
                "en": "Understanding the Holy Bible as the inspired word of God; mastering its two main testaments: Old Testament (39 books) and New Testament (27 books, totaling 66 books); identifying major literary groups of books (Law/Pentateuch, Historical books, Poetic books, Prophetic books, the 4 Gospels, Epistles, Revelation); handling and preserving the printed Bible with reverence; using chapter and verse references to locate scriptures.",
                "sw": "Understanding the Holy Bible as the inspired word of God; mastering its two main testaments: Old Testament (39 books) and New Testament (27 books, totaling 66 books); identifying major literary groups of books (Law/Pentateuch, Historical books, Poetic books, Prophetic books, the 4 Gospels, Epistles, Revelation); handling and preserving the printed Bible with reverence; using chapter and verse references to locate scriptures."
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
                  "id": "mission-g4-cre-u3-m1",
                  "subStrandId": "substrand-g4-cre-u3",
                  "order": 1,
                  "title": {
                    "en": "Testament Explorer & 66 Books Quest",
                    "sw": "Testament Explorer & 66 Books Quest"
                  },
                  "description": {
                    "en": "Master the structure of the Holy Bible, explore the 39 books of the Old Testament and 27 books of the New Testament, and learn how to navigate chapters and verses!",
                    "sw": "Testament Explorer & 66 Books Quest"
                  },
                  "storyContext": {
                    "en": "Master the structure of the Holy Bible, explore the 39 books of the Old Testament and 27 books of the New Testament, and learn how to navigate chapters and verses!",
                    "sw": "Testament Explorer & 66 Books Quest"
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
                  "badgeUnlockId": "badge-scripture-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cre-u3-m2",
                  "subStrandId": "substrand-g4-cre-u3",
                  "order": 2,
                  "title": {
                    "en": "Sacred Scripture Custodian Quest",
                    "sw": "Sacred Scripture Custodian Quest"
                  },
                  "description": {
                    "en": "Discover the major literary groups of biblical books, handle the Holy Scriptures with reverence, and illuminate your path with God's truth!",
                    "sw": "Sacred Scripture Custodian Quest"
                  },
                  "storyContext": {
                    "en": "Discover the major literary groups of biblical books, handle the Holy Scriptures with reverence, and illuminate your path with God's truth!",
                    "sw": "Sacred Scripture Custodian Quest"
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
                  "badgeUnlockId": "badge-word-custodian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g4-cre-u4",
              "strandId": "strand-g4-cre-bible",
              "code": "CRE-G4-STR-02-SS2",
              "title": {
                "en": "Heroes of Faith: Moses, Ruth, and David",
                "sw": "Heroes of Faith: Moses, Ruth, and David"
              },
              "description": {
                "en": "Studying key Old Testament faith models and their courageous obedience to God: Moses’ early life in Egypt, his encounter with God at the burning bush in Exodus 3, and his obedience in leading the Israelites; Ruth’s loyalty, selfless love, and devotion to Naomi (Ruth 1:16); young David’s faith, courage against the Philistine giant Goliath (1 Samuel 17), and his repentance when he made mistakes.",
                "sw": "Studying key Old Testament faith models and their courageous obedience to God: Moses’ early life in Egypt, his encounter with God at the burning bush in Exodus 3, and his obedience in leading the Israelites; Ruth’s loyalty, selfless love, and devotion to Naomi (Ruth 1:16); young David’s faith, courage against the Philistine giant Goliath (1 Samuel 17), and his repentance when he made mistakes."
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
                  "id": "mission-g4-cre-u4-m1",
                  "subStrandId": "substrand-g4-cre-u4",
                  "order": 1,
                  "title": {
                    "en": "Burning Bush & Faithful Journey Quest",
                    "sw": "Burning Bush & Faithful Journey Quest"
                  },
                  "description": {
                    "en": "Follow Moses from the reed basket on the Nile to the miraculous burning bush on Mount Horeb, and discover the power of obedience to God's calling!",
                    "sw": "Burning Bush & Faithful Journey Quest"
                  },
                  "storyContext": {
                    "en": "Follow Moses from the reed basket on the Nile to the miraculous burning bush on Mount Horeb, and discover the power of obedience to God's calling!",
                    "sw": "Burning Bush & Faithful Journey Quest"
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
                  "badgeUnlockId": "badge-burning-bush",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cre-u4-m2",
                  "subStrandId": "substrand-g4-cre-u4",
                  "order": 2,
                  "title": {
                    "en": "Courageous Heart & Royal Faith Quest",
                    "sw": "Courageous Heart & Royal Faith Quest"
                  },
                  "description": {
                    "en": "Learn loyalty and selflessness with Ruth, and join young shepherd David facing giant Goliath with bold faith in the Lord Almighty!",
                    "sw": "Courageous Heart & Royal Faith Quest"
                  },
                  "storyContext": {
                    "en": "Learn loyalty and selflessness with Ruth, and join young shepherd David facing giant Goliath with bold faith in the Lord Almighty!",
                    "sw": "Courageous Heart & Royal Faith Quest"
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
                  "badgeUnlockId": "badge-davidic-courage",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-cre-jesus",
          "subjectId": "la-cre-g4",
          "code": "CRE-G4-STR-03",
          "title": {
            "en": "Life, Ministry, and Teachings of Jesus Christ",
            "sw": "Maisha, Huduma na Mafundisho ya Yesu Kristo"
          },
          "description": {
            "en": "Birth and baptism of Jesus, compassion in performing miracles, Kingdom parables, and embodying Christian values of love, obedience, and forgiveness.",
            "sw": "Maisha, Huduma na Mafundisho ya Yesu Kristo"
          },
          "icon": "heart",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-cre-u5",
              "strandId": "strand-g4-cre-jesus",
              "code": "CRE-G4-STR-03-SS1",
              "title": {
                "en": "Life, Ministry, and Teachings of Jesus Christ",
                "sw": "Life, Ministry, and Teachings of Jesus Christ"
              },
              "description": {
                "en": "Exploring the birth and boyhood of Jesus; His baptism by John in the River Jordan; His calling of the disciples; compassionate miracles (calming the storm on Lake Galilee, healing the paralyzed man lowered through the roof, feeding the 5,000); understanding His Kingdom parables (The Sower, The Good Samaritan, The Lost Sheep); practicing the Golden Rule and Christ-like compassion.",
                "sw": "Exploring the birth and boyhood of Jesus; His baptism by John in the River Jordan; His calling of the disciples; compassionate miracles (calming the storm on Lake Galilee, healing the paralyzed man lowered through the roof, feeding the 5,000); understanding His Kingdom parables (The Sower, The Good Samaritan, The Lost Sheep); practicing the Golden Rule and Christ-like compassion."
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
                  "id": "mission-g4-cre-u5-m1",
                  "subStrandId": "substrand-g4-cre-u5",
                  "order": 1,
                  "title": {
                    "en": "Miracle Worker & Healing Touch Quest",
                    "sw": "Miracle Worker & Healing Touch Quest"
                  },
                  "description": {
                    "en": "Witness the divine authority of Jesus Christ as He calms raging storms, heals the sick, and multiplies a boy's lunch to feed thousands!",
                    "sw": "Miracle Worker & Healing Touch Quest"
                  },
                  "storyContext": {
                    "en": "Witness the divine authority of Jesus Christ as He calms raging storms, heals the sick, and multiplies a boy's lunch to feed thousands!",
                    "sw": "Miracle Worker & Healing Touch Quest"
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
                  "badgeUnlockId": "badge-miracle-witness",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-cre-u5-m2",
                  "subStrandId": "substrand-g4-cre-u5",
                  "order": 2,
                  "title": {
                    "en": "Kingdom Parables & Good Samaritan Quest",
                    "sw": "Kingdom Parables & Good Samaritan Quest"
                  },
                  "description": {
                    "en": "Unlock Jesus' profound parables, discover the unconditional love of God, and learn what it truly means to be a loving neighbor in Kenya!",
                    "sw": "Kingdom Parables & Good Samaritan Quest"
                  },
                  "storyContext": {
                    "en": "Unlock Jesus' profound parables, discover the unconditional love of God, and learn what it truly means to be a loving neighbor in Kenya!",
                    "sw": "Kingdom Parables & Good Samaritan Quest"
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
                  "badgeUnlockId": "badge-good-samaritan",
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
      "id": "la-ire-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-ISLA",
      "title": {
        "en": "Islamic Religious Education",
        "sw": "Elimu ya Dini ya Kiislamu"
      },
      "description": {
        "en": "Recitation and reflection on selected Surahs (Al-Fil, Quraysh, Al-Ma’un, Al-Kawthar), the exemplary life of Prophet Muhammad (SAW), Islamic moral etiquette (Akhlaq), and fulfilling the pillars of Iman and daily Salah.",
        "sw": "Mtaala wa Elimu ya Dini ya Kiislamu kwa Grade 4"
      },
      "icon": "Moon",
      "color": "#14b8a6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 9,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g4-ire-quran",
          "subjectId": "la-ire-g4",
          "code": "IRE-G4-STR-01",
          "title": {
            "en": "The Holy Qur'an",
            "sw": "Qur'ani Tukufu"
          },
          "description": {
            "en": "Recitation, comprehension, and moral lessons from Surahs Al-Fil, Quraysh, Al-Ma'un, and Al-Kawthar, alongside respectful care of the Holy Mushaf.",
            "sw": "Qur'ani Tukufu"
          },
          "icon": "book",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-ire-u1",
              "strandId": "strand-g4-ire-quran",
              "code": "IRE-G4-STR-01-SS1",
              "title": {
                "en": "Selected Surahs (Al-Fil, Quraysh, Al-Ma'un, Al-Kawthar) & Mushaf Reverence",
                "sw": "Selected Surahs (Al-Fil, Quraysh, Al-Ma'un, Al-Kawthar) & Mushaf Reverence"
              },
              "description": {
                "en": "Reciting, memorizing, and understanding the core themes and moral teachings of Surah Al-Fil (The Elephant and Abraha's army), Surah Quraysh (security, sustenance, and gratitude to Allah), Surah Al-Ma'un (condemnation of hypocrisy, neglecting orphans, and refusing small neighborly assistance), and Surah Al-Kawthar (Allah's abundant favor and devotion); understanding proper etiquette (Adab) in handling and reciting the Holy Qur'an with Taharah (purity).",
                "sw": "Reciting, memorizing, and understanding the core themes and moral teachings of Surah Al-Fil (The Elephant and Abraha's army), Surah Quraysh (security, sustenance, and gratitude to Allah), Surah Al-Ma'un (condemnation of hypocrisy, neglecting orphans, and refusing small neighborly assistance), and Surah Al-Kawthar (Allah's abundant favor and devotion); understanding proper etiquette (Adab) in handling and reciting the Holy Qur'an with Taharah (purity)."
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
                  "id": "mission-g4-ire-u1-m1",
                  "subStrandId": "substrand-g4-ire-u1",
                  "order": 1,
                  "title": {
                    "en": "Divine Protection & Surah Explorer Quest",
                    "sw": "Divine Protection & Surah Explorer Quest"
                  },
                  "description": {
                    "en": "Explore the miraculous history of Surah Al-Fil and Surah Quraysh, discover Allah's protection of the Ka'bah, and cultivate deep gratitude for daily blessings!",
                    "sw": "Divine Protection & Surah Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Explore the miraculous history of Surah Al-Fil and Surah Quraysh, discover Allah's protection of the Ka'bah, and cultivate deep gratitude for daily blessings!",
                    "sw": "Divine Protection & Surah Explorer Quest"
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
                  "badgeUnlockId": "badge-surah-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-ire-u1-m2",
                  "subStrandId": "substrand-g4-ire-u1",
                  "order": 2,
                  "title": {
                    "en": "Kindness to Orphans & Sacred Mushaf Quest",
                    "sw": "Kindness to Orphans & Sacred Mushaf Quest"
                  },
                  "description": {
                    "en": "Put the lessons of Surah Al-Ma'un and Al-Kawthar into action: support orphans, share small acts of neighborly kindness, and honor the Holy Mushaf!",
                    "sw": "Kindness to Orphans & Sacred Mushaf Quest"
                  },
                  "storyContext": {
                    "en": "Put the lessons of Surah Al-Ma'un and Al-Kawthar into action: support orphans, share small acts of neighborly kindness, and honor the Holy Mushaf!",
                    "sw": "Kindness to Orphans & Sacred Mushaf Quest"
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
                  "badgeUnlockId": "badge-mushaf-honor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-ire-sirah",
          "subjectId": "la-ire-g4",
          "code": "IRE-G4-STR-02",
          "title": {
            "en": "Sirah (Life of Prophet Muhammad SAW)",
            "sw": "Sirah (Maisha ya Mtume Muhammad SAW)"
          },
          "description": {
            "en": "Childhood in Makkah, foster care by Halimah, trade caravan to Syria, earning the title Al-Amin (The Trustworthy), and marriage to Sayyidatna Khadijah (RA).",
            "sw": "Sirah (Maisha ya Mtume Muhammad SAW)"
          },
          "icon": "moon",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-ire-u2",
              "strandId": "strand-g4-ire-sirah",
              "code": "IRE-G4-STR-02-SS1",
              "title": {
                "en": "Youth of the Prophet (SAW), Al-Amin & Marriage to Khadijah (RA)",
                "sw": "Youth of the Prophet (SAW), Al-Amin & Marriage to Khadijah (RA)"
              },
              "description": {
                "en": "Studying the noble childhood and youth of Prophet Muhammad (SAW): early foster life in the desert with Halimah As-Sa'diyyah; his grandfather Abdul Muttalib and uncle Abu Talib caring for him; the commercial trade trip to Syria and meeting monk Bahira; earning the revered titles of As-Sadiq (The Truthful) and Al-Amin (The Trustworthy); successful trade expedition to Syria managing the merchandise of Sayyidatna Khadijah (RA) assisted by Maysarah; and marriage to noble lady Khadijah (RA).",
                "sw": "Studying the noble childhood and youth of Prophet Muhammad (SAW): early foster life in the desert with Halimah As-Sa'diyyah; his grandfather Abdul Muttalib and uncle Abu Talib caring for him; the commercial trade trip to Syria and meeting monk Bahira; earning the revered titles of As-Sadiq (The Truthful) and Al-Amin (The Trustworthy); successful trade expedition to Syria managing the merchandise of Sayyidatna Khadijah (RA) assisted by Maysarah; and marriage to noble lady Khadijah (RA)."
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
                  "id": "mission-g4-ire-u2-m1",
                  "subStrandId": "substrand-g4-ire-u2",
                  "order": 1,
                  "title": {
                    "en": "Youth of Makkah & Merchant Caravan Quest",
                    "sw": "Youth of Makkah & Merchant Caravan Quest"
                  },
                  "description": {
                    "en": "Follow young Muhammad (SAW) through the desert sands of Banu Sa'd, his upbringing with Abu Talib, and the historic caravan journey to Syria!",
                    "sw": "Youth of Makkah & Merchant Caravan Quest"
                  },
                  "storyContext": {
                    "en": "Follow young Muhammad (SAW) through the desert sands of Banu Sa'd, his upbringing with Abu Talib, and the historic caravan journey to Syria!",
                    "sw": "Youth of Makkah & Merchant Caravan Quest"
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
                  "badgeUnlockId": "badge-desert-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-ire-u2-m2",
                  "subStrandId": "substrand-g4-ire-u2",
                  "order": 2,
                  "title": {
                    "en": "Crown of Truthfulness & Royal Trust Quest",
                    "sw": "Crown of Truthfulness & Royal Trust Quest"
                  },
                  "description": {
                    "en": "Discover why Makkah crowned young Muhammad (SAW) as Al-Amin, witness his business integrity with Maysarah, and celebrate his marriage to noble Khadijah (RA)!",
                    "sw": "Crown of Truthfulness & Royal Trust Quest"
                  },
                  "storyContext": {
                    "en": "Discover why Makkah crowned young Muhammad (SAW) as Al-Amin, witness his business integrity with Maysarah, and celebrate his marriage to noble Khadijah (RA)!",
                    "sw": "Crown of Truthfulness & Royal Trust Quest"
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
                  "badgeUnlockId": "badge-al-amin",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-ire-akhlaq",
          "subjectId": "la-ire-g4",
          "code": "IRE-G4-STR-03",
          "title": {
            "en": "Hadith and Moral Conduct (Akhlaq)",
            "sw": "Hadithi na Maadili Mema (Akhlaq)"
          },
          "description": {
            "en": "Noble speech, truthfulness, personal hygiene and Taharah (cleanliness), honoring parents (Birr al-Walidayn), and peaceful coexistence in the community.",
            "sw": "Hadithi na Maadili Mema (Akhlaq)"
          },
          "icon": "shield",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-ire-u3",
              "strandId": "strand-g4-ire-akhlaq",
              "code": "IRE-G4-STR-03-SS1",
              "title": {
                "en": "Hadith and Moral Conduct: Truthfulness, Cleanliness (Taharah) & Respect for Parents",
                "sw": "Hadith and Moral Conduct: Truthfulness, Cleanliness (Taharah) & Respect for Parents"
              },
              "description": {
                "en": "Understanding Hadith on truthfulness (Sidq leads to righteousness and Paradise; lying leads to wickedness and Hellfire); controlling speech and avoiding backbiting (Ghibah) and name-calling; personal and environmental cleanliness (Taharah is half of faith - Sunan an-Nasa'i); honoring and obeying parents (Birr al-Walidayn) according to Surah Al-Isra (17:23-24); practicing polite Islamic greetings (Salam) and manners when eating and drinking.",
                "sw": "Understanding Hadith on truthfulness (Sidq leads to righteousness and Paradise; lying leads to wickedness and Hellfire); controlling speech and avoiding backbiting (Ghibah) and name-calling; personal and environmental cleanliness (Taharah is half of faith - Sunan an-Nasa'i); honoring and obeying parents (Birr al-Walidayn) according to Surah Al-Isra (17:23-24); practicing polite Islamic greetings (Salam) and manners when eating and drinking."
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
                  "id": "mission-g4-ire-u3-m1",
                  "subStrandId": "substrand-g4-ire-u3",
                  "order": 1,
                  "title": {
                    "en": "Shield of Honesty & Pure Heart Quest",
                    "sw": "Shield of Honesty & Pure Heart Quest"
                  },
                  "description": {
                    "en": "Discover the blessing of truthfulness, guard your tongue against hurtful speech, and spread the peace of Salam across your school!",
                    "sw": "Shield of Honesty & Pure Heart Quest"
                  },
                  "storyContext": {
                    "en": "Discover the blessing of truthfulness, guard your tongue against hurtful speech, and spread the peace of Salam across your school!",
                    "sw": "Shield of Honesty & Pure Heart Quest"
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
                  "badgeUnlockId": "badge-truthful-shield",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-ire-u3-m2",
                  "subStrandId": "substrand-g4-ire-u3",
                  "order": 2,
                  "title": {
                    "en": "Pearl of Cleanliness & Devoted Child Quest",
                    "sw": "Pearl of Cleanliness & Devoted Child Quest"
                  },
                  "description": {
                    "en": "Master Taharah (cleanliness as half of faith), serve your parents with love and honour (Birr al-Walidayn), and recite heartfelt prayers for their well-being!",
                    "sw": "Pearl of Cleanliness & Devoted Child Quest"
                  },
                  "storyContext": {
                    "en": "Master Taharah (cleanliness as half of faith), serve your parents with love and honour (Birr al-Walidayn), and recite heartfelt prayers for their well-being!",
                    "sw": "Pearl of Cleanliness & Devoted Child Quest"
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
                  "badgeUnlockId": "badge-honored-parents",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-ire-ibadah",
          "subjectId": "la-ire-g4",
          "code": "IRE-G4-STR-04",
          "title": {
            "en": "Pillars of Iman and Daily Worship (Ibadah)",
            "sw": "Nguzo za Imani na Ibada ya Kila Siku"
          },
          "description": {
            "en": "The six pillars of Iman, conditions and nullifiers of Wudhu, steps of Salah, and joining communal prayers (Jam'ah) at the mosque.",
            "sw": "Nguzo za Imani na Ibada ya Kila Siku"
          },
          "icon": "star",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-ire-u4",
              "strandId": "strand-g4-ire-ibadah",
              "code": "IRE-G4-STR-04-SS1",
              "title": {
                "en": "Pillars of Iman and Daily Worship: Wudhu, Salah Steps & Jam'ah",
                "sw": "Pillars of Iman and Daily Worship: Wudhu, Salah Steps & Jam'ah"
              },
              "description": {
                "en": "Mastering the Six Pillars of Iman (Belief in Allah, Angels, Books, Messengers, Day of Judgment, and Divine Decree/Qadar); conditions and nullifiers of Wudhu (passing wind, answering call of nature, deep sleep); the five daily obligatory prayers (Fajr, Dhuhr, Asr, Maghrib, Isha) and their Rak'ah counts; proper physical postures of Salah (Takbirat al-Ihram, Qiyam, Ruku', Sujud, Jalsah, Tashahhud, Taslim); the importance and virtues of congregational prayer (Salat al-Jama'ah) in the mosque.",
                "sw": "Mastering the Six Pillars of Iman (Belief in Allah, Angels, Books, Messengers, Day of Judgment, and Divine Decree/Qadar); conditions and nullifiers of Wudhu (passing wind, answering call of nature, deep sleep); the five daily obligatory prayers (Fajr, Dhuhr, Asr, Maghrib, Isha) and their Rak'ah counts; proper physical postures of Salah (Takbirat al-Ihram, Qiyam, Ruku', Sujud, Jalsah, Tashahhud, Taslim); the importance and virtues of congregational prayer (Salat al-Jama'ah) in the mosque."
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
                  "id": "mission-g4-ire-u4-m1",
                  "subStrandId": "substrand-g4-ire-u4",
                  "order": 1,
                  "title": {
                    "en": "Pillars of Faith & Pure Waters of Wudhu Quest",
                    "sw": "Pillars of Faith & Pure Waters of Wudhu Quest"
                  },
                  "description": {
                    "en": "Learn the Six Pillars of Iman, master the sacred steps and nullifiers of Wudhu, and cherish the gift of spiritual purity!",
                    "sw": "Pillars of Faith & Pure Waters of Wudhu Quest"
                  },
                  "storyContext": {
                    "en": "Learn the Six Pillars of Iman, master the sacred steps and nullifiers of Wudhu, and cherish the gift of spiritual purity!",
                    "sw": "Pillars of Faith & Pure Waters of Wudhu Quest"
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
                  "badgeUnlockId": "badge-iman-wudhu",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-ire-u4-m2",
                  "subStrandId": "substrand-g4-ire-u4",
                  "order": 2,
                  "title": {
                    "en": "Call of the Minaret & Daily Prayer Quest",
                    "sw": "Call of the Minaret & Daily Prayer Quest"
                  },
                  "description": {
                    "en": "Master the 5 daily prayers and their Rak'ah counts, perform each posture of Salah with focus, and discover the 27-fold reward of Jam'ah in the mosque!",
                    "sw": "Call of the Minaret & Daily Prayer Quest"
                  },
                  "storyContext": {
                    "en": "Master the 5 daily prayers and their Rak'ah counts, perform each posture of Salah with focus, and discover the 27-fold reward of Jam'ah in the mosque!",
                    "sw": "Call of the Minaret & Daily Prayer Quest"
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
                  "badgeUnlockId": "badge-salah-champion",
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
      "id": "la-hre-g4",
      "gradeId": "grade-4",
      "code": "GRADE-4-HIND",
      "title": {
        "en": "Hindu Religious Education",
        "sw": "Elimu ya Dini ya Kihindu"
      },
      "description": {
        "en": "Understanding Paramatma and the Divine Avatars, exploring Vedic scriptures and sacred symbols, practicing virtuous conduct (Satya, Ahimsa, Sewa), and celebrating joyful festive traditions.",
        "sw": "Mtaala wa Elimu ya Dini ya Kihindu kwa Grade 4"
      },
      "icon": "Sun",
      "color": "#eab308",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 10,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g4-hre-paramatma",
          "subjectId": "la-hre-g4",
          "code": "HRE-G4-STR-01",
          "title": {
            "en": "Paramatma and Divine Avatars",
            "sw": "Paramatma na Miungu"
          },
          "description": {
            "en": "The Supreme Divine (Paramatma), the Trimurti (Brahma, Vishnu, Shiva), and Avatars of Lord Vishnu upholding Dharma and righteousness.",
            "sw": "Paramatma na Miungu"
          },
          "icon": "sparkles",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-hre-u1",
              "strandId": "strand-g4-hre-paramatma",
              "code": "HRE-G4-STR-01-SS1",
              "title": {
                "en": "Paramatma and the Divine Avatars",
                "sw": "Paramatma and the Divine Avatars"
              },
              "description": {
                "en": "Understanding Paramatma as the supreme divine reality; exploring the cosmic Trimurti (Brahma the Creator, Vishnu the Preserver, and Shiva the Transformer); discovering the purpose of Avatars in upholding Dharma (righteousness); studying key narratives of Matsya (the Fish Avatar), Kurma (the Tortoise Avatar), Lord Rama (epic Ramayana), and Lord Krishna.",
                "sw": "Understanding Paramatma as the supreme divine reality; exploring the cosmic Trimurti (Brahma the Creator, Vishnu the Preserver, and Shiva the Transformer); discovering the purpose of Avatars in upholding Dharma (righteousness); studying key narratives of Matsya (the Fish Avatar), Kurma (the Tortoise Avatar), Lord Rama (epic Ramayana), and Lord Krishna."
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
                  "id": "mission-g4-hre-u1-m1",
                  "subStrandId": "substrand-g4-hre-u1",
                  "order": 1,
                  "title": {
                    "en": "Cosmic Presence & Trimurti Quest",
                    "sw": "Cosmic Presence & Trimurti Quest"
                  },
                  "description": {
                    "en": "Explore the eternal essence of Paramatma, discover the cosmic roles of Brahma, Vishnu, and Shiva, and see the divine light in all creation!",
                    "sw": "Cosmic Presence & Trimurti Quest"
                  },
                  "storyContext": {
                    "en": "Explore the eternal essence of Paramatma, discover the cosmic roles of Brahma, Vishnu, and Shiva, and see the divine light in all creation!",
                    "sw": "Cosmic Presence & Trimurti Quest"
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
                  "badgeUnlockId": "badge-trimurti-vision",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-hre-u1-m2",
                  "subStrandId": "substrand-g4-hre-u1",
                  "order": 2,
                  "title": {
                    "en": "Avatars of Dharma & Divine Courage Quest",
                    "sw": "Avatars of Dharma & Divine Courage Quest"
                  },
                  "description": {
                    "en": "Travel through the legends of Matsya, Kurma, Lord Rama, and Lord Krishna, discovering how righteousness always overcomes darkness!",
                    "sw": "Avatars of Dharma & Divine Courage Quest"
                  },
                  "storyContext": {
                    "en": "Travel through the legends of Matsya, Kurma, Lord Rama, and Lord Krishna, discovering how righteousness always overcomes darkness!",
                    "sw": "Avatars of Dharma & Divine Courage Quest"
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
                  "badgeUnlockId": "badge-dharma-shield",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-hre-scriptures",
          "subjectId": "la-hre-g4",
          "code": "HRE-G4-STR-02",
          "title": {
            "en": "Sacred Scriptures and Symbols",
            "sw": "Maandiko Matakatifu na Alama"
          },
          "description": {
            "en": "The eternal wisdom of the Vedas and Bhagavad Gita, alongside sacred emblems including Aum (Om), Swastika, Deepak (lamp), and the sacred Lotus.",
            "sw": "Maandiko Matakatifu na Alama"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-hre-u2",
              "strandId": "strand-g4-hre-scriptures",
              "code": "HRE-G4-STR-02-SS1",
              "title": {
                "en": "Sacred Scriptures and Symbols",
                "sw": "Sacred Scriptures and Symbols"
              },
              "description": {
                "en": "Exploring the foundational Hindu scriptures: the Four Vedas (Rigveda, Samaveda, Yajurveda, Atharvaveda), the Upanishads, the epics (Ramayana and Mahabharata), and the divine song Bhagavad Gita; learning sacred symbols: Aum (the primordial cosmic vibration), Swastika (symbol of auspiciousness and cosmic harmony), Deepak/Diya (the earthen lamp dispelling ignorance), and the Lotus (Padma—symbol of purity).",
                "sw": "Exploring the foundational Hindu scriptures: the Four Vedas (Rigveda, Samaveda, Yajurveda, Atharvaveda), the Upanishads, the epics (Ramayana and Mahabharata), and the divine song Bhagavad Gita; learning sacred symbols: Aum (the primordial cosmic vibration), Swastika (symbol of auspiciousness and cosmic harmony), Deepak/Diya (the earthen lamp dispelling ignorance), and the Lotus (Padma—symbol of purity)."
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
                  "id": "mission-g4-hre-u2-m1",
                  "subStrandId": "substrand-g4-hre-u2",
                  "order": 1,
                  "title": {
                    "en": "Eternal Wisdom of the Vedas & Gita Quest",
                    "sw": "Eternal Wisdom of the Vedas & Gita Quest"
                  },
                  "description": {
                    "en": "Explore the ancient Four Vedas and discover Lord Krishna's timeless wisdom of selfless duty (Nishkama Karma) in the Bhagavad Gita!",
                    "sw": "Eternal Wisdom of the Vedas & Gita Quest"
                  },
                  "storyContext": {
                    "en": "Explore the ancient Four Vedas and discover Lord Krishna's timeless wisdom of selfless duty (Nishkama Karma) in the Bhagavad Gita!",
                    "sw": "Eternal Wisdom of the Vedas & Gita Quest"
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
                  "badgeUnlockId": "badge-vedic-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-hre-u2-m2",
                  "subStrandId": "substrand-g4-hre-u2",
                  "order": 2,
                  "title": {
                    "en": "Emblems of Divinity & Sacred Lamp Quest",
                    "sw": "Emblems of Divinity & Sacred Lamp Quest"
                  },
                  "description": {
                    "en": "Unlock the profound meanings behind Aum, the auspicious Swastika, the radiant Deepak, and the pristine Lotus!",
                    "sw": "Emblems of Divinity & Sacred Lamp Quest"
                  },
                  "storyContext": {
                    "en": "Unlock the profound meanings behind Aum, the auspicious Swastika, the radiant Deepak, and the pristine Lotus!",
                    "sw": "Emblems of Divinity & Sacred Lamp Quest"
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
                  "badgeUnlockId": "badge-sacred-symbols",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g4-hre-virtues",
          "subjectId": "la-hre-g4",
          "code": "HRE-G4-STR-03",
          "title": {
            "en": "Sadachar (Virtues), Sewa & Joyful Festivals",
            "sw": "Maadili (Sadachar), Sewa na Sherehe"
          },
          "description": {
            "en": "Core virtues of Satya (Truth), Ahimsa (Non-violence), Sewa (Selfless service), and joyful celebrations of Diwali, Holi, and Raksha Bandhan.",
            "sw": "Maadili (Sadachar), Sewa na Sherehe"
          },
          "icon": "sun",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g4-hre-u3",
              "strandId": "strand-g4-hre-virtues",
              "code": "HRE-G4-STR-03-SS1",
              "title": {
                "en": "Sadachar (Virtues), Sewa & Joyful Festivals",
                "sw": "Sadachar (Virtues), Sewa & Joyful Festivals"
              },
              "description": {
                "en": "Practicing noble virtues (Sadachar): Satya (Truthfulness), Ahimsa (Non-violence in thought, word, and deed), Daya (Compassion for all living beings), and Sewa (Selfless service to humanity, animals, and nature); celebrating major Hindu festivals with unity and joy: Diwali / Deepavali (the Festival of Lights), Holi (the joyful festival of colors and forgiveness), and Raksha Bandhan (celebrating the sacred bond between brothers and sisters).",
                "sw": "Practicing noble virtues (Sadachar): Satya (Truthfulness), Ahimsa (Non-violence in thought, word, and deed), Daya (Compassion for all living beings), and Sewa (Selfless service to humanity, animals, and nature); celebrating major Hindu festivals with unity and joy: Diwali / Deepavali (the Festival of Lights), Holi (the joyful festival of colors and forgiveness), and Raksha Bandhan (celebrating the sacred bond between brothers and sisters)."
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
                  "id": "mission-g4-hre-u3-m1",
                  "subStrandId": "substrand-g4-hre-u3",
                  "order": 1,
                  "title": {
                    "en": "Champions of Ahimsa & Sewa Quest",
                    "sw": "Champions of Ahimsa & Sewa Quest"
                  },
                  "description": {
                    "en": "Champion the timeless virtues of Satya (Truth), Ahimsa (Peace), and Sewa (Selfless service) to make your school and Kenya a better place!",
                    "sw": "Champions of Ahimsa & Sewa Quest"
                  },
                  "storyContext": {
                    "en": "Champion the timeless virtues of Satya (Truth), Ahimsa (Peace), and Sewa (Selfless service) to make your school and Kenya a better place!",
                    "sw": "Champions of Ahimsa & Sewa Quest"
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
                  "badgeUnlockId": "badge-ahimsa-peace",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g4-hre-u3-m2",
                  "subStrandId": "substrand-g4-hre-u3",
                  "order": 2,
                  "title": {
                    "en": "Lamps of Joy & Festival of Harmony Quest",
                    "sw": "Lamps of Joy & Festival of Harmony Quest"
                  },
                  "description": {
                    "en": "Light the lamps of Diwali, splash the colors of friendship in Holi, and tie the sacred thread of protection in Raksha Bandhan!",
                    "sw": "Lamps of Joy & Festival of Harmony Quest"
                  },
                  "storyContext": {
                    "en": "Light the lamps of Diwali, splash the colors of friendship in Holi, and tie the sacred thread of protection in Raksha Bandhan!",
                    "sw": "Lamps of Joy & Festival of Harmony Quest"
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
                  "badgeUnlockId": "badge-festive-light",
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
