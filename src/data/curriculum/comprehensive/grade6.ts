export const comprehensiveGrade6: any = {
  "id": "grade-6",
  "code": "G6",
  "name": {
    "en": "Grade 6",
    "sw": "Gredi ya 6"
  },
  "band": "UPPER_PRIMARY",
  "description": {
    "en": "Preparation for Junior School assessment with advanced competency mastery.",
    "sw": "Mtaala wa Grade 6 kulingana na KICD."
  },
  "order": 6,
  "subjects": [
    {
      "id": "la-math-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-MATH",
      "title": {
        "en": "Mathematics",
        "sw": "Hisabati"
      },
      "description": {
        "en": "Upper Primary capstone: Large numbers, BODMAS, square roots, ratio & percentages, circle geometry, volume & speed, consumer arithmetic, and algebraic thinking for KPSEA excellence.",
        "sw": "Mtaala wa Hisabati kwa Grade 6"
      },
      "icon": "Calculator",
      "color": "#10b981",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 1,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-math-numbers",
          "subjectId": "la-math-g6",
          "code": "MATH-G6-STR-01",
          "title": {
            "en": "Numbers, Operations, and Number Theory",
            "sw": "Nambari na Uendeshaji"
          },
          "description": {
            "en": "Numbers up to 1,000,000, multi-digit operations, BODMAS order of operations, divisibility rules, prime factorisation, squares & square roots, and fractions, decimals & percentages.",
            "sw": "Nambari na Uendeshaji"
          },
          "icon": "hash",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-math-u1",
              "strandId": "strand-g6-math-numbers",
              "code": "MATH-G6-STR-01-SS1",
              "title": {
                "en": "Whole Numbers up to 1,000,000, Rounding & Roman Numerals",
                "sw": "Whole Numbers up to 1,000,000, Rounding & Roman Numerals"
              },
              "description": {
                "en": "Mastering place value and total value of digits in numbers up to 1,000,000; reading and writing numerals in words and symbols; rounding off to the nearest 100, 1,000, 10,000, and 100,000; and reading, converting, and calculating using Roman numerals up to M (1,000).",
                "sw": "Mastering place value and total value of digits in numbers up to 1,000,000; reading and writing numerals in words and symbols; rounding off to the nearest 100, 1,000, 10,000, and 100,000; and reading, converting, and calculating using Roman numerals up to M (1,000)."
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
                  "id": "mission-g6-math-u1-m1",
                  "subStrandId": "substrand-g6-math-u1",
                  "order": 1,
                  "title": {
                    "en": "Millionaire Place Value & Number Sense Quest",
                    "sw": "Millionaire Place Value & Number Sense Quest"
                  },
                  "description": {
                    "en": "Master digit positions, determine total values up to 1,000,000, and write multi-digit numbers in words for Kenyan national census accounting!",
                    "sw": "Millionaire Place Value & Number Sense Quest"
                  },
                  "storyContext": {
                    "en": "Master digit positions, determine total values up to 1,000,000, and write multi-digit numbers in words for Kenyan national census accounting!",
                    "sw": "Millionaire Place Value & Number Sense Quest"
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
                  "badgeUnlockId": "badge-g6-place-value-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u1-m2",
                  "subStrandId": "substrand-g6-math-u1",
                  "order": 2,
                  "title": {
                    "en": "Rounding Ranger & Roman Centurion Quest",
                    "sw": "Rounding Ranger & Roman Centurion Quest"
                  },
                  "description": {
                    "en": "Round off numbers to the nearest thousands and millions, and decode ancient Roman numerals up to M (1,000) with precision!",
                    "sw": "Rounding Ranger & Roman Centurion Quest"
                  },
                  "storyContext": {
                    "en": "Round off numbers to the nearest thousands and millions, and decode ancient Roman numerals up to M (1,000) with precision!",
                    "sw": "Rounding Ranger & Roman Centurion Quest"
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
                  "badgeUnlockId": "badge-g6-roman-numeral-ace",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u2",
              "strandId": "strand-g6-math-numbers",
              "code": "MATH-G6-STR-01-SS2",
              "title": {
                "en": "Multi-digit Operations & Order of Operations (BODMAS)",
                "sw": "Multi-digit Operations & Order of Operations (BODMAS)"
              },
              "description": {
                "en": "Adding and subtracting multi-digit numbers up to 1,000,000 in real-life census and agricultural contexts; multiplying 4-digit numbers by 2-digit and 3-digit multipliers; dividing up to 6-digit dividends by 2-digit divisors; and applying the BODMAS order of operations to solve multi-step numerical expressions.",
                "sw": "Adding and subtracting multi-digit numbers up to 1,000,000 in real-life census and agricultural contexts; multiplying 4-digit numbers by 2-digit and 3-digit multipliers; dividing up to 6-digit dividends by 2-digit divisors; and applying the BODMAS order of operations to solve multi-step numerical expressions."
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
                  "id": "mission-g6-math-u2-m1",
                  "subStrandId": "substrand-g6-math-u2",
                  "order": 1,
                  "title": {
                    "en": "Multi-digit Arithmetic & Long Division Safari",
                    "sw": "Multi-digit Arithmetic & Long Division Safari"
                  },
                  "description": {
                    "en": "Execute multi-digit addition, subtraction, long multiplication with 3-digit multipliers, and long division with 2-digit divisors!",
                    "sw": "Multi-digit Arithmetic & Long Division Safari"
                  },
                  "storyContext": {
                    "en": "Execute multi-digit addition, subtraction, long multiplication with 3-digit multipliers, and long division with 2-digit divisors!",
                    "sw": "Multi-digit Arithmetic & Long Division Safari"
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
                  "badgeUnlockId": "badge-g6-arithmetic-dynamo",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u2-m2",
                  "subStrandId": "substrand-g6-math-u2",
                  "order": 2,
                  "title": {
                    "en": "Order of Operations & BODMAS Champion Quest",
                    "sw": "Order of Operations & BODMAS Champion Quest"
                  },
                  "description": {
                    "en": "Conquer complex multi-step numerical expressions, resolve brackets, evaluate \"of\", and apply BODMAS rules flawlessly!",
                    "sw": "Order of Operations & BODMAS Champion Quest"
                  },
                  "storyContext": {
                    "en": "Conquer complex multi-step numerical expressions, resolve brackets, evaluate \"of\", and apply BODMAS rules flawlessly!",
                    "sw": "Order of Operations & BODMAS Champion Quest"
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
                  "badgeUnlockId": "badge-g6-bodmas-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u3",
              "strandId": "strand-g6-math-numbers",
              "code": "MATH-G6-STR-01-SS3",
              "title": {
                "en": "Divisibility Tests, Prime Factorisation, Squares & Square Roots",
                "sw": "Divisibility Tests, Prime Factorisation, Squares & Square Roots"
              },
              "description": {
                "en": "Applying divisibility tests for 2, 3, 4, 5, 6, 8, 9, 10, and 11; expressing composite numbers as products of prime factors using index notation; solving real-life GCD and LCM word problems; calculating squares of whole numbers up to 100; and determining square roots of perfect squares up to 10,000 using prime factorisation.",
                "sw": "Applying divisibility tests for 2, 3, 4, 5, 6, 8, 9, 10, and 11; expressing composite numbers as products of prime factors using index notation; solving real-life GCD and LCM word problems; calculating squares of whole numbers up to 100; and determining square roots of perfect squares up to 10,000 using prime factorisation."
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
                  "id": "mission-g6-math-u3-m1",
                  "subStrandId": "substrand-g6-math-u3",
                  "order": 1,
                  "title": {
                    "en": "Divisibility Detective & Prime Factorisation Quest",
                    "sw": "Divisibility Detective & Prime Factorisation Quest"
                  },
                  "description": {
                    "en": "Test divisibility for numbers 2 to 11, factorise composite numbers into prime indices, and solve real-world GCD and LCM puzzles!",
                    "sw": "Divisibility Detective & Prime Factorisation Quest"
                  },
                  "storyContext": {
                    "en": "Test divisibility for numbers 2 to 11, factorise composite numbers into prime indices, and solve real-world GCD and LCM puzzles!",
                    "sw": "Divisibility Detective & Prime Factorisation Quest"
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
                  "badgeUnlockId": "badge-g6-divisibility-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u3-m2",
                  "subStrandId": "substrand-g6-math-u3",
                  "order": 2,
                  "title": {
                    "en": "Square & Square Root Explorer Quest",
                    "sw": "Square & Square Root Explorer Quest"
                  },
                  "description": {
                    "en": "Calculate squares of two-digit integers, extract square roots of large perfect squares up to 10,000, and solve area dimensions!",
                    "sw": "Square & Square Root Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Calculate squares of two-digit integers, extract square roots of large perfect squares up to 10,000, and solve area dimensions!",
                    "sw": "Square & Square Root Explorer Quest"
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
                  "badgeUnlockId": "badge-g6-square-root-explorer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u4",
              "strandId": "strand-g6-math-numbers",
              "code": "MATH-G6-STR-01-SS4",
              "title": {
                "en": "Fractions, Decimals, Percentages & Rate of Change",
                "sw": "Fractions, Decimals, Percentages & Rate of Change"
              },
              "description": {
                "en": "Performing multi-step operations on proper, improper, and mixed fractions; evaluating reciprocals in division; converting between fractions, terminating/recurring decimals, and percentages; and calculating percentage increase and percentage decrease in real-world Kenyan commercial scenarios.",
                "sw": "Performing multi-step operations on proper, improper, and mixed fractions; evaluating reciprocals in division; converting between fractions, terminating/recurring decimals, and percentages; and calculating percentage increase and percentage decrease in real-world Kenyan commercial scenarios."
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
                  "id": "mission-g6-math-u4-m1",
                  "subStrandId": "substrand-g6-math-u4",
                  "order": 1,
                  "title": {
                    "en": "Fraction Master & Reciprocal Navigator Quest",
                    "sw": "Fraction Master & Reciprocal Navigator Quest"
                  },
                  "description": {
                    "en": "Add, subtract, multiply, and divide mixed numbers, apply reciprocals in division, and solve complex multi-step fraction word problems!",
                    "sw": "Fraction Master & Reciprocal Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Add, subtract, multiply, and divide mixed numbers, apply reciprocals in division, and solve complex multi-step fraction word problems!",
                    "sw": "Fraction Master & Reciprocal Navigator Quest"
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
                  "badgeUnlockId": "badge-g6-fraction-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u4-m2",
                  "subStrandId": "substrand-g6-math-u4",
                  "order": 2,
                  "title": {
                    "en": "Decimal & Percentage Dynamo Quest",
                    "sw": "Decimal & Percentage Dynamo Quest"
                  },
                  "description": {
                    "en": "Interconvert decimals and percentages, identify recurring patterns, and calculate commercial percentage increase and decrease!",
                    "sw": "Decimal & Percentage Dynamo Quest"
                  },
                  "storyContext": {
                    "en": "Interconvert decimals and percentages, identify recurring patterns, and calculate commercial percentage increase and decrease!",
                    "sw": "Decimal & Percentage Dynamo Quest"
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
                  "badgeUnlockId": "badge-g6-percentage-dynamo",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-math-measurement",
          "subjectId": "la-math-g6",
          "code": "MATH-G6-STR-02",
          "title": {
            "en": "Measurement, Travel and Financial Literacy",
            "sw": "Vipimo, Mwendo na Fedha"
          },
          "description": {
            "en": "Perimeter and circumference of circles, composite areas, volume and capacity conversions, speed and travel timetables, and consumer arithmetic with bills and simple interest.",
            "sw": "Vipimo, Mwendo na Fedha"
          },
          "icon": "compass",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-math-u5",
              "strandId": "strand-g6-math-measurement",
              "code": "MATH-G6-STR-02-SS1",
              "title": {
                "en": "Length, Perimeter, Parts of Circles & Circumference",
                "sw": "Length, Perimeter, Parts of Circles & Circumference"
              },
              "description": {
                "en": "Measuring lengths, finding perimeters of regular and composite rectilinear shapes, identifying parts of a circle (radius, diameter, circumference, chord, arc, sector, semicircle, quadrant), and calculating circumference using pi = 22/7 and pi = 3.14.",
                "sw": "Measuring lengths, finding perimeters of regular and composite rectilinear shapes, identifying parts of a circle (radius, diameter, circumference, chord, arc, sector, semicircle, quadrant), and calculating circumference using pi = 22/7 and pi = 3.14."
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
                  "id": "mission-g6-math-u5-m1",
                  "subStrandId": "substrand-g6-math-u5",
                  "order": 1,
                  "title": {
                    "en": "Perimeter & Border Patrol Quest",
                    "sw": "Perimeter & Border Patrol Quest"
                  },
                  "description": {
                    "en": "Calculate perimeters of regular, stepped, and composite shapes, solve barbed-wire fencing puzzles, and determine post counts!",
                    "sw": "Perimeter & Border Patrol Quest"
                  },
                  "storyContext": {
                    "en": "Calculate perimeters of regular, stepped, and composite shapes, solve barbed-wire fencing puzzles, and determine post counts!",
                    "sw": "Perimeter & Border Patrol Quest"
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
                  "badgeUnlockId": "badge-g6-border-patrol",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u5-m2",
                  "subStrandId": "substrand-g6-math-u5",
                  "order": 2,
                  "title": {
                    "en": "The Great Wheel & Circumference Quest",
                    "sw": "The Great Wheel & Circumference Quest"
                  },
                  "description": {
                    "en": "Master circle parts, calculate circumferences with pi = 22/7 and 3.14, find semicircular perimeters, and solve cart wheel rotations!",
                    "sw": "The Great Wheel & Circumference Quest"
                  },
                  "storyContext": {
                    "en": "Master circle parts, calculate circumferences with pi = 22/7 and 3.14, find semicircular perimeters, and solve cart wheel rotations!",
                    "sw": "The Great Wheel & Circumference Quest"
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
                  "badgeUnlockId": "badge-g6-circumference-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u6",
              "strandId": "strand-g6-math-measurement",
              "code": "MATH-G6-STR-02-SS2",
              "title": {
                "en": "Area of Plane Figures (Triangles, Parallelograms, Trapezia & Circles)",
                "sw": "Area of Plane Figures (Triangles, Parallelograms, Trapezia & Circles)"
              },
              "description": {
                "en": "Calculating areas of triangles (A = 1/2 b h), parallelograms (A = b h), trapezia (A = 1/2 (a + b) h), and circles (A = pi r^2), along with composite land plots and shaded regions.",
                "sw": "Calculating areas of triangles (A = 1/2 b h), parallelograms (A = b h), trapezia (A = 1/2 (a + b) h), and circles (A = pi r^2), along with composite land plots and shaded regions."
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
                  "id": "mission-g6-math-u6-m1",
                  "subStrandId": "substrand-g6-math-u6",
                  "order": 1,
                  "title": {
                    "en": "Farm Plot Area Surveyor Quest",
                    "sw": "Farm Plot Area Surveyor Quest"
                  },
                  "description": {
                    "en": "Survey land areas of triangles, parallelograms, and trapezia, convert to hectares, and calculate turfing and landscaping costs!",
                    "sw": "Farm Plot Area Surveyor Quest"
                  },
                  "storyContext": {
                    "en": "Survey land areas of triangles, parallelograms, and trapezia, convert to hectares, and calculate turfing and landscaping costs!",
                    "sw": "Farm Plot Area Surveyor Quest"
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
                  "badgeUnlockId": "badge-g6-plot-surveyor",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u6-m2",
                  "subStrandId": "substrand-g6-math-u6",
                  "order": 2,
                  "title": {
                    "en": "Circular Irrigation & Shaded Zone Quest",
                    "sw": "Circular Irrigation & Shaded Zone Quest"
                  },
                  "description": {
                    "en": "Compute circle areas with pi = 22/7 and 3.14, solve circular rings, find unshaded remainders, and calculate veranda tiling budgets!",
                    "sw": "Circular Irrigation & Shaded Zone Quest"
                  },
                  "storyContext": {
                    "en": "Compute circle areas with pi = 22/7 and 3.14, solve circular rings, find unshaded remainders, and calculate veranda tiling budgets!",
                    "sw": "Circular Irrigation & Shaded Zone Quest"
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
                  "badgeUnlockId": "badge-g6-area-architect",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u7",
              "strandId": "strand-g6-math-measurement",
              "code": "MATH-G6-STR-02-SS3",
              "title": {
                "en": "Volume, Capacity, Mass & Density Conversions",
                "sw": "Volume, Capacity, Mass & Density Conversions"
              },
              "description": {
                "en": "Calculating volume of cubes, cuboids, cylinders (V = pi r^2 h) and prisms; interconverting metric units of volume and capacity (1 L = 1,000 cm^3, 1 m^3 = 1,000 L); converting mass units (tonnes, kg, g); and solving practical packaging and haulage problems.",
                "sw": "Calculating volume of cubes, cuboids, cylinders (V = pi r^2 h) and prisms; interconverting metric units of volume and capacity (1 L = 1,000 cm^3, 1 m^3 = 1,000 L); converting mass units (tonnes, kg, g); and solving practical packaging and haulage problems."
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
                  "id": "mission-g6-math-u7-m1",
                  "subStrandId": "substrand-g6-math-u7",
                  "order": 1,
                  "title": {
                    "en": "Water Tank Volume Engineer Quest",
                    "sw": "Water Tank Volume Engineer Quest"
                  },
                  "description": {
                    "en": "Calculate volumes of cubes, cuboidal storage silos, and cylindrical rainwater tanks using V = pi r^2 h, and solve block packing puzzles!",
                    "sw": "Water Tank Volume Engineer Quest"
                  },
                  "storyContext": {
                    "en": "Calculate volumes of cubes, cuboidal storage silos, and cylindrical rainwater tanks using V = pi r^2 h, and solve block packing puzzles!",
                    "sw": "Water Tank Volume Engineer Quest"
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
                  "badgeUnlockId": "badge-g6-volume-engineer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u7-m2",
                  "subStrandId": "substrand-g6-math-u7",
                  "order": 2,
                  "title": {
                    "en": "Dairy & Grain Haulage Metric Quest",
                    "sw": "Dairy & Grain Haulage Metric Quest"
                  },
                  "description": {
                    "en": "Convert between litres, cm^3, and m^3, calculate metric tonnes and sack loads, find tare and net masses, and solve tank drainage!",
                    "sw": "Dairy & Grain Haulage Metric Quest"
                  },
                  "storyContext": {
                    "en": "Convert between litres, cm^3, and m^3, calculate metric tonnes and sack loads, find tare and net masses, and solve tank drainage!",
                    "sw": "Dairy & Grain Haulage Metric Quest"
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
                  "badgeUnlockId": "badge-g6-metric-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u8",
              "strandId": "strand-g6-math-measurement",
              "code": "MATH-G6-STR-02-SS4",
              "title": {
                "en": "Time, 24-Hour Clock, Speed, Distance & Travel Graphs",
                "sw": "Time, 24-Hour Clock, Speed, Distance & Travel Graphs"
              },
              "description": {
                "en": "Reading and converting between 12-hour and 24-hour clock systems; calculating journey durations across midnight and interpreting bus and train timetables; calculating speed, distance, and time (S = D/T); converting between km/h and m/s; and interpreting travel graphs.",
                "sw": "Reading and converting between 12-hour and 24-hour clock systems; calculating journey durations across midnight and interpreting bus and train timetables; calculating speed, distance, and time (S = D/T); converting between km/h and m/s; and interpreting travel graphs."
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
                  "id": "mission-g6-math-u8-m1",
                  "subStrandId": "substrand-g6-math-u8",
                  "order": 1,
                  "title": {
                    "en": "Madaraka Express Timetable Navigator",
                    "sw": "Madaraka Express Timetable Navigator"
                  },
                  "description": {
                    "en": "Master 12-hour and 24-hour clock conversions, calculate overnight bus trip durations, convert decimal hours, and read train schedules!",
                    "sw": "Madaraka Express Timetable Navigator"
                  },
                  "storyContext": {
                    "en": "Master 12-hour and 24-hour clock conversions, calculate overnight bus trip durations, convert decimal hours, and read train schedules!",
                    "sw": "Madaraka Express Timetable Navigator"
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
                  "badgeUnlockId": "badge-g6-timetable-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u8-m2",
                  "subStrandId": "substrand-g6-math-u8",
                  "order": 2,
                  "title": {
                    "en": "Safari Highway Speed & Distance Quest",
                    "sw": "Safari Highway Speed & Distance Quest"
                  },
                  "description": {
                    "en": "Calculate average speed, distance, and travel times, convert between km/h and m/s, analyse travel graphs, and solve meeting vehicle problems!",
                    "sw": "Safari Highway Speed & Distance Quest"
                  },
                  "storyContext": {
                    "en": "Calculate average speed, distance, and travel times, convert between km/h and m/s, analyse travel graphs, and solve meeting vehicle problems!",
                    "sw": "Safari Highway Speed & Distance Quest"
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
                  "badgeUnlockId": "badge-g6-velocity-virtuoso",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u9",
              "strandId": "strand-g6-math-measurement",
              "code": "MATH-G6-STR-02-SS5",
              "title": {
                "en": "Financial Literacy, Bills, Profit & Loss, Simple Interest & Postal Rates",
                "sw": "Financial Literacy, Bills, Profit & Loss, Simple Interest & Postal Rates"
              },
              "description": {
                "en": "Preparing and auditing bills and invoices; calculating profit, loss, discount, percentage profit/loss; calculating simple interest (I = PRT/100), hire purchase terms, commission, and postal/parcel rates.",
                "sw": "Preparing and auditing bills and invoices; calculating profit, loss, discount, percentage profit/loss; calculating simple interest (I = PRT/100), hire purchase terms, commission, and postal/parcel rates."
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
                  "id": "mission-g6-math-u9-m1",
                  "subStrandId": "substrand-g6-math-u9",
                  "order": 1,
                  "title": {
                    "en": "Agrovet Invoice & Commercial Auditor Quest",
                    "sw": "Agrovet Invoice & Commercial Auditor Quest"
                  },
                  "description": {
                    "en": "Audit shopping invoices, calculate cash balance, evaluate percentage profit and loss margins, and determine cash discount savings!",
                    "sw": "Agrovet Invoice & Commercial Auditor Quest"
                  },
                  "storyContext": {
                    "en": "Audit shopping invoices, calculate cash balance, evaluate percentage profit and loss margins, and determine cash discount savings!",
                    "sw": "Agrovet Invoice & Commercial Auditor Quest"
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
                  "badgeUnlockId": "badge-g6-commercial-auditor",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u9-m2",
                  "subStrandId": "substrand-g6-math-u9",
                  "order": 2,
                  "title": {
                    "en": "SACCO Banker & Posta Kenya Quest",
                    "sw": "SACCO Banker & Posta Kenya Quest"
                  },
                  "description": {
                    "en": "Compute simple interest and repayment totals, calculate parcel postage tariffs, evaluate agent commissions, and solve hire purchase terms!",
                    "sw": "SACCO Banker & Posta Kenya Quest"
                  },
                  "storyContext": {
                    "en": "Compute simple interest and repayment totals, calculate parcel postage tariffs, evaluate agent commissions, and solve hire purchase terms!",
                    "sw": "SACCO Banker & Posta Kenya Quest"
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
                  "badgeUnlockId": "badge-g6-sacco-banker",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-math-geometry",
          "subjectId": "la-math-g6",
          "code": "MATH-G6-STR-03",
          "title": {
            "en": "Geometry, Coordinates and Solid Figures",
            "sw": "Jiometri na Maumbo"
          },
          "description": {
            "en": "Angle properties of parallel lines and transversals, interior angles of polygons, 3D polyhedron nets, and Cartesian coordinates in the first quadrant.",
            "sw": "Jiometri na Maumbo"
          },
          "icon": "box",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-math-u10",
              "strandId": "strand-g6-math-geometry",
              "code": "MATH-G6-STR-03-SS1",
              "title": {
                "en": "Angles, Parallel Lines, Transversals & Polygons",
                "sw": "Angles, Parallel Lines, Transversals & Polygons"
              },
              "description": {
                "en": "Classifying complementary, supplementary, vertically opposite, alternate, corresponding, and co-interior angles formed by transversals on parallel lines; calculating interior and exterior angles of polygons (triangles up to decagons); and applying geometric theorems.",
                "sw": "Classifying complementary, supplementary, vertically opposite, alternate, corresponding, and co-interior angles formed by transversals on parallel lines; calculating interior and exterior angles of polygons (triangles up to decagons); and applying geometric theorems."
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
                  "id": "mission-g6-math-u10-m1",
                  "subStrandId": "substrand-g6-math-u10",
                  "order": 1,
                  "title": {
                    "en": "Parallel Lines & Transversal Navigator Quest",
                    "sw": "Parallel Lines & Transversal Navigator Quest"
                  },
                  "description": {
                    "en": "Master complementary, supplementary, and vertically opposite angles, navigate alternate and corresponding lines, and solve triangle exterior angles!",
                    "sw": "Parallel Lines & Transversal Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Master complementary, supplementary, and vertically opposite angles, navigate alternate and corresponding lines, and solve triangle exterior angles!",
                    "sw": "Parallel Lines & Transversal Navigator Quest"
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
                  "badgeUnlockId": "badge-g6-transversal-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u10-m2",
                  "subStrandId": "substrand-g6-math-u10",
                  "order": 2,
                  "title": {
                    "en": "Polygon Architect & Angle Master Quest",
                    "sw": "Polygon Architect & Angle Master Quest"
                  },
                  "description": {
                    "en": "Calculate sum of interior angles using (n-2)x180, determine each interior and exterior angle of regular polygons, and solve missing polygon angles!",
                    "sw": "Polygon Architect & Angle Master Quest"
                  },
                  "storyContext": {
                    "en": "Calculate sum of interior angles using (n-2)x180, determine each interior and exterior angle of regular polygons, and solve missing polygon angles!",
                    "sw": "Polygon Architect & Angle Master Quest"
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
                  "badgeUnlockId": "badge-g6-polygon-architect",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-math-u11",
              "strandId": "strand-g6-math-geometry",
              "code": "MATH-G6-STR-03-SS2",
              "title": {
                "en": "3D Solids, Polyhedra Nets & Cartesian Coordinates",
                "sw": "3D Solids, Polyhedra Nets & Cartesian Coordinates"
              },
              "description": {
                "en": "Analyzing faces, edges, and vertices of polyhedra using Euler's formula (F + V - E = 2); identifying and drawing nets of prisms, pyramids, and cylinders; plotting and reading coordinates in the first quadrant of the Cartesian plane; and calculating geometric distance and area on grids.",
                "sw": "Analyzing faces, edges, and vertices of polyhedra using Euler's formula (F + V - E = 2); identifying and drawing nets of prisms, pyramids, and cylinders; plotting and reading coordinates in the first quadrant of the Cartesian plane; and calculating geometric distance and area on grids."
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
                  "id": "mission-g6-math-u11-m1",
                  "subStrandId": "substrand-g6-math-u11",
                  "order": 1,
                  "title": {
                    "en": "Polyhedron & Nets Architect Quest",
                    "sw": "Polyhedron & Nets Architect Quest"
                  },
                  "description": {
                    "en": "Analyze faces, vertices, and edges using Euler's formula (F + V - E = 2), verify nets of 3D polyhedra, and calculate surface areas!",
                    "sw": "Polyhedron & Nets Architect Quest"
                  },
                  "storyContext": {
                    "en": "Analyze faces, vertices, and edges using Euler's formula (F + V - E = 2), verify nets of 3D polyhedra, and calculate surface areas!",
                    "sw": "Polyhedron & Nets Architect Quest"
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
                  "badgeUnlockId": "badge-g6-polyhedron-architect",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u11-m2",
                  "subStrandId": "substrand-g6-math-u11",
                  "order": 2,
                  "title": {
                    "en": "First-Quadrant Grid Navigator Quest",
                    "sw": "First-Quadrant Grid Navigator Quest"
                  },
                  "description": {
                    "en": "Plot (x, y) coordinates, compute grid distances and shape areas, identify missing vertices, and execute point translations and reflections!",
                    "sw": "First-Quadrant Grid Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Plot (x, y) coordinates, compute grid distances and shape areas, identify missing vertices, and execute point translations and reflections!",
                    "sw": "First-Quadrant Grid Navigator Quest"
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
                  "badgeUnlockId": "badge-g6-grid-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-math-data",
          "subjectId": "la-math-g6",
          "code": "MATH-G6-STR-04",
          "title": {
            "en": "Data Handling, Probability and Algebraic Thinking",
            "sw": "Takwimu, Uwezekano na Aljebra"
          },
          "description": {
            "en": "Data representation with pie charts and line graphs, measures of central tendency (mean, median, mode), simple chance, and forming and solving linear algebraic equations.",
            "sw": "Takwimu, Uwezekano na Aljebra"
          },
          "icon": "bar-chart-2",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-math-u12",
              "strandId": "strand-g6-math-data",
              "code": "MATH-G6-STR-04-SS1",
              "title": {
                "en": "Data Handling, Probability & Linear Algebraic Equations",
                "sw": "Data Handling, Probability & Linear Algebraic Equations"
              },
              "description": {
                "en": "Collecting and presenting data via tables, bar graphs, and pie charts; computing measures of central tendency (mean, median, mode) and range; determining experimental and theoretical probability; and forming and solving linear algebraic equations (ax + b = c).",
                "sw": "Collecting and presenting data via tables, bar graphs, and pie charts; computing measures of central tendency (mean, median, mode) and range; determining experimental and theoretical probability; and forming and solving linear algebraic equations (ax + b = c)."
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
                  "id": "mission-g6-math-u12-m1",
                  "subStrandId": "substrand-g6-math-u12",
                  "order": 1,
                  "title": {
                    "en": "Census & Statistics Grandmaster Quest",
                    "sw": "Census & Statistics Grandmaster Quest"
                  },
                  "description": {
                    "en": "Calculate mean, median, mode, and range of Kenyan datasets, read frequency and tally tables, and convert pie chart sector angles!",
                    "sw": "Census & Statistics Grandmaster Quest"
                  },
                  "storyContext": {
                    "en": "Calculate mean, median, mode, and range of Kenyan datasets, read frequency and tally tables, and convert pie chart sector angles!",
                    "sw": "Census & Statistics Grandmaster Quest"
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
                  "badgeUnlockId": "badge-g6-data-grandmaster",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-math-u12-m2",
                  "subStrandId": "substrand-g6-math-u12",
                  "order": 2,
                  "title": {
                    "en": "Algebraic Equation & Chance Wizard Quest",
                    "sw": "Algebraic Equation & Chance Wizard Quest"
                  },
                  "description": {
                    "en": "Evaluate theoretical probabilities, solve one-step and two-step linear equations (ax + b = c), and master the KPSEA Math finale!",
                    "sw": "Algebraic Equation & Chance Wizard Quest"
                  },
                  "storyContext": {
                    "en": "Evaluate theoretical probabilities, solve one-step and two-step linear equations (ax + b = c), and master the KPSEA Math finale!",
                    "sw": "Algebraic Equation & Chance Wizard Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 120,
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
                  "badgeUnlockId": "badge-g6-algebra-wizard",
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
      "id": "la-english-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-ENGL",
      "title": {
        "en": "English Language",
        "sw": "Lugha ya Kiingereza"
      },
      "description": {
        "en": "Upper primary English capstone: advanced reading comprehension, oral fluency and debates, language structures, creative composition writing, and KPSEA readiness.",
        "sw": "Mtaala wa Lugha ya Kiingereza kwa Grade 6"
      },
      "icon": "BookOpen",
      "color": "#3b82f6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 2,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-eng-listening",
          "subjectId": "la-english-g6",
          "code": "ENG-G6-STR-01",
          "title": {
            "en": "Listening and Speaking",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Oral fluency, debate presentation, polite discourse, digital etiquette, stress and intonation, and public speaking in Kenyan contexts.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-eng-u6",
              "strandId": "strand-g6-eng-listening",
              "code": "ENG-G6-STR-01-SS1",
              "title": {
                "en": "Transport, Road Safety, Highway Code & Prepositions of Movement",
                "sw": "Transport, Road Safety, Highway Code & Prepositions of Movement"
              },
              "description": {
                "en": "Engaging in structured debates on transport infrastructure (SGR vs road haulage); reading and applying the Highway Code and road safety rules; mastering prepositions of movement, place, and direction (through, across, along, into); and using travel phrasal verbs.",
                "sw": "Engaging in structured debates on transport infrastructure (SGR vs road haulage); reading and applying the Highway Code and road safety rules; mastering prepositions of movement, place, and direction (through, across, along, into); and using travel phrasal verbs."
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
                  "id": "mission-g6-eng-u6-m1",
                  "subStrandId": "substrand-g6-eng-u6",
                  "order": 1,
                  "title": {
                    "en": "Road Safety Warden & Highway Navigator Quest",
                    "sw": "Road Safety Warden & Highway Navigator Quest"
                  },
                  "description": {
                    "en": "Apply the Highway Code, decode regulatory and warning road signs, master zebra crossings and seatbelt laws, and analyze SGR transport benefits!",
                    "sw": "Road Safety Warden & Highway Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Apply the Highway Code, decode regulatory and warning road signs, master zebra crossings and seatbelt laws, and analyze SGR transport benefits!",
                    "sw": "Road Safety Warden & Highway Navigator Quest"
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
                  "badgeUnlockId": "badge-g6-safety-warden",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u6-m2",
                  "subStrandId": "substrand-g6-eng-u6",
                  "order": 2,
                  "title": {
                    "en": "Preposition Pathfinder & Travel Master Quest",
                    "sw": "Preposition Pathfinder & Travel Master Quest"
                  },
                  "description": {
                    "en": "Use prepositions of movement (through, across, along, into) and vehicle rules (on the train vs in the car), and master travel phrasal verbs (pull over, break down)!",
                    "sw": "Preposition Pathfinder & Travel Master Quest"
                  },
                  "storyContext": {
                    "en": "Use prepositions of movement (through, across, along, into) and vehicle rules (on the train vs in the car), and master travel phrasal verbs (pull over, break down)!",
                    "sw": "Preposition Pathfinder & Travel Master Quest"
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
                  "badgeUnlockId": "badge-g6-preposition-pathfinder",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-eng-u9",
              "strandId": "strand-g6-eng-listening",
              "code": "ENG-G6-STR-01-SS2",
              "title": {
                "en": "Sports, Talent Development, National Heroes & Adverbs",
                "sw": "Sports, Talent Development, National Heroes & Adverbs"
              },
              "description": {
                "en": "Celebrating Kenyan athletic legends (Eliud Kipchoge, Faith Kipyegon), motor sports, and grassroots academies; analyzing live sports commentary and athletic idioms; and mastering the syntactic classification and comparative forms of adverbs of manner, degree, frequency, time, and place.",
                "sw": "Celebrating Kenyan athletic legends (Eliud Kipchoge, Faith Kipyegon), motor sports, and grassroots academies; analyzing live sports commentary and athletic idioms; and mastering the syntactic classification and comparative forms of adverbs of manner, degree, frequency, time, and place."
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
                  "id": "mission-g6-eng-u9-m1",
                  "subStrandId": "substrand-g6-eng-u9",
                  "order": 1,
                  "title": {
                    "en": "Mission 138: Champions of Iten – Sports Registers & Legends",
                    "sw": "Mission 138: Champions of Iten – Sports Registers & Legends"
                  },
                  "description": {
                    "en": "Explore sports commentary terminology, athletic idioms, and ethical sportsmanship celebrating Kenya's champion runners.",
                    "sw": "Mission 138: Champions of Iten – Sports Registers & Legends"
                  },
                  "storyContext": {
                    "en": "Explore sports commentary terminology, athletic idioms, and ethical sportsmanship celebrating Kenya's champion runners.",
                    "sw": "Mission 138: Champions of Iten – Sports Registers & Legends"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-athletics",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u9-m2",
                  "subStrandId": "substrand-g6-eng-u9",
                  "order": 2,
                  "title": {
                    "en": "Mission 139: The Speed of Champions – Mastery of Adverbs",
                    "sw": "Mission 139: The Speed of Champions – Mastery of Adverbs"
                  },
                  "description": {
                    "en": "Master adverbs of manner, degree, frequency, time, and comparative adverb forms in sports and descriptive registers.",
                    "sw": "Mission 139: The Speed of Champions – Mastery of Adverbs"
                  },
                  "storyContext": {
                    "en": "Master adverbs of manner, degree, frequency, time, and comparative adverb forms in sports and descriptive registers.",
                    "sw": "Mission 139: The Speed of Champions – Mastery of Adverbs"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-adverbs",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-eng-reading",
          "subjectId": "la-english-g6",
          "code": "ENG-G6-STR-02",
          "title": {
            "en": "Reading and Comprehension",
            "sw": "Kusoma na Ufahamu"
          },
          "description": {
            "en": "Intensive and extensive reading, inferential comprehension, context clue vocabulary, literary appreciation, and KPSEA passage analysis.",
            "sw": "Kusoma na Ufahamu"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-eng-u2",
              "strandId": "strand-g6-eng-reading",
              "code": "ENG-G6-STR-02-SS1",
              "title": {
                "en": "Environmental Conservation, Tree Growing & Conditional Sentences",
                "sw": "Environmental Conservation, Tree Growing & Conditional Sentences"
              },
              "description": {
                "en": "Reading and comprehending persuasive texts on environmental protection, Mau Forest conservation, and Wangari Maathai's legacy; forming Conditional Sentences Type 1 (probable condition) and Type 2 (hypothetical condition); expanding ecological vocabulary; and mastering word formation with prefixes and suffixes.",
                "sw": "Reading and comprehending persuasive texts on environmental protection, Mau Forest conservation, and Wangari Maathai's legacy; forming Conditional Sentences Type 1 (probable condition) and Type 2 (hypothetical condition); expanding ecological vocabulary; and mastering word formation with prefixes and suffixes."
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
                  "id": "mission-g6-eng-u2-m1",
                  "subStrandId": "substrand-g6-eng-u2",
                  "order": 1,
                  "title": {
                    "en": "Green Canopy Reading Detective Quest",
                    "sw": "Green Canopy Reading Detective Quest"
                  },
                  "description": {
                    "en": "Analyze the Mau Forest and Wangari Maathai passage, infer author perspective, identify synonyms and antonyms, and evaluate facts versus opinions!",
                    "sw": "Green Canopy Reading Detective Quest"
                  },
                  "storyContext": {
                    "en": "Analyze the Mau Forest and Wangari Maathai passage, infer author perspective, identify synonyms and antonyms, and evaluate facts versus opinions!",
                    "sw": "Green Canopy Reading Detective Quest"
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
                  "badgeUnlockId": "badge-g6-eco-reader",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u2-m2",
                  "subStrandId": "substrand-g6-eng-u2",
                  "order": 2,
                  "title": {
                    "en": "Conditional Clauses & Eco-Word Master Quest",
                    "sw": "Conditional Clauses & Eco-Word Master Quest"
                  },
                  "description": {
                    "en": "Form Type 1 and Type 2 conditional sentences, rewrite clauses with unless, decode prefixes (re-, eco-) and suffixes (-ation, -able), and punctuate clauses!",
                    "sw": "Conditional Clauses & Eco-Word Master Quest"
                  },
                  "storyContext": {
                    "en": "Form Type 1 and Type 2 conditional sentences, rewrite clauses with unless, decode prefixes (re-, eco-) and suffixes (-ation, -able), and punctuate clauses!",
                    "sw": "Conditional Clauses & Eco-Word Master Quest"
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
                  "badgeUnlockId": "badge-g6-conditionals-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-eng-u4",
              "strandId": "strand-g6-eng-reading",
              "code": "ENG-G6-STR-02-SS2",
              "title": {
                "en": "Tourism, Wildlife Conservation, National Parks & Order of Adjectives",
                "sw": "Tourism, Wildlife Conservation, National Parks & Order of Adjectives"
              },
              "description": {
                "en": "Reading descriptive travelogues and brochures exploring Kenya's iconic national parks (Amboseli, Tsavo, Maasai Mara, Lake Nakuru); understanding degrees of comparison (comparative and superlative); mastering the grammatical royal order of cumulative adjectives (Opinion, Size, Age, Shape, Colour, Origin, Material, Purpose); and expanding wildlife and ecotourism vocabulary.",
                "sw": "Reading descriptive travelogues and brochures exploring Kenya's iconic national parks (Amboseli, Tsavo, Maasai Mara, Lake Nakuru); understanding degrees of comparison (comparative and superlative); mastering the grammatical royal order of cumulative adjectives (Opinion, Size, Age, Shape, Colour, Origin, Material, Purpose); and expanding wildlife and ecotourism vocabulary."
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
                  "id": "mission-g6-eng-u4-m1",
                  "subStrandId": "substrand-g6-eng-u4",
                  "order": 1,
                  "title": {
                    "en": "Safari Travelogue Explorer Quest",
                    "sw": "Safari Travelogue Explorer Quest"
                  },
                  "description": {
                    "en": "Read descriptive passages on Amboseli, Lake Nakuru, and Maasai Mara, analyze conservation vocabulary, and decode ecotourism brochures!",
                    "sw": "Safari Travelogue Explorer Quest"
                  },
                  "storyContext": {
                    "en": "Read descriptive passages on Amboseli, Lake Nakuru, and Maasai Mara, analyze conservation vocabulary, and decode ecotourism brochures!",
                    "sw": "Safari Travelogue Explorer Quest"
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
                  "badgeUnlockId": "badge-g6-safari-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u4-m2",
                  "subStrandId": "substrand-g6-eng-u4",
                  "order": 2,
                  "title": {
                    "en": "Adjective Virtuoso & Heritage Quest",
                    "sw": "Adjective Virtuoso & Heritage Quest"
                  },
                  "description": {
                    "en": "Form regular and irregular degrees of comparison, master the royal order of adjectives (OSASCOMP), and punctuate coordinate descriptions!",
                    "sw": "Adjective Virtuoso & Heritage Quest"
                  },
                  "storyContext": {
                    "en": "Form regular and irregular degrees of comparison, master the royal order of adjectives (OSASCOMP), and punctuate coordinate descriptions!",
                    "sw": "Adjective Virtuoso & Heritage Quest"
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
                  "badgeUnlockId": "badge-g6-adjective-virtuoso",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-eng-grammar",
          "subjectId": "la-english-g6",
          "code": "ENG-G6-STR-03",
          "title": {
            "en": "Language Structures and Functions",
            "sw": "Muundo wa Lugha na Sarufi"
          },
          "description": {
            "en": "Present perfect continuous, conditional clauses (Type 1 & 2), active/passive voice, direct/reported speech, prepositions, and adverbs.",
            "sw": "Muundo wa Lugha na Sarufi"
          },
          "icon": "puzzle",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-eng-u1",
              "strandId": "strand-g6-eng-grammar",
              "code": "ENG-G6-STR-03-SS1",
              "title": {
                "en": "Digital Learning, Cyber Ethics & Language Structures",
                "sw": "Digital Learning, Cyber Ethics & Language Structures"
              },
              "description": {
                "en": "Using appropriate vocabulary on digital technology and Internet safety; mastering the Present Perfect Continuous tense (have/has been + verb-ing); identifying polite phone/online etiquette; and analyzing cyber safety scenarios in Kenyan schools.",
                "sw": "Using appropriate vocabulary on digital technology and Internet safety; mastering the Present Perfect Continuous tense (have/has been + verb-ing); identifying polite phone/online etiquette; and analyzing cyber safety scenarios in Kenyan schools."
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
                  "id": "mission-g6-eng-u1-m1",
                  "subStrandId": "substrand-g6-eng-u1",
                  "order": 1,
                  "title": {
                    "en": "Cyber Cadet & Digital Navigator Quest",
                    "sw": "Cyber Cadet & Digital Navigator Quest"
                  },
                  "description": {
                    "en": "Master polite netiquette and email subject lines, identify cyberbullying safeguards, create strong passwords, and practice ethical online research!",
                    "sw": "Cyber Cadet & Digital Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Master polite netiquette and email subject lines, identify cyberbullying safeguards, create strong passwords, and practice ethical online research!",
                    "sw": "Cyber Cadet & Digital Navigator Quest"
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
                  "badgeUnlockId": "badge-g6-digital-navigator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u1-m2",
                  "subStrandId": "substrand-g6-eng-u1",
                  "order": 2,
                  "title": {
                    "en": "Tense Master & Digital Communicator Quest",
                    "sw": "Tense Master & Digital Communicator Quest"
                  },
                  "description": {
                    "en": "Conjugate the present perfect continuous tense, choose between since and for, form negative and interrogative structures, and master digital registers!",
                    "sw": "Tense Master & Digital Communicator Quest"
                  },
                  "storyContext": {
                    "en": "Conjugate the present perfect continuous tense, choose between since and for, form negative and interrogative structures, and master digital registers!",
                    "sw": "Tense Master & Digital Communicator Quest"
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
                  "badgeUnlockId": "badge-g6-tense-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-eng-u3",
              "strandId": "strand-g6-eng-grammar",
              "code": "ENG-G6-STR-03-SS2",
              "title": {
                "en": "Health, Balanced Diet, Wellness & Modal Verbs of Obligation",
                "sw": "Health, Balanced Diet, Wellness & Modal Verbs of Obligation"
              },
              "description": {
                "en": "Discussing balanced nutrition and traditional Kenyan indigenous foods; identifying causes and prevention of lifestyle and communicable diseases; mastering modal auxiliaries of obligation, advice, permission, and necessity (must, should, ought to, have to, need to); and exploring health idioms and vocabulary.",
                "sw": "Discussing balanced nutrition and traditional Kenyan indigenous foods; identifying causes and prevention of lifestyle and communicable diseases; mastering modal auxiliaries of obligation, advice, permission, and necessity (must, should, ought to, have to, need to); and exploring health idioms and vocabulary."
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
                  "id": "mission-g6-eng-u3-m1",
                  "subStrandId": "substrand-g6-eng-u3",
                  "order": 1,
                  "title": {
                    "en": "Community Health Champion Quest",
                    "sw": "Community Health Champion Quest"
                  },
                  "description": {
                    "en": "Explore balanced diets and traditional Kenyan greens, decode health idioms (fit as a fiddle, under the weather), and practice empathetic wellness dialogue!",
                    "sw": "Community Health Champion Quest"
                  },
                  "storyContext": {
                    "en": "Explore balanced diets and traditional Kenyan greens, decode health idioms (fit as a fiddle, under the weather), and practice empathetic wellness dialogue!",
                    "sw": "Community Health Champion Quest"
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
                  "badgeUnlockId": "badge-g6-health-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u3-m2",
                  "subStrandId": "substrand-g6-eng-u3",
                  "order": 2,
                  "title": {
                    "en": "Modal Master & Wellness Navigator Quest",
                    "sw": "Modal Master & Wellness Navigator Quest"
                  },
                  "description": {
                    "en": "Master modal auxiliaries of obligation (must, have to), advice (should, ought to), permission (may), and deduction (must be) in health contexts!",
                    "sw": "Modal Master & Wellness Navigator Quest"
                  },
                  "storyContext": {
                    "en": "Master modal auxiliaries of obligation (must, have to), advice (should, ought to), permission (may), and deduction (must be) in health contexts!",
                    "sw": "Modal Master & Wellness Navigator Quest"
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
                  "badgeUnlockId": "badge-g6-modal-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-eng-u5",
              "strandId": "strand-g6-eng-grammar",
              "code": "ENG-G6-STR-03-SS3",
              "title": {
                "en": "Financial Literacy, Trade, Mobile Money & Advanced Conjunctions",
                "sw": "Financial Literacy, Trade, Mobile Money & Advanced Conjunctions"
              },
              "description": {
                "en": "Developing financial vocabulary (budgeting, mobile money, investment, savings); practicing polite business negotiation and commercial etiquette; and mastering complex conjunctions of concession, contrast, reason, and condition (although, despite, in spite of, whereas, provided that).",
                "sw": "Developing financial vocabulary (budgeting, mobile money, investment, savings); practicing polite business negotiation and commercial etiquette; and mastering complex conjunctions of concession, contrast, reason, and condition (although, despite, in spite of, whereas, provided that)."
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
                  "id": "mission-g6-eng-u5-m1",
                  "subStrandId": "substrand-g6-eng-u5",
                  "order": 1,
                  "title": {
                    "en": "Marketplace Entrepreneur & M-Pesa Quest",
                    "sw": "Marketplace Entrepreneur & M-Pesa Quest"
                  },
                  "description": {
                    "en": "Master budgeting terms, safe mobile money transactions, polite bargaining dialogues, financial idioms (cost an arm and a leg), and trade registers!",
                    "sw": "Marketplace Entrepreneur & M-Pesa Quest"
                  },
                  "storyContext": {
                    "en": "Master budgeting terms, safe mobile money transactions, polite bargaining dialogues, financial idioms (cost an arm and a leg), and trade registers!",
                    "sw": "Marketplace Entrepreneur & M-Pesa Quest"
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
                  "badgeUnlockId": "badge-g6-young-entrepreneur",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u5-m2",
                  "subStrandId": "substrand-g6-eng-u5",
                  "order": 2,
                  "title": {
                    "en": "Conjunction Connoisseur & Trade Quest",
                    "sw": "Conjunction Connoisseur & Trade Quest"
                  },
                  "description": {
                    "en": "Master subordinating conjunctions of concession (although, despite, in spite of), contrast (whereas), condition (provided that), and eliminate redundancies!",
                    "sw": "Conjunction Connoisseur & Trade Quest"
                  },
                  "storyContext": {
                    "en": "Master subordinating conjunctions of concession (although, despite, in spite of), contrast (whereas), condition (provided that), and eliminate redundancies!",
                    "sw": "Conjunction Connoisseur & Trade Quest"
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
                  "badgeUnlockId": "badge-g6-conjunction-connoisseur",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-eng-u8",
              "strandId": "strand-g6-eng-grammar",
              "code": "ENG-G6-STR-03-SS4",
              "title": {
                "en": "Governance, Child Rights (Kenyan Constitution 2010) & Reported Speech",
                "sw": "Governance, Child Rights (Kenyan Constitution 2010) & Reported Speech"
              },
              "description": {
                "en": "Understanding democratic governance, devolution, Chapter Six integrity, and children's rights under Article 53 of the Constitution of Kenya 2010; mastering quotation mark punctuation in direct speech; and executing accurate transformations into indirect (reported) speech with grammatical backshifting and pronoun adjustments.",
                "sw": "Understanding democratic governance, devolution, Chapter Six integrity, and children's rights under Article 53 of the Constitution of Kenya 2010; mastering quotation mark punctuation in direct speech; and executing accurate transformations into indirect (reported) speech with grammatical backshifting and pronoun adjustments."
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
                  "id": "mission-g6-eng-u8-m1",
                  "subStrandId": "substrand-g6-eng-u8",
                  "order": 1,
                  "title": {
                    "en": "Mission 136: The Constitutional Assembly – Child Rights & Civic Words",
                    "sw": "Mission 136: The Constitutional Assembly – Child Rights & Civic Words"
                  },
                  "description": {
                    "en": "Explore constitutional terms, children's rights under Article 53, and parliamentary debate conventions in Kenyan governance.",
                    "sw": "Mission 136: The Constitutional Assembly – Child Rights & Civic Words"
                  },
                  "storyContext": {
                    "en": "Explore constitutional terms, children's rights under Article 53, and parliamentary debate conventions in Kenyan governance.",
                    "sw": "Mission 136: The Constitutional Assembly – Child Rights & Civic Words"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-constitution",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u8-m2",
                  "subStrandId": "substrand-g6-eng-u8",
                  "order": 2,
                  "title": {
                    "en": "Mission 137: The Parliamentary Hansard – Direct to Reported Speech",
                    "sw": "Mission 137: The Parliamentary Hansard – Direct to Reported Speech"
                  },
                  "description": {
                    "en": "Transform direct quotations into reported speech accurately with proper backshifting of tenses and pronoun shifts.",
                    "sw": "Mission 137: The Parliamentary Hansard – Direct to Reported Speech"
                  },
                  "storyContext": {
                    "en": "Transform direct quotations into reported speech accurately with proper backshifting of tenses and pronoun shifts.",
                    "sw": "Mission 137: The Parliamentary Hansard – Direct to Reported Speech"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-reported-speech",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-eng-writing",
          "subjectId": "la-english-g6",
          "code": "ENG-G6-STR-04",
          "title": {
            "en": "Writing and Composition",
            "sw": "Kuandika na Utunzi"
          },
          "description": {
            "en": "Expository and narrative compositions, formal letters, procedural notices, diary entries, and KPSEA composition structuring.",
            "sw": "Kuandika na Utunzi"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-eng-u7",
              "strandId": "strand-g6-eng-writing",
              "code": "ENG-G6-STR-04-SS1",
              "title": {
                "en": "Agriculture, Agro-Processing, Horticultural Exports & Active/Passive Voice",
                "sw": "Agriculture, Agro-Processing, Horticultural Exports & Active/Passive Voice"
              },
              "description": {
                "en": "Exploring modern agricultural enterprise (Hass avocado exports, Kericho tea processing, drip irrigation, value addition); writing procedural manuals and agribusiness logs; mastering structural transformations between Active and Passive Voice across various tenses; and applying agent phrases appropriately.",
                "sw": "Exploring modern agricultural enterprise (Hass avocado exports, Kericho tea processing, drip irrigation, value addition); writing procedural manuals and agribusiness logs; mastering structural transformations between Active and Passive Voice across various tenses; and applying agent phrases appropriately."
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
                  "id": "mission-g6-eng-u7-m1",
                  "subStrandId": "substrand-g6-eng-u7",
                  "order": 1,
                  "title": {
                    "en": "Mission 134: Harvest to Export – Agricultural Writing",
                    "sw": "Mission 134: Harvest to Export – Agricultural Writing"
                  },
                  "description": {
                    "en": "Master agricultural vocabulary, procedural sequence transitions, and agro-processing logs from Kenyan tea estates to avocado orchards.",
                    "sw": "Mission 134: Harvest to Export – Agricultural Writing"
                  },
                  "storyContext": {
                    "en": "Master agricultural vocabulary, procedural sequence transitions, and agro-processing logs from Kenyan tea estates to avocado orchards.",
                    "sw": "Mission 134: Harvest to Export – Agricultural Writing"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-agritech",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u7-m2",
                  "subStrandId": "substrand-g6-eng-u7",
                  "order": 2,
                  "title": {
                    "en": "Mission 135: The Voice of the Fields – Active & Passive Voice",
                    "sw": "Mission 135: The Voice of the Fields – Active & Passive Voice"
                  },
                  "description": {
                    "en": "Convert sentences accurately between active and passive voice across present, past, and future tenses in agricultural reports.",
                    "sw": "Mission 135: The Voice of the Fields – Active & Passive Voice"
                  },
                  "storyContext": {
                    "en": "Convert sentences accurately between active and passive voice across present, past, and future tenses in agricultural reports.",
                    "sw": "Mission 135: The Voice of the Fields – Active & Passive Voice"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-passive-voice",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-eng-u10",
              "strandId": "strand-g6-eng-writing",
              "code": "ENG-G6-STR-04-SS2",
              "title": {
                "en": "Cultural Heritage, Poetry, Figurative Language & KPSEA Composition",
                "sw": "Cultural Heritage, Poetry, Figurative Language & KPSEA Composition"
              },
              "description": {
                "en": "Appreciating Kenyan oral traditions, indigenous folktales, proverbs, and poetry stanzas; analyzing figurative devices including similes, metaphors, personification, and alliteration; and applying master narrative composition architecture, \"show don't tell\" sensory descriptions, and proofreading for KPSEA national examination excellence.",
                "sw": "Appreciating Kenyan oral traditions, indigenous folktales, proverbs, and poetry stanzas; analyzing figurative devices including similes, metaphors, personification, and alliteration; and applying master narrative composition architecture, \"show don't tell\" sensory descriptions, and proofreading for KPSEA national examination excellence."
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
                  "id": "mission-g6-eng-u10-m1",
                  "subStrandId": "substrand-g6-eng-u10",
                  "order": 1,
                  "title": {
                    "en": "Mission 140: Echoes of the Hearth – Poetry & Figurative Craft",
                    "sw": "Mission 140: Echoes of the Hearth – Poetry & Figurative Craft"
                  },
                  "description": {
                    "en": "Explore Kenyan oral literature, poetry stanzas, and figurative devices: similes, metaphors, personification, and alliteration.",
                    "sw": "Mission 140: Echoes of the Hearth – Poetry & Figurative Craft"
                  },
                  "storyContext": {
                    "en": "Explore Kenyan oral literature, poetry stanzas, and figurative devices: similes, metaphors, personification, and alliteration.",
                    "sw": "Mission 140: Echoes of the Hearth – Poetry & Figurative Craft"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-eng-poetry",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-eng-u10-m2",
                  "subStrandId": "substrand-g6-eng-u10",
                  "order": 2,
                  "title": {
                    "en": "Mission 141: The Grand Storyteller – KPSEA Composition Mastery",
                    "sw": "Mission 141: The Grand Storyteller – KPSEA Composition Mastery"
                  },
                  "description": {
                    "en": "Achieve capstone mastery in narrative structure, \"show don't tell\" imagery, diverse sentence openers, and flawless composition editing.",
                    "sw": "Mission 141: The Grand Storyteller – KPSEA Composition Mastery"
                  },
                  "storyContext": {
                    "en": "Achieve capstone mastery in narrative structure, \"show don't tell\" imagery, diverse sentence openers, and flawless composition editing.",
                    "sw": "Mission 141: The Grand Storyteller – KPSEA Composition Mastery"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-g6-eng-master-storyteller",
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
      "id": "la-kiswahili-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-KISW",
      "title": {
        "en": "Kiswahili",
        "sw": "Kiswahili Sanifu"
      },
      "description": {
        "en": "Kusikiliza na kuzungumza kwa ufasaha, kusoma kwa ufahamu, uchambuzi wa fasihi simulizi, sarufi ya ngeli zote, mnyambuliko wa vitenzi, na uandishi bora wa insha za KPSEA.",
        "sw": "Mtaala wa Kiswahili Sanifu kwa Grade 6"
      },
      "icon": "Languages",
      "color": "#0D9488",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 3,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-kisw-kusikiliza",
          "subjectId": "la-kiswahili-g6",
          "code": "KISW-G6-STR-01",
          "title": {
            "en": "Kusikiliza na Kuzungumza",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Ufasaha wa maamkizi, adabu za mazungumzo katika jamii, midahalo rasmi, usikilizaji makini wa taarifa na mawaidha, na utamkaji sahihi wa sauti tatanishi.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-kisw-u3",
              "strandId": "strand-g6-kisw-kusikiliza",
              "code": "KISW-G6-STR-01-SS1",
              "title": {
                "en": "Lishe Bora, Afya ya Jamii & Ngeli za Nomino (I-I, U-U, KU na PA-MU-KU)",
                "sw": "Lishe Bora, Afya ya Jamii & Ngeli za Nomino (I-I, U-U, KU na PA-MU-KU)"
              },
              "description": {
                "en": "Kusikiliza maelekezo ya wataalamu wa afya kuhusu mlo kamili wa kienyeji (managu, sukumawiki, ugali wa mtama), chanjo na kinga maradhi; msamiati wa afya na matibabu; na kutawala upatanisho wa ngeli za I-I, U-U, KU na ngeli za mahali (PA-MU-KU).",
                "sw": "Kusikiliza maelekezo ya wataalamu wa afya kuhusu mlo kamili wa kienyeji (managu, sukumawiki, ugali wa mtama), chanjo na kinga maradhi; msamiati wa afya na matibabu; na kutawala upatanisho wa ngeli za I-I, U-U, KU na ngeli za mahali (PA-MU-KU)."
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
                  "id": "mission-g6-kisw-u3-m1",
                  "subStrandId": "substrand-g6-kisw-u3",
                  "order": 1,
                  "title": {
                    "en": "Misheni 146: Lishe ya Mababu – Afya na Msamiati wa Zahanati",
                    "sw": "Misheni 146: Lishe ya Mababu – Afya na Msamiati wa Zahanati"
                  },
                  "description": {
                    "en": "Chambua msamiati wa afya, vyakula vya kiasili vya Kenya, chanjo, na methali za kinga maradhi.",
                    "sw": "Misheni 146: Lishe ya Mababu – Afya na Msamiati wa Zahanati"
                  },
                  "storyContext": {
                    "en": "Chambua msamiati wa afya, vyakula vya kiasili vya Kenya, chanjo, na methali za kinga maradhi.",
                    "sw": "Misheni 146: Lishe ya Mababu – Afya na Msamiati wa Zahanati"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-afya",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u3-m2",
                  "subStrandId": "substrand-g6-kisw-u3",
                  "order": 2,
                  "title": {
                    "en": "Misheni 147: Ngeli za Pekee – I-I, U-U, KU na Mahali PA-MU-KU",
                    "sw": "Misheni 147: Ngeli za Pekee – I-I, U-U, KU na Mahali PA-MU-KU"
                  },
                  "description": {
                    "en": "Bobea katika upatanisho wa nomino dhahania (I-I, U-U), vitenzi-jina (KU), na ngeli tatu za mahali (PA, MU, KU).",
                    "sw": "Misheni 147: Ngeli za Pekee – I-I, U-U, KU na Mahali PA-MU-KU"
                  },
                  "storyContext": {
                    "en": "Bobea katika upatanisho wa nomino dhahania (I-I, U-U), vitenzi-jina (KU), na ngeli tatu za mahali (PA, MU, KU).",
                    "sw": "Misheni 147: Ngeli za Pekee – I-I, U-U, KU na Mahali PA-MU-KU"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-ngeli-mahali",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-kisw-u9",
              "strandId": "strand-g6-kisw-kusikiliza",
              "code": "KISW-G6-STR-01-SS2",
              "title": {
                "en": "Michezo, Talanta za Kitaifa, Ushujaa & Vielezi na Vihusishi",
                "sw": "Michezo, Talanta za Kitaifa, Ushujaa & Vielezi na Vihusishi"
              },
              "description": {
                "en": "Kusifu mashujaa wa riadha wa Kenya (Eliud Kipchoge, Faith Kipyegon), mashindano ya Safari Rally na michezo ya shule; lugha ya matangazo ya michezo na misemo ya michezo; na kutawala vielezi vya namna, mahali, wakati, idadi/kiasi pamoja na vihusishi.",
                "sw": "Kusifu mashujaa wa riadha wa Kenya (Eliud Kipchoge, Faith Kipyegon), mashindano ya Safari Rally na michezo ya shule; lugha ya matangazo ya michezo na misemo ya michezo; na kutawala vielezi vya namna, mahali, wakati, idadi/kiasi pamoja na vihusishi."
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
                  "id": "mission-g6-kisw-u9-m1",
                  "subStrandId": "substrand-g6-kisw-u9",
                  "order": 1,
                  "title": {
                    "en": "Misheni 158: Uwanja wa Kasarani – Michezo na Mashujaa wa Taifa",
                    "sw": "Misheni 158: Uwanja wa Kasarani – Michezo na Mashujaa wa Taifa"
                  },
                  "description": {
                    "en": "Chambua mashujaa wa riadha wa Kenya, kaulimbiu za ushindi, uchezaji wa haki, na nahau za michezo.",
                    "sw": "Misheni 158: Uwanja wa Kasarani – Michezo na Mashujaa wa Taifa"
                  },
                  "storyContext": {
                    "en": "Chambua mashujaa wa riadha wa Kenya, kaulimbiu za ushindi, uchezaji wa haki, na nahau za michezo.",
                    "sw": "Misheni 158: Uwanja wa Kasarani – Michezo na Mashujaa wa Taifa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-michezo",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u9-m2",
                  "subStrandId": "substrand-g6-kisw-u9",
                  "order": 2,
                  "title": {
                    "en": "Misheni 159: Dira ya Matendo – Vielezi na Vihusishi",
                    "sw": "Misheni 159: Dira ya Matendo – Vielezi na Vihusishi"
                  },
                  "description": {
                    "en": "Bobea katika uainishaji wa vielezi vya namna, mahali, wakati, idadi/kiasi na matumizi ya vihusishi.",
                    "sw": "Misheni 159: Dira ya Matendo – Vielezi na Vihusishi"
                  },
                  "storyContext": {
                    "en": "Bobea katika uainishaji wa vielezi vya namna, mahali, wakati, idadi/kiasi na matumizi ya vihusishi.",
                    "sw": "Misheni 159: Dira ya Matendo – Vielezi na Vihusishi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-vielezi",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-kisw-kusoma",
          "subjectId": "la-kiswahili-g6",
          "code": "KISW-G6-STR-02",
          "title": {
            "en": "Kusoma na Ufahamu",
            "sw": "Kusoma na Ufahamu"
          },
          "description": {
            "en": "Kusoma kwa kina na mapana, ufahamu wa makala ya masuala ibuka (sayansi, mazingira, afya), msamiati katika muktadha, na uchambuzi wa mashairi na hadithi za KPSEA.",
            "sw": "Kusoma na Ufahamu"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-kisw-u2",
              "strandId": "strand-g6-kisw-kusoma",
              "code": "KISW-G6-STR-02-SS1",
              "title": {
                "en": "Uhifadhi wa Mazingira, Misitu ya Mau & Ngeli za U-I, U-YA, YA-YA na I-ZI",
                "sw": "Uhifadhi wa Mazingira, Misitu ya Mau & Ngeli za U-I, U-YA, YA-YA na I-ZI"
              },
              "description": {
                "en": "Kusoma makala kuhusu uhifadhi wa vyanzo vya maji (Mnara wa Mau, Mlima Kenya), kupanda miti na kuzuia mmomonyoko wa udongo; msamiati wa ikolojia na mazingira; na kutawala upatanisho wa ngeli za U-I, U-YA, YA-YA na I-ZI.",
                "sw": "Kusoma makala kuhusu uhifadhi wa vyanzo vya maji (Mnara wa Mau, Mlima Kenya), kupanda miti na kuzuia mmomonyoko wa udongo; msamiati wa ikolojia na mazingira; na kutawala upatanisho wa ngeli za U-I, U-YA, YA-YA na I-ZI."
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
                  "id": "mission-g6-kisw-u2-m1",
                  "subStrandId": "substrand-g6-kisw-u2",
                  "order": 1,
                  "title": {
                    "en": "Misheni 144: Walinzi wa Msitu wa Mau – Ikolojia na Ufahamu",
                    "sw": "Misheni 144: Walinzi wa Msitu wa Mau – Ikolojia na Ufahamu"
                  },
                  "description": {
                    "en": "Soma makala kuhusu uhifadhi wa vyanzo vya maji vya Mau, msamiati wa ikolojia, na hekima ya methali za kimazingira.",
                    "sw": "Misheni 144: Walinzi wa Msitu wa Mau – Ikolojia na Ufahamu"
                  },
                  "storyContext": {
                    "en": "Soma makala kuhusu uhifadhi wa vyanzo vya maji vya Mau, msamiati wa ikolojia, na hekima ya methali za kimazingira.",
                    "sw": "Misheni 144: Walinzi wa Msitu wa Mau – Ikolojia na Ufahamu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-mazingira",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u2-m2",
                  "subStrandId": "substrand-g6-kisw-u2",
                  "order": 2,
                  "title": {
                    "en": "Misheni 145: Mitiririko ya Sarufi – Ngeli za U-I, U-YA, YA-YA na I-ZI",
                    "sw": "Misheni 145: Mitiririko ya Sarufi – Ngeli za U-I, U-YA, YA-YA na I-ZI"
                  },
                  "description": {
                    "en": "Bobea katika upatanisho sahihi wa kisarufi kwa nomino za miti, viowevu, na vifaa katika umoja na wingi.",
                    "sw": "Misheni 145: Mitiririko ya Sarufi – Ngeli za U-I, U-YA, YA-YA na I-ZI"
                  },
                  "storyContext": {
                    "en": "Bobea katika upatanisho sahihi wa kisarufi kwa nomino za miti, viowevu, na vifaa katika umoja na wingi.",
                    "sw": "Misheni 145: Mitiririko ya Sarufi – Ngeli za U-I, U-YA, YA-YA na I-ZI"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-ngeli-ui-izi",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-kisw-sarufi",
          "subjectId": "la-kiswahili-g6",
          "code": "KISW-G6-STR-03",
          "title": {
            "en": "Sarufi na Matumizi ya Lugha",
            "sw": "Sarufi na Muundo wa Lugha"
          },
          "description": {
            "en": "Ngeli zote za nomino na upatanisho wa kisarufi, nyakati na hali, mnyambuliko wa vitenzi, vishazi na sentensi, kauli halisi na kauli taarifa, vitate na vinyume.",
            "sw": "Sarufi na Muundo wa Lugha"
          },
          "icon": "puzzle",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-kisw-u1",
              "strandId": "strand-g6-kisw-sarufi",
              "code": "KISW-G6-STR-03-SS1",
              "title": {
                "en": "Usalama Mtandaoni, Mawasiliano ya Kidijitali & Ngeli za A-WA, KI-VI na LI-YA",
                "sw": "Usalama Mtandaoni, Mawasiliano ya Kidijitali & Ngeli za A-WA, KI-VI na LI-YA"
              },
              "description": {
                "en": "Kujenga msamiati wa teknohama na usalama mtandaoni (tovuti, nywila, mtandao, barua pepe); stadi za majadiliano na ushauri kuhusu matumizi salama ya vifaa vya kidijitali; na upatanisho sahihi wa kisarufi katika ngeli za A-WA, KI-VI na LI-YA.",
                "sw": "Kujenga msamiati wa teknohama na usalama mtandaoni (tovuti, nywila, mtandao, barua pepe); stadi za majadiliano na ushauri kuhusu matumizi salama ya vifaa vya kidijitali; na upatanisho sahihi wa kisarufi katika ngeli za A-WA, KI-VI na LI-YA."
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
                  "id": "mission-g6-kisw-u1-m1",
                  "subStrandId": "substrand-g6-kisw-u1",
                  "order": 1,
                  "title": {
                    "en": "Misheni 142: Walinzi wa Kidijitali – Usalama Mtandaoni",
                    "sw": "Misheni 142: Walinzi wa Kidijitali – Usalama Mtandaoni"
                  },
                  "description": {
                    "en": "Tambua msamiati wa teknohama, nywila salama, na maadili ya mawasiliano ya kidijitali nchini Kenya.",
                    "sw": "Misheni 142: Walinzi wa Kidijitali – Usalama Mtandaoni"
                  },
                  "storyContext": {
                    "en": "Tambua msamiati wa teknohama, nywila salama, na maadili ya mawasiliano ya kidijitali nchini Kenya.",
                    "sw": "Misheni 142: Walinzi wa Kidijitali – Usalama Mtandaoni"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-teknohama",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u1-m2",
                  "subStrandId": "substrand-g6-kisw-u1",
                  "order": 2,
                  "title": {
                    "en": "Misheni 143: Upatanisho wa Kisarufi – Ngeli za A-WA, KI-VI na LI-YA",
                    "sw": "Misheni 143: Upatanisho wa Kisarufi – Ngeli za A-WA, KI-VI na LI-YA"
                  },
                  "description": {
                    "en": "Bobea katika upatanisho sahihi wa kisarufi na uambishaji wa ngeli za A-WA, KI-VI na LI-YA katika sentensi za umoja na wingi.",
                    "sw": "Misheni 143: Upatanisho wa Kisarufi – Ngeli za A-WA, KI-VI na LI-YA"
                  },
                  "storyContext": {
                    "en": "Bobea katika upatanisho sahihi wa kisarufi na uambishaji wa ngeli za A-WA, KI-VI na LI-YA katika sentensi za umoja na wingi.",
                    "sw": "Misheni 143: Upatanisho wa Kisarufi – Ngeli za A-WA, KI-VI na LI-YA"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-ngeli-aw-kv-ly",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-kisw-u4",
              "strandId": "strand-g6-kisw-sarufi",
              "code": "KISW-G6-STR-03-SS2",
              "title": {
                "en": "Utalii wa Ndani, Wanyamapori & Nyakati na Hali (LI, NA, TA, ME)",
                "sw": "Utalii wa Ndani, Wanyamapori & Nyakati na Hali (LI, NA, TA, ME)"
              },
              "description": {
                "en": "Kusoma makala ya kitalii katika Hifadhi za Wanyamapori za Maasai Mara, Amboseli na Tsavo; msamiati wa utalii na wanyamapori; na kutawala nyakati kuu za kisarufi (Uliopita \"LI\", Uliopo \"NA\", Ujao \"TA\") na Hali Timilifu (\"ME\") pamoja na ukanushaji wake.",
                "sw": "Kusoma makala ya kitalii katika Hifadhi za Wanyamapori za Maasai Mara, Amboseli na Tsavo; msamiati wa utalii na wanyamapori; na kutawala nyakati kuu za kisarufi (Uliopita \"LI\", Uliopo \"NA\", Ujao \"TA\") na Hali Timilifu (\"ME\") pamoja na ukanushaji wake."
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
                  "id": "mission-g6-kisw-u4-m1",
                  "subStrandId": "substrand-g6-kisw-u4",
                  "order": 1,
                  "title": {
                    "en": "Misheni 148: Safari za Maasai Mara – Utalii na Maliasili",
                    "sw": "Misheni 148: Safari za Maasai Mara – Utalii na Maliasili"
                  },
                  "description": {
                    "en": "Tambua vivutio vya utalii wa ndani, wanyama watano wakubwa, na methali za safari na ukarimu.",
                    "sw": "Misheni 148: Safari za Maasai Mara – Utalii na Maliasili"
                  },
                  "storyContext": {
                    "en": "Tambua vivutio vya utalii wa ndani, wanyama watano wakubwa, na methali za safari na ukarimu.",
                    "sw": "Misheni 148: Safari za Maasai Mara – Utalii na Maliasili"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-utalii",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u4-m2",
                  "subStrandId": "substrand-g6-kisw-u4",
                  "order": 2,
                  "title": {
                    "en": "Misheni 149: Dira ya Wakati – Nyakati za LI, NA, TA na Hali Timilifu ME",
                    "sw": "Misheni 149: Dira ya Wakati – Nyakati za LI, NA, TA na Hali Timilifu ME"
                  },
                  "description": {
                    "en": "Bobea katika uainishaji na ukanushaji wa wakati uliopita (LI), uliopo (NA), ujao (TA), na hali timilifu (ME).",
                    "sw": "Misheni 149: Dira ya Wakati – Nyakati za LI, NA, TA na Hali Timilifu ME"
                  },
                  "storyContext": {
                    "en": "Bobea katika uainishaji na ukanushaji wa wakati uliopita (LI), uliopo (NA), ujao (TA), na hali timilifu (ME).",
                    "sw": "Misheni 149: Dira ya Wakati – Nyakati za LI, NA, TA na Hali Timilifu ME"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-nyakati",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-kisw-u5",
              "strandId": "strand-g6-kisw-sarufi",
              "code": "KISW-G6-STR-03-SS3",
              "title": {
                "en": "Elimu ya Kifedha, Biashara, M-Pesa & Hali za Masharti (KI, NGE, NGALI)",
                "sw": "Elimu ya Kifedha, Biashara, M-Pesa & Hali za Masharti (KI, NGE, NGALI)"
              },
              "description": {
                "en": "Kujenga msamiati wa kibiashara, benki na huduma za pesa kwa njia ya simu (M-Pesa, akiba, bajeti, hisa); mazungumzo ya ununuzi na upatano wa bei sokoni; na kutawala hali za masharti ya uwezekano (KI na NGE) na masharti yasiyowezekana tena (NGALI) pamoja na ukanushaji wake.",
                "sw": "Kujenga msamiati wa kibiashara, benki na huduma za pesa kwa njia ya simu (M-Pesa, akiba, bajeti, hisa); mazungumzo ya ununuzi na upatano wa bei sokoni; na kutawala hali za masharti ya uwezekano (KI na NGE) na masharti yasiyowezekana tena (NGALI) pamoja na ukanushaji wake."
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
                  "id": "mission-g6-kisw-u5-m1",
                  "subStrandId": "substrand-g6-kisw-u5",
                  "order": 1,
                  "title": {
                    "en": "Misheni 150: Soko la Kongowea – Biashara na Pesa za Simu",
                    "sw": "Misheni 150: Soko la Kongowea – Biashara na Pesa za Simu"
                  },
                  "description": {
                    "en": "Tambua msamiati wa benki, ujasiriamali, risiti, M-Pesa, na nahau za kupatana bei sokoni.",
                    "sw": "Misheni 150: Soko la Kongowea – Biashara na Pesa za Simu"
                  },
                  "storyContext": {
                    "en": "Tambua msamiati wa benki, ujasiriamali, risiti, M-Pesa, na nahau za kupatana bei sokoni.",
                    "sw": "Misheni 150: Soko la Kongowea – Biashara na Pesa za Simu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-fedha",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u5-m2",
                  "subStrandId": "substrand-g6-kisw-u5",
                  "order": 2,
                  "title": {
                    "en": "Misheni 151: Milango ya Masharti – KI, NGE na NGALI",
                    "sw": "Misheni 151: Milango ya Masharti – KI, NGE na NGALI"
                  },
                  "description": {
                    "en": "Bobea katika miundo na ukanushaji wa masharti ya uwezekano (KI/SIPO), NGE/SINGE, na NGALI/SINGALI.",
                    "sw": "Misheni 151: Milango ya Masharti – KI, NGE na NGALI"
                  },
                  "storyContext": {
                    "en": "Bobea katika miundo na ukanushaji wa masharti ya uwezekano (KI/SIPO), NGE/SINGE, na NGALI/SINGALI.",
                    "sw": "Misheni 151: Milango ya Masharti – KI, NGE na NGALI"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-masharti",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-kisw-u6",
              "strandId": "strand-g6-kisw-sarufi",
              "code": "KISW-G6-STR-03-SS4",
              "title": {
                "en": "Usalama Barabarani, Usafiri wa SGR & Mnyambuliko wa Vitenzi",
                "sw": "Usalama Barabarani, Usafiri wa SGR & Mnyambuliko wa Vitenzi"
              },
              "description": {
                "en": "Kujifunza sheria za usalama barabarani (ishara za trafiki, kivukio cha watembea kwa miguu, mikanda ya usalama) na usafiri wa kisasa wa reli ya SGR (Madaraka Express); na kutawala kauli za mnyambuliko wa vitenzi (Kutenda, Kutendwa, Kutendea, Kutendesha, Kutendana, Kutendeka).",
                "sw": "Kujifunza sheria za usalama barabarani (ishara za trafiki, kivukio cha watembea kwa miguu, mikanda ya usalama) na usafiri wa kisasa wa reli ya SGR (Madaraka Express); na kutawala kauli za mnyambuliko wa vitenzi (Kutenda, Kutendwa, Kutendea, Kutendesha, Kutendana, Kutendeka)."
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
                  "id": "mission-g6-kisw-u6-m1",
                  "subStrandId": "substrand-g6-kisw-u6",
                  "order": 1,
                  "title": {
                    "en": "Misheni 152: Mwendo wa Madaraka – Usalama Barabarani na SGR",
                    "sw": "Misheni 152: Mwendo wa Madaraka – Usalama Barabarani na SGR"
                  },
                  "description": {
                    "en": "Tambua sheria za trafiki, kivukio cha pundamilia, usafiri wa reli ya SGR, na msamiati wa waongozaji vyombo.",
                    "sw": "Misheni 152: Mwendo wa Madaraka – Usalama Barabarani na SGR"
                  },
                  "storyContext": {
                    "en": "Tambua sheria za trafiki, kivukio cha pundamilia, usafiri wa reli ya SGR, na msamiati wa waongozaji vyombo.",
                    "sw": "Misheni 152: Mwendo wa Madaraka – Usalama Barabarani na SGR"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-usalama-barabara",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u6-m2",
                  "subStrandId": "substrand-g6-kisw-u6",
                  "order": 2,
                  "title": {
                    "en": "Misheni 153: Kauli za Vitendo – Mnyambuliko wa Vitenzi",
                    "sw": "Misheni 153: Kauli za Vitendo – Mnyambuliko wa Vitenzi"
                  },
                  "description": {
                    "en": "Bobea katika mnyambuliko wa kauli za vitenzi: kutenda, kutendwa, kutendea, kutendesha, kutendana, na kutendeka.",
                    "sw": "Misheni 153: Kauli za Vitendo – Mnyambuliko wa Vitenzi"
                  },
                  "storyContext": {
                    "en": "Bobea katika mnyambuliko wa kauli za vitenzi: kutenda, kutendwa, kutendea, kutendesha, kutendana, na kutendeka.",
                    "sw": "Misheni 153: Kauli za Vitendo – Mnyambuliko wa Vitenzi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-mnyambuliko",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-kisw-u7",
              "strandId": "strand-g6-kisw-sarufi",
              "code": "KISW-G6-STR-03-SS5",
              "title": {
                "en": "Kilimo Biashara, Ufugaji Bora & Vitate, Vitateka, Visawe na Vinyume",
                "sw": "Kilimo Biashara, Ufugaji Bora & Vitate, Vitateka, Visawe na Vinyume"
              },
              "description": {
                "en": "Kujifunza msamiati wa kilimo biashara (ukulima wa parachichi za Hass, majani chai, umwagiliaji, kilimo cha mseto, ufugaji wa ng'ombe wa maziwa); na kubobea katika upambanuzi wa vitate (maneno yenye matamshi yanayotatanisha), vitateka/vitatanishi, visawe (maneno yenye maana sawa), na vinyume vya maneno.",
                "sw": "Kujifunza msamiati wa kilimo biashara (ukulima wa parachichi za Hass, majani chai, umwagiliaji, kilimo cha mseto, ufugaji wa ng'ombe wa maziwa); na kubobea katika upambanuzi wa vitate (maneno yenye matamshi yanayotatanisha), vitateka/vitatanishi, visawe (maneno yenye maana sawa), na vinyume vya maneno."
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
                  "id": "mission-g6-kisw-u7-m1",
                  "subStrandId": "substrand-g6-kisw-u7",
                  "order": 1,
                  "title": {
                    "en": "Misheni 154: Mashamba ya Murang'a – Kilimo Biashara na Mazao",
                    "sw": "Misheni 154: Mashamba ya Murang'a – Kilimo Biashara na Mazao"
                  },
                  "description": {
                    "en": "Tambua zana za kilimo, parachichi za Hass, umwagiliaji wa matone, na methali za ukulima.",
                    "sw": "Misheni 154: Mashamba ya Murang'a – Kilimo Biashara na Mazao"
                  },
                  "storyContext": {
                    "en": "Tambua zana za kilimo, parachichi za Hass, umwagiliaji wa matone, na methali za ukulima.",
                    "sw": "Misheni 154: Mashamba ya Murang'a – Kilimo Biashara na Mazao"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-kilimo",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u7-m2",
                  "subStrandId": "substrand-g6-kisw-u7",
                  "order": 2,
                  "title": {
                    "en": "Misheni 155: Saikolojia ya Maneno – Vitate, Visawe na Vinyume",
                    "sw": "Misheni 155: Saikolojia ya Maneno – Vitate, Visawe na Vinyume"
                  },
                  "description": {
                    "en": "Bobea katika utofautishaji wa vitate (pata/bata, kaza/kasa), visawe vya maneno, na vinyume vya vitenzi.",
                    "sw": "Misheni 155: Saikolojia ya Maneno – Vitate, Visawe na Vinyume"
                  },
                  "storyContext": {
                    "en": "Bobea katika utofautishaji wa vitate (pata/bata, kaza/kasa), visawe vya maneno, na vinyume vya vitenzi.",
                    "sw": "Misheni 155: Saikolojia ya Maneno – Vitate, Visawe na Vinyume"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-vitate-visawe",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-kisw-u8",
              "strandId": "strand-g6-kisw-sarufi",
              "code": "KISW-G6-STR-03-SS6",
              "title": {
                "en": "Utawala Bora, Haki za Watoto & Kauli Halisi na Kauli Taarifa",
                "sw": "Utawala Bora, Haki za Watoto & Kauli Halisi na Kauli Taarifa"
              },
              "description": {
                "en": "Kujifunza misingi ya ugatuzi, uongozi na uadilifu (Sura ya Sita ya Katiba), na haki za kimsingi za mtoto (Kifungu cha 53 cha Katiba ya Kenya 2010); na kutawala ubadilishaji wa sentensi kutoka Kauli Halisi (Direct Speech) hadi Kauli Taarifa (Indirect Speech) na kubadilisha viwakilishi vya nafsi na vielezi vya wakati na mahali.",
                "sw": "Kujifunza misingi ya ugatuzi, uongozi na uadilifu (Sura ya Sita ya Katiba), na haki za kimsingi za mtoto (Kifungu cha 53 cha Katiba ya Kenya 2010); na kutawala ubadilishaji wa sentensi kutoka Kauli Halisi (Direct Speech) hadi Kauli Taarifa (Indirect Speech) na kubadilisha viwakilishi vya nafsi na vielezi vya wakati na mahali."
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
                  "id": "mission-g6-kisw-u8-m1",
                  "subStrandId": "substrand-g6-kisw-u8",
                  "order": 1,
                  "title": {
                    "en": "Misheni 156: Ukumbi wa Katiba – Ugatuzi na Haki za Mtoto",
                    "sw": "Misheni 156: Ukumbi wa Katiba – Ugatuzi na Haki za Mtoto"
                  },
                  "description": {
                    "en": "Chambua haki za mtoto chini ya Kifungu cha 53, ugatuzi wa kaunti 47, na viongozi wa utawala bora.",
                    "sw": "Misheni 156: Ukumbi wa Katiba – Ugatuzi na Haki za Mtoto"
                  },
                  "storyContext": {
                    "en": "Chambua haki za mtoto chini ya Kifungu cha 53, ugatuzi wa kaunti 47, na viongozi wa utawala bora.",
                    "sw": "Misheni 156: Ukumbi wa Katiba – Ugatuzi na Haki za Mtoto"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-katiba",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u8-m2",
                  "subStrandId": "substrand-g6-kisw-u8",
                  "order": 2,
                  "title": {
                    "en": "Misheni 157: Ripoti ya Hansard – Kauli Halisi na Kauli Taarifa",
                    "sw": "Misheni 157: Ripoti ya Hansard – Kauli Halisi na Kauli Taarifa"
                  },
                  "description": {
                    "en": "Bobea katika ubadilishaji wa kauli halisi kuwa kauli taarifa, mabadiliko ya nafsi, wakati na vielezi.",
                    "sw": "Misheni 157: Ripoti ya Hansard – Kauli Halisi na Kauli Taarifa"
                  },
                  "storyContext": {
                    "en": "Bobea katika ubadilishaji wa kauli halisi kuwa kauli taarifa, mabadiliko ya nafsi, wakati na vielezi.",
                    "sw": "Misheni 157: Ripoti ya Hansard – Kauli Halisi na Kauli Taarifa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-kauli-taarifa",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-kisw-kuandika",
          "subjectId": "la-kiswahili-g6",
          "code": "KISW-G6-STR-04",
          "title": {
            "en": "Kuandika na Utunzi wa Insha",
            "sw": "Kuandika na Utunzi"
          },
          "description": {
            "en": "Uandishi wa insha za masimulizi za KPSEA, insha za maelezo, barua rasmi na za kirafiki, hotuba, kumbukumbu za mikutano, na uakifishaji sahihi.",
            "sw": "Kuandika na Utunzi"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-kisw-u10",
              "strandId": "strand-g6-kisw-kuandika",
              "code": "KISW-G6-STR-04-SS1",
              "title": {
                "en": "Fasihi Simulizi, Ushairi & Utunzi wa Insha za KPSEA",
                "sw": "Fasihi Simulizi, Ushairi & Utunzi wa Insha za KPSEA"
              },
              "description": {
                "en": "Kujifunza tanzu za fasihi simulizi (hadithi za wanyama, soga, methali, vitendawili, ushairi wa watoto); tamathali za usemi (tashbihi, sitiari, tashhisi, tanakali za sauti); na mbinu za kiufundi za uandishi wa insha za KPSEA (mwanzo unaovutia, mtiririko wa aya, kuonyesha badala ya kueleza, na uhariri).",
                "sw": "Kujifunza tanzu za fasihi simulizi (hadithi za wanyama, soga, methali, vitendawili, ushairi wa watoto); tamathali za usemi (tashbihi, sitiari, tashhisi, tanakali za sauti); na mbinu za kiufundi za uandishi wa insha za KPSEA (mwanzo unaovutia, mtiririko wa aya, kuonyesha badala ya kueleza, na uhariri)."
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
                  "id": "mission-g6-kisw-u10-m1",
                  "subStrandId": "substrand-g6-kisw-u10",
                  "order": 1,
                  "title": {
                    "en": "Misheni 160: Moto wa Mafiga – Fasihi Simulizi na Ushairi",
                    "sw": "Misheni 160: Moto wa Mafiga – Fasihi Simulizi na Ushairi"
                  },
                  "description": {
                    "en": "Chambua tanzu za fasihi simulizi, ngano za sungura, vitendawili, beti za mashairi, na tamathali za usemi.",
                    "sw": "Misheni 160: Moto wa Mafiga – Fasihi Simulizi na Ushairi"
                  },
                  "storyContext": {
                    "en": "Chambua tanzu za fasihi simulizi, ngano za sungura, vitendawili, beti za mashairi, na tamathali za usemi.",
                    "sw": "Misheni 160: Moto wa Mafiga – Fasihi Simulizi na Ushairi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-kisw-fasihi",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-kisw-u10-m2",
                  "subStrandId": "substrand-g6-kisw-u10",
                  "order": 2,
                  "title": {
                    "en": "Misheni 161: Mwandishi Bingwa – Insha za KPSEA na Uhariri",
                    "sw": "Misheni 161: Mwandishi Bingwa – Insha za KPSEA na Uhariri"
                  },
                  "description": {
                    "en": "Kilele cha utunzi wa insha za KPSEA: mianzo yenye mvuto, mbinu ya kuonyesha hisia, aya zenye mtiririko na uhariri sanifu.",
                    "sw": "Misheni 161: Mwandishi Bingwa – Insha za KPSEA na Uhariri"
                  },
                  "storyContext": {
                    "en": "Kilele cha utunzi wa insha za KPSEA: mianzo yenye mvuto, mbinu ya kuonyesha hisia, aya zenye mtiririko na uhariri sanifu.",
                    "sw": "Misheni 161: Mwandishi Bingwa – Insha za KPSEA na Uhariri"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-g6-kisw-bingwa-wa-insha",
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
      "id": "la-science-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-SCIE",
      "title": {
        "en": "Science & Technology",
        "sw": "Sayansi na Teknolojia"
      },
      "description": {
        "en": "In-depth scientific inquiry into classification of animals, plant reproduction, human circulatory and excretory systems, deficiency diseases, matter and energy, electrical circuits, spreadsheets, coding concepts, and simple machines.",
        "sw": "Mtaala wa Sayansi na Teknolojia kwa Grade 6"
      },
      "icon": "Microscope",
      "color": "#06b6d4",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 4,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-sci-living",
          "subjectId": "la-science-g6",
          "code": "SCI-G6-STR-01",
          "title": {
            "en": "Living Things and Environment",
            "sw": "Viumbehai na Mazingira"
          },
          "description": {
            "en": "Classification of vertebrates and invertebrates, plant reproductive systems, pollination adaptations, seed dispersal, and ecosystem interdependence.",
            "sw": "Viumbehai na Mazingira"
          },
          "icon": "feather",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-sci-u1",
              "strandId": "strand-g6-sci-living",
              "code": "SCI-G6-STR-01-SS1",
              "title": {
                "en": "Classification of Living Things: Vertebrates and Invertebrates",
                "sw": "Classification of Living Things: Vertebrates and Invertebrates"
              },
              "description": {
                "en": "Observing, classifying, and comparing animals based on the presence of a vertebral column; examining the characteristics of the 5 vertebrate classes (mammals, birds, reptiles, amphibians, fish); exploring major invertebrate groups (insects, arachnids, crustaceans, molluscs, worms); and understanding ecological roles in Kenyan habitats.",
                "sw": "Observing, classifying, and comparing animals based on the presence of a vertebral column; examining the characteristics of the 5 vertebrate classes (mammals, birds, reptiles, amphibians, fish); exploring major invertebrate groups (insects, arachnids, crustaceans, molluscs, worms); and understanding ecological roles in Kenyan habitats."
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
                  "id": "mission-g6-sci-u1-m1",
                  "subStrandId": "substrand-g6-sci-u1",
                  "order": 1,
                  "title": {
                    "en": "Mission 43: Backbones & Beaks – Vertebrate Exploration",
                    "sw": "Mission 43: Backbones & Beaks – Vertebrate Exploration"
                  },
                  "description": {
                    "en": "Explore the characteristics of mammals, birds, reptiles, amphibians, and fish across Kenyan ecosystems.",
                    "sw": "Mission 43: Backbones & Beaks – Vertebrate Exploration"
                  },
                  "storyContext": {
                    "en": "Explore the characteristics of mammals, birds, reptiles, amphibians, and fish across Kenyan ecosystems.",
                    "sw": "Mission 43: Backbones & Beaks – Vertebrate Exploration"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-sci-vertebrates",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u1-m2",
                  "subStrandId": "substrand-g6-sci-u1",
                  "order": 2,
                  "title": {
                    "en": "Mission 44: Exoskeletons & Antennae – Invertebrate Taxonomy",
                    "sw": "Mission 44: Exoskeletons & Antennae – Invertebrate Taxonomy"
                  },
                  "description": {
                    "en": "Classify insects, arachnids, crustaceans, molluscs, and worms through comparative anatomy and dichotomous observation.",
                    "sw": "Mission 44: Exoskeletons & Antennae – Invertebrate Taxonomy"
                  },
                  "storyContext": {
                    "en": "Classify insects, arachnids, crustaceans, molluscs, and worms through comparative anatomy and dichotomous observation.",
                    "sw": "Mission 44: Exoskeletons & Antennae – Invertebrate Taxonomy"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-sci-invertebrates",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-sci-u2",
              "strandId": "strand-g6-sci-living",
              "code": "SCI-G6-STR-01-SS2",
              "title": {
                "en": "Reproduction in Plants: Flower Anatomy, Pollination & Seed Dispersal",
                "sw": "Reproduction in Plants: Flower Anatomy, Pollination & Seed Dispersal"
              },
              "description": {
                "en": "Investigating the anatomy and physiology of a complete flower (sepals, petals, stamen, pistil/carpel); comparing self-pollination with cross-pollination and insect vs wind adaptations; tracing fertilization and zygote formation; and analyzing agents and adaptive features of fruit and seed dispersal in Kenyan flora.",
                "sw": "Investigating the anatomy and physiology of a complete flower (sepals, petals, stamen, pistil/carpel); comparing self-pollination with cross-pollination and insect vs wind adaptations; tracing fertilization and zygote formation; and analyzing agents and adaptive features of fruit and seed dispersal in Kenyan flora."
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
                  "id": "mission-g6-sci-u2-m1",
                  "subStrandId": "substrand-g6-sci-u2",
                  "order": 1,
                  "title": {
                    "en": "Mission 45: Floral Architecture – Pollination & Fertilization",
                    "sw": "Mission 45: Floral Architecture – Pollination & Fertilization"
                  },
                  "description": {
                    "en": "Explore flower anatomy, compare insect vs wind pollination adaptations, and trace fertilization in Kenyan crops.",
                    "sw": "Mission 45: Floral Architecture – Pollination & Fertilization"
                  },
                  "storyContext": {
                    "en": "Explore flower anatomy, compare insect vs wind pollination adaptations, and trace fertilization in Kenyan crops.",
                    "sw": "Mission 45: Floral Architecture – Pollination & Fertilization"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-sci-flower-pollination",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u2-m2",
                  "subStrandId": "substrand-g6-sci-u2",
                  "order": 2,
                  "title": {
                    "en": "Mission 46: Flight of the Seed – Dispersal Mechanics",
                    "sw": "Mission 46: Flight of the Seed – Dispersal Mechanics"
                  },
                  "description": {
                    "en": "Analyze seed dispersal mechanisms: wind wings, animal hooks, buoyant water floats, and explosive pods.",
                    "sw": "Mission 46: Flight of the Seed – Dispersal Mechanics"
                  },
                  "storyContext": {
                    "en": "Analyze seed dispersal mechanisms: wind wings, animal hooks, buoyant water floats, and explosive pods.",
                    "sw": "Mission 46: Flight of the Seed – Dispersal Mechanics"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-sci-seed-dispersal",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-sci-human-body",
          "subjectId": "la-science-g6",
          "code": "SCI-G6-STR-02",
          "title": {
            "en": "Human Body and Health",
            "sw": "Mwili wa Binadamu na Afya"
          },
          "description": {
            "en": "The human circulatory and excretory systems, nutritional deficiency diseases, immunization, and community disease prevention.",
            "sw": "Mwili wa Binadamu na Afya"
          },
          "icon": "activity",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-sci-u3",
              "strandId": "strand-g6-sci-human-body",
              "code": "SCI-G6-STR-02-SS1",
              "title": {},
              "description": {
                "en": "Explore the structure and functions of the heart, blood vessels (arteries, veins, capillaries), and components of blood (plasma, red blood cells, white blood cells, platelets) alongside heart health and exercise.",
                "sw": "Explore the structure and functions of the heart, blood vessels (arteries, veins, capillaries), and components of blood (plasma, red blood cells, white blood cells, platelets) alongside heart health and exercise."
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
                  "id": "mission-g6-sci-u3-m1",
                  "subStrandId": "substrand-g6-sci-u3",
                  "order": 1,
                  "title": {
                    "en": "Heartbeat Quest: The Engine of Life",
                    "sw": "Heartbeat Quest: The Engine of Life"
                  },
                  "description": {
                    "en": "Step inside the cardiac laboratory with Dr. Omondi to examine the chambers, valves, and pumping rhythm of the human heart.",
                    "sw": "Heartbeat Quest: The Engine of Life"
                  },
                  "storyContext": {
                    "en": "Step inside the cardiac laboratory with Dr. Omondi to examine the chambers, valves, and pumping rhythm of the human heart.",
                    "sw": "Heartbeat Quest: The Engine of Life"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Pumping Pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u3-m2",
                  "subStrandId": "substrand-g6-sci-u3",
                  "order": 2,
                  "title": {
                    "en": "The Vascular Voyage: Vessels and Blood Components",
                    "sw": "The Vascular Voyage: Vessels and Blood Components"
                  },
                  "description": {
                    "en": "Travel through arteries, capillaries, and veins to discover how red cells, white cells, platelets, and plasma keep Kenyans active and healthy.",
                    "sw": "The Vascular Voyage: Vessels and Blood Components"
                  },
                  "storyContext": {
                    "en": "Travel through arteries, capillaries, and veins to discover how red cells, white cells, platelets, and plasma keep Kenyans active and healthy.",
                    "sw": "The Vascular Voyage: Vessels and Blood Components"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Circulation Specialist",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-sci-u4",
              "strandId": "strand-g6-sci-human-body",
              "code": "SCI-G6-STR-02-SS2",
              "title": {},
              "description": {
                "en": "Investigate excretion in humans focusing on the kidneys and urinary system, skin, and lungs as vital waste elimination organs.",
                "sw": "Investigate excretion in humans focusing on the kidneys and urinary system, skin, and lungs as vital waste elimination organs."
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
                  "id": "mission-g6-sci-u4-m1",
                  "subStrandId": "substrand-g6-sci-u4",
                  "order": 1,
                  "title": {
                    "en": "Renal Rangers: The Kidney Filtration Mission",
                    "sw": "Renal Rangers: The Kidney Filtration Mission"
                  },
                  "description": {
                    "en": "Join Nurse Chebet at the renal station to investigate how the kidneys, ureters, bladder, and urethra cleanse blood of urea and waste.",
                    "sw": "Renal Rangers: The Kidney Filtration Mission"
                  },
                  "storyContext": {
                    "en": "Join Nurse Chebet at the renal station to investigate how the kidneys, ureters, bladder, and urethra cleanse blood of urea and waste.",
                    "sw": "Renal Rangers: The Kidney Filtration Mission"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master of Filtration",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u4-m2",
                  "subStrandId": "substrand-g6-sci-u4",
                  "order": 2,
                  "title": {
                    "en": "Dermal & Respiratory Cleansers: Skin and Lungs in Action",
                    "sw": "Dermal & Respiratory Cleansers: Skin and Lungs in Action"
                  },
                  "description": {
                    "en": "Investigate sweat glands in the skin and alveoli in the lungs to uncover how our bodies eliminate salts, heat, and gaseous waste.",
                    "sw": "Dermal & Respiratory Cleansers: Skin and Lungs in Action"
                  },
                  "storyContext": {
                    "en": "Investigate sweat glands in the skin and alveoli in the lungs to uncover how our bodies eliminate salts, heat, and gaseous waste.",
                    "sw": "Dermal & Respiratory Cleansers: Skin and Lungs in Action"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Excretory Champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-sci-u5",
              "strandId": "strand-g6-sci-human-body",
              "code": "SCI-G6-STR-02-SS3",
              "title": {},
              "description": {
                "en": "Investigate nutritional requirements, identify symptoms and prevention of nutritional deficiency diseases (Kwashiorkor, Marasmus, Rickets, Scurvy, Anaemia, Goitre), and practice food safety, hygiene, and preservation methods.",
                "sw": "Investigate nutritional requirements, identify symptoms and prevention of nutritional deficiency diseases (Kwashiorkor, Marasmus, Rickets, Scurvy, Anaemia, Goitre), and practice food safety, hygiene, and preservation methods."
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
                  "id": "mission-g6-sci-u5-m1",
                  "subStrandId": "substrand-g6-sci-u5",
                  "order": 1,
                  "title": {
                    "en": "Deficiency Detectives: Conquering Nutritional Diseases",
                    "sw": "Deficiency Detectives: Conquering Nutritional Diseases"
                  },
                  "description": {
                    "en": "Join Nutritionist Dr. Wairimu in a village health clinic to diagnose nutritional deficiencies and formulate healing balanced diets using Kenyan foods.",
                    "sw": "Deficiency Detectives: Conquering Nutritional Diseases"
                  },
                  "storyContext": {
                    "en": "Join Nutritionist Dr. Wairimu in a village health clinic to diagnose nutritional deficiencies and formulate healing balanced diets using Kenyan foods.",
                    "sw": "Deficiency Detectives: Conquering Nutritional Diseases"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Nutritional Guardian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u5-m2",
                  "subStrandId": "substrand-g6-sci-u5",
                  "order": 2,
                  "title": {
                    "en": "Kitchen Chemistry: Food Safety and Preservation",
                    "sw": "Kitchen Chemistry: Food Safety and Preservation"
                  },
                  "description": {
                    "en": "Work with Chef Otieno to test scientific food preservation methods and safeguard kitchen foods against spoilage and pathogenic toxins.",
                    "sw": "Kitchen Chemistry: Food Safety and Preservation"
                  },
                  "storyContext": {
                    "en": "Work with Chef Otieno to test scientific food preservation methods and safeguard kitchen foods against spoilage and pathogenic toxins.",
                    "sw": "Kitchen Chemistry: Food Safety and Preservation"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Food Safety Scout",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-sci-matter-energy",
          "subjectId": "la-science-g6",
          "code": "SCI-G6-STR-03",
          "title": {
            "en": "Matter and Energy",
            "sw": "Mada na Nishati"
          },
          "description": {
            "en": "Physical changes of state in matter, light propagation, reflection, refraction, sound transmission, and simple electrical circuits.",
            "sw": "Mada na Nishati"
          },
          "icon": "zap",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-sci-u6",
              "strandId": "strand-g6-sci-matter-energy",
              "code": "SCI-G6-STR-03-SS1",
              "title": {},
              "description": {
                "en": "Examine the three states of matter, physical changes of state driven by heat gain or heat loss (melting, freezing, evaporation, condensation, sublimation), and methods for separating various mixtures.",
                "sw": "Examine the three states of matter, physical changes of state driven by heat gain or heat loss (melting, freezing, evaporation, condensation, sublimation), and methods for separating various mixtures."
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
                  "id": "mission-g6-sci-u6-m1",
                  "subStrandId": "substrand-g6-sci-u6",
                  "order": 1,
                  "title": {
                    "en": "State Shifters: Melting, Boiling & Condensation",
                    "sw": "State Shifters: Melting, Boiling & Condensation"
                  },
                  "description": {
                    "en": "Enter the physical science laboratory to explore how heating and cooling transform matter between solid, liquid, and gas phases.",
                    "sw": "State Shifters: Melting, Boiling & Condensation"
                  },
                  "storyContext": {
                    "en": "Enter the physical science laboratory to explore how heating and cooling transform matter between solid, liquid, and gas phases.",
                    "sw": "State Shifters: Melting, Boiling & Condensation"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master of Matter",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u6-m2",
                  "subStrandId": "substrand-g6-sci-u6",
                  "order": 2,
                  "title": {
                    "en": "Separation Specialists: Purifying Mixtures",
                    "sw": "Separation Specialists: Purifying Mixtures"
                  },
                  "description": {
                    "en": "Solve complex environmental purification challenges using sieving, filtration, evaporation, decantation, and magnetic separation.",
                    "sw": "Separation Specialists: Purifying Mixtures"
                  },
                  "storyContext": {
                    "en": "Solve complex environmental purification challenges using sieving, filtration, evaporation, decantation, and magnetic separation.",
                    "sw": "Separation Specialists: Purifying Mixtures"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Purification Chemist",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-sci-u7",
              "strandId": "strand-g6-sci-matter-energy",
              "code": "SCI-G6-STR-03-SS2",
              "title": {},
              "description": {
                "en": "Investigate how light travels in straight lines, reflects off mirrors, refracts through media, and forms rainbows, alongside sound production through vibrations, transmission through media, pitch, volume, echoes, and noise pollution control.",
                "sw": "Investigate how light travels in straight lines, reflects off mirrors, refracts through media, and forms rainbows, alongside sound production through vibrations, transmission through media, pitch, volume, echoes, and noise pollution control."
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
                  "id": "mission-g6-sci-u7-m1",
                  "subStrandId": "substrand-g6-sci-u7",
                  "order": 1,
                  "title": {
                    "en": "Optics Odyssey: Light, Mirrors & Rainbows",
                    "sw": "Optics Odyssey: Light, Mirrors & Rainbows"
                  },
                  "description": {
                    "en": "Team up with Optical Physicist Dr. Njeri to test shadow lengths, mirror reflection angles, water refraction, and prism dispersion into rainbow spectra.",
                    "sw": "Optics Odyssey: Light, Mirrors & Rainbows"
                  },
                  "storyContext": {
                    "en": "Team up with Optical Physicist Dr. Njeri to test shadow lengths, mirror reflection angles, water refraction, and prism dispersion into rainbow spectra.",
                    "sw": "Optics Odyssey: Light, Mirrors & Rainbows"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master of Optics",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u7-m2",
                  "subStrandId": "substrand-g6-sci-u7",
                  "order": 2,
                  "title": {
                    "en": "Sonic Explorers: Vibrations, Pitch & Echoes",
                    "sw": "Sonic Explorers: Vibrations, Pitch & Echoes"
                  },
                  "description": {
                    "en": "Explore acoustics with Sound Engineer Kiprop using tuning forks, traditional string instruments, echo canyons, and sound-level meters.",
                    "sw": "Sonic Explorers: Vibrations, Pitch & Echoes"
                  },
                  "storyContext": {
                    "en": "Explore acoustics with Sound Engineer Kiprop using tuning forks, traditional string instruments, echo canyons, and sound-level meters.",
                    "sw": "Sonic Explorers: Vibrations, Pitch & Echoes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Acoustic Ace",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-sci-u8",
              "strandId": "strand-g6-sci-matter-energy",
              "code": "SCI-G6-STR-03-SS3",
              "title": {},
              "description": {
                "en": "Explore sources of electricity in Kenya, construct simple circuits, differentiate conductors and insulators, compare series and parallel connections, and practice electrical safety.",
                "sw": "Explore sources of electricity in Kenya, construct simple circuits, differentiate conductors and insulators, compare series and parallel connections, and practice electrical safety."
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
                  "id": "mission-g6-sci-u8-m1",
                  "subStrandId": "substrand-g6-sci-u8",
                  "order": 1,
                  "title": {
                    "en": "Current Creators: Circuits and Conductors",
                    "sw": "Current Creators: Circuits and Conductors"
                  },
                  "description": {
                    "en": "Enter the electrical workbench to connect dry cells, copper leads, switches, and test various everyday materials for electrical conductivity.",
                    "sw": "Current Creators: Circuits and Conductors"
                  },
                  "storyContext": {
                    "en": "Enter the electrical workbench to connect dry cells, copper leads, switches, and test various everyday materials for electrical conductivity.",
                    "sw": "Current Creators: Circuits and Conductors"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Circuit Builder",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u8-m2",
                  "subStrandId": "substrand-g6-sci-u8",
                  "order": 2,
                  "title": {
                    "en": "Power Patrol: Series, Parallel & Electrical Safety",
                    "sw": "Power Patrol: Series, Parallel & Electrical Safety"
                  },
                  "description": {
                    "en": "Design multi-bulb series and parallel circuits with Master Electrician Mwangi, and enforce life-saving electrical safety protocols.",
                    "sw": "Power Patrol: Series, Parallel & Electrical Safety"
                  },
                  "storyContext": {
                    "en": "Design multi-bulb series and parallel circuits with Master Electrician Mwangi, and enforce life-saving electrical safety protocols.",
                    "sw": "Power Patrol: Series, Parallel & Electrical Safety"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Electrical Guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-sci-tech",
          "subjectId": "la-science-g6",
          "code": "SCI-G6-STR-04",
          "title": {
            "en": "Digital Technology and Mechanics",
            "sw": "Teknolojia ya Kidijitali na Mitambo"
          },
          "description": {
            "en": "Spreadsheet software, block-based coding, cyber safety, force interactions, and simple machines (levers, pulleys, inclined planes, friction).",
            "sw": "Teknolojia ya Kidijitali na Mitambo"
          },
          "icon": "cpu",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-sci-u9",
              "strandId": "strand-g6-sci-tech",
              "code": "SCI-G6-STR-04-SS1",
              "title": {},
              "description": {
                "en": "Learn to organize and analyze data using spreadsheet software (cells, rows, formulas, charts), develop computational thinking through block-based coding algorithms, and observe cyber safety and digital ethics.",
                "sw": "Learn to organize and analyze data using spreadsheet software (cells, rows, formulas, charts), develop computational thinking through block-based coding algorithms, and observe cyber safety and digital ethics."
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
                  "id": "mission-g6-sci-u9-m1",
                  "subStrandId": "substrand-g6-sci-u9",
                  "order": 1,
                  "title": {
                    "en": "Data Navigators: Spreadsheets and Charts",
                    "sw": "Data Navigators: Spreadsheets and Charts"
                  },
                  "description": {
                    "en": "Collaborate with ICT Specialist Achieng to build digital spreadsheets, insert arithmetic formulas, and plot vibrant visual bar charts.",
                    "sw": "Data Navigators: Spreadsheets and Charts"
                  },
                  "storyContext": {
                    "en": "Collaborate with ICT Specialist Achieng to build digital spreadsheets, insert arithmetic formulas, and plot vibrant visual bar charts.",
                    "sw": "Data Navigators: Spreadsheets and Charts"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Data Specialist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u9-m2",
                  "subStrandId": "substrand-g6-sci-u9",
                  "order": 2,
                  "title": {
                    "en": "Code Masters: Algorithms, Loops & Cyber Shield",
                    "sw": "Code Masters: Algorithms, Loops & Cyber Shield"
                  },
                  "description": {
                    "en": "Step into the software lab to engineer Scratch algorithms, debug faulty loops, and fortify cyber defense against online scammers and cyberbullies.",
                    "sw": "Code Masters: Algorithms, Loops & Cyber Shield"
                  },
                  "storyContext": {
                    "en": "Step into the software lab to engineer Scratch algorithms, debug faulty loops, and fortify cyber defense against online scammers and cyberbullies.",
                    "sw": "Code Masters: Algorithms, Loops & Cyber Shield"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Cyber Knight",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-sci-u10",
              "strandId": "strand-g6-sci-tech",
              "code": "SCI-G6-STR-04-SS2",
              "title": {},
              "description": {
                "en": "Investigate gravitational, magnetic, and frictional forces, explore methods to increase or reduce friction, and examine simple machines (levers, inclined planes, pulleys, wheel and axle) that reduce human effort.",
                "sw": "Investigate gravitational, magnetic, and frictional forces, explore methods to increase or reduce friction, and examine simple machines (levers, inclined planes, pulleys, wheel and axle) that reduce human effort."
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
                  "id": "mission-g6-sci-u10-m1",
                  "subStrandId": "substrand-g6-sci-u10",
                  "order": 1,
                  "title": {
                    "en": "Force Pioneers: Gravity, Friction & Motion",
                    "sw": "Force Pioneers: Gravity, Friction & Motion"
                  },
                  "description": {
                    "en": "Join Mechanical Engineer Kipchumba on the test track to measure gravitational pull, analyze brake friction, and test oil lubricants.",
                    "sw": "Force Pioneers: Gravity, Friction & Motion"
                  },
                  "storyContext": {
                    "en": "Join Mechanical Engineer Kipchumba on the test track to measure gravitational pull, analyze brake friction, and test oil lubricants.",
                    "sw": "Force Pioneers: Gravity, Friction & Motion"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Force Master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-sci-u10-m2",
                  "subStrandId": "substrand-g6-sci-u10",
                  "order": 2,
                  "title": {
                    "en": "Mechanical Marvels: Levers, Planes & Pulleys",
                    "sw": "Mechanical Marvels: Levers, Planes & Pulleys"
                  },
                  "description": {
                    "en": "Operate levers, inclined plane ramps, and multi-wheel pulleys to lift massive stone blocks with minimal human muscle force.",
                    "sw": "Mechanical Marvels: Levers, Planes & Pulleys"
                  },
                  "storyContext": {
                    "en": "Operate levers, inclined plane ramps, and multi-wheel pulleys to lift massive stone blocks with minimal human muscle force.",
                    "sw": "Mechanical Marvels: Levers, Planes & Pulleys"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master of Machines",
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
      "id": "la-agri-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-AGRI",
      "title": {
        "en": "Agriculture & Nutrition",
        "sw": "Kilimo na Lishe Bora"
      },
      "description": {
        "en": "Soil and water conservation, propagation of climbing crops, indigenous Kenyan vegetables, container gardening, small domestic animals, parasites control, balanced family meal planning and traditional food preparation.",
        "sw": "Mtaala wa Kilimo na Lishe Bora kwa Grade 6"
      },
      "icon": "Sprout",
      "color": "#84cc16",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 5,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-agri-conservation",
          "subjectId": "la-agri-g6",
          "code": "la-agri-g6-S1",
          "title": {},
          "description": {
            "en": "Soil erosion control, vegetative barrier establishment, surface runoff harvesting, mulching, and sustainable moisture retention.",
            "sw": "Soil erosion control, vegetative barrier establishment, surface runoff harvesting, mulching, and sustainable moisture retention."
          },
          "icon": "Sprout",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-agri-u1",
              "strandId": "strand-g6-agri-conservation",
              "code": "strand-g6-agri-conservation-SS1",
              "title": {},
              "description": {
                "en": "Master advanced physical and biological soil conservation techniques including strip cropping, vegetative grass barriers (Napier, vetiver), trash lines, and stone bunds on sloping Kenyan farms.",
                "sw": "Master advanced physical and biological soil conservation techniques including strip cropping, vegetative grass barriers (Napier, vetiver), trash lines, and stone bunds on sloping Kenyan farms."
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
                  "id": "mission-g6-agri-u1-m1",
                  "subStrandId": "substrand-g6-agri-u1",
                  "order": 1,
                  "title": {
                    "en": "Strip Cropping & Trash Line Trail",
                    "sw": "Strip Cropping & Trash Line Trail"
                  },
                  "description": {
                    "en": "Join Agronomist Mutua on the hillside terraces to alternate maize with sweet potato strips and lay contour trash lines to protect fertile topsoil.",
                    "sw": "Strip Cropping & Trash Line Trail"
                  },
                  "storyContext": {
                    "en": "Join Agronomist Mutua on the hillside terraces to alternate maize with sweet potato strips and lay contour trash lines to protect fertile topsoil.",
                    "sw": "Strip Cropping & Trash Line Trail"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Soil Conservator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u1-m2",
                  "subStrandId": "substrand-g6-agri-u1",
                  "order": 2,
                  "title": {
                    "en": "Living Walls: Grass Strips & Stone Bunds",
                    "sw": "Living Walls: Grass Strips & Stone Bunds"
                  },
                  "description": {
                    "en": "Establish permanent Napier and Vetiver vegetative barriers and construct contour stone bunds to transform steep slopes into lush terraces.",
                    "sw": "Living Walls: Grass Strips & Stone Bunds"
                  },
                  "storyContext": {
                    "en": "Establish permanent Napier and Vetiver vegetative barriers and construct contour stone bunds to transform steep slopes into lush terraces.",
                    "sw": "Living Walls: Grass Strips & Stone Bunds"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Terrace Architect",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-agri-u2",
              "strandId": "strand-g6-agri-conservation",
              "code": "strand-g6-agri-conservation-SS2",
              "title": {},
              "description": {
                "en": "Design and utilize surface runoff harvesting techniques such as retention ditches, earth basins, roof catchment, organic mulching, and sunken beds.",
                "sw": "Design and utilize surface runoff harvesting techniques such as retention ditches, earth basins, roof catchment, organic mulching, and sunken beds."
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
                  "id": "mission-g6-agri-u2-m1",
                  "subStrandId": "substrand-g6-agri-u2",
                  "order": 1,
                  "title": {
                    "en": "Runoff Harvesters: Ditches and Earth Basins",
                    "sw": "Runoff Harvesters: Ditches and Earth Basins"
                  },
                  "description": {
                    "en": "Capture roadside stormwater with Farm Officer Kemboi by constructing contour retention trenches and circular earth basins around fruit trees.",
                    "sw": "Runoff Harvesters: Ditches and Earth Basins"
                  },
                  "storyContext": {
                    "en": "Capture roadside stormwater with Farm Officer Kemboi by constructing contour retention trenches and circular earth basins around fruit trees.",
                    "sw": "Runoff Harvesters: Ditches and Earth Basins"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Water Harvester",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u2-m2",
                  "subStrandId": "substrand-g6-agri-u2",
                  "order": 2,
                  "title": {
                    "en": "Moisture Masters: Mulching & Sunken Beds",
                    "sw": "Moisture Masters: Mulching & Sunken Beds"
                  },
                  "description": {
                    "en": "Lock in soil moisture against harsh tropical heat using dry organic mulch blankets and sunken planting beds tailored for drylands.",
                    "sw": "Moisture Masters: Mulching & Sunken Beds"
                  },
                  "storyContext": {
                    "en": "Lock in soil moisture against harsh tropical heat using dry organic mulch blankets and sunken planting beds tailored for drylands.",
                    "sw": "Moisture Masters: Mulching & Sunken Beds"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Moisture Guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-agri-crop-production",
          "subjectId": "la-agri-g6",
          "code": "la-agri-g6-S2",
          "title": {},
          "description": {
            "en": "Propagation and management of climbing crops, indigenous African leafy vegetables, organic nursery care, and multi-storey container gardening.",
            "sw": "Propagation and management of climbing crops, indigenous African leafy vegetables, organic nursery care, and multi-storey container gardening."
          },
          "icon": "Sprout",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-agri-u3",
              "strandId": "strand-g6-agri-crop-production",
              "code": "strand-g6-agri-crop-production-SS1",
              "title": {},
              "description": {
                "en": "Explore the propagation, planting, staking, trellising, training, and pruning of climbing and creeping crops such as passion fruit, pumpkins, gourds, climbing beans, and watermelons.",
                "sw": "Explore the propagation, planting, staking, trellising, training, and pruning of climbing and creeping crops such as passion fruit, pumpkins, gourds, climbing beans, and watermelons."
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
                  "id": "mission-g6-agri-u3-m1",
                  "subStrandId": "substrand-g6-agri-u3",
                  "order": 1,
                  "title": {
                    "en": "Vine Voyagers: Creepers and Climbing Crops",
                    "sw": "Vine Voyagers: Creepers and Climbing Crops"
                  },
                  "description": {
                    "en": "Join Horticulturist Wafula on the fruit farm to classify climbing tendrils, propagate passion fruit rootstocks, and direct pumpkin vines across fertile beds.",
                    "sw": "Vine Voyagers: Creepers and Climbing Crops"
                  },
                  "storyContext": {
                    "en": "Join Horticulturist Wafula on the fruit farm to classify climbing tendrils, propagate passion fruit rootstocks, and direct pumpkin vines across fertile beds.",
                    "sw": "Vine Voyagers: Creepers and Climbing Crops"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Vine Specialist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u3-m2",
                  "subStrandId": "substrand-g6-agri-u3",
                  "order": 2,
                  "title": {
                    "en": "Trellis Tacticians: Staking and Training Systems",
                    "sw": "Trellis Tacticians: Staking and Training Systems"
                  },
                  "description": {
                    "en": "Erect high-tensile wire trellises, stake climbing French beans, train delicate tendrils, and prune lateral suckers to supercharge fruit yields.",
                    "sw": "Trellis Tacticians: Staking and Training Systems"
                  },
                  "storyContext": {
                    "en": "Erect high-tensile wire trellises, stake climbing French beans, train delicate tendrils, and prune lateral suckers to supercharge fruit yields.",
                    "sw": "Trellis Tacticians: Staking and Training Systems"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master of Trellises",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-agri-u4",
              "strandId": "strand-g6-agri-crop-production",
              "code": "strand-g6-agri-crop-production-SS2",
              "title": {},
              "description": {
                "en": "Establish and manage traditional Kenyan leafy vegetables (Managu, Terere, Kunde, Saga, Mitoo), nursery management, transplanting, and eco-friendly biological pest management using neem, wood ash, and companion planting.",
                "sw": "Establish and manage traditional Kenyan leafy vegetables (Managu, Terere, Kunde, Saga, Mitoo), nursery management, transplanting, and eco-friendly biological pest management using neem, wood ash, and companion planting."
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
                  "id": "mission-g6-agri-u4-m1",
                  "subStrandId": "substrand-g6-agri-u4",
                  "order": 1,
                  "title": {
                    "en": "Indigenous Greens Guardians: Traditional Vegetables",
                    "sw": "Indigenous Greens Guardians: Traditional Vegetables"
                  },
                  "description": {
                    "en": "Venture into the traditional kitchen garden with Mama Akinyi to cultivate nutrient-rich Managu, Terere, Kunde, and Saga.",
                    "sw": "Indigenous Greens Guardians: Traditional Vegetables"
                  },
                  "storyContext": {
                    "en": "Venture into the traditional kitchen garden with Mama Akinyi to cultivate nutrient-rich Managu, Terere, Kunde, and Saga.",
                    "sw": "Indigenous Greens Guardians: Traditional Vegetables"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Indigenous Greens Master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u4-m2",
                  "subStrandId": "substrand-g6-agri-u4",
                  "order": 2,
                  "title": {
                    "en": "Organic Protectors: Nursery Care and Natural Pest Defense",
                    "sw": "Organic Protectors: Nursery Care and Natural Pest Defense"
                  },
                  "description": {
                    "en": "Nurture tiny vegetable seeds in precision nurseries, harden off seedlings, and brew potent botanical neem and ash solutions to halt insect pests.",
                    "sw": "Organic Protectors: Nursery Care and Natural Pest Defense"
                  },
                  "storyContext": {
                    "en": "Nurture tiny vegetable seeds in precision nurseries, harden off seedlings, and brew potent botanical neem and ash solutions to halt insect pests.",
                    "sw": "Organic Protectors: Nursery Care and Natural Pest Defense"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Organic Defender",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-agri-u5",
              "strandId": "strand-g6-agri-crop-production",
              "code": "strand-g6-agri-crop-production-SS3",
              "title": {},
              "description": {
                "en": "Design and manage space-saving container gardens including multi-storey sack gardens, stacked tyre towers, vertical wall pockets, growing media preparation, and bottle drip irrigation.",
                "sw": "Design and manage space-saving container gardens including multi-storey sack gardens, stacked tyre towers, vertical wall pockets, growing media preparation, and bottle drip irrigation."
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
                  "id": "mission-g6-agri-u5-m1",
                  "subStrandId": "substrand-g6-agri-u5",
                  "order": 1,
                  "title": {
                    "en": "Vertical Gardeners: Sacks, Tyres & Wall Pockets",
                    "sw": "Vertical Gardeners: Sacks, Tyres & Wall Pockets"
                  },
                  "description": {
                    "en": "Work with Urban Agronomist Chepngetich to transform discarded gunny sacks, tyres, and plastic bottles into lush multi-storey vegetable towers.",
                    "sw": "Vertical Gardeners: Sacks, Tyres & Wall Pockets"
                  },
                  "storyContext": {
                    "en": "Work with Urban Agronomist Chepngetich to transform discarded gunny sacks, tyres, and plastic bottles into lush multi-storey vegetable towers.",
                    "sw": "Vertical Gardeners: Sacks, Tyres & Wall Pockets"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Container Pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u5-m2",
                  "subStrandId": "substrand-g6-agri-u5",
                  "order": 2,
                  "title": {
                    "en": "Urban Agronomists: Media Prep & Micro-Irrigation",
                    "sw": "Urban Agronomists: Media Prep & Micro-Irrigation"
                  },
                  "description": {
                    "en": "Formulate light, well-draining 2:1:1 potting soils, install bottle drip emitters, and nourish container vegetables with organic liquid teas.",
                    "sw": "Urban Agronomists: Media Prep & Micro-Irrigation"
                  },
                  "storyContext": {
                    "en": "Formulate light, well-draining 2:1:1 potting soils, install bottle drip emitters, and nourish container vegetables with organic liquid teas.",
                    "sw": "Urban Agronomists: Media Prep & Micro-Irrigation"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Micro-Farm Master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-agri-animal-production",
          "subjectId": "la-agri-g6",
          "code": "la-agri-g6-S3",
          "title": {},
          "description": {
            "en": "Rearing small domestic animals (poultry, rabbits, guinea pigs), housing, organic feeds, and external and internal parasite management.",
            "sw": "Rearing small domestic animals (poultry, rabbits, guinea pigs), housing, organic feeds, and external and internal parasite management."
          },
          "icon": "Sprout",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-agri-u6",
              "strandId": "strand-g6-agri-animal-production",
              "code": "strand-g6-agri-animal-production-SS1",
              "title": {},
              "description": {
                "en": "Care for domestic poultry (indigenous chickens, ducks, turkeys) and small mammals (rabbits, guinea pigs), focusing on hygienic housing, balanced feeding, brooding, and routine health maintenance.",
                "sw": "Care for domestic poultry (indigenous chickens, ducks, turkeys) and small mammals (rabbits, guinea pigs), focusing on hygienic housing, balanced feeding, brooding, and routine health maintenance."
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
                  "id": "mission-g6-agri-u6-m1",
                  "subStrandId": "substrand-g6-agri-u6",
                  "order": 1,
                  "title": {
                    "en": "Poultry Protectors: Housing, Feeding & Brooding",
                    "sw": "Poultry Protectors: Housing, Feeding & Brooding"
                  },
                  "description": {
                    "en": "Step into the poultry yard with Farmer Omondi to design predator-safe chicken coops, formulate protein-packed feeds, and regulate brooder warmth.",
                    "sw": "Poultry Protectors: Housing, Feeding & Brooding"
                  },
                  "storyContext": {
                    "en": "Step into the poultry yard with Farmer Omondi to design predator-safe chicken coops, formulate protein-packed feeds, and regulate brooder warmth.",
                    "sw": "Poultry Protectors: Housing, Feeding & Brooding"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Poultry Prodigy",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u6-m2",
                  "subStrandId": "substrand-g6-agri-u6",
                  "order": 2,
                  "title": {
                    "en": "Cuniculture Champions: Rabbit & Small Stock Care",
                    "sw": "Cuniculture Champions: Rabbit & Small Stock Care"
                  },
                  "description": {
                    "en": "Construct elevated, well-ventilated rabbit hutches, provide kindling nest boxes, wilt fresh forage, and prevent dangerous stomach bloat.",
                    "sw": "Cuniculture Champions: Rabbit & Small Stock Care"
                  },
                  "storyContext": {
                    "en": "Construct elevated, well-ventilated rabbit hutches, provide kindling nest boxes, wilt fresh forage, and prevent dangerous stomach bloat.",
                    "sw": "Cuniculture Champions: Rabbit & Small Stock Care"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Rabbit Master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-agri-u7",
              "strandId": "strand-g6-agri-animal-production",
              "code": "strand-g6-agri-animal-production-SS2",
              "title": {},
              "description": {
                "en": "Identify external parasites (ticks, fleas, lice, mites) and internal parasites (roundworms, tapeworms, liver flukes, coccidia), their effects on livestock, and implement routine control and deworming measures.",
                "sw": "Identify external parasites (ticks, fleas, lice, mites) and internal parasites (roundworms, tapeworms, liver flukes, coccidia), their effects on livestock, and implement routine control and deworming measures."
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
                  "id": "mission-g6-agri-u7-m1",
                  "subStrandId": "substrand-g6-agri-u7",
                  "order": 1,
                  "title": {
                    "en": "Ectoparasite Eliminators: Ticks, Fleas & Mites",
                    "sw": "Ectoparasite Eliminators: Ticks, Fleas & Mites"
                  },
                  "description": {
                    "en": "Join Livestock Officer Morintat at the community cattle dip to inspect tick infestation zones, calibrate acaricide plunge dips, and dust poultry coops.",
                    "sw": "Ectoparasite Eliminators: Ticks, Fleas & Mites"
                  },
                  "storyContext": {
                    "en": "Join Livestock Officer Morintat at the community cattle dip to inspect tick infestation zones, calibrate acaricide plunge dips, and dust poultry coops.",
                    "sw": "Ectoparasite Eliminators: Ticks, Fleas & Mites"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Parasite Hunter",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u7-m2",
                  "subStrandId": "substrand-g6-agri-u7",
                  "order": 2,
                  "title": {
                    "en": "Endoparasite Experts: Worms & Deworming",
                    "sw": "Endoparasite Experts: Worms & Deworming"
                  },
                  "description": {
                    "en": "Diagnose roundworm and liver fluke symptoms with Veterinary Assistant Muthoni and execute strategic drenching and rotational grazing schedules.",
                    "sw": "Endoparasite Experts: Worms & Deworming"
                  },
                  "storyContext": {
                    "en": "Diagnose roundworm and liver fluke symptoms with Veterinary Assistant Muthoni and execute strategic drenching and rotational grazing schedules.",
                    "sw": "Endoparasite Experts: Worms & Deworming"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Herd Health Specialist",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-agri-nutrition-hygiene",
          "subjectId": "la-agri-g6",
          "code": "la-agri-g6-S4",
          "title": {},
          "description": {
            "en": "Family meal planning, seasonal food budgeting, traditional Kenyan food preparation, kitchen hygiene, and table etiquette.",
            "sw": "Family meal planning, seasonal food budgeting, traditional Kenyan food preparation, kitchen hygiene, and table etiquette."
          },
          "icon": "Sprout",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-agri-u8",
              "strandId": "strand-g6-agri-nutrition-hygiene",
              "code": "strand-g6-agri-nutrition-hygiene-SS1",
              "title": {},
              "description": {
                "en": "Plan well-balanced daily meals catering to various family members using the three core food groups, and apply practical food budgeting skills to shop economically and minimize food waste.",
                "sw": "Plan well-balanced daily meals catering to various family members using the three core food groups, and apply practical food budgeting skills to shop economically and minimize food waste."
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
                  "id": "mission-g6-agri-u8-m1",
                  "subStrandId": "substrand-g6-agri-u8",
                  "order": 1,
                  "title": {
                    "en": "Nutritional Architects: Balanced Family Meal Planning",
                    "sw": "Nutritional Architects: Balanced Family Meal Planning"
                  },
                  "description": {
                    "en": "Collaborate with Nutritionist Njambi to formulate nutrient-balanced breakfast, lunch, and dinner menus tailored to growing children, teens, and elders.",
                    "sw": "Nutritional Architects: Balanced Family Meal Planning"
                  },
                  "storyContext": {
                    "en": "Collaborate with Nutritionist Njambi to formulate nutrient-balanced breakfast, lunch, and dinner menus tailored to growing children, teens, and elders.",
                    "sw": "Nutritional Architects: Balanced Family Meal Planning"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master of Nutrition",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u8-m2",
                  "subStrandId": "substrand-g6-agri-u8",
                  "order": 2,
                  "title": {
                    "en": "Budget Savvy Shoppers: Market Economics & Waste Prevention",
                    "sw": "Budget Savvy Shoppers: Market Economics & Waste Prevention"
                  },
                  "description": {
                    "en": "Navigate open-air wholesale markets with Mama Mboga to draft seasonal shopping lists, compare bulk prices, and preserve kitchen ingredients.",
                    "sw": "Budget Savvy Shoppers: Market Economics & Waste Prevention"
                  },
                  "storyContext": {
                    "en": "Navigate open-air wholesale markets with Mama Mboga to draft seasonal shopping lists, compare bulk prices, and preserve kitchen ingredients.",
                    "sw": "Budget Savvy Shoppers: Market Economics & Waste Prevention"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Smart Shopper",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-agri-u9",
              "strandId": "strand-g6-agri-nutrition-hygiene",
              "code": "strand-g6-agri-nutrition-hygiene-SS2",
              "title": {},
              "description": {
                "en": "Master essential cooking methods (boiling, steaming, roasting, stewing, baking) and prepare iconic indigenous Kenyan dishes such as Githeri, Mukimo, Muthokoi, Matoke, Ugali, Omena, and fermented Uji.",
                "sw": "Master essential cooking methods (boiling, steaming, roasting, stewing, baking) and prepare iconic indigenous Kenyan dishes such as Githeri, Mukimo, Muthokoi, Matoke, Ugali, Omena, and fermented Uji."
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
                  "id": "mission-g6-agri-u9-m1",
                  "subStrandId": "substrand-g6-agri-u9",
                  "order": 1,
                  "title": {
                    "en": "Culinary Chemistry: Traditional Cooking Techniques",
                    "sw": "Culinary Chemistry: Traditional Cooking Techniques"
                  },
                  "description": {
                    "en": "Master boiling, steaming, roasting, and stewing with Chef Wanyonyi, measuring nutrient retention and perfecting flame temperatures.",
                    "sw": "Culinary Chemistry: Traditional Cooking Techniques"
                  },
                  "storyContext": {
                    "en": "Master boiling, steaming, roasting, and stewing with Chef Wanyonyi, measuring nutrient retention and perfecting flame temperatures.",
                    "sw": "Culinary Chemistry: Traditional Cooking Techniques"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Master Chef",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u9-m2",
                  "subStrandId": "substrand-g6-agri-u9",
                  "order": 2,
                  "title": {
                    "en": "Heritage Feasts: Traditional Kenyan Dishes",
                    "sw": "Heritage Feasts: Traditional Kenyan Dishes"
                  },
                  "description": {
                    "en": "Enter the heritage kitchen with Grandmother Nyokabi to prepare authentic Mukimo, Muthokoi, Matoke, brown Ugali, and stewed Omena.",
                    "sw": "Heritage Feasts: Traditional Kenyan Dishes"
                  },
                  "storyContext": {
                    "en": "Enter the heritage kitchen with Grandmother Nyokabi to prepare authentic Mukimo, Muthokoi, Matoke, brown Ugali, and stewed Omena.",
                    "sw": "Heritage Feasts: Traditional Kenyan Dishes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Heritage Chef",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-agri-u10",
              "strandId": "strand-g6-agri-nutrition-hygiene",
              "code": "strand-g6-agri-nutrition-hygiene-SS3",
              "title": {},
              "description": {
                "en": "Practice high standards of kitchen sanitation, correct waste sorting and composting, accident prevention (burns, scalds, cuts), and respectful traditional and modern table manners.",
                "sw": "Practice high standards of kitchen sanitation, correct waste sorting and composting, accident prevention (burns, scalds, cuts), and respectful traditional and modern table manners."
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
                  "id": "mission-g6-agri-u10-m1",
                  "subStrandId": "substrand-g6-agri-u10",
                  "order": 1,
                  "title": {
                    "en": "Kitchen Guardians: Hygiene, Sanitation & Waste",
                    "sw": "Kitchen Guardians: Hygiene, Sanitation & Waste"
                  },
                  "description": {
                    "en": "Enforce professional food handler standards with Health Officer Onyango: master three-basin dishwashing, elevated racks, and compost sorting.",
                    "sw": "Kitchen Guardians: Hygiene, Sanitation & Waste"
                  },
                  "storyContext": {
                    "en": "Enforce professional food handler standards with Health Officer Onyango: master three-basin dishwashing, elevated racks, and compost sorting.",
                    "sw": "Kitchen Guardians: Hygiene, Sanitation & Waste"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Kitchen Guardian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-agri-u10-m2",
                  "subStrandId": "substrand-g6-agri-u10",
                  "order": 2,
                  "title": {
                    "en": "Table Diplomats: Safety, First Aid & Table Etiquette",
                    "sw": "Table Diplomats: Safety, First Aid & Table Etiquette"
                  },
                  "description": {
                    "en": "Master kitchen accident prevention, extinguish oil fires, administer burn first aid, and showcase courteous dining table etiquette.",
                    "sw": "Table Diplomats: Safety, First Aid & Table Etiquette"
                  },
                  "storyContext": {
                    "en": "Master kitchen accident prevention, extinguish oil fires, administer burn first aid, and showcase courteous dining table etiquette.",
                    "sw": "Table Diplomats: Safety, First Aid & Table Etiquette"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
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
                  "badgeUnlockId": "Etiquette Ambassador",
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
      "id": "la-social-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-SOCI",
      "title": {
        "en": "Social Studies",
        "sw": "Masomo ya Jamii"
      },
      "description": {
        "en": "Eastern Africa physical geography, historical migrations and communities, regional economic integration (EAC), mining, agriculture, governance, and civic rights.",
        "sw": "Mtaala wa Masomo ya Jamii kwa Grade 6"
      },
      "icon": "Compass",
      "color": "#ec4899",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 6,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-soc-environment",
          "subjectId": "la-social-g6",
          "code": "SOC-G6-STR-01",
          "title": {
            "en": "Natural and Built Environments of Eastern Africa",
            "sw": "Mazingira Asilia na Yaliyojengwa ya Afrika Mashariki"
          },
          "description": {
            "en": "Map reading skills, position and size of Eastern African countries, major physical features, drainage systems, climatic regions, and environmental conservation.",
            "sw": "Mazingira Asilia na Yaliyojengwa ya Afrika Mashariki"
          },
          "icon": "compass",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-soc-u1",
              "strandId": "strand-g6-soc-environment",
              "code": "SOC-G6-STR-01-SS1",
              "title": {
                "en": "Physical Environment, Map Reading & Position of Eastern Africa",
                "sw": "Physical Environment, Map Reading & Position of Eastern Africa"
              },
              "description": {
                "en": "Locating Eastern Africa on the world map using latitudes and longitudes, identifying member countries (Kenya, Uganda, Tanzania, Rwanda, Burundi, South Sudan, Ethiopia, Somalia, Djibouti, Eritrea, Sudan), calculating distances using linear scale, and interpreting topographical symbols.",
                "sw": "Locating Eastern Africa on the world map using latitudes and longitudes, identifying member countries (Kenya, Uganda, Tanzania, Rwanda, Burundi, South Sudan, Ethiopia, Somalia, Djibouti, Eritrea, Sudan), calculating distances using linear scale, and interpreting topographical symbols."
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
                  "id": "mission-g6-soc-u1-m1",
                  "subStrandId": "substrand-g6-soc-u1",
                  "order": 1,
                  "title": {
                    "en": "Mission 41: Coordinates of the Horn – Eastern African Map Expedition",
                    "sw": "Mission 41: Coordinates of the Horn – Eastern African Map Expedition"
                  },
                  "description": {
                    "en": "Master the latitudes, longitudes, boundaries, capitals, and landlocked nations across Eastern Africa.",
                    "sw": "Mission 41: Coordinates of the Horn – Eastern African Map Expedition"
                  },
                  "storyContext": {
                    "en": "Master the latitudes, longitudes, boundaries, capitals, and landlocked nations across Eastern Africa.",
                    "sw": "Mission 41: Coordinates of the Horn – Eastern African Map Expedition"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-cartographer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u1-m2",
                  "subStrandId": "substrand-g6-soc-u1",
                  "order": 2,
                  "title": {
                    "en": "Mission 42: Scale & Contours – Master Navigator Challenge",
                    "sw": "Mission 42: Scale & Contours – Master Navigator Challenge"
                  },
                  "description": {
                    "en": "Calculate real-world ground distances, calculate bearings, and decode topographical symbols like a seasoned surveyor.",
                    "sw": "Mission 42: Scale & Contours – Master Navigator Challenge"
                  },
                  "storyContext": {
                    "en": "Calculate real-world ground distances, calculate bearings, and decode topographical symbols like a seasoned surveyor.",
                    "sw": "Mission 42: Scale & Contours – Master Navigator Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-soc-u2",
              "strandId": "strand-g6-soc-environment",
              "code": "SOC-G6-STR-01-SS2",
              "title": {
                "en": "Physical Features, Relief & Drainage Systems of Eastern Africa",
                "sw": "Physical Features, Relief & Drainage Systems of Eastern Africa"
              },
              "description": {
                "en": "Examining the Great Rift Valley, fold and block mountains, volcanic features (Mt. Kilimanjaro, Mt. Kenya, Ruwenzori), major lakes (Victoria, Tanganyika, Turkana, Naivasha), river basins (Nile, Tana, Athi-Galana, Pangani), and their socio-economic benefits.",
                "sw": "Examining the Great Rift Valley, fold and block mountains, volcanic features (Mt. Kilimanjaro, Mt. Kenya, Ruwenzori), major lakes (Victoria, Tanganyika, Turkana, Naivasha), river basins (Nile, Tana, Athi-Galana, Pangani), and their socio-economic benefits."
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
                  "id": "mission-g6-soc-u2-m1",
                  "subStrandId": "substrand-g6-soc-u2",
                  "order": 1,
                  "title": {
                    "en": "Mission 43: Great Rift & Mountain Giants – Relief Explorer",
                    "sw": "Mission 43: Great Rift & Mountain Giants – Relief Explorer"
                  },
                  "description": {
                    "en": "Trace the Eastern and Western Rift Valleys, volcanic summits, and horst peaks from Kilimanjaro to Ruwenzori.",
                    "sw": "Mission 43: Great Rift & Mountain Giants – Relief Explorer"
                  },
                  "storyContext": {
                    "en": "Trace the Eastern and Western Rift Valleys, volcanic summits, and horst peaks from Kilimanjaro to Ruwenzori.",
                    "sw": "Mission 43: Great Rift & Mountain Giants – Relief Explorer"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-rift-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u2-m2",
                  "subStrandId": "substrand-g6-soc-u2",
                  "order": 2,
                  "title": {
                    "en": "Mission 44: Waters of the Nile & Great Lakes – Drainage Voyager",
                    "sw": "Mission 44: Waters of the Nile & Great Lakes – Drainage Voyager"
                  },
                  "description": {
                    "en": "Navigate the massive waters of Lake Victoria, Tanganyika, the Nile River basin, and Kenyan hydroelectric cascades.",
                    "sw": "Mission 44: Waters of the Nile & Great Lakes – Drainage Voyager"
                  },
                  "storyContext": {
                    "en": "Navigate the massive waters of Lake Victoria, Tanganyika, the Nile River basin, and Kenyan hydroelectric cascades.",
                    "sw": "Mission 44: Waters of the Nile & Great Lakes – Drainage Voyager"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-drainage-voyager",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-soc-u3",
              "strandId": "strand-g6-soc-environment",
              "code": "SOC-G6-STR-01-SS3",
              "title": {
                "en": "Weather Elements, Climatic Regions & Climate Change in Eastern Africa",
                "sw": "Weather Elements, Climatic Regions & Climate Change in Eastern Africa"
              },
              "description": {
                "en": "Investigating factors influencing climate in Eastern Africa (altitude, latitude, distance from sea, prevailing winds, ocean currents, relief); mapping major climatic regions (modified equatorial, tropical continental, semi-desert, desert, montane); analyzing climate change impacts (droughts, erratic rains, floods); and community climate mitigation strategies.",
                "sw": "Investigating factors influencing climate in Eastern Africa (altitude, latitude, distance from sea, prevailing winds, ocean currents, relief); mapping major climatic regions (modified equatorial, tropical continental, semi-desert, desert, montane); analyzing climate change impacts (droughts, erratic rains, floods); and community climate mitigation strategies."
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
                  "id": "mission-g6-soc-u3-m1",
                  "subStrandId": "substrand-g6-soc-u3",
                  "order": 1,
                  "title": {
                    "en": "Mission 45: Climate Detectives – Zones & Factors of Eastern Africa",
                    "sw": "Mission 45: Climate Detectives – Zones & Factors of Eastern Africa"
                  },
                  "description": {
                    "en": "Investigate how altitude, lake basins, and ocean winds shape equatorial, savannah, and desert microclimates.",
                    "sw": "Mission 45: Climate Detectives – Zones & Factors of Eastern Africa"
                  },
                  "storyContext": {
                    "en": "Investigate how altitude, lake basins, and ocean winds shape equatorial, savannah, and desert microclimates.",
                    "sw": "Mission 45: Climate Detectives – Zones & Factors of Eastern Africa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-meteorologist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u3-m2",
                  "subStrandId": "substrand-g6-soc-u3",
                  "order": 2,
                  "title": {
                    "en": "Mission 46: Climate Action Heroes – Mitigation & Resilience",
                    "sw": "Mission 46: Climate Action Heroes – Mitigation & Resilience"
                  },
                  "description": {
                    "en": "Tackle the realities of global warming, flash floods, pastoral drought resilience, and green renewable energy.",
                    "sw": "Mission 46: Climate Action Heroes – Mitigation & Resilience"
                  },
                  "storyContext": {
                    "en": "Tackle the realities of global warming, flash floods, pastoral drought resilience, and green renewable energy.",
                    "sw": "Mission 46: Climate Action Heroes – Mitigation & Resilience"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-climate-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-soc-u4",
              "strandId": "strand-g6-soc-environment",
              "code": "SOC-G6-STR-01-SS4",
              "title": {
                "en": "Vegetation Zones, Forest Conservation & Wildlife Habitats",
                "sw": "Vegetation Zones, Forest Conservation & Wildlife Habitats"
              },
              "description": {
                "en": "Examining natural vegetation zones across Eastern Africa (tropical rainforests, savannah grasslands and woodlands, semi-desert scrub, montane forests, mangrove coastal swamps); exploring adaptations of plants to arid environments; identifying causes and impacts of deforestation; and evaluating government and community conservation measures.",
                "sw": "Examining natural vegetation zones across Eastern Africa (tropical rainforests, savannah grasslands and woodlands, semi-desert scrub, montane forests, mangrove coastal swamps); exploring adaptations of plants to arid environments; identifying causes and impacts of deforestation; and evaluating government and community conservation measures."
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
                  "id": "mission-g6-soc-u4-m1",
                  "subStrandId": "substrand-g6-soc-u4",
                  "order": 1,
                  "title": {
                    "en": "Mission 47: Canopy to Coast – Vegetation Biomes of Eastern Africa",
                    "sw": "Mission 47: Canopy to Coast – Vegetation Biomes of Eastern Africa"
                  },
                  "description": {
                    "en": "Explore the layers of Kakamega rainforest, the open acacia savannahs, arid desert scrub, and Lamu mangroves.",
                    "sw": "Mission 47: Canopy to Coast – Vegetation Biomes of Eastern Africa"
                  },
                  "storyContext": {
                    "en": "Explore the layers of Kakamega rainforest, the open acacia savannahs, arid desert scrub, and Lamu mangroves.",
                    "sw": "Mission 47: Canopy to Coast – Vegetation Biomes of Eastern Africa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-botanist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u4-m2",
                  "subStrandId": "substrand-g6-soc-u4",
                  "order": 2,
                  "title": {
                    "en": "Mission 48: Forest Guardians – Water Towers & Habitat Protectors",
                    "sw": "Mission 48: Forest Guardians – Water Towers & Habitat Protectors"
                  },
                  "description": {
                    "en": "Champion the legacy of Wangari Maathai, agroforestry on Kenyan farms, and community forest associations.",
                    "sw": "Mission 48: Forest Guardians – Water Towers & Habitat Protectors"
                  },
                  "storyContext": {
                    "en": "Champion the legacy of Wangari Maathai, agroforestry on Kenyan farms, and community forest associations.",
                    "sw": "Mission 48: Forest Guardians – Water Towers & Habitat Protectors"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-forest-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-soc-people-culture",
          "subjectId": "la-social-g6",
          "code": "SOC-G6-STR-02",
          "title": {
            "en": "People, Population and Cultural Heritage",
            "sw": "Watu, Idadi ya Watu na Urithi wa Kitamaduni"
          },
          "description": {
            "en": "Language groups of Eastern Africa, historical migration routes, population distribution and factors, age sets, clans, and preservation of cultural heritage.",
            "sw": "Watu, Idadi ya Watu na Urithi wa Kitamaduni"
          },
          "icon": "users",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-soc-u5",
              "strandId": "strand-g6-soc-people-culture",
              "code": "SOC-G6-STR-02-SS1",
              "title": {
                "en": "Language Groups, Historical Migrations & Population in Eastern Africa",
                "sw": "Language Groups, Historical Migrations & Population in Eastern Africa"
              },
              "description": {
                "en": "Tracing historical origins, routes, and reasons for migration of major language groups (Bantu from Congo basin, Nilotes from Bahr-el-Ghazal, Cushites from Horn of Africa, Semites from Arabian peninsula); examining interaction and assimilation; analyzing factors influencing population distribution and high/low density zones across Eastern Africa.",
                "sw": "Tracing historical origins, routes, and reasons for migration of major language groups (Bantu from Congo basin, Nilotes from Bahr-el-Ghazal, Cushites from Horn of Africa, Semites from Arabian peninsula); examining interaction and assimilation; analyzing factors influencing population distribution and high/low density zones across Eastern Africa."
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
                  "id": "mission-g6-soc-u5-m1",
                  "subStrandId": "substrand-g6-soc-u5",
                  "order": 1,
                  "title": {
                    "en": "Mission 49: Migration Pathways – Language Groups of Eastern Africa",
                    "sw": "Mission 49: Migration Pathways – Language Groups of Eastern Africa"
                  },
                  "description": {
                    "en": "Trace the epic historical journeys of Bantu, Nilotes, Cushites, and Semites into Eastern Africa.",
                    "sw": "Mission 49: Migration Pathways – Language Groups of Eastern Africa"
                  },
                  "storyContext": {
                    "en": "Trace the epic historical journeys of Bantu, Nilotes, Cushites, and Semites into Eastern Africa.",
                    "sw": "Mission 49: Migration Pathways – Language Groups of Eastern Africa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-historian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u5-m2",
                  "subStrandId": "substrand-g6-soc-u5",
                  "order": 2,
                  "title": {
                    "en": "Mission 50: People & Plains – Demographics & Urban Centers",
                    "sw": "Mission 50: People & Plains – Demographics & Urban Centers"
                  },
                  "description": {
                    "en": "Map high density fertile highlands, bustling urban corridors, and pastoral ASAL landscapes.",
                    "sw": "Mission 50: People & Plains – Demographics & Urban Centers"
                  },
                  "storyContext": {
                    "en": "Map high density fertile highlands, bustling urban corridors, and pastoral ASAL landscapes.",
                    "sw": "Mission 50: People & Plains – Demographics & Urban Centers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-demographer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-soc-u6",
              "strandId": "strand-g6-soc-people-culture",
              "code": "SOC-G6-STR-02-SS2",
              "title": {
                "en": "Cultural Heritage, Social Systems, Age Sets & Indigenous Ceremonies",
                "sw": "Cultural Heritage, Social Systems, Age Sets & Indigenous Ceremonies"
              },
              "description": {
                "en": "Exploring traditional African social structures (extended family, clans, age groups, councils of elders like Njuri Ncheke, Kiama, and Orkoiyot); examining indigenous education and apprenticeship; appreciating cultural artefacts, music, and ceremonies (rites of passage, harvest thanksgiving); and promoting modern cultural preservation.",
                "sw": "Exploring traditional African social structures (extended family, clans, age groups, councils of elders like Njuri Ncheke, Kiama, and Orkoiyot); examining indigenous education and apprenticeship; appreciating cultural artefacts, music, and ceremonies (rites of passage, harvest thanksgiving); and promoting modern cultural preservation."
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
                  "id": "mission-g6-soc-u6-m1",
                  "subStrandId": "substrand-g6-soc-u6",
                  "order": 1,
                  "title": {
                    "en": "Mission 51: Council of Elders – Traditional African Governance",
                    "sw": "Mission 51: Council of Elders – Traditional African Governance"
                  },
                  "description": {
                    "en": "Discover the wisdom of the Njuri Ncheke, Kiama, Orkoiyot, and the bravery of Maasai Morans.",
                    "sw": "Mission 51: Council of Elders – Traditional African Governance"
                  },
                  "storyContext": {
                    "en": "Discover the wisdom of the Njuri Ncheke, Kiama, Orkoiyot, and the bravery of Maasai Morans.",
                    "sw": "Mission 51: Council of Elders – Traditional African Governance"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-elder-wisdom",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u6-m2",
                  "subStrandId": "substrand-g6-soc-u6",
                  "order": 2,
                  "title": {
                    "en": "Mission 52: Sacred Kayas & Lyres – Living Cultural Heritage",
                    "sw": "Mission 52: Sacred Kayas & Lyres – Living Cultural Heritage"
                  },
                  "description": {
                    "en": "Celebrate indigenous oral education, Mijikenda sacred Kayas, Nyatiti lyres, and Kenyan cultural unity.",
                    "sw": "Mission 52: Sacred Kayas & Lyres – Living Cultural Heritage"
                  },
                  "storyContext": {
                    "en": "Celebrate indigenous oral education, Mijikenda sacred Kayas, Nyatiti lyres, and Kenyan cultural unity.",
                    "sw": "Mission 52: Sacred Kayas & Lyres – Living Cultural Heritage"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-heritage-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-soc-resources",
          "subjectId": "la-social-g6",
          "code": "SOC-G6-STR-03",
          "title": {
            "en": "Resources and Economic Activities in Eastern Africa",
            "sw": "Rasilimali na Shughuli za Kiuchumi za Afrika Mashariki"
          },
          "description": {
            "en": "Cash crop farming, livestock production, mining, forestry, wildlife and tourism, fisheries, transport, communication, and regional trade (EAC).",
            "sw": "Rasilimali na Shughuli za Kiuchumi za Afrika Mashariki"
          },
          "icon": "briefcase",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-soc-u7",
              "strandId": "strand-g6-soc-resources",
              "code": "SOC-G6-STR-03-SS1",
              "title": {
                "en": "Agriculture, Cash Crops, Dairy Farming & Pastoralism in Eastern Africa",
                "sw": "Agriculture, Cash Crops, Dairy Farming & Pastoralism in Eastern Africa"
              },
              "description": {
                "en": "Investigating major cash crops (tea, coffee, sugarcane, pyrethrum, cloves in Zanzibar, cut flowers in Naivasha); exploring livestock systems (commercial dairy farming, beef ranching, nomadic pastoralism); analyzing modern agricultural challenges (climate variability, pests, market fluctuations); and evaluating government interventions.",
                "sw": "Investigating major cash crops (tea, coffee, sugarcane, pyrethrum, cloves in Zanzibar, cut flowers in Naivasha); exploring livestock systems (commercial dairy farming, beef ranching, nomadic pastoralism); analyzing modern agricultural challenges (climate variability, pests, market fluctuations); and evaluating government interventions."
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
                  "id": "mission-g6-soc-u7-m1",
                  "subStrandId": "substrand-g6-soc-u7",
                  "order": 1,
                  "title": {
                    "en": "Mission 53: Harvest of the Highlands – Cash Crop Champions",
                    "sw": "Mission 53: Harvest of the Highlands – Cash Crop Champions"
                  },
                  "description": {
                    "en": "Explore green tea estates in Kericho, Arabica coffee in Nyeri, Naivasha roses, and Zanzibar cloves.",
                    "sw": "Mission 53: Harvest of the Highlands – Cash Crop Champions"
                  },
                  "storyContext": {
                    "en": "Explore green tea estates in Kericho, Arabica coffee in Nyeri, Naivasha roses, and Zanzibar cloves.",
                    "sw": "Mission 53: Harvest of the Highlands – Cash Crop Champions"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-agri-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u7-m2",
                  "subStrandId": "substrand-g6-soc-u7",
                  "order": 2,
                  "title": {
                    "en": "Mission 54: Herds of the Savanna – Dairy & Livestock Masters",
                    "sw": "Mission 54: Herds of the Savanna – Dairy & Livestock Masters"
                  },
                  "description": {
                    "en": "Master high-yielding dairy zero-grazing, Boran beef ranching, and pastoral camel resilience in ASALs.",
                    "sw": "Mission 54: Herds of the Savanna – Dairy & Livestock Masters"
                  },
                  "storyContext": {
                    "en": "Master high-yielding dairy zero-grazing, Boran beef ranching, and pastoral camel resilience in ASALs.",
                    "sw": "Mission 54: Herds of the Savanna – Dairy & Livestock Masters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-livestock-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-soc-u8",
              "strandId": "strand-g6-soc-resources",
              "code": "SOC-G6-STR-03-SS2",
              "title": {
                "en": "Mining, Forestry, Fisheries, Transport & EAC Regional Trade",
                "sw": "Mining, Forestry, Fisheries, Transport & EAC Regional Trade"
              },
              "description": {
                "en": "Examining key mineral resources (soda ash at Magadi, limestone at Bamburi/Athi River, titanium at Kwale, fluorspar in Kerio Valley, gold in western Kenya/Tanzania); forestry and timber; marine and inland fisheries (Lake Victoria, Indian Ocean); transport networks (SGR, ports of Mombasa and Lamu, northern corridor); and regional trade cooperation under the East African Community (EAC).",
                "sw": "Examining key mineral resources (soda ash at Magadi, limestone at Bamburi/Athi River, titanium at Kwale, fluorspar in Kerio Valley, gold in western Kenya/Tanzania); forestry and timber; marine and inland fisheries (Lake Victoria, Indian Ocean); transport networks (SGR, ports of Mombasa and Lamu, northern corridor); and regional trade cooperation under the East African Community (EAC)."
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
                  "id": "mission-g6-soc-u8-m1",
                  "subStrandId": "substrand-g6-soc-u8",
                  "order": 1,
                  "title": {
                    "en": "Mission 55: Wealth of the Earth – Mines, Timber & Deep Seas",
                    "sw": "Mission 55: Wealth of the Earth – Mines, Timber & Deep Seas"
                  },
                  "description": {
                    "en": "Track Magadi soda ash, Kwale titanium, Lake Victoria tilapia, and coastal deep-sea fisheries.",
                    "sw": "Mission 55: Wealth of the Earth – Mines, Timber & Deep Seas"
                  },
                  "storyContext": {
                    "en": "Track Magadi soda ash, Kwale titanium, Lake Victoria tilapia, and coastal deep-sea fisheries.",
                    "sw": "Mission 55: Wealth of the Earth – Mines, Timber & Deep Seas"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-resource-magnate",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u8-m2",
                  "subStrandId": "substrand-g6-soc-u8",
                  "order": 2,
                  "title": {
                    "en": "Mission 56: SGR Express & EAC Horizons – Regional Trade Architects",
                    "sw": "Mission 56: SGR Express & EAC Horizons – Regional Trade Architects"
                  },
                  "description": {
                    "en": "Ride the Standard Gauge Railway, navigate the Northern Corridor, and build the 8-nation East African Community.",
                    "sw": "Mission 56: SGR Express & EAC Horizons – Regional Trade Architects"
                  },
                  "storyContext": {
                    "en": "Ride the Standard Gauge Railway, navigate the Northern Corridor, and build the 8-nation East African Community.",
                    "sw": "Mission 56: SGR Express & EAC Horizons – Regional Trade Architects"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-trade-architect",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-soc-citizenship",
          "subjectId": "la-social-g6",
          "code": "SOC-G6-STR-04",
          "title": {
            "en": "Governance, Citizenship and Regional Cooperation",
            "sw": "Uongozi, Uraia na Ushirikiano wa Kikanda"
          },
          "description": {
            "en": "Traditional leaders, colonial resistance, the struggle for independence, Kenyan constitutional democracy, electoral processes, and East African Community organs.",
            "sw": "Uongozi, Uraia na Ushirikiano wa Kikanda"
          },
          "icon": "scale",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-soc-u9",
              "strandId": "strand-g6-soc-citizenship",
              "code": "SOC-G6-STR-04-SS1",
              "title": {
                "en": "Traditional Leadership, Early Contacts & The Struggle for Independence",
                "sw": "Traditional Leadership, Early Contacts & The Struggle for Independence"
              },
              "description": {
                "en": "Analyzing early Indian Ocean contacts (Arab traders, Portuguese, Christian missionaries); examining heroic indigenous resistance against British colonial occupation led by Mekatilili wa Menza, Koitalel arap Samoei, Waiyaki wa Hinga, and Kabaka Mwanga; tracing the rise of early political associations (EAA, KAU), the Mau Mau liberation struggle, Kapenguria Six, and achievement of independence on 12 December 1963.",
                "sw": "Analyzing early Indian Ocean contacts (Arab traders, Portuguese, Christian missionaries); examining heroic indigenous resistance against British colonial occupation led by Mekatilili wa Menza, Koitalel arap Samoei, Waiyaki wa Hinga, and Kabaka Mwanga; tracing the rise of early political associations (EAA, KAU), the Mau Mau liberation struggle, Kapenguria Six, and achievement of independence on 12 December 1963."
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
                  "id": "mission-g6-soc-u9-m1",
                  "subStrandId": "substrand-g6-soc-u9",
                  "order": 1,
                  "title": {
                    "en": "Mission 57: Spearheads of Freedom – Heroic African Resistance",
                    "sw": "Mission 57: Spearheads of Freedom – Heroic African Resistance"
                  },
                  "description": {
                    "en": "Relive the bravery of Mekatilili wa Menza, Orkoiyot Koitalel arap Samoei, and Waiyaki wa Hinga.",
                    "sw": "Mission 57: Spearheads of Freedom – Heroic African Resistance"
                  },
                  "storyContext": {
                    "en": "Relive the bravery of Mekatilili wa Menza, Orkoiyot Koitalel arap Samoei, and Waiyaki wa Hinga.",
                    "sw": "Mission 57: Spearheads of Freedom – Heroic African Resistance"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-freedom-fighter",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u9-m2",
                  "subStrandId": "substrand-g6-soc-u9",
                  "order": 2,
                  "title": {
                    "en": "Mission 58: Road to Uhuru – Mau Mau, Kapenguria Six & Jamhuri",
                    "sw": "Mission 58: Road to Uhuru – Mau Mau, Kapenguria Six & Jamhuri"
                  },
                  "description": {
                    "en": "Follow Dedan Kimathi through the Aberdare forests to the Kapenguria trial and Jamhuri Day 1963.",
                    "sw": "Mission 58: Road to Uhuru – Mau Mau, Kapenguria Six & Jamhuri"
                  },
                  "storyContext": {
                    "en": "Follow Dedan Kimathi through the Aberdare forests to the Kapenguria trial and Jamhuri Day 1963.",
                    "sw": "Mission 58: Road to Uhuru – Mau Mau, Kapenguria Six & Jamhuri"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-uhuru-patriot",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-soc-u10",
              "strandId": "strand-g6-soc-citizenship",
              "code": "SOC-G6-STR-04-SS2",
              "title": {
                "en": "Citizenship, Democracy, Kenya Government & National Cohesion",
                "sw": "Citizenship, Democracy, Kenya Government & National Cohesion"
              },
              "description": {
                "en": "Exploring citizenship duties and fundamental human rights under Chapter Four (Bill of Rights) of the Constitution of Kenya 2010; understanding the democratic electoral system administered by the IEBC; examining the composition and functions of the Three Arms of Government (Executive, Legislature, Judiciary); analyzing the devolved system of 47 county governments; and promoting national cohesion and patriotism.",
                "sw": "Exploring citizenship duties and fundamental human rights under Chapter Four (Bill of Rights) of the Constitution of Kenya 2010; understanding the democratic electoral system administered by the IEBC; examining the composition and functions of the Three Arms of Government (Executive, Legislature, Judiciary); analyzing the devolved system of 47 county governments; and promoting national cohesion and patriotism."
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
                  "id": "mission-g6-soc-u10-m1",
                  "subStrandId": "substrand-g6-soc-u10",
                  "order": 1,
                  "title": {
                    "en": "Mission 59: Bill of Rights & Ballot Box – Constitutional Democracy",
                    "sw": "Mission 59: Bill of Rights & Ballot Box – Constitutional Democracy"
                  },
                  "description": {
                    "en": "Master your fundamental rights under Chapter 4, voter responsibilities, and secret ballot elections.",
                    "sw": "Mission 59: Bill of Rights & Ballot Box – Constitutional Democracy"
                  },
                  "storyContext": {
                    "en": "Master your fundamental rights under Chapter 4, voter responsibilities, and secret ballot elections.",
                    "sw": "Mission 59: Bill of Rights & Ballot Box – Constitutional Democracy"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-civic-leader",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-soc-u10-m2",
                  "subStrandId": "substrand-g6-soc-u10",
                  "order": 2,
                  "title": {
                    "en": "Mission 60: Three Arms & 47 Counties – Devolution & Unity",
                    "sw": "Mission 60: Three Arms & 47 Counties – Devolution & Unity"
                  },
                  "description": {
                    "en": "Explore the Executive, Parliament, the Judiciary, 47 County Governments, and the symbols of Kenyan unity.",
                    "sw": "Mission 60: Three Arms & 47 Counties – Devolution & Unity"
                  },
                  "storyContext": {
                    "en": "Explore the Executive, Parliament, the Judiciary, 47 County Governments, and the symbols of Kenyan unity.",
                    "sw": "Mission 60: Three Arms & 47 Counties – Devolution & Unity"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-soc-grand-patriot",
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
      "id": "la-creative-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-CREA",
      "title": {
        "en": "Creative Arts and Sports",
        "sw": "Sanaa za Ubunifu na Michezo"
      },
      "description": {
        "en": "Visual arts, indigenous crafts, traditional Kenyan and Eastern African music, folk dance choreography, track and field athletics, ball games, gymnastics, and sports health.",
        "sw": "Mtaala wa Sanaa za Ubunifu na Michezo kwa Grade 6"
      },
      "icon": "Palette",
      "color": "#8b5cf6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 7,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-ca-art",
          "subjectId": "la-creative-g6",
          "code": "CA-G6-STR-01",
          "title": {
            "en": "Art and Craft",
            "sw": "Sanaa na Ufundi"
          },
          "description": {
            "en": "Advanced drawing, two-point perspective, tonal modeling, painting, colour schemes, printmaking, clay ceramics, sculpture, puppetry, and indigenous African crafts.",
            "sw": "Sanaa na Ufundi"
          },
          "icon": "palette",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ca-u1",
              "strandId": "strand-g6-ca-art",
              "code": "CA-G6-STR-01-SS1",
              "title": {
                "en": "Drawing, Linear Perspective, Proportion & Cross-Hatching",
                "sw": "Drawing, Linear Perspective, Proportion & Cross-Hatching"
              },
              "description": {
                "en": "Exploring two-point linear perspective (horizon line, vanishing points); applying tonal shading techniques (cross-hatching, stippling, smudging); observing natural proportion; and composing balanced still-life drawings of organic and geometric objects.",
                "sw": "Exploring two-point linear perspective (horizon line, vanishing points); applying tonal shading techniques (cross-hatching, stippling, smudging); observing natural proportion; and composing balanced still-life drawings of organic and geometric objects."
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
                  "id": "mission-g6-ca-u1-m1",
                  "subStrandId": "substrand-g6-ca-u1",
                  "order": 1,
                  "title": {
                    "en": "Mission 39: Two-Point Illusion – Vanishing Point Architects",
                    "sw": "Mission 39: Two-Point Illusion – Vanishing Point Architects"
                  },
                  "description": {
                    "en": "Master the horizon line, vanishing points, and construct lifelike 3D structures on paper.",
                    "sw": "Mission 39: Two-Point Illusion – Vanishing Point Architects"
                  },
                  "storyContext": {
                    "en": "Master the horizon line, vanishing points, and construct lifelike 3D structures on paper.",
                    "sw": "Mission 39: Two-Point Illusion – Vanishing Point Architects"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-perspective-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u1-m2",
                  "subStrandId": "substrand-g6-ca-u1",
                  "order": 2,
                  "title": {
                    "en": "Mission 40: Shades & Shadows – Master Tonal Draughtsman",
                    "sw": "Mission 40: Shades & Shadows – Master Tonal Draughtsman"
                  },
                  "description": {
                    "en": "Master cross-hatching, stippling dots, core shadows, and compose a balanced still-life artwork.",
                    "sw": "Mission 40: Shades & Shadows – Master Tonal Draughtsman"
                  },
                  "storyContext": {
                    "en": "Master cross-hatching, stippling dots, core shadows, and compose a balanced still-life artwork.",
                    "sw": "Mission 40: Shades & Shadows – Master Tonal Draughtsman"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-tonal-artist",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u2",
              "strandId": "strand-g6-ca-art",
              "code": "CA-G6-STR-01-SS2",
              "title": {
                "en": "Painting, Colour Harmony, Monoprinting & Graphic Design",
                "sw": "Painting, Colour Harmony, Monoprinting & Graphic Design"
              },
              "description": {
                "en": "Exploring colour wheels (primary, secondary, tertiary); applying complementary and analogous colour schemes; creating tints and shades; executing monoprinting and stencil relief prints; and designing informative public awareness posters using creative lettering.",
                "sw": "Exploring colour wheels (primary, secondary, tertiary); applying complementary and analogous colour schemes; creating tints and shades; executing monoprinting and stencil relief prints; and designing informative public awareness posters using creative lettering."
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
                  "id": "mission-g6-ca-u2-m1",
                  "subStrandId": "substrand-g6-ca-u2",
                  "order": 1,
                  "title": {
                    "en": "Mission 41: Color Alchemist – Wheels, Schemes & Harmonies",
                    "sw": "Mission 41: Color Alchemist – Wheels, Schemes & Harmonies"
                  },
                  "description": {
                    "en": "Mix primary, secondary, and tertiary hues; compose complementary contrasts and soothing monochromatic tints.",
                    "sw": "Mission 41: Color Alchemist – Wheels, Schemes & Harmonies"
                  },
                  "storyContext": {
                    "en": "Mix primary, secondary, and tertiary hues; compose complementary contrasts and soothing monochromatic tints.",
                    "sw": "Mission 41: Color Alchemist – Wheels, Schemes & Harmonies"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-color-alchemist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u2-m2",
                  "subStrandId": "substrand-g6-ca-u2",
                  "order": 2,
                  "title": {
                    "en": "Mission 42: Press & Poster – Printmaking & Graphic Messaging",
                    "sw": "Mission 42: Press & Poster – Printmaking & Graphic Messaging"
                  },
                  "description": {
                    "en": "Create expressive monoprints, cut stencils, and design bold advocacy posters with impactful lettering.",
                    "sw": "Mission 42: Press & Poster – Printmaking & Graphic Messaging"
                  },
                  "storyContext": {
                    "en": "Create expressive monoprints, cut stencils, and design bold advocacy posters with impactful lettering.",
                    "sw": "Mission 42: Press & Poster – Printmaking & Graphic Messaging"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-graphic-designer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u3",
              "strandId": "strand-g6-ca-art",
              "code": "CA-G6-STR-01-SS3",
              "title": {
                "en": "Clay Modeling, Pinch/Coil/Slab Ceramics, Firing & Sculpture",
                "sw": "Clay Modeling, Pinch/Coil/Slab Ceramics, Firing & Sculpture"
              },
              "description": {
                "en": "Preparing natural clay (wedging, kneading); constructing functional pots using pinch, coil, and slab methods; joining leather-hard pieces using slip and scoring; surface decoration (incising, burnishing, stamping); open-pit and kiln firing; and carving three-dimensional sculptural forms in soapstone or wood.",
                "sw": "Preparing natural clay (wedging, kneading); constructing functional pots using pinch, coil, and slab methods; joining leather-hard pieces using slip and scoring; surface decoration (incising, burnishing, stamping); open-pit and kiln firing; and carving three-dimensional sculptural forms in soapstone or wood."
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
                  "id": "mission-g6-ca-u3-m1",
                  "subStrandId": "substrand-g6-ca-u3",
                  "order": 1,
                  "title": {
                    "en": "Mission 43: Earth & Hand – Ceramic Master Potters",
                    "sw": "Mission 43: Earth & Hand – Ceramic Master Potters"
                  },
                  "description": {
                    "en": "Master clay wedging, pinch bowls, coiled water jars, slab boxes, and scor-and-slip joinery.",
                    "sw": "Mission 43: Earth & Hand – Ceramic Master Potters"
                  },
                  "storyContext": {
                    "en": "Master clay wedging, pinch bowls, coiled water jars, slab boxes, and scor-and-slip joinery.",
                    "sw": "Mission 43: Earth & Hand – Ceramic Master Potters"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-potter",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u3-m2",
                  "subStrandId": "substrand-g6-ca-u3",
                  "order": 2,
                  "title": {
                    "en": "Mission 44: Fire & Stone – Kilns, Pits & Soapstone Sculptors",
                    "sw": "Mission 44: Fire & Stone – Kilns, Pits & Soapstone Sculptors"
                  },
                  "description": {
                    "en": "Master slow shaded drying, open-pit firings, and carve three-dimensional Kisii soapstone animals.",
                    "sw": "Mission 44: Fire & Stone – Kilns, Pits & Soapstone Sculptors"
                  },
                  "storyContext": {
                    "en": "Master slow shaded drying, open-pit firings, and carve three-dimensional Kisii soapstone animals.",
                    "sw": "Mission 44: Fire & Stone – Kilns, Pits & Soapstone Sculptors"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-sculptor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u4",
              "strandId": "strand-g6-ca-art",
              "code": "CA-G6-STR-01-SS4",
              "title": {
                "en": "Indigenous African Crafts: Weaving, Leatherwork, Beadwork & Puppetry",
                "sw": "Indigenous African Crafts: Weaving, Leatherwork, Beadwork & Puppetry"
              },
              "description": {
                "en": "Exploring indigenous Kenyan crafting traditions: processing sisal and banana fibers for woven artifacts (kiondo, mats); designing traditional beadwork ornaments with cultural color symbolism; simple leather craft (cutting, punching, lacing); and constructing glove and rod puppets from recycled papier-mâché for dramatic storytelling.",
                "sw": "Exploring indigenous Kenyan crafting traditions: processing sisal and banana fibers for woven artifacts (kiondo, mats); designing traditional beadwork ornaments with cultural color symbolism; simple leather craft (cutting, punching, lacing); and constructing glove and rod puppets from recycled papier-mâché for dramatic storytelling."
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
                  "id": "mission-g6-ca-u4-m1",
                  "subStrandId": "substrand-g6-ca-u4",
                  "order": 1,
                  "title": {
                    "en": "Mission 45: Twine, Beads & Hide – Indigenous Kenyan Artisans",
                    "sw": "Mission 45: Twine, Beads & Hide – Indigenous Kenyan Artisans"
                  },
                  "description": {
                    "en": "Twine sisal kiondos, weave Maasai beadwork collars, and craft functional leather goods.",
                    "sw": "Mission 45: Twine, Beads & Hide – Indigenous Kenyan Artisans"
                  },
                  "storyContext": {
                    "en": "Twine sisal kiondos, weave Maasai beadwork collars, and craft functional leather goods.",
                    "sw": "Mission 45: Twine, Beads & Hide – Indigenous Kenyan Artisans"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-craft-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u4-m2",
                  "subStrandId": "substrand-g6-ca-u4",
                  "order": 2,
                  "title": {
                    "en": "Mission 46: Voices of the Stage – Puppeteers & Storytellers",
                    "sw": "Mission 46: Voices of the Stage – Puppeteers & Storytellers"
                  },
                  "description": {
                    "en": "Mold papier-mâché puppet heads, attach glove costumes, and animate educational puppet theater.",
                    "sw": "Mission 46: Voices of the Stage – Puppeteers & Storytellers"
                  },
                  "storyContext": {
                    "en": "Mold papier-mâché puppet heads, attach glove costumes, and animate educational puppet theater.",
                    "sw": "Mission 46: Voices of the Stage – Puppeteers & Storytellers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-puppeteer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-ca-music",
          "subjectId": "la-creative-g6",
          "code": "CA-G6-STR-02",
          "title": {
            "en": "Music and Performing Arts",
            "sw": "Muziki na Sanaa za Maonyesho"
          },
          "description": {
            "en": "Staff notation, sol-fa pitching, compound time signatures, classification of traditional Eastern African musical instruments, folk songs, dance choreography, and stage etiquette.",
            "sw": "Muziki na Sanaa za Maonyesho"
          },
          "icon": "music",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ca-u5",
              "strandId": "strand-g6-ca-music",
              "code": "CA-G6-STR-02-SS1",
              "title": {
                "en": "Elements of Music, Staff Notation, Sol-fa Pitch & Patriotic Songs",
                "sw": "Elements of Music, Staff Notation, Sol-fa Pitch & Patriotic Songs"
              },
              "description": {
                "en": "Exploring pitch and the treble (G) clef staff; note values (semibreve, minim, crotchet, quaver, semiquaver) and corresponding rests; simple time signatures (2/4, 3/4, 4/4); tonic sol-fa sight singing and hand signs; singing Kenyan patriotic songs and the National Anthem in three-part harmony with expressive dynamics and diction.",
                "sw": "Exploring pitch and the treble (G) clef staff; note values (semibreve, minim, crotchet, quaver, semiquaver) and corresponding rests; simple time signatures (2/4, 3/4, 4/4); tonic sol-fa sight singing and hand signs; singing Kenyan patriotic songs and the National Anthem in three-part harmony with expressive dynamics and diction."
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
                  "id": "mission-g6-ca-u5-m1",
                  "subStrandId": "substrand-g6-ca-u5",
                  "order": 1,
                  "title": {
                    "en": "Mission 47: Keys of the Stave – Staff Notation & Sol-fa Pitch",
                    "sw": "Mission 47: Keys of the Stave – Staff Notation & Sol-fa Pitch"
                  },
                  "description": {
                    "en": "Master the treble clef staff, note values from semibreves to semiquavers, and sight-sing with Curwen hand signs.",
                    "sw": "Mission 47: Keys of the Stave – Staff Notation & Sol-fa Pitch"
                  },
                  "storyContext": {
                    "en": "Master the treble clef staff, note values from semibreves to semiquavers, and sight-sing with Curwen hand signs.",
                    "sw": "Mission 47: Keys of the Stave – Staff Notation & Sol-fa Pitch"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-music-theorist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u5-m2",
                  "subStrandId": "substrand-g6-ca-u5",
                  "order": 2,
                  "title": {
                    "en": "Mission 48: Anthem of the Tana – Patriotic Vocal Virtuosos",
                    "sw": "Mission 48: Anthem of the Tana – Patriotic Vocal Virtuosos"
                  },
                  "description": {
                    "en": "Sing the Kenya National Anthem with Pokomo lullaby roots, the EAC Anthem, and master choral dynamics.",
                    "sw": "Mission 48: Anthem of the Tana – Patriotic Vocal Virtuosos"
                  },
                  "storyContext": {
                    "en": "Sing the Kenya National Anthem with Pokomo lullaby roots, the EAC Anthem, and master choral dynamics.",
                    "sw": "Mission 48: Anthem of the Tana – Patriotic Vocal Virtuosos"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-vocal-virtuoso",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u6",
              "strandId": "strand-g6-ca-music",
              "code": "CA-G6-STR-02-SS2",
              "title": {
                "en": "Traditional Musical Instruments of Eastern Africa: Classification & Performance",
                "sw": "Traditional Musical Instruments of Eastern Africa: Classification & Performance"
              },
              "description": {
                "en": "Classifying traditional African instruments into the 4 Hornbostel-Sachs families: Chordophones (stringed: Nyatiti, Orutu, Wandindi, Obokano, Ennanga), Aerophones (wind: Abu, Chivoti, Coro, Tung’), Membranophones (drums: Isukuti, Sukuti, Mabumbumbu, Eng’oma), and Idiophones (self-sounding: Kayamba, Marimba, Adeudeu, ankle rattles, metal chimes); tuning, maintenance, and playing in polyrhythmic indigenous ensembles.",
                "sw": "Classifying traditional African instruments into the 4 Hornbostel-Sachs families: Chordophones (stringed: Nyatiti, Orutu, Wandindi, Obokano, Ennanga), Aerophones (wind: Abu, Chivoti, Coro, Tung’), Membranophones (drums: Isukuti, Sukuti, Mabumbumbu, Eng’oma), and Idiophones (self-sounding: Kayamba, Marimba, Adeudeu, ankle rattles, metal chimes); tuning, maintenance, and playing in polyrhythmic indigenous ensembles."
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
                  "id": "mission-g6-ca-u6-m1",
                  "subStrandId": "substrand-g6-ca-u6",
                  "order": 1,
                  "title": {
                    "en": "Mission 49: Strings & Horns of the Savannah – Instrument Families",
                    "sw": "Mission 49: Strings & Horns of the Savannah – Instrument Families"
                  },
                  "description": {
                    "en": "Classify Nyatiti lyres, Chivoti flutes, Isukuti drums, and Kayamba rattles across Eastern Africa.",
                    "sw": "Mission 49: Strings & Horns of the Savannah – Instrument Families"
                  },
                  "storyContext": {
                    "en": "Classify Nyatiti lyres, Chivoti flutes, Isukuti drums, and Kayamba rattles across Eastern Africa.",
                    "sw": "Mission 49: Strings & Horns of the Savannah – Instrument Families"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-instrument-curator",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u6-m2",
                  "subStrandId": "substrand-g6-ca-u6",
                  "order": 2,
                  "title": {
                    "en": "Mission 50: Rhythms of the Drum – Tuning & Polyrhythmic Harmony",
                    "sw": "Mission 50: Rhythms of the Drum – Tuning & Polyrhythmic Harmony"
                  },
                  "description": {
                    "en": "Master drum fire tuning, beeswax pitch damping, and perform polyrhythmic call-and-response ensembles.",
                    "sw": "Mission 50: Rhythms of the Drum – Tuning & Polyrhythmic Harmony"
                  },
                  "storyContext": {
                    "en": "Master drum fire tuning, beeswax pitch damping, and perform polyrhythmic call-and-response ensembles.",
                    "sw": "Mission 50: Rhythms of the Drum – Tuning & Polyrhythmic Harmony"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-polyrhythm-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u7",
              "strandId": "strand-g6-ca-music",
              "code": "CA-G6-STR-02-SS3",
              "title": {
                "en": "East African Folk Songs, Creative Dance Choreography & Costumes",
                "sw": "East African Folk Songs, Creative Dance Choreography & Costumes"
              },
              "description": {
                "en": "Analysis and performance of Kenyan and East African folk songs from diverse cultural communities (Luhya, Luo, Kikuyu, Mijikenda, Maasai, Kamba, Kalenjin, Giriama); components of folk dance (locomotor and non-locomotor movements, facial expressions, gestures, floor formations, rhythmic accompaniment, tempo variations, storytelling); stage decor, authentic costumes, traditional ornaments, body paint, and props; ethical presentation, respect for cultural diversity, and preservation of intangible cultural heritage.",
                "sw": "Analysis and performance of Kenyan and East African folk songs from diverse cultural communities (Luhya, Luo, Kikuyu, Mijikenda, Maasai, Kamba, Kalenjin, Giriama); components of folk dance (locomotor and non-locomotor movements, facial expressions, gestures, floor formations, rhythmic accompaniment, tempo variations, storytelling); stage decor, authentic costumes, traditional ornaments, body paint, and props; ethical presentation, respect for cultural diversity, and preservation of intangible cultural heritage."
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
                  "id": "mission-g6-ca-u7-m1",
                  "subStrandId": "substrand-g6-ca-u7",
                  "order": 1,
                  "title": {
                    "en": "Mission 51: Folk Melodies of Eastern Africa – Vocals & Communal Call-and-Response",
                    "sw": "Mission 51: Folk Melodies of Eastern Africa – Vocals & Communal Call-and-Response"
                  },
                  "description": {
                    "en": "Explore the vocal storytelling, cantors, choruses, work songs, lullabies, and ululations of Kenya’s vibrant folk traditions.",
                    "sw": "Mission 51: Folk Melodies of Eastern Africa – Vocals & Communal Call-and-Response"
                  },
                  "storyContext": {
                    "en": "Explore the vocal storytelling, cantors, choruses, work songs, lullabies, and ululations of Kenya’s vibrant folk traditions.",
                    "sw": "Mission 51: Folk Melodies of Eastern Africa – Vocals & Communal Call-and-Response"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-folk-vocalist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u7-m2",
                  "subStrandId": "substrand-g6-ca-u7",
                  "order": 2,
                  "title": {
                    "en": "Mission 52: African Dance Stage – Choreography, Costumes & Intangible Heritage",
                    "sw": "Mission 52: African Dance Stage – Choreography, Costumes & Intangible Heritage"
                  },
                  "description": {
                    "en": "Choreograph dynamic floor formations, locomotor movements, authentic traditional costumes, body adornments, and dramatic props.",
                    "sw": "Mission 52: African Dance Stage – Choreography, Costumes & Intangible Heritage"
                  },
                  "storyContext": {
                    "en": "Choreograph dynamic floor formations, locomotor movements, authentic traditional costumes, body adornments, and dramatic props.",
                    "sw": "Mission 52: African Dance Stage – Choreography, Costumes & Intangible Heritage"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 40,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-choreographer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-ca-sports",
          "subjectId": "la-creative-g6",
          "code": "CA-G6-STR-03",
          "title": {
            "en": "Physical Education and Sports",
            "sw": "Elimu ya Kimwili na Michezo"
          },
          "description": {
            "en": "Track athletics (sprint mechanics, relay exchanges, middle distance pacing), field events (long jump, shot put), team ball games (football, netball, volleyball), gymnastics, water safety, and sports injury prevention.",
            "sw": "Elimu ya Kimwili na Michezo"
          },
          "icon": "activity",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ca-u8",
              "strandId": "strand-g6-ca-sports",
              "code": "CA-G6-STR-03-SS1",
              "title": {
                "en": "Track Athletics: Sprints, Relay Baton Exchange & Middle Distance Running",
                "sw": "Track Athletics: Sprints, Relay Baton Exchange & Middle Distance Running"
              },
              "description": {
                "en": "Biomechanics and techniques of sprint races (100m, 200m) including starting blocks, commands (\"On your marks\", \"Set\", \"Go\"/starter gun), crouch starts (bunch, medium, elongated), drive phase, maximum velocity sprint mechanics, and torso finish (run-through, dip, shoulder shrug); 4x100m and 4x400m relay baton exchange (visual and non-visual/blind exchanges, changeover zone, acceleration mark, downward and upward pass); pacing, breathing rhythms, stride cadence, cardiovascular endurance, and tactical racing in middle-distance events (800m, 1500m); track rules, lane discipline, false start regulations, and sportsmanship.",
                "sw": "Biomechanics and techniques of sprint races (100m, 200m) including starting blocks, commands (\"On your marks\", \"Set\", \"Go\"/starter gun), crouch starts (bunch, medium, elongated), drive phase, maximum velocity sprint mechanics, and torso finish (run-through, dip, shoulder shrug); 4x100m and 4x400m relay baton exchange (visual and non-visual/blind exchanges, changeover zone, acceleration mark, downward and upward pass); pacing, breathing rhythms, stride cadence, cardiovascular endurance, and tactical racing in middle-distance events (800m, 1500m); track rules, lane discipline, false start regulations, and sportsmanship."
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
                  "id": "mission-g6-ca-u8-m1",
                  "subStrandId": "substrand-g6-ca-u8",
                  "order": 1,
                  "title": {
                    "en": "Mission 53: Speed Lightning – Crouch Start, Acceleration & Torso Finish",
                    "sw": "Mission 53: Speed Lightning – Crouch Start, Acceleration & Torso Finish"
                  },
                  "description": {
                    "en": "Master sprint biomechanics from starting blocks, crouch start commands, explosive drive phase, and the photo-finish torso dip.",
                    "sw": "Mission 53: Speed Lightning – Crouch Start, Acceleration & Torso Finish"
                  },
                  "storyContext": {
                    "en": "Master sprint biomechanics from starting blocks, crouch start commands, explosive drive phase, and the photo-finish torso dip.",
                    "sw": "Mission 53: Speed Lightning – Crouch Start, Acceleration & Torso Finish"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-sprint-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u8-m2",
                  "subStrandId": "substrand-g6-ca-u8",
                  "order": 2,
                  "title": {
                    "en": "Mission 54: Relay Baton Velocity & Middle-Distance Tactical Pacing",
                    "sw": "Mission 54: Relay Baton Velocity & Middle-Distance Tactical Pacing"
                  },
                  "description": {
                    "en": "Execute high-speed blind relay baton exchanges and apply tactical middle-distance pacing, drafting, and finishing kicks.",
                    "sw": "Mission 54: Relay Baton Velocity & Middle-Distance Tactical Pacing"
                  },
                  "storyContext": {
                    "en": "Execute high-speed blind relay baton exchanges and apply tactical middle-distance pacing, drafting, and finishing kicks.",
                    "sw": "Mission 54: Relay Baton Velocity & Middle-Distance Tactical Pacing"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-athletics-tactician",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u9",
              "strandId": "strand-g6-ca-sports",
              "code": "CA-G6-STR-03-SS2",
              "title": {
                "en": "Field Events & Ball Games: Long Jump, Football, Netball & Volleyball",
                "sw": "Field Events & Ball Games: Long Jump, Football, Netball & Volleyball"
              },
              "description": {
                "en": "Field events mechanics including the Long Jump (approach run, take-off from board, flight techniques such as sail, hang, and hitch-kick, and landing in the sand pit); ball game fundamentals: Football (passing with inside/outside of foot, instep shooting, dribbling with control, throw-in mechanics, goalkeeping, and offside rule); Netball (chest pass, bounce pass, overhead pass, pivoting on landing foot, shooting, obstruction, contact rules); Volleyball (overhead set/pass, underhand bump/dig, underhand service, 3-touch regulation, and rotation); fair play, communication, and teamwork.",
                "sw": "Field events mechanics including the Long Jump (approach run, take-off from board, flight techniques such as sail, hang, and hitch-kick, and landing in the sand pit); ball game fundamentals: Football (passing with inside/outside of foot, instep shooting, dribbling with control, throw-in mechanics, goalkeeping, and offside rule); Netball (chest pass, bounce pass, overhead pass, pivoting on landing foot, shooting, obstruction, contact rules); Volleyball (overhead set/pass, underhand bump/dig, underhand service, 3-touch regulation, and rotation); fair play, communication, and teamwork."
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
                  "id": "mission-g6-ca-u9-m1",
                  "subStrandId": "substrand-g6-ca-u9",
                  "order": 1,
                  "title": {
                    "en": "Mission 55: Flight in Sand – Long Jump Biomechanics & Runway Velocity",
                    "sw": "Mission 55: Flight in Sand – Long Jump Biomechanics & Runway Velocity"
                  },
                  "description": {
                    "en": "Master the four stages of the long jump: accelerated approach run, explosive board take-off, flight styles (sail, hang, hitch-kick), and soft landing.",
                    "sw": "Mission 55: Flight in Sand – Long Jump Biomechanics & Runway Velocity"
                  },
                  "storyContext": {
                    "en": "Master the four stages of the long jump: accelerated approach run, explosive board take-off, flight styles (sail, hang, hitch-kick), and soft landing.",
                    "sw": "Mission 55: Flight in Sand – Long Jump Biomechanics & Runway Velocity"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-long-jumper",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u9-m2",
                  "subStrandId": "substrand-g6-ca-u9",
                  "order": 2,
                  "title": {
                    "en": "Mission 56: Multi-Sport Arena – Football Control, Netball Pivots & Volleyball Digs",
                    "sw": "Mission 56: Multi-Sport Arena – Football Control, Netball Pivots & Volleyball Digs"
                  },
                  "description": {
                    "en": "Execute precise push passes and throw-ins in football, footwork pivoting in netball, and underhand bump digs and sets in volleyball.",
                    "sw": "Mission 56: Multi-Sport Arena – Football Control, Netball Pivots & Volleyball Digs"
                  },
                  "storyContext": {
                    "en": "Execute precise push passes and throw-ins in football, footwork pivoting in netball, and underhand bump digs and sets in volleyball.",
                    "sw": "Mission 56: Multi-Sport Arena – Football Control, Netball Pivots & Volleyball Digs"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ca-ballgame-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ca-u10",
              "strandId": "strand-g6-ca-sports",
              "code": "CA-G6-STR-03-SS3",
              "title": {
                "en": "Gymnastics, Rope Skipping, Water Safety & Sports First Aid",
                "sw": "Gymnastics, Rope Skipping, Water Safety & Sports First Aid"
              },
              "description": {
                "en": "Educational gymnastics: floor sequences, balances (headstand, handstand against wall, arabesque, v-sit), rolls (forward roll, backward roll, log roll), weight transfer, and vaulting box safety; Rope skipping skills (basic bounce, alternate foot jump, criss-cross, double under) for cardiovascular conditioning; Water safety and basic swimming strokes (freestyle flutter kick, breaststroke pull, backstroke glide, pool hygiene, and drowning prevention); First Aid and sports injury management: R.I.C.E. procedure (Rest, Ice, Compression, Elevation) for sprains and strains, heat exhaustion hydration, wound dressing, recovery position, and sports ethics.",
                "sw": "Educational gymnastics: floor sequences, balances (headstand, handstand against wall, arabesque, v-sit), rolls (forward roll, backward roll, log roll), weight transfer, and vaulting box safety; Rope skipping skills (basic bounce, alternate foot jump, criss-cross, double under) for cardiovascular conditioning; Water safety and basic swimming strokes (freestyle flutter kick, breaststroke pull, backstroke glide, pool hygiene, and drowning prevention); First Aid and sports injury management: R.I.C.E. procedure (Rest, Ice, Compression, Elevation) for sprains and strains, heat exhaustion hydration, wound dressing, recovery position, and sports ethics."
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
                  "id": "mission-g6-ca-u10-m1",
                  "subStrandId": "substrand-g6-ca-u10",
                  "order": 1,
                  "title": {
                    "en": "Mission 57: Gymnastic Poise – Balances, Rolling Sequences & Vaulting Safety",
                    "sw": "Mission 57: Gymnastic Poise – Balances, Rolling Sequences & Vaulting Safety"
                  },
                  "description": {
                    "en": "Perform controlled arabesques, v-sits, tripod headstands, smooth forward rolls, cartwheels, and safe vault landings.",
                    "sw": "Mission 57: Gymnastic Poise – Balances, Rolling Sequences & Vaulting Safety"
                  },
                  "storyContext": {
                    "en": "Perform controlled arabesques, v-sits, tripod headstands, smooth forward rolls, cartwheels, and safe vault landings.",
                    "sw": "Mission 57: Gymnastic Poise – Balances, Rolling Sequences & Vaulting Safety"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-ca-gymnast",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ca-u10-m2",
                  "subStrandId": "substrand-g6-ca-u10",
                  "order": 2,
                  "title": {
                    "en": "Mission 58: Aquatic Safety & Life Guardian – Skipping, Swimming & R.I.C.E. First Aid",
                    "sw": "Mission 58: Aquatic Safety & Life Guardian – Skipping, Swimming & R.I.C.E. First Aid"
                  },
                  "description": {
                    "en": "Master skipping footwork, freestyle swimming flutter kicks, pool survival rules, and immediate R.I.C.E. treatment for athletic sprains.",
                    "sw": "Mission 58: Aquatic Safety & Life Guardian – Skipping, Swimming & R.I.C.E. First Aid"
                  },
                  "storyContext": {
                    "en": "Master skipping footwork, freestyle swimming flutter kicks, pool survival rules, and immediate R.I.C.E. treatment for athletic sprains.",
                    "sw": "Mission 58: Aquatic Safety & Life Guardian – Skipping, Swimming & R.I.C.E. First Aid"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-g6-ca-first-responder",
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
      "id": "la-cre-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-CHRI",
      "title": {
        "en": "Christian Religious Education",
        "sw": "Elimu ya Dini ya Kikristo"
      },
      "description": {
        "en": "Nurturing Christian spiritual maturity, biblical literacy, moral discernment, servant leadership, ecological stewardship, ethical digital living, and peaceful national cohesion in Kenya as guided by the teachings and sacrificial love of Jesus Christ.",
        "sw": "Mtaala wa Elimu ya Dini ya Kikristo kwa Grade 6"
      },
      "icon": "Heart",
      "color": "#f97316",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 8,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-cre-creation",
          "subjectId": "la-cre-g6",
          "code": "CRE-G6-STR-01",
          "title": {
            "en": "Creation and Environmental Stewardship",
            "sw": "Uumbaji na Utunzaji wa Mazingira"
          },
          "description": {
            "en": "Understanding human responsibility in God’s creation, conserving ecosystems and biodiversity, reducing environmental degradation, and stewarding personal God-given talents and digital technology with integrity.",
            "sw": "Uumbaji na Utunzaji wa Mazingira"
          },
          "icon": "sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-cre-u1",
              "strandId": "strand-g6-cre-creation",
              "code": "CRE-G6-STR-01-SS1",
              "title": {
                "en": "Human Responsibility in God’s Creation & Ecosystem Care",
                "sw": "Human Responsibility in God’s Creation & Ecosystem Care"
              },
              "description": {
                "en": "Exploring biblical foundations of creation in Genesis 1 and 2; understanding humanity as God’s stewards and caretakers rather than exploiters; addressing contemporary ecological crises in Kenya including deforestation of water towers (Mau Forest, Mount Kenya, Aberdares), pollution of rivers and lakes (Nairobi River, Lake Victoria), soil erosion, and climate change; practical Christian environmental actions: tree planting, waste recycling, clean-up drives, and conservation advocacy.",
                "sw": "Exploring biblical foundations of creation in Genesis 1 and 2; understanding humanity as God’s stewards and caretakers rather than exploiters; addressing contemporary ecological crises in Kenya including deforestation of water towers (Mau Forest, Mount Kenya, Aberdares), pollution of rivers and lakes (Nairobi River, Lake Victoria), soil erosion, and climate change; practical Christian environmental actions: tree planting, waste recycling, clean-up drives, and conservation advocacy."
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
                  "id": "mission-g6-cre-u1-m1",
                  "subStrandId": "substrand-g6-cre-u1",
                  "order": 1,
                  "title": {
                    "en": "Mission 109: Guardians of Eden – Divine Creation & Biblical Dominion",
                    "sw": "Mission 109: Guardians of Eden – Divine Creation & Biblical Dominion"
                  },
                  "description": {
                    "en": "Explore the Genesis creation accounts, uncover the true meaning of loving biblical stewardship, and defend God’s glorious living world.",
                    "sw": "Mission 109: Guardians of Eden – Divine Creation & Biblical Dominion"
                  },
                  "storyContext": {
                    "en": "Explore the Genesis creation accounts, uncover the true meaning of loving biblical stewardship, and defend God’s glorious living world.",
                    "sw": "Mission 109: Guardians of Eden – Divine Creation & Biblical Dominion"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-eden-guardian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u1-m2",
                  "subStrandId": "substrand-g6-cre-u1",
                  "order": 2,
                  "title": {
                    "en": "Mission 110: Kenya Water Tower Defenders – Ecological Faith in Action",
                    "sw": "Mission 110: Kenya Water Tower Defenders – Ecological Faith in Action"
                  },
                  "description": {
                    "en": "Champion the restoration of Mau Forest and Mount Kenya, combat river pollution, plant indigenous trees, and protect wildlife habitats.",
                    "sw": "Mission 110: Kenya Water Tower Defenders – Ecological Faith in Action"
                  },
                  "storyContext": {
                    "en": "Champion the restoration of Mau Forest and Mount Kenya, combat river pollution, plant indigenous trees, and protect wildlife habitats.",
                    "sw": "Mission 110: Kenya Water Tower Defenders – Ecological Faith in Action"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-creation-care",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-cre-u2",
              "strandId": "strand-g6-cre-creation",
              "code": "CRE-G6-STR-01-SS2",
              "title": {
                "en": "Stewardship of Personal Talents & Ethical Digital Living",
                "sw": "Stewardship of Personal Talents & Ethical Digital Living"
              },
              "description": {
                "en": "Discovering and developing unique God-given abilities, intellectual talents, and creative gifts (1 Peter 4:10, Romans 12:6-8); understanding the Parable of the Talents (Matthew 25:14-30); applying Christian ethics to modern digital media, smartphones, and the internet; combating cyberbullying, misinformation, digital addiction, and inappropriate online content; using digital platforms to communicate truth, encourage others, and promote peace.",
                "sw": "Discovering and developing unique God-given abilities, intellectual talents, and creative gifts (1 Peter 4:10, Romans 12:6-8); understanding the Parable of the Talents (Matthew 25:14-30); applying Christian ethics to modern digital media, smartphones, and the internet; combating cyberbullying, misinformation, digital addiction, and inappropriate online content; using digital platforms to communicate truth, encourage others, and promote peace."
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
                  "id": "mission-g6-cre-u2-m1",
                  "subStrandId": "substrand-g6-cre-u2",
                  "order": 1,
                  "title": {
                    "en": "Mission 111: Multiplied Talents – Diligent Service & Kingdom Calling",
                    "sw": "Mission 111: Multiplied Talents – Diligent Service & Kingdom Calling"
                  },
                  "description": {
                    "en": "Master the lessons of the Parable of the Talents, cultivate your unique God-given abilities, and dedicate skills to communal service.",
                    "sw": "Mission 111: Multiplied Talents – Diligent Service & Kingdom Calling"
                  },
                  "storyContext": {
                    "en": "Master the lessons of the Parable of the Talents, cultivate your unique God-given abilities, and dedicate skills to communal service.",
                    "sw": "Mission 111: Multiplied Talents – Diligent Service & Kingdom Calling"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-faithful-servant",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u2-m2",
                  "subStrandId": "substrand-g6-cre-u2",
                  "order": 2,
                  "title": {
                    "en": "Mission 112: Light in Cyberspace – Digital Integrity & Truthful Living",
                    "sw": "Mission 112: Light in Cyberspace – Digital Integrity & Truthful Living"
                  },
                  "description": {
                    "en": "Navigate modern technology with Christian discernment, combat cyberbullying and misinformation, and illuminate online platforms with truth.",
                    "sw": "Mission 112: Light in Cyberspace – Digital Integrity & Truthful Living"
                  },
                  "storyContext": {
                    "en": "Navigate modern technology with Christian discernment, combat cyberbullying and misinformation, and illuminate online platforms with truth.",
                    "sw": "Mission 112: Light in Cyberspace – Digital Integrity & Truthful Living"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-cyber-integrity",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-cre-bible",
          "subjectId": "la-cre-g6",
          "code": "CRE-G6-STR-02",
          "title": {
            "en": "The Holy Bible and Moral Decisions",
            "sw": "Biblia Takatifu na Maamuzi ya Maadili"
          },
          "description": {
            "en": "Using the Bible as a moral compass in decision-making, history of Bible translation in Kenya, and emulating Old Testament heroes of faith, courage, and servant leadership.",
            "sw": "Biblia Takatifu na Maamuzi ya Maadili"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-cre-u3",
              "strandId": "strand-g6-cre-bible",
              "code": "CRE-G6-STR-02-SS1",
              "title": {
                "en": "The Bible as a Guide in Daily Life & Translations in Kenya",
                "sw": "The Bible as a Guide in Daily Life & Translations in Kenya"
              },
              "description": {
                "en": "Understanding the Holy Bible as God-breathed scripture and moral guide (2 Timothy 3:16-17, Psalm 119:105); historical journey of Bible translation from original Hebrew, Aramaic, and Greek into English and indigenous Kenyan languages (Kiswahili, Kikuyu, Dholuo, Luhya, Kalenjin, Kamba, Ekegusii, Maasai, Rendille, Borana); the vital mission of the Bible Society of Kenya (BSK); handling the sacred scripture with spiritual and physical reverence; applying biblical wisdom to moral decisions, peer pressure, and conflict resolution.",
                "sw": "Understanding the Holy Bible as God-breathed scripture and moral guide (2 Timothy 3:16-17, Psalm 119:105); historical journey of Bible translation from original Hebrew, Aramaic, and Greek into English and indigenous Kenyan languages (Kiswahili, Kikuyu, Dholuo, Luhya, Kalenjin, Kamba, Ekegusii, Maasai, Rendille, Borana); the vital mission of the Bible Society of Kenya (BSK); handling the sacred scripture with spiritual and physical reverence; applying biblical wisdom to moral decisions, peer pressure, and conflict resolution."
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
                  "id": "mission-g6-cre-u3-m1",
                  "subStrandId": "substrand-g6-cre-u3",
                  "order": 1,
                  "title": {
                    "en": "Mission 113: Lamp on My Path – Biblical Inspiration & Canon Structure",
                    "sw": "Mission 113: Lamp on My Path – Biblical Inspiration & Canon Structure"
                  },
                  "description": {
                    "en": "Explore the divine inspiration of sacred scripture, navigate the 66 books of the Old and New Testaments, and apply God’s word to daily decisions.",
                    "sw": "Mission 113: Lamp on My Path – Biblical Inspiration & Canon Structure"
                  },
                  "storyContext": {
                    "en": "Explore the divine inspiration of sacred scripture, navigate the 66 books of the Old and New Testaments, and apply God’s word to daily decisions.",
                    "sw": "Mission 113: Lamp on My Path – Biblical Inspiration & Canon Structure"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-scripture-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u3-m2",
                  "subStrandId": "substrand-g6-cre-u3",
                  "order": 2,
                  "title": {
                    "en": "Mission 114: Mother Tongue Scriptures – Krapf, BSK & Sacred Reverence",
                    "sw": "Mission 114: Mother Tongue Scriptures – Krapf, BSK & Sacred Reverence"
                  },
                  "description": {
                    "en": "Trace the heroic history of Bible translation in Kenya from Ludwig Krapf to the Bible Society of Kenya, honoring scriptures in our mother tongues.",
                    "sw": "Mission 114: Mother Tongue Scriptures – Krapf, BSK & Sacred Reverence"
                  },
                  "storyContext": {
                    "en": "Trace the heroic history of Bible translation in Kenya from Ludwig Krapf to the Bible Society of Kenya, honoring scriptures in our mother tongues.",
                    "sw": "Mission 114: Mother Tongue Scriptures – Krapf, BSK & Sacred Reverence"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-bible-custodian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-cre-u4",
              "strandId": "strand-g6-cre-bible",
              "code": "CRE-G6-STR-02-SS2",
              "title": {
                "en": "Old Testament Heroes of Faith, Courage & Servant Leadership",
                "sw": "Old Testament Heroes of Faith, Courage & Servant Leadership"
              },
              "description": {
                "en": "Analyzing character traits, moral courage, and servant leadership of Old Testament figures: Moses demonstrating meekness, intercession, and reliance on God; Deborah judging Israel with wisdom, justice, and military valor (Judges 4-5); Gideon overcoming self-doubt and fear with obedience (Judges 6-7); David demonstrating unwavering faith against Goliath and forgiving his enemies; Solomon praying for an understanding heart rather than selfish riches (1 Kings 3); applying servant leadership principles in primary school prefectship, teamwork, and family life.",
                "sw": "Analyzing character traits, moral courage, and servant leadership of Old Testament figures: Moses demonstrating meekness, intercession, and reliance on God; Deborah judging Israel with wisdom, justice, and military valor (Judges 4-5); Gideon overcoming self-doubt and fear with obedience (Judges 6-7); David demonstrating unwavering faith against Goliath and forgiving his enemies; Solomon praying for an understanding heart rather than selfish riches (1 Kings 3); applying servant leadership principles in primary school prefectship, teamwork, and family life."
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
                  "id": "mission-g6-cre-u4-m1",
                  "subStrandId": "substrand-g6-cre-u4",
                  "order": 1,
                  "title": {
                    "en": "Mission 115: Pillars of Courage – Moses, Deborah & Gideon’s 300",
                    "sw": "Mission 115: Pillars of Courage – Moses, Deborah & Gideon’s 300"
                  },
                  "description": {
                    "en": "Stand beside Moses parting the sea, Deborah leading beneath the palm, and Gideon triumphing with clay jars and trumpets of faith.",
                    "sw": "Mission 115: Pillars of Courage – Moses, Deborah & Gideon’s 300"
                  },
                  "storyContext": {
                    "en": "Stand beside Moses parting the sea, Deborah leading beneath the palm, and Gideon triumphing with clay jars and trumpets of faith.",
                    "sw": "Mission 115: Pillars of Courage – Moses, Deborah & Gideon’s 300"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-pillar-of-courage",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u4-m2",
                  "subStrandId": "substrand-g6-cre-u4",
                  "order": 2,
                  "title": {
                    "en": "Mission 116: The Servant’s Crown – David’s Mercy & Solomon’s Discernment",
                    "sw": "Mission 116: The Servant’s Crown – David’s Mercy & Solomon’s Discernment"
                  },
                  "description": {
                    "en": "Emulate young David confronting Goliath and sparing King Saul, and unlock Solomon’s prayer for an understanding heart in servant leadership.",
                    "sw": "Mission 116: The Servant’s Crown – David’s Mercy & Solomon’s Discernment"
                  },
                  "storyContext": {
                    "en": "Emulate young David confronting Goliath and sparing King Saul, and unlock Solomon’s prayer for an understanding heart in servant leadership.",
                    "sw": "Mission 116: The Servant’s Crown – David’s Mercy & Solomon’s Discernment"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-servant-leader",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-cre-jesus",
          "subjectId": "la-cre-g6",
          "code": "CRE-G6-STR-03",
          "title": {
            "en": "The Life, Ministry, and Teachings of Jesus Christ",
            "sw": "Maisha, Huduma na Mafundisho ya Yesu Kristo"
          },
          "description": {
            "en": "The Beatitudes and ethical standards of the Kingdom of God, parables of mercy, forgiveness, and stewardship, and the power of the Holy Spirit in the early church mission.",
            "sw": "Maisha, Huduma na Mafundisho ya Yesu Kristo"
          },
          "icon": "heart",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-cre-u5",
              "strandId": "strand-g6-cre-jesus",
              "code": "CRE-G6-STR-03-SS1",
              "title": {
                "en": "Teachings of Jesus: The Beatitudes & Kingdom Righteousness",
                "sw": "Teachings of Jesus: The Beatitudes & Kingdom Righteousness"
              },
              "description": {
                "en": "Analyzing the Sermon on the Mount (Matthew 5-7); exploring the eight Beatitudes: poor in spirit, those who mourn, the meek, hunger and thirst for righteousness, the merciful, pure in heart, peacemakers, and persecuted for righteousness; being the salt of the earth and the light of the world (Matthew 5:13-16); overcoming retaliation with love for enemies (Matthew 5:43-48); sincere prayer, fasting, and giving without hypocrisy (Matthew 6); storing treasures in heaven rather than worldly possessions.",
                "sw": "Analyzing the Sermon on the Mount (Matthew 5-7); exploring the eight Beatitudes: poor in spirit, those who mourn, the meek, hunger and thirst for righteousness, the merciful, pure in heart, peacemakers, and persecuted for righteousness; being the salt of the earth and the light of the world (Matthew 5:13-16); overcoming retaliation with love for enemies (Matthew 5:43-48); sincere prayer, fasting, and giving without hypocrisy (Matthew 6); storing treasures in heaven rather than worldly possessions."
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
                  "id": "mission-g6-cre-u5-m1",
                  "subStrandId": "substrand-g6-cre-u5",
                  "order": 1,
                  "title": {
                    "en": "Mission 117: Mount of Blessings – The Eight Beatitudes & Kingdom Heart",
                    "sw": "Mission 117: Mount of Blessings – The Eight Beatitudes & Kingdom Heart"
                  },
                  "description": {
                    "en": "Climb the Mount of Beatitudes with Jesus, discover the eight divine blessings of humility, purity, mercy, and peacemaking, and live as a true child of God.",
                    "sw": "Mission 117: Mount of Blessings – The Eight Beatitudes & Kingdom Heart"
                  },
                  "storyContext": {
                    "en": "Climb the Mount of Beatitudes with Jesus, discover the eight divine blessings of humility, purity, mercy, and peacemaking, and live as a true child of God.",
                    "sw": "Mission 117: Mount of Blessings – The Eight Beatitudes & Kingdom Heart"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-beatitude-disciple",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u5-m2",
                  "subStrandId": "substrand-g6-cre-u5",
                  "order": 2,
                  "title": {
                    "en": "Mission 118: Salt & Radiance – Loving Enemies & Heavenly Wealth",
                    "sw": "Mission 118: Salt & Radiance – Loving Enemies & Heavenly Wealth"
                  },
                  "description": {
                    "en": "Shine as the light of the world, preserve moral integrity as the salt of the earth, pray for those who wrong you, and store eternal treasures in heaven.",
                    "sw": "Mission 118: Salt & Radiance – Loving Enemies & Heavenly Wealth"
                  },
                  "storyContext": {
                    "en": "Shine as the light of the world, preserve moral integrity as the salt of the earth, pray for those who wrong you, and store eternal treasures in heaven.",
                    "sw": "Mission 118: Salt & Radiance – Loving Enemies & Heavenly Wealth"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-salt-and-light",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-cre-u6",
              "strandId": "strand-g6-cre-jesus",
              "code": "CRE-G6-STR-03-SS2",
              "title": {
                "en": "Parables of Mercy, Forgiveness, Accountability & Kingdom Life",
                "sw": "Parables of Mercy, Forgiveness, Accountability & Kingdom Life"
              },
              "description": {
                "en": "Examining parables that unveil the radical mercy and accountability of God’s Kingdom: The Unforgiving Servant (Matthew 18:21-35 - the duty of limitless forgiveness); The Prodigal Son and the Loving Father (Luke 15:11-32 - unconditional divine grace, repentance, and overcoming brotherly bitterness); The Rich Fool (Luke 12:13-21 - the danger of greed and hoarding); The Good Samaritan (Luke 10:25-37 - universal compassion breaking ethnic and cultural barriers); applying Christ-like forgiveness and reconciliation in school and family life.",
                "sw": "Examining parables that unveil the radical mercy and accountability of God’s Kingdom: The Unforgiving Servant (Matthew 18:21-35 - the duty of limitless forgiveness); The Prodigal Son and the Loving Father (Luke 15:11-32 - unconditional divine grace, repentance, and overcoming brotherly bitterness); The Rich Fool (Luke 12:13-21 - the danger of greed and hoarding); The Good Samaritan (Luke 10:25-37 - universal compassion breaking ethnic and cultural barriers); applying Christ-like forgiveness and reconciliation in school and family life."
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
                  "id": "mission-g6-cre-u6-m1",
                  "subStrandId": "substrand-g6-cre-u6",
                  "order": 1,
                  "title": {
                    "en": "Mission 119: Unfailing Grace – Seventy-Seven Times & The Prodigal’s Return",
                    "sw": "Mission 119: Unfailing Grace – Seventy-Seven Times & The Prodigal’s Return"
                  },
                  "description": {
                    "en": "Practice boundless forgiveness like the King who canceled 10,000 talents, and rejoice with the Loving Father welcoming his lost son home.",
                    "sw": "Mission 119: Unfailing Grace – Seventy-Seven Times & The Prodigal’s Return"
                  },
                  "storyContext": {
                    "en": "Practice boundless forgiveness like the King who canceled 10,000 talents, and rejoice with the Loving Father welcoming his lost son home.",
                    "sw": "Mission 119: Unfailing Grace – Seventy-Seven Times & The Prodigal’s Return"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-grace-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u6-m2",
                  "subStrandId": "substrand-g6-cre-u6",
                  "order": 2,
                  "title": {
                    "en": "Mission 120: The Road to Jericho – Generous Barns & The Good Samaritan",
                    "sw": "Mission 120: The Road to Jericho – Generous Barns & The Good Samaritan"
                  },
                  "description": {
                    "en": "Overcome the folly of the Rich Fool by sharing with the needy, and cross tribal and cultural borders to bandage wounded neighbors on the Jericho Road.",
                    "sw": "Mission 120: The Road to Jericho – Generous Barns & The Good Samaritan"
                  },
                  "storyContext": {
                    "en": "Overcome the folly of the Rich Fool by sharing with the needy, and cross tribal and cultural borders to bandage wounded neighbors on the Jericho Road.",
                    "sw": "Mission 120: The Road to Jericho – Generous Barns & The Good Samaritan"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-good-samaritan",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-cre-u7",
              "strandId": "strand-g6-cre-jesus",
              "code": "CRE-G6-STR-03-SS3",
              "title": {
                "en": "The Holy Spirit & the Early Church’s Mission of Unity & Service",
                "sw": "The Holy Spirit & the Early Church’s Mission of Unity & Service"
              },
              "description": {
                "en": "The Day of Pentecost (Acts 2:1-4); biblical symbols of the Holy Spirit (wind, fire, dove, living water, oil); the nine fruits of the Holy Spirit (Galatians 5:22-23); gifts of the Spirit for building the Church (1 Corinthians 12); devotion, prayer, and voluntary communal sharing in the early church (Acts 2:42-47, Acts 4:32-35); Stephen’s faithful martyrdom and prayer of forgiveness (Acts 7); early missionary outreach (Philip and the Ethiopian official - Acts 8); fostering spiritual unity across cultural diversity.",
                "sw": "The Day of Pentecost (Acts 2:1-4); biblical symbols of the Holy Spirit (wind, fire, dove, living water, oil); the nine fruits of the Holy Spirit (Galatians 5:22-23); gifts of the Spirit for building the Church (1 Corinthians 12); devotion, prayer, and voluntary communal sharing in the early church (Acts 2:42-47, Acts 4:32-35); Stephen’s faithful martyrdom and prayer of forgiveness (Acts 7); early missionary outreach (Philip and the Ethiopian official - Acts 8); fostering spiritual unity across cultural diversity."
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
                  "id": "mission-g6-cre-u7-m1",
                  "subStrandId": "substrand-g6-cre-u7",
                  "order": 1,
                  "title": {
                    "en": "Mission 121: Pentecost Flames – The Holy Spirit & The Ninefold Fruit",
                    "sw": "Mission 121: Pentecost Flames – The Holy Spirit & The Ninefold Fruit"
                  },
                  "description": {
                    "en": "Experience the mighty wind and tongues of fire at Pentecost, uncover the divine symbols of the Spirit, and cultivate the ninefold Fruit of the Spirit.",
                    "sw": "Mission 121: Pentecost Flames – The Holy Spirit & The Ninefold Fruit"
                  },
                  "storyContext": {
                    "en": "Experience the mighty wind and tongues of fire at Pentecost, uncover the divine symbols of the Spirit, and cultivate the ninefold Fruit of the Spirit.",
                    "sw": "Mission 121: Pentecost Flames – The Holy Spirit & The Ninefold Fruit"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-pentecost-flame",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u7-m2",
                  "subStrandId": "substrand-g6-cre-u7",
                  "order": 2,
                  "title": {
                    "en": "Mission 122: Acts of the Apostles – Early Church Fellowship & Stephen’s Faith",
                    "sw": "Mission 122: Acts of the Apostles – Early Church Fellowship & Stephen’s Faith"
                  },
                  "description": {
                    "en": "Witness the selfless sharing of early believers in Jerusalem, emulate Stephen’s forgiving courage, and follow Philip’s mission to the Ethiopian seeker.",
                    "sw": "Mission 122: Acts of the Apostles – Early Church Fellowship & Stephen’s Faith"
                  },
                  "storyContext": {
                    "en": "Witness the selfless sharing of early believers in Jerusalem, emulate Stephen’s forgiving courage, and follow Philip’s mission to the Ethiopian seeker.",
                    "sw": "Mission 122: Acts of the Apostles – Early Church Fellowship & Stephen’s Faith"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-early-apostle",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-cre-living",
          "subjectId": "la-cre-g6",
          "code": "CRE-G6-STR-04",
          "title": {
            "en": "Christian Living, Contemporary Challenges, and Nation Building",
            "sw": "Maisha ya Kikristo, Changamoto za Kisasa na Ujenzi wa Taifa"
          },
          "description": {
            "en": "Practicing Christian family values, standing up for social justice, resisting corruption, and championing national cohesion, peace, and inter-religious tolerance in Kenya.",
            "sw": "Maisha ya Kikristo, Changamoto za Kisasa na Ujenzi wa Taifa"
          },
          "icon": "users",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-cre-u8",
              "strandId": "strand-g6-cre-living",
              "code": "CRE-G6-STR-04-SS1",
              "title": {
                "en": "Christian Family Values, Friendship, Self-Control & Mental Well-being",
                "sw": "Christian Family Values, Friendship, Self-Control & Mental Well-being"
              },
              "description": {
                "en": "Biblical family foundations: mutual love, honoring parents with promise (Ephesians 6:1-3, Exodus 20:12); resolving family misunderstandings through humble dialogue and prayer; choosing wise, uplifting friends (Proverbs 27:17: \"Iron sharpens iron\"); resisting negative peer pressure, substance abuse (alcohol, miraa, drugs, tobacco), and reckless behavior; cultivating emotional self-control, spiritual resilience during adolescent growth, and maintaining mental health in school.",
                "sw": "Biblical family foundations: mutual love, honoring parents with promise (Ephesians 6:1-3, Exodus 20:12); resolving family misunderstandings through humble dialogue and prayer; choosing wise, uplifting friends (Proverbs 27:17: \"Iron sharpens iron\"); resisting negative peer pressure, substance abuse (alcohol, miraa, drugs, tobacco), and reckless behavior; cultivating emotional self-control, spiritual resilience during adolescent growth, and maintaining mental health in school."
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
                  "id": "mission-g6-cre-u8-m1",
                  "subStrandId": "substrand-g6-cre-u8",
                  "order": 1,
                  "title": {
                    "en": "Mission 123: Pillars of the Hearth – Honoring Parents & Household Peace",
                    "sw": "Mission 123: Pillars of the Hearth – Honoring Parents & Household Peace"
                  },
                  "description": {
                    "en": "Honor your father and mother with the commandment of promise, build loving family harmony, and resolve sibling disputes through Christ-like forgiveness.",
                    "sw": "Mission 123: Pillars of the Hearth – Honoring Parents & Household Peace"
                  },
                  "storyContext": {
                    "en": "Honor your father and mother with the commandment of promise, build loving family harmony, and resolve sibling disputes through Christ-like forgiveness.",
                    "sw": "Mission 123: Pillars of the Hearth – Honoring Parents & Household Peace"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-family-pillar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u8-m2",
                  "subStrandId": "substrand-g6-cre-u8",
                  "order": 2,
                  "title": {
                    "en": "Mission 124: Iron Sharpens Iron – True Friendship & Self-Control Fortress",
                    "sw": "Mission 124: Iron Sharpens Iron – True Friendship & Self-Control Fortress"
                  },
                  "description": {
                    "en": "Forge uplifting friendships like David and Jonathan, say a courageous \"No!\" to substance abuse and negative pressure, and master emotional self-control.",
                    "sw": "Mission 124: Iron Sharpens Iron – True Friendship & Self-Control Fortress"
                  },
                  "storyContext": {
                    "en": "Forge uplifting friendships like David and Jonathan, say a courageous \"No!\" to substance abuse and negative pressure, and master emotional self-control.",
                    "sw": "Mission 124: Iron Sharpens Iron – True Friendship & Self-Control Fortress"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-moral-fortress",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-cre-u9",
              "strandId": "strand-g6-cre-living",
              "code": "CRE-G6-STR-04-SS2",
              "title": {
                "en": "Justice, Integrity & Fighting Corruption in Society",
                "sw": "Justice, Integrity & Fighting Corruption in Society"
              },
              "description": {
                "en": "Biblical call to social justice and righteousness: Prophet Amos condemning dishonest scales, greed, and oppression of the poor (Amos 5:24: \"Let justice roll on like a river, righteousness like a never-failing stream\"); Micah 6:8 (\"To act justly and to love mercy and to walk humbly with your God\"); John the Baptist rebuking tax collectors and soldiers against extortion and false accusations (Luke 3:12-14); consequences of corruption and bribery in Kenya (poverty, collapsed infrastructure, poor healthcare, injustice in courts); practical integrity: honesty in exams, reporting theft, refusing bribes, defending the defenseless.",
                "sw": "Biblical call to social justice and righteousness: Prophet Amos condemning dishonest scales, greed, and oppression of the poor (Amos 5:24: \"Let justice roll on like a river, righteousness like a never-failing stream\"); Micah 6:8 (\"To act justly and to love mercy and to walk humbly with your God\"); John the Baptist rebuking tax collectors and soldiers against extortion and false accusations (Luke 3:12-14); consequences of corruption and bribery in Kenya (poverty, collapsed infrastructure, poor healthcare, injustice in courts); practical integrity: honesty in exams, reporting theft, refusing bribes, defending the defenseless."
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
                  "id": "mission-g6-cre-u9-m1",
                  "subStrandId": "substrand-g6-cre-u9",
                  "order": 1,
                  "title": {
                    "en": "Mission 125: River of Righteousness – Amos, Micah & Prophetic Justice",
                    "sw": "Mission 125: River of Righteousness – Amos, Micah & Prophetic Justice"
                  },
                  "description": {
                    "en": "Hear the thunderous call of Prophet Amos, walk humbly in Micah’s mandate, and embrace John the Baptist’s radical honesty in everyday life.",
                    "sw": "Mission 125: River of Righteousness – Amos, Micah & Prophetic Justice"
                  },
                  "storyContext": {
                    "en": "Hear the thunderous call of Prophet Amos, walk humbly in Micah’s mandate, and embrace John the Baptist’s radical honesty in everyday life.",
                    "sw": "Mission 125: River of Righteousness – Amos, Micah & Prophetic Justice"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-justice-stream",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u9-m2",
                  "subStrandId": "substrand-g6-cre-u9",
                  "order": 2,
                  "title": {
                    "en": "Mission 126: Shield of Integrity – Refusing Bribes & Anti-Corruption Shield",
                    "sw": "Mission 126: Shield of Integrity – Refusing Bribes & Anti-Corruption Shield"
                  },
                  "description": {
                    "en": "Reject dishonest scales and bribery, champion academic honesty in examinations, and stand as an unshakeable pillar of integrity in Kenya.",
                    "sw": "Mission 126: Shield of Integrity – Refusing Bribes & Anti-Corruption Shield"
                  },
                  "storyContext": {
                    "en": "Reject dishonest scales and bribery, champion academic honesty in examinations, and stand as an unshakeable pillar of integrity in Kenya.",
                    "sw": "Mission 126: Shield of Integrity – Refusing Bribes & Anti-Corruption Shield"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-cre-anti-corruption",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-cre-u10",
              "strandId": "strand-g6-cre-living",
              "code": "CRE-G6-STR-04-SS3",
              "title": {
                "en": "Peace, National Cohesion & Inter-religious Harmony in Kenya",
                "sw": "Peace, National Cohesion & Inter-religious Harmony in Kenya"
              },
              "description": {
                "en": "Biblical foundations of peace and reconciliation (Romans 12:18: \"If it is possible, as far as it depends on you, live at peace with everyone\"); overcoming tribal prejudice, negative ethnicity, and historical grievances; living harmoniously with neighbors of other religious faiths (Christians, Muslims, Hindus, traditionalists); constructive Christian contribution to Kenya’s national development (founding schools, mission hospitals, emergency relief, advocating for democratic good governance); being active ambassadors of peace and national unity in school, family, and country.",
                "sw": "Biblical foundations of peace and reconciliation (Romans 12:18: \"If it is possible, as far as it depends on you, live at peace with everyone\"); overcoming tribal prejudice, negative ethnicity, and historical grievances; living harmoniously with neighbors of other religious faiths (Christians, Muslims, Hindus, traditionalists); constructive Christian contribution to Kenya’s national development (founding schools, mission hospitals, emergency relief, advocating for democratic good governance); being active ambassadors of peace and national unity in school, family, and country."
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
                  "id": "mission-g6-cre-u10-m1",
                  "subStrandId": "substrand-g6-cre-u10",
                  "order": 1,
                  "title": {
                    "en": "Mission 127: One Nation Under God – Overcoming Tribalism & Building Cohesion",
                    "sw": "Mission 127: One Nation Under God – Overcoming Tribalism & Building Cohesion"
                  },
                  "description": {
                    "en": "Dismantle ethnic prejudice, promote peace across all 47 Kenyan counties, and champion unity as brothers and sisters in Christ.",
                    "sw": "Mission 127: One Nation Under God – Overcoming Tribalism & Building Cohesion"
                  },
                  "storyContext": {
                    "en": "Dismantle ethnic prejudice, promote peace across all 47 Kenyan counties, and champion unity as brothers and sisters in Christ.",
                    "sw": "Mission 127: One Nation Under God – Overcoming Tribalism & Building Cohesion"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-cre-peace-builder",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-cre-u10-m2",
                  "subStrandId": "substrand-g6-cre-u10",
                  "order": 2,
                  "title": {
                    "en": "Mission 128: Nation Builders – Inter-Faith Respect & Christian Service",
                    "sw": "Mission 128: Nation Builders – Inter-Faith Respect & Christian Service"
                  },
                  "description": {
                    "en": "Celebrate inter-religious harmony, honor the historic legacy of mission schools and hospitals, and serve Kenya with patriotic devotion.",
                    "sw": "Mission 128: Nation Builders – Inter-Faith Respect & Christian Service"
                  },
                  "storyContext": {
                    "en": "Celebrate inter-religious harmony, honor the historic legacy of mission schools and hospitals, and serve Kenya with patriotic devotion.",
                    "sw": "Mission 128: Nation Builders – Inter-Faith Respect & Christian Service"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-g6-cre-nation-builder",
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
      "id": "la-ire-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-ISLA",
      "title": {
        "en": "Islamic Religious Education",
        "sw": "Elimu ya Dini ya Kiislamu"
      },
      "description": {
        "en": "Nurturing Islamic spiritual literacy, Quranic recitation and reflection (Surah Al-Zalzalah, Al-Adiyat, Al-Qadr, Al-Tin), prophetic Hadith, Sirah milestones (Isra wal-Mi’raj, Hijrah and Constitution of Madinah), pillars of Iman and Ibadah (Qadar, Swalatul Musafir, Janazah, Hajj), Halal economic ethics, and peaceful national cohesion in Kenya.",
        "sw": "Mtaala wa Elimu ya Dini ya Kiislamu kwa Grade 6"
      },
      "icon": "Moon",
      "color": "#14b8a6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 9,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-ire-quran",
          "subjectId": "la-ire-g6",
          "code": "IRE-G6-STR-01",
          "title": {
            "en": "The Holy Qur’an and Hadith",
            "sw": "Qur’ani Tukufu na Hadithi"
          },
          "description": {
            "en": "Recitation, memorization, Tajweed rules, and moral reflection on selected Surahs (Al-Zalzalah, Al-Adiyat, Al-Qadr, Al-Tin) and prophetic Hadith on truthfulness, guarding the tongue, and sincere advice.",
            "sw": "Qur’ani Tukufu na Hadithi"
          },
          "icon": "book",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ire-u1",
              "strandId": "strand-g6-ire-quran",
              "code": "IRE-G6-STR-01-SS1",
              "title": {
                "en": "Surah Al-Zalzalah & Surah Al-Adiyat: Accountability & Ingratitude",
                "sw": "Surah Al-Zalzalah & Surah Al-Adiyat: Accountability & Ingratitude"
              },
              "description": {
                "en": "Recitation with Tajweed, memorization, word-by-word meaning, and spiritual reflection on Surah Al-Zalzalah (Surah 99: The Violent Shaking of the Earth, earth revealing its secrets, absolute divine justice where an atom’s weight of good or evil is rewarded) and Surah Al-Adiyat (Surah 100: The Snorting Warhorses, oath by the galloping steeds, human ungratefulness to the Lord, intense love for worldly wealth, and the uncovering of the secrets of the hearts on the Day of Judgment).",
                "sw": "Recitation with Tajweed, memorization, word-by-word meaning, and spiritual reflection on Surah Al-Zalzalah (Surah 99: The Violent Shaking of the Earth, earth revealing its secrets, absolute divine justice where an atom’s weight of good or evil is rewarded) and Surah Al-Adiyat (Surah 100: The Snorting Warhorses, oath by the galloping steeds, human ungratefulness to the Lord, intense love for worldly wealth, and the uncovering of the secrets of the hearts on the Day of Judgment)."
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
                  "id": "mission-g6-ire-u1-m1",
                  "subStrandId": "substrand-g6-ire-u1",
                  "order": 1,
                  "title": {
                    "en": "Mission 129: Tremors of Truth – Surah Al-Zalzalah & The Weight of an Atom",
                    "sw": "Mission 129: Tremors of Truth – Surah Al-Zalzalah & The Weight of an Atom"
                  },
                  "description": {
                    "en": "Master the recitation and Tajweed of Surah Al-Zalzalah, reflect on the final shaking of the earth, and discover the power of an atom’s weight of good deeds.",
                    "sw": "Mission 129: Tremors of Truth – Surah Al-Zalzalah & The Weight of an Atom"
                  },
                  "storyContext": {
                    "en": "Master the recitation and Tajweed of Surah Al-Zalzalah, reflect on the final shaking of the earth, and discover the power of an atom’s weight of good deeds.",
                    "sw": "Mission 129: Tremors of Truth – Surah Al-Zalzalah & The Weight of an Atom"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-zalzalah-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u1-m2",
                  "subStrandId": "substrand-g6-ire-u1",
                  "order": 2,
                  "title": {
                    "en": "Mission 130: Galloping Steeds – Surah Al-Adiyat & Secrets of the Heart",
                    "sw": "Mission 130: Galloping Steeds – Surah Al-Adiyat & Secrets of the Heart"
                  },
                  "description": {
                    "en": "Uncover the thundering verses of Surah Al-Adiyat, learn why ungrateful greed ruins souls, and purify the deepest intentions of your chest.",
                    "sw": "Mission 130: Galloping Steeds – Surah Al-Adiyat & Secrets of the Heart"
                  },
                  "storyContext": {
                    "en": "Uncover the thundering verses of Surah Al-Adiyat, learn why ungrateful greed ruins souls, and purify the deepest intentions of your chest.",
                    "sw": "Mission 130: Galloping Steeds – Surah Al-Adiyat & Secrets of the Heart"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-adiyat-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ire-u2",
              "strandId": "strand-g6-ire-quran",
              "code": "IRE-G6-STR-01-SS2",
              "title": {
                "en": "Surah Al-Qadr & Surah Al-Tin: Divine Honor & Human Dignity",
                "sw": "Surah Al-Qadr & Surah Al-Tin: Divine Honor & Human Dignity"
              },
              "description": {
                "en": "Recitation, memorization, and moral application of Surah Al-Qadr (Surah 97: The Night of Decree, descent of the Holy Qur’an, night better than 1,000 months, descent of Archangel Jibril and angels with peace until dawn) and Surah Al-Tin (Surah 95: The Fig and the Olive, sacred oaths by Mount Sinai and the secure city of Makkah, humanity fashioned in the best mold / Ahsani Taqwim, moral degradation of those who abandon faith, and Allah as the Most Just of Judges).",
                "sw": "Recitation, memorization, and moral application of Surah Al-Qadr (Surah 97: The Night of Decree, descent of the Holy Qur’an, night better than 1,000 months, descent of Archangel Jibril and angels with peace until dawn) and Surah Al-Tin (Surah 95: The Fig and the Olive, sacred oaths by Mount Sinai and the secure city of Makkah, humanity fashioned in the best mold / Ahsani Taqwim, moral degradation of those who abandon faith, and Allah as the Most Just of Judges)."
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
                  "id": "mission-g6-ire-u2-m1",
                  "subStrandId": "substrand-g6-ire-u2",
                  "order": 1,
                  "title": {
                    "en": "Mission 131: The Night of Peace – Surah Al-Qadr & A Thousand Months",
                    "sw": "Mission 131: The Night of Peace – Surah Al-Qadr & A Thousand Months"
                  },
                  "description": {
                    "en": "Seek the radiant blessings of Laylatul Qadr, welcome the descending angels of peace, and recite the beloved prophetic prayer of divine pardon.",
                    "sw": "Mission 131: The Night of Peace – Surah Al-Qadr & A Thousand Months"
                  },
                  "storyContext": {
                    "en": "Seek the radiant blessings of Laylatul Qadr, welcome the descending angels of peace, and recite the beloved prophetic prayer of divine pardon.",
                    "sw": "Mission 131: The Night of Peace – Surah Al-Qadr & A Thousand Months"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-ire-qadr-seeker",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u2-m2",
                  "subStrandId": "substrand-g6-ire-u2",
                  "order": 2,
                  "title": {
                    "en": "Mission 132: The Noble Mold – Surah Al-Tin & Ahsani Taqwim",
                    "sw": "Mission 132: The Noble Mold – Surah Al-Tin & Ahsani Taqwim"
                  },
                  "description": {
                    "en": "Explore the sacred oaths of Mount Sinai and Makkah in Surah Al-Tin, uphold your noble human creation, and honor Allah as the Most Just of Judges.",
                    "sw": "Mission 132: The Noble Mold – Surah Al-Tin & Ahsani Taqwim"
                  },
                  "storyContext": {
                    "en": "Explore the sacred oaths of Mount Sinai and Makkah in Surah Al-Tin, uphold your noble human creation, and honor Allah as the Most Just of Judges.",
                    "sw": "Mission 132: The Noble Mold – Surah Al-Tin & Ahsani Taqwim"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-ire-tin-disciple",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ire-u3",
              "strandId": "strand-g6-ire-quran",
              "code": "IRE-G6-STR-01-SS3",
              "title": {
                "en": "Prophetic Hadith on Truthfulness, Guarding the Tongue & Sincere Advice",
                "sw": "Prophetic Hadith on Truthfulness, Guarding the Tongue & Sincere Advice"
              },
              "description": {
                "en": "Analysis and memorization of selected Hadith texts in Arabic and English: 1) Hadith on Truthfulness (Sidq): \"Truthfulness leads to righteousness, and righteousness leads to Paradise... falsehood leads to wickedness, and wickedness leads to the Fire\"; 2) Hadith on Guarding the Tongue (Hifth al-Lisan): \"Whoever believes in Allah and the Last Day should speak good or remain silent\"; 3) Hadith on Sincere Advice: \"Religion is sincere advice (Al-Deen Al-Naseehah) to Allah, His Book, His Messenger, leaders of the Muslims, and their common folk\"; applying prophetic ethics to speech, resisting gossip, rumor-mongering, and backbiting (Gheebah) in school and digital communications.",
                "sw": "Analysis and memorization of selected Hadith texts in Arabic and English: 1) Hadith on Truthfulness (Sidq): \"Truthfulness leads to righteousness, and righteousness leads to Paradise... falsehood leads to wickedness, and wickedness leads to the Fire\"; 2) Hadith on Guarding the Tongue (Hifth al-Lisan): \"Whoever believes in Allah and the Last Day should speak good or remain silent\"; 3) Hadith on Sincere Advice: \"Religion is sincere advice (Al-Deen Al-Naseehah) to Allah, His Book, His Messenger, leaders of the Muslims, and their common folk\"; applying prophetic ethics to speech, resisting gossip, rumor-mongering, and backbiting (Gheebah) in school and digital communications."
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
                  "id": "mission-g6-ire-u3-m1",
                  "subStrandId": "substrand-g6-ire-u3",
                  "order": 1,
                  "title": {
                    "en": "Mission 133: Pillars of Truth – Hadith on Sidq & Guarding the Tongue",
                    "sw": "Mission 133: Pillars of Truth – Hadith on Sidq & Guarding the Tongue"
                  },
                  "description": {
                    "en": "Master the prophetic Hadith on truthfulness leading to righteousness and Paradise, and learn the power of speaking good or keeping silent.",
                    "sw": "Mission 133: Pillars of Truth – Hadith on Sidq & Guarding the Tongue"
                  },
                  "storyContext": {
                    "en": "Master the prophetic Hadith on truthfulness leading to righteousness and Paradise, and learn the power of speaking good or keeping silent.",
                    "sw": "Mission 133: Pillars of Truth – Hadith on Sidq & Guarding the Tongue"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-truth-seeker",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u3-m2",
                  "subStrandId": "substrand-g6-ire-u3",
                  "order": 2,
                  "title": {
                    "en": "Mission 134: Sincere Counsel – Al-Deen Al-Naseehah & Shield from Gossip",
                    "sw": "Mission 134: Sincere Counsel – Al-Deen Al-Naseehah & Shield from Gossip"
                  },
                  "description": {
                    "en": "Explore the five dimensions of prophetic sincere advice, protect friendships from backbiting (Gheebah), and counsel peers with gentleness.",
                    "sw": "Mission 134: Sincere Counsel – Al-Deen Al-Naseehah & Shield from Gossip"
                  },
                  "storyContext": {
                    "en": "Explore the five dimensions of prophetic sincere advice, protect friendships from backbiting (Gheebah), and counsel peers with gentleness.",
                    "sw": "Mission 134: Sincere Counsel – Al-Deen Al-Naseehah & Shield from Gossip"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-naseehah-counselor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-ire-sirah",
          "subjectId": "la-ire-g6",
          "code": "IRE-G6-STR-02",
          "title": {
            "en": "Sirah (Life of Prophet Muhammad SAW)",
            "sw": "Sirah (Maisha ya Mtume Muhammad SAW)"
          },
          "description": {
            "en": "The Year of Sorrow, journey to Ta’if, the miraculous night journey (Al-Isra wal-Mi’raj), the Pledges of Aqabah, the Hijrah to Madinah, the building of the Prophet’s Mosque, and the historic Constitution of Madinah.",
            "sw": "Sirah (Maisha ya Mtume Muhammad SAW)"
          },
          "icon": "moon",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ire-u4",
              "strandId": "strand-g6-ire-sirah",
              "code": "IRE-G6-STR-02-SS1",
              "title": {
                "en": "The Year of Sorrow, Ta’if Trials & The Miraculous Isra wal-Mi’raj",
                "sw": "The Year of Sorrow, Ta’if Trials & The Miraculous Isra wal-Mi’raj"
              },
              "description": {
                "en": "Sirah milestones in the late Makkan phase: The Year of Sorrow (‘Am al-Huzn) marked by the deaths of Abu Talib and Sayyidah Khadijah (RA); the painful journey to Ta’if seeking support from Banu Thaqif, facing rejection and stoning, and the Prophet’s forgiving du’a; the miraculous Night Journey from Makkah to Al-Aqsa Mosque in Jerusalem (Al-Isra) and Heavenly Ascension through the seven heavens (Al-Mi’raj); the gift of the five daily prayers (Salah); meeting previous prophets (Adam, Yahya, Isa, Yusuf, Idris, Harun, Musa, Ibrahim); Sidrat al-Muntaha; lessons of steadfast resilience, divine comfort, and the supreme status of daily prayer.",
                "sw": "Sirah milestones in the late Makkan phase: The Year of Sorrow (‘Am al-Huzn) marked by the deaths of Abu Talib and Sayyidah Khadijah (RA); the painful journey to Ta’if seeking support from Banu Thaqif, facing rejection and stoning, and the Prophet’s forgiving du’a; the miraculous Night Journey from Makkah to Al-Aqsa Mosque in Jerusalem (Al-Isra) and Heavenly Ascension through the seven heavens (Al-Mi’raj); the gift of the five daily prayers (Salah); meeting previous prophets (Adam, Yahya, Isa, Yusuf, Idris, Harun, Musa, Ibrahim); Sidrat al-Muntaha; lessons of steadfast resilience, divine comfort, and the supreme status of daily prayer."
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
                  "id": "mission-g6-ire-u4-m1",
                  "subStrandId": "substrand-g6-ire-u4",
                  "order": 1,
                  "title": {
                    "en": "Mission 135: The Valley of Orchard – Year of Sorrow & Ta’if Mercy",
                    "sw": "Mission 135: The Valley of Orchard – Year of Sorrow & Ta’if Mercy"
                  },
                  "description": {
                    "en": "Stand with the Prophet during the Year of Sorrow, witness his heroic forbearance at Ta’if, and learn why he refused to destroy his persecutors.",
                    "sw": "Mission 135: The Valley of Orchard – Year of Sorrow & Ta’if Mercy"
                  },
                  "storyContext": {
                    "en": "Stand with the Prophet during the Year of Sorrow, witness his heroic forbearance at Ta’if, and learn why he refused to destroy his persecutors.",
                    "sw": "Mission 135: The Valley of Orchard – Year of Sorrow & Ta’if Mercy"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-ire-taif-mercy",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u4-m2",
                  "subStrandId": "substrand-g6-ire-u4",
                  "order": 2,
                  "title": {
                    "en": "Mission 136: Heavenly Ascension – Al-Isra wal-Mi’raj & Five Daily Prayers",
                    "sw": "Mission 136: Heavenly Ascension – Al-Isra wal-Mi’raj & Five Daily Prayers"
                  },
                  "description": {
                    "en": "Ride Al-Buraq to Al-Aqsa, ascend through the seven heavens to Sidrat al-Muntaha, and receive the heavenly gift of the five daily prayers.",
                    "sw": "Mission 136: Heavenly Ascension – Al-Isra wal-Mi’raj & Five Daily Prayers"
                  },
                  "storyContext": {
                    "en": "Ride Al-Buraq to Al-Aqsa, ascend through the seven heavens to Sidrat al-Muntaha, and receive the heavenly gift of the five daily prayers.",
                    "sw": "Mission 136: Heavenly Ascension – Al-Isra wal-Mi’raj & Five Daily Prayers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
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
                  "badgeUnlockId": "badge-g6-ire-isra-miraj",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ire-u5",
              "strandId": "strand-g6-ire-sirah",
              "code": "IRE-G6-STR-02-SS2",
              "title": {
                "en": "Pledges of Aqabah, Hijrah to Madinah & Constitution of Madinah",
                "sw": "Pledges of Aqabah, Hijrah to Madinah & Constitution of Madinah"
              },
              "description": {
                "en": "The transformative transition from Makkah to Yathrib (Madinah): The First Pledge of Aqabah (Bay’at al-Aqabah al-Ula) by 12 men and the embassy of Mus’ab ibn Umayr; the Second Pledge of Aqabah with 73 men and 2 women pledging protection; the historic Hijrah migration in 622 CE with Abu Bakr, concealment in Cave Thawr, spider web and pigeon nest miracles, arrival in Quba and founding Masjid Quba; entrance into Yathrib and renaming to Al-Madinah Al-Munawwarah; the building of Al-Masjid an-Nabawi; institutionalizing Brotherhood (Mu’akhah) between Muhajirun and Ansar; drafting the Constitution of Madinah (Sahifat al-Madinah) establishing citizenship, religious freedom, mutual defense, and social harmony.",
                "sw": "The transformative transition from Makkah to Yathrib (Madinah): The First Pledge of Aqabah (Bay’at al-Aqabah al-Ula) by 12 men and the embassy of Mus’ab ibn Umayr; the Second Pledge of Aqabah with 73 men and 2 women pledging protection; the historic Hijrah migration in 622 CE with Abu Bakr, concealment in Cave Thawr, spider web and pigeon nest miracles, arrival in Quba and founding Masjid Quba; entrance into Yathrib and renaming to Al-Madinah Al-Munawwarah; the building of Al-Masjid an-Nabawi; institutionalizing Brotherhood (Mu’akhah) between Muhajirun and Ansar; drafting the Constitution of Madinah (Sahifat al-Madinah) establishing citizenship, religious freedom, mutual defense, and social harmony."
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
                  "id": "mission-g6-ire-u5-m1",
                  "subStrandId": "substrand-g6-ire-u5",
                  "order": 1,
                  "title": {
                    "en": "Mission 137: The Turning Point – Pledges of Aqabah & The Historic Hijrah",
                    "sw": "Mission 137: The Turning Point – Pledges of Aqabah & The Historic Hijrah"
                  },
                  "description": {
                    "en": "Explore the courageous pledges of Aqabah, Mus’ab’s missionary work, the decoy of Ali, and the miraculous survival in Cave Thawr leading to Quba.",
                    "sw": "Mission 137: The Turning Point – Pledges of Aqabah & The Historic Hijrah"
                  },
                  "storyContext": {
                    "en": "Explore the courageous pledges of Aqabah, Mus’ab’s missionary work, the decoy of Ali, and the miraculous survival in Cave Thawr leading to Quba.",
                    "sw": "Mission 137: The Turning Point – Pledges of Aqabah & The Historic Hijrah"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-aqabah-hijrah",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u5-m2",
                  "subStrandId": "substrand-g6-ire-u5",
                  "order": 2,
                  "title": {
                    "en": "Mission 138: Foundations of Society – Masjid an-Nabawi & Constitution of Madinah",
                    "sw": "Mission 138: Foundations of Society – Masjid an-Nabawi & Constitution of Madinah"
                  },
                  "description": {
                    "en": "Discover the building of the Prophet’s Mosque, the fraternal bond of Mu’akhah, and the visionary pluralism of the Constitution of Madinah.",
                    "sw": "Mission 138: Foundations of Society – Masjid an-Nabawi & Constitution of Madinah"
                  },
                  "storyContext": {
                    "en": "Discover the building of the Prophet’s Mosque, the fraternal bond of Mu’akhah, and the visionary pluralism of the Constitution of Madinah.",
                    "sw": "Mission 138: Foundations of Society – Masjid an-Nabawi & Constitution of Madinah"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-madinah-constitution",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-ire-ibadah",
          "subjectId": "la-ire-g6",
          "code": "IRE-G6-STR-03",
          "title": {
            "en": "Pillars of Iman and Acts of Worship (Ibadah)",
            "sw": "Nguzo za Imani na Ibada"
          },
          "description": {
            "en": "Belief in the Day of Resurrection (Yawm al-Qiyamah) and Divine Decree (Qadar); performing Swalatul Musafir (Qasr and Jam’a) and Swalatul Janazah; understanding the rites, spiritual lessons, and universal brotherhood of Hajj.",
            "sw": "Nguzo za Imani na Ibada"
          },
          "icon": "star",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ire-u6",
              "strandId": "strand-g6-ire-ibadah",
              "code": "IRE-G6-STR-03-SS1",
              "title": {
                "en": "Pillars of Iman: Yawm al-Qiyamah (The Last Day) & Divine Decree (Al-Qadar)",
                "sw": "Pillars of Iman: Yawm al-Qiyamah (The Last Day) & Divine Decree (Al-Qadar)"
              },
              "description": {
                "en": "The Fifth and Sixth Pillars of Iman: Belief in Yawm al-Qiyamah (Day of Resurrection and Judgment): signs of the hour, the blowing of the trumpet (Soor) by Angel Israfeel, resurrection (Ba’th), gathering (Hashr), the divine accounting (Hisab), the weighing of deeds (Mizan), passing the Sirat bridge, intercession (Shafa’ah), eternal destinations of Jannah (Paradise) and Jahannam (Hellfire), and impact of accountability on daily moral conduct; Belief in Al-Qadar (Divine Predestination): the four fundamental stages (Al-Ilm / Divine Knowledge, Al-Kitabah / Divine Decree recorded in Lawh al-Mahfuz, Al-Mashi’ah / Divine Will, and Al-Khalq / Divine Creation), reconciling divine decree with human moral responsibility, relying on Allah (Tawakkul) while tying the camel (taking practical action), overcoming fatalism, patience during trials (Sabr), and contentment with destiny (Rida).",
                "sw": "The Fifth and Sixth Pillars of Iman: Belief in Yawm al-Qiyamah (Day of Resurrection and Judgment): signs of the hour, the blowing of the trumpet (Soor) by Angel Israfeel, resurrection (Ba’th), gathering (Hashr), the divine accounting (Hisab), the weighing of deeds (Mizan), passing the Sirat bridge, intercession (Shafa’ah), eternal destinations of Jannah (Paradise) and Jahannam (Hellfire), and impact of accountability on daily moral conduct; Belief in Al-Qadar (Divine Predestination): the four fundamental stages (Al-Ilm / Divine Knowledge, Al-Kitabah / Divine Decree recorded in Lawh al-Mahfuz, Al-Mashi’ah / Divine Will, and Al-Khalq / Divine Creation), reconciling divine decree with human moral responsibility, relying on Allah (Tawakkul) while tying the camel (taking practical action), overcoming fatalism, patience during trials (Sabr), and contentment with destiny (Rida)."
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
                  "id": "mission-g6-ire-u6-m1",
                  "subStrandId": "substrand-g6-ire-u6",
                  "order": 1,
                  "title": {
                    "en": "Mission 139: The Great Accounting – Yawm al-Qiyamah, Mizan & Eternal Abodes",
                    "sw": "Mission 139: The Great Accounting – Yawm al-Qiyamah, Mizan & Eternal Abodes"
                  },
                  "description": {
                    "en": "Understand the resurrection, the divine weighing of deeds on the Mizan, crossing the Sirat bridge, and cultivating moral integrity.",
                    "sw": "Mission 139: The Great Accounting – Yawm al-Qiyamah, Mizan & Eternal Abodes"
                  },
                  "storyContext": {
                    "en": "Understand the resurrection, the divine weighing of deeds on the Mizan, crossing the Sirat bridge, and cultivating moral integrity.",
                    "sw": "Mission 139: The Great Accounting – Yawm al-Qiyamah, Mizan & Eternal Abodes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-yawm-al-qiyamah",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u6-m2",
                  "subStrandId": "substrand-g6-ire-u6",
                  "order": 2,
                  "title": {
                    "en": "Mission 140: Divine Destiny & Diligence – The Four Pillars of Al-Qadar",
                    "sw": "Mission 140: Divine Destiny & Diligence – The Four Pillars of Al-Qadar"
                  },
                  "description": {
                    "en": "Master the stages of Al-Qadar, learn how human choice harmonizes with divine will, and embrace true Tawakkul by pairing prayer with hard work.",
                    "sw": "Mission 140: Divine Destiny & Diligence – The Four Pillars of Al-Qadar"
                  },
                  "storyContext": {
                    "en": "Master the stages of Al-Qadar, learn how human choice harmonizes with divine will, and embrace true Tawakkul by pairing prayer with hard work.",
                    "sw": "Mission 140: Divine Destiny & Diligence – The Four Pillars of Al-Qadar"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-qadar-destiny",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ire-u7",
              "strandId": "strand-g6-ire-ibadah",
              "code": "IRE-G6-STR-03-SS2",
              "title": {
                "en": "Swalatul Musafir (Traveler’s Prayer) & Swalatul Janazah (Funeral Prayer)",
                "sw": "Swalatul Musafir (Traveler’s Prayer) & Swalatul Janazah (Funeral Prayer)"
              },
              "description": {
                "en": "Special congregational and individual prayers demonstrating Islamic mercy and community duty: Swalatul Musafir (prayer of the traveler) covering the divine concessions (Rukhsah) of shortening four-rak’ah prayers to two (Qasr) and combining prayers (Jam’a: Dhuhr with Asr, Maghrib with Isha) either in advance (Jam’a Taqdim) or delayed (Jam’a Ta’khir), distance and intention prerequisites; Swalatul Janazah (funeral prayer) as a collective obligation (Fardh Kifayah), detailed step-by-step performance of the four Takbirat (Takbir 1: Surah Al-Fatihah, Takbir 2: As-Salat al-Ibrahimiyyah, Takbir 3: heartfelt supplication for the deceased, Takbir 4: general prayer for all Muslims and Tasleem), rites of preparing the deceased (Ghusl, Kafan, Dafan), and the ethical etiquette of comforting grieving families (Ta’ziyah).",
                "sw": "Special congregational and individual prayers demonstrating Islamic mercy and community duty: Swalatul Musafir (prayer of the traveler) covering the divine concessions (Rukhsah) of shortening four-rak’ah prayers to two (Qasr) and combining prayers (Jam’a: Dhuhr with Asr, Maghrib with Isha) either in advance (Jam’a Taqdim) or delayed (Jam’a Ta’khir), distance and intention prerequisites; Swalatul Janazah (funeral prayer) as a collective obligation (Fardh Kifayah), detailed step-by-step performance of the four Takbirat (Takbir 1: Surah Al-Fatihah, Takbir 2: As-Salat al-Ibrahimiyyah, Takbir 3: heartfelt supplication for the deceased, Takbir 4: general prayer for all Muslims and Tasleem), rites of preparing the deceased (Ghusl, Kafan, Dafan), and the ethical etiquette of comforting grieving families (Ta’ziyah)."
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
                  "id": "mission-g6-ire-u7-m1",
                  "subStrandId": "substrand-g6-ire-u7",
                  "order": 1,
                  "title": {
                    "en": "Mission 141: The Traveler’s Concession – Qasr & Jam’a in Islamic Jurisprudence",
                    "sw": "Mission 141: The Traveler’s Concession – Qasr & Jam’a in Islamic Jurisprudence"
                  },
                  "description": {
                    "en": "Learn the divine mercy behind shortening and combining prayers during journeys, eligible prayer types, and distances required.",
                    "sw": "Mission 141: The Traveler’s Concession – Qasr & Jam’a in Islamic Jurisprudence"
                  },
                  "storyContext": {
                    "en": "Learn the divine mercy behind shortening and combining prayers during journeys, eligible prayer types, and distances required.",
                    "sw": "Mission 141: The Traveler’s Concession – Qasr & Jam’a in Islamic Jurisprudence"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-swalatul-musafir",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u7-m2",
                  "subStrandId": "substrand-g6-ire-u7",
                  "order": 2,
                  "title": {
                    "en": "Mission 142: Sacred Final Respects – Swalatul Janazah & The Four Takbirat",
                    "sw": "Mission 142: Sacred Final Respects – Swalatul Janazah & The Four Takbirat"
                  },
                  "description": {
                    "en": "Master the four Takbirat of funeral prayers, the rites of washing and shrouding, the status of Fardh Kifayah, and prophetic condolence.",
                    "sw": "Mission 142: Sacred Final Respects – Swalatul Janazah & The Four Takbirat"
                  },
                  "storyContext": {
                    "en": "Master the four Takbirat of funeral prayers, the rites of washing and shrouding, the status of Fardh Kifayah, and prophetic condolence.",
                    "sw": "Mission 142: Sacred Final Respects – Swalatul Janazah & The Four Takbirat"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-swalatul-janazah",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ire-u8",
              "strandId": "strand-g6-ire-ibadah",
              "code": "IRE-G6-STR-03-SS3",
              "title": {
                "en": "Hajj & Umrah: Pillars, Rites, Spiritual Dimensions & Global Brotherhood",
                "sw": "Hajj & Umrah: Pillars, Rites, Spiritual Dimensions & Global Brotherhood"
              },
              "description": {
                "en": "The fifth pillar of Islam (Hajj) and the lesser pilgrimage (Umrah): Conditions of obligation including capability (Istita’ah - physical, financial, and safety of route); distinctions between Hajj and Umrah; Essential Pillars (Arkan) of Hajj (Ihram from Miqat, Wuquf at Arafat, Tawaf al-Ifadah, Sa’i between Safa and Marwah); Essential Obligations (Wajibat) including spending the night at Muzdalifah and Mina, pelting the Jamarat, shaving or trimming hair (Halq/Taqseer), and the Farewell Circumambulation (Tawaf al-Wada’); the Talbiyah prayer (\"Labbaik Allahumma Labbaik\"); remembering Prophet Ibrahim (AS) and Sayyidah Hajar (AS); spiritual equality in the seamless white garments of Ihram, reflecting on the Prophet’s Farewell Sermon (Khutbat al-Wada’) denouncing racism and tribal pride, and fostering global solidarity among the worldwide Muslim Ummah.",
                "sw": "The fifth pillar of Islam (Hajj) and the lesser pilgrimage (Umrah): Conditions of obligation including capability (Istita’ah - physical, financial, and safety of route); distinctions between Hajj and Umrah; Essential Pillars (Arkan) of Hajj (Ihram from Miqat, Wuquf at Arafat, Tawaf al-Ifadah, Sa’i between Safa and Marwah); Essential Obligations (Wajibat) including spending the night at Muzdalifah and Mina, pelting the Jamarat, shaving or trimming hair (Halq/Taqseer), and the Farewell Circumambulation (Tawaf al-Wada’); the Talbiyah prayer (\"Labbaik Allahumma Labbaik\"); remembering Prophet Ibrahim (AS) and Sayyidah Hajar (AS); spiritual equality in the seamless white garments of Ihram, reflecting on the Prophet’s Farewell Sermon (Khutbat al-Wada’) denouncing racism and tribal pride, and fostering global solidarity among the worldwide Muslim Ummah."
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
                  "id": "mission-g6-ire-u8-m1",
                  "subStrandId": "substrand-g6-ire-u8",
                  "order": 1,
                  "title": {
                    "en": "Mission 143: The Pillars of Pilgrimage – Arkan and Wajibat of Hajj & Umrah",
                    "sw": "Mission 143: The Pillars of Pilgrimage – Arkan and Wajibat of Hajj & Umrah"
                  },
                  "description": {
                    "en": "Understand the prerequisites of Istita’ah, the four non-negotiable pillars of Hajj, difference with Umrah, and the essential obligations.",
                    "sw": "Mission 143: The Pillars of Pilgrimage – Arkan and Wajibat of Hajj & Umrah"
                  },
                  "storyContext": {
                    "en": "Understand the prerequisites of Istita’ah, the four non-negotiable pillars of Hajj, difference with Umrah, and the essential obligations.",
                    "sw": "Mission 143: The Pillars of Pilgrimage – Arkan and Wajibat of Hajj & Umrah"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-hajj-pillars",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u8-m2",
                  "subStrandId": "substrand-g6-ire-u8",
                  "order": 2,
                  "title": {
                    "en": "Mission 144: Global Solidarity – The Spiritual Call & The Farewell Sermon",
                    "sw": "Mission 144: Global Solidarity – The Spiritual Call & The Farewell Sermon"
                  },
                  "description": {
                    "en": "Chant the Talbiyah, honor Ibrahim and Hajar, experience the radical equality of Ihram, and absorb the anti-racism charter of the Farewell Sermon.",
                    "sw": "Mission 144: Global Solidarity – The Spiritual Call & The Farewell Sermon"
                  },
                  "storyContext": {
                    "en": "Chant the Talbiyah, honor Ibrahim and Hajar, experience the radical equality of Ihram, and absorb the anti-racism charter of the Farewell Sermon.",
                    "sw": "Mission 144: Global Solidarity – The Spiritual Call & The Farewell Sermon"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-hajj-brotherhood",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-ire-akhlaq",
          "subjectId": "la-ire-g6",
          "code": "IRE-G6-STR-04",
          "title": {
            "en": "Islamic Ethics (Akhlaq), Muamalat & Nation Building",
            "sw": "Maadili ya Kiislamu, Muamalat na Ujenzi wa Taifa"
          },
          "description": {
            "en": "Islamic financial ethics (Halal vs. Riba, honest trade, resisting corruption and bribery), Islamic environmental stewardship, peaceful coexistence with neighbors of other faiths, and Christian-Muslim harmony in Kenya.",
            "sw": "Maadili ya Kiislamu, Muamalat na Ujenzi wa Taifa"
          },
          "icon": "shield",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-ire-u9",
              "strandId": "strand-g6-ire-akhlaq",
              "code": "IRE-G6-STR-04-SS1",
              "title": {
                "en": "Islamic Financial Ethics & Muamalat: Halal Earnings vs. Riba, Anti-Bribery & Fair Trade",
                "sw": "Islamic Financial Ethics & Muamalat: Halal Earnings vs. Riba, Anti-Bribery & Fair Trade"
              },
              "description": {
                "en": "Islamic principles governing economic transactions and commercial ethics (Muamalat): Seeking halal sustenance (Kasb al-Halal) as an act of worship; dignity of manual labor exemplified by the prophets (Prophet Dawud crafting chainmail, Prophet Muhammad trading and shepherding); absolute prohibition of Riba (usury, interest exploitation) and its destructive socioeconomic harms; warning against defrauding weights and measures (Tatfeef - Surah Al-Mutaffifeen); total condemnation of bribery (Rashwah) by the Prophet (\"The curse of Allah is upon the one who gives a bribe and the one who accepts it\"); honoring contractual obligations and debt management; honest advertising and integrity in mobile money and digital commerce in Kenya.",
                "sw": "Islamic principles governing economic transactions and commercial ethics (Muamalat): Seeking halal sustenance (Kasb al-Halal) as an act of worship; dignity of manual labor exemplified by the prophets (Prophet Dawud crafting chainmail, Prophet Muhammad trading and shepherding); absolute prohibition of Riba (usury, interest exploitation) and its destructive socioeconomic harms; warning against defrauding weights and measures (Tatfeef - Surah Al-Mutaffifeen); total condemnation of bribery (Rashwah) by the Prophet (\"The curse of Allah is upon the one who gives a bribe and the one who accepts it\"); honoring contractual obligations and debt management; honest advertising and integrity in mobile money and digital commerce in Kenya."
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
                  "id": "mission-g6-ire-u9-m1",
                  "subStrandId": "substrand-g6-ire-u9",
                  "order": 1,
                  "title": {
                    "en": "Mission 145: Pure Livelihood – Kasb al-Halal, Labor Dignity & Ban on Riba",
                    "sw": "Mission 145: Pure Livelihood – Kasb al-Halal, Labor Dignity & Ban on Riba"
                  },
                  "description": {
                    "en": "Learn why seeking halal earnings is a high form of worship, emulate prophetic craftsmanship, and understand the destructive harm of usury and fraud.",
                    "sw": "Mission 145: Pure Livelihood – Kasb al-Halal, Labor Dignity & Ban on Riba"
                  },
                  "storyContext": {
                    "en": "Learn why seeking halal earnings is a high form of worship, emulate prophetic craftsmanship, and understand the destructive harm of usury and fraud.",
                    "sw": "Mission 145: Pure Livelihood – Kasb al-Halal, Labor Dignity & Ban on Riba"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-halal-earnings",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u9-m2",
                  "subStrandId": "substrand-g6-ire-u9",
                  "order": 2,
                  "title": {
                    "en": "Mission 146: Shield of Integrity – The Anti-Bribery Curse & Digital Ethics",
                    "sw": "Mission 146: Shield of Integrity – The Anti-Bribery Curse & Digital Ethics"
                  },
                  "description": {
                    "en": "Examine the prophetic condemnation of bribery (Rashwah), the obligation to fulfill debts, and maintaining truthfulness in modern mobile commerce.",
                    "sw": "Mission 146: Shield of Integrity – The Anti-Bribery Curse & Digital Ethics"
                  },
                  "storyContext": {
                    "en": "Examine the prophetic condemnation of bribery (Rashwah), the obligation to fulfill debts, and maintaining truthfulness in modern mobile commerce.",
                    "sw": "Mission 146: Shield of Integrity – The Anti-Bribery Curse & Digital Ethics"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-anti-corruption",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-ire-u10",
              "strandId": "strand-g6-ire-akhlaq",
              "code": "IRE-G6-STR-04-SS2",
              "title": {
                "en": "Environmental Ethics, Peaceful Coexistence & Nation Building in Kenya",
                "sw": "Environmental Ethics, Peaceful Coexistence & Nation Building in Kenya"
              },
              "description": {
                "en": "The holistic moral framework of Islam regarding nature, society, and citizenship: Environmental stewardship (Khilafah) as trustees of the earth; water conservation and anti-wastage even by running rivers; tree planting as ongoing continuous charity (Sadaqah Jariyah); animal welfare and compassion toward all living creatures; preserving public hygiene and cleaning roads (removal of harmful objects as a branch of Iman); interfaith tolerance and peaceful neighborliness with diverse communities; civic participation, combating substance abuse (narcotics, miraa/khat, alcohol) to protect human intellect (Hifdh al-Aql); promoting peace, equity, and national development across Kenya.",
                "sw": "The holistic moral framework of Islam regarding nature, society, and citizenship: Environmental stewardship (Khilafah) as trustees of the earth; water conservation and anti-wastage even by running rivers; tree planting as ongoing continuous charity (Sadaqah Jariyah); animal welfare and compassion toward all living creatures; preserving public hygiene and cleaning roads (removal of harmful objects as a branch of Iman); interfaith tolerance and peaceful neighborliness with diverse communities; civic participation, combating substance abuse (narcotics, miraa/khat, alcohol) to protect human intellect (Hifdh al-Aql); promoting peace, equity, and national development across Kenya."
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
                  "id": "mission-g6-ire-u10-m1",
                  "subStrandId": "substrand-g6-ire-u10",
                  "order": 1,
                  "title": {
                    "en": "Mission 147: Earth’s Trustees – Islamic Ecology, Tree Charity & Animal Mercy",
                    "sw": "Mission 147: Earth’s Trustees – Islamic Ecology, Tree Charity & Animal Mercy"
                  },
                  "description": {
                    "en": "Embrace the role of Khilafah, practice water conservation, plant trees as ongoing charity (Sadaqah Jariyah), and treat all animals with kindness.",
                    "sw": "Mission 147: Earth’s Trustees – Islamic Ecology, Tree Charity & Animal Mercy"
                  },
                  "storyContext": {
                    "en": "Embrace the role of Khilafah, practice water conservation, plant trees as ongoing charity (Sadaqah Jariyah), and treat all animals with kindness.",
                    "sw": "Mission 147: Earth’s Trustees – Islamic Ecology, Tree Charity & Animal Mercy"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-eco-khilafah",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-ire-u10-m2",
                  "subStrandId": "substrand-g6-ire-u10",
                  "order": 2,
                  "title": {
                    "en": "Mission 148: Guardians of Society – Coexistence, Mind Protection & Patriotism",
                    "sw": "Mission 148: Guardians of Society – Coexistence, Mind Protection & Patriotism"
                  },
                  "description": {
                    "en": "Promote neighborly harmony, protect mental faculties from substance abuse, and actively contribute to peaceful nation building across Kenya.",
                    "sw": "Mission 148: Guardians of Society – Coexistence, Mind Protection & Patriotism"
                  },
                  "storyContext": {
                    "en": "Promote neighborly harmony, protect mental faculties from substance abuse, and actively contribute to peaceful nation building across Kenya.",
                    "sw": "Mission 148: Guardians of Society – Coexistence, Mind Protection & Patriotism"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-ire-peace-patriot",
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
      "id": "la-hre-g6",
      "gradeId": "grade-6",
      "code": "GRADE-6-HIND",
      "title": {
        "en": "Hindu Religious Education",
        "sw": "Elimu ya Dini ya Kihindu"
      },
      "description": {
        "en": "Exploring Trimurti and cosmic functions, the universal Law of Karma and Samsara, wisdom of the Bhagavad Gita and Ramayana, sacred Vedic prayers and Mantras, the Five Niyamas and Yogic disciplines, Vasudhaiva Kutumbakam environmental stewardship, festive traditions, and philanthropic Sewa for Kenyan nation building.",
        "sw": "Mtaala wa Elimu ya Dini ya Kihindu kwa Grade 6"
      },
      "icon": "Sun",
      "color": "#eab308",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 10,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g6-hre-paramatma",
          "subjectId": "la-hre-g6",
          "code": "HRE-G6-STR-01",
          "title": {
            "en": "Paramatma, Trimurti and the Universal Law of Karma",
            "sw": "Paramatma, Trimurti na Sheria ya Kiulimwengu ya Karma"
          },
          "description": {
            "en": "Understanding Paramatma’s supreme omnipresence, cosmic manifestations of the Trimurti (Brahma the Creator, Vishnu the Preserver, Shiva the Regenerator), the cosmic cycle of creation and dissolution, and the infallible Law of Karma (cause, effect, moral responsibility, Sanchita, Prarabdha, and Kriyamana) guiding the soul (Atman) toward spiritual liberation (Moksha).",
            "sw": "Paramatma, Trimurti na Sheria ya Kiulimwengu ya Karma"
          },
          "icon": "sparkles",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-hre-u1",
              "strandId": "strand-g6-hre-paramatma",
              "code": "HRE-G6-STR-01-SS1",
              "title": {
                "en": "Paramatma: Attributes, Omnipresence & The Trimurti (Brahma, Vishnu, Shiva)",
                "sw": "Paramatma: Attributes, Omnipresence & The Trimurti (Brahma, Vishnu, Shiva)"
              },
              "description": {
                "en": "The supreme nature and cosmic manifestations of the Divine: Paramatma as the one eternal, formless, infinite reality (Nirguna Brahman) and manifesting with loving divine attributes and forms (Saguna Brahman / Ishvara); core attributes of Sat-Chit-Ananda (Truth, Consciousness, Bliss), Sarvavyapi (omnipresent), Sarvajna (omniscient), and Sarvashaktiman (omnipotent); the Trimurti and their divine cosmic functions: Lord Brahma (Srishti - Creation) with Consort Saraswati (knowledge and wisdom), Lord Vishnu (Sthiti - Preservation, sustenance, protection of Dharma) with Consort Lakshmi (prosperity and auspiciousness), and Lord Shiva (Laya/Samhara - Regeneration, dissolution, transformation) with Consort Parvati/Durga (strength and divine energy); understanding cosmic balance and unity in divine diversity.",
                "sw": "The supreme nature and cosmic manifestations of the Divine: Paramatma as the one eternal, formless, infinite reality (Nirguna Brahman) and manifesting with loving divine attributes and forms (Saguna Brahman / Ishvara); core attributes of Sat-Chit-Ananda (Truth, Consciousness, Bliss), Sarvavyapi (omnipresent), Sarvajna (omniscient), and Sarvashaktiman (omnipotent); the Trimurti and their divine cosmic functions: Lord Brahma (Srishti - Creation) with Consort Saraswati (knowledge and wisdom), Lord Vishnu (Sthiti - Preservation, sustenance, protection of Dharma) with Consort Lakshmi (prosperity and auspiciousness), and Lord Shiva (Laya/Samhara - Regeneration, dissolution, transformation) with Consort Parvati/Durga (strength and divine energy); understanding cosmic balance and unity in divine diversity."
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
                  "id": "mission-g6-hre-u1-m1",
                  "subStrandId": "substrand-g6-hre-u1",
                  "order": 1,
                  "title": {
                    "en": "Mission 149: The Infinite Divine – Attributes of Paramatma & Sat-Chit-Ananda",
                    "sw": "Mission 149: The Infinite Divine – Attributes of Paramatma & Sat-Chit-Ananda"
                  },
                  "description": {
                    "en": "Explore the profound aspects of Nirguna and Saguna Brahman, the holy vibration of AUM, and the divine attributes of truth, consciousness, and bliss.",
                    "sw": "Mission 149: The Infinite Divine – Attributes of Paramatma & Sat-Chit-Ananda"
                  },
                  "storyContext": {
                    "en": "Explore the profound aspects of Nirguna and Saguna Brahman, the holy vibration of AUM, and the divine attributes of truth, consciousness, and bliss.",
                    "sw": "Mission 149: The Infinite Divine – Attributes of Paramatma & Sat-Chit-Ananda"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-paramatma-attributes",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u1-m2",
                  "subStrandId": "substrand-g6-hre-u1",
                  "order": 2,
                  "title": {
                    "en": "Mission 150: The Cosmic Trinity – Brahma, Vishnu & Shiva in Harmony",
                    "sw": "Mission 150: The Cosmic Trinity – Brahma, Vishnu & Shiva in Harmony"
                  },
                  "description": {
                    "en": "Understand the cosmic functions of creation, preservation, and transformation through the Trimurti and their divine consorts Saraswati, Lakshmi, and Parvati.",
                    "sw": "Mission 150: The Cosmic Trinity – Brahma, Vishnu & Shiva in Harmony"
                  },
                  "storyContext": {
                    "en": "Understand the cosmic functions of creation, preservation, and transformation through the Trimurti and their divine consorts Saraswati, Lakshmi, and Parvati.",
                    "sw": "Mission 150: The Cosmic Trinity – Brahma, Vishnu & Shiva in Harmony"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-trimurti-cosmic",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-hre-u2",
              "strandId": "strand-g6-hre-paramatma",
              "code": "HRE-G6-STR-01-SS2",
              "title": {
                "en": "The Law of Karma, Rebirth (Samsara) & Spiritual Liberation (Moksha)",
                "sw": "The Law of Karma, Rebirth (Samsara) & Spiritual Liberation (Moksha)"
              },
              "description": {
                "en": "The infallible spiritual laws governing the universe and individual souls: The Law of Karma (moral cause and effect, \"as you sow, so shall you reap\"); moral autonomy and individual responsibility; the three classifications of Karma: Sanchita Karma (accumulated warehouse of past deeds), Prarabdha Karma (portion bearing fruit in the current lifetime), and Kriyamana / Agami Karma (actions chosen and performed in the present moment shaping future destiny); the eternal nature of the soul (Atman) as distinct from the perishable physical body; the cycle of birth, death, and transmigration (Samsara); and the supreme spiritual goal of Moksha (liberation from the cycle of rebirth, self-realization, and eternal union with Paramatma).",
                "sw": "The infallible spiritual laws governing the universe and individual souls: The Law of Karma (moral cause and effect, \"as you sow, so shall you reap\"); moral autonomy and individual responsibility; the three classifications of Karma: Sanchita Karma (accumulated warehouse of past deeds), Prarabdha Karma (portion bearing fruit in the current lifetime), and Kriyamana / Agami Karma (actions chosen and performed in the present moment shaping future destiny); the eternal nature of the soul (Atman) as distinct from the perishable physical body; the cycle of birth, death, and transmigration (Samsara); and the supreme spiritual goal of Moksha (liberation from the cycle of rebirth, self-realization, and eternal union with Paramatma)."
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
                  "id": "mission-g6-hre-u2-m1",
                  "subStrandId": "substrand-g6-hre-u2",
                  "order": 1,
                  "title": {
                    "en": "Mission 151: The Scales of Action – Sanchita, Prarabdha & Kriyamana Karma",
                    "sw": "Mission 151: The Scales of Action – Sanchita, Prarabdha & Kriyamana Karma"
                  },
                  "description": {
                    "en": "Master the three dimensions of Karma, dispel fatalism, and learn how conscious present choices shape personal character and future destiny.",
                    "sw": "Mission 151: The Scales of Action – Sanchita, Prarabdha & Kriyamana Karma"
                  },
                  "storyContext": {
                    "en": "Master the three dimensions of Karma, dispel fatalism, and learn how conscious present choices shape personal character and future destiny.",
                    "sw": "Mission 151: The Scales of Action – Sanchita, Prarabdha & Kriyamana Karma"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-law-of-karma",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u2-m2",
                  "subStrandId": "substrand-g6-hre-u2",
                  "order": 2,
                  "title": {
                    "en": "Mission 152: Soul’s Awakening – The Immortal Atman, Samsara & Moksha",
                    "sw": "Mission 152: Soul’s Awakening – The Immortal Atman, Samsara & Moksha"
                  },
                  "description": {
                    "en": "Discover the indestructible nature of the soul, the wheel of transmigration, and the supreme spiritual liberation of Moksha.",
                    "sw": "Mission 152: Soul’s Awakening – The Immortal Atman, Samsara & Moksha"
                  },
                  "storyContext": {
                    "en": "Discover the indestructible nature of the soul, the wheel of transmigration, and the supreme spiritual liberation of Moksha.",
                    "sw": "Mission 152: Soul’s Awakening – The Immortal Atman, Samsara & Moksha"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-moksha-atman",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-hre-scriptures",
          "subjectId": "la-hre-g6",
          "code": "HRE-G6-STR-02",
          "title": {
            "en": "Sacred Scriptures, Epic Wisdom and Vedic Mantras",
            "sw": "Maandiko Matakatifu, Hekima ya Kina na Mantras za Kiveda"
          },
          "description": {
            "en": "Exploring profound teachings from the Bhagavad Gita (Lord Krishna’s counsel to Arjuna on Kurukshetra, Nishkama Karma / selfless action, and mental equanimity), moral lessons of duty and loyalty in the Ramayana, and chanting and reflecting on sacred Vedic mantras (Mahamrityunjaya, Pavamana / Asato Ma Sadgamaya, and Shanti Mantras) for peace and healing.",
            "sw": "Maandiko Matakatifu, Hekima ya Kina na Mantras za Kiveda"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-hre-u3",
              "strandId": "strand-g6-hre-scriptures",
              "code": "HRE-G6-STR-02-SS1",
              "title": {
                "en": "The Bhagavad Gita: Kurukshetra, Nishkama Karma & Equanimity (Samatvam)",
                "sw": "The Bhagavad Gita: Kurukshetra, Nishkama Karma & Equanimity (Samatvam)"
              },
              "description": {
                "en": "Profound philosophical guidance from the Bhagavad Gita (the Song of God): The battlefield setting of Kurukshetra between the Pandavas and Kauravas; Arjuna’s deep sorrow, inner moral conflict, and dejection (Vishada); Lord Krishna assuming the role of the Divine Charioteer (Parthasarathi) delivering divine wisdom; core concepts of Swadharma (one’s righteous duty according to station); Nishkama Karma (performing duty selflessly without selfish fixation on fruits/rewards - Chapter 2, Verse 47: \"Karmanye vadikaraste ma phaleshu kadachana\"); Samatvam (equanimity of mind across success and failure, pleasure and pain); and the ideals of a Sthitaprajna (a person of steady, undisturbed spiritual wisdom).",
                "sw": "Profound philosophical guidance from the Bhagavad Gita (the Song of God): The battlefield setting of Kurukshetra between the Pandavas and Kauravas; Arjuna’s deep sorrow, inner moral conflict, and dejection (Vishada); Lord Krishna assuming the role of the Divine Charioteer (Parthasarathi) delivering divine wisdom; core concepts of Swadharma (one’s righteous duty according to station); Nishkama Karma (performing duty selflessly without selfish fixation on fruits/rewards - Chapter 2, Verse 47: \"Karmanye vadikaraste ma phaleshu kadachana\"); Samatvam (equanimity of mind across success and failure, pleasure and pain); and the ideals of a Sthitaprajna (a person of steady, undisturbed spiritual wisdom)."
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
                  "id": "mission-g6-hre-u3-m1",
                  "subStrandId": "substrand-g6-hre-u3",
                  "order": 1,
                  "title": {
                    "en": "Mission 153: The Chariot of Wisdom – Kurukshetra & Arjuna’s Dilemma",
                    "sw": "Mission 153: The Chariot of Wisdom – Kurukshetra & Arjuna’s Dilemma"
                  },
                  "description": {
                    "en": "Enter the battlefield of Kurukshetra, analyze Arjuna’s moral crisis, understand Krishna as the Divine Charioteer, and decode the chariot symbolism.",
                    "sw": "Mission 153: The Chariot of Wisdom – Kurukshetra & Arjuna’s Dilemma"
                  },
                  "storyContext": {
                    "en": "Enter the battlefield of Kurukshetra, analyze Arjuna’s moral crisis, understand Krishna as the Divine Charioteer, and decode the chariot symbolism.",
                    "sw": "Mission 153: The Chariot of Wisdom – Kurukshetra & Arjuna’s Dilemma"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-gita-charioteer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u3-m2",
                  "subStrandId": "substrand-g6-hre-u3",
                  "order": 2,
                  "title": {
                    "en": "Mission 154: The Art of Action – Nishkama Karma & The Sthitaprajna Mind",
                    "sw": "Mission 154: The Art of Action – Nishkama Karma & The Sthitaprajna Mind"
                  },
                  "description": {
                    "en": "Master the famous Verse 2:47 on duty without fruit attachment, practice Samatvam equanimity, and emulate the steady wisdom of a Sthitaprajna.",
                    "sw": "Mission 154: The Art of Action – Nishkama Karma & The Sthitaprajna Mind"
                  },
                  "storyContext": {
                    "en": "Master the famous Verse 2:47 on duty without fruit attachment, practice Samatvam equanimity, and emulate the steady wisdom of a Sthitaprajna.",
                    "sw": "Mission 154: The Art of Action – Nishkama Karma & The Sthitaprajna Mind"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-nishkama-karma",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-hre-u4",
              "strandId": "strand-g6-hre-scriptures",
              "code": "HRE-G6-STR-02-SS2",
              "title": {
                "en": "The Ramayana: Dharma, Loyalty, Servant Leadership & Triumph over Ego",
                "sw": "The Ramayana: Dharma, Loyalty, Servant Leadership & Triumph over Ego"
              },
              "description": {
                "en": "The timeless epic composed by Sage Valmiki: Lord Rama as Maryada Purushottama (the ideal human being personifying Dharma); filial duty and honouring parents (accepting 14 years in exile to honor King Dasharatha’s word); Sita’s steadfast virtue and spiritual fortitude; Lakshmana’s selfless service and Bharata’s righteous stewardship (placing Rama’s wooden sandals/Padukas on the throne of Ayodhya); Lord Hanuman as the supreme embodiment of Bhakti (devotion), humility, intelligence, and selfless servant leadership; Jatayu’s noble sacrifice defending Sita against Ravana; Ravana’s downfall illustrating how intellectual brilliance turns destructive when corrupted by pride, greed, and ego (Ahankara); and the supreme triumph of Dharma over Adharma.",
                "sw": "The timeless epic composed by Sage Valmiki: Lord Rama as Maryada Purushottama (the ideal human being personifying Dharma); filial duty and honouring parents (accepting 14 years in exile to honor King Dasharatha’s word); Sita’s steadfast virtue and spiritual fortitude; Lakshmana’s selfless service and Bharata’s righteous stewardship (placing Rama’s wooden sandals/Padukas on the throne of Ayodhya); Lord Hanuman as the supreme embodiment of Bhakti (devotion), humility, intelligence, and selfless servant leadership; Jatayu’s noble sacrifice defending Sita against Ravana; Ravana’s downfall illustrating how intellectual brilliance turns destructive when corrupted by pride, greed, and ego (Ahankara); and the supreme triumph of Dharma over Adharma."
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
                  "id": "mission-g6-hre-u4-m1",
                  "subStrandId": "substrand-g6-hre-u4",
                  "order": 1,
                  "title": {
                    "en": "Mission 155: The Ideal Soul – Lord Rama, Sita & Fraternal Loyalty",
                    "sw": "Mission 155: The Ideal Soul – Lord Rama, Sita & Fraternal Loyalty"
                  },
                  "description": {
                    "en": "Explore Maryada Purushottama, Rama’s exile for parental truth, Sita’s fortitude, and the selfless governance of Bharata through Rama’s Padukas.",
                    "sw": "Mission 155: The Ideal Soul – Lord Rama, Sita & Fraternal Loyalty"
                  },
                  "storyContext": {
                    "en": "Explore Maryada Purushottama, Rama’s exile for parental truth, Sita’s fortitude, and the selfless governance of Bharata through Rama’s Padukas.",
                    "sw": "Mission 155: The Ideal Soul – Lord Rama, Sita & Fraternal Loyalty"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-ramayana-dharma",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u4-m2",
                  "subStrandId": "substrand-g6-hre-u4",
                  "order": 2,
                  "title": {
                    "en": "Mission 156: Courage and Humility – Hanuman, Jatayu & Triumph of Dharma",
                    "sw": "Mission 156: Courage and Humility – Hanuman, Jatayu & Triumph of Dharma"
                  },
                  "description": {
                    "en": "Learn servant leadership from Hanuman, chivalrous courage from Jatayu, understand the fatal flaw of Ravana’s ego, and celebrate Dharma’s victory.",
                    "sw": "Mission 156: Courage and Humility – Hanuman, Jatayu & Triumph of Dharma"
                  },
                  "storyContext": {
                    "en": "Learn servant leadership from Hanuman, chivalrous courage from Jatayu, understand the fatal flaw of Ravana’s ego, and celebrate Dharma’s victory.",
                    "sw": "Mission 156: Courage and Humility – Hanuman, Jatayu & Triumph of Dharma"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-hanuman-sewa",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-hre-u5",
              "strandId": "strand-g6-hre-scriptures",
              "code": "HRE-G6-STR-02-SS3",
              "title": {
                "en": "Sacred Vedic Mantras & Prayers: Mahamrityunjaya, Pavamana & Shanti Mantras",
                "sw": "Sacred Vedic Mantras & Prayers: Mahamrityunjaya, Pavamana & Shanti Mantras"
              },
              "description": {
                "en": "The transformative power of sacred Sanskrit sound vibrations (Vedic Mantras) for mental clarity, spiritual upliftment, and universal peace: The Mahamrityunjaya Mantra from the Rig Veda (7.59.12) dedicated to Tryambaka (Lord Shiva) for healing, inner resilience, and release from spiritual bondage; the profound Pavamana Abhyaroha Mantra from the Brihadaranyaka Upanishad (1.3.28) petitioning guidance from untruth to Truth, darkness to Light, and mortality to Immortality; the cosmic Shanti Mantras invoking threefold peace (Adhyatmika, Adhibhautika, Adhidevika) for the sky, space, earth, waters, herbs, and all beings; chanting universal benedictions (\"Sarve bhavantu sukhinah\") promoting health, happiness, and freedom from grief across all creation.",
                "sw": "The transformative power of sacred Sanskrit sound vibrations (Vedic Mantras) for mental clarity, spiritual upliftment, and universal peace: The Mahamrityunjaya Mantra from the Rig Veda (7.59.12) dedicated to Tryambaka (Lord Shiva) for healing, inner resilience, and release from spiritual bondage; the profound Pavamana Abhyaroha Mantra from the Brihadaranyaka Upanishad (1.3.28) petitioning guidance from untruth to Truth, darkness to Light, and mortality to Immortality; the cosmic Shanti Mantras invoking threefold peace (Adhyatmika, Adhibhautika, Adhidevika) for the sky, space, earth, waters, herbs, and all beings; chanting universal benedictions (\"Sarve bhavantu sukhinah\") promoting health, happiness, and freedom from grief across all creation."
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
                  "id": "mission-g6-hre-u5-m1",
                  "subStrandId": "substrand-g6-hre-u5",
                  "order": 1,
                  "title": {
                    "en": "Mission 157: Chants of Light – Mahamrityunjaya & Pavamana Prayers",
                    "sw": "Mission 157: Chants of Light – Mahamrityunjaya & Pavamana Prayers"
                  },
                  "description": {
                    "en": "Chant and reflect on the healing vibrations of the Mahamrityunjaya Mantra and petition divine guidance from darkness to light with the Pavamana prayer.",
                    "sw": "Mission 157: Chants of Light – Mahamrityunjaya & Pavamana Prayers"
                  },
                  "storyContext": {
                    "en": "Chant and reflect on the healing vibrations of the Mahamrityunjaya Mantra and petition divine guidance from darkness to light with the Pavamana prayer.",
                    "sw": "Mission 157: Chants of Light – Mahamrityunjaya & Pavamana Prayers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-sacred-mantras",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u5-m2",
                  "subStrandId": "substrand-g6-hre-u5",
                  "order": 2,
                  "title": {
                    "en": "Mission 158: Triple Peace – The Shanti Patha & Sarve Bhavantu",
                    "sw": "Mission 158: Triple Peace – The Shanti Patha & Sarve Bhavantu"
                  },
                  "description": {
                    "en": "Understand the three dimensions of Shanti, pray for cosmic harmony across nature and water, and embrace the universal well-being of all creation.",
                    "sw": "Mission 158: Triple Peace – The Shanti Patha & Sarve Bhavantu"
                  },
                  "storyContext": {
                    "en": "Understand the three dimensions of Shanti, pray for cosmic harmony across nature and water, and embrace the universal well-being of all creation.",
                    "sw": "Mission 158: Triple Peace – The Shanti Patha & Sarve Bhavantu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-shanti-peace",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-hre-virtues",
          "subjectId": "la-hre-g6",
          "code": "HRE-G6-STR-03",
          "title": {
            "en": "Sadachar (Virtues), Niyamas, Yoga and Environmental Stewardship",
            "sw": "Sadachar (Maadili), Niyamas, Yoga na Utunzaji wa Mazingira"
          },
          "description": {
            "en": "Internalizing moral disciplines through the Five Niyamas (Shaucha, Santosha, Tapas, Svadhyaya, Ishvara Pranidhana), foundational practices of Ashtanga Yoga for mental focus and wellness (Asanas, Pranayama), and living the universal Vedic ethic of Vasudhaiva Kutumbakam (the world is one family) through reverent care of Mother Earth (Prakriti), sacred flora and fauna, and water bodies.",
            "sw": "Sadachar (Maadili), Niyamas, Yoga na Utunzaji wa Mazingira"
          },
          "icon": "heart",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-hre-u6",
              "strandId": "strand-g6-hre-virtues",
              "code": "HRE-G6-STR-03-SS1",
              "title": {
                "en": "The Five Niyamas: Personal Observances for Character & Self-Purification",
                "sw": "The Five Niyamas: Personal Observances for Character & Self-Purification"
              },
              "description": {
                "en": "The second limb of Patanjali’s classical Ashtanga Yoga: The Five Niyamas (internal disciplines and positive habits for personal self-mastery): 1) Shaucha (purity of body, clean diet, mental hygiene, freedom from hateful thoughts); 2) Santosha (contentment with what one has, celebrating others’ blessings, resisting peer-driven materialism); 3) Tapas (perseverance, spiritual fortitude, enduring hardships joyfully to achieve worthy goals in studies and athletics); 4) Svadhyaya (daily self-reflection, regular reading of noble inspiring scriptures, self-audit of conscience); 5) Ishvara Pranidhana (surrendering egoistic pride and dedicating all fruits of labor to God); applying the Niyamas to build integrity, resilience, and emotional balance.",
                "sw": "The second limb of Patanjali’s classical Ashtanga Yoga: The Five Niyamas (internal disciplines and positive habits for personal self-mastery): 1) Shaucha (purity of body, clean diet, mental hygiene, freedom from hateful thoughts); 2) Santosha (contentment with what one has, celebrating others’ blessings, resisting peer-driven materialism); 3) Tapas (perseverance, spiritual fortitude, enduring hardships joyfully to achieve worthy goals in studies and athletics); 4) Svadhyaya (daily self-reflection, regular reading of noble inspiring scriptures, self-audit of conscience); 5) Ishvara Pranidhana (surrendering egoistic pride and dedicating all fruits of labor to God); applying the Niyamas to build integrity, resilience, and emotional balance."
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
                  "id": "mission-g6-hre-u6-m1",
                  "subStrandId": "substrand-g6-hre-u6",
                  "order": 1,
                  "title": {
                    "en": "Mission 159: Pillars of Self-Mastery – Shaucha, Santosha & Tapas",
                    "sw": "Mission 159: Pillars of Self-Mastery – Shaucha, Santosha & Tapas"
                  },
                  "description": {
                    "en": "Master external and internal purity (Shaucha), celebrate contented joy (Santosha), and build unbreakable fortitude and study discipline through Tapas.",
                    "sw": "Mission 159: Pillars of Self-Mastery – Shaucha, Santosha & Tapas"
                  },
                  "storyContext": {
                    "en": "Master external and internal purity (Shaucha), celebrate contented joy (Santosha), and build unbreakable fortitude and study discipline through Tapas.",
                    "sw": "Mission 159: Pillars of Self-Mastery – Shaucha, Santosha & Tapas"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-niyama-purity",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u6-m2",
                  "subStrandId": "substrand-g6-hre-u6",
                  "order": 2,
                  "title": {
                    "en": "Mission 160: Mirror of the Soul – Svadhyaya & Ishvara Pranidhana",
                    "sw": "Mission 160: Mirror of the Soul – Svadhyaya & Ishvara Pranidhana"
                  },
                  "description": {
                    "en": "Cultivate honest daily introspection through Svadhyaya, dissolve egoism by dedicating work to God, and embody balanced Yogic living.",
                    "sw": "Mission 160: Mirror of the Soul – Svadhyaya & Ishvara Pranidhana"
                  },
                  "storyContext": {
                    "en": "Cultivate honest daily introspection through Svadhyaya, dissolve egoism by dedicating work to God, and embody balanced Yogic living.",
                    "sw": "Mission 160: Mirror of the Soul – Svadhyaya & Ishvara Pranidhana"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-niyama-surrender",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-hre-u7",
              "strandId": "strand-g6-hre-virtues",
              "code": "HRE-G6-STR-03-SS2",
              "title": {
                "en": "Ashtanga Yoga Basics: Asanas, Pranayama & Mental Concentration (Dharana)",
                "sw": "Ashtanga Yoga Basics: Asanas, Pranayama & Mental Concentration (Dharana)"
              },
              "description": {
                "en": "Foundations of classical Ashtanga Yoga codified by Sage Patanjali: Overview of the eight limbs (Yama, Niyama, Asana, Pranayama, Pratyahara, Dharana, Dhyana, Samadhi); foundational Asanas (physical postures) promoting spinal alignment, neuromuscular balance, balance, and flexibility (Tadasana / Mountain pose, Vrikshasana / Tree pose, Padmasana / Lotus pose, Bhujangasana / Cobra pose); Pranayama (regulation of vital life-force breath) through calming techniques like Nadi Shodhana / Anuloma Viloma (alternate nostril breathing) and Bhramari (humming bee breath); Pratyahara (sensory withdrawal from digital overstimulation) and Dharana (one-pointed mental concentration) to boost memory, focus, and emotional equilibrium during academic studies.",
                "sw": "Foundations of classical Ashtanga Yoga codified by Sage Patanjali: Overview of the eight limbs (Yama, Niyama, Asana, Pranayama, Pratyahara, Dharana, Dhyana, Samadhi); foundational Asanas (physical postures) promoting spinal alignment, neuromuscular balance, balance, and flexibility (Tadasana / Mountain pose, Vrikshasana / Tree pose, Padmasana / Lotus pose, Bhujangasana / Cobra pose); Pranayama (regulation of vital life-force breath) through calming techniques like Nadi Shodhana / Anuloma Viloma (alternate nostril breathing) and Bhramari (humming bee breath); Pratyahara (sensory withdrawal from digital overstimulation) and Dharana (one-pointed mental concentration) to boost memory, focus, and emotional equilibrium during academic studies."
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
                  "id": "mission-g6-hre-u7-m1",
                  "subStrandId": "substrand-g6-hre-u7",
                  "order": 1,
                  "title": {
                    "en": "Mission 161: Posture of Harmony – Ashtanga Yoga & Foundational Asanas",
                    "sw": "Mission 161: Posture of Harmony – Ashtanga Yoga & Foundational Asanas"
                  },
                  "description": {
                    "en": "Explore the eight limbs of Sage Patanjali, discover \"Sthira-sukham asanam\", and master postures like Tadasana, Vrikshasana, and Bhujangasana for health.",
                    "sw": "Mission 161: Posture of Harmony – Ashtanga Yoga & Foundational Asanas"
                  },
                  "storyContext": {
                    "en": "Explore the eight limbs of Sage Patanjali, discover \"Sthira-sukham asanam\", and master postures like Tadasana, Vrikshasana, and Bhujangasana for health.",
                    "sw": "Mission 161: Posture of Harmony – Ashtanga Yoga & Foundational Asanas"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-ashtanga-asanas",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u7-m2",
                  "subStrandId": "substrand-g6-hre-u7",
                  "order": 2,
                  "title": {
                    "en": "Mission 162: The Breath of Calm – Pranayama, Digital Discipline & Dharana",
                    "sw": "Mission 162: The Breath of Calm – Pranayama, Digital Discipline & Dharana"
                  },
                  "description": {
                    "en": "Practice Nadi Shodhana and Bhramari breathing to dissolve anxiety, disconnect from digital overload through Pratyahara, and sharpen focus with Dharana.",
                    "sw": "Mission 162: The Breath of Calm – Pranayama, Digital Discipline & Dharana"
                  },
                  "storyContext": {
                    "en": "Practice Nadi Shodhana and Bhramari breathing to dissolve anxiety, disconnect from digital overload through Pratyahara, and sharpen focus with Dharana.",
                    "sw": "Mission 162: The Breath of Calm – Pranayama, Digital Discipline & Dharana"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-pranayama-focus",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-hre-u8",
              "strandId": "strand-g6-hre-virtues",
              "code": "HRE-G6-STR-03-SS3",
              "title": {
                "en": "Vasudhaiva Kutumbakam & Environmental Stewardship: Prakriti, Sacred Flora & Fauna",
                "sw": "Vasudhaiva Kutumbakam & Environmental Stewardship: Prakriti, Sacred Flora & Fauna"
              },
              "description": {
                "en": "The Vedic ecological worldview uniting humanity with Mother Nature (Prakriti): The ancient philosophy of \"Vasudhaiva Kutumbakam\" (the entire earth is one single sacred family - Maha Upanishad 6.71-73); viewing Mother Earth (Bhu Mata / Prithvi) as a living, sacred entity nurtured by Paramatma; the Pancha Mahabhuta (Five Great Elements: Prithvi / Earth, Jala / Water, Agni / Fire, Vayu / Air, and Akasha / Space); reverence for sacred flora (Tulsi plant for oxygen and immunity, Peepal / Bodhi tree for 24-hour oxygen, Banyan / Vatavriksha for shelter, Neem for antibacterial purification); sacred fauna and animal protection through Ahimsa; Gau Sewa (reverence for the cow as a symbol of selfless giving and gentle motherhood); and active participation in Kenyan reforestation, clean water initiatives, and wildlife conservation.",
                "sw": "The Vedic ecological worldview uniting humanity with Mother Nature (Prakriti): The ancient philosophy of \"Vasudhaiva Kutumbakam\" (the entire earth is one single sacred family - Maha Upanishad 6.71-73); viewing Mother Earth (Bhu Mata / Prithvi) as a living, sacred entity nurtured by Paramatma; the Pancha Mahabhuta (Five Great Elements: Prithvi / Earth, Jala / Water, Agni / Fire, Vayu / Air, and Akasha / Space); reverence for sacred flora (Tulsi plant for oxygen and immunity, Peepal / Bodhi tree for 24-hour oxygen, Banyan / Vatavriksha for shelter, Neem for antibacterial purification); sacred fauna and animal protection through Ahimsa; Gau Sewa (reverence for the cow as a symbol of selfless giving and gentle motherhood); and active participation in Kenyan reforestation, clean water initiatives, and wildlife conservation."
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
                  "id": "mission-g6-hre-u8-m1",
                  "subStrandId": "substrand-g6-hre-u8",
                  "order": 1,
                  "title": {
                    "en": "Mission 163: Earth as Family – Vasudhaiva Kutumbakam & The 5 Elements",
                    "sw": "Mission 163: Earth as Family – Vasudhaiva Kutumbakam & The 5 Elements"
                  },
                  "description": {
                    "en": "Internalize the global family ideal of Vasudhaiva Kutumbakam, honor Mother Earth (Bhu Mata), and safeguard the Pancha Mahabhuta elements.",
                    "sw": "Mission 163: Earth as Family – Vasudhaiva Kutumbakam & The 5 Elements"
                  },
                  "storyContext": {
                    "en": "Internalize the global family ideal of Vasudhaiva Kutumbakam, honor Mother Earth (Bhu Mata), and safeguard the Pancha Mahabhuta elements.",
                    "sw": "Mission 163: Earth as Family – Vasudhaiva Kutumbakam & The 5 Elements"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-vasudhaiva-kutumbakam",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u8-m2",
                  "subStrandId": "substrand-g6-hre-u8",
                  "order": 2,
                  "title": {
                    "en": "Mission 164: Guardians of the Green – Sacred Trees, Gau Sewa & Ecology",
                    "sw": "Mission 164: Guardians of the Green – Sacred Trees, Gau Sewa & Ecology"
                  },
                  "description": {
                    "en": "Protect sacred trees (Tulsi, Peepal, Banyan, Neem), practice Ahimsa and Gau Sewa toward animals, and take active part in Kenyan reforestation drives.",
                    "sw": "Mission 164: Guardians of the Green – Sacred Trees, Gau Sewa & Ecology"
                  },
                  "storyContext": {
                    "en": "Protect sacred trees (Tulsi, Peepal, Banyan, Neem), practice Ahimsa and Gau Sewa toward animals, and take active part in Kenyan reforestation drives.",
                    "sw": "Mission 164: Guardians of the Green – Sacred Trees, Gau Sewa & Ecology"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-prakriti-steward",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g6-hre-festivals",
          "subjectId": "la-hre-g6",
          "code": "HRE-G6-STR-04",
          "title": {
            "en": "Sacred Festivals, Sewa and Kenyan National Coexistence",
            "sw": "Sherehe Takatifu, Sewa na Uwepo wa Pamoja wa Kitaifa nchini Kenya"
          },
          "description": {
            "en": "Spiritual significance of sacred celebrations (Diwali, Annakut, Holi, Navratri), cultural transmission, practicing selfless community service (Sewa) as divine worship (Nara Sewa Narayana Sewa), fostering inter-religious dialogue, and contributing actively to Kenyan national cohesion, charitable health camps, and educational development.",
            "sw": "Sherehe Takatifu, Sewa na Uwepo wa Pamoja wa Kitaifa nchini Kenya"
          },
          "icon": "sun",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g6-hre-u9",
              "strandId": "strand-g6-hre-festivals",
              "code": "HRE-G6-STR-04-SS1",
              "title": {
                "en": "Sacred Festivals: Diwali, Annakut, Holi, Navratri & Spiritual Symbolism",
                "sw": "Sacred Festivals: Diwali, Annakut, Holi, Navratri & Spiritual Symbolism"
              },
              "description": {
                "en": "The profound spiritual symbolism, historical narratives, and communal celebrations of major Hindu festivals: Diwali (Deepavali - the festival of lights): lighting earthen clay lamps (Diyas) to symbolize the inner light of knowledge dispelling the darkness of ignorance, celebrating Lord Rama’s return to Ayodhya, and Lakshmi Puja for spiritual and ethical prosperity; Annakut (Govardhan Puja): offering a mountain of food in gratitude to nature and communal sharing without waste; Holi (Festival of Colors): the historical devotion of child devotee Prahlada, the burning of demoness Holika (Holika Dahan) signifying the triumph of sincere faith over demonic arrogance, welcoming spring renewal and social equality; Navratri and Vijayadashami (Dussehra): honoring the nine aspects of Divine Mother Durga (Shakti), the vanquishing of the buffalo demon Mahishasura representing conquest over inner vices (lust, anger, greed), and burning effigies of Ravana commemorating the eternal triumph of Dharma.",
                "sw": "The profound spiritual symbolism, historical narratives, and communal celebrations of major Hindu festivals: Diwali (Deepavali - the festival of lights): lighting earthen clay lamps (Diyas) to symbolize the inner light of knowledge dispelling the darkness of ignorance, celebrating Lord Rama’s return to Ayodhya, and Lakshmi Puja for spiritual and ethical prosperity; Annakut (Govardhan Puja): offering a mountain of food in gratitude to nature and communal sharing without waste; Holi (Festival of Colors): the historical devotion of child devotee Prahlada, the burning of demoness Holika (Holika Dahan) signifying the triumph of sincere faith over demonic arrogance, welcoming spring renewal and social equality; Navratri and Vijayadashami (Dussehra): honoring the nine aspects of Divine Mother Durga (Shakti), the vanquishing of the buffalo demon Mahishasura representing conquest over inner vices (lust, anger, greed), and burning effigies of Ravana commemorating the eternal triumph of Dharma."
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
                  "id": "mission-g6-hre-u9-m1",
                  "subStrandId": "substrand-g6-hre-u9",
                  "order": 1,
                  "title": {
                    "en": "Mission 165: Festival of Radiance – Diwali, Lakshmi Puja & Annakut",
                    "sw": "Mission 165: Festival of Radiance – Diwali, Lakshmi Puja & Annakut"
                  },
                  "description": {
                    "en": "Kindle the inner lamp of wisdom during Diwali, understand Rama’s return, worship Lakshmi for ethical wealth, and explore the generous food sharing of Annakut.",
                    "sw": "Mission 165: Festival of Radiance – Diwali, Lakshmi Puja & Annakut"
                  },
                  "storyContext": {
                    "en": "Kindle the inner lamp of wisdom during Diwali, understand Rama’s return, worship Lakshmi for ethical wealth, and explore the generous food sharing of Annakut.",
                    "sw": "Mission 165: Festival of Radiance – Diwali, Lakshmi Puja & Annakut"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-diwali-annakut",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u9-m2",
                  "subStrandId": "substrand-g6-hre-u9",
                  "order": 2,
                  "title": {
                    "en": "Mission 166: Colors and Courage – Prahlada’s Faith, Holi & Navratri Shakti",
                    "sw": "Mission 166: Colors and Courage – Prahlada’s Faith, Holi & Navratri Shakti"
                  },
                  "description": {
                    "en": "Celebrate Prahlada’s unyielding faith at Holi, embrace spring colors of equality, and honor the nine nights of Divine Mother Durga conquering inner vices.",
                    "sw": "Mission 166: Colors and Courage – Prahlada’s Faith, Holi & Navratri Shakti"
                  },
                  "storyContext": {
                    "en": "Celebrate Prahlada’s unyielding faith at Holi, embrace spring colors of equality, and honor the nine nights of Divine Mother Durga conquering inner vices.",
                    "sw": "Mission 166: Colors and Courage – Prahlada’s Faith, Holi & Navratri Shakti"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-holi-navratri",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g6-hre-u10",
              "strandId": "strand-g6-hre-festivals",
              "code": "HRE-G6-STR-04-SS2",
              "title": {
                "en": "Sewa (Selfless Service), Inter-religious Harmony & Kenyan Nation Building",
                "sw": "Sewa (Selfless Service), Inter-religious Harmony & Kenyan Nation Building"
              },
              "description": {
                "en": "Living the sacred spiritual values of Hindu philosophy in modern civic and community life: The transformative ethic of Sewa (selfless community service) anchored in the dictum \"Nara Sewa Narayana Sewa\" (Service to humanity is worship of God); practical philanthropic institutions in Kenya (free eye cataracts surgeries, blood donation drives, dialysis centers, drought relief distributions, and school scholarship bursaries); promoting inter-religious dialogue and peaceful coexistence with Christian, Muslim, and indigenous Kenyan communities; civic responsibility, anti-corruption, environmental conservation, obeying the rule of law, and active patriotic contribution to Kenya’s national vision.",
                "sw": "Living the sacred spiritual values of Hindu philosophy in modern civic and community life: The transformative ethic of Sewa (selfless community service) anchored in the dictum \"Nara Sewa Narayana Sewa\" (Service to humanity is worship of God); practical philanthropic institutions in Kenya (free eye cataracts surgeries, blood donation drives, dialysis centers, drought relief distributions, and school scholarship bursaries); promoting inter-religious dialogue and peaceful coexistence with Christian, Muslim, and indigenous Kenyan communities; civic responsibility, anti-corruption, environmental conservation, obeying the rule of law, and active patriotic contribution to Kenya’s national vision."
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
                  "id": "mission-g6-hre-u10-m1",
                  "subStrandId": "substrand-g6-hre-u10",
                  "order": 1,
                  "title": {
                    "en": "Mission 167: Hands of Compassion – Nara Sewa Narayana Sewa in Kenya",
                    "sw": "Mission 167: Hands of Compassion – Nara Sewa Narayana Sewa in Kenya"
                  },
                  "description": {
                    "en": "Internalize service to humanity as worship of God, explore free eye clinics, blood drives, and educational bursaries transforming lives across Kenya.",
                    "sw": "Mission 167: Hands of Compassion – Nara Sewa Narayana Sewa in Kenya"
                  },
                  "storyContext": {
                    "en": "Internalize service to humanity as worship of God, explore free eye clinics, blood drives, and educational bursaries transforming lives across Kenya.",
                    "sw": "Mission 167: Hands of Compassion – Nara Sewa Narayana Sewa in Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-nara-sewa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g6-hre-u10-m2",
                  "subStrandId": "substrand-g6-hre-u10",
                  "order": 2,
                  "title": {
                    "en": "Mission 168: Patriots of Peace – Interfaith Unity & Building Kenya",
                    "sw": "Mission 168: Patriots of Peace – Interfaith Unity & Building Kenya"
                  },
                  "description": {
                    "en": "Promote Sarva Dharma Sambhava, collaborate across diverse faiths for peace, uphold the rule of law, and dedicate your talents to a flourishing Kenya.",
                    "sw": "Mission 168: Patriots of Peace – Interfaith Unity & Building Kenya"
                  },
                  "storyContext": {
                    "en": "Promote Sarva Dharma Sambhava, collaborate across diverse faiths for peace, uphold the rule of law, and dedicate your talents to a flourishing Kenya.",
                    "sw": "Mission 168: Patriots of Peace – Interfaith Unity & Building Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 45,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-g6-hre-kenya-patriot",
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
