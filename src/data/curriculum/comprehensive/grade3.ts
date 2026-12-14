export const comprehensiveGrade3: any = {
  "id": "grade-3",
  "code": "G3",
  "name": {
    "en": "Grade 3",
    "sw": "Gredi ya 3"
  },
  "band": "LOWER_PRIMARY",
  "description": {
    "en": "Foundational literacy, numeracy and environmental awareness.",
    "sw": "Mtaala wa Grade 3 kulingana na KICD."
  },
  "order": 3,
  "subjects": [
    {
      "id": "la-g3-math",
      "gradeId": "grade-3",
      "code": "MATH-ACT-G3",
      "title": {
        "en": "Mathematical Activities",
        "sw": "Shughuli za Hisabati"
      },
      "description": {
        "en": "Numbers, addition, subtraction within 1,000, simple multiplication, division, fractions, measurements, and geometry.",
        "sw": "Mtaala wa Shughuli za Hisabati kwa Grade 3"
      },
      "icon": "Calculator",
      "color": "#10b981",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 1,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-math-numbers",
          "subjectId": "la-g3-math",
          "code": "MATH-G3-STR-01",
          "title": {
            "en": "Numbers & Operations",
            "sw": "Nambari na Matendo Yake"
          },
          "description": {
            "en": "Whole numbers up to 1,000, addition, subtraction, multiplication, division, and fractions with practical daily Kenyan models.",
            "sw": "Nambari na Matendo Yake"
          },
          "icon": "hash",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-math-u3",
              "strandId": "strand-g3-math-numbers",
              "code": "MATH-G3-STR-01-SS1",
              "title": {
                "en": "Subtraction within 1,000",
                "sw": "Subtraction within 1,000"
              },
              "description": {
                "en": "Subtracting up to 3-digit numbers with and without regrouping in authentic Kenyan markets, transport, and shamba contexts.",
                "sw": "Subtracting up to 3-digit numbers with and without regrouping in authentic Kenyan markets, transport, and shamba contexts."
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
                  "id": "mission-g3-math-u3-01",
                  "subStrandId": "substrand-g3-math-u3",
                  "order": 1,
                  "title": {
                    "en": "Kongowea Crates: Subtraction Without Regrouping",
                    "sw": "Mizinga ya Kongowea: Kutoa Bila Kubadili"
                  },
                  "description": {
                    "en": "Help Juma count remaining crates of sweet coastal mangoes, sacks of cabbage, and pineapples at Kongowea wholesale market.",
                    "sw": "Mizinga ya Kongowea: Kutoa Bila Kubadili"
                  },
                  "storyContext": {
                    "en": "Help Juma count remaining crates of sweet coastal mangoes, sacks of cabbage, and pineapples at Kongowea wholesale market.",
                    "sw": "Mizinga ya Kongowea: Kutoa Bila Kubadili"
                  },
                  "characterName": "Juma",
                  "characterAvatar": "lion",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-kongowea-counter",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u3-02",
                  "subStrandId": "substrand-g3-math-u3",
                  "order": 2,
                  "title": {
                    "en": "Duka Balance: Subtraction With Regrouping",
                    "sw": "Baki ya Duka: Kutoa Kwa Kubadili"
                  },
                  "description": {
                    "en": "Assist Amina at the community kiosk as she calculates stock balances with regrouping across tens and hundreds.",
                    "sw": "Baki ya Duka: Kutoa Kwa Kubadili"
                  },
                  "storyContext": {
                    "en": "Assist Amina at the community kiosk as she calculates stock balances with regrouping across tens and hundreds.",
                    "sw": "Baki ya Duka: Kutoa Kwa Kubadili"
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
                  "badgeUnlockId": "badge-regrouping-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u4",
              "strandId": "strand-g3-math-numbers",
              "code": "MATH-G3-STR-01-SS2",
              "title": {
                "en": "Simple Multiplication",
                "sw": "Simple Multiplication"
              },
              "description": {
                "en": "Multiplication as repeated addition, equal grouping, arrays, and multiplication tables of 2, 3, 4, 5, and 10 in Kenyan daily contexts.",
                "sw": "Multiplication as repeated addition, equal grouping, arrays, and multiplication tables of 2, 3, 4, 5, and 10 in Kenyan daily contexts."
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
                  "id": "mission-g3-math-u4-01",
                  "subStrandId": "substrand-g3-math-u4",
                  "order": 1,
                  "title": {
                    "en": "Shamba Arrays: Repeated Addition",
                    "sw": "Safu za Shamba: Kujumlisha Mara kwa Mara"
                  },
                  "description": {
                    "en": "Help Amina organize seedlings, count eggs in cartons, and calculate equal groups in the family shamba.",
                    "sw": "Safu za Shamba: Kujumlisha Mara kwa Mara"
                  },
                  "storyContext": {
                    "en": "Help Amina organize seedlings, count eggs in cartons, and calculate equal groups in the family shamba.",
                    "sw": "Safu za Shamba: Kujumlisha Mara kwa Mara"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-array-architect",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u4-02",
                  "subStrandId": "substrand-g3-math-u4",
                  "order": 2,
                  "title": {
                    "en": "Duka Tables: Times 2, 3, 4, 5, 10",
                    "sw": "Jedwali za Duka: Mara 2, 3, 4, 5, 10"
                  },
                  "description": {
                    "en": "Join Mwangi at the fruit stall to master multiplication tables of 2, 3, 4, 5, and 10 for quick market trade.",
                    "sw": "Jedwali za Duka: Mara 2, 3, 4, 5, 10"
                  },
                  "storyContext": {
                    "en": "Join Mwangi at the fruit stall to master multiplication tables of 2, 3, 4, 5, and 10 for quick market trade.",
                    "sw": "Jedwali za Duka: Mara 2, 3, 4, 5, 10"
                  },
                  "characterName": "Mwangi",
                  "characterAvatar": "lion",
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
                  "badgeUnlockId": "badge-table-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u5",
              "strandId": "strand-g3-math-numbers",
              "code": "MATH-G3-STR-01-SS3",
              "title": {
                "en": "Division (Equal Sharing & Grouping)",
                "sw": "Division (Equal Sharing & Grouping)"
              },
              "description": {
                "en": "Division as equal sharing and repeated subtraction, dividing 2-digit numbers by 2, 3, 4, 5, and 10 without remainder in Kenyan everyday settings.",
                "sw": "Division as equal sharing and repeated subtraction, dividing 2-digit numbers by 2, 3, 4, 5, and 10 without remainder in Kenyan everyday settings."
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
                  "id": "mission-g3-math-u5-01",
                  "subStrandId": "substrand-g3-math-u5",
                  "order": 1,
                  "title": {
                    "en": "Sharing Mangoes Fairly",
                    "sw": "Kugawana Maembe kwa Haki"
                  },
                  "description": {
                    "en": "Help Zawadi distribute mangoes, pencils, and exercise books equally among pupils in class.",
                    "sw": "Kugawana Maembe kwa Haki"
                  },
                  "storyContext": {
                    "en": "Help Zawadi distribute mangoes, pencils, and exercise books equally among pupils in class.",
                    "sw": "Kugawana Maembe kwa Haki"
                  },
                  "characterName": "Zawadi",
                  "characterAvatar": "gazelle",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-fair-sharer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u5-02",
                  "subStrandId": "substrand-g3-math-u5",
                  "order": 2,
                  "title": {
                    "en": "Dairy Milk Packs: Division by 2, 3, 4, 5, 10",
                    "sw": "Maziwa ya Ushirika: Kugawanya kwa 2, 3, 4, 5, 10"
                  },
                  "description": {
                    "en": "Work with Mwalimu Peter at the dairy cooperative to pack milk cartons and supplies using repeated subtraction.",
                    "sw": "Maziwa ya Ushirika: Kugawanya kwa 2, 3, 4, 5, 10"
                  },
                  "storyContext": {
                    "en": "Work with Mwalimu Peter at the dairy cooperative to pack milk cartons and supplies using repeated subtraction.",
                    "sw": "Maziwa ya Ushirika: Kugawanya kwa 2, 3, 4, 5, 10"
                  },
                  "characterName": "Mwalimu Peter",
                  "characterAvatar": "elephant",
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
                  "badgeUnlockId": "badge-division-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u6",
              "strandId": "strand-g3-math-numbers",
              "code": "MATH-G3-STR-01-SS4",
              "title": {
                "en": "Fractions (Halves, Quarters & Eighths)",
                "sw": "Fractions (Halves, Quarters & Eighths)"
              },
              "description": {
                "en": "Identifying, naming, and finding halves (1/2), quarters (1/4), and eighths (1/8) of whole shapes and groups in Kenyan settings.",
                "sw": "Identifying, naming, and finding halves (1/2), quarters (1/4), and eighths (1/8) of whole shapes and groups in Kenyan settings."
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
                  "id": "mission-g3-math-u6-01",
                  "subStrandId": "substrand-g3-math-u6",
                  "order": 1,
                  "title": {
                    "en": "Chapati Slices: Halves, Quarters & Eighths",
                    "sw": "Vipande vya Chapati: Nusu, Robo na Subui"
                  },
                  "description": {
                    "en": "Help Halima cut and share fresh chapatis and mandazis into equal halves, quarters, and eighths.",
                    "sw": "Vipande vya Chapati: Nusu, Robo na Subui"
                  },
                  "storyContext": {
                    "en": "Help Halima cut and share fresh chapatis and mandazis into equal halves, quarters, and eighths.",
                    "sw": "Vipande vya Chapati: Nusu, Robo na Subui"
                  },
                  "characterName": "Halima",
                  "characterAvatar": "cheetah",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-fraction-slicer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u6-02",
                  "subStrandId": "substrand-g3-math-u6",
                  "order": 2,
                  "title": {
                    "en": "Shamba Flocks: Fractions of a Set",
                    "sw": "Mifugo ya Shamba: Sehemu ya Kikundi"
                  },
                  "description": {
                    "en": "Calculate halves, quarters, and eighths of sheep flocks, fruit baskets, and eggs with Kiptoo.",
                    "sw": "Mifugo ya Shamba: Sehemu ya Kikundi"
                  },
                  "storyContext": {
                    "en": "Calculate halves, quarters, and eighths of sheep flocks, fruit baskets, and eggs with Kiptoo.",
                    "sw": "Mifugo ya Shamba: Sehemu ya Kikundi"
                  },
                  "characterName": "Kiptoo",
                  "characterAvatar": "gazelle",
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
                  "badgeUnlockId": "badge-fraction-pastoralist",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-math-measurement",
          "subjectId": "la-g3-math",
          "code": "MATH-G3-STR-02",
          "title": {
            "en": "Measurement",
            "sw": "Vipimo"
          },
          "description": {
            "en": "Length, mass, capacity, time, and Kenyan currency with practical estimation and standard units.",
            "sw": "Vipimo"
          },
          "icon": "ruler",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-math-u7",
              "strandId": "strand-g3-math-measurement",
              "code": "MATH-G3-STR-02-SS1",
              "title": {
                "en": "Length (Non-Standard Units & The Metre)",
                "sw": "Length (Non-Standard Units & The Metre)"
              },
              "description": {
                "en": "Measuring and estimating length using non-standard body units (handspan, strides) and the standard unit metre (m) in everyday surroundings.",
                "sw": "Measuring and estimating length using non-standard body units (handspan, strides) and the standard unit metre (m) in everyday surroundings."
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
                  "id": "mission-g3-math-u7-01",
                  "subStrandId": "substrand-g3-math-u7",
                  "order": 1,
                  "title": {
                    "en": "Playground Paces: Non-Standard Units",
                    "sw": "Hatua za Uwanjani: Vipimo Visivyo Rasmi"
                  },
                  "description": {
                    "en": "Explore the school compound with Achieng using handspans, foot strides, and sticks to estimate lengths.",
                    "sw": "Hatua za Uwanjani: Vipimo Visivyo Rasmi"
                  },
                  "storyContext": {
                    "en": "Explore the school compound with Achieng using handspans, foot strides, and sticks to estimate lengths.",
                    "sw": "Hatua za Uwanjani: Vipimo Visivyo Rasmi"
                  },
                  "characterName": "Achieng",
                  "characterAvatar": "gazelle",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-stride-measurer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u7-02",
                  "subStrandId": "substrand-g3-math-u7",
                  "order": 2,
                  "title": {
                    "en": "Fundi's Workshop: The Standard Metre Rule",
                    "sw": "Karakana ya Fundi: Rula Rasmi ya Mita"
                  },
                  "description": {
                    "en": "Help Fundi Omondi build desks, measure football pitches, and plant flower beds using the 1-metre rule.",
                    "sw": "Karakana ya Fundi: Rula Rasmi ya Mita"
                  },
                  "storyContext": {
                    "en": "Help Fundi Omondi build desks, measure football pitches, and plant flower beds using the 1-metre rule.",
                    "sw": "Karakana ya Fundi: Rula Rasmi ya Mita"
                  },
                  "characterName": "Fundi Omondi",
                  "characterAvatar": "elephant",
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
                  "badgeUnlockId": "badge-master-builder",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u8",
              "strandId": "strand-g3-math-measurement",
              "code": "MATH-G3-STR-02-SS2",
              "title": {
                "en": "Mass (Comparing Mass & The Kilogram)",
                "sw": "Mass (Comparing Mass & The Kilogram)"
              },
              "description": {
                "en": "Comparing mass using balance scales and non-standard objects, and measuring with the standard unit kilogram (kg) in Kenyan markets.",
                "sw": "Comparing mass using balance scales and non-standard objects, and measuring with the standard unit kilogram (kg) in Kenyan markets."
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
                  "id": "mission-g3-math-u8-01",
                  "subStrandId": "substrand-g3-math-u8",
                  "order": 1,
                  "title": {
                    "en": "Wakulima Scales: Comparing Mass",
                    "sw": "Mizani ya Wakulima: Kulinganisha Uzito"
                  },
                  "description": {
                    "en": "Help Wanjiku compare the mass of pumpkins, onions, and cabbages using simple beam balance scales.",
                    "sw": "Mizani ya Wakulima: Kulinganisha Uzito"
                  },
                  "storyContext": {
                    "en": "Help Wanjiku compare the mass of pumpkins, onions, and cabbages using simple beam balance scales.",
                    "sw": "Mizani ya Wakulima: Kulinganisha Uzito"
                  },
                  "characterName": "Wanjiku",
                  "characterAvatar": "cheetah",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-balance-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u8-02",
                  "subStrandId": "substrand-g3-math-u8",
                  "order": 2,
                  "title": {
                    "en": "Duka Kilograms: Measuring with the kg",
                    "sw": "Kilo za Duka: Kupima kwa Kilogramu"
                  },
                  "description": {
                    "en": "Calculate kilograms of maize flour, sugar, and rice for customers at Juma's community shop.",
                    "sw": "Kilo za Duka: Kupima kwa Kilogramu"
                  },
                  "storyContext": {
                    "en": "Calculate kilograms of maize flour, sugar, and rice for customers at Juma's community shop.",
                    "sw": "Kilo za Duka: Kupima kwa Kilogramu"
                  },
                  "characterName": "Juma",
                  "characterAvatar": "lion",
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
                  "badgeUnlockId": "badge-kilogram-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u9",
              "strandId": "strand-g3-math-measurement",
              "code": "MATH-G3-STR-02-SS3",
              "title": {
                "en": "Capacity (Comparing & The Litre)",
                "sw": "Capacity (Comparing & The Litre)"
              },
              "description": {
                "en": "Comparing capacity using everyday containers and measuring liquid volume using the standard unit litre (l) in domestic and school settings.",
                "sw": "Comparing capacity using everyday containers and measuring liquid volume using the standard unit litre (l) in domestic and school settings."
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
                  "id": "mission-g3-math-u9-01",
                  "subStrandId": "substrand-g3-math-u9",
                  "order": 1,
                  "title": {
                    "en": "Water Wells: Comparing Capacity",
                    "sw": "Visima vya Maji: Kulinganisha Ujazo"
                  },
                  "description": {
                    "en": "Explore containers at the community borehole with Chebet to compare cups, pots, and buckets.",
                    "sw": "Visima vya Maji: Kulinganisha Ujazo"
                  },
                  "storyContext": {
                    "en": "Explore containers at the community borehole with Chebet to compare cups, pots, and buckets.",
                    "sw": "Visima vya Maji: Kulinganisha Ujazo"
                  },
                  "characterName": "Chebet",
                  "characterAvatar": "gazelle",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-water-carrier",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u9-02",
                  "subStrandId": "substrand-g3-math-u9",
                  "order": 2,
                  "title": {
                    "en": "Milk ATM: Measuring with the Litre",
                    "sw": "Mashine ya Maziwa: Kupima kwa Lita"
                  },
                  "description": {
                    "en": "Help Amina dispense milk, fill jerrycans, and solve litre calculations at the cooperative milk kiosk.",
                    "sw": "Mashine ya Maziwa: Kupima kwa Lita"
                  },
                  "storyContext": {
                    "en": "Help Amina dispense milk, fill jerrycans, and solve litre calculations at the cooperative milk kiosk.",
                    "sw": "Mashine ya Maziwa: Kupima kwa Lita"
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
                  "badgeUnlockId": "badge-litre-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u10",
              "strandId": "strand-g3-math-measurement",
              "code": "MATH-G3-STR-02-SS4",
              "title": {
                "en": "Time (Clock Faces, Days & Months)",
                "sw": "Time (Clock Faces, Days & Months)"
              },
              "description": {
                "en": "Telling time to the hour and half-hour on analog clocks, days of the week, and months of the year in Kenya.",
                "sw": "Telling time to the hour and half-hour on analog clocks, days of the week, and months of the year in Kenya."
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
                  "id": "mission-g3-math-u10-01",
                  "subStrandId": "substrand-g3-math-u10",
                  "order": 1,
                  "title": {
                    "en": "Clock Bell: Hours & Half-Hours",
                    "sw": "Kengele ya Saa: Saa Kamili na Nusu"
                  },
                  "description": {
                    "en": "Follow the school timetable with Brian by reading analog clock faces to the hour and half-hour.",
                    "sw": "Kengele ya Saa: Saa Kamili na Nusu"
                  },
                  "storyContext": {
                    "en": "Follow the school timetable with Brian by reading analog clock faces to the hour and half-hour.",
                    "sw": "Kengele ya Saa: Saa Kamili na Nusu"
                  },
                  "characterName": "Brian",
                  "characterAvatar": "lion",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-timekeeper",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u10-02",
                  "subStrandId": "substrand-g3-math-u10",
                  "order": 2,
                  "title": {
                    "en": "Calendar Journey: Days & Months",
                    "sw": "Safari ya Kalenda: Siku na Miezi"
                  },
                  "description": {
                    "en": "Track school terms, national holidays, and weekly routines on the calendar with Zawadi.",
                    "sw": "Safari ya Kalenda: Siku na Miezi"
                  },
                  "storyContext": {
                    "en": "Track school terms, national holidays, and weekly routines on the calendar with Zawadi.",
                    "sw": "Safari ya Kalenda: Siku na Miezi"
                  },
                  "characterName": "Zawadi",
                  "characterAvatar": "gazelle",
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
                  "badgeUnlockId": "badge-calendar-navigator",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u11",
              "strandId": "strand-g3-math-measurement",
              "code": "MATH-G3-STR-02-SS5",
              "title": {
                "en": "Kenyan Currency & Shopping within KES 1,000",
                "sw": "Kenyan Currency & Shopping within KES 1,000"
              },
              "description": {
                "en": "Identifying Kenyan coins and notes up to KES 1,000, budgeting, shopping, and calculating change in market settings.",
                "sw": "Identifying Kenyan coins and notes up to KES 1,000, budgeting, shopping, and calculating change in market settings."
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
                  "id": "mission-g3-math-u11-01",
                  "subStrandId": "substrand-g3-math-u11",
                  "order": 1,
                  "title": {
                    "en": "Currency Safari: Coins & Notes",
                    "sw": "Safari ya Sarafu: Sarafu na Noti"
                  },
                  "description": {
                    "en": "Explore Kenyan coins and banknotes up to KES 1,000 with Baraka, matching values and symbols.",
                    "sw": "Safari ya Sarafu: Sarafu na Noti"
                  },
                  "storyContext": {
                    "en": "Explore Kenyan coins and banknotes up to KES 1,000 with Baraka, matching values and symbols.",
                    "sw": "Safari ya Sarafu: Sarafu na Noti"
                  },
                  "characterName": "Baraka",
                  "characterAvatar": "lion",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-currency-collector",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u11-02",
                  "subStrandId": "substrand-g3-math-u11",
                  "order": 2,
                  "title": {
                    "en": "Market Kiosk: Shopping & Change",
                    "sw": "Kibanda cha Soko: Ununuzi na Baki"
                  },
                  "description": {
                    "en": "Help Amina buy groceries, calculate total bills, and return exact change to market shoppers.",
                    "sw": "Kibanda cha Soko: Ununuzi na Baki"
                  },
                  "storyContext": {
                    "en": "Help Amina buy groceries, calculate total bills, and return exact change to market shoppers.",
                    "sw": "Kibanda cha Soko: Ununuzi na Baki"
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
                  "badgeUnlockId": "badge-duka-accountant",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-math-geometry",
          "subjectId": "la-g3-math",
          "code": "MATH-G3-STR-03",
          "title": {
            "en": "Geometry",
            "sw": "Jiometri"
          },
          "description": {
            "en": "Straight lines, curved lines, 2D shapes, and geometric patterns in nature, architecture, and art.",
            "sw": "Jiometri"
          },
          "icon": "shapes",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-math-u12",
              "strandId": "strand-g3-math-geometry",
              "code": "MATH-G3-STR-03-SS1",
              "title": {
                "en": "Lines (Straight & Curved Lines)",
                "sw": "Lines (Straight & Curved Lines)"
              },
              "description": {
                "en": "Identifying, drawing, and modeling straight lines (vertical, horizontal, slanting) and curved lines in classroom and natural settings.",
                "sw": "Identifying, drawing, and modeling straight lines (vertical, horizontal, slanting) and curved lines in classroom and natural settings."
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
                  "id": "mission-g3-math-u12-01",
                  "subStrandId": "substrand-g3-math-u12",
                  "order": 1,
                  "title": {
                    "en": "Classroom Borders: Straight Lines",
                    "sw": "Mipaka ya Darasa: Mistari Iliyonyooka"
                  },
                  "description": {
                    "en": "Help Baraka discover vertical, horizontal, and slanting straight lines around the school compound.",
                    "sw": "Mipaka ya Darasa: Mistari Iliyonyooka"
                  },
                  "storyContext": {
                    "en": "Help Baraka discover vertical, horizontal, and slanting straight lines around the school compound.",
                    "sw": "Mipaka ya Darasa: Mistari Iliyonyooka"
                  },
                  "characterName": "Baraka",
                  "characterAvatar": "lion",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-straight-line-artist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u12-02",
                  "subStrandId": "substrand-g3-math-u12",
                  "order": 2,
                  "title": {
                    "en": "Coastal Waves: Curved Lines",
                    "sw": "Mawimbi ya Pwani: Mistari Iliyopinda"
                  },
                  "description": {
                    "en": "Follow coastal waves, rainbows, and traditional pottery curves with Amina to master curved lines.",
                    "sw": "Mawimbi ya Pwani: Mistari Iliyopinda"
                  },
                  "storyContext": {
                    "en": "Follow coastal waves, rainbows, and traditional pottery curves with Amina to master curved lines.",
                    "sw": "Mawimbi ya Pwani: Mistari Iliyopinda"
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
                  "badgeUnlockId": "badge-curve-designer",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-math-u13",
              "strandId": "strand-g3-math-geometry",
              "code": "MATH-G3-STR-03-SS2",
              "title": {
                "en": "2D Shapes & Geometric Patterns",
                "sw": "2D Shapes & Geometric Patterns"
              },
              "description": {
                "en": "Identifying, sorting, and describing rectangles, circles, triangles, and ovals by their sides and corners, and creating repeating geometric patterns.",
                "sw": "Identifying, sorting, and describing rectangles, circles, triangles, and ovals by their sides and corners, and creating repeating geometric patterns."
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
                  "id": "mission-g3-math-u13-01",
                  "subStrandId": "substrand-g3-math-u13",
                  "order": 1,
                  "title": {
                    "en": "Shape Detective: Sides & Corners",
                    "sw": "Mpelelezi wa Maumbo: Pande na Kona"
                  },
                  "description": {
                    "en": "Join Otieno to identify, count sides and corners, and sort rectangles, circles, triangles, and ovals.",
                    "sw": "Mpelelezi wa Maumbo: Pande na Kona"
                  },
                  "storyContext": {
                    "en": "Join Otieno to identify, count sides and corners, and sort rectangles, circles, triangles, and ovals.",
                    "sw": "Mpelelezi wa Maumbo: Pande na Kona"
                  },
                  "characterName": "Otieno",
                  "characterAvatar": "elephant",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-shape-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-math-u13-02",
                  "subStrandId": "substrand-g3-math-u13",
                  "order": 2,
                  "title": {
                    "en": "Kanga Weaver: Geometric Patterns",
                    "sw": "Mfumaji wa Kanga: Nakshi za Jiometri"
                  },
                  "description": {
                    "en": "Design vibrant leso and kiondo repeating patterns with Halima using geometric shapes and colors.",
                    "sw": "Mfumaji wa Kanga: Nakshi za Jiometri"
                  },
                  "storyContext": {
                    "en": "Design vibrant leso and kiondo repeating patterns with Halima using geometric shapes and colors.",
                    "sw": "Mfumaji wa Kanga: Nakshi za Jiometri"
                  },
                  "characterName": "Halima",
                  "characterAvatar": "gazelle",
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
                  "badgeUnlockId": "badge-master-patternmaker",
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
      "id": "la-g3-english",
      "gradeId": "grade-3",
      "code": "GRADE-3-ENGL",
      "title": {
        "en": "English Language Activities",
        "sw": "Shughuli za Lugha ya Kiingereza"
      },
      "description": {
        "en": "Listening and speaking, phonics and decoding, reading fluency, grammar structures, and guided writing in Kenyan contexts.",
        "sw": "Mtaala wa Shughuli za Lugha ya Kiingereza kwa Grade 3"
      },
      "icon": "BookOpen",
      "color": "#3b82f6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 2,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-eng-listening",
          "subjectId": "la-g3-english",
          "code": "ENG-G3-STR-01",
          "title": {
            "en": "Listening & Speaking",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "description": {
            "en": "Pronunciation of consonant blends, attentive listening, polite conversational etiquette, and oral story retelling.",
            "sw": "Kusikiliza na Kuzungumza"
          },
          "icon": "volume-2",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-eng-u1",
              "strandId": "strand-g3-eng-listening",
              "code": "ENG-G3-STR-01-SS1",
              "title": {
                "en": "Pronunciation, Consonant Blends & Polite Forms",
                "sw": "Pronunciation, Consonant Blends & Polite Forms"
              },
              "description": {
                "en": "Pronouncing common consonant blends (bl, cl, fl, gl, pl, sl) accurately and using polite expressions (please, excuse me, thank you, sorry) in daily conversations.",
                "sw": "Pronouncing common consonant blends (bl, cl, fl, gl, pl, sl) accurately and using polite expressions (please, excuse me, thank you, sorry) in daily conversations."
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
                  "id": "mission-g3-eng-u1-01",
                  "subStrandId": "substrand-g3-eng-u1",
                  "order": 1,
                  "title": {
                    "en": "Sound Detective: L-Blends",
                    "sw": "Mpelelezi wa Sauti: Muungano wa L"
                  },
                  "description": {
                    "en": "Join Wanjiku to hunt for words starting with bl, cl, fl, gl, pl, and sl around the school compound.",
                    "sw": "Mpelelezi wa Sauti: Muungano wa L"
                  },
                  "storyContext": {
                    "en": "Join Wanjiku to hunt for words starting with bl, cl, fl, gl, pl, and sl around the school compound.",
                    "sw": "Mpelelezi wa Sauti: Muungano wa L"
                  },
                  "characterName": "Wanjiku",
                  "characterAvatar": "cheetah",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-blend-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u1-02",
                  "subStrandId": "substrand-g3-eng-u1",
                  "order": 2,
                  "title": {
                    "en": "The Polite Market Guide",
                    "sw": "Mwongozo wa Adabu Sokoni"
                  },
                  "description": {
                    "en": "Practice using polite magic words (please, excuse me, sorry, thank you) in daily conversations with Baraka.",
                    "sw": "Mwongozo wa Adabu Sokoni"
                  },
                  "storyContext": {
                    "en": "Practice using polite magic words (please, excuse me, sorry, thank you) in daily conversations with Baraka.",
                    "sw": "Mwongozo wa Adabu Sokoni"
                  },
                  "characterName": "Baraka",
                  "characterAvatar": "lion",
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
                  "badgeUnlockId": "badge-courtesy-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-eng-u2",
              "strandId": "strand-g3-eng-listening",
              "code": "ENG-G3-STR-01-SS2",
              "title": {
                "en": "Oral Language & Narrative Retelling",
                "sw": "Oral Language & Narrative Retelling"
              },
              "description": {
                "en": "Listening attentively to Kenyan oral folk tales and short stories, answering who/what/where questions, and retelling events in chronological order.",
                "sw": "Listening attentively to Kenyan oral folk tales and short stories, answering who/what/where questions, and retelling events in chronological order."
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
                  "id": "mission-g3-eng-u2-01",
                  "subStrandId": "substrand-g3-eng-u2",
                  "order": 1,
                  "title": {
                    "en": "Hare's Tug-of-War: Story Listening",
                    "sw": "Mvutano wa Sungura: Kusikiliza Hadithi"
                  },
                  "description": {
                    "en": "Listen carefully to the folk tale of Hare, Elephant, and Hippo to uncover characters, settings, and moral wisdom.",
                    "sw": "Mvutano wa Sungura: Kusikiliza Hadithi"
                  },
                  "storyContext": {
                    "en": "Listen carefully to the folk tale of Hare, Elephant, and Hippo to uncover characters, settings, and moral wisdom.",
                    "sw": "Mvutano wa Sungura: Kusikiliza Hadithi"
                  },
                  "characterName": "Mwalimu Peter",
                  "characterAvatar": "elephant",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-story-listener",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u2-02",
                  "subStrandId": "substrand-g3-eng-u2",
                  "order": 2,
                  "title": {
                    "en": "Master Storyteller: Sequence & Retell",
                    "sw": "Msimulizi Bora: Mfuatano wa Hadithi"
                  },
                  "description": {
                    "en": "Master narrative sequencing using \"first\", \"next\", \"then\", and \"finally\" with Amina.",
                    "sw": "Msimulizi Bora: Mfuatano wa Hadithi"
                  },
                  "storyContext": {
                    "en": "Master narrative sequencing using \"first\", \"next\", \"then\", and \"finally\" with Amina.",
                    "sw": "Msimulizi Bora: Mfuatano wa Hadithi"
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
                  "badgeUnlockId": "badge-master-storyteller",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-eng-reading",
          "subjectId": "la-g3-english",
          "code": "ENG-G3-STR-02",
          "title": {
            "en": "Reading",
            "sw": "Kusoma"
          },
          "description": {
            "en": "Phonics and decoding digraphs, diphthongs, word building, sight words, and reading comprehension of short narrative and informational texts.",
            "sw": "Kusoma"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-eng-u3",
              "strandId": "strand-g3-eng-reading",
              "code": "ENG-G3-STR-02-SS1",
              "title": {
                "en": "Phonics, Digraphs & Sight Words",
                "sw": "Phonics, Digraphs & Sight Words"
              },
              "description": {
                "en": "Decoding consonant digraphs (ch, sh, th, wh), diphthongs (oi, oy), and reading Grade 3 high-frequency sight words automatically.",
                "sw": "Decoding consonant digraphs (ch, sh, th, wh), diphthongs (oi, oy), and reading Grade 3 high-frequency sight words automatically."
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
                  "id": "mission-g3-eng-u3-01",
                  "subStrandId": "substrand-g3-eng-u3",
                  "order": 1,
                  "title": {
                    "en": "Digraph Detective: ch, sh, th, wh",
                    "sw": "Mpelelezi wa Digrafu: ch, sh, th, wh"
                  },
                  "description": {
                    "en": "Hunt for words containing the special digraphs ch, sh, th, and wh across the classroom with Otieno.",
                    "sw": "Mpelelezi wa Digrafu: ch, sh, th, wh"
                  },
                  "storyContext": {
                    "en": "Hunt for words containing the special digraphs ch, sh, th, and wh across the classroom with Otieno.",
                    "sw": "Mpelelezi wa Digrafu: ch, sh, th, wh"
                  },
                  "characterName": "Otieno",
                  "characterAvatar": "elephant",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-digraph-detective",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u3-02",
                  "subStrandId": "substrand-g3-eng-u3",
                  "order": 2,
                  "title": {
                    "en": "Sight Word Safari: Fluent Reading",
                    "sw": "Msafara wa Maneno: Kusoma kwa Ufasaha"
                  },
                  "description": {
                    "en": "Master diphthongs (oi, oy) and Grade 3 high-frequency sight words to become a fast, fluent reader with Halima.",
                    "sw": "Msafara wa Maneno: Kusoma kwa Ufasaha"
                  },
                  "storyContext": {
                    "en": "Master diphthongs (oi, oy) and Grade 3 high-frequency sight words to become a fast, fluent reader with Halima.",
                    "sw": "Msafara wa Maneno: Kusoma kwa Ufasaha"
                  },
                  "characterName": "Halima",
                  "characterAvatar": "gazelle",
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
                  "badgeUnlockId": "badge-fluent-reader",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-eng-u4",
              "strandId": "strand-g3-eng-reading",
              "code": "ENG-G3-STR-02-SS2",
              "title": {
                "en": "Guided Reading & Reading Comprehension",
                "sw": "Guided Reading & Reading Comprehension"
              },
              "description": {
                "en": "Reading short narrative and informational Kenyan texts fluently and answering direct, vocabulary, and inferential comprehension questions.",
                "sw": "Reading short narrative and informational Kenyan texts fluently and answering direct, vocabulary, and inferential comprehension questions."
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
                  "id": "mission-g3-eng-u4-01",
                  "subStrandId": "substrand-g3-eng-u4",
                  "order": 1,
                  "title": {
                    "en": "Tsavo Elephant Rescue: Comprehension",
                    "sw": "Uokoaji wa Ndovu Tsavo: Ufahamu"
                  },
                  "description": {
                    "en": "Read the exciting wildlife rescue report with Brian and answer comprehension questions.",
                    "sw": "Uokoaji wa Ndovu Tsavo: Ufahamu"
                  },
                  "storyContext": {
                    "en": "Read the exciting wildlife rescue report with Brian and answer comprehension questions.",
                    "sw": "Uokoaji wa Ndovu Tsavo: Ufahamu"
                  },
                  "characterName": "Brian",
                  "characterAvatar": "lion",
                  "difficulty": 2,
                  "xpReward": 40,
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
                  "badgeUnlockId": "badge-wildlife-reader",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u4-02",
                  "subStrandId": "substrand-g3-eng-u4",
                  "order": 2,
                  "title": {
                    "en": "Harvest Day at the Shamba: Reading Clues",
                    "sw": "Mavuno shambani: Vidokezo vya Kusoma"
                  },
                  "description": {
                    "en": "Explore Chebet's harvest report to find main ideas, context clues, and inferences.",
                    "sw": "Mavuno shambani: Vidokezo vya Kusoma"
                  },
                  "storyContext": {
                    "en": "Explore Chebet's harvest report to find main ideas, context clues, and inferences.",
                    "sw": "Mavuno shambani: Vidokezo vya Kusoma"
                  },
                  "characterName": "Chebet",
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
                  "badgeUnlockId": "badge-reading-detective",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-eng-grammar",
          "subjectId": "la-g3-english",
          "code": "ENG-G3-STR-03",
          "title": {
            "en": "Language Structures and Functions",
            "sw": "Miundo ya Lugha na Sarufi"
          },
          "description": {
            "en": "Building strong grammar foundations: nouns and irregular plurals, pronouns, verbs and tenses, adjectives, prepositions, and conjunctions in everyday communication.",
            "sw": "Miundo ya Lugha na Sarufi"
          },
          "icon": "puzzle",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-eng-u5",
              "strandId": "strand-g3-eng-grammar",
              "code": "ENG-G3-STR-03-SS1",
              "title": {
                "en": "Nouns & Pronouns",
                "sw": "Nouns & Pronouns"
              },
              "description": {
                "en": "Mastering singular and plural nouns (including irregular plurals like children, teeth, feet) and personal and possessive pronouns.",
                "sw": "Mastering singular and plural nouns (including irregular plurals like children, teeth, feet) and personal and possessive pronouns."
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
                  "id": "mission-g3-eng-u5-01",
                  "subStrandId": "substrand-g3-eng-u5",
                  "order": 1,
                  "title": {
                    "en": "The Plural Parade at Maasai Mara",
                    "sw": "The Plural Parade at Maasai Mara"
                  },
                  "description": {
                    "en": "Help park ranger Kiptoo count animals and visitors by picking the exact plural form for every noun!",
                    "sw": "The Plural Parade at Maasai Mara"
                  },
                  "storyContext": {
                    "en": "Help park ranger Kiptoo count animals and visitors by picking the exact plural form for every noun!",
                    "sw": "The Plural Parade at Maasai Mara"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-plural-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u5-02",
                  "subStrandId": "substrand-g3-eng-u5",
                  "order": 2,
                  "title": {
                    "en": "The Pronoun Detective with Amani",
                    "sw": "The Pronoun Detective with Amani"
                  },
                  "description": {
                    "en": "Solve sentence mysteries in Nairobi by replacing repetitive names with the correct pronouns!",
                    "sw": "The Pronoun Detective with Amani"
                  },
                  "storyContext": {
                    "en": "Solve sentence mysteries in Nairobi by replacing repetitive names with the correct pronouns!",
                    "sw": "The Pronoun Detective with Amani"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-pronoun-detective",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-eng-u6",
              "strandId": "strand-g3-eng-grammar",
              "code": "ENG-G3-STR-03-SS2",
              "title": {
                "en": "Verbs & Tenses",
                "sw": "Verbs & Tenses"
              },
              "description": {
                "en": "Action words, present continuous tense (-ing), simple present tense, and simple past tense (regular -ed and common irregular verbs).",
                "sw": "Action words, present continuous tense (-ing), simple present tense, and simple past tense (regular -ed and common irregular verbs)."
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
                  "id": "mission-g3-eng-u6-01",
                  "subStrandId": "substrand-g3-eng-u6",
                  "order": 1,
                  "title": {
                    "en": "Action Time in Eldoret",
                    "sw": "Action Time in Eldoret"
                  },
                  "description": {
                    "en": "Catch athletes and artists in action by choosing the perfect present continuous and action verbs!",
                    "sw": "Action Time in Eldoret"
                  },
                  "storyContext": {
                    "en": "Catch athletes and artists in action by choosing the perfect present continuous and action verbs!",
                    "sw": "Action Time in Eldoret"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-action-star",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u6-02",
                  "subStrandId": "substrand-g3-eng-u6",
                  "order": 2,
                  "title": {
                    "en": "Yesterday's Journey to Naivasha",
                    "sw": "Yesterday's Journey to Naivasha"
                  },
                  "description": {
                    "en": "Travel back in time and tell exciting safari stories using accurate regular and irregular past tense verbs!",
                    "sw": "Yesterday's Journey to Naivasha"
                  },
                  "storyContext": {
                    "en": "Travel back in time and tell exciting safari stories using accurate regular and irregular past tense verbs!",
                    "sw": "Yesterday's Journey to Naivasha"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-past-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-eng-u7",
              "strandId": "strand-g3-eng-grammar",
              "code": "ENG-G3-STR-03-SS3",
              "title": {
                "en": "Adjectives & Prepositions",
                "sw": "Adjectives & Prepositions"
              },
              "description": {
                "en": "Descriptive words (color, size, shape, quality) and prepositions of position (in, on, under, behind, between, next to, across).",
                "sw": "Descriptive words (color, size, shape, quality) and prepositions of position (in, on, under, behind, between, next to, across)."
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
                  "id": "mission-g3-eng-u7-01",
                  "subStrandId": "substrand-g3-eng-u7",
                  "order": 1,
                  "title": {
                    "en": "Describing the Colorful Duka",
                    "sw": "Describing the Colorful Duka"
                  },
                  "description": {
                    "en": "Help Mama Mboga describe fresh fruits, vegetables, and woven baskets at Kongowea market using vivid adjectives!",
                    "sw": "Describing the Colorful Duka"
                  },
                  "storyContext": {
                    "en": "Help Mama Mboga describe fresh fruits, vegetables, and woven baskets at Kongowea market using vivid adjectives!",
                    "sw": "Describing the Colorful Duka"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-adjective-artist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u7-02",
                  "subStrandId": "substrand-g3-eng-u7",
                  "order": 2,
                  "title": {
                    "en": "The Great Safari Treasure Hunt",
                    "sw": "The Great Safari Treasure Hunt"
                  },
                  "description": {
                    "en": "Follow preposition clues across Kenyan wildlife trails to find hidden treasure chests and guide safari visitors!",
                    "sw": "The Great Safari Treasure Hunt"
                  },
                  "storyContext": {
                    "en": "Follow preposition clues across Kenyan wildlife trails to find hidden treasure chests and guide safari visitors!",
                    "sw": "The Great Safari Treasure Hunt"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-preposition-scout",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-eng-u8",
              "strandId": "strand-g3-eng-grammar",
              "code": "ENG-G3-STR-03-SS4",
              "title": {
                "en": "Conjunctions & Sentence Building",
                "sw": "Conjunctions & Sentence Building"
              },
              "description": {
                "en": "Linking ideas with conjunctions (and, but, because) and formulating questions with inquiry words (who, what, where, when, why, how).",
                "sw": "Linking ideas with conjunctions (and, but, because) and formulating questions with inquiry words (who, what, where, when, why, how)."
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
                  "id": "mission-g3-eng-u8-01",
                  "subStrandId": "substrand-g3-eng-u8",
                  "order": 1,
                  "title": {
                    "en": "Bridge Builders: Linking Sentences",
                    "sw": "Bridge Builders: Linking Sentences"
                  },
                  "description": {
                    "en": "Build sturdy sentence bridges across the river using and, but, and because to connect ideas!",
                    "sw": "Bridge Builders: Linking Sentences"
                  },
                  "storyContext": {
                    "en": "Build sturdy sentence bridges across the river using and, but, and because to connect ideas!",
                    "sw": "Bridge Builders: Linking Sentences"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sentence-builder",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u8-02",
                  "subStrandId": "substrand-g3-eng-u8",
                  "order": 2,
                  "title": {
                    "en": "The Inquisitive Reporter in Kisumu",
                    "sw": "The Inquisitive Reporter in Kisumu"
                  },
                  "description": {
                    "en": "Interview fishermen, traders, and scientists at Lake Victoria using the exact question words and punctuation!",
                    "sw": "The Inquisitive Reporter in Kisumu"
                  },
                  "storyContext": {
                    "en": "Interview fishermen, traders, and scientists at Lake Victoria using the exact question words and punctuation!",
                    "sw": "The Inquisitive Reporter in Kisumu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-curious-reporter",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-eng-writing",
          "subjectId": "la-g3-english",
          "code": "ENG-G3-STR-04",
          "title": {
            "en": "Writing",
            "sw": "Kuandika"
          },
          "description": {
            "en": "Developing legible handwriting, correct capitalization and punctuation rules, and composing structured, guided creative paragraphs and friendly notes.",
            "sw": "Kuandika"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-eng-u9",
              "strandId": "strand-g3-eng-writing",
              "code": "ENG-G3-STR-04-SS1",
              "title": {
                "en": "Capitalization & Punctuation Mechanics",
                "sw": "Capitalization & Punctuation Mechanics"
              },
              "description": {
                "en": "Using capital letters for sentence beginnings, proper nouns (names, days, months, places, Kenya), pronoun \"I\", and applying full stops, question marks, and commas in lists.",
                "sw": "Using capital letters for sentence beginnings, proper nouns (names, days, months, places, Kenya), pronoun \"I\", and applying full stops, question marks, and commas in lists."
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
                  "id": "mission-g3-eng-u9-01",
                  "subStrandId": "substrand-g3-eng-u9",
                  "order": 1,
                  "title": {
                    "en": "The Capital Letter Carnival",
                    "sw": "The Capital Letter Carnival"
                  },
                  "description": {
                    "en": "Help Inspector Kamau polish names of towns, rivers, days, and friends across Kenya with shining capital letters!",
                    "sw": "The Capital Letter Carnival"
                  },
                  "storyContext": {
                    "en": "Help Inspector Kamau polish names of towns, rivers, days, and friends across Kenya with shining capital letters!",
                    "sw": "The Capital Letter Carnival"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-capital-expert",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u9-02",
                  "subStrandId": "substrand-g3-eng-u9",
                  "order": 2,
                  "title": {
                    "en": "The Punctuation Patrol in Nairobi",
                    "sw": "The Punctuation Patrol in Nairobi"
                  },
                  "description": {
                    "en": "Direct reading traffic by placing full stops, commas, and question marks in their exact proper places!",
                    "sw": "The Punctuation Patrol in Nairobi"
                  },
                  "storyContext": {
                    "en": "Direct reading traffic by placing full stops, commas, and question marks in their exact proper places!",
                    "sw": "The Punctuation Patrol in Nairobi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-punctuation-patrol",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-eng-u10",
              "strandId": "strand-g3-eng-writing",
              "code": "ENG-G3-STR-04-SS2",
              "title": {
                "en": "Guided Creative Writing & Friendly Notes",
                "sw": "Guided Creative Writing & Friendly Notes"
              },
              "description": {
                "en": "Composing cohesive 3-5 sentence descriptive paragraphs on everyday Kenyan experiences and writing short friendly thank-you notes.",
                "sw": "Composing cohesive 3-5 sentence descriptive paragraphs on everyday Kenyan experiences and writing short friendly thank-you notes."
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
                  "id": "mission-g3-eng-u10-01",
                  "subStrandId": "substrand-g3-eng-u10",
                  "order": 1,
                  "title": {
                    "en": "The Young Author of Mount Kenya",
                    "sw": "The Young Author of Mount Kenya"
                  },
                  "description": {
                    "en": "Structure awesome 4-sentence paragraphs with topic sentences and vivid details to write a winning school magazine article!",
                    "sw": "The Young Author of Mount Kenya"
                  },
                  "storyContext": {
                    "en": "Structure awesome 4-sentence paragraphs with topic sentences and vivid details to write a winning school magazine article!",
                    "sw": "The Young Author of Mount Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-paragraph-author",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-eng-u10-02",
                  "subStrandId": "substrand-g3-eng-u10",
                  "order": 2,
                  "title": {
                    "en": "Letters of Kindness Across Kenya",
                    "sw": "Letters of Kindness Across Kenya"
                  },
                  "description": {
                    "en": "Deliver joy and gratitude by arranging and completing friendly thank-you notes for grandmothers, teachers, and friends!",
                    "sw": "Letters of Kindness Across Kenya"
                  },
                  "storyContext": {
                    "en": "Deliver joy and gratitude by arranging and completing friendly thank-you notes for grandmothers, teachers, and friends!",
                    "sw": "Letters of Kindness Across Kenya"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kind-letter-writer",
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
      "id": "la-g3-kiswahili",
      "gradeId": "grade-3",
      "code": "GRADE-3-KISW",
      "title": {
        "en": "Kiswahili Language Activities",
        "sw": "Shughuli za Lugha ya Kiswahili"
      },
      "description": {
        "en": "Kusikiliza na kuongea, kusoma kwa ufasaha, ufahamu, sarufi na miundo ya lugha, na kuandika kulingana na mtaala wa CBC.",
        "sw": "Mtaala wa Shughuli za Lugha ya Kiswahili kwa Grade 3"
      },
      "icon": "Languages",
      "color": "#0D9488",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 3,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-kisw-kusikiliza",
          "subjectId": "la-g3-kiswahili",
          "code": "KISW-G3-STR-01",
          "title": {
            "en": "Listening and Speaking",
            "sw": "Kusikiliza na Kuongea"
          },
          "description": {
            "en": "Kukuza stadi za kusikiliza kwa makini, maamkizi ya adabu na heshima, kutamka sauti mseto, kutegua vitendawili, na kughani mashairi ya watoto.",
            "sw": "Kusikiliza na Kuongea"
          },
          "icon": "headphones",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-kisw-u1",
              "strandId": "strand-g3-kisw-kusikiliza",
              "code": "KISW-G3-STR-01-SS1",
              "title": {
                "en": "Maamkizi na Mazungumzo ya Adabu",
                "sw": "Maamkizi na Mazungumzo ya Adabu"
              },
              "description": {
                "en": "Kusalimia kwa heshima kulingana na rika na nyakati za siku, na kutumia maneno ya heshima kama tafadhali, asante, samahani, na niwie radhi.",
                "sw": "Kusalimia kwa heshima kulingana na rika na nyakati za siku, na kutumia maneno ya heshima kama tafadhali, asante, samahani, na niwie radhi."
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
                  "id": "mission-g3-kisw-u1-01",
                  "subStrandId": "substrand-g3-kisw-u1",
                  "order": 1,
                  "title": {
                    "en": "Uwanja wa Maamkizi na Amani",
                    "sw": "Uwanja wa Maamkizi na Amani"
                  },
                  "description": {
                    "en": "Msaidie Amani kuwasalimu wazee, walimu, na marafiki zake kijijini kwa maamkizi mwafaka ya heshima!",
                    "sw": "Uwanja wa Maamkizi na Amani"
                  },
                  "storyContext": {
                    "en": "Msaidie Amani kuwasalimu wazee, walimu, na marafiki zake kijijini kwa maamkizi mwafaka ya heshima!",
                    "sw": "Uwanja wa Maamkizi na Amani"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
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
                  "id": "mission-g3-kisw-u1-02",
                  "subStrandId": "substrand-g3-kisw-u1",
                  "order": 2,
                  "title": {
                    "en": "Nidhamu na Adabu Sokoni Kongowea",
                    "sw": "Nidhamu na Adabu Sokoni Kongowea"
                  },
                  "description": {
                    "en": "Tumia maneno ya adabu na hisani wakati wa kununua matunda na mboga sokoni bila kusababisha rabsha!",
                    "sw": "Nidhamu na Adabu Sokoni Kongowea"
                  },
                  "storyContext": {
                    "en": "Tumia maneno ya adabu na hisani wakati wa kununua matunda na mboga sokoni bila kusababisha rabsha!",
                    "sw": "Nidhamu na Adabu Sokoni Kongowea"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-adabu-bora",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-kisw-u2",
              "strandId": "strand-g3-kisw-kusikiliza",
              "code": "KISW-G3-STR-01-SS2",
              "title": {
                "en": "Sauti Mseto, Vitendawili na Ushairi",
                "sw": "Sauti Mseto, Vitendawili na Ushairi"
              },
              "description": {
                "en": "Kutamka sauti mseto (/ch/, /dh/, /gh/, /ng'/, /ny/, /th/), kutegua vitendawili vya kimazingira, na kughani mashairi mepesi ya watoto.",
                "sw": "Kutamka sauti mseto (/ch/, /dh/, /gh/, /ng'/, /ny/, /th/), kutegua vitendawili vya kimazingira, na kughani mashairi mepesi ya watoto."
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
                  "id": "mission-g3-kisw-u2-01",
                  "subStrandId": "substrand-g3-kisw-u2",
                  "order": 1,
                  "title": {
                    "en": "Msitu wa Sauti Mseto na Baraka",
                    "sw": "Msitu wa Sauti Mseto na Baraka"
                  },
                  "description": {
                    "en": "Tambua na utamke sauti mseto (/ch/, /dh/, /gh/, /ng'/, /ny/) katika safari ya msituni Kakamega!",
                    "sw": "Msitu wa Sauti Mseto na Baraka"
                  },
                  "storyContext": {
                    "en": "Tambua na utamke sauti mseto (/ch/, /dh/, /gh/, /ng'/, /ny/) katika safari ya msituni Kakamega!",
                    "sw": "Msitu wa Sauti Mseto na Baraka"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sauti-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u2-02",
                  "subStrandId": "substrand-g3-kisw-u2",
                  "order": 2,
                  "title": {
                    "en": "Mfalme wa Vitendawili na Mashairi",
                    "sw": "Mfalme wa Vitendawili na Mashairi"
                  },
                  "description": {
                    "en": "Tegua mafumbo ya kimazingira na ughani beti za mashairi chini ya mti wa mbuyu pwani ya Kenya!",
                    "sw": "Mfalme wa Vitendawili na Mashairi"
                  },
                  "storyContext": {
                    "en": "Tegua mafumbo ya kimazingira na ughani beti za mashairi chini ya mti wa mbuyu pwani ya Kenya!",
                    "sw": "Mfalme wa Vitendawili na Mashairi"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-mtegua-vitendawili",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-kisw-kusoma",
          "subjectId": "la-g3-kiswahili",
          "code": "KISW-G3-STR-02",
          "title": {
            "en": "Reading",
            "sw": "Kusoma"
          },
          "description": {
            "en": "Kusoma kwa ufasaha, kutambua msamiati wa maneno ya silabi tatu na nne, na kuelewa vifungu vya hadithi za kusisimua kuhusu utamaduni na mazingira ya Kenya.",
            "sw": "Kusoma"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-kisw-u3",
              "strandId": "strand-g3-kisw-kusoma",
              "code": "KISW-G3-STR-02-SS1",
              "title": {
                "en": "Kusoma kwa Ufasaha na Msamiati",
                "sw": "Kusoma kwa Ufasaha na Msamiati"
              },
              "description": {
                "en": "Kusoma maneno ya silabi tatu na nne kwa sauti na ufasaha, na kukuza msamiati wa vifaa vya shuleni, nyumbani, na biashara ya sokoni.",
                "sw": "Kusoma maneno ya silabi tatu na nne kwa sauti na ufasaha, na kukuza msamiati wa vifaa vya shuleni, nyumbani, na biashara ya sokoni."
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
                  "id": "mission-g3-kisw-u3-01",
                  "subStrandId": "substrand-g3-kisw-u3",
                  "order": 1,
                  "title": {
                    "en": "Safari ya Silabi na Maneno Makubwa",
                    "sw": "Safari ya Silabi na Maneno Makubwa"
                  },
                  "description": {
                    "en": "Unganisha vipande vya silabi na usome maneno marefu ya Kiswahili kwa kasi na ufasaha wa hali ya juu!",
                    "sw": "Safari ya Silabi na Maneno Makubwa"
                  },
                  "storyContext": {
                    "en": "Unganisha vipande vya silabi na usome maneno marefu ya Kiswahili kwa kasi na ufasaha wa hali ya juu!",
                    "sw": "Safari ya Silabi na Maneno Makubwa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-silabi-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u3-02",
                  "subStrandId": "substrand-g3-kisw-u3",
                  "order": 2,
                  "title": {
                    "en": "Wataalamu wa Msamiati Shuleni na Sokoni",
                    "sw": "Wataalamu wa Msamiati Shuleni na Sokoni"
                  },
                  "description": {
                    "en": "Chunguza maneno sahihi ya vifaa vya darasani, vyumba vya nyumbani, na biashara ya sokoni nchini Kenya!",
                    "sw": "Wataalamu wa Msamiati Shuleni na Sokoni"
                  },
                  "storyContext": {
                    "en": "Chunguza maneno sahihi ya vifaa vya darasani, vyumba vya nyumbani, na biashara ya sokoni nchini Kenya!",
                    "sw": "Wataalamu wa Msamiati Shuleni na Sokoni"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-msamiati-bora",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-kisw-u4",
              "strandId": "strand-g3-kisw-kusoma",
              "code": "KISW-G3-STR-02-SS2",
              "title": {
                "en": "Ufahamu wa Kifungu",
                "sw": "Ufahamu wa Kifungu"
              },
              "description": {
                "en": "Kusoma na kuelewa vifungu vifupi vya hadithi za kuvutia za Kenya (Safari ya Treni ya SGR na Siku ya Mavuno Shambani), na kujibu maswali ya ufahamu.",
                "sw": "Kusoma na kuelewa vifungu vifupi vya hadithi za kuvutia za Kenya (Safari ya Treni ya SGR na Siku ya Mavuno Shambani), na kujibu maswali ya ufahamu."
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
                  "id": "mission-g3-kisw-u4-01",
                  "subStrandId": "substrand-g3-kisw-u4",
                  "order": 1,
                  "title": {
                    "en": "Ufahamu: Safari ya Treni ya SGR",
                    "sw": "Ufahamu: Safari ya Treni ya SGR"
                  },
                  "description": {
                    "en": "Jibu maswali ya ufahamu kuhusu safari ya Baraka na Amina ndani ya treni ya Madaraka Express kuelekea pwani ya Kenya!",
                    "sw": "Ufahamu: Safari ya Treni ya SGR"
                  },
                  "storyContext": {
                    "en": "Jibu maswali ya ufahamu kuhusu safari ya Baraka na Amina ndani ya treni ya Madaraka Express kuelekea pwani ya Kenya!",
                    "sw": "Ufahamu: Safari ya Treni ya SGR"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ufahamu-sgr",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u4-02",
                  "subStrandId": "substrand-g3-kisw-u4",
                  "order": 2,
                  "title": {
                    "en": "Ufahamu: Mavuno ya Shambani mwa Babu",
                    "sw": "Ufahamu: Mavuno ya Shambani mwa Babu"
                  },
                  "description": {
                    "en": "Thibitisha uelewa wako kuhusu shughuli za kilimo, chakula cha kiasili, na hekima za babu Otieno!",
                    "sw": "Ufahamu: Mavuno ya Shambani mwa Babu"
                  },
                  "storyContext": {
                    "en": "Thibitisha uelewa wako kuhusu shughuli za kilimo, chakula cha kiasili, na hekima za babu Otieno!",
                    "sw": "Ufahamu: Mavuno ya Shambani mwa Babu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ufahamu-mavuno",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-kisw-sarufi",
          "subjectId": "la-g3-kiswahili",
          "code": "KISW-G3-STR-03",
          "title": {
            "en": "Language Structures and Grammar",
            "sw": "Sarufi na Miundo ya Lugha"
          },
          "description": {
            "en": "Kuelewa na kutumia ngeli za nomino (A-WA, KI-VI), nyakati za vitendo (-na-, -li-, -ta-), vivumishi na viashiria, na vinyume vya maneno katika lugha fasaha ya kila siku.",
            "sw": "Sarufi na Miundo ya Lugha"
          },
          "icon": "layers",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-kisw-u5",
              "strandId": "strand-g3-kisw-sarufi",
              "code": "KISW-G3-STR-03-SS1",
              "title": {
                "en": "Ngeli za Nomino (A-WA na KI-VI)",
                "sw": "Ngeli za Nomino (A-WA na KI-VI)"
              },
              "description": {
                "en": "Upatanisho wa kisarufi katika ngeli ya A-WA (viumbe hai na watu) na ngeli ya KI-VI (vitu visivyo na uhai) katika umoja na wingi.",
                "sw": "Upatanisho wa kisarufi katika ngeli ya A-WA (viumbe hai na watu) na ngeli ya KI-VI (vitu visivyo na uhai) katika umoja na wingi."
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
                  "id": "mission-g3-kisw-u5-01",
                  "subStrandId": "substrand-g3-kisw-u5",
                  "order": 1,
                  "title": {
                    "en": "Ufalme wa Ngeli ya A-WA",
                    "sw": "Ufalme wa Ngeli ya A-WA"
                  },
                  "description": {
                    "en": "Badilisha sentensi za watu na wanyama kutoka umoja hadi wingi ukiwa na Askari A-WA katika mbuga ya Maasai Mara!",
                    "sw": "Ufalme wa Ngeli ya A-WA"
                  },
                  "storyContext": {
                    "en": "Badilisha sentensi za watu na wanyama kutoka umoja hadi wingi ukiwa na Askari A-WA katika mbuga ya Maasai Mara!",
                    "sw": "Ufalme wa Ngeli ya A-WA"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-awa-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u5-02",
                  "subStrandId": "substrand-g3-kisw-u5",
                  "order": 2,
                  "title": {
                    "en": "Wataalamu wa Ngeli ya KI-VI",
                    "sw": "Wataalamu wa Ngeli ya KI-VI"
                  },
                  "description": {
                    "en": "Panga vitabu, vikapu, vyakula, na viti kwa upatanisho sahihi wa kisarufi sokoni na darasani!",
                    "sw": "Wataalamu wa Ngeli ya KI-VI"
                  },
                  "storyContext": {
                    "en": "Panga vitabu, vikapu, vyakula, na viti kwa upatanisho sahihi wa kisarufi sokoni na darasani!",
                    "sw": "Wataalamu wa Ngeli ya KI-VI"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kivi-bingwa",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-kisw-u6",
              "strandId": "strand-g3-kisw-sarufi",
              "code": "KISW-G3-STR-03-SS2",
              "title": {
                "en": "Nyakati za Vitendo (-na-, -li-, -ta-)",
                "sw": "Nyakati za Vitendo (-na-, -li-, -ta-)"
              },
              "description": {
                "en": "Kutambua na kutumia viambishi vya nyakati: wakati uliopo (-na-), wakati uliopita (-li-), na wakati ujao (-ta-) katika mazungumzo na maandishi.",
                "sw": "Kutambua na kutumia viambishi vya nyakati: wakati uliopo (-na-), wakati uliopita (-li-), na wakati ujao (-ta-) katika mazungumzo na maandishi."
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
                  "id": "mission-g3-kisw-u6-01",
                  "subStrandId": "substrand-g3-kisw-u6",
                  "order": 1,
                  "title": {
                    "en": "Saa ya Wakati Uliopo (-na-)",
                    "sw": "Saa ya Wakati Uliopo (-na-)"
                  },
                  "description": {
                    "en": "Nasa matendo yanayofanyika hivi sasa shuleni na nyumbani ukitumia kiambishi cha sasa cha -na-!",
                    "sw": "Saa ya Wakati Uliopo (-na-)"
                  },
                  "storyContext": {
                    "en": "Nasa matendo yanayofanyika hivi sasa shuleni na nyumbani ukitumia kiambishi cha sasa cha -na-!",
                    "sw": "Saa ya Wakati Uliopo (-na-)"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-wakati-uliopo",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u6-02",
                  "subStrandId": "substrand-g3-kisw-u6",
                  "order": 2,
                  "title": {
                    "en": "Kusafiri Katika Nyakati (-li- na -ta-)",
                    "sw": "Kusafiri Katika Nyakati (-li- na -ta-)"
                  },
                  "description": {
                    "en": "Badili sentensi kutoka jana (-li-) hadi kesho (-ta-) na uwe nahodha wa kusafiri katika nyakati za Kiswahili!",
                    "sw": "Kusafiri Katika Nyakati (-li- na -ta-)"
                  },
                  "storyContext": {
                    "en": "Badili sentensi kutoka jana (-li-) hadi kesho (-ta-) na uwe nahodha wa kusafiri katika nyakati za Kiswahili!",
                    "sw": "Kusafiri Katika Nyakati (-li- na -ta-)"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-nahodha-nyakati",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-kisw-u7",
              "strandId": "strand-g3-kisw-sarufi",
              "code": "KISW-G3-STR-03-SS3",
              "title": {
                "en": "Vivumishi na Viashiria",
                "sw": "Vivumishi na Viashiria"
              },
              "description": {
                "en": "Kutumia vivumishi vya sifa (-zuri, -baya, -kubwa, -dogo, -tamu) na viashiria vya ukaribu na umbali (huyu/hawa, hiki/hivi, yule/wale, kile/vile).",
                "sw": "Kutumia vivumishi vya sifa (-zuri, -baya, -kubwa, -dogo, -tamu) na viashiria vya ukaribu na umbali (huyu/hawa, hiki/hivi, yule/wale, kile/vile)."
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
                  "id": "mission-g3-kisw-u7-01",
                  "subStrandId": "substrand-g3-kisw-u7",
                  "order": 1,
                  "title": {
                    "en": "Rangi na Sifa za Pwani na Bara",
                    "sw": "Rangi na Sifa za Pwani na Bara"
                  },
                  "description": {
                    "en": "Pamba matunda, wanyama, na mazingira ya Kenya kwa vivumishi bora vya sifa vya A-WA na KI-VI!",
                    "sw": "Rangi na Sifa za Pwani na Bara"
                  },
                  "storyContext": {
                    "en": "Pamba matunda, wanyama, na mazingira ya Kenya kwa vivumishi bora vya sifa vya A-WA na KI-VI!",
                    "sw": "Rangi na Sifa za Pwani na Bara"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-vivumishi-sifa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u7-02",
                  "subStrandId": "substrand-g3-kisw-u7",
                  "order": 2,
                  "title": {
                    "en": "Dira ya Viashiria na Umbali",
                    "sw": "Dira ya Viashiria na Umbali"
                  },
                  "description": {
                    "en": "Nyosha kidole kwa usahihi kwa kutumia viashiria vya hapa karibu (huyu, hiki) na kule mbali (yule, kile)!",
                    "sw": "Dira ya Viashiria na Umbali"
                  },
                  "storyContext": {
                    "en": "Nyosha kidole kwa usahihi kwa kutumia viashiria vya hapa karibu (huyu, hiki) na kule mbali (yule, kile)!",
                    "sw": "Dira ya Viashiria na Umbali"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-viashiria-dira",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-kisw-u8",
              "strandId": "strand-g3-kisw-sarufi",
              "code": "KISW-G3-STR-03-SS4",
              "title": {
                "en": "Vinyume vya Maneno na Vihusishi vya Mahali",
                "sw": "Vinyume vya Maneno na Vihusishi vya Mahali"
              },
              "description": {
                "en": "Kutambua vinyume vya maneno (simama/keti, cheka/lia, nene/konda, panda/shuka) na vihusishi vya mahali (ndani ya, juu ya, chini ya, kando ya, mbele ya, nyuma ya).",
                "sw": "Kutambua vinyume vya maneno (simama/keti, cheka/lia, nene/konda, panda/shuka) na vihusishi vya mahali (ndani ya, juu ya, chini ya, kando ya, mbele ya, nyuma ya)."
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
                  "id": "mission-g3-kisw-u8-01",
                  "subStrandId": "substrand-g3-kisw-u8",
                  "order": 1,
                  "title": {
                    "en": "Ulimwengu wa Vinyume na Kinyume chake",
                    "sw": "Ulimwengu wa Vinyume na Kinyume chake"
                  },
                  "description": {
                    "en": "Pindua maneno na ugundue kinyume cha kila tendo na sifa katika soko na mazingira ya shule!",
                    "sw": "Ulimwengu wa Vinyume na Kinyume chake"
                  },
                  "storyContext": {
                    "en": "Pindua maneno na ugundue kinyume cha kila tendo na sifa katika soko na mazingira ya shule!",
                    "sw": "Ulimwengu wa Vinyume na Kinyume chake"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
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
                },
                {
                  "id": "mission-g3-kisw-u8-02",
                  "subStrandId": "substrand-g3-kisw-u8",
                  "order": 2,
                  "title": {
                    "en": "Mtafuta Hazina na Vihusishi vya Mahali",
                    "sw": "Mtafuta Hazina na Vihusishi vya Mahali"
                  },
                  "description": {
                    "en": "Fuata maelekezo ya vihusishi (ndani ya, juu ya, chini ya, kando ya) ili kupata hazina iliyofichwa!",
                    "sw": "Mtafuta Hazina na Vihusishi vya Mahali"
                  },
                  "storyContext": {
                    "en": "Fuata maelekezo ya vihusishi (ndani ya, juu ya, chini ya, kando ya) ili kupata hazina iliyofichwa!",
                    "sw": "Mtafuta Hazina na Vihusishi vya Mahali"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-vihusishi-hazina",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-kisw-kuandika",
          "subjectId": "la-g3-kiswahili",
          "code": "KISW-G3-STR-04",
          "title": {
            "en": "Writing",
            "sw": "Kuandika"
          },
          "description": {
            "en": "Kukuza mwandiko nadhifu unaosomeka, kanuni za herufi kubwa na alama za uakifishaji (kitone, alama ya kuuliza, mkato), na utungaji wa vifungu vifupi na jumbe za kirafiki.",
            "sw": "Kuandika"
          },
          "icon": "edit-3",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-kisw-u9",
              "strandId": "strand-g3-kisw-kuandika",
              "code": "KISW-G3-STR-04-SS1",
              "title": {
                "en": "Mwandiko na Alama za Uakifishaji",
                "sw": "Mwandiko na Alama za Uakifishaji"
              },
              "description": {
                "en": "Kutumia herufi kubwa kwa majina maalum, mwanzo wa sentensi, siku za juma na miezi, pamoja na alama za kitone (.), alama ya kuuliza (?), na mkato (,).",
                "sw": "Kutumia herufi kubwa kwa majina maalum, mwanzo wa sentensi, siku za juma na miezi, pamoja na alama za kitone (.), alama ya kuuliza (?), na mkato (,)."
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
                  "id": "mission-g3-kisw-u9-01",
                  "subStrandId": "substrand-g3-kisw-u9",
                  "order": 1,
                  "title": {
                    "en": "Walinzi wa Herufi Kubwa",
                    "sw": "Walinzi wa Herufi Kubwa"
                  },
                  "description": {
                    "en": "Panga majina ya miji, siku, watu, na nchi yetu ya Kenya kwa herufi kubwa zinazong'aa kama dhahabu!",
                    "sw": "Walinzi wa Herufi Kubwa"
                  },
                  "storyContext": {
                    "en": "Panga majina ya miji, siku, watu, na nchi yetu ya Kenya kwa herufi kubwa zinazong'aa kama dhahabu!",
                    "sw": "Walinzi wa Herufi Kubwa"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-herufi-kubwa",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u9-02",
                  "subStrandId": "substrand-g3-kisw-u9",
                  "order": 2,
                  "title": {
                    "en": "Polisi wa Alama za Uakifishaji",
                    "sw": "Polisi wa Alama za Uakifishaji"
                  },
                  "description": {
                    "en": "Weka vitone, mikato, na alama za kuuliza mahali pake sahihi ili kuweka usalama na utulivu katika usomaji!",
                    "sw": "Polisi wa Alama za Uakifishaji"
                  },
                  "storyContext": {
                    "en": "Weka vitone, mikato, na alama za kuuliza mahali pake sahihi ili kuweka usalama na utulivu katika usomaji!",
                    "sw": "Polisi wa Alama za Uakifishaji"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-uakifishaji-bora",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-kisw-u10",
              "strandId": "strand-g3-kisw-kuandika",
              "code": "KISW-G3-STR-04-SS2",
              "title": {
                "en": "Utungaji wa Kifungu Kifupi na Ujumbe wa Kirafiki",
                "sw": "Utungaji wa Kifungu Kifupi na Ujumbe wa Kirafiki"
              },
              "description": {
                "en": "Kutunga insha fupi ya sentensi 3 hadi 5 yenye mtiririko mzuri wa mawazo kuhusu mada za kimazingira na kuandika ujumbe mfupi wa kirafiki wa shukrani.",
                "sw": "Kutunga insha fupi ya sentensi 3 hadi 5 yenye mtiririko mzuri wa mawazo kuhusu mada za kimazingira na kuandika ujumbe mfupi wa kirafiki wa shukrani."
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
                  "id": "mission-g3-kisw-u10-01",
                  "subStrandId": "substrand-g3-kisw-u10",
                  "order": 1,
                  "title": {
                    "en": "Waandishi Chipukizi wa Gredi 3",
                    "sw": "Waandishi Chipukizi wa Gredi 3"
                  },
                  "description": {
                    "en": "Tunga vifungu thabiti vya sentensi 3 hadi 5 kuhusu marafiki, shule, na wanyama wa Kenya kwa mtiririko mzuri wa mawazo!",
                    "sw": "Waandishi Chipukizi wa Gredi 3"
                  },
                  "storyContext": {
                    "en": "Tunga vifungu thabiti vya sentensi 3 hadi 5 kuhusu marafiki, shule, na wanyama wa Kenya kwa mtiririko mzuri wa mawazo!",
                    "sw": "Waandishi Chipukizi wa Gredi 3"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-mtunzi-insha",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-kisw-u10-02",
                  "subStrandId": "substrand-g3-kisw-u10",
                  "order": 2,
                  "title": {
                    "en": "Njiwa wa Ujumbe wa Shukrani",
                    "sw": "Njiwa wa Ujumbe wa Shukrani"
                  },
                  "description": {
                    "en": "Andika barua fupi na kadi za shukrani kwa wazee na marafiki ukifuata muundo kamili wa barua ya kirafiki!",
                    "sw": "Njiwa wa Ujumbe wa Shukrani"
                  },
                  "storyContext": {
                    "en": "Andika barua fupi na kadi za shukrani kwa wazee na marafiki ukifuata muundo kamili wa barua ya kirafiki!",
                    "sw": "Njiwa wa Ujumbe wa Shukrani"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-barua-shukrani",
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
      "id": "la-g3-env",
      "gradeId": "grade-3",
      "code": "ENV-ACT-G3",
      "title": {
        "en": "Environmental Activities",
        "sw": "Shughuli za Mazingira"
      },
      "description": {
        "en": "Exploring the physical and social environment: weather, water conservation, soils, plants, animals, physical features, culture, and personal safety.",
        "sw": "Mtaala wa Shughuli za Mazingira kwa Grade 3"
      },
      "icon": "TreePine",
      "color": "#10b981",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 4,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-env-resources",
          "subjectId": "la-g3-env",
          "code": "ENV-G3-STR-01",
          "title": {
            "en": "Environment and Its Resources",
            "sw": "Mazingira na Rasilimali Zake"
          },
          "description": {
            "en": "Observing sky and weather patterns, conserving water, investigating soil properties, and nurturing local plants and animals responsibly.",
            "sw": "Mazingira na Rasilimali Zake"
          },
          "icon": "sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-env-u1",
              "strandId": "strand-g3-env-resources",
              "code": "ENV-G3-STR-01-SS1",
              "title": {
                "en": "Weather and Sky Conditions",
                "sw": "Weather and Sky Conditions"
              },
              "description": {
                "en": "Observing and recording daily weather conditions with symbols (sunny, rainy, windy, cloudy, calm), choosing suitable clothing, and understanding effects on farming and daily life.",
                "sw": "Observing and recording daily weather conditions with symbols (sunny, rainy, windy, cloudy, calm), choosing suitable clothing, and understanding effects on farming and daily life."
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
                  "id": "mission-g3-env-u1-01",
                  "subStrandId": "substrand-g3-env-u1",
                  "order": 1,
                  "title": {
                    "en": "Weather Watchers of the Rift Valley",
                    "sw": "Weather Watchers of the Rift Valley"
                  },
                  "description": {
                    "en": "Track clouds, wind, and sunshine across Kenyan highlands and fill out the class weather calendar like a certified meteorologist!",
                    "sw": "Weather Watchers of the Rift Valley"
                  },
                  "storyContext": {
                    "en": "Track clouds, wind, and sunshine across Kenyan highlands and fill out the class weather calendar like a certified meteorologist!",
                    "sw": "Weather Watchers of the Rift Valley"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-weather-scientist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u1-02",
                  "subStrandId": "substrand-g3-env-u1",
                  "order": 2,
                  "title": {
                    "en": "Dressing for the Kenyan Sky",
                    "sw": "Dressing for the Kenyan Sky"
                  },
                  "description": {
                    "en": "Match the best clothes, farm activities, and hygiene habits to sunny, rainy, cold, and windy days in Kenya!",
                    "sw": "Dressing for the Kenyan Sky"
                  },
                  "storyContext": {
                    "en": "Match the best clothes, farm activities, and hygiene habits to sunny, rainy, cold, and windy days in Kenya!",
                    "sw": "Dressing for the Kenyan Sky"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-weather-dresser",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u2",
              "strandId": "strand-g3-env-resources",
              "code": "ENV-G3-STR-01-SS2",
              "title": {
                "en": "Water Sources, Uses, and Conservation",
                "sw": "Water Sources, Uses, and Conservation"
              },
              "description": {
                "en": "Natural and man-made water sources, domestic uses, making water safe for drinking (boiling, filtering), and conserving water in schools and homes.",
                "sw": "Natural and man-made water sources, domestic uses, making water safe for drinking (boiling, filtering), and conserving water in schools and homes."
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
                  "id": "mission-g3-env-u2-01",
                  "subStrandId": "substrand-g3-env-u2",
                  "order": 1,
                  "title": {
                    "en": "The Great Kenyan River Quest",
                    "sw": "The Great Kenyan River Quest"
                  },
                  "description": {
                    "en": "Explore natural rivers, lakes, boreholes, and piped taps across Kenya and map out clean water sources!",
                    "sw": "The Great Kenyan River Quest"
                  },
                  "storyContext": {
                    "en": "Explore natural rivers, lakes, boreholes, and piped taps across Kenya and map out clean water sources!",
                    "sw": "The Great Kenyan River Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-water-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u2-02",
                  "subStrandId": "substrand-g3-env-u2",
                  "order": 2,
                  "title": {
                    "en": "Water Guardians and Conservation Heroes",
                    "sw": "Water Guardians and Conservation Heroes"
                  },
                  "description": {
                    "en": "Boil, filter, and save water drops to stop waterborne illnesses and protect community water reserves!",
                    "sw": "Water Guardians and Conservation Heroes"
                  },
                  "storyContext": {
                    "en": "Boil, filter, and save water drops to stop waterborne illnesses and protect community water reserves!",
                    "sw": "Water Guardians and Conservation Heroes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-water-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u3",
              "strandId": "strand-g3-env-resources",
              "code": "ENV-G3-STR-01-SS3",
              "title": {
                "en": "Soil Types and Uses",
                "sw": "Soil Types and Uses"
              },
              "description": {
                "en": "Comparing clay, sand, and loam soils by texture, particle size, and drainage, and exploring practical uses in farming, pottery modeling, and construction.",
                "sw": "Comparing clay, sand, and loam soils by texture, particle size, and drainage, and exploring practical uses in farming, pottery modeling, and construction."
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
                  "id": "mission-g3-env-u3-01",
                  "subStrandId": "substrand-g3-env-u3",
                  "order": 1,
                  "title": {
                    "en": "Soil Scientists of the Shamba",
                    "sw": "Soil Scientists of the Shamba"
                  },
                  "description": {
                    "en": "Test particle sizes, water drainage, and textures of sand, clay, and loam in the school science garden!",
                    "sw": "Soil Scientists of the Shamba"
                  },
                  "storyContext": {
                    "en": "Test particle sizes, water drainage, and textures of sand, clay, and loam in the school science garden!",
                    "sw": "Soil Scientists of the Shamba"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-soil-scientist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u3-02",
                  "subStrandId": "substrand-g3-env-u3",
                  "order": 2,
                  "title": {
                    "en": "Pottery and Building with Earth",
                    "sw": "Pottery and Building with Earth"
                  },
                  "description": {
                    "en": "Mold traditional clay pots, select farming soils for sukuma wiki, and mix building sand for school classrooms!",
                    "sw": "Pottery and Building with Earth"
                  },
                  "storyContext": {
                    "en": "Mold traditional clay pots, select farming soils for sukuma wiki, and mix building sand for school classrooms!",
                    "sw": "Pottery and Building with Earth"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-earth-builder",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u4",
              "strandId": "strand-g3-env-resources",
              "code": "ENV-G3-STR-01-SS4",
              "title": {
                "en": "Plants in Our Local Environment",
                "sw": "Plants in Our Local Environment"
              },
              "description": {
                "en": "Identifying plant parts and their functions (roots, stem, leaves, flowers, fruits), caring for crops (watering, weeding, mulching), and safety with plants.",
                "sw": "Identifying plant parts and their functions (roots, stem, leaves, flowers, fruits), caring for crops (watering, weeding, mulching), and safety with plants."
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
                  "id": "mission-g3-env-u4-01",
                  "subStrandId": "substrand-g3-env-u4",
                  "order": 1,
                  "title": {
                    "en": "The Wonder of Plant Parts",
                    "sw": "The Wonder of Plant Parts"
                  },
                  "description": {
                    "en": "Investigate roots, stems, leaves, flowers, and fruits across Kenyan farms and discover how plants make food!",
                    "sw": "The Wonder of Plant Parts"
                  },
                  "storyContext": {
                    "en": "Investigate roots, stems, leaves, flowers, and fruits across Kenyan farms and discover how plants make food!",
                    "sw": "The Wonder of Plant Parts"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-plant-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u4-02",
                  "subStrandId": "substrand-g3-env-u4",
                  "order": 2,
                  "title": {
                    "en": "Green Thumb Garden Guardians",
                    "sw": "Green Thumb Garden Guardians"
                  },
                  "description": {
                    "en": "Weed school garden beds, spread dry grass mulch, and practice plant safety in the 4K Club shamba!",
                    "sw": "Green Thumb Garden Guardians"
                  },
                  "storyContext": {
                    "en": "Weed school garden beds, spread dry grass mulch, and practice plant safety in the 4K Club shamba!",
                    "sw": "Green Thumb Garden Guardians"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-garden-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u5",
              "strandId": "strand-g3-env-resources",
              "code": "ENV-G3-STR-01-SS5",
              "title": {
                "en": "Animals in Our Local Environment",
                "sw": "Animals in Our Local Environment"
              },
              "description": {
                "en": "Identifying domestic and wild animals, understanding their needs and shelters, appreciating animal products, caring responsibly for domestic livestock, and observing personal safety around dangerous or wild animals.",
                "sw": "Identifying domestic and wild animals, understanding their needs and shelters, appreciating animal products, caring responsibly for domestic livestock, and observing personal safety around dangerous or wild animals."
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
                  "id": "mission-g3-env-u5-01",
                  "subStrandId": "substrand-g3-env-u5",
                  "order": 1,
                  "title": {
                    "en": "Animal Haven & Domestic Care Quest",
                    "sw": "Animal Haven & Domestic Care Quest"
                  },
                  "description": {
                    "en": "Explore the Kenyan shamba to identify domestic animals, match them with their shelters, care for their welfare, and discover the healthy food products they provide!",
                    "sw": "Animal Haven & Domestic Care Quest"
                  },
                  "storyContext": {
                    "en": "Explore the Kenyan shamba to identify domestic animals, match them with their shelters, care for their welfare, and discover the healthy food products they provide!",
                    "sw": "Animal Haven & Domestic Care Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 120,
                  "coinReward": 24,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-animal-guardian",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u5-02",
                  "subStrandId": "substrand-g3-env-u5",
                  "order": 2,
                  "title": {
                    "en": "Wildlife Safari & Outdoor Safety Patrol",
                    "sw": "Wildlife Safari & Outdoor Safety Patrol"
                  },
                  "description": {
                    "en": "Venture into the wild habitats of Kenya to observe majestic fauna, understand human-wildlife harmony, and learn vital rules for personal safety around wildlife and pests!",
                    "sw": "Wildlife Safari & Outdoor Safety Patrol"
                  },
                  "storyContext": {
                    "en": "Venture into the wild habitats of Kenya to observe majestic fauna, understand human-wildlife harmony, and learn vital rules for personal safety around wildlife and pests!",
                    "sw": "Wildlife Safari & Outdoor Safety Patrol"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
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
              "id": "substrand-g3-env-u6",
              "strandId": "strand-g3-env-resources",
              "code": "ENV-G3-STR-01-SS6",
              "title": {
                "en": "Energy in the Environment: Light, Heat, and Sound",
                "sw": "Energy in the Environment: Light, Heat, and Sound"
              },
              "description": {
                "en": "Investigating sources of light and heat, exploring everyday uses in Kenya, practicing eye and burn safety, exploring sources of sound, distinguishing pleasant sounds from harmful noise, and observing ear safety.",
                "sw": "Investigating sources of light and heat, exploring everyday uses in Kenya, practicing eye and burn safety, exploring sources of sound, distinguishing pleasant sounds from harmful noise, and observing ear safety."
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
                  "id": "mission-g3-env-u6-01",
                  "subStrandId": "substrand-g3-env-u6",
                  "order": 1,
                  "title": {
                    "en": "Radiance & Warmth Explorer",
                    "sw": "Radiance & Warmth Explorer"
                  },
                  "description": {
                    "en": "Investigate the bright powers of light and heat, discover how Kenyan families harness solar power and safe fire, and master burn prevention and shadow science!",
                    "sw": "Radiance & Warmth Explorer"
                  },
                  "storyContext": {
                    "en": "Investigate the bright powers of light and heat, discover how Kenyan families harness solar power and safe fire, and master burn prevention and shadow science!",
                    "sw": "Radiance & Warmth Explorer"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-solar-spark",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u6-02",
                  "subStrandId": "substrand-g3-env-u6",
                  "order": 2,
                  "title": {
                    "en": "Sound Safari & Volume Patrol",
                    "sw": "Sound Safari & Volume Patrol"
                  },
                  "description": {
                    "en": "Tune your ears to vibrations in the Kenyan environment, differentiate sweet melodies from ear-splitting noise, and champion ear health across the school!",
                    "sw": "Sound Safari & Volume Patrol"
                  },
                  "storyContext": {
                    "en": "Tune your ears to vibrations in the Kenyan environment, differentiate sweet melodies from ear-splitting noise, and champion ear health across the school!",
                    "sw": "Sound Safari & Volume Patrol"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sound-maestro",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-env-social",
          "subjectId": "la-g3-env",
          "code": "ENV-G3-STR-02",
          "title": {
            "en": "Social Environment",
            "sw": "Mazingira ya Kijamii"
          },
          "description": {
            "en": "Navigating physical landscapes and compass points, celebrating national heritage and symbols, engaging in economic enterprise, and maintaining community sanitation and safety.",
            "sw": "Mazingira ya Kijamii"
          },
          "icon": "users",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-env-u7",
              "strandId": "strand-g3-env-social",
              "code": "ENV-G3-STR-02-SS1",
              "title": {
                "en": "Physical Features and Compass Directions",
                "sw": "Physical Features and Compass Directions"
              },
              "description": {
                "en": "Identifying major natural physical features (hills, valleys, plains, rivers, mountains), using the four cardinal compass points (North, South, East, West) for orientation, and mastering pedestrian road safety and traffic signs.",
                "sw": "Identifying major natural physical features (hills, valleys, plains, rivers, mountains), using the four cardinal compass points (North, South, East, West) for orientation, and mastering pedestrian road safety and traffic signs."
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
                  "id": "mission-g3-env-u7-01",
                  "subStrandId": "substrand-g3-env-u7",
                  "order": 1,
                  "title": {
                    "en": "Landscape Scout & River Quest",
                    "sw": "Landscape Scout & River Quest"
                  },
                  "description": {
                    "en": "Travel across Kenyan counties to survey mighty mountains, lush valleys, rolling plains, and life-giving rivers while understanding their role in local communities!",
                    "sw": "Landscape Scout & River Quest"
                  },
                  "storyContext": {
                    "en": "Travel across Kenyan counties to survey mighty mountains, lush valleys, rolling plains, and life-giving rivers while understanding their role in local communities!",
                    "sw": "Landscape Scout & River Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-geo-explorer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u7-02",
                  "subStrandId": "substrand-g3-env-u7",
                  "order": 2,
                  "title": {
                    "en": "Compass Navigator & Crosswalk Hero",
                    "sw": "Compass Navigator & Crosswalk Hero"
                  },
                  "description": {
                    "en": "Master the four cardinal points of navigation, use the morning sun as a natural compass, and demonstrate road safety skills at zebra crossings and junctions!",
                    "sw": "Compass Navigator & Crosswalk Hero"
                  },
                  "storyContext": {
                    "en": "Master the four cardinal points of navigation, use the morning sun as a natural compass, and demonstrate road safety skills at zebra crossings and junctions!",
                    "sw": "Compass Navigator & Crosswalk Hero"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-traffic-marshal",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u8",
              "strandId": "strand-g3-env-social",
              "code": "ENV-G3-STR-02-SS2",
              "title": {
                "en": "Culture, Heritage, and National Celebrations",
                "sw": "Culture, Heritage, and National Celebrations"
              },
              "description": {
                "en": "Appreciating the rich cultural diversity of Kenya (traditional attire, songs, dances, indigenous foods, artifacts), respecting national symbols (Kenyan Flag, National Anthem, Coat of Arms), and honoring national holidays (Madaraka Day, Mashujaa Day, Jamhuri Day).",
                "sw": "Appreciating the rich cultural diversity of Kenya (traditional attire, songs, dances, indigenous foods, artifacts), respecting national symbols (Kenyan Flag, National Anthem, Coat of Arms), and honoring national holidays (Madaraka Day, Mashujaa Day, Jamhuri Day)."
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
                  "id": "mission-g3-env-u8-01",
                  "subStrandId": "substrand-g3-env-u8",
                  "order": 1,
                  "title": {
                    "en": "Cultural Caravan & Folk Heritage",
                    "sw": "Cultural Caravan & Folk Heritage"
                  },
                  "description": {
                    "en": "Journey across Kenya to experience mouthwatering traditional dishes, handcrafted kiondos and calabashes, festive folk dances, and inspiring cultural values!",
                    "sw": "Cultural Caravan & Folk Heritage"
                  },
                  "storyContext": {
                    "en": "Journey across Kenya to experience mouthwatering traditional dishes, handcrafted kiondos and calabashes, festive folk dances, and inspiring cultural values!",
                    "sw": "Cultural Caravan & Folk Heritage"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-culture-champion",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u8-02",
                  "subStrandId": "substrand-g3-env-u8",
                  "order": 2,
                  "title": {
                    "en": "National Pride & Mashujaa Heroes",
                    "sw": "National Pride & Mashujaa Heroes"
                  },
                  "description": {
                    "en": "Decipher the deep meanings of our Kenyan flag colors, sing the National Anthem with solemn dignity, and honor the gallant freedom fighters of Kenya!",
                    "sw": "National Pride & Mashujaa Heroes"
                  },
                  "storyContext": {
                    "en": "Decipher the deep meanings of our Kenyan flag colors, sing the National Anthem with solemn dignity, and honor the gallant freedom fighters of Kenya!",
                    "sw": "National Pride & Mashujaa Heroes"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
                  "coinReward": 29,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-patriot-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u9",
              "strandId": "strand-g3-env-social",
              "code": "ENV-G3-STR-02-SS3",
              "title": {
                "en": "Economic Activities and Markets in the Community",
                "sw": "Economic Activities and Markets in the Community"
              },
              "description": {
                "en": "Exploring income-generating activities in the local community (farming, retail trade, transport, fishing, carpentry), understanding buying and selling with Kenyan currency, differentiating needs from wants, and cultivating saving habits.",
                "sw": "Exploring income-generating activities in the local community (farming, retail trade, transport, fishing, carpentry), understanding buying and selling with Kenyan currency, differentiating needs from wants, and cultivating saving habits."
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
                  "id": "mission-g3-env-u9-01",
                  "subStrandId": "substrand-g3-env-u9",
                  "order": 1,
                  "title": {
                    "en": "Soko Hustle & Commerce Quest",
                    "sw": "Soko Hustle & Commerce Quest"
                  },
                  "description": {
                    "en": "Explore the bustling markets, farms, and artisan workshops of Kenya to discover diverse careers, trade practices, and the dignity of honest labor!",
                    "sw": "Soko Hustle & Commerce Quest"
                  },
                  "storyContext": {
                    "en": "Explore the bustling markets, farms, and artisan workshops of Kenya to discover diverse careers, trade practices, and the dignity of honest labor!",
                    "sw": "Soko Hustle & Commerce Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-commerce-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u9-02",
                  "subStrandId": "substrand-g3-env-u9",
                  "order": 2,
                  "title": {
                    "en": "Smart Spender & Akiba Master",
                    "sw": "Smart Spender & Akiba Master"
                  },
                  "description": {
                    "en": "Distinguish essential family needs from sweet temptations, handle Kenyan currency with accuracy, and unlock the secret power of saving in your piggy bank!",
                    "sw": "Smart Spender & Akiba Master"
                  },
                  "storyContext": {
                    "en": "Distinguish essential family needs from sweet temptations, handle Kenyan currency with accuracy, and unlock the secret power of saving in your piggy bank!",
                    "sw": "Smart Spender & Akiba Master"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-akiba-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-env-u10",
              "strandId": "strand-g3-env-social",
              "code": "ENV-G3-STR-02-SS4",
              "title": {
                "en": "Sanitation, Waste Management, and Personal Safety",
                "sw": "Sanitation, Waste Management, and Personal Safety"
              },
              "description": {
                "en": "Sorting biodegradable and non-biodegradable waste, applying the 3Rs (Reduce, Reuse, Recycle), maintaining school and home sanitation, practicing proper hand hygiene, applying basic first aid for minor injuries, and observing personal safety.",
                "sw": "Sorting biodegradable and non-biodegradable waste, applying the 3Rs (Reduce, Reuse, Recycle), maintaining school and home sanitation, practicing proper hand hygiene, applying basic first aid for minor injuries, and observing personal safety."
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
                  "id": "mission-g3-env-u10-01",
                  "subStrandId": "substrand-g3-env-u10",
                  "order": 1,
                  "title": {
                    "en": "Eco-Hero & Recycling Squad",
                    "sw": "Eco-Hero & Recycling Squad"
                  },
                  "description": {
                    "en": "Transform your school and home into spotless eco-zones: sort trash, build nutrient-rich compost pits, and champion the 3Rs to protect Kenya’s landscapes!",
                    "sw": "Eco-Hero & Recycling Squad"
                  },
                  "storyContext": {
                    "en": "Transform your school and home into spotless eco-zones: sort trash, build nutrient-rich compost pits, and champion the 3Rs to protect Kenya’s landscapes!",
                    "sw": "Eco-Hero & Recycling Squad"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-waste-warrior",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-env-u10-02",
                  "subStrandId": "substrand-g3-env-u10",
                  "order": 2,
                  "title": {
                    "en": "First Aid Champion & Safety Shield",
                    "sw": "First Aid Champion & Safety Shield"
                  },
                  "description": {
                    "en": "Master handwashing techniques, treat minor wounds and burns with prompt first aid, and guard your personal safety with confidence and voice!",
                    "sw": "First Aid Champion & Safety Shield"
                  },
                  "storyContext": {
                    "en": "Master handwashing techniques, treat minor wounds and burns with prompt first aid, and guard your personal safety with confidence and voice!",
                    "sw": "First Aid Champion & Safety Shield"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 160,
                  "coinReward": 32,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-safety-guardian",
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
      "id": "la-g3-creative",
      "gradeId": "grade-3",
      "code": "GRADE-3-CREA",
      "title": {
        "en": "Creative Activities",
        "sw": "Shughuli za Sanaa na Michezo"
      },
      "description": {
        "en": "Cultivating artistic expression, musical rhythms, Kenyan traditional games, movement skills, and healthy physical education.",
        "sw": "Mtaala wa Shughuli za Sanaa na Michezo kwa Grade 3"
      },
      "icon": "Palette",
      "color": "#8b5cf6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 5,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-cr-art",
          "subjectId": "la-g3-creative",
          "code": "CR-G3-STR-01",
          "title": {
            "en": "Art and Craft",
            "sw": "Sanaa na Utendaji"
          },
          "description": {
            "en": "Picture making with lines, shapes, and color; exploring indigenous crafts and weaving; modeling pottery and sculpting with local materials.",
            "sw": "Sanaa na Utendaji"
          },
          "icon": "palette",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cr-u1",
              "strandId": "strand-g3-cr-art",
              "code": "CR-G3-STR-01-SS1",
              "title": {
                "en": "Drawing and Coloring",
                "sw": "Drawing and Coloring"
              },
              "description": {
                "en": "Exploring lines (straight, curved, wavy, zigzag), creating textures and patterns, drawing still-life objects from observation (fruits, calabashes, huts), and coloring neatly within boundaries.",
                "sw": "Exploring lines (straight, curved, wavy, zigzag), creating textures and patterns, drawing still-life objects from observation (fruits, calabashes, huts), and coloring neatly within boundaries."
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
                  "id": "mission-g3-cr-u1-01",
                  "subStrandId": "substrand-g3-cr-u1",
                  "order": 1,
                  "title": {
                    "en": "Line Maestro & Pattern Quest",
                    "sw": "Line Maestro & Pattern Quest"
                  },
                  "description": {
                    "en": "Explore the magic of lines in nature and Kenyan crafts: draw lightning zigzags, rolling ocean waves, and ornate geometric borders!",
                    "sw": "Line Maestro & Pattern Quest"
                  },
                  "storyContext": {
                    "en": "Explore the magic of lines in nature and Kenyan crafts: draw lightning zigzags, rolling ocean waves, and ornate geometric borders!",
                    "sw": "Line Maestro & Pattern Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 120,
                  "coinReward": 24,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-line-maestro",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u1-02",
                  "subStrandId": "substrand-g3-cr-u1",
                  "order": 2,
                  "title": {
                    "en": "Still-Life Studio & Fruit Basket Challenge",
                    "sw": "Still-Life Studio & Fruit Basket Challenge"
                  },
                  "description": {
                    "en": "Set up your artist easel: observe juicy Kenyan mangoes and traditional clay pots, sketch proportionate outlines, and shade like a master!",
                    "sw": "Still-Life Studio & Fruit Basket Challenge"
                  },
                  "storyContext": {
                    "en": "Set up your artist easel: observe juicy Kenyan mangoes and traditional clay pots, sketch proportionate outlines, and shade like a master!",
                    "sw": "Still-Life Studio & Fruit Basket Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sketch-virtuoso",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cr-u2",
              "strandId": "strand-g3-cr-art",
              "code": "CR-G3-STR-01-SS2",
              "title": {
                "en": "Painting and Mosaic / Collage",
                "sw": "Painting and Mosaic / Collage"
              },
              "description": {
                "en": "Exploring primary colors (Red, Blue, Yellow), mixing secondary colors (Green, Orange, Purple), using paintbrushes and natural stamps, and creating mosaics/collages using paper cuttings, dry seeds, and fabric scraps.",
                "sw": "Exploring primary colors (Red, Blue, Yellow), mixing secondary colors (Green, Orange, Purple), using paintbrushes and natural stamps, and creating mosaics/collages using paper cuttings, dry seeds, and fabric scraps."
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
                  "id": "mission-g3-cr-u2-01",
                  "subStrandId": "substrand-g3-cr-u2",
                  "order": 1,
                  "title": {
                    "en": "Color Alchemist & Paintbrush Wizard",
                    "sw": "Color Alchemist & Paintbrush Wizard"
                  },
                  "description": {
                    "en": "Dip into the color wheel: identify primary colors, blend vibrant secondaries, and master clean paintbrush techniques on your canvas!",
                    "sw": "Color Alchemist & Paintbrush Wizard"
                  },
                  "storyContext": {
                    "en": "Dip into the color wheel: identify primary colors, blend vibrant secondaries, and master clean paintbrush techniques on your canvas!",
                    "sw": "Color Alchemist & Paintbrush Wizard"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-color-alchemist",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u2-02",
                  "subStrandId": "substrand-g3-cr-u2",
                  "order": 2,
                  "title": {
                    "en": "Mosaic Master & Collage Crafter",
                    "sw": "Mosaic Master & Collage Crafter"
                  },
                  "description": {
                    "en": "Gather seeds, colored paper strips, and kitenge offcuts to assemble textured mosaics and eco-friendly collages bursting with character!",
                    "sw": "Mosaic Master & Collage Crafter"
                  },
                  "storyContext": {
                    "en": "Gather seeds, colored paper strips, and kitenge offcuts to assemble textured mosaics and eco-friendly collages bursting with character!",
                    "sw": "Mosaic Master & Collage Crafter"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-mosaic-artisan",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cr-u3",
              "strandId": "strand-g3-cr-art",
              "code": "CR-G3-STR-01-SS3",
              "title": {
                "en": "Indigenous Crafts and Weaving",
                "sw": "Indigenous Crafts and Weaving"
              },
              "description": {
                "en": "Exploring traditional Kenyan weaving and plaiting with banana fibers, sisal twine, reeds, and paper strips, learning the over-and-under weaving structure, and practicing paper folding (origami).",
                "sw": "Exploring traditional Kenyan weaving and plaiting with banana fibers, sisal twine, reeds, and paper strips, learning the over-and-under weaving structure, and practicing paper folding (origami)."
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
                  "id": "mission-g3-cr-u3-01",
                  "subStrandId": "substrand-g3-cr-u3",
                  "order": 1,
                  "title": {
                    "en": "Weaving Loom & Mkeka Crafter",
                    "sw": "Weaving Loom & Mkeka Crafter"
                  },
                  "description": {
                    "en": "Master the over-and-under pattern: set up your warp loom, thread colorful weft strips, and weave vibrant table mats and coasters!",
                    "sw": "Weaving Loom & Mkeka Crafter"
                  },
                  "storyContext": {
                    "en": "Master the over-and-under pattern: set up your warp loom, thread colorful weft strips, and weave vibrant table mats and coasters!",
                    "sw": "Weaving Loom & Mkeka Crafter"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-weaver-guild",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u3-02",
                  "subStrandId": "substrand-g3-cr-u3",
                  "order": 2,
                  "title": {
                    "en": "Plaiting Prodigy & Origami Master",
                    "sw": "Plaiting Prodigy & Origami Master"
                  },
                  "description": {
                    "en": "Braid 3-strand sisal ropes with deft fingers, fold paper into crisp sailing dhows and accordion fans, and display your craft portfolio!",
                    "sw": "Plaiting Prodigy & Origami Master"
                  },
                  "storyContext": {
                    "en": "Braid 3-strand sisal ropes with deft fingers, fold paper into crisp sailing dhows and accordion fans, and display your craft portfolio!",
                    "sw": "Plaiting Prodigy & Origami Master"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-origami-sculptor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cr-u4",
              "strandId": "strand-g3-cr-art",
              "code": "CR-G3-STR-01-SS4",
              "title": {
                "en": "Modeling and Pottery",
                "sw": "Modeling and Pottery"
              },
              "description": {
                "en": "Preparing clay by kneading and wedging, shaping hollow containers with the pinch pot and coil techniques, sculpting animal figurines, and adding incised decorative patterns.",
                "sw": "Preparing clay by kneading and wedging, shaping hollow containers with the pinch pot and coil techniques, sculpting animal figurines, and adding incised decorative patterns."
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
                  "id": "mission-g3-cr-u4-01",
                  "subStrandId": "substrand-g3-cr-u4",
                  "order": 1,
                  "title": {
                    "en": "Master Potter & Pinch Pot Quest",
                    "sw": "Master Potter & Pinch Pot Quest"
                  },
                  "description": {
                    "en": "Dig into pliable clay: knead out hidden air pockets, hollow out thumb pinch pots, and roll snake coils to craft traditional kitchen pottery!",
                    "sw": "Master Potter & Pinch Pot Quest"
                  },
                  "storyContext": {
                    "en": "Dig into pliable clay: knead out hidden air pockets, hollow out thumb pinch pots, and roll snake coils to craft traditional kitchen pottery!",
                    "sw": "Master Potter & Pinch Pot Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-potter-wheel",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u4-02",
                  "subStrandId": "substrand-g3-cr-u4",
                  "order": 2,
                  "title": {
                    "en": "Clay Menagerie & Animal Sculptor",
                    "sw": "Clay Menagerie & Animal Sculptor"
                  },
                  "description": {
                    "en": "Sculpt spirited Kenyan farm animals: attach horns with slip, incise intricate feathers and hide textures, and cure pottery in the cool shade!",
                    "sw": "Clay Menagerie & Animal Sculptor"
                  },
                  "storyContext": {
                    "en": "Sculpt spirited Kenyan farm animals: attach horns with slip, incise intricate feathers and hide textures, and cure pottery in the cool shade!",
                    "sw": "Clay Menagerie & Animal Sculptor"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
                  "coinReward": 29,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-clay-sculptor",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-cr-music",
          "subjectId": "la-g3-creative",
          "code": "CR-G3-STR-02",
          "title": {
            "en": "Music and Movement",
            "sw": "Muziki na Miondoko"
          },
          "description": {
            "en": "Singing folk songs and patriotic tunes, mastering rhythm and tempo, performing Kenyan singing games, and playing authentic percussion and wind instruments.",
            "sw": "Muziki na Miondoko"
          },
          "icon": "music",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cr-u5",
              "strandId": "strand-g3-cr-music",
              "code": "CR-G3-STR-02-SS1",
              "title": {
                "en": "Singing and Performance",
                "sw": "Singing and Performance"
              },
              "description": {
                "en": "Practicing vocal warm-ups, performing patriotic anthems and soothing Kenyan lullabies, playing musical singing games, mastering diction, and exhibiting expressive stage confidence.",
                "sw": "Practicing vocal warm-ups, performing patriotic anthems and soothing Kenyan lullabies, playing musical singing games, mastering diction, and exhibiting expressive stage confidence."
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
                  "id": "mission-g3-cr-u5-01",
                  "subStrandId": "substrand-g3-cr-u5",
                  "order": 1,
                  "title": {
                    "en": "Melodious Choir & Patriotic Anthem Quest",
                    "sw": "Melodious Choir & Patriotic Anthem Quest"
                  },
                  "description": {
                    "en": "Step up to the choir riser: master belly breathing and vocal warm-ups, sing Kenya’s proud patriotic songs in clear tune, and perform gentle lullabies!",
                    "sw": "Melodious Choir & Patriotic Anthem Quest"
                  },
                  "storyContext": {
                    "en": "Step up to the choir riser: master belly breathing and vocal warm-ups, sing Kenya’s proud patriotic songs in clear tune, and perform gentle lullabies!",
                    "sw": "Melodious Choir & Patriotic Anthem Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-vocal-star",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u5-02",
                  "subStrandId": "substrand-g3-cr-u5",
                  "order": 2,
                  "title": {
                    "en": "Singing Games & Circle Dance Jubilee",
                    "sw": "Singing Games & Circle Dance Jubilee"
                  },
                  "description": {
                    "en": "Join hands on the playground: chant classic Kenyan games, sync hand-clapping cadences, and dramatize folk stories through movement!",
                    "sw": "Singing Games & Circle Dance Jubilee"
                  },
                  "storyContext": {
                    "en": "Join hands on the playground: chant classic Kenyan games, sync hand-clapping cadences, and dramatize folk stories through movement!",
                    "sw": "Singing Games & Circle Dance Jubilee"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-game-song-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cr-u6",
              "strandId": "strand-g3-cr-music",
              "code": "CR-G3-STR-02-SS2",
              "title": {
                "en": "Rhythm, Tempo, and Kenyan Instruments",
                "sw": "Rhythm, Tempo, and Kenyan Instruments"
              },
              "description": {
                "en": "Distinguishing steady beat from rhythm, exploring fast and slow tempo, recognizing pitch variations, and playing traditional instruments: drums (ngoma), kayamba, wind horns (abu), and stringed lyres (nyatiti).",
                "sw": "Distinguishing steady beat from rhythm, exploring fast and slow tempo, recognizing pitch variations, and playing traditional instruments: drums (ngoma), kayamba, wind horns (abu), and stringed lyres (nyatiti)."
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
                  "id": "mission-g3-cr-u6-01",
                  "subStrandId": "substrand-g3-cr-u6",
                  "order": 1,
                  "title": {
                    "en": "Rhythm Rider & Tempo Master",
                    "sw": "Rhythm Rider & Tempo Master"
                  },
                  "description": {
                    "en": "Keep the steady heartbeat of African music: clap syncopated cadences, switch from slow to lightning tempo, and master soft and loud dynamics!",
                    "sw": "Rhythm Rider & Tempo Master"
                  },
                  "storyContext": {
                    "en": "Keep the steady heartbeat of African music: clap syncopated cadences, switch from slow to lightning tempo, and master soft and loud dynamics!",
                    "sw": "Rhythm Rider & Tempo Master"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-rhythm-rider",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u6-02",
                  "subStrandId": "substrand-g3-cr-u6",
                  "order": 2,
                  "title": {
                    "en": "Instrument Virtuoso & Ngoma Beats",
                    "sw": "Instrument Virtuoso & Ngoma Beats"
                  },
                  "description": {
                    "en": "Enter the traditional Kenyan musical sanctuary: beat resonant cowhide drums, shake reed kayambas, blow mystical horns, and pluck the eight-stringed nyatiti!",
                    "sw": "Instrument Virtuoso & Ngoma Beats"
                  },
                  "storyContext": {
                    "en": "Enter the traditional Kenyan musical sanctuary: beat resonant cowhide drums, shake reed kayambas, blow mystical horns, and pluck the eight-stringed nyatiti!",
                    "sw": "Instrument Virtuoso & Ngoma Beats"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
                  "coinReward": 29,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ngoma-master",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-cr-phe",
          "subjectId": "la-g3-creative",
          "code": "CR-G3-STR-03",
          "title": {
            "en": "Physical and Health Education",
            "sw": "Elimu ya Kimwili na Afya"
          },
          "description": {
            "en": "Developing locomotor and balance skills, engaging in cooperative ball games and traditional playground games, and learning physical hygiene and safety.",
            "sw": "Elimu ya Kimwili na Afya"
          },
          "icon": "activity",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cr-u7",
              "strandId": "strand-g3-cr-phe",
              "code": "CR-G3-STR-03-SS1",
              "title": {
                "en": "Basic Locomotor and Non-Locomotor Movements",
                "sw": "Basic Locomotor and Non-Locomotor Movements"
              },
              "description": {
                "en": "Practicing locomotor traveling movements (running, skipping, hopping, galloping, dodging), non-locomotor stationary movements (stretching, twisting, balancing), gymnastics animal walks (crab walk, frog jump), and spatial awareness.",
                "sw": "Practicing locomotor traveling movements (running, skipping, hopping, galloping, dodging), non-locomotor stationary movements (stretching, twisting, balancing), gymnastics animal walks (crab walk, frog jump), and spatial awareness."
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
                  "id": "mission-g3-cr-u7-01",
                  "subStrandId": "substrand-g3-cr-u7",
                  "order": 1,
                  "title": {
                    "en": "Agility Sprint & Dodging Dash",
                    "sw": "Agility Sprint & Dodging Dash"
                  },
                  "description": {
                    "en": "Sprint across the athletic track: master step-hop skipping, gallop like a gazelle, execute lightning dodges, and bend with fluid grace!",
                    "sw": "Agility Sprint & Dodging Dash"
                  },
                  "storyContext": {
                    "en": "Sprint across the athletic track: master step-hop skipping, gallop like a gazelle, execute lightning dodges, and bend with fluid grace!",
                    "sw": "Agility Sprint & Dodging Dash"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-agility-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u7-02",
                  "subStrandId": "substrand-g3-cr-u7",
                  "order": 2,
                  "title": {
                    "en": "Animal Acrobat & Balance Beam Quest",
                    "sw": "Animal Acrobat & Balance Beam Quest"
                  },
                  "description": {
                    "en": "Transform into a safari gymnast: scuttle like a crab, leap like a savanna frog, and lock into an unshakeable one-legged stork balance!",
                    "sw": "Animal Acrobat & Balance Beam Quest"
                  },
                  "storyContext": {
                    "en": "Transform into a safari gymnast: scuttle like a crab, leap like a savanna frog, and lock into an unshakeable one-legged stork balance!",
                    "sw": "Animal Acrobat & Balance Beam Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-acrobat-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cr-u8",
              "strandId": "strand-g3-cr-phe",
              "code": "CR-G3-STR-03-SS2",
              "title": {
                "en": "Ball Handling and Traditional Kenyan Games",
                "sw": "Ball Handling and Traditional Kenyan Games"
              },
              "description": {
                "en": "Developing ball handling fundamentals (two-handed catching, chest pass, instep kicking, foot dribbling), making improvised balls (bladder/sock balls), and playing traditional Kenyan games (kati, kibe, bano) with fair play.",
                "sw": "Developing ball handling fundamentals (two-handed catching, chest pass, instep kicking, foot dribbling), making improvised balls (bladder/sock balls), and playing traditional Kenyan games (kati, kibe, bano) with fair play."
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
                  "id": "mission-g3-cr-u8-01",
                  "subStrandId": "substrand-g3-cr-u8",
                  "order": 1,
                  "title": {
                    "en": "Ball Maestro & Field Champion",
                    "sw": "Ball Maestro & Field Champion"
                  },
                  "description": {
                    "en": "Take the field: catch incoming passes with soft hands, deliver pinpoint chest passes, curve instep soccer kicks, and build your own sock ball!",
                    "sw": "Ball Maestro & Field Champion"
                  },
                  "storyContext": {
                    "en": "Take the field: catch incoming passes with soft hands, deliver pinpoint chest passes, curve instep soccer kicks, and build your own sock ball!",
                    "sw": "Ball Maestro & Field Champion"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
                  "coinReward": 29,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-ball-maestro",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u8-02",
                  "subStrandId": "substrand-g3-cr-u8",
                  "order": 2,
                  "title": {
                    "en": "Playground Legends: Kati & Kibe Challenge",
                    "sw": "Playground Legends: Kati & Kibe Challenge"
                  },
                  "description": {
                    "en": "Rule the school court: dodge flying balls in Kati, dash to the home base in Kibe, flick marbles in Bano, and demonstrate golden sportsmanship!",
                    "sw": "Playground Legends: Kati & Kibe Challenge"
                  },
                  "storyContext": {
                    "en": "Rule the school court: dodge flying balls in Kati, dash to the home base in Kibe, flick marbles in Bano, and demonstrate golden sportsmanship!",
                    "sw": "Playground Legends: Kati & Kibe Challenge"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 155,
                  "coinReward": 31,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-kati-champion",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cr-u9",
              "strandId": "strand-g3-cr-phe",
              "code": "CR-G3-STR-03-SS3",
              "title": {
                "en": "Physical Fitness, Health, and Water Safety",
                "sw": "Physical Fitness, Health, and Water Safety"
              },
              "description": {
                "en": "Understanding dynamic warm-ups and cool-down routines, appreciating hydration and nutritious fuel for exercise, understanding rest and recovery, and observing essential safety around swimming pools, ponds, and swollen rivers.",
                "sw": "Understanding dynamic warm-ups and cool-down routines, appreciating hydration and nutritious fuel for exercise, understanding rest and recovery, and observing essential safety around swimming pools, ponds, and swollen rivers."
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
                  "id": "mission-g3-cr-u9-01",
                  "subStrandId": "substrand-g3-cr-u9",
                  "order": 1,
                  "title": {
                    "en": "Fitness Dynamo & Hydration Hero",
                    "sw": "Fitness Dynamo & Hydration Hero"
                  },
                  "description": {
                    "en": "Level up your athletic performance: execute injury-preventing warm-ups, cool down tired muscles, replenish body water, and rest for peak energy!",
                    "sw": "Fitness Dynamo & Hydration Hero"
                  },
                  "storyContext": {
                    "en": "Level up your athletic performance: execute injury-preventing warm-ups, cool down tired muscles, replenish body water, and rest for peak energy!",
                    "sw": "Fitness Dynamo & Hydration Hero"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-fitness-dynamo",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cr-u9-02",
                  "subStrandId": "substrand-g3-cr-u9",
                  "order": 2,
                  "title": {
                    "en": "Water Safety Sentinel & Lifesaver Quest",
                    "sw": "Water Safety Sentinel & Lifesaver Quest"
                  },
                  "description": {
                    "en": "Become a certified safety guardian: navigate pool rules, steer clear of dangerous swollen rivers, and master the \"Reach or Throw\" rescue protocol!",
                    "sw": "Water Safety Sentinel & Lifesaver Quest"
                  },
                  "storyContext": {
                    "en": "Become a certified safety guardian: navigate pool rules, steer clear of dangerous swollen rivers, and master the \"Reach or Throw\" rescue protocol!",
                    "sw": "Water Safety Sentinel & Lifesaver Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 160,
                  "coinReward": 32,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-water-lifesaver",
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
      "id": "la-g3-cre",
      "gradeId": "grade-3",
      "code": "GRADE-3-CHRI",
      "title": {
        "en": "Christian Religious Education",
        "sw": "Elimu ya Dini ya Kikristo"
      },
      "description": {
        "en": "Learning God’s creation, understanding the Holy Bible, exploring the life, miracles, and love of Jesus Christ, and practicing Christian values.",
        "sw": "Mtaala wa Elimu ya Dini ya Kikristo kwa Grade 3"
      },
      "icon": "Heart",
      "color": "#f97316",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 6,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-cre-creation",
          "subjectId": "la-g3-cre",
          "code": "CRE-G3-STR-01",
          "title": {
            "en": "Creation",
            "sw": "Uumbaji"
          },
          "description": {
            "en": "God created human beings, senses as divine gifts, self-worth, and caring for God’s creation (plants and animals).",
            "sw": "Uumbaji"
          },
          "icon": "sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cre-u1",
              "strandId": "strand-g3-cre-creation",
              "code": "CRE-G3-STR-01-SS1",
              "title": {
                "en": "God’s Creation and My Body",
                "sw": "God’s Creation and My Body"
              },
              "description": {
                "en": "Discovering that God created each person uniquely in His image, appreciating the five body senses as special gifts, caring for our bodies, and stewarding God’s creation in nature.",
                "sw": "Discovering that God created each person uniquely in His image, appreciating the five body senses as special gifts, caring for our bodies, and stewarding God’s creation in nature."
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
                  "id": "mission-g3-cre-u1-01",
                  "subStrandId": "substrand-g3-cre-u1",
                  "order": 1,
                  "title": {
                    "en": "Divine Masterpiece & Five Senses Quest",
                    "sw": "Divine Masterpiece & Five Senses Quest"
                  },
                  "description": {
                    "en": "Explore the miracle of your creation: thank God for your unique gifts, discover the wonder of the five senses, and use your talents to help others!",
                    "sw": "Divine Masterpiece & Five Senses Quest"
                  },
                  "storyContext": {
                    "en": "Explore the miracle of your creation: thank God for your unique gifts, discover the wonder of the five senses, and use your talents to help others!",
                    "sw": "Divine Masterpiece & Five Senses Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 120,
                  "coinReward": 24,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-divine-spark",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cre-u1-02",
                  "subStrandId": "substrand-g3-cre-u1",
                  "order": 2,
                  "title": {
                    "en": "Eden Stewards & Shamba Caretakers",
                    "sw": "Eden Stewards & Shamba Caretakers"
                  },
                  "description": {
                    "en": "Walk in the footsteps of Adam and Eve: tend green seedlings, water thirsty farm animals, and keep God’s creation sparkling clean!",
                    "sw": "Eden Stewards & Shamba Caretakers"
                  },
                  "storyContext": {
                    "en": "Walk in the footsteps of Adam and Eve: tend green seedlings, water thirsty farm animals, and keep God’s creation sparkling clean!",
                    "sw": "Eden Stewards & Shamba Caretakers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-creation-keeper",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-cre-bible",
          "subjectId": "la-g3-cre",
          "code": "CRE-G3-STR-02",
          "title": {
            "en": "The Holy Bible",
            "sw": "Biblia Takatifu"
          },
          "description": {
            "en": "The Bible as the Word of God, Old and New Testaments, handling the Bible with reverence, Samuel’s call, and David’s faith against Goliath.",
            "sw": "Biblia Takatifu"
          },
          "icon": "book-open",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cre-u2",
              "strandId": "strand-g3-cre-bible",
              "code": "CRE-G3-STR-02-SS1",
              "title": {
                "en": "The Bible as the Word of God",
                "sw": "The Bible as the Word of God"
              },
              "description": {
                "en": "Understanding the Holy Bible as God’s inspired guide, recognizing the Old Testament (39 books) and New Testament (27 books), handling the Bible with respect, the call of young Samuel, and David’s courageous faith in defeating Goliath.",
                "sw": "Understanding the Holy Bible as God’s inspired guide, recognizing the Old Testament (39 books) and New Testament (27 books), handling the Bible with respect, the call of young Samuel, and David’s courageous faith in defeating Goliath."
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
                  "id": "mission-g3-cre-u2-01",
                  "subStrandId": "substrand-g3-cre-u2",
                  "order": 1,
                  "title": {
                    "en": "Scripture Scholar & Testament Detective",
                    "sw": "Scripture Scholar & Testament Detective"
                  },
                  "description": {
                    "en": "Explore the library of God’s Word: count the 66 sacred books, divide Old and New Testaments, and treasure the Holy Scriptures with reverent care!",
                    "sw": "Scripture Scholar & Testament Detective"
                  },
                  "storyContext": {
                    "en": "Explore the library of God’s Word: count the 66 sacred books, divide Old and New Testaments, and treasure the Holy Scriptures with reverent care!",
                    "sw": "Scripture Scholar & Testament Detective"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-bible-scholar",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cre-u2-02",
                  "subStrandId": "substrand-g3-cre-u2",
                  "order": 2,
                  "title": {
                    "en": "Temple Call & Giant Slayer Quest",
                    "sw": "Temple Call & Giant Slayer Quest"
                  },
                  "description": {
                    "en": "Answer God’s call like young Samuel in Shiloh, step onto the battlefield with shepherd David, and conquer fear through unshakable faith!",
                    "sw": "Temple Call & Giant Slayer Quest"
                  },
                  "storyContext": {
                    "en": "Answer God’s call like young Samuel in Shiloh, step onto the battlefield with shepherd David, and conquer fear through unshakable faith!",
                    "sw": "Temple Call & Giant Slayer Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-faith-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-cre-jesus",
          "subjectId": "la-g3-cre",
          "code": "CRE-G3-STR-03",
          "title": {
            "en": "The Early Life and Ministry of Jesus Christ",
            "sw": "Maisha na Huduma ya Yesu Kristo"
          },
          "description": {
            "en": "The birth of Jesus in Bethlehem, the Wise Men, Baptism by John in River Jordan, disciples, calming the storm, feeding 5,000, and the Good Samaritan.",
            "sw": "Maisha na Huduma ya Yesu Kristo"
          },
          "icon": "sparkles",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cre-u3",
              "strandId": "strand-g3-cre-jesus",
              "code": "CRE-G3-STR-03-SS1",
              "title": {
                "en": "The Birth and Baptism of Jesus",
                "sw": "The Birth and Baptism of Jesus"
              },
              "description": {
                "en": "Exploring the birth of Jesus Christ in Bethlehem, the angelic announcement to the shepherds, the visit of the Wise Men bearing gifts, the baptism of Jesus by John in River Jordan, and calling His first disciples.",
                "sw": "Exploring the birth of Jesus Christ in Bethlehem, the angelic announcement to the shepherds, the visit of the Wise Men bearing gifts, the baptism of Jesus by John in River Jordan, and calling His first disciples."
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
                  "id": "mission-g3-cre-u3-01",
                  "subStrandId": "substrand-g3-cre-u3",
                  "order": 1,
                  "title": {
                    "en": "Bethlehem Star & Nativity Caravan",
                    "sw": "Bethlehem Star & Nativity Caravan"
                  },
                  "description": {
                    "en": "Follow the wondrous eastern star to Bethlehem: rejoice with nighttime shepherds, unwrap the gifts of the Magi, and celebrate the true meaning of Christmas!",
                    "sw": "Bethlehem Star & Nativity Caravan"
                  },
                  "storyContext": {
                    "en": "Follow the wondrous eastern star to Bethlehem: rejoice with nighttime shepherds, unwrap the gifts of the Magi, and celebrate the true meaning of Christmas!",
                    "sw": "Bethlehem Star & Nativity Caravan"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-nativity-star",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cre-u3-02",
                  "subStrandId": "substrand-g3-cre-u3",
                  "order": 2,
                  "title": {
                    "en": "Jordan Waters & Fisher of Men Quest",
                    "sw": "Jordan Waters & Fisher of Men Quest"
                  },
                  "description": {
                    "en": "Wade into the sacred waters of River Jordan: witness the descending dove of the Holy Spirit, answer Jesus’ call at Galilee, and become a disciple of light!",
                    "sw": "Jordan Waters & Fisher of Men Quest"
                  },
                  "storyContext": {
                    "en": "Wade into the sacred waters of River Jordan: witness the descending dove of the Holy Spirit, answer Jesus’ call at Galilee, and become a disciple of light!",
                    "sw": "Jordan Waters & Fisher of Men Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-jordan-dove",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            },
            {
              "id": "substrand-g3-cre-u4",
              "strandId": "strand-g3-cre-jesus",
              "code": "CRE-G3-STR-03-SS2",
              "title": {
                "en": "Miracles and Teachings of Jesus",
                "sw": "Miracles and Teachings of Jesus"
              },
              "description": {
                "en": "Exploring the compassion and divine power of Jesus Christ: calming the storm on Lake Galilee, feeding the 5,000 with five loaves and two fish, and living out the Parable of the Good Samaritan.",
                "sw": "Exploring the compassion and divine power of Jesus Christ: calming the storm on Lake Galilee, feeding the 5,000 with five loaves and two fish, and living out the Parable of the Good Samaritan."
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
                  "id": "mission-g3-cre-u4-01",
                  "subStrandId": "substrand-g3-cre-u4",
                  "order": 1,
                  "title": {
                    "en": "Miracle Voyager & Five Loaves Quest",
                    "sw": "Miracle Voyager & Five Loaves Quest"
                  },
                  "description": {
                    "en": "Ride through the calming of Galilee’s raging waves, share the boy’s humble barley loaves, and experience the multiplying power of Jesus’ blessings!",
                    "sw": "Miracle Voyager & Five Loaves Quest"
                  },
                  "storyContext": {
                    "en": "Ride through the calming of Galilee’s raging waves, share the boy’s humble barley loaves, and experience the multiplying power of Jesus’ blessings!",
                    "sw": "Miracle Voyager & Five Loaves Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-miracle-voyager",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cre-u4-02",
                  "subStrandId": "substrand-g3-cre-u4",
                  "order": 2,
                  "title": {
                    "en": "Samaritan Trail & Compassion Road",
                    "sw": "Samaritan Trail & Compassion Road"
                  },
                  "description": {
                    "en": "Trek the rocky road from Jerusalem to Jericho: bandage wounded travelers with tender care, overcome prejudice, and be a true neighbor to all!",
                    "sw": "Samaritan Trail & Compassion Road"
                  },
                  "storyContext": {
                    "en": "Trek the rocky road from Jerusalem to Jericho: bandage wounded travelers with tender care, overcome prejudice, and be a true neighbor to all!",
                    "sw": "Samaritan Trail & Compassion Road"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
                  "coinReward": 29,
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
        },
        {
          "id": "strand-g3-cre-values",
          "subjectId": "la-g3-cre",
          "code": "CRE-G3-STR-04",
          "title": {
            "en": "Christian Living and Values",
            "sw": "Maadili na Maisha ya Kikristo"
          },
          "description": {
            "en": "Living in honesty, repentance, and obedience; Zacchaeus; obeying parents and teachers; sharing food and caring for the needy.",
            "sw": "Maadili na Maisha ya Kikristo"
          },
          "icon": "church",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-cre-u5",
              "strandId": "strand-g3-cre-values",
              "code": "CRE-G3-STR-04-SS1",
              "title": {
                "en": "Forgiveness, Sharing, and Obedience",
                "sw": "Forgiveness, Sharing, and Obedience"
              },
              "description": {
                "en": "Living in repentance and honesty through the story of Zacchaeus, practicing obedience to parents and teachers, sharing food and resources with orphans and the needy, and exercising daily forgiveness.",
                "sw": "Living in repentance and honesty through the story of Zacchaeus, practicing obedience to parents and teachers, sharing food and resources with orphans and the needy, and exercising daily forgiveness."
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
                  "id": "mission-g3-cre-u5-01",
                  "subStrandId": "substrand-g3-cre-u5",
                  "order": 1,
                  "title": {
                    "en": "Sycamore Climber & Restitution Quest",
                    "sw": "Sycamore Climber & Restitution Quest"
                  },
                  "description": {
                    "en": "Scramble up the leafy branches of Jericho: meet the seeking heart of Zacchaeus, welcome Jesus into your home, and restore stolen goods fourfold!",
                    "sw": "Sycamore Climber & Restitution Quest"
                  },
                  "storyContext": {
                    "en": "Scramble up the leafy branches of Jericho: meet the seeking heart of Zacchaeus, welcome Jesus into your home, and restore stolen goods fourfold!",
                    "sw": "Sycamore Climber & Restitution Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-restitution-hero",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-cre-u5-02",
                  "subStrandId": "substrand-g3-cre-u5",
                  "order": 2,
                  "title": {
                    "en": "Charity Champion & Peacemaker Shield",
                    "sw": "Charity Champion & Peacemaker Shield"
                  },
                  "description": {
                    "en": "Live out the Sermon on the Mount: honor parents, mend broken friendships with forgiveness, and share bountiful gifts with orphans and the needy!",
                    "sw": "Charity Champion & Peacemaker Shield"
                  },
                  "storyContext": {
                    "en": "Live out the Sermon on the Mount: honor parents, mend broken friendships with forgiveness, and share bountiful gifts with orphans and the needy!",
                    "sw": "Charity Champion & Peacemaker Shield"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-peacemaker-star",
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
      "id": "la-g3-ire",
      "gradeId": "grade-3",
      "code": "GRADE-3-ISLA",
      "title": {
        "en": "Islamic Religious Education",
        "sw": "Elimu ya Dini ya Kiislamu"
      },
      "description": {
        "en": "Reciting selected Surahs of the Holy Qur'an, learning the noble life and character of Prophet Muhammad (SAW), practicing Islamic manners (Akhlaq), and understanding the pillars of Islam, Wudhu, and Salah.",
        "sw": "Mtaala wa Elimu ya Dini ya Kiislamu kwa Grade 3"
      },
      "icon": "Moon",
      "color": "#14b8a6",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 7,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-ire-quran",
          "subjectId": "la-g3-ire",
          "code": "IRE-G3-STR-01",
          "title": {
            "en": "Qur'an",
            "sw": "Qur'ani Tukufu"
          },
          "description": {
            "en": "Selected Surahs: Surah Al-Fatihah, Al-Ikhlas, Al-Falaq, and An-Nas; reverence and etiquette for handling the Holy Book.",
            "sw": "Qur'ani Tukufu"
          },
          "icon": "scroll",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-ire-u1",
              "strandId": "strand-g3-ire-quran",
              "code": "IRE-G3-STR-01-SS1",
              "title": {
                "en": "Selected Surahs and the Holy Qur'an",
                "sw": "Selected Surahs and the Holy Qur'an"
              },
              "description": {
                "en": "Reciting and understanding the themes of Surah Al-Fatihah (The Opening), Surah Al-Ikhlas (Purity of Faith), Surah Al-Falaq (The Daybreak), and Surah An-Nas (Mankind), and demonstrating proper etiquette when handling the Holy Qur'an.",
                "sw": "Reciting and understanding the themes of Surah Al-Fatihah (The Opening), Surah Al-Ikhlas (Purity of Faith), Surah Al-Falaq (The Daybreak), and Surah An-Nas (Mankind), and demonstrating proper etiquette when handling the Holy Qur'an."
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
                  "id": "mission-g3-ire-u1-01",
                  "subStrandId": "substrand-g3-ire-u1",
                  "order": 1,
                  "title": {
                    "en": "The Opening Light: Al-Fatihah & Tawhid Quest",
                    "sw": "The Opening Light: Al-Fatihah & Tawhid Quest"
                  },
                  "description": {
                    "en": "Master the crown of the Qur'an: recite Surah Al-Fatihah with melodious Tajweed, declare the Oneness of Allah in Al-Ikhlas, and unlock heavenly rewards!",
                    "sw": "The Opening Light: Al-Fatihah & Tawhid Quest"
                  },
                  "storyContext": {
                    "en": "Master the crown of the Qur'an: recite Surah Al-Fatihah with melodious Tajweed, declare the Oneness of Allah in Al-Ikhlas, and unlock heavenly rewards!",
                    "sw": "The Opening Light: Al-Fatihah & Tawhid Quest"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 125,
                  "coinReward": 25,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-fatihah-crown",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-ire-u1-02",
                  "subStrandId": "substrand-g3-ire-u1",
                  "order": 2,
                  "title": {
                    "en": "Shield of Faith: Mu’awwidhatayn & Mushaf Care",
                    "sw": "Shield of Faith: Mu’awwidhatayn & Mushaf Care"
                  },
                  "description": {
                    "en": "Seek divine refuge with Surah Al-Falaq and An-Nas, ward off whispering temptations, and honor the sacred Mushaf with Wudhu and elevated care!",
                    "sw": "Shield of Faith: Mu’awwidhatayn & Mushaf Care"
                  },
                  "storyContext": {
                    "en": "Seek divine refuge with Surah Al-Falaq and An-Nas, ward off whispering temptations, and honor the sacred Mushaf with Wudhu and elevated care!",
                    "sw": "Shield of Faith: Mu’awwidhatayn & Mushaf Care"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-quran-guardian",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-ire-sirah",
          "subjectId": "la-g3-ire",
          "code": "IRE-G3-STR-02",
          "title": {
            "en": "Sirah (Life of the Prophet SAW)",
            "sw": "Sira ya Mtume (SAW)"
          },
          "description": {
            "en": "Birth in Makkah, mother Aminah, nurse Halimah, grandfather Abdul Muttalib, and earning the title Al-Amin (The Trustworthy).",
            "sw": "Sira ya Mtume (SAW)"
          },
          "icon": "sparkles",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-ire-u2",
              "strandId": "strand-g3-ire-sirah",
              "code": "IRE-G3-STR-02-SS1",
              "title": {
                "en": "Early Life and Character of Prophet Muhammad (SAW)",
                "sw": "Early Life and Character of Prophet Muhammad (SAW)"
              },
              "description": {
                "en": "Learning about the blessed birth of Prophet Muhammad (SAW) in Makkah, his parents Abdullah and Aminah, his foster mother Halimah As-Sa'diyyah, his grandfather Abdul Muttalib, his uncle Abu Talib, and his reputation for honesty as Al-Amin.",
                "sw": "Learning about the blessed birth of Prophet Muhammad (SAW) in Makkah, his parents Abdullah and Aminah, his foster mother Halimah As-Sa'diyyah, his grandfather Abdul Muttalib, his uncle Abu Talib, and his reputation for honesty as Al-Amin."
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
                  "id": "mission-g3-ire-u2-01",
                  "subStrandId": "substrand-g3-ire-u2",
                  "order": 1,
                  "title": {
                    "en": "Caravan of the Desert: Desert Child & Makkah Heritage",
                    "sw": "Caravan of the Desert: Desert Child & Makkah Heritage"
                  },
                  "description": {
                    "en": "Travel back to ancient Makkah: experience the Barakah of Halimah’s desert tent, feel the warmth of grandfather Abdul Muttalib, and trace the Prophet’s lineage!",
                    "sw": "Caravan of the Desert: Desert Child & Makkah Heritage"
                  },
                  "storyContext": {
                    "en": "Travel back to ancient Makkah: experience the Barakah of Halimah’s desert tent, feel the warmth of grandfather Abdul Muttalib, and trace the Prophet’s lineage!",
                    "sw": "Caravan of the Desert: Desert Child & Makkah Heritage"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 130,
                  "coinReward": 26,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-sirah-pioneer",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-ire-u2-02",
                  "subStrandId": "substrand-g3-ire-u2",
                  "order": 2,
                  "title": {
                    "en": "Al-Amin: The Crown of Trustworthiness",
                    "sw": "Al-Amin: The Crown of Trustworthiness"
                  },
                  "description": {
                    "en": "Stand tall like Muhammad (SAW) in the busy markets: trade with pristine fairness, guard amanah with your life, and become a champion of truth!",
                    "sw": "Al-Amin: The Crown of Trustworthiness"
                  },
                  "storyContext": {
                    "en": "Stand tall like Muhammad (SAW) in the busy markets: trade with pristine fairness, guard amanah with your life, and become a champion of truth!",
                    "sw": "Al-Amin: The Crown of Trustworthiness"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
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
          "id": "strand-g3-ire-akhlaq",
          "subjectId": "la-g3-ire",
          "code": "IRE-G3-STR-03",
          "title": {
            "en": "Hadith and Islamic Morals (Akhlaq)",
            "sw": "Hadithi na Maadili ya Kiislamu"
          },
          "description": {
            "en": "Islamic greetings (As-salamu alaykum), dining manners, honoring parents (Birr al-Walidayn), and kindness to neighbors.",
            "sw": "Hadithi na Maadili ya Kiislamu"
          },
          "icon": "heart",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-ire-u3",
              "strandId": "strand-g3-ire-akhlaq",
              "code": "IRE-G3-STR-03-SS1",
              "title": {
                "en": "Islamic Etiquette and Daily Manners",
                "sw": "Islamic Etiquette and Daily Manners"
              },
              "description": {
                "en": "Practicing Islamic greetings of peace (Salam), dining manners (using the right hand, Bismillah, and Alhamdulillah), honoring parents (Birr al-Walidayn), and showing kindness and hospitality to neighbors.",
                "sw": "Practicing Islamic greetings of peace (Salam), dining manners (using the right hand, Bismillah, and Alhamdulillah), honoring parents (Birr al-Walidayn), and showing kindness and hospitality to neighbors."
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
                  "id": "mission-g3-ire-u3-01",
                  "subStrandId": "substrand-g3-ire-u3",
                  "order": 1,
                  "title": {
                    "en": "Ambassadors of Peace: Salam & Sunnah Feast",
                    "sw": "Ambassadors of Peace: Salam & Sunnah Feast"
                  },
                  "description": {
                    "en": "Spread the radiant greeting of peace across the school, dine with the golden manners of the Prophet (SAW), and fill every meal with Barakah!",
                    "sw": "Ambassadors of Peace: Salam & Sunnah Feast"
                  },
                  "storyContext": {
                    "en": "Spread the radiant greeting of peace across the school, dine with the golden manners of the Prophet (SAW), and fill every meal with Barakah!",
                    "sw": "Ambassadors of Peace: Salam & Sunnah Feast"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 135,
                  "coinReward": 27,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-salam-ambassador",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-ire-u3-02",
                  "subStrandId": "substrand-g3-ire-u3",
                  "order": 2,
                  "title": {
                    "en": "Pillars of Virtue: Birr al-Walidayn & Good Neighbors",
                    "sw": "Pillars of Virtue: Birr al-Walidayn & Good Neighbors"
                  },
                  "description": {
                    "en": "Honor mother and father with tender devotion, walk in humility without saying \"Uff\", and share warm bowls of soup with community neighbors!",
                    "sw": "Pillars of Virtue: Birr al-Walidayn & Good Neighbors"
                  },
                  "storyContext": {
                    "en": "Honor mother and father with tender devotion, walk in humility without saying \"Uff\", and share warm bowls of soup with community neighbors!",
                    "sw": "Pillars of Virtue: Birr al-Walidayn & Good Neighbors"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 145,
                  "coinReward": 29,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-walidayn-hero",
                  "isBossChallenge": false,
                  "questions": []
                }
              ]
            }
          ]
        },
        {
          "id": "strand-g3-ire-ibadah",
          "subjectId": "la-g3-ire",
          "code": "IRE-G3-STR-04",
          "title": {
            "en": "Pillars of Islam and Ibadah",
            "sw": "Nguzo za Uislamu na Ibada"
          },
          "description": {
            "en": "The five pillars of Islam, performing step-by-step Wudhu (ritual purification), and observing the five daily obligatory prayers.",
            "sw": "Nguzo za Uislamu na Ibada"
          },
          "icon": "activity",
          "order": 4,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-ire-u4",
              "strandId": "strand-g3-ire-ibadah",
              "code": "IRE-G3-STR-04-SS1",
              "title": {
                "en": "Pillars of Islam, Wudhu, and Daily Salah",
                "sw": "Pillars of Islam, Wudhu, and Daily Salah"
              },
              "description": {
                "en": "Understanding the Five Pillars of Islam, performing step-by-step Wudhu (ritual ablution) in correct order, identifying the five obligatory daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha), their number of Rak'ahs, and timings.",
                "sw": "Understanding the Five Pillars of Islam, performing step-by-step Wudhu (ritual ablution) in correct order, identifying the five obligatory daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha), their number of Rak'ahs, and timings."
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
                  "id": "mission-g3-ire-u4-01",
                  "subStrandId": "substrand-g3-ire-u4",
                  "order": 1,
                  "title": {
                    "en": "The Five Pillars & Waters of Wudhu",
                    "sw": "The Five Pillars & Waters of Wudhu"
                  },
                  "description": {
                    "en": "Erect the five unshakeable pillars of Islam, perform ritual Wudhu with immaculate step-by-step precision, and practice prophetic water conservation!",
                    "sw": "The Five Pillars & Waters of Wudhu"
                  },
                  "storyContext": {
                    "en": "Erect the five unshakeable pillars of Islam, perform ritual Wudhu with immaculate step-by-step precision, and practice prophetic water conservation!",
                    "sw": "The Five Pillars & Waters of Wudhu"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 140,
                  "coinReward": 28,
                  "estimatedMinutes": 5,
                  "cbeCompetencies": [
                    "Critical thinking and problem solving",
                    "Communication and collaboration"
                  ],
                  "cbeValues": [
                    "Responsibility",
                    "Integrity"
                  ],
                  "badgeUnlockId": "badge-taharah-master",
                  "isBossChallenge": false,
                  "questions": []
                },
                {
                  "id": "mission-g3-ire-u4-02",
                  "subStrandId": "substrand-g3-ire-u4",
                  "order": 2,
                  "title": {
                    "en": "Call of the Adhan: The Five Daily Prayers",
                    "sw": "Call of the Adhan: The Five Daily Prayers"
                  },
                  "description": {
                    "en": "Answer the sacred call of the Mu'adhin: master the five daily prayer timings, count all 17 obligatory Rak'ahs, and stand in devotion before Allah!",
                    "sw": "Call of the Adhan: The Five Daily Prayers"
                  },
                  "storyContext": {
                    "en": "Answer the sacred call of the Mu'adhin: master the five daily prayer timings, count all 17 obligatory Rak'ahs, and stand in devotion before Allah!",
                    "sw": "Call of the Adhan: The Five Daily Prayers"
                  },
                  "characterName": "Amina",
                  "characterAvatar": "cheetah",
                  "difficulty": 3,
                  "xpReward": 150,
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
                  "badgeUnlockId": "badge-salah-sentinel",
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
      "id": "la-g3-hre",
      "gradeId": "grade-3",
      "code": "GRADE-3-HIND",
      "title": {
        "en": "Hindu Religious Education",
        "sw": "Elimu ya Dini ya Kihindu"
      },
      "description": {
        "en": "Understanding Paramatma and Divine manifestations, learning sacred scriptures (Vedas, Ramayana, Bhagavad Gita) and sacred symbols, practicing noble virtues (Satya, Ahimsa, Sewa), and celebrating joyful Hindu festivals.",
        "sw": "Mtaala wa Elimu ya Dini ya Kihindu kwa Grade 3"
      },
      "icon": "Sun",
      "color": "#eab308",
      "bannerGradient": "from-emerald-600 to-teal-800",
      "order": 8,
      "prerequisiteIds": [],
      "sourceStatus": "OFFICIAL_KICD",
      "strands": [
        {
          "id": "strand-g3-hre-paramatma",
          "subjectId": "la-g3-hre",
          "code": "la-g3-hre-S1",
          "title": {
            "en": "Paramatma and Manifestations",
            "sw": "Paramatma and Manifestations"
          },
          "description": {
            "en": "Recognizing Paramatma as the Supreme Reality, the Trimurti, and divine Avatars who guide humankind.",
            "sw": "Recognizing Paramatma as the Supreme Reality, the Trimurti, and divine Avatars who guide humankind."
          },
          "icon": "Sun",
          "order": 1,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-hre-u1",
              "strandId": "strand-g3-hre-paramatma",
              "code": "strand-g3-hre-paramatma-SS1",
              "title": {
                "en": "Paramatma and Avatars",
                "sw": "Paramatma and Avatars"
              },
              "description": {
                "en": "Understanding Paramatma as the Supreme Being, the Trimurti (Brahma, Vishnu, Shiva), and the Avatars Rama and Krishna.",
                "sw": "Understanding Paramatma as the Supreme Being, the Trimurti (Brahma, Vishnu, Shiva), and the Avatars Rama and Krishna."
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
                  "id": "mission-g3-hre-u1-m1",
                  "subStrandId": "substrand-g3-hre-u1",
                  "order": 1,
                  "title": {
                    "en": "The Divine Triad Quest",
                    "sw": "The Divine Triad Quest"
                  },
                  "description": {
                    "en": "Explore the roles of the Trimurti—Brahma, Vishnu, and Shiva—in sustaining life and creation.",
                    "sw": "The Divine Triad Quest"
                  },
                  "storyContext": {
                    "en": "Explore the roles of the Trimurti—Brahma, Vishnu, and Shiva—in sustaining life and creation.",
                    "sw": "The Divine Triad Quest"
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
                  "id": "mission-g3-hre-u1-m2",
                  "subStrandId": "substrand-g3-hre-u1",
                  "order": 2,
                  "title": {
                    "en": "Avatars of Righteousness",
                    "sw": "Avatars of Righteousness"
                  },
                  "description": {
                    "en": "Discover the noble virtues and inspiring lessons of Shri Rama and Shri Krishna.",
                    "sw": "Avatars of Righteousness"
                  },
                  "storyContext": {
                    "en": "Discover the noble virtues and inspiring lessons of Shri Rama and Shri Krishna.",
                    "sw": "Avatars of Righteousness"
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
          "id": "strand-g3-hre-scriptures",
          "subjectId": "la-g3-hre",
          "code": "la-g3-hre-S2",
          "title": {
            "en": "Sacred Scriptures and Symbols",
            "sw": "Sacred Scriptures and Symbols"
          },
          "description": {
            "en": "Identifying holy Hindu scriptures and understanding revered sacred symbols of peace and wisdom.",
            "sw": "Identifying holy Hindu scriptures and understanding revered sacred symbols of peace and wisdom."
          },
          "icon": "Sun",
          "order": 2,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-hre-u2",
              "strandId": "strand-g3-hre-scriptures",
              "code": "strand-g3-hre-scriptures-SS1",
              "title": {
                "en": "Sacred Scriptures and Symbols",
                "sw": "Sacred Scriptures and Symbols"
              },
              "description": {
                "en": "Identifying holy Hindu scriptures including the Vedas, Ramayana, and Bhagavad Gita, and understanding sacred symbols like Aum, Swastika, and the Diya.",
                "sw": "Identifying holy Hindu scriptures including the Vedas, Ramayana, and Bhagavad Gita, and understanding sacred symbols like Aum, Swastika, and the Diya."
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
                  "id": "mission-g3-hre-u2-m1",
                  "subStrandId": "substrand-g3-hre-u2",
                  "order": 1,
                  "title": {
                    "en": "Treasury of Sacred Wisdom",
                    "sw": "Treasury of Sacred Wisdom"
                  },
                  "description": {
                    "en": "Learn about the holy books of Hindu heritage: the Vedas, Ramayana, and Bhagavad Gita.",
                    "sw": "Treasury of Sacred Wisdom"
                  },
                  "storyContext": {
                    "en": "Learn about the holy books of Hindu heritage: the Vedas, Ramayana, and Bhagavad Gita.",
                    "sw": "Treasury of Sacred Wisdom"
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
                  "id": "mission-g3-hre-u2-m2",
                  "subStrandId": "substrand-g3-hre-u2",
                  "order": 2,
                  "title": {
                    "en": "Symbols of Light and Peace",
                    "sw": "Symbols of Light and Peace"
                  },
                  "description": {
                    "en": "Discover the deep spiritual meanings behind Aum, the Swastika, and the radiant Diya.",
                    "sw": "Symbols of Light and Peace"
                  },
                  "storyContext": {
                    "en": "Discover the deep spiritual meanings behind Aum, the Swastika, and the radiant Diya.",
                    "sw": "Symbols of Light and Peace"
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
          "id": "strand-g3-hre-festivals",
          "subjectId": "la-g3-hre",
          "code": "la-g3-hre-S3",
          "title": {
            "en": "Sadachar, Dharma and Festivals",
            "sw": "Sadachar, Dharma and Festivals"
          },
          "description": {
            "en": "Practicing moral virtues of truthfulness, non-violence, community service, and celebrating joyful Hindu festivals.",
            "sw": "Practicing moral virtues of truthfulness, non-violence, community service, and celebrating joyful Hindu festivals."
          },
          "icon": "Sun",
          "order": 3,
          "prerequisiteIds": [],
          "sourceStatus": "OFFICIAL_KICD",
          "subStrands": [
            {
              "id": "substrand-g3-hre-u3",
              "strandId": "strand-g3-hre-festivals",
              "code": "strand-g3-hre-festivals-SS1",
              "title": {
                "en": "Virtues, Sewa and Joyful Festivals",
                "sw": "Virtues, Sewa and Joyful Festivals"
              },
              "description": {
                "en": "Practicing essential Hindu virtues: Satya (truthfulness), Ahimsa (non-violence/kindness), Sewa (selfless community service), and celebrating joyful festivals like Diwali, Janmashtami, and Holi.",
                "sw": "Practicing essential Hindu virtues: Satya (truthfulness), Ahimsa (non-violence/kindness), Sewa (selfless community service), and celebrating joyful festivals like Diwali, Janmashtami, and Holi."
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
                  "id": "mission-g3-hre-u3-m1",
                  "subStrandId": "substrand-g3-hre-u3",
                  "order": 1,
                  "title": {
                    "en": "Path of Noble Living",
                    "sw": "Path of Noble Living"
                  },
                  "description": {
                    "en": "Practice the golden virtues of Satya, Ahimsa, and Sewa in everyday Kenyan life.",
                    "sw": "Path of Noble Living"
                  },
                  "storyContext": {
                    "en": "Practice the golden virtues of Satya, Ahimsa, and Sewa in everyday Kenyan life.",
                    "sw": "Path of Noble Living"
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
                  "id": "mission-g3-hre-u3-m2",
                  "subStrandId": "substrand-g3-hre-u3",
                  "order": 2,
                  "title": {
                    "en": "Festivals of Light and Joy",
                    "sw": "Festivals of Light and Joy"
                  },
                  "description": {
                    "en": "Celebrate the meaning, traditions, and togetherness of Diwali, Holi, and Janmashtami.",
                    "sw": "Festivals of Light and Joy"
                  },
                  "storyContext": {
                    "en": "Celebrate the meaning, traditions, and togetherness of Diwali, Holi, and Janmashtami.",
                    "sw": "Festivals of Light and Joy"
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
    }
  ]
};
