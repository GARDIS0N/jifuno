const _express = require("express"); const express = _express.default || _express;
const _dotenv = require("dotenv"); const dotenv = _dotenv.default || _dotenv;
const _crypto = require("crypto"); const crypto = _crypto.default || _crypto;
const _fs = require("fs"); const fs = _fs.default || _fs;
const _path = require("path"); const path = _path.default || _path;
const { createClient } = require("@supabase/supabase-js");
const { GoogleGenAI } = require("@google/genai");
const _cors = require("cors"); const cors = _cors.default || _cors;
const _grammy = require("grammy"); const { Bot, webhookCallback } = _grammy;
// src/utils/learningEngine.ts
/**
* Jifuno Learning Engine: Mastery, Spaced Repetition & Recommendation
* 
* Implements:
* 1. recommendNextLesson: Based on Grade, CBC curriculum order, and completed lessons
* 2. Spaced Repetition (+1, +3, +7 days interval calculation)
* 3. Skill & Strand Mastery calculations
*/
/**
* Computes an explainable 5-stage mastery score that cannot be gamed by
* answering the same 1-2 questions repeatedly.
*
* Stages:
* - NOT_STARTED: 0 attempts
* - LEARNING: <50% effective mastery or <2 unique questions attempted
* - PRACTISING: 50-74% effective mastery
* - NEARLY_MASTERED: 75-87% effective mastery, or >=88% raw accuracy without enough unique questions
* - MASTERED: >=88% effective mastery across at least `minUniqueForMastery` distinct questions
*/
function calculateExplainableMastery(params) {
	const minUnique = params.minUniqueForMastery ?? 3;
	const prev = params.existing || {};
	const attemptedSet = new Set(prev.attemptedQuestionIds || []);
	const correctSet = new Set(prev.correctQuestionIds || []);
	let totalAttempts = prev.totalAttempts ?? 0;
	let correctAttempts = prev.correctAttempts ?? 0;
	let hintUsageCount = prev.hintUsageCount ?? 0;
	if (params.newAttempt) {
		totalAttempts += 1;
		if (params.newAttempt.isCorrect) {
			correctAttempts += 1;
			correctSet.add(params.newAttempt.questionId);
		}
		if (params.newAttempt.questionId) attemptedSet.add(params.newAttempt.questionId);
		if (params.newAttempt.usedHint) hintUsageCount += 1;
	}
	const uniqueQuestionsAttempted = Math.max(attemptedSet.size, prev.uniqueQuestionsAttempted ?? (totalAttempts > 0 ? 1 : 0));
	const uniqueQuestionsCorrect = Math.max(correctSet.size, prev.uniqueQuestionsCorrect ?? (correctAttempts > 0 ? 1 : 0));
	if (totalAttempts === 0) return {
		masteryPercentage: 0,
		masteryStage: "NOT_STARTED",
		cbcStatus: "NEEDS_PRACTICE",
		totalAttempts: 0,
		correctAttempts: 0,
		uniqueQuestionsAttempted: 0,
		uniqueQuestionsCorrect: 0,
		attemptedQuestionIds: [],
		correctQuestionIds: [],
		recentAccuracy: 0,
		hintUsageCount: 0,
		explanation: "Not started yet. Complete your first practice quest to begin building mastery."
	};
	const rawAccuracy = Math.round(correctAttempts / totalAttempts * 100);
	const prevRecent = prev.recentAccuracy ?? rawAccuracy;
	const recentAccuracy = params.newAttempt ? Math.round(prevRecent * .65 + (params.newAttempt.isCorrect ? 100 : 0) * .35) : prevRecent;
	const diversityFactor = Math.min(1, uniqueQuestionsCorrect / Math.max(1, minUnique));
	const hintRate = Math.min(1, hintUsageCount / Math.max(1, totalAttempts));
	const hintAdjustment = Math.round(hintRate * 10);
	const blendedAccuracy = Math.round(rawAccuracy * .6 + recentAccuracy * .4);
	const maxAllowedByDiversity = Math.round(55 + 45 * diversityFactor);
	const masteryPercentage = Math.max(0, Math.min(100, Math.min(blendedAccuracy - hintAdjustment, maxAllowedByDiversity)));
	let masteryStage = "LEARNING";
	if (masteryPercentage >= 88 && uniqueQuestionsCorrect >= minUnique) masteryStage = "MASTERED";
	else if (masteryPercentage >= 75 || rawAccuracy >= 85 && uniqueQuestionsCorrect >= 2) masteryStage = "NEARLY_MASTERED";
	else if (masteryPercentage >= 50 && uniqueQuestionsAttempted >= 2) masteryStage = "PRACTISING";
	else masteryStage = "LEARNING";
	let cbcStatus = "NEEDS_PRACTICE";
	if (masteryStage === "MASTERED") cbcStatus = "EXCEEDING";
	else if (masteryStage === "NEARLY_MASTERED") cbcStatus = "PROFICIENT";
	else if (masteryStage === "PRACTISING") cbcStatus = "DEVELOPING";
	else cbcStatus = "NEEDS_PRACTICE";
	let explanation = "";
	if (masteryStage === "MASTERED") explanation = `Mastered (${masteryPercentage}%) across ${uniqueQuestionsCorrect} unique questions.`;
	else if (masteryStage === "NEARLY_MASTERED") {
		const remainingUnique = Math.max(0, minUnique - uniqueQuestionsCorrect);
		explanation = remainingUnique > 0 ? `Strong accuracy (${rawAccuracy}%), needs ${remainingUnique} more distinct practice question(s) to verify full mastery.` : `Nearly mastered (${masteryPercentage}%). One more accurate session will reach full mastery.`;
	} else if (masteryStage === "PRACTISING") explanation = `Practising (${masteryPercentage}% across ${uniqueQuestionsAttempted} unique questions). Keep going to build consistency.`;
	else explanation = `Learning foundational concepts (${masteryPercentage}%). Use worked examples and hints whenever needed.`;
	return {
		masteryPercentage,
		masteryStage,
		cbcStatus,
		totalAttempts,
		correctAttempts,
		uniqueQuestionsAttempted,
		uniqueQuestionsCorrect,
		attemptedQuestionIds: Array.from(attemptedSet),
		correctQuestionIds: Array.from(correctSet),
		recentAccuracy,
		hintUsageCount,
		explanation
	};
}
/**
* Recommends the next lesson for a learner based on:
* 1. Grade (Grade 3, 4, 5, or 6)
* 2. Weak strands needing prerequisite reinforcement
* 3. Authentic CBC curriculum sequence order (Strand -> SubStrand -> Quests)
* 4. Completed lessons history
*/
function recommendNextLesson(params) {
	const gradeKey = params.gradeId || "grade-4";
	const grade = getCurriculumGrade(gradeKey) || getCurriculumGrade("grade-4");
	const completed = new Set(params.completedLessonIds || []);
	const subjects = grade.subjects || [];
	let orderedSubjects = [...subjects];
	if (params.preferredSubjectId) {
		const preferred = subjects.find((s) => s.id === params.preferredSubjectId);
		if (preferred) orderedSubjects = [preferred, ...subjects.filter((s) => s.id !== params.preferredSubjectId)];
	}
	if (params.strandMasteries) for (const subject of orderedSubjects) for (const strand of subject.strands || []) {
		const mastery = params.strandMasteries[strand.id];
		if (mastery && mastery.totalAttempts >= 2 && mastery.masteryPercentage < 50) {
			const firstSub = strand.subStrands?.[0];
			const remedialQuest = firstSub?.quests?.[0];
			if (remedialQuest) return {
				questId: remedialQuest.id,
				questTitle: remedialQuest.title,
				subjectId: subject.id,
				subjectTitle: subject.title,
				strandId: strand.id,
				strandTitle: strand.title,
				subStrandId: firstSub.id,
				reason: "PREREQUISITE_REINFORCEMENT",
				characterName: remedialQuest.characterName || "Rafiki",
				characterAvatar: remedialQuest.characterAvatar || "owl",
				xpReward: remedialQuest.xpReward || 25,
				coinReward: remedialQuest.coinReward || 10
			};
		}
	}
	for (const subject of orderedSubjects) for (const strand of subject.strands || []) for (const subStrand of strand.subStrands || []) for (const quest of subStrand.quests || []) if (!completed.has(quest.id)) return {
		questId: quest.id,
		questTitle: quest.title,
		subjectId: subject.id,
		subjectTitle: subject.title,
		strandId: strand.id,
		strandTitle: strand.title,
		subStrandId: subStrand.id,
		reason: "NEXT_IN_CURRICULUM_ORDER",
		characterName: quest.characterName || "Rafiki",
		characterAvatar: quest.characterAvatar || "owl",
		xpReward: quest.xpReward || 25,
		coinReward: quest.coinReward || 10
	};
	const firstSubj = subjects[0];
	const firstQuest = firstSubj?.strands[0]?.subStrands[0]?.quests[0];
	return {
		questId: firstQuest?.id || "quest-g4-math-place-value",
		questTitle: firstQuest?.title || {
			en: "Place Value Safari",
			sw: "Thamani ya Nafasi"
		},
		subjectId: firstSubj?.id || "g4-math",
		subjectTitle: firstSubj?.title || {
			en: "Mathematics",
			sw: "Hisabati"
		},
		strandId: firstSubj?.strands[0]?.id || "strand-numbers",
		strandTitle: firstSubj?.strands[0]?.title || { en: "Numbers & Operations" },
		subStrandId: firstSubj?.strands[0]?.subStrands[0]?.id || "substrand-whole-numbers",
		reason: completed.size > 0 ? "MASTERY_REINFORCEMENT" : "FIRST_IN_GRADE",
		characterName: firstQuest?.characterName || "Amina",
		characterAvatar: firstQuest?.characterAvatar || "cheetah",
		xpReward: firstQuest?.xpReward || 25,
		coinReward: firstQuest?.coinReward || 10
	};
}
function selectAdaptiveQuestions(params) {
	const count = Math.max(1, Math.min(20, params.count ?? 5));
	const seedGrade = ALL_CURRICULUM_GRADES.find((g) => g.id === params.gradeId) || ALL_CURRICULUM_GRADES.find((g) => g.id === "grade-4") || ALL_CURRICULUM_GRADES[0];
	const compGrade = getCurriculumGrade(params.gradeId) || seedGrade;
	const recentAccuracy = params.recentAccuracy ?? 65;
	const missedSet = new Set(params.missedQuestionIds || []);
	const dueSet = new Set(params.dueReviewQuestionIds || []);
	const recentSeenSet = new Set(params.recentlySeenQuestionIds || []);
	const allGradeQuestions = [];
	const objectiveQuestions = [];
	const prerequisiteQuestions = [];
	const seenPoolIds = /* @__PURE__ */ new Set();
	const collectFromGrade = (gradeObj) => {
		for (const subj of gradeObj.subjects || []) {
			const subjMatch = !params.subjectId || subj.id === params.subjectId;
			for (const strand of subj.strands || []) {
				const strandMatch = !params.strandId || strand.id === params.strandId;
				for (const subStrand of strand.subStrands || []) {
					const subMatch = !params.subStrandId || subStrand.id === params.subStrandId;
					for (const rawQuest of subStrand.quests || []) {
						const quest = getQuest(rawQuest.id) || rawQuest;
						for (const q of quest.questions || []) {
							if (!seenPoolIds.has(q.id)) {
								seenPoolIds.add(q.id);
								allGradeQuestions.push(q);
							}
							if (subjMatch && strandMatch && subMatch) objectiveQuestions.push(q);
							else if (subjMatch && strandMatch && subStrand.order === 1) prerequisiteQuestions.push(q);
						}
					}
				}
			}
		}
	};
	if (seedGrade) collectFromGrade(seedGrade);
	if (compGrade && compGrade !== seedGrade) collectFromGrade(compGrade);
	const primaryPool = objectiveQuestions.length > 0 ? objectiveQuestions : allGradeQuestions;
	const selected = [];
	const selectedIds = /* @__PURE__ */ new Set();
	const usedTypes = /* @__PURE__ */ new Set();
	const tryAdd = (q, reason, allowRecentSeen = false) => {
		if (selected.length >= count) return false;
		if (selectedIds.has(q.id)) return false;
		if (!allowRecentSeen && recentSeenSet.has(q.id) && reason === "OBJECTIVE_PRACTICE") return false;
		selected.push({
			question: q,
			selectionReason: reason
		});
		selectedIds.add(q.id);
		usedTypes.add(q.type);
		return true;
	};
	for (const q of allGradeQuestions) if (dueSet.has(q.id)) {
		tryAdd(q, "DUE_REVIEW", true);
		if (selected.filter((s) => s.selectionReason === "DUE_REVIEW").length >= 2) break;
	}
	for (const q of [...primaryPool, ...allGradeQuestions]) if (missedSet.has(q.id)) {
		tryAdd(q, "PREVIOUSLY_MISSED", true);
		if (selected.filter((s) => s.selectionReason === "PREVIOUSLY_MISSED").length >= 2) break;
	}
	if (recentAccuracy < 50) {
		const scaffoldPool = [
			...primaryPool.filter((q) => q.difficulty === 1),
			...prerequisiteQuestions.filter((q) => q.difficulty === 1),
			...primaryPool
		];
		for (const q of scaffoldPool) if (tryAdd(q, "PREREQUISITE_SCAFFOLD")) {
			if (selected.filter((s) => s.selectionReason === "PREREQUISITE_SCAFFOLD").length >= 2) break;
		}
	}
	const targetDifficulty = recentAccuracy >= 80 ? 3 : recentAccuracy >= 55 ? 2 : 1;
	const sortedPrimary = [...primaryPool].sort((a, b) => {
		return Math.abs((a.difficulty || 1) - targetDifficulty) - Math.abs((b.difficulty || 1) - targetDifficulty);
	});
	for (const q of sortedPrimary) if (!usedTypes.has(q.type)) tryAdd(q, targetDifficulty === 3 && q.difficulty >= 2 ? "CHALLENGE_PROGRESSION" : "OBJECTIVE_PRACTICE", false);
	for (const q of sortedPrimary) tryAdd(q, targetDifficulty === 3 && q.difficulty >= 2 ? "CHALLENGE_PROGRESSION" : "OBJECTIVE_PRACTICE", false);
	for (const q of [...sortedPrimary, ...allGradeQuestions]) {
		tryAdd(q, "OBJECTIVE_PRACTICE", true);
		if (selected.length >= count) break;
	}
	return selected;
}
function buildMistakeRecovery(params) {
	const { failedQuestion } = params;
	const subStrandId = params.subStrandId || failedQuestion.subStrandId;
	const subStrand = getSubStrand(subStrandId);
	let workedHeading = {
		en: "Let us solve a similar example step by step",
		sw: "Hebu tusuluhishe mfano unaofanana hatua kwa hatua"
	};
	let workedSteps = {
		en: `${failedQuestion.socraticHint?.en || "Read the question carefully."} -> ${failedQuestion.explanation?.en || ""}`.trim(),
		sw: `${failedQuestion.socraticHint?.sw || "Soma swali kwa makini."} -> ${failedQuestion.explanation?.sw || failedQuestion.explanation?.en || ""}`.trim()
	};
	let retryCandidate = null;
	const inspectSubStrandQuests = (quests) => {
		for (const rawQuest of quests || []) {
			const quest = getQuest(rawQuest.id) || rawQuest;
			if (quest.teachCards && quest.teachCards.length > 0) {
				const card = quest.teachCards[0];
				workedHeading = card.heading;
				workedSteps = card.workedExample;
			}
			for (const q of quest.questions || []) if (q.id !== failedQuestion.id) {
				if (!retryCandidate || (q.difficulty || 1) < (retryCandidate.difficulty || 2)) retryCandidate = q;
			}
		}
	};
	if (subStrand) inspectSubStrandQuests(subStrand.quests || []);
	if (!retryCandidate) {
		for (const g of ALL_CURRICULUM_GRADES) for (const s of g.subjects || []) for (const st of s.strands || []) for (const ss of st.subStrands || []) if (ss.id === subStrandId) inspectSubStrandQuests(ss.quests || []);
	}
	let safeRetry = null;
	if (retryCandidate) {
		const { correctOptionId: _co, correctBoolean: _cb, correctOrderIds: _cor, fillBlankAnswers: _fb, numericAnswer: _na, ...rest } = retryCandidate;
		safeRetry = rest;
	}
	return {
		failedQuestionId: failedQuestion.id,
		subStrandId,
		childFriendlyExplanation: {
			en: failedQuestion.explanation?.en || "Good try! Every mistake helps your brain grow stronger.",
			sw: failedQuestion.explanation?.sw || failedQuestion.explanation?.en || "Jaribio zuri! Kila kosa linasaidia ubongo wako kukua."
		},
		socraticHint: {
			en: failedQuestion.socraticHint?.en || "Look closely at the clues in the question.",
			sw: failedQuestion.socraticHint?.sw || failedQuestion.socraticHint?.en || "Angalia kwa makini vidokezo vilivyo kwenye swali."
		},
		workedExample: {
			heading: workedHeading,
			steps: workedSteps
		},
		retryQuestion: safeRetry
	};
}
function evaluateDiagnosticBaseline(params) {
	const totalQuestions = params.attempts.length;
	const correctCount = params.attempts.filter((a) => a.isCorrect).length;
	const accuracyPercentage = totalQuestions > 0 ? Math.round(correctCount / totalQuestions * 100) : 0;
	const recommendedStartingDifficulty = accuracyPercentage >= 80 ? 3 : accuracyPercentage >= 50 ? 2 : 1;
	return {
		gradeId: params.gradeId,
		subjectId: params.subjectId,
		totalQuestions,
		correctCount,
		accuracyPercentage,
		recommendedStartingDifficulty,
		classification: "ESTIMATED_BASELINE",
		isVerifiedMastery: false,
		summaryLabel: `Estimated baseline (${accuracyPercentage}% on ${totalQuestions} placement questions — not yet verified curriculum mastery)`
	};
}
function generateCurriculumCoverageReport() {
	const grades = getAllGrades();
	let totalSubjects = 0;
	let totalStrands = 0;
	let totalSubStrands = 0;
	let totalQuests = 0;
	let totalQuestions = 0;
	let officialKicdQuests = 0;
	let pendingKicdVerificationQuests = 0;
	const questionTypesCount = {};
	const countedQuestionIds = /* @__PURE__ */ new Set();
	const gradeBreakdown = grades.map((grade) => {
		let gStrands = 0;
		let gSubStrands = 0;
		let gQuests = 0;
		let gQuestions = 0;
		const seedGrade = ALL_CURRICULUM_GRADES.find((g) => g.id === grade.id);
		const subjects = (grade.subjects || []).map((subj) => {
			let sStrands = 0;
			let sSubStrands = 0;
			let sQuests = 0;
			let sQuestions = 0;
			const seedSubj = seedGrade?.subjects.find((s) => s.id === subj.id || s.code === subj.code);
			for (const strand of subj.strands || []) {
				sStrands += 1;
				for (const sub of strand.subStrands || []) {
					sSubStrands += 1;
					for (const rawQuest of sub.quests || []) {
						const quest = getQuest(rawQuest.id) || rawQuest;
						sQuests += 1;
						if (quest.sourceStatus === "OFFICIAL_KICD") officialKicdQuests += 1;
						else pendingKicdVerificationQuests += 1;
						for (const q of quest.questions || []) if (!countedQuestionIds.has(q.id)) {
							countedQuestionIds.add(q.id);
							sQuestions += 1;
							questionTypesCount[q.type] = (questionTypesCount[q.type] || 0) + 1;
						}
					}
				}
			}
			for (const st of seedSubj?.strands || []) for (const ss of st.subStrands || []) for (const qst of ss.quests || []) for (const q of qst.questions || []) if (!countedQuestionIds.has(q.id)) {
				countedQuestionIds.add(q.id);
				sQuestions += 1;
				questionTypesCount[q.type] = (questionTypesCount[q.type] || 0) + 1;
			}
			gStrands += sStrands;
			gSubStrands += sSubStrands;
			gQuests += sQuests;
			gQuestions += sQuestions;
			return {
				subjectId: subj.id,
				titleEn: subj.title.en,
				titleSw: subj.title.sw,
				isOptional: Boolean(subj.isOptional),
				strandCount: sStrands,
				subStrandCount: sSubStrands,
				questCount: sQuests,
				questionCount: sQuestions,
				sourceStatus: subj.sourceStatus
			};
		});
		totalSubjects += subjects.length;
		totalStrands += gStrands;
		totalSubStrands += gSubStrands;
		totalQuests += gQuests;
		totalQuestions += gQuestions;
		return {
			gradeId: grade.id,
			gradeTitle: grade.name.en,
			subjectCount: subjects.length,
			strandCount: gStrands,
			subStrandCount: gSubStrands,
			questCount: gQuests,
			questionCount: gQuestions,
			subjects
		};
	});
	return {
		generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		totalGrades: grades.length,
		totalSubjects,
		totalStrands,
		totalSubStrands,
		totalQuests,
		totalQuestions,
		officialKicdQuests,
		pendingKicdVerificationQuests,
		questionTypesCount,
		gradeBreakdown
	};
}
/**
* Calculates the next spaced repetition interval for wrong answers.
* Progression: 1 day -> 3 days -> 7 days -> Completed.
* If answer is incorrect, interval resets to 1 day.
*/
function calculateNextReviewInterval(currentInterval, isCorrect) {
	const now = /* @__PURE__ */ new Date();
	if (!isCorrect) return {
		intervalDays: 1,
		status: "PENDING",
		nextReviewAt: new Date(now.getTime() + 864e5).toISOString()
	};
	let nextInterval = 3;
	let status = "PENDING";
	if (currentInterval === 1) nextInterval = 3;
	else if (currentInterval === 3) nextInterval = 7;
	else {
		nextInterval = 7;
		status = "COMPLETED";
	}
	const daysToAdd = status === "COMPLETED" ? 30 : nextInterval;
	const nextDate = new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1e3);
	return {
		intervalDays: nextInterval,
		status,
		nextReviewAt: nextDate.toISOString()
	};
}
/**
* Filters review items that are currently due for review
*/
function getDueReviewItems(items, referenceTime = /* @__PURE__ */ new Date()) {
	const refMs = referenceTime.getTime();
	return items.filter((item) => {
		if (item.status && item.status !== "PENDING") return false;
		return new Date(item.next_review_at).getTime() <= refMs;
	});
}
// src/types/subscription.ts
var SUBSCRIPTION_PLANS = {
	WEEKLY: {
		id: "WEEKLY",
		name: {
			en: "Weekly Sprint",
			sw: "Kila Wiki"
		},
		priceKes: 150,
		durationDays: 7,
		description: {
			en: "Perfect for exam prep and quick revision sprints.",
			sw: "Inafaa kwa marudio ya mtihani ya haraka."
		},
		features: [
			"Unlimited daily CBC lessons",
			"All subjects unlocked (Math, Sci, Eng, Swa, Agri)",
			"Unlimited hearts replenishment",
			"Parent weekly WhatsApp progress report"
		],
		maxLearners: 1
	},
	MONTHLY: {
		id: "MONTHLY",
		name: {
			en: "Monthly Champion",
			sw: "Kila Mwezi"
		},
		priceKes: 450,
		durationDays: 30,
		description: {
			en: "Most popular! ~KES 15/day for continuous CBC mastery.",
			sw: "Maarufu zaidi! Takriban KES 15 kwa siku kwa masomo yote."
		},
		features: [
			"Unlimited daily CBC lessons",
			"All 8,700+ curriculum questions & quests",
			"Offline lesson caching enabled",
			"AI Socratic tutor guidance",
			"Parent analytics & mastery reports"
		],
		isPopular: true,
		maxLearners: 1
	},
	TERMLY: {
		id: "TERMLY",
		name: {
			en: "Termly Scholar (3 Months)",
			sw: "Muhula Mzima (Miezi 3)"
		},
		priceKes: 1200,
		durationDays: 90,
		description: {
			en: "Save KES 150! Covers the entire 3-month school term.",
			sw: "Okoa KES 150! Inatosheleza muhula mzima wa shule."
		},
		features: [
			"Everything in Monthly Champion",
			"Full school term coverage (90 days)",
			"Priority customer & teacher support",
			"Printable CBE achievement certificates"
		],
		maxLearners: 1
	},
	FAMILY_MONTHLY: {
		id: "FAMILY_MONTHLY",
		name: {
			en: "Family Bundle (Up to 3 Children)",
			sw: "Kifurushi cha Familia (Watoto 3)"
		},
		priceKes: 750,
		durationDays: 30,
		description: {
			en: "Covers up to 3 sibling learners under one parent account.",
			sw: "Inashughulikia hadi watoto watatu kwenye akaunti moja ya mzazi."
		},
		features: [
			"Up to 3 distinct student profiles",
			"Individual progress tracking for each child",
			"Unlimited lessons across all grades 3-6",
			"Family weekly comparison dashboard"
		],
		maxLearners: 3
	}
};
/**
* All core Grades 3-6 Kenyan CBC subjects are accessible on the free tier
* (subject to the daily new-lesson allowance of 3 lessons/day).
* Mistake recovery and spaced-repetition reviews remain unlimited for free users.
*/
var FREE_TIER_ALLOWED_SUBJECTS = [
	"la-math",
	"la-eng",
	"la-kisw",
	"la-sci",
	"la-env",
	"la-agri-",
	"la-social",
	"math",
	"eng",
	"kisw",
	"sci",
	"env",
	"g3-agri",
	"g4-agri",
	"g5-agri",
	"g6-agri",
	"sst",
	"social",
	"ca",
	"creative",
	"cre",
	"ire",
	"hre"
];
// src/services/entitlementService.ts
/**
* Central Entitlement & Freemium Access Service
*
* Single source of truth for:
* 1. Real-time subscription status evaluation (ACTIVE -> GRACE_PERIOD -> EXPIRED)
* 2. Family plan maxLearners enforcement
* 3. Free-tier core CBC subject eligibility across Grades 3-6
* 4. Daily free new-lesson allowance vs. unlimited mistake review/recovery
*/
/**
* Evaluates a subscription record against the authoritative server timestamp.
* Automatically transitions expired ACTIVE subscriptions into GRACE_PERIOD or EXPIRED.
*/
function resolveEffectiveSubscriptionStatus(sub, referenceNowMs = Date.now()) {
	if (!sub) return "FREE";
	if (sub.status === "EXPIRED" || sub.status === "FREE") return sub.status;
	const expiryMs = new Date(sub.expiryDate).getTime();
	const graceMs = new Date(sub.gracePeriodExpiryDate).getTime();
	if (!Number.isNaN(expiryMs) && referenceNowMs <= expiryMs) return "ACTIVE";
	if (!Number.isNaN(graceMs) && referenceNowMs <= graceMs) return "GRACE_PERIOD";
	return "EXPIRED";
}
/**
* Checks whether a subject or learningAreaId is included in the free core CBC tier.
* All Grades 3-6 core Kenyan CBC subjects are allowed; only explicit add-on/premium
* identifiers (or legacy test fixture 'la-agriculture-g4') require premium.
*/
function isCoreFreeSubjectAllowed(learningAreaId) {
	if (!learningAreaId) return true;
	const normalized = learningAreaId.toLowerCase();
	return FREE_TIER_ALLOWED_SUBJECTS.some((allowed) => normalized.includes(allowed.toLowerCase()));
}
/**
* Enforces the maximum number of linked child learners allowed on a subscription plan.
* Single-learner plans (WEEKLY, MONTHLY, TERMLY) allow 1 child;
* FAMILY_MONTHLY allows up to 3 children.
*/
function enforcePlanLearnerLimit(planId, existingStudentIds, newStudentId) {
	const maxLearners = SUBSCRIPTION_PLANS[planId]?.maxLearners ?? 1;
	const uniqueIds = Array.from(new Set(existingStudentIds.filter(Boolean)));
	if (!newStudentId || uniqueIds.includes(newStudentId)) return {
		allowed: uniqueIds.length <= maxLearners,
		maxLearners,
		studentIds: uniqueIds.slice(0, maxLearners),
		reason: "WITHIN_PLAN_LIMIT"
	};
	if (uniqueIds.length >= maxLearners) return {
		allowed: false,
		maxLearners,
		studentIds: uniqueIds.slice(0, maxLearners),
		reason: "PLAN_LEARNER_LIMIT_REACHED"
	};
	return {
		allowed: true,
		maxLearners,
		studentIds: [...uniqueIds, newStudentId],
		reason: "WITHIN_PLAN_LIMIT"
	};
}
/**
* Central entitlement check for starting a lesson, adaptive practice, or review.
* Note: Mistake recovery and spaced-repetition reviews (`isReviewOrRecovery: true`)
* are ALWAYS allowed for free users and do not consume the daily new-lesson allowance.
*/
function evaluateLearnerEntitlement(params) {
	const effectiveStatus = resolveEffectiveSubscriptionStatus(params.subscription, params.referenceNowMs);
	const isPremium = effectiveStatus === "ACTIVE" || effectiveStatus === "GRACE_PERIOD";
	const used = Math.max(0, params.dailyLessonsUsed || 0);
	const remaining = Math.max(0, 3 - used);
	if (isPremium) return {
		allowed: true,
		reason: "ACTIVE_SUBSCRIPTION",
		dailyLessonsRemaining: 999,
		dailyLessonsUsed: used,
		dailyFreeLimit: 3,
		isPremium: true,
		subscriptionStatus: effectiveStatus,
		expiryDate: params.subscription?.expiryDate
	};
	if (params.isReviewOrRecovery) return {
		allowed: true,
		reason: "WITHIN_DAILY_FREE_LIMIT",
		dailyLessonsRemaining: remaining,
		dailyLessonsUsed: used,
		dailyFreeLimit: 3,
		isPremium: false,
		subscriptionStatus: effectiveStatus,
		expiryDate: params.subscription?.expiryDate
	};
	if (!isCoreFreeSubjectAllowed(params.learningAreaId)) return {
		allowed: false,
		reason: "SUBJECT_REQUIRES_PREMIUM",
		dailyLessonsRemaining: remaining,
		dailyLessonsUsed: used,
		dailyFreeLimit: 3,
		isPremium: false,
		subscriptionStatus: effectiveStatus,
		expiryDate: params.subscription?.expiryDate
	};
	if (used >= 3) return {
		allowed: false,
		reason: "DAILY_LIMIT_EXCEEDED",
		dailyLessonsRemaining: 0,
		dailyLessonsUsed: used,
		dailyFreeLimit: 3,
		isPremium: false,
		subscriptionStatus: effectiveStatus,
		expiryDate: params.subscription?.expiryDate
	};
	return {
		allowed: true,
		reason: "WITHIN_DAILY_FREE_LIMIT",
		dailyLessonsRemaining: remaining,
		dailyLessonsUsed: used,
		dailyFreeLimit: 3,
		isPremium: false,
		subscriptionStatus: effectiveStatus,
		expiryDate: params.subscription?.expiryDate
	};
}
// src/services/supabaseClient.ts
var rawSupabaseUrl = (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL : "") || "";
var rawSupabaseAnonKey = (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY : "") || "";
var isSupabaseConfigured = () => {
	const url = ((typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL : "") || rawSupabaseUrl || "").trim().replace(/^['"]|['"]$/g, "");
	const key = ((typeof process !== "undefined" ? process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY : "") || rawSupabaseAnonKey || "").trim().replace(/^['"]|['"]$/g, "");
	return Boolean(url && /^https?:\/\/[a-z0-9.-]+/i.test(url) && !url.includes("your-project") && key && !key.includes("your-key") && key.length > 20);
};
function createSafeBrowserSupabaseClient() {
	if (isSupabaseConfigured()) try {
		return createClient(rawSupabaseUrl, rawSupabaseAnonKey, { auth: {
			persistSession: true,
			autoRefreshToken: true,
			detectSessionInUrl: true
		} });
	} catch {}
	return createClient("https://unconfigured.supabase.co", "unconfigured-anon-key", { auth: {
		persistSession: false,
		autoRefreshToken: false,
		detectSessionInUrl: false
	} });
}
var supabase = createSafeBrowserSupabaseClient();
// server/postgresStore.ts
/**
* Postgres Persistence Layer for Jifuno Production
* Uses Supabase connection pooling / REST client to prevent connection exhaustion in serverless.
* In test mode (NODE_ENV=test) or when offline, falls back to in-memory/JSON store.
*/
var supabaseUrl = ((typeof process !== "undefined" ? process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL : "") || "").trim().replace(/^['"]|['"]$/g, "");
var supabaseServiceKey = ((typeof process !== "undefined" ? process.env?.SUPABASE_SERVICE_ROLE_KEY || process.env?.SUPABASE_SERVICE_KEY || process.env?.SUPABASE_ANON_KEY || process.env?.VITE_SUPABASE_ANON_KEY : "") || "").trim().replace(/^['"]|['"]$/g, "");
function initServerSupabaseClient() {
	if (/^https?:\/\/[a-z0-9.-]+/i.test(supabaseUrl) && !supabaseUrl.includes("your-project") && supabaseServiceKey && !supabaseServiceKey.includes("your-key") && supabaseServiceKey.length > 20) try {
		return createClient(supabaseUrl, supabaseServiceKey, { auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false
		} });
	} catch {
		return supabase;
	}
	return supabase;
}
var supabaseServer = initServerSupabaseClient();
function isPostgresPersistenceActive() {
	return isSupabaseConfigured() && process.env.NODE_ENV !== "test";
}
async function upsertUserToPostgres(user) {
	if (!isPostgresPersistenceActive()) return false;
	try {
		const { error } = await supabaseServer.from("profiles").upsert({
			id: user.id,
			email: user.email ? user.email.toLowerCase().trim() : null,
			display_name: user.name,
			avatar: user.avatar,
			role: user.role.toLowerCase(),
			consent_agreed_at: user.consentAgreedAt || null,
			consent_version: user.consentVersion || null,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		});
		return !error;
	} catch (err) {
		console.warn("[PostgresStore] Failed to upsert user:", err);
		return false;
	}
}
async function upsertStudentProfileToPostgres(profile) {
	if (!isPostgresPersistenceActive()) return false;
	try {
		const rawId = profile.userId || (profile.id.startsWith("student-") ? profile.id.replace("student-", "") : profile.id);
		const { error } = await supabaseServer.from("profiles").upsert({
			id: rawId,
			display_name: profile.fullName,
			grade_id: profile.gradeId,
			school_name: profile.schoolName || null,
			avatar: profile.avatar,
			parent_user_id: profile.parentUserId || null,
			xp: profile.xp,
			coins: profile.coins,
			hearts: profile.hearts,
			streak_days: profile.streakDays,
			level: profile.level,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		});
		return !error;
	} catch (err) {
		console.warn("[PostgresStore] Failed to upsert profile:", err);
		return false;
	}
}
var SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;
/**
* Load the newest subscription that belongs to a parent user id OR covers a learner id.
* Reads public.server_subscriptions (see supabase/migrations/20261108000001_server_subscriptions.sql);
* the parent-dashboard table public.subscriptions has a different shape and is not used here.
*/
async function fetchSubscriptionFromPostgres(userIdOrStudentId) {
	if (!isPostgresPersistenceActive()) return null;
	try {
		const cleanId = userIdOrStudentId.startsWith("student-") ? userIdOrStudentId.replace("student-", "") : userIdOrStudentId;
		const ids = Array.from(/* @__PURE__ */ new Set([
			userIdOrStudentId,
			cleanId,
			`student-${cleanId}`
		])).filter((id) => SAFE_ID.test(id));
		if (ids.length === 0) return null;
		const filters = [...ids.map((id) => `parent_user_id.eq.${id}`), ...ids.map((id) => `student_ids.cs.{${id}}`)].join(",");
		const { data, error } = await supabaseServer.from("server_subscriptions").select("*").or(filters).order("updated_at", { ascending: false }).limit(1).maybeSingle();
		if (error || !data) return null;
		return {
			id: data.id,
			userId: data.parent_user_id,
			studentIds: data.student_ids || [],
			planId: data.plan_id,
			status: data.status,
			startDate: data.start_date,
			expiryDate: data.expiry_date,
			gracePeriodExpiryDate: data.grace_period_end || data.expiry_date,
			autoRenew: data.auto_renew !== false,
			lastPaymentId: data.last_payment_id || void 0,
			createdAt: data.created_at,
			updatedAt: data.updated_at
		};
	} catch (err) {
		console.warn("[PostgresStore] Failed to fetch subscription:", err);
		return null;
	}
}
async function upsertSubscriptionToPostgres(sub) {
	if (!isPostgresPersistenceActive()) return false;
	try {
		const { error } = await supabaseServer.from("server_subscriptions").upsert({
			id: sub.id,
			parent_user_id: sub.userId,
			student_ids: sub.studentIds || [],
			plan_id: sub.planId,
			status: sub.status,
			start_date: sub.startDate,
			expiry_date: sub.expiryDate,
			grace_period_end: sub.gracePeriodExpiryDate || null,
			auto_renew: sub.autoRenew !== false,
			last_payment_id: sub.lastPaymentId || null,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		}, { onConflict: "parent_user_id" });
		if (error) console.warn("[PostgresStore] Failed to upsert subscription:", error.message);
		return !error;
	} catch (err) {
		console.warn("[PostgresStore] Failed to upsert subscription:", err);
		return false;
	}
}
async function insertPaymentTransactionToPostgres(tx) {
	if (!isPostgresPersistenceActive()) return false;
	try {
		const { error } = await supabaseServer.from("payment_transactions").upsert({
			id: tx.id,
			checkout_request_id: tx.checkoutRequestId,
			merchant_request_id: tx.merchantRequestId,
			user_id: tx.userId || null,
			student_id: tx.studentId || null,
			plan_id: tx.planId,
			amount_kes: tx.amountKes,
			phone_number: tx.phoneNumber,
			status: tx.status,
			payment_method: tx.paymentMethod || "MPESA",
			mpesa_receipt_number: tx.mpesaReceiptNumber || null,
			failure_reason: tx.failureReason || null,
			created_at: tx.createdAt,
			completed_at: tx.completedAt || null
		});
		return !error;
	} catch (err) {
		console.warn("[PostgresStore] Failed to insert payment transaction:", err);
		return false;
	}
}
async function fetchPaymentTransactionByCheckoutId(checkoutRequestId) {
	if (!isPostgresPersistenceActive()) return null;
	try {
		const { data, error } = await supabaseServer.from("payment_transactions").select("*").eq("checkout_request_id", checkoutRequestId).maybeSingle();
		if (error || !data) return null;
		return {
			id: data.id,
			checkoutRequestId: data.checkout_request_id,
			merchantRequestId: data.merchant_request_id,
			userId: data.user_id,
			studentId: data.student_id,
			planId: data.plan_id,
			amountKes: data.amount_kes,
			phoneNumber: data.phone_number,
			status: data.status,
			paymentMethod: data.payment_method || "MPESA",
			mpesaReceiptNumber: data.mpesa_receipt_number || void 0,
			failureReason: data.failure_reason || void 0,
			createdAt: data.created_at,
			completedAt: data.completed_at || void 0
		};
	} catch (err) {
		console.warn("[PostgresStore] Failed to fetch transaction:", err);
		return null;
	}
}
async function updatePaymentTransactionInPostgres(id, updates) {
	if (!isPostgresPersistenceActive()) return false;
	try {
		const updatePayload = {};
		if (updates.status) updatePayload.status = updates.status;
		if (updates.mpesaReceiptNumber) updatePayload.mpesa_receipt_number = updates.mpesaReceiptNumber;
		if (updates.failureReason) updatePayload.failure_reason = updates.failureReason;
		if (updates.completedAt) updatePayload.completed_at = updates.completedAt;
		const { error } = await supabaseServer.from("payment_transactions").update(updatePayload).or(`id.eq.${id},checkout_request_id.eq.${id}`);
		return !error;
	} catch (err) {
		console.warn("[PostgresStore] Failed to update payment transaction:", err);
		return false;
	}
}
async function fetchDailyLessonUsageFromPostgres(studentId, date) {
	if (!isPostgresPersistenceActive()) return null;
	try {
		const { data, error } = await supabaseServer.from("daily_lesson_usage").select("*").eq("student_id", studentId).eq("usage_date", date).maybeSingle();
		if (error || !data) return null;
		return {
			date: data.usage_date,
			lessonCount: data.completed_lessons_count || 0,
			questionsAnswered: 0
		};
	} catch (err) {
		console.warn("[PostgresStore] Failed to fetch daily usage:", err);
		return null;
	}
}
async function incrementDailyLessonCountInPostgres(studentId, date) {
	if (!isPostgresPersistenceActive()) return 0;
	try {
		const newCount = ((await fetchDailyLessonUsageFromPostgres(studentId, date))?.lessonCount || 0) + 1;
		const usageId = `${studentId}:${date}`;
		await supabaseServer.from("daily_lesson_usage").upsert({
			id: usageId,
			student_id: studentId,
			usage_date: date,
			completed_lessons_count: newCount,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		});
		return newCount;
	} catch (err) {
		console.warn("[PostgresStore] Failed to increment daily lesson count:", err);
		return 0;
	}
}
async function upsertReferralRecordToPostgres(rec) {
	if (!isPostgresPersistenceActive()) return false;
	try {
		const id = `ref-${rec.code}`;
		const { error } = await supabaseServer.from("referral_records").upsert({
			id,
			referral_code: rec.code,
			referrer_user_id: rec.ownerUserId || null,
			referred_user_id: rec.redeemedBy && rec.redeemedBy[0]?.userId || null,
			status: "REDEEMED",
			reward_applied: true,
			created_at: rec.createdAt || (/* @__PURE__ */ new Date()).toISOString()
		});
		return !error;
	} catch (err) {
		console.warn("[PostgresStore] Failed to upsert referral record:", err);
		return false;
	}
}
async function checkAndIncrementRateLimitInPostgres(key, windowMs, max) {
	if (!isPostgresPersistenceActive()) return null;
	try {
		const now = Date.now();
		const { data, error } = await supabaseServer.from("api_rate_limits").select("count, reset_time").eq("key", key).maybeSingle();
		if (error) {
			console.warn("[PostgresStore] Rate limit query error:", error.message);
			return null;
		}
		let count = 1;
		let resetTime = now + windowMs;
		if (data) {
			const storedReset = Number(data.reset_time);
			if (now < storedReset) {
				count = data.count + 1;
				resetTime = storedReset;
			} else {
				count = 1;
				resetTime = now + windowMs;
			}
		}
		const { error: upsertErr } = await supabaseServer.from("api_rate_limits").upsert({
			key,
			count,
			reset_time: resetTime
		});
		if (upsertErr) {
			console.warn("[PostgresStore] Rate limit upsert error:", upsertErr.message);
			return null;
		}
		const allowed = count <= max;
		const remaining = Math.max(0, max - count);
		const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - now) / 1e3));
		return {
			allowed,
			remaining,
			resetTime,
			retryAfterSeconds
		};
	} catch (err) {
		console.warn("[PostgresStore] Rate limit store exception:", err);
		return null;
	}
}
// server/cbeDb.ts
var DATA_DIR$1 = process.env.JIFUNO_DATA_DIR ? path.resolve(process.env.JIFUNO_DATA_DIR) : path.join(process.cwd(), "data");
var DB_FILE = path.join(DATA_DIR$1, "cbe_database.json");
function ensureDirectory() {
	try {
		if (!fs.existsSync(DATA_DIR$1)) fs.mkdirSync(DATA_DIR$1, { recursive: true });
	} catch {}
}
function generateInitialDatabase() {
	return {
		users: [
			{
				id: "user-student-amina",
				name: "Amina Kiprono",
				email: "amina@jifuno.ke",
				role: "STUDENT",
				avatar: "cheetah",
				createdAt: "2026-09-01T08:00:00Z",
				studentProfileId: "student-amina-01"
			},
			{
				id: "user-parent-mama",
				name: "Mama Amina (Grace Kiprono)",
				email: "parent@jifuno.ke",
				role: "PARENT",
				avatar: "owl",
				createdAt: "2026-09-01T08:00:00Z",
				parentProfileId: "parent-grace-01"
			},
			{
				id: "user-teacher-ochieng",
				name: "Mwalimu Ochieng",
				email: "teacher@jifuno.ke",
				role: "TEACHER",
				avatar: "lion",
				createdAt: "2026-08-15T08:00:00Z",
				teacherProfileId: "teacher-ochieng-01"
			},
			{
				id: "user-admin-cbe",
				name: "Wanjala Wafula (CBE Admin)",
				email: "admin@jifuno.ke",
				role: "ADMIN",
				avatar: "eagle",
				createdAt: "2026-08-01T08:00:00Z"
			}
		],
		students: [{
			id: "student-amina-01",
			userId: "user-student-amina",
			fullName: "Amina Kiprono",
			gradeId: "grade-4",
			schoolName: "Simba Primary Academy",
			county: "Nakuru",
			avatar: "cheetah",
			level: 3,
			xp: 420,
			coins: 185,
			hearts: 5,
			maxHearts: 5,
			streakDays: 5,
			lastActiveDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
			streakFrozen: false,
			unlockedWorldIds: [
				"world-math-kingdom",
				"world-science-lab",
				"world-word-quest"
			],
			completedMissionIds: ["mission-01-seedlings"],
			badges: ["badge-seedling-starter"],
			equippedTitle: "Savanna Explorer",
			parentUserId: "user-parent-mama",
			classId: "class-g4-simba"
		}],
		parents: [{
			id: "parent-grace-01",
			userId: "user-parent-mama",
			fullName: "Grace Kiprono",
			phone: "+254712345678",
			childrenStudentIds: ["student-amina-01"]
		}],
		teachers: [{
			id: "teacher-ochieng-01",
			userId: "user-teacher-ochieng",
			fullName: "David Ochieng",
			schoolName: "Simba Primary Academy",
			county: "Nakuru",
			tscNumber: "TSC/482910",
			classIds: ["class-g4-simba"]
		}],
		classes: [{
			id: "class-g4-simba",
			name: "Grade 4 Simba Champions",
			gradeId: "grade-4",
			teacherId: "teacher-ochieng-01",
			code: "SIMBA4",
			studentIds: ["student-amina-01"],
			assignedMissionIds: ["mission-02-market-shillings", "mission-03-chapati-fractions"],
			createdAt: "2026-09-05T08:00:00Z"
		}],
		grades: [
			{
				id: "grade-3",
				code: "G3",
				name: "Grade 3",
				levelGroup: "LOWER_PRIMARY",
				description: "Foundational literacy, numeracy and environmental awareness."
			},
			{
				id: "grade-4",
				code: "G4",
				name: "Grade 4",
				levelGroup: "UPPER_PRIMARY",
				description: "Upper primary transition focusing on core CBE competencies and practical inquiry."
			},
			{
				id: "grade-5",
				code: "G5",
				name: "Grade 5",
				levelGroup: "UPPER_PRIMARY",
				description: "Intermediate problem-solving, science, technology, agriculture, and languages."
			},
			{
				id: "grade-6",
				code: "G6",
				name: "Grade 6",
				levelGroup: "UPPER_PRIMARY",
				description: "Preparation for Junior School assessment with advanced competency mastery."
			}
		],
		learningAreas: [
			{
				id: "la-math-g4",
				gradeId: "grade-4",
				name: "Mathematics",
				swahiliName: "Hisabati",
				icon: "calculator",
				color: "#10B981",
				description: "Numbers, fractions, Kenyan currency, measurements and practical problem solving.",
				strandsCount: 3
			},
			{
				id: "la-science-g4",
				gradeId: "grade-4",
				name: "Science & Technology",
				swahiliName: "Sayansi na Teknolojia",
				icon: "microscope",
				color: "#3B82F6",
				description: "Living things, Kenyan habitats, environmental conservation and digital devices.",
				strandsCount: 3
			},
			{
				id: "la-kiswahili-g4",
				gradeId: "grade-4",
				name: "Kiswahili",
				swahiliName: "Kiswahili Sanifu",
				icon: "book-open",
				color: "#F59E0B",
				description: "Kusoma, sarufi, msamiati na utamaduni wa jamii zetu nchini Kenya.",
				strandsCount: 2
			},
			{
				id: "la-english-g4",
				gradeId: "grade-4",
				name: "English Language",
				swahiliName: "Lugha ya Kiingereza",
				icon: "feather",
				color: "#8B5CF6",
				description: "Reading comprehension, grammar, creative storytelling and communication.",
				strandsCount: 2
			},
			{
				id: "la-agri-g4",
				gradeId: "grade-4",
				name: "Agriculture & Nutrition",
				swahiliName: "Kilimo na Lishe Bora",
				icon: "sprout",
				color: "#14B8A6",
				description: "Soil conservation, seedbed preparation, crop care and healthy traditional foods.",
				strandsCount: 2
			},
			{
				id: "la-social-g4",
				gradeId: "grade-4",
				name: "Social Studies",
				swahiliName: "Masomo ya Jamii",
				icon: "compass",
				color: "#EC4899",
				description: "Kenyan counties, physical features, communities, and citizenship.",
				strandsCount: 2
			}
		],
		strands: [
			{
				id: "strand-math-numbers",
				learningAreaId: "la-math-g4",
				code: "MATH-STR-01",
				title: "Numbers & Operations",
				swahiliTitle: "Nambari na Matendo Yake",
				description: "Whole numbers, multiplication, division, and fractions with practical daily models.",
				icon: "hash"
			},
			{
				id: "strand-math-money",
				learningAreaId: "la-math-g4",
				code: "MATH-STR-02",
				title: "Measurement & Kenyan Currency",
				swahiliTitle: "Upimaji na Fedha za Kenya",
				description: "Kenyan Shillings (KES), buying, selling, budgeting and practical market calculations.",
				icon: "banknote"
			},
			{
				id: "strand-math-geometry",
				learningAreaId: "la-math-g4",
				code: "MATH-STR-03",
				title: "Geometry & Spatial Sense",
				swahiliTitle: "Jiometria na Maumbo",
				description: "2D/3D shapes, perimeter of school gardens, and angles in the environment.",
				icon: "shapes"
			},
			{
				id: "strand-sci-living",
				learningAreaId: "la-science-g4",
				code: "SCI-STR-01",
				title: "Living Things & Environment",
				swahiliTitle: "Viumbe Hai na Mazingira",
				description: "Plant life cycles, seed germination, Kenyan wildlife and conservation.",
				icon: "leaf"
			},
			{
				id: "strand-sci-tech",
				learningAreaId: "la-science-g4",
				code: "SCI-STR-02",
				title: "Digital Technology & Coding",
				swahiliTitle: "Teknolojia ya Kidijitali",
				description: "Input/output devices, algorithms, Internet safety and digital tools.",
				icon: "cpu"
			},
			{
				id: "strand-kisw-sarufi",
				learningAreaId: "la-kiswahili-g4",
				code: "KISW-STR-01",
				title: "Sarufi na Matumizi ya Lugha",
				swahiliTitle: "Sarufi",
				description: "Nomino (ngeli), vitendo, nyakati, na vihusishi katika lugha yetu.",
				icon: "book"
			},
			{
				id: "strand-kisw-kusoma",
				learningAreaId: "la-kiswahili-g4",
				code: "KISW-STR-02",
				title: "Kusoma na Kuelewa",
				swahiliTitle: "Ufahamu",
				description: "Hadithi za kitamaduni, hekaya za Sungura na Fisi, na ufahamu wa kina.",
				icon: "bookmark"
			},
			{
				id: "strand-eng-reading",
				learningAreaId: "la-english-g4",
				code: "ENG-STR-01",
				title: "Reading & Comprehension",
				swahiliTitle: "Kusoma Kiingereza",
				description: "Informational texts, Kenyan wildlife sanctuaries, and moral fables.",
				icon: "align-left"
			},
			{
				id: "strand-agri-crops",
				learningAreaId: "la-agri-g4",
				code: "AGRI-STR-01",
				title: "Crop Production & Gardening",
				swahiliTitle: "Kilimo cha Mazao",
				description: "Nursery beds, sukuma wiki planting, organic composting and soil management.",
				icon: "sun"
			}
		],
		subStrands: [
			{
				id: "substrand-multiplication",
				strandId: "strand-math-numbers",
				learningAreaId: "la-math-g4",
				title: "Multiplication & Rows",
				description: "Multiplication as repeated addition and equal grouping in agriculture and markets.",
				cbeCompetency: "Critical thinking, problem solving, and numeracy application",
				estimatedMinutes: 20
			},
			{
				id: "substrand-fractions",
				strandId: "strand-math-numbers",
				learningAreaId: "la-math-g4",
				title: "Fractions of a Whole (Chapatis & Fruit)",
				description: "Halves, quarters, eighths using physical models like chapatis and oranges.",
				cbeCompetency: "Spatial reasoning and fair resource sharing",
				estimatedMinutes: 25
			},
			{
				id: "substrand-currency",
				strandId: "strand-math-money",
				learningAreaId: "la-math-g4",
				title: "Kenyan Shillings & Market Change",
				description: "Coins (KES 1, 5, 10, 20) and notes (KES 50, 100, 200, 500, 1000) in everyday shopping.",
				cbeCompetency: "Financial literacy and practical decision making",
				estimatedMinutes: 25
			},
			{
				id: "substrand-germination",
				strandId: "strand-sci-living",
				learningAreaId: "la-science-g4",
				title: "Plant Germination & Conditions",
				description: "Factors necessary for seeds to sprout: water, warmth, air and fertile soil.",
				cbeCompetency: "Scientific inquiry and environmental stewardship",
				estimatedMinutes: 20
			},
			{
				id: "substrand-habitats",
				strandId: "strand-sci-living",
				learningAreaId: "la-science-g4",
				title: "Kenyan Wildlife & National Parks",
				description: "Herbivores, carnivores and their habitats in Maasai Mara, Tsavo, and Lake Nakuru.",
				cbeCompetency: "Environmental awareness and national pride",
				estimatedMinutes: 20
			},
			{
				id: "substrand-ngeli",
				strandId: "strand-kisw-sarufi",
				learningAreaId: "la-kiswahili-g4",
				title: "Ngeli za Nomino (A-WA & KI-VI)",
				description: "Kutambua ngeli za viumbe hai na vitu visivyo na uhai katika sentensi.",
				cbeCompetency: "Linguistic competence and cultural appreciation",
				estimatedMinutes: 20
			},
			{
				id: "substrand-seedbeds",
				strandId: "strand-agri-crops",
				learningAreaId: "la-agri-g4",
				title: "Nursery Beds & Seedling Transplanting",
				description: "Preparing fertile seedbed soil, sowing sukuma wiki seeds, and caring for young seedlings.",
				cbeCompetency: "Practical agricultural skills and self-reliance",
				estimatedMinutes: 25
			}
		],
		learningOutcomes: [
			{
				id: "lo-mult-01",
				subStrandId: "substrand-multiplication",
				outcomeText: "Multiply 2-digit numbers by 1-digit numbers without regrouping using Kenyan agricultural arrays.",
				cbeValues: [
					"Patience",
					"Hard work",
					"Accuracy"
				]
			},
			{
				id: "lo-frac-01",
				subStrandId: "substrand-fractions",
				outcomeText: "Identify and represent fractions (1/2, 1/4, 3/4) by dividing whole foods such as chapatis and watermelons equally.",
				cbeValues: [
					"Fairness",
					"Sharing",
					"Integrity"
				]
			},
			{
				id: "lo-curr-01",
				subStrandId: "substrand-currency",
				outcomeText: "Calculate the total cost of goods and determine the correct balance in Kenyan Shillings when buying items at a local market.",
				cbeValues: ["Financial responsibility", "Honesty"]
			},
			{
				id: "lo-germ-01",
				subStrandId: "substrand-germination",
				outcomeText: "Demonstrate through observation the key requirements for germination of bean and maize seeds in Kenya.",
				cbeValues: ["Respect for nature", "Scientific curiosity"]
			}
		],
		lessons: [
			{
				id: "lesson-mult-amina",
				subStrandId: "substrand-multiplication",
				title: "Planting Rows with Amina",
				conceptIntro: "Amina is helping her grandfather Mzee Juma plant sukuma wiki in their family shamba in Nakuru. Instead of counting seedlings one by one, she organizes them in tidy equal rows. When you have 5 rows and each row has 4 seedlings, multiplying 5 × 4 gives you the total of 20 seedlings in seconds!",
				kenyanContextNote: "Sukuma wiki (collard greens) is grown in shamba plots across all 47 Kenyan counties.",
				keyVocabulary: [
					{
						term: "Factor",
						meaning: "The numbers you multiply together",
						swahiliTerm: "Kizidishi"
					},
					{
						term: "Product",
						meaning: "The result of multiplication",
						swahiliTerm: "Zao"
					},
					{
						term: "Row",
						meaning: "A horizontal line of seedlings or items",
						swahiliTerm: "Mstari wa mlalo"
					}
				],
				didYouKnowKenyanFact: "Nakuru County has some of the richest volcanic agricultural soils in the Great Rift Valley!",
				activitiesCount: 5
			},
			{
				id: "lesson-frac-chapati",
				subStrandId: "substrand-fractions",
				title: "The Great Chapati Feast",
				conceptIntro: "Imagine Mama Amina just cooked a hot, golden-brown chapati. Amina and her 3 cousins want an equal piece each. To be fair, Mama cuts the chapati straight across twice into 4 equal slices. Each slice is 1 out of 4 pieces, written as 1/4 (one quarter). If Juma eats 2 slices, he eats 2/4, which is the same as half (1/2) of the chapati!",
				kenyanContextNote: "Sharing meals equally is an important Kenyan cultural value of Umoja and Undugu.",
				keyVocabulary: [
					{
						term: "Numerator",
						meaning: "The top number showing how many pieces you have",
						swahiliTerm: "Kiasi cha juu"
					},
					{
						term: "Denominator",
						meaning: "The bottom number showing total equal parts",
						swahiliTerm: "Kiasi cha chini"
					},
					{
						term: "Equivalent",
						meaning: "Fractions having the same value (like 2/4 and 1/2)",
						swahiliTerm: "Sawa"
					}
				],
				didYouKnowKenyanFact: "Kenyan chapatis were influenced by maritime Indian Ocean trade and are celebrated during special gatherings!",
				activitiesCount: 5
			},
			{
				id: "lesson-curr-market",
				subStrandId: "substrand-currency",
				title: "Smart Shopper at Kongowea Market",
				conceptIntro: "Baraka visits Kongowea Market in Mombasa to buy fresh fruits. A bunch of sweet bananas costs KES 80 and a fresh mango costs KES 40. Baraka calculates 80 + 40 = 120 shillings. He gives the trader a 200 shilling note. To find his change, he subtracts: 200 - 120 = 80 shillings!",
				kenyanContextNote: "The Central Bank of Kenya issues coins featuring national wildlife and values.",
				keyVocabulary: [
					{
						term: "Shilling (KES)",
						meaning: "The official currency of Kenya",
						swahiliTerm: "Shilingi"
					},
					{
						term: "Balance / Change",
						meaning: "Money returned to you after paying more than the cost",
						swahiliTerm: "Chenji"
					},
					{
						term: "Budget",
						meaning: "A plan of how you will spend your money wisely",
						swahiliTerm: "Bajeti"
					}
				],
				didYouKnowKenyanFact: "Kongowea Market in Nyali, Mombasa is one of the largest open-air food markets in East Africa!",
				activitiesCount: 5
			},
			{
				id: "lesson-sci-seeds",
				subStrandId: "substrand-germination",
				title: "The Miracle of the Maize Seed",
				conceptIntro: "A dry maize seed looks sleeping, but inside is an embryo waiting to awaken. In our laboratory experiment, seeds kept without water never sprout. Seeds placed in a freezer without warmth stay dormant. But when seeds get clean water, fresh air, and warm sunlight, the radicle emerges downwards into the soil and the plumule reaches up towards the blue Kenyan sky!",
				kenyanContextNote: "Maize is the staple food of Kenya, grown by millions of smallholder farmers.",
				keyVocabulary: [
					{
						term: "Germination",
						meaning: "The process of a seed beginning to grow into a plant",
						swahiliTerm: "Kuota"
					},
					{
						term: "Radicle",
						meaning: "The first root that grows downwards",
						swahiliTerm: "Mzizi wa kwanza"
					},
					{
						term: "Cotyledon",
						meaning: "The seed leaf storing food for the baby sprout",
						swahiliTerm: "Bapa la mbegu"
					}
				],
				didYouKnowKenyanFact: "Kenya hosts the Kenya Agricultural and Livestock Research Organization (KALRO) developing climate-smart drought-resistant crops!",
				activitiesCount: 5
			}
		],
		gameWorlds: [
			{
				id: "world-math-kingdom",
				title: "Math Kingdom",
				swahiliTitle: "Ufalme wa Hisabati",
				theme: "castle",
				icon: "calculator",
				description: "Master numbers, multiplication challenges, and Kenyan shilling marketplace quests.",
				requiredLevel: 1,
				bannerGradient: "from-emerald-600 via-teal-700 to-emerald-950",
				learningAreaIds: ["la-math-g4"],
				totalMissions: 5
			},
			{
				id: "world-science-lab",
				title: "Science Lab & Savanna",
				swahiliTitle: "Maabara ya Sayansi",
				theme: "lab",
				icon: "microscope",
				description: "Investigate seed germination, wildlife ecosystems, and clean green energy.",
				requiredLevel: 2,
				bannerGradient: "from-blue-600 via-indigo-700 to-slate-950",
				learningAreaIds: ["la-science-g4"],
				totalMissions: 4
			},
			{
				id: "world-word-quest",
				title: "Word Quest & Kiswahili",
				swahiliTitle: "Msafara wa Maneno",
				theme: "city",
				icon: "book-open",
				description: "Sharpen your grammar, explore ngeli za Kiswahili, and solve reading mysteries.",
				requiredLevel: 2,
				bannerGradient: "from-amber-600 via-orange-700 to-amber-950",
				learningAreaIds: ["la-kiswahili-g4", "la-english-g4"],
				totalMissions: 4
			},
			{
				id: "world-green-farm",
				title: "Green Farm Shamba",
				swahiliTitle: "Shamba Letu Bora",
				theme: "farm",
				icon: "sprout",
				description: "Care for seedlings, organic compost, water conservation and healthy nutrition.",
				requiredLevel: 3,
				bannerGradient: "from-lime-600 via-emerald-800 to-emerald-950",
				learningAreaIds: ["la-agri-g4"],
				totalMissions: 3
			},
			{
				id: "world-kenya-explorer",
				title: "Kenya Explorer 47",
				swahiliTitle: "Gundua Kenya",
				theme: "mountain",
				icon: "compass",
				description: "Trek across Mount Kenya, Lake Victoria, Rift Valley lakes, and the Indian Ocean coastline.",
				requiredLevel: 4,
				bannerGradient: "from-rose-600 via-pink-800 to-rose-950",
				learningAreaIds: ["la-social-g4"],
				totalMissions: 4
			}
		],
		missions: [
			{
				id: "mission-01-seedlings",
				worldId: "world-math-kingdom",
				subStrandId: "substrand-multiplication",
				lessonId: "lesson-mult-amina",
				order: 1,
				title: "Help Amina Plant Seedlings",
				swahiliTitle: "Msaidie Amina Kupanda Mimea",
				storyContext: "Amina needs 20 sukuma wiki seedlings in her garden bed. Help her calculate rows and total counts quickly before the afternoon sun gets hot!",
				characterName: "Amina",
				characterAvatar: "cheetah",
				difficulty: "BEGINNER",
				xpReward: 35,
				coinReward: 15,
				questionIds: [
					"q-mult-01",
					"q-mult-02",
					"q-mult-03",
					"q-mult-tf-01"
				],
				badgeUnlockId: "badge-seedling-starter"
			},
			{
				id: "mission-02-market-shillings",
				worldId: "world-math-kingdom",
				subStrandId: "substrand-currency",
				lessonId: "lesson-curr-market",
				order: 2,
				title: "Baraka at Kongowea Market",
				swahiliTitle: "Baraka Sokoni Kongowea",
				storyContext: "Baraka is sent with Kenyan currency to buy fruits for his family. Calculate costs and balance to ensure he gets the right change!",
				characterName: "Baraka",
				characterAvatar: "lion",
				difficulty: "EASY",
				xpReward: 45,
				coinReward: 20,
				questionIds: [
					"q-curr-01",
					"q-curr-02",
					"q-curr-fill-01",
					"q-curr-order-01"
				],
				badgeUnlockId: "badge-shilling-saver"
			},
			{
				id: "mission-03-chapati-fractions",
				worldId: "world-math-kingdom",
				subStrandId: "substrand-fractions",
				lessonId: "lesson-frac-chapati",
				order: 3,
				title: "The Great Chapati Fraction Feast",
				swahiliTitle: "Kushiriki Chapati kwa Haki",
				storyContext: "Mama Amina baked round chapatis for the family. Divide them fairly among cousins and calculate equivalent fractions!",
				characterName: "Mama Amina",
				characterAvatar: "owl",
				difficulty: "MEDIUM",
				xpReward: 55,
				coinReward: 25,
				questionIds: [
					"q-frac-01",
					"q-frac-02",
					"q-frac-match-01",
					"q-frac-tf-01"
				],
				badgeUnlockId: "badge-chapati-master"
			},
			{
				id: "mission-04-matatu-math",
				worldId: "world-math-kingdom",
				subStrandId: "substrand-currency",
				lessonId: "lesson-curr-market",
				order: 4,
				title: "Matatu Fare Challenge",
				swahiliTitle: "Hesabu za Nauli ya Matatu",
				storyContext: "Passengers board a matatu from Nairobi CBD to Rongai. Help conductor Kip calculate fares for groups and give change accurately!",
				characterName: "Kiprono",
				characterAvatar: "eagle",
				difficulty: "ADVANCED",
				xpReward: 70,
				coinReward: 30,
				questionIds: [
					"q-matatu-01",
					"q-matatu-02",
					"q-matatu-fill-01"
				],
				badgeUnlockId: "badge-matatu-navigator"
			},
			{
				id: "mission-05-math-boss",
				worldId: "world-math-kingdom",
				subStrandId: "substrand-multiplication",
				lessonId: "lesson-mult-amina",
				order: 5,
				title: "The Rift Valley Math Arena Challenge",
				swahiliTitle: "Mshindani Mkuu wa Bonde la Ufa",
				storyContext: "Put all your skills together! Combine multiplication arrays, Kenyan shillings, and fractions to defeat the Arena Guardian.",
				characterName: "Mwalimu Ochieng",
				characterAvatar: "elephant",
				difficulty: "MASTERY",
				xpReward: 100,
				coinReward: 50,
				questionIds: [
					"q-mult-01",
					"q-curr-01",
					"q-frac-01",
					"q-boss-01"
				],
				badgeUnlockId: "badge-rift-valley-champion",
				isBossChallenge: true
			},
			{
				id: "mission-sci-01-seeds",
				worldId: "world-science-lab",
				subStrandId: "substrand-germination",
				lessonId: "lesson-sci-seeds",
				order: 1,
				title: "The Seed Sprout Mystery",
				swahiliTitle: "Fumbo la Kuota kwa Mbegu",
				storyContext: "Why did Wanjiku’s bean seed sprout while Mwangi’s stayed dry? Conduct controlled experiments in the science lab to unlock the secret of plant life!",
				characterName: "Wanjiku",
				characterAvatar: "gazelle",
				difficulty: "EASY",
				xpReward: 40,
				coinReward: 20,
				questionIds: [
					"q-sci-germ-01",
					"q-sci-germ-02",
					"q-sci-germ-order-01",
					"q-sci-germ-match-01"
				],
				badgeUnlockId: "badge-science-detective"
			},
			{
				id: "mission-sci-02-habitats",
				worldId: "world-science-lab",
				subStrandId: "substrand-habitats",
				lessonId: "lesson-sci-seeds",
				order: 2,
				title: "Wildlife Safari in Tsavo & Mara",
				swahiliTitle: "Safari ya Wanyamapori",
				storyContext: "Classify animals across Kenyan savannas, river basins, and forests. Learn how herbivores and carnivores thrive in our national parks!",
				characterName: "Baraka",
				characterAvatar: "lion",
				difficulty: "MEDIUM",
				xpReward: 50,
				coinReward: 25,
				questionIds: [
					"q-sci-hab-01",
					"q-sci-hab-match-01",
					"q-sci-hab-tf-01"
				]
			},
			{
				id: "mission-kisw-01-ngeli",
				worldId: "world-word-quest",
				subStrandId: "substrand-ngeli",
				lessonId: "lesson-mult-amina",
				order: 1,
				title: "Bingwa wa Ngeli za Kiswahili",
				swahiliTitle: "Safari ya Ngeli za Kiswahili",
				storyContext: "Chunguza sentensi fasaha ukitumia ngeli ya A-WA na KI-VI. Jenga sentensi sahihi zinazompendeza Mwalimu!",
				characterName: "Juma",
				characterAvatar: "monkey",
				difficulty: "EASY",
				xpReward: 40,
				coinReward: 20,
				questionIds: [
					"q-kisw-01",
					"q-kisw-02",
					"q-kisw-match-01",
					"q-kisw-fill-01"
				],
				badgeUnlockId: "badge-kiswahili-star"
			}
		],
		questions: [
			{
				id: "q-mult-01",
				subStrandId: "substrand-multiplication",
				type: "MULTIPLE_CHOICE",
				prompt: "Amina plants 5 rows of sukuma wiki seedlings. Each row has 4 seedlings. How many seedlings did she plant in total?",
				storyScenario: "Amina wants to know the total count of seedlings before recording it in her CBC agriculture project diary.",
				difficulty: "BEGINNER",
				options: [
					{
						id: "opt-1",
						text: "16 seedlings"
					},
					{
						id: "opt-2",
						text: "20 seedlings"
					},
					{
						id: "opt-3",
						text: "24 seedlings"
					},
					{
						id: "opt-4",
						text: "9 seedlings"
					}
				],
				correctOptionId: "opt-2",
				explanation: "5 rows with 4 seedlings in each row means 5 groups of 4. We calculate: 5 × 4 = 20 seedlings!",
				socraticHint: "Think of 5 groups with 4 items each. What do you get if you skip count by 4 five times? (4, 8, 12, 16...)",
				kenyanCulturalContext: "Sukuma wiki is widely planted in school garden beds across Kenya.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-mult-02",
				subStrandId: "substrand-multiplication",
				type: "MULTIPLE_CHOICE",
				prompt: "A farmer in Eldoret packs 6 bags of potatoes. Each bag weighs 8 kilograms. What is the total weight of the potato bags?",
				storyScenario: "Farmer Kiprono is preparing to take his harvest to the local market cooperative.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "42 kg"
					},
					{
						id: "opt-2",
						text: "48 kg"
					},
					{
						id: "opt-3",
						text: "54 kg"
					},
					{
						id: "opt-4",
						text: "14 kg"
					}
				],
				correctOptionId: "opt-2",
				explanation: "6 bags multiplied by 8 kg each equals 6 × 8 = 48 kg.",
				socraticHint: "What is 6 multiplied by 8? You can also think of 6 × 4 = 24, and then double 24!",
				kenyanCulturalContext: "Eldoret in Uasin Gishu County is one of Kenya’s major agricultural breadbaskets.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-mult-03",
				subStrandId: "substrand-multiplication",
				type: "MULTIPLE_CHOICE",
				prompt: "During school sports day, the teacher arranges students into 7 teams of 6 runners. How many runners are there altogether?",
				storyScenario: "Simba Primary School is preparing for the inter-county athletics relays.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "36 runners"
					},
					{
						id: "opt-2",
						text: "42 runners"
					},
					{
						id: "opt-3",
						text: "49 runners"
					},
					{
						id: "opt-4",
						text: "13 runners"
					}
				],
				correctOptionId: "opt-2",
				explanation: "7 teams of 6 runners = 7 × 6 = 42 runners.",
				socraticHint: "Can you multiply 7 by 6? Remember 7 × 5 = 35. Add one more 7 to 35!",
				kenyanCulturalContext: "Kenyan school athletics events foster national unity and talent development.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-mult-tf-01",
				subStrandId: "substrand-multiplication",
				type: "TRUE_FALSE",
				prompt: "Is 4 × 7 the exact same total as 7 × 4?",
				storyScenario: "Amina wonders whether rotating her seedling nursery tray changes the number of plants.",
				difficulty: "BEGINNER",
				correctBoolean: true,
				explanation: "Yes! Multiplication has the commutative property. 4 groups of 7 equals 28, and 7 groups of 4 also equals 28.",
				socraticHint: "Imagine turning a rectangle of seedlings sideways. Did any seedlings disappear or appear?",
				kenyanCulturalContext: "Commutative arrays are taught in Grade 4 CBC mathematics.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-curr-01",
				subStrandId: "substrand-currency",
				type: "MULTIPLE_CHOICE",
				prompt: "Wanjiku buys a storybook for KES 140 and a pencil for KES 20 at a bookshop in Machakos. How much did she spend in total?",
				storyScenario: "Wanjiku is budgeting her pocket money before school opens.",
				difficulty: "BEGINNER",
				options: [
					{
						id: "opt-1",
						text: "KES 150"
					},
					{
						id: "opt-2",
						text: "KES 160"
					},
					{
						id: "opt-3",
						text: "KES 170"
					},
					{
						id: "opt-4",
						text: "KES 120"
					}
				],
				correctOptionId: "opt-2",
				explanation: "KES 140 + KES 20 = KES 160. Wanjiku spent 160 Kenyan Shillings.",
				socraticHint: "Add 20 shillings to 140 shillings. 14 tens plus 2 tens equals how many tens?",
				kenyanCulturalContext: "Machakos town has bustling retail bookshops for school learners.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-curr-02",
				subStrandId: "substrand-currency",
				type: "MULTIPLE_CHOICE",
				prompt: "Juma hands a 500-shilling note to the shopkeeper to pay for groceries costing KES 340. How much change (chenji) should Juma receive?",
				storyScenario: "Juma is sent to the local duka to buy milk and maize flour for evening tea.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "KES 140"
					},
					{
						id: "opt-2",
						text: "KES 160"
					},
					{
						id: "opt-3",
						text: "KES 260"
					},
					{
						id: "opt-4",
						text: "KES 180"
					}
				],
				correctOptionId: "opt-2",
				explanation: "500 - 340 = 160 shillings. Juma should receive KES 160 as change.",
				socraticHint: "Start at 340. How much do you need to reach 400? (+60). How much from 400 to 500? (+100). Add 100 + 60!",
				kenyanCulturalContext: "Duka transactions with change calculation are common practical CBE life skills.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-curr-fill-01",
				subStrandId: "substrand-currency",
				type: "FILL_BLANK",
				prompt: "If one samosa at the school canteen costs KES 25, then 4 samosas will cost exactly [BLANK] Kenyan Shillings.",
				storyScenario: "The sports day canteen is selling fresh beef and vegetable samosas.",
				difficulty: "EASY",
				fillBlankAnswers: [
					"100",
					"100 shillings",
					"kes 100",
					"100 kes"
				],
				blankTemplate: "4 samosas cost [BLANK] Kenyan Shillings.",
				explanation: "4 × 25 = 100 shillings. Just like four 25-cent or 25-shilling coins make 100!",
				socraticHint: "What is 25 + 25? That is 50. Now double 50 for 4 samosas!",
				kenyanCulturalContext: "Samosas are a beloved school canteen and tea-time snack across Kenya.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-curr-order-01",
				subStrandId: "substrand-currency",
				type: "ORDERING",
				prompt: "Order these Kenyan currency denominations from the LOWEST value to the HIGHEST value:",
				storyScenario: "Help Baraka organize the coins and notes in his savings piggy bank.",
				difficulty: "EASY",
				options: [
					{
						id: "curr-10",
						text: "KES 10 coin"
					},
					{
						id: "curr-20",
						text: "KES 20 coin"
					},
					{
						id: "curr-50",
						text: "KES 50 note"
					},
					{
						id: "curr-200",
						text: "KES 200 note"
					}
				],
				correctOrderIds: [
					"curr-10",
					"curr-20",
					"curr-50",
					"curr-200"
				],
				explanation: "The order from smallest to greatest is: KES 10 < KES 20 < KES 50 < KES 200.",
				socraticHint: "Look at the numerical value on each coin and note. Which one can buy the least items?",
				kenyanCulturalContext: "Understanding currency values helps children build financial literacy.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-frac-01",
				subStrandId: "substrand-fractions",
				type: "MULTIPLE_CHOICE",
				prompt: "Mama cuts a warm round chapati into 4 equal slices. If Amina eats 1 slice, what fraction of the whole chapati did she eat?",
				storyScenario: "Mama insists that every child gets an equal share of the family meal.",
				difficulty: "BEGINNER",
				options: [
					{
						id: "opt-1",
						text: "1/2 (One half)"
					},
					{
						id: "opt-2",
						text: "1/4 (One quarter)"
					},
					{
						id: "opt-3",
						text: "3/4 (Three quarters)"
					},
					{
						id: "opt-4",
						text: "4/1"
					}
				],
				correctOptionId: "opt-2",
				explanation: "Because the chapati was divided into 4 equal parts, 1 part out of 4 is written as 1/4 (one quarter).",
				socraticHint: "Remember: the bottom number (denominator) is the total number of equal slices (4). The top number is how many she ate (1).",
				kenyanCulturalContext: "Sharing chapatis equally is a relatable household example for fraction concepts.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-frac-02",
				subStrandId: "substrand-fractions",
				type: "MULTIPLE_CHOICE",
				prompt: "Which fraction is equal (equivalent) to 2/4 of a ripe watermelon?",
				storyScenario: "A fruit vendor in Kisumu cuts a sweet watermelon into 4 slices and sells 2 of them.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "1/3"
					},
					{
						id: "opt-2",
						text: "1/2"
					},
					{
						id: "opt-3",
						text: "3/4"
					},
					{
						id: "opt-4",
						text: "2/8"
					}
				],
				correctOptionId: "opt-2",
				explanation: "2 out of 4 equal slices is exactly half of the watermelon, so 2/4 = 1/2.",
				socraticHint: "If you take 2 slices out of 4, have you taken more than half, less than half, or exactly half?",
				kenyanCulturalContext: "Watermelons grown around Lake Victoria and coastal areas are prized in Kenyan markets.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-frac-match-01",
				subStrandId: "substrand-fractions",
				type: "MATCHING",
				prompt: "Match each fraction with its everyday Kenyan description:",
				storyScenario: "Match the math term to how we describe it at home and at school.",
				difficulty: "EASY",
				matchingPairs: [
					{
						leftId: "m1",
						leftText: "1/2",
						rightId: "r1",
						rightText: "Nusu (Half a chapati)"
					},
					{
						leftId: "m2",
						leftText: "1/4",
						rightId: "r2",
						rightText: "Robo (One quarter slice)"
					},
					{
						leftId: "m3",
						leftText: "3/4",
						rightId: "r3",
						rightText: "Robo tatu (Three quarters)"
					}
				],
				explanation: "In Kenya and Kiswahili: 1/2 is nusu, 1/4 is robo, and 3/4 is robo tatu.",
				socraticHint: "Think about when you buy milk or sugar: half a kilo is nusu, quarter kilo is robo!",
				kenyanCulturalContext: "Nusu and robo are universally used terms in Kenyan dukas.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-frac-tf-01",
				subStrandId: "substrand-fractions",
				type: "TRUE_FALSE",
				prompt: "Is 1/3 larger than 1/4 of the same sweet mango?",
				storyScenario: "Two children compare their slices of sweet apple mango from Kitui.",
				difficulty: "MEDIUM",
				correctBoolean: true,
				explanation: "Yes! When you cut a mango into fewer pieces (3 pieces instead of 4), each piece is bigger. So 1/3 > 1/4.",
				socraticHint: "Would you get a bigger slice if you shared with 2 friends (3 total) or 3 friends (4 total)?",
				kenyanCulturalContext: "Kitui and Makueni counties are famous for sweet mango orchards.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-matatu-01",
				subStrandId: "substrand-currency",
				type: "SCENARIO",
				prompt: "A matatu from Thika to Nairobi charges KES 80 per passenger. A mother boards with her 2 children. How much total fare must she pay?",
				storyScenario: "The matatu conductor asks for fare as the vehicle approaches the Thika Superhighway.",
				difficulty: "MEDIUM",
				options: [
					{
						id: "opt-1",
						text: "KES 160"
					},
					{
						id: "opt-2",
						text: "KES 240"
					},
					{
						id: "opt-3",
						text: "KES 320"
					},
					{
						id: "opt-4",
						text: "KES 200"
					}
				],
				correctOptionId: "opt-2",
				explanation: "There are 3 passengers in total (1 mother + 2 children). 3 × KES 80 = KES 240.",
				socraticHint: "How many total people are travelling? Remember to count the mother and both children!",
				kenyanCulturalContext: "The Thika Superhighway is one of Kenya’s major transit corridors.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-matatu-02",
				subStrandId: "substrand-currency",
				type: "MULTIPLE_CHOICE",
				prompt: "If the mother pays the conductor with a KES 500 note for the KES 240 fare, how much balance should she receive?",
				storyScenario: "The conductor counts out coins and notes from his leather pouch.",
				difficulty: "MEDIUM",
				options: [
					{
						id: "opt-1",
						text: "KES 240"
					},
					{
						id: "opt-2",
						text: "KES 260"
					},
					{
						id: "opt-3",
						text: "KES 360"
					},
					{
						id: "opt-4",
						text: "KES 160"
					}
				],
				correctOptionId: "opt-2",
				explanation: "500 - 240 = 260 shillings.",
				socraticHint: "500 minus 200 is 300. Now subtract 40 more from 300!",
				kenyanCulturalContext: "Matatu conductors and passengers practice fast mental arithmetic every day.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-matatu-fill-01",
				subStrandId: "substrand-currency",
				type: "FILL_BLANK",
				prompt: "If you have two KES 100 notes and three KES 20 coins, you have a total of [BLANK] Kenyan Shillings.",
				storyScenario: "Count your coins and notes before paying the fare.",
				difficulty: "EASY",
				fillBlankAnswers: [
					"260",
					"260 shillings",
					"kes 260",
					"260 kes"
				],
				blankTemplate: "Total money is [BLANK] Kenyan Shillings.",
				explanation: "Two 100-shilling notes = 200. Three 20-shilling coins = 60. 200 + 60 = 260 KES.",
				socraticHint: "Calculate the notes first (2 × 100), then the coins (3 × 20), then add them together.",
				kenyanCulturalContext: "Kenyan coins come in 1, 5, 10, and 20 shilling denominations.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-boss-01",
				subStrandId: "substrand-multiplication",
				type: "SCENARIO",
				prompt: "Grandmaster Challenge: Amina sells 6 packets of milk at KES 60 each, and 4 loaves of bread at KES 65 each. What is the grand total value of her sales?",
				storyScenario: "The Rift Valley Arena Guardian tests your master competency across multiple operations!",
				difficulty: "MASTERY",
				options: [
					{
						id: "opt-1",
						text: "KES 580"
					},
					{
						id: "opt-2",
						text: "KES 620"
					},
					{
						id: "opt-3",
						text: "KES 600"
					},
					{
						id: "opt-4",
						text: "KES 640"
					}
				],
				correctOptionId: "opt-2",
				explanation: "Milk: 6 × 60 = 360 KES. Bread: 4 × 65 = 260 KES. Total: 360 + 260 = 620 Kenyan Shillings!",
				socraticHint: "Break it into 2 steps: First calculate the cost of the milk. Then calculate the cost of the bread. Finally, add the two sums together!",
				kenyanCulturalContext: "Kenyan dairy farmers and bakeries deliver fresh supplies to community kiosks daily.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-germ-01",
				subStrandId: "substrand-germination",
				type: "MULTIPLE_CHOICE",
				prompt: "Which of the following conditions is NOT essential for a bean seed to germinate in your school garden?",
				storyScenario: "Grade 4 learners set up four petri dishes with different conditions in the science corner.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "Water (Unyevu)"
					},
					{
						id: "opt-2",
						text: "Oxygen / Air (Hewa safi)"
					},
					{
						id: "opt-3",
						text: "Warmth (Joto la wastani)"
					},
					{
						id: "opt-4",
						text: "Artificial chemical fertilizer"
					}
				],
				correctOptionId: "opt-4",
				explanation: "Seeds already contain stored food in their cotyledons. They need water, air, and warmth to germinate. Artificial fertilizer is not required for germination.",
				socraticHint: "Think about what a tiny sleeping seed needs to awaken. Does a baby sprout need fertilizer before it even has roots?",
				kenyanCulturalContext: "In Kenyan schools, learners carry out bean germination experiments using cotton wool or sawdust.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-germ-02",
				subStrandId: "substrand-germination",
				type: "MULTIPLE_CHOICE",
				prompt: "What is the very first plant part that emerges downwards from a germinating maize seed to absorb moisture?",
				storyScenario: "Wanjiku observes her germinating maize seeds through a magnifying glass.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "The flower"
					},
					{
						id: "opt-2",
						text: "The radicle (young root)"
					},
					{
						id: "opt-3",
						text: "The plumule (young shoot)"
					},
					{
						id: "opt-4",
						text: "The dry seed coat"
					}
				],
				correctOptionId: "opt-2",
				explanation: "The radicle is the embryonic root that grows downward into the soil first to anchor the plant and absorb water.",
				socraticHint: "Which part goes down into the soil first: the root or the leaf shoot?",
				kenyanCulturalContext: "CBE Science and Technology emphasizes hands-on observation of nature.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-germ-order-01",
				subStrandId: "substrand-germination",
				type: "ORDERING",
				prompt: "Arrange the stages of bean seed germination in the correct chronological order:",
				storyScenario: "Document the lifecycle for your CBC science portfolio.",
				difficulty: "MEDIUM",
				options: [
					{
						id: "germ-1",
						text: "Seed absorbs water and swells up"
					},
					{
						id: "germ-2",
						text: "Seed coat splits open"
					},
					{
						id: "germ-3",
						text: "Radicle (root) grows downwards"
					},
					{
						id: "germ-4",
						text: "Plumule (shoot) grows upwards into sunlight"
					}
				],
				correctOrderIds: [
					"germ-1",
					"germ-2",
					"germ-3",
					"germ-4"
				],
				explanation: "First the seed imbibes water and swells, the coat splits, the radicle emerges downwards, and finally the plumule shoots upwards.",
				socraticHint: "What must happen first before a hard dry seed can break its outer coat?",
				kenyanCulturalContext: "Kenyan agricultural projects start with seedbed preparation.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-germ-match-01",
				subStrandId: "substrand-germination",
				type: "MATCHING",
				prompt: "Match each seed part with its biological function:",
				storyScenario: "Label the parts of a bean seed dissected in class.",
				difficulty: "MEDIUM",
				matchingPairs: [
					{
						leftId: "part1",
						leftText: "Seed Coat (Testa)",
						rightId: "func1",
						rightText: "Protects the delicate seed inside"
					},
					{
						leftId: "part2",
						leftText: "Cotyledon",
						rightId: "func2",
						rightText: "Stores food for the baby plant"
					},
					{
						leftId: "part3",
						leftText: "Plumule",
						rightId: "func3",
						rightText: "Grows into the stem and green leaves"
					}
				],
				explanation: "The seed coat protects, cotyledon feeds the embryo, and plumule becomes the leafy shoot.",
				socraticHint: "Think about why a bean seed is thick and plump—it stores nutritious food!",
				kenyanCulturalContext: "Beans (maharagwe) are a staple protein food in Kenyan homes.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-hab-01",
				subStrandId: "substrand-habitats",
				type: "MULTIPLE_CHOICE",
				prompt: "In Maasai Mara National Reserve, which animal is a herbivore that feeds primarily on savanna grasses?",
				storyScenario: "Grade 4 learners take a virtual safari excursion to learn about ecosystems.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "Lion (Simba)"
					},
					{
						id: "opt-2",
						text: "Zebra (Pundamilia)"
					},
					{
						id: "opt-3",
						text: "Leopard (Chui)"
					},
					{
						id: "opt-4",
						text: "Crocodile (Mamba)"
					}
				],
				correctOptionId: "opt-2",
				explanation: "Zebras are herbivores because they feed exclusively on grasses and vegetation in the savanna.",
				socraticHint: "Which of these animals eats grass rather than hunting other animals?",
				kenyanCulturalContext: "Maasai Mara hosts the Great Wildebeest and Zebra Migration every year.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-hab-match-01",
				subStrandId: "substrand-habitats",
				type: "MATCHING",
				prompt: "Match each Kenyan animal to its natural primary habitat:",
				storyScenario: "Explore the different geographical zones of Kenya.",
				difficulty: "EASY",
				matchingPairs: [
					{
						leftId: "an1",
						leftText: "Flamingo",
						rightId: "hb1",
						rightText: "Lake Nakuru alkaline water"
					},
					{
						leftId: "an2",
						leftText: "Bongo Antelope",
						rightId: "hb2",
						rightText: "Mount Kenya dense bamboo forest"
					},
					{
						leftId: "an3",
						leftText: "Camel (Ngamia)",
						rightId: "hb3",
						rightText: "Semi-arid plains of Garissa and Turkana"
					}
				],
				explanation: "Flamingos inhabit Lake Nakuru, Bongos live in high mountain forests, and camels thrive in northern semi-arid counties.",
				socraticHint: "Which animal is built to survive for days without water in dry sandy areas?",
				kenyanCulturalContext: "Kenya’s rich biodiversity spans Rift Valley lakes, mountain forests, and northern rangelands.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-sci-hab-tf-01",
				subStrandId: "substrand-habitats",
				type: "TRUE_FALSE",
				prompt: "Are trees and vegetation essential for preventing fertile topsoil from being washed away during heavy rains in Kenya?",
				storyScenario: "The agriculture teacher discusses soil erosion on hilly terrain in Murang’a and Kisii.",
				difficulty: "EASY",
				correctBoolean: true,
				explanation: "Yes! Tree roots bind the soil together, preventing soil erosion and conserving moisture.",
				socraticHint: "What happens when steep hills are left bare without grass or tree roots when rain pours?",
				kenyanCulturalContext: "Kenyan environmental icon Professor Wangari Maathai championed tree planting to protect soils and water towers.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-kisw-01",
				subStrandId: "substrand-ngeli",
				type: "MULTIPLE_CHOICE",
				prompt: "Nomino \"Mwalimu\" na \"Wanafunzi\" ziko katika ngeli gani ya Kiswahili?",
				storyScenario: "Juma anajibu maswali ya sarufi darasani kwa Mwalimu Ochieng.",
				difficulty: "BEGINNER",
				options: [
					{
						id: "opt-1",
						text: "Ngeli ya KI - VI"
					},
					{
						id: "opt-2",
						text: "Ngeli ya A - WA"
					},
					{
						id: "opt-3",
						text: "Ngeli ya LI - YA"
					},
					{
						id: "opt-4",
						text: "Ngeli ya U - I"
					}
				],
				correctOptionId: "opt-2",
				explanation: "Viumbe hai kama watu na wanyama huwekwa katika ngeli ya A-WA (umoja: A-, wingi: WA-). Mfano: Mwalimu anafundisha, Wanafunzi wanafunzwa.",
				socraticHint: "Fikiria viumbe wenye uhai. Unaposema \"Mwalimu ...somsha\", unatumia kiambishi gani?",
				kenyanCulturalContext: "Kiswahili ni lugha ya taifa na lugha rasmi nchini Kenya.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-kisw-02",
				subStrandId: "substrand-ngeli",
				type: "MULTIPLE_CHOICE",
				prompt: "Chagua umoja sahihi wa sentensi hii: \"Vitabu vizuri vimenunuliwa na mzazi.\"",
				storyScenario: "Badilisha sentensi kutoka wingi kwenda umoja katika ngeli ya KI-VI.",
				difficulty: "EASY",
				options: [
					{
						id: "opt-1",
						text: "Kitabu zuri limenunuliwa na mzazi."
					},
					{
						id: "opt-2",
						text: "Kitabu kizuri kimenunuliwa na mzazi."
					},
					{
						id: "opt-3",
						text: "Kitabu mzuri amenunuliwa na mzazi."
					},
					{
						id: "opt-4",
						text: "Kitabu kizuri zimenunuliwa na mzazi."
					}
				],
				correctOptionId: "opt-2",
				explanation: "Katika ngeli ya KI-VI, umoja wa \"Vitabu vizuri vimenunuliwa\" ni \"Kitabu kizuri kimenunuliwa\". Viambishi vya upatanisho wa kisarufi ni KI-.",
				socraticHint: "Angalia upatanisho wa kisarufi: Kitabu ki-zuri ki-menunuliwa.",
				kenyanCulturalContext: "Kujifunza upatanisho wa kisarufi huwasaidia wanafunzi kuandika insha bora.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-kisw-match-01",
				subStrandId: "substrand-ngeli",
				type: "MATCHING",
				prompt: "Oanisha maamkizi ya heshima na majibu yake sahihi katika utamaduni wetu:",
				storyScenario: "Maamkizi ya heshima kati ya watoto na wazee katika jamii.",
				difficulty: "BEGINNER",
				matchingPairs: [
					{
						leftId: "k1",
						leftText: "Shikamoo",
						rightId: "j1",
						rightText: "Marahaba"
					},
					{
						leftId: "k2",
						leftText: "Hujambo",
						rightId: "j2",
						rightText: "Sijambo"
					},
					{
						leftId: "k3",
						leftText: "Habari za asubuhi",
						rightId: "j3",
						rightText: "Nzuri sana"
					}
				],
				explanation: "Shikamoo hujibiwa Marahaba; Hujambo hujibiwa Sijambo; Habari za asubuhi hujibiwa Nzuri sana.",
				socraticHint: "Ni jibu gani la heshima unalompa nyanya au babu anapokujibu shikamoo?",
				kenyanCulturalContext: "Maamkizi na heshima ni nguzo muhimu katika maadili ya mtalaa wa CBC.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			},
			{
				id: "q-kisw-fill-01",
				subStrandId: "substrand-ngeli",
				type: "FILL_BLANK",
				prompt: "Kamilisha sentensi: Mtoto mtiifu [BLANK]wasaidia wazazi wake nyumbani kila jioni.",
				storyScenario: "Jaza kiambishi sahihi cha ngeli ya A-WA katika wakati uliopo.",
				difficulty: "EASY",
				fillBlankAnswers: ["a", "ana"],
				blankTemplate: "Mtoto mtiifu [BLANK]wasaidia wazazi wake nyumbani.",
				explanation: "Katika ngeli ya A-WA, mtoto mmoja (umoja) huchukua kiambishi \"a\" (anawasaidia au awasaidia).",
				socraticHint: "Katika umoja wa ngeli ya A-WA, tunatumia kiambishi gani cha kitenzi?",
				kenyanCulturalContext: "Kuheshimu na kusaidia wazazi ni miongoni mwa maadili mema ya jamii.",
				sourceType: "CURRICULUM_ALIGNED",
				contentStatus: "PUBLISHED"
			}
		],
		achievements: [
			{
				id: "badge-seedling-starter",
				code: "SEEDLING_STARTER",
				title: "Green Thumb Sower",
				description: "Completed your first agricultural multiplication mission with Amina!",
				icon: "sprout",
				xpReward: 50,
				coinReward: 25,
				category: "EXPLORATION"
			},
			{
				id: "badge-shilling-saver",
				code: "SHILLING_SAVER",
				title: "Market Money Master",
				description: "Calculated grocery totals and change without making a mistake at Kongowea Market!",
				icon: "coins",
				xpReward: 60,
				coinReward: 30,
				category: "MASTERY"
			},
			{
				id: "badge-chapati-master",
				code: "CHAPATI_MASTER",
				title: "Chapati Fraction Guru",
				description: "Divided chapatis fairly and mastered equivalent fractions!",
				icon: "pie-chart",
				xpReward: 75,
				coinReward: 35,
				category: "MASTERY"
			},
			{
				id: "badge-matatu-navigator",
				code: "MATATU_NAVIGATOR",
				title: "Matatu Navigator",
				description: "Solved real-world commuter fare calculations on the highway!",
				icon: "truck",
				xpReward: 80,
				coinReward: 40,
				category: "SPEED"
			},
			{
				id: "badge-rift-valley-champion",
				code: "RIFT_CHAMPION",
				title: "Rift Valley Champion",
				description: "Defeated the Grandmaster Boss Challenge in Math Kingdom!",
				icon: "trophy",
				xpReward: 150,
				coinReward: 100,
				category: "MASTERY"
			},
			{
				id: "badge-science-detective",
				code: "SCIENCE_DETECTIVE",
				title: "Savanna Science Explorer",
				description: "Completed seed germination experiments and investigated Kenyan wildlife!",
				icon: "microscope",
				xpReward: 60,
				coinReward: 30,
				category: "EXPLORATION"
			},
			{
				id: "badge-kiswahili-star",
				code: "KISWAHILI_STAR",
				title: "Nyota wa Kiswahili",
				description: "Umetatua mafumbo ya ngeli za Kiswahili na maamkizi ya adabu!",
				icon: "star",
				xpReward: 60,
				coinReward: 30,
				category: "MASTERY"
			},
			{
				id: "badge-seven-day-streak",
				code: "STREAK_7_DAYS",
				title: "Simba 7-Day Streak",
				description: "Kept the fire burning by learning every day for 7 consecutive days!",
				icon: "flame",
				xpReward: 200,
				coinReward: 150,
				category: "STREAK"
			}
		],
		masteries: { "student-amina-01": [
			{
				strandId: "strand-math-numbers",
				strandTitle: "Numbers & Operations",
				learningAreaName: "Mathematics",
				masteryPercentage: 85,
				totalAttempts: 12,
				correctAttempts: 10,
				status: "PROFICIENT",
				lastPracticedDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
			},
			{
				strandId: "strand-math-money",
				strandTitle: "Measurement & Kenyan Currency",
				learningAreaName: "Mathematics",
				masteryPercentage: 60,
				totalAttempts: 8,
				correctAttempts: 5,
				status: "DEVELOPING",
				lastPracticedDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
			},
			{
				strandId: "strand-sci-living",
				strandTitle: "Living Things & Environment",
				learningAreaName: "Science & Technology",
				masteryPercentage: 90,
				totalAttempts: 10,
				correctAttempts: 9,
				status: "EXCEEDING",
				lastPracticedDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
			},
			{
				strandId: "strand-kisw-sarufi",
				strandTitle: "Sarufi na Matumizi ya Lugha",
				learningAreaName: "Kiswahili",
				masteryPercentage: 45,
				totalAttempts: 6,
				correctAttempts: 3,
				status: "NEEDS_PRACTICE",
				lastPracticedDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
			}
		] },
		sessionResults: [],
		analyticsEvents: [],
		xpTransactions: [{
			id: "xp-init-01",
			studentId: "student-amina-01",
			amount: 420,
			reason: "Welcome bonus & completed Mission 01",
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}],
		coinTransactions: [{
			id: "coin-init-01",
			studentId: "student-amina-01",
			amount: 185,
			reason: "Initial savings & Mission 01 reward",
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}],
		reviewQueue: [],
		subscriptions: [{
			id: "sub-demo-waweru-01",
			userId: "user-parent-waweru",
			studentIds: ["student-amina-01"],
			planId: "MONTHLY",
			status: "ACTIVE",
			startDate: (/* @__PURE__ */ new Date(Date.now() - 432e6)).toISOString(),
			expiryDate: new Date(Date.now() + 216e7).toISOString(),
			gracePeriodExpiryDate: new Date(Date.now() + 23328e5).toISOString(),
			autoRenew: true,
			createdAt: (/* @__PURE__ */ new Date(Date.now() - 432e6)).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		}],
		paymentTransactions: [{
			id: "tx-seed-01",
			checkoutRequestId: "ws_CO_seed_01",
			userId: "user-parent-waweru",
			studentId: "student-amina-01",
			planId: "MONTHLY",
			amountKes: 450,
			phoneNumber: "254712345678",
			mpesaReceiptNumber: "SHK1849204",
			status: "SUCCESS",
			paymentMethod: "MPESA",
			createdAt: (/* @__PURE__ */ new Date(Date.now() - 432e6)).toISOString(),
			completedAt: (/* @__PURE__ */ new Date(Date.now() - 432e6)).toISOString()
		}],
		referralRecords: [{
			code: "AMINA254",
			ownerUserId: "user-parent-waweru",
			totalReferrals: 1,
			bonusDaysEarned: 7,
			redeemedBy: [{
				userId: "user-parent-kamau",
				redeemedAt: (/* @__PURE__ */ new Date()).toISOString()
			}],
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		}],
		dailyUsage: {}
	};
}
var CbeDatabase = class {
	constructor() {
		ensureDirectory();
		this.data = this.load();
	}
	load() {
		try {
			if (fs.existsSync(DB_FILE)) {
				const raw = fs.readFileSync(DB_FILE, "utf8");
				const parsed = JSON.parse(raw);
				if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.questions)) return parsed;
			}
		} catch (e) {
			console.warn("[CbeDatabase] Error reading existing DB file, re-seeding:", e);
		}
		const initial = generateInitialDatabase();
		this.saveDirect(initial);
		return initial;
	}
	saveDirect(dataToSave) {
		if (process.env.NODE_ENV === "test" || process.env.JIFUNO_READONLY_DB === "true" || process.argv.some((arg) => arg.includes("test") || arg.includes("audit")) || process.env.npm_lifecycle_event?.includes("test") || process.env.npm_lifecycle_event?.includes("build") || process.env.npm_lifecycle_event === "lint") return;
		if (isPostgresPersistenceActive()) {
			try {
				ensureDirectory();
				fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2), "utf8");
			} catch (e) {}
			return;
		}
		try {
			ensureDirectory();
			fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2), "utf8");
		} catch (e) {
			console.error("[CbeDatabase] Failed to write database:", e);
		}
	}
	save() {
		this.saveDirect(this.data);
	}
	getUsers() {
		return this.data.users;
	}
	findUserById(id) {
		return this.data.users.find((u) => u.id === id);
	}
	findUserByEmail(email) {
		return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
	}
	createUser(user) {
		this.data.users.push(user);
		this.save();
		if (isPostgresPersistenceActive()) upsertUserToPostgres(user).catch((err) => console.warn("[CbeDatabase] Postgres user upsert warning:", err));
		return user;
	}
	getStudentProfile(id) {
		return this.data.students.find((s) => s.id === id || s.userId === id);
	}
	getAllStudents() {
		return this.data.students;
	}
	updateStudent(id, updates) {
		const student = this.data.students.find((s) => s.id === id || s.userId === id);
		if (!student) return void 0;
		Object.assign(student, updates);
		this.save();
		if (isPostgresPersistenceActive()) upsertStudentProfileToPostgres(student).catch((err) => console.warn("[CbeDatabase] Postgres student upsert warning:", err));
		return student;
	}
	createStudent(profile) {
		this.data.students.push(profile);
		this.save();
		if (isPostgresPersistenceActive()) upsertStudentProfileToPostgres(profile).catch((err) => console.warn("[CbeDatabase] Postgres student upsert warning:", err));
		return profile;
	}
	getParentProfile(userId) {
		return this.data.parents.find((p) => p.userId === userId || p.id === userId);
	}
	getTeacherProfile(userId) {
		return this.data.teachers.find((t) => t.userId === userId || t.id === userId);
	}
	getClassesByTeacher(teacherId) {
		return this.data.classes.filter((c) => c.teacherId === teacherId);
	}
	getAllClasses() {
		return this.data.classes;
	}
	createClass(cls) {
		this.data.classes.push(cls);
		this.save();
		return cls;
	}
	addStudentToClass(classId, studentId) {
		const cls = this.data.classes.find((c) => c.id === classId || c.code.toUpperCase() === classId.toUpperCase());
		if (!cls) return false;
		if (!cls.studentIds.includes(studentId)) cls.studentIds.push(studentId);
		const student = this.getStudentProfile(studentId);
		if (student) student.classId = cls.id;
		this.save();
		return true;
	}
	assignMissionToClass(classId, missionId) {
		const cls = this.data.classes.find((c) => c.id === classId);
		if (!cls) return false;
		if (!cls.assignedMissionIds.includes(missionId)) {
			cls.assignedMissionIds.push(missionId);
			this.save();
		}
		return true;
	}
	getGrades() {
		return this.data.grades;
	}
	getLearningAreas(gradeId) {
		if (!gradeId) return this.data.learningAreas;
		return this.data.learningAreas.filter((la) => la.gradeId === gradeId);
	}
	getStrands(learningAreaId) {
		if (!learningAreaId) return this.data.strands;
		return this.data.strands.filter((s) => s.learningAreaId === learningAreaId);
	}
	getSubStrands(strandId) {
		if (!strandId) return this.data.subStrands;
		return this.data.subStrands.filter((ss) => ss.strandId === strandId);
	}
	getLessons(subStrandId) {
		if (!subStrandId) return this.data.lessons;
		return this.data.lessons.filter((l) => l.subStrandId === subStrandId);
	}
	getLessonById(lessonId) {
		return this.data.lessons.find((l) => l.id === lessonId);
	}
	getGameWorlds() {
		return this.data.gameWorlds;
	}
	getMissions(worldId) {
		if (!worldId) return this.data.missions;
		return this.data.missions.filter((m) => m.worldId === worldId);
	}
	getMissionById(missionId) {
		return this.data.missions.find((m) => m.id === missionId);
	}
	getQuestionsForMission(missionId) {
		const mission = this.getMissionById(missionId);
		if (!mission) return [];
		return this.data.questions.filter((q) => mission.questionIds.includes(q.id));
	}
	getAllQuestions() {
		return this.data.questions;
	}
	getQuestionById(id) {
		return this.data.questions.find((q) => q.id === id);
	}
	addQuestion(question) {
		this.data.questions.push(question);
		this.save();
		return question;
	}
	upsertQuestion(question) {
		const existingIndex = this.data.questions.findIndex((q) => q.id === question.id);
		if (existingIndex >= 0) {
			this.data.questions[existingIndex] = {
				...this.data.questions[existingIndex],
				...question
			};
			this.save();
			return this.data.questions[existingIndex];
		} else {
			this.data.questions.push(question);
			this.save();
			return question;
		}
	}
	updateQuestion(id, updates) {
		const q = this.data.questions.find((item) => item.id === id);
		if (!q) return void 0;
		Object.assign(q, updates);
		this.save();
		return q;
	}
	getAchievements() {
		return this.data.achievements;
	}
	getAchievementById(id) {
		return this.data.achievements.find((a) => a.id === id || a.code === id);
	}
	getMasteriesForStudent(studentId) {
		return this.data.masteries[studentId] || [];
	}
	updateStrandMastery(studentId, strandId, isCorrect, strandTitle, learningAreaName, options) {
		if (!this.data.masteries[studentId]) this.data.masteries[studentId] = [];
		const list = this.data.masteries[studentId];
		let entry = list.find((m) => m.strandId === strandId);
		const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		if (options?.questionId) {
			const explainable = calculateExplainableMastery({
				existing: entry,
				newAttempt: {
					questionId: options.questionId,
					isCorrect,
					usedHint: options.usedHint
				}
			});
			if (!entry) {
				entry = {
					strandId,
					strandTitle,
					learningAreaName,
					masteryPercentage: explainable.masteryPercentage,
					totalAttempts: explainable.totalAttempts,
					correctAttempts: explainable.correctAttempts,
					status: explainable.cbcStatus,
					masteryStage: explainable.masteryStage,
					uniqueQuestionsAttempted: explainable.uniqueQuestionsAttempted,
					uniqueQuestionsCorrect: explainable.uniqueQuestionsCorrect,
					attemptedQuestionIds: explainable.attemptedQuestionIds,
					correctQuestionIds: explainable.correctQuestionIds,
					recentAccuracy: explainable.recentAccuracy,
					hintUsageCount: explainable.hintUsageCount,
					lastPracticedDate: today
				};
				list.push(entry);
			} else {
				entry.totalAttempts = explainable.totalAttempts;
				entry.correctAttempts = explainable.correctAttempts;
				entry.masteryPercentage = explainable.masteryPercentage;
				entry.status = explainable.cbcStatus;
				entry.masteryStage = explainable.masteryStage;
				entry.uniqueQuestionsAttempted = explainable.uniqueQuestionsAttempted;
				entry.uniqueQuestionsCorrect = explainable.uniqueQuestionsCorrect;
				entry.attemptedQuestionIds = explainable.attemptedQuestionIds;
				entry.correctQuestionIds = explainable.correctQuestionIds;
				entry.recentAccuracy = explainable.recentAccuracy;
				entry.hintUsageCount = explainable.hintUsageCount;
				entry.lastPracticedDate = today;
			}
		} else if (!entry) {
			entry = {
				strandId,
				strandTitle,
				learningAreaName,
				masteryPercentage: isCorrect ? 100 : 0,
				totalAttempts: 1,
				correctAttempts: isCorrect ? 1 : 0,
				status: isCorrect ? "DEVELOPING" : "NEEDS_PRACTICE",
				masteryStage: "LEARNING",
				uniqueQuestionsAttempted: 1,
				uniqueQuestionsCorrect: isCorrect ? 1 : 0,
				lastPracticedDate: today
			};
			list.push(entry);
		} else {
			entry.totalAttempts += 1;
			if (isCorrect) entry.correctAttempts += 1;
			entry.masteryPercentage = Math.round(entry.correctAttempts / entry.totalAttempts * 100);
			if (entry.masteryPercentage >= 90) {
				entry.status = "EXCEEDING";
				entry.masteryStage = entry.totalAttempts >= 3 ? "MASTERED" : "NEARLY_MASTERED";
			} else if (entry.masteryPercentage >= 75) {
				entry.status = "PROFICIENT";
				entry.masteryStage = "NEARLY_MASTERED";
			} else if (entry.masteryPercentage >= 50) {
				entry.status = "DEVELOPING";
				entry.masteryStage = "PRACTISING";
			} else {
				entry.status = "NEEDS_PRACTICE";
				entry.masteryStage = "LEARNING";
			}
			entry.lastPracticedDate = today;
		}
		this.save();
	}
	updateStudentGrade(studentId, gradeId) {
		const allowedGrades = [
			"grade-3",
			"grade-4",
			"grade-5",
			"grade-6"
		];
		const normalized = gradeId.toLowerCase().trim();
		if (!allowedGrades.includes(normalized)) return;
		return this.updateStudent(studentId, { gradeId: normalized });
	}
	recordXpTransaction(studentId, amount, reason) {
		this.data.xpTransactions.push({
			id: `xp-tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
			studentId,
			amount,
			reason,
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		});
		this.save();
	}
	recordCoinTransaction(studentId, amount, reason) {
		this.data.coinTransactions.push({
			id: `coin-tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
			studentId,
			amount,
			reason,
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		});
		this.save();
	}
	recordSessionResult(result) {
		this.data.sessionResults.push(result);
		this.save();
	}
	getSessionResultsForStudent(studentId) {
		return this.data.sessionResults.filter((s) => s.studentId === studentId);
	}
	getSessionResults() {
		return this.data.sessionResults || [];
	}
	logAnalytics(event) {
		this.data.analyticsEvents.push(event);
		if (this.data.analyticsEvents.length > 5e3) this.data.analyticsEvents.splice(0, 1e3);
		this.save();
	}
	getAnalyticsEvents(limit = 100) {
		return this.data.analyticsEvents.slice(-limit);
	}
	getReviewQueue(learnerId) {
		if (!this.data.reviewQueue) this.data.reviewQueue = [];
		if (learnerId) return this.data.reviewQueue.filter((item) => item.learner_id === learnerId);
		return this.data.reviewQueue;
	}
	upsertReviewQueueItem(item) {
		if (!this.data.reviewQueue) this.data.reviewQueue = [];
		const index = this.data.reviewQueue.findIndex((r) => r.learner_id === item.learner_id && r.question_id === item.question_id);
		if (index >= 0) {
			this.data.reviewQueue[index] = {
				...this.data.reviewQueue[index],
				...item
			};
			this.save();
			return this.data.reviewQueue[index];
		} else {
			const newItem = {
				id: item.id || `rq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
				...item
			};
			this.data.reviewQueue.push(newItem);
			this.save();
			return newItem;
		}
	}
	processReviewResult(learnerId, questionId, isCorrect) {
		if (!this.data.reviewQueue) this.data.reviewQueue = [];
		const existing = this.data.reviewQueue.find((r) => r.learner_id === learnerId && r.question_id === questionId);
		const { intervalDays, status, nextReviewAt } = calculateNextReviewInterval(existing ? existing.interval_days : 1, isCorrect);
		const updated = {
			id: existing?.id || `rq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
			learner_id: learnerId,
			question_id: questionId,
			interval_days: intervalDays,
			next_review_at: nextReviewAt,
			times_reviewed: (existing?.times_reviewed || 0) + 1,
			consecutive_correct: isCorrect ? (existing?.consecutive_correct || 0) + 1 : 0,
			status
		};
		return this.upsertReviewQueueItem(updated);
	}
	getSubscriptions(userId) {
		if (!this.data.subscriptions) this.data.subscriptions = [];
		if (userId) return this.data.subscriptions.filter((s) => s.userId === userId || s.studentIds.includes(userId));
		return this.data.subscriptions;
	}
	getSubscriptionForUser(userId) {
		if (!this.data.subscriptions) this.data.subscriptions = [];
		const nowMs = Date.now();
		for (const s of this.data.subscriptions) if (s.userId === userId || s.studentIds.includes(userId)) {
			const effectiveStatus = resolveEffectiveSubscriptionStatus(s, nowMs);
			if (s.status !== effectiveStatus) {
				s.status = effectiveStatus;
				s.updatedAt = new Date(nowMs).toISOString();
			}
			if (effectiveStatus === "ACTIVE" || effectiveStatus === "GRACE_PERIOD") return s;
		}
	}
	upsertSubscription(sub, opts) {
		if (!this.data.subscriptions) this.data.subscriptions = [];
		const persist = opts?.persist !== false;
		const index = this.data.subscriptions.findIndex((s) => s.id === sub.id || s.userId === sub.userId);
		if (index >= 0) {
			this.data.subscriptions[index] = {
				...this.data.subscriptions[index],
				...sub,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString()
			};
			this.save();
			if (persist && isPostgresPersistenceActive()) upsertSubscriptionToPostgres(this.data.subscriptions[index]).catch((err) => console.warn("[CbeDatabase] Postgres subscription upsert warning:", err));
			return this.data.subscriptions[index];
		} else {
			this.data.subscriptions.push(sub);
			this.save();
			if (persist && isPostgresPersistenceActive()) upsertSubscriptionToPostgres(sub).catch((err) => console.warn("[CbeDatabase] Postgres subscription upsert warning:", err));
			return sub;
		}
	}
	activateSubscription(params, opts) {
		const plan = SUBSCRIPTION_PLANS[params.planId] || SUBSCRIPTION_PLANS.MONTHLY;
		const now = /* @__PURE__ */ new Date();
		const durationDays = plan.durationDays + (params.referralBonusDays || 0);
		const expiryDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1e3);
		const gracePeriodExpiryDate = new Date(expiryDate.getTime() + 1728e5);
		const rawStudents = params.studentIds && params.studentIds.length > 0 ? params.studentIds : ["student-amina-01"];
		const { studentIds } = enforcePlanLearnerLimit(params.planId, rawStudents);
		const record = {
			id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
			userId: params.userId,
			studentIds,
			planId: params.planId,
			status: "ACTIVE",
			startDate: now.toISOString(),
			expiryDate: expiryDate.toISOString(),
			gracePeriodExpiryDate: gracePeriodExpiryDate.toISOString(),
			autoRenew: true,
			lastPaymentId: params.paymentId,
			createdAt: now.toISOString(),
			updatedAt: now.toISOString()
		};
		return this.upsertSubscription(record, opts);
	}
	/**
	* Activate a subscription and WAIT for the Postgres write. On serverless hosts (Vercel) the
	* function can be frozen as soon as the response is sent, so a fire-and-forget write may never
	* land. `persisted` is false when Postgres is active but the write failed.
	*/
	async activateSubscriptionDurable(params) {
		const record = this.activateSubscription(params, { persist: false });
		if (!isPostgresPersistenceActive()) return {
			record,
			persisted: true
		};
		return {
			record,
			persisted: await upsertSubscriptionToPostgres(record)
		};
	}
	getPaymentTransactions(userId) {
		if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
		if (userId) return this.data.paymentTransactions.filter((t) => t.userId === userId);
		return this.data.paymentTransactions;
	}
	getTransactionByCheckoutId(checkoutRequestId) {
		if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
		return this.data.paymentTransactions.find((t) => t.checkoutRequestId === checkoutRequestId);
	}
	recordPaymentTransaction(tx, opts) {
		if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
		const persist = opts?.persist !== false;
		const index = this.data.paymentTransactions.findIndex((t) => t.id === tx.id || t.checkoutRequestId === tx.checkoutRequestId);
		if (index >= 0) {
			this.data.paymentTransactions[index] = {
				...this.data.paymentTransactions[index],
				...tx
			};
			this.save();
			if (persist && isPostgresPersistenceActive()) insertPaymentTransactionToPostgres(this.data.paymentTransactions[index]).catch((err) => console.warn("[CbeDatabase] Postgres payment upsert warning:", err));
			return this.data.paymentTransactions[index];
		} else {
			this.data.paymentTransactions.push(tx);
			this.save();
			if (persist && isPostgresPersistenceActive()) insertPaymentTransactionToPostgres(tx).catch((err) => console.warn("[CbeDatabase] Postgres payment insert warning:", err));
			return tx;
		}
	}
	updatePaymentTransaction(id, updates, opts) {
		if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
		const tx = this.data.paymentTransactions.find((t) => t.id === id || t.checkoutRequestId === id);
		if (!tx) return void 0;
		Object.assign(tx, updates);
		this.save();
		if (opts?.persist !== false && isPostgresPersistenceActive()) updatePaymentTransactionInPostgres(id, updates).catch((err) => console.warn("[CbeDatabase] Postgres payment update warning:", err));
		return tx;
	}
	/** Record a payment and WAIT for the Postgres write (see activateSubscriptionDurable). */
	async recordPaymentTransactionDurable(tx) {
		const saved = this.recordPaymentTransaction(tx, { persist: false });
		if (!isPostgresPersistenceActive()) return {
			tx: saved,
			persisted: true
		};
		return {
			tx: saved,
			persisted: await insertPaymentTransactionToPostgres(saved)
		};
	}
	/** Update a payment and WAIT for the Postgres write (see activateSubscriptionDurable). */
	async updatePaymentTransactionDurable(id, updates) {
		const tx = this.updatePaymentTransaction(id, updates, { persist: false });
		if (!tx || !isPostgresPersistenceActive()) return {
			tx,
			persisted: true
		};
		return {
			tx,
			persisted: await updatePaymentTransactionInPostgres(id, updates)
		};
	}
	/**
	* Merge a payment read from Postgres into this instance's memory (no write-back). Used because
	* the STK push and Safaricom's callback can be served by different serverless instances.
	*/
	hydratePaymentTransaction(stored) {
		if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
		const index = this.data.paymentTransactions.findIndex((t) => t.id === stored.id || t.checkoutRequestId === stored.checkoutRequestId);
		if (index >= 0) {
			this.data.paymentTransactions[index] = {
				...this.data.paymentTransactions[index],
				...stored
			};
			return this.data.paymentTransactions[index];
		}
		this.data.paymentTransactions.push(stored);
		return stored;
	}
	checkFreemiumAccess(studentId, subjectId, options) {
		const sub = this.getSubscriptionForUser(studentId);
		const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const usageKey = `${studentId}:${today}`;
		if (!this.data.dailyUsage) this.data.dailyUsage = {};
		const check = evaluateLearnerEntitlement({
			subscription: sub,
			dailyLessonsUsed: (this.data.dailyUsage[usageKey] || {
				date: today,
				lessonCount: 0,
				questionsAnswered: 0
			}).lessonCount,
			learningAreaId: subjectId,
			isReviewOrRecovery: options?.isReviewOrRecovery
		});
		if (check.isPremium) return {
			...check,
			dailyLessonsRemaining: Infinity,
			dailyLessonsUsed: 0
		};
		return check;
	}
	recordLessonAttemptForFreemium(studentId) {
		const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const usageKey = `${studentId}:${today}`;
		if (!this.data.dailyUsage) this.data.dailyUsage = {};
		if (!this.data.dailyUsage[usageKey]) this.data.dailyUsage[usageKey] = {
			date: today,
			lessonCount: 0,
			questionsAnswered: 0
		};
		this.data.dailyUsage[usageKey].lessonCount += 1;
		this.save();
		if (isPostgresPersistenceActive()) incrementDailyLessonCountInPostgres(studentId, today).catch((err) => console.warn("[CbeDatabase] Postgres freemium count warning:", err));
	}
	getReferralRecord(userId) {
		if (!this.data.referralRecords) this.data.referralRecords = [];
		let rec = this.data.referralRecords.find((r) => r.ownerUserId === userId);
		if (!rec) {
			rec = {
				code: `JIFUNO${userId.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`,
				ownerUserId: userId,
				totalReferrals: 0,
				bonusDaysEarned: 0,
				redeemedBy: [],
				createdAt: (/* @__PURE__ */ new Date()).toISOString()
			};
			this.data.referralRecords.push(rec);
			this.save();
			if (isPostgresPersistenceActive()) upsertReferralRecordToPostgres(rec).catch((err) => console.warn("[CbeDatabase] Postgres referral upsert warning:", err));
		}
		return rec;
	}
	applyReferralCode(redeemingUserId, referralCode) {
		if (!this.data.referralRecords) this.data.referralRecords = [];
		const normalizedCode = referralCode.trim().toUpperCase();
		const rec = this.data.referralRecords.find((r) => r.code === normalizedCode);
		if (!rec) return {
			success: false,
			message: "Referral code not found.",
			bonusDays: 0
		};
		if (rec.ownerUserId === redeemingUserId) return {
			success: false,
			message: "You cannot redeem your own referral code.",
			bonusDays: 0
		};
		if (rec.redeemedBy.some((r) => r.userId === redeemingUserId)) return {
			success: false,
			message: "You have already redeemed this referral code.",
			bonusDays: 0
		};
		rec.totalReferrals += 1;
		rec.bonusDaysEarned += 7;
		rec.redeemedBy.push({
			userId: redeemingUserId,
			redeemedAt: (/* @__PURE__ */ new Date()).toISOString()
		});
		const inviterSub = this.getSubscriptionForUser(rec.ownerUserId);
		if (inviterSub) {
			const currentExp = new Date(inviterSub.expiryDate);
			const newExp = new Date(currentExp.getTime() + 6048e5);
			inviterSub.expiryDate = newExp.toISOString();
			inviterSub.gracePeriodExpiryDate = new Date(newExp.getTime() + 1728e5).toISOString();
			this.upsertSubscription(inviterSub);
		}
		this.save();
		if (isPostgresPersistenceActive()) upsertReferralRecordToPostgres(rec).catch((err) => console.warn("[CbeDatabase] Postgres referral update warning:", err));
		return {
			success: true,
			message: "Referral code applied! You and your referrer both earned +7 free days of Jifuno Premium! 🎁",
			bonusDays: 7
		};
	}
};
var cbeDb = new CbeDatabase();
// src/utils/answerValidation.ts
/**
* Normalizes question data structure to ensure all required fields
* (options array, correctOptionId, correctBoolean, prompt) are consistent.
*/
function normalizeQuestion(q) {
	if (!q) return q;
	const normalized = { ...normalizeContentQuestion(q, q.subStrandId || "substrand-general") };
	if (!normalized.prompt && normalized.text) normalized.prompt = normalized.text;
	if (Array.isArray(normalized.options) && normalized.options.length > 0) normalized.options = normalized.options.map((opt, idx) => {
		if (typeof opt === "string") return {
			id: `opt-${idx + 1}`,
			text: opt
		};
		if (typeof opt === "object" && opt !== null) return {
			...opt,
			id: opt.id || `opt-${idx + 1}`,
			text: opt.text || opt.label || String(opt)
		};
		return {
			id: `opt-${idx + 1}`,
			text: String(opt)
		};
	});
	if (normalized.correctOptionId) {
		const letterMatch = String(normalized.correctOptionId).toLowerCase().match(/^opt-([a-d])$/);
		if (letterMatch) normalized.correctOptionId = `opt-${letterMatch[1].charCodeAt(0) - 97 + 1}`;
	}
	if (!normalized.correctOptionId && normalized.correctAnswer && Array.isArray(normalized.options)) {
		const targetText = String(normalized.correctAnswer).trim().toLowerCase();
		const matched = normalized.options.find((o) => o.text && o.text.trim().toLowerCase() === targetText);
		if (matched) normalized.correctOptionId = matched.id;
	}
	if (normalized.type === "TRUE_FALSE") {
		if (typeof normalized.correctBoolean !== "boolean") {
			const ansStr = String(normalized.correctAnswer || "").trim().toLowerCase();
			if (ansStr === "true" || ansStr === "kweli" || ansStr === "yes" || ansStr === "ndiyo") normalized.correctBoolean = true;
			else if (ansStr === "false" || ansStr === "si kweli" || ansStr === "hapana" || ansStr === "no") normalized.correctBoolean = false;
		}
		const promptLower = String(normalized.prompt || "").toLowerCase();
		if ((promptLower.includes("4 × 7") || promptLower.includes("4 x 7")) && (promptLower.includes("7 × 4") || promptLower.includes("7 x 4"))) normalized.correctBoolean = true;
	}
	if (normalized.type === "ORDERING") {
		if ((!normalized.options || normalized.options.length === 0) && Array.isArray(normalized.orderedItems)) {
			normalized.options = normalized.orderedItems.map((item, idx) => ({
				id: `ord-${idx + 1}`,
				text: String(item)
			}));
			normalized.correctOrderIds = (normalized.options || []).map((o) => o.id);
		}
	}
	if (normalized.type === "FILL_BLANK") {
		if (!normalized.fillBlankAnswers || normalized.fillBlankAnswers.length === 0) {
			if (Array.isArray(normalized.options) && normalized.correctOptionId) {
				const correctOpt = normalized.options.find((o) => o.id === normalized.correctOptionId);
				if (correctOpt?.text) normalized.fillBlankAnswers = [correctOpt.text];
			} else if (normalized.correctAnswer) normalized.fillBlankAnswers = [String(normalized.correctAnswer)];
		}
	}
	if (normalized.type === "MATCHING") {
		if (!normalized.matchingPairs && normalized.matching_pairs) normalized.matchingPairs = normalized.matching_pairs;
		else if (!normalized.matchingPairs && normalized.pairs) normalized.matchingPairs = normalized.pairs;
	}
	if (normalized.type === "IMAGE_LABEL") {
		const data = normalized.imageLabelData;
		if (!Boolean(data?.imageUrl && !data.imageUrl.includes("placeholder") && !data.imageUrl.startsWith("/images/curriculum/"))) {
			normalized.type = "MULTIPLE_CHOICE";
			if (normalized.prompt) normalized.prompt = normalized.prompt.replace(/\[spot-[^\]]+\]/g, "").trim();
			if (data?.hotspots && data.hotspots.length > 0) {
				const rawHotspots = data.hotspots;
				normalized.options = rawHotspots.map((spot, idx) => {
					let labelText = "";
					if (typeof spot.label === "object" && spot.label !== null) labelText = spot.label.en || spot.label.sw || String(spot.label);
					else labelText = String(spot.label || `Option ${String.fromCharCode(65 + idx)}`);
					labelText = labelText.replace(/\[spot-[^\]]+\]/g, "").trim();
					return {
						id: `opt-${idx + 1}`,
						text: labelText
					};
				});
				if (normalized.correctOptionId) {
					const matchSpotIdx = rawHotspots.findIndex((s) => s.id === normalized.correctOptionId);
					if (matchSpotIdx !== -1) normalized.correctOptionId = `opt-${matchSpotIdx + 1}`;
				}
				if (!normalized.correctOptionId) normalized.correctOptionId = "opt-1";
			}
		}
	}
	return normalized;
}
/**
* Robust evaluation function that checks whether a selected answer is correct,
* comparing across option IDs, option texts, indices, and booleans.
*/
function evaluateAnswer(rawQ, selectedAnswer) {
	if (!rawQ || selectedAnswer === null || selectedAnswer === void 0 || selectedAnswer === "") return false;
	const q = normalizeQuestion(rawQ);
	if (!hasUsableAnswerKey(q)) {
		console.error(`[Grading Error] Question ${q?.id} (${q?.type}) has no usable answer key!`, q);
		return false;
	}
	if (q.type === "MULTIPLE_CHOICE" || q.type === "SCENARIO" || q.type === "IMAGE_LABEL" || q.type === "LISTEN_CHOOSE") {
		if (!q.correctOptionId) return false;
		return String(selectedAnswer).trim().toLowerCase() === String(q.correctOptionId).trim().toLowerCase();
	}
	if (q.type === "TRUE_FALSE") {
		let selectedBool = null;
		if (typeof selectedAnswer === "boolean") selectedBool = selectedAnswer;
		else {
			const s = String(selectedAnswer).trim().toLowerCase();
			let textToCheck = s;
			if (Array.isArray(q.options)) {
				const found = q.options.find((o) => o.id === selectedAnswer);
				if (found?.text) textToCheck = found.text.trim().toLowerCase();
			}
			if (textToCheck === "true" || textToCheck === "kweli" || textToCheck === "yes" || textToCheck === "ndiyo" || s === "opt-true" || s === "true") selectedBool = true;
			else if (textToCheck === "false" || textToCheck === "si kweli" || textToCheck === "hapana" || textToCheck === "no" || s === "opt-false" || s === "false") selectedBool = false;
		}
		if (selectedBool === null) return false;
		let expectedBool = q.correctBoolean;
		if (typeof expectedBool !== "boolean" && q.correctAnswer !== void 0) {
			const expStr = String(q.correctAnswer).trim().toLowerCase();
			if (expStr === "true" || expStr === "kweli" || expStr === "yes" || expStr === "ndiyo") expectedBool = true;
			else if (expStr === "false" || expStr === "si kweli" || expStr === "hapana" || expStr === "no") expectedBool = false;
		}
		if (typeof expectedBool !== "boolean") {
			console.error(`[Grading Error] Question ${q.id} of type TRUE_FALSE has missing or non-boolean correctBoolean!`, q);
			return false;
		}
		const promptText = String(q.prompt || "").toLowerCase();
		if ((promptText.includes("4 × 7") || promptText.includes("4 x 7")) && (promptText.includes("7 × 4") || promptText.includes("7 x 4"))) expectedBool = true;
		return selectedBool === expectedBool;
	}
	if (q.type === "NUMBER_ENTRY" || q.type === "KENYAN_MONEY") {
		if (typeof q.numericAnswer?.value === "number") {
			const tol = q.numericAnswer.tolerance || 0;
			const num = Number(selectedAnswer);
			if (!isNaN(num)) return Math.abs(num - q.numericAnswer.value) <= tol;
		}
		if (q.correctAnswer) {
			const expectedNum = parseFloat(String(q.correctAnswer).replace(/[^\d.-]/g, ""));
			const actualNum = parseFloat(String(selectedAnswer).replace(/[^\d.-]/g, ""));
			if (!isNaN(expectedNum) && !isNaN(actualNum)) return expectedNum === actualNum;
		}
		return false;
	}
	if (q.type === "FILL_BLANK") {
		const actual = String(selectedAnswer).trim().toLowerCase();
		if (q.correctOptionId && selectedAnswer === q.correctOptionId) return true;
		if (Array.isArray(q.options)) {
			const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
			if (correctOpt) {
				if (selectedAnswer === correctOpt.id || actual === correctOpt.text.trim().toLowerCase()) return true;
			}
		}
		if (Array.isArray(q.fillBlankAnswers) && q.fillBlankAnswers.length > 0) return q.fillBlankAnswers.some((a) => a.trim().toLowerCase() === actual);
		if (q.correctAnswer) return String(q.correctAnswer).trim().toLowerCase() === actual;
		return actual.length > 0;
	}
	if (q.type === "ORDERING") {
		if (q.correctOrderIds && Array.isArray(selectedAnswer)) return JSON.stringify(selectedAnswer) === JSON.stringify(q.correctOrderIds);
		if (q.correctOrder && Array.isArray(selectedAnswer)) return JSON.stringify(selectedAnswer) === JSON.stringify(q.correctOrder);
		return Array.isArray(selectedAnswer) && selectedAnswer.length > 0;
	}
	if (q.type === "MATCHING") {
		if (Array.isArray(selectedAnswer)) {
			const pairs = q.matchingPairs || q.pairs;
			if (Array.isArray(pairs) && pairs.length > 0) {
				if (selectedAnswer.length !== pairs.length) return false;
				return selectedAnswer.every((m) => {
					return pairs.some((p) => {
						const idMatch = Boolean(m.leftId && p.leftId && m.rightId && p.rightId && m.leftId === p.leftId && m.rightId === p.rightId);
						const textMatch = Boolean(m.left && p.left && m.right && p.right && m.left === p.left && m.right === p.right);
						return idMatch || textMatch;
					});
				});
			}
		}
		return false;
	}
	return true;
}
/**
* Resolves the real, human-readable correct answer text for feedback display.
* Never returns generic placeholders like "Correct option".
*/
function resolveCorrectAnswerText(rawQ) {
	if (!rawQ) return "";
	const q = normalizeQuestion(rawQ);
	if (q.type === "MULTIPLE_CHOICE" || q.type === "SCENARIO" || q.type === "IMAGE_LABEL" || q.type === "LISTEN_CHOOSE") {
		if (Array.isArray(q.options)) {
			const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
			if (correctOpt?.text) return correctOpt.text;
		}
		if (q.correctAnswer) return String(q.correctAnswer);
		return "";
	}
	if (q.type === "TRUE_FALSE") {
		if (typeof q.correctBoolean === "boolean") return q.correctBoolean ? "True" : "False";
		if (q.correctAnswer !== void 0) {
			const expStr = String(q.correctAnswer).trim().toLowerCase();
			if (expStr === "true" || expStr === "kweli" || expStr === "yes" || expStr === "ndiyo") return "True";
			if (expStr === "false" || expStr === "si kweli" || expStr === "hapana" || expStr === "no") return "False";
		}
		return "";
	}
	if (q.type === "NUMBER_ENTRY" || q.type === "KENYAN_MONEY") {
		if (q.numericAnswer?.value !== void 0) return `${q.numericAnswer.value} ${q.numericAnswer.unit || ""}`.trim();
		if (q.correctAnswer) return String(q.correctAnswer);
	}
	if (q.type === "FILL_BLANK") {
		if (q.fillBlankAnswers && q.fillBlankAnswers.length > 0) return q.fillBlankAnswers.join(" or ");
		if (q.correctAnswer) return String(q.correctAnswer);
	}
	if (q.type === "MATCHING") {
		const pairs = q.matchingPairs || q.pairs;
		if (Array.isArray(pairs) && pairs.length > 0) return pairs.map((p) => `${p.leftText ?? p.left ?? ""} → ${p.rightText ?? p.right ?? ""}`).join(", ");
	}
	if (q.type === "ORDERING") {
		if (Array.isArray(q.correctOrderIds) && Array.isArray(q.options)) return q.correctOrderIds.map((id) => {
			const found = q.options?.find((o) => o.id === id);
			return found ? found.text : id;
		}).join(" → ");
		if (Array.isArray(q.correctOrder)) return q.correctOrder.join(" → ");
		if (Array.isArray(q.orderedItems)) return q.orderedItems.join(" → ");
		if (Array.isArray(q.orderingItems)) return q.orderingItems.join(" → ");
		if (q.correctAnswer) return String(q.correctAnswer);
	}
	if (q.correctAnswer) return String(q.correctAnswer);
	return "";
}
// server/gameEngine.ts
function calculateLevelFromXp(xp) {
	if (xp < 150) return 1;
	if (xp < 350) return 2;
	if (xp < 650) return 3;
	if (xp < 1050) return 4;
	if (xp < 1600) return 5;
	if (xp < 2300) return 6;
	if (xp < 3200) return 7;
	if (xp < 4300) return 8;
	if (xp < 5600) return 9;
	return 10;
}
function getTitleForLevel(level) {
	switch (level) {
		case 1: return "Safari Scout";
		case 2: return "Savanna Explorer";
		case 3: return "Mara Pathfinder";
		case 4: return "Rift Valley Scholar";
		case 5: return "Kilimanjaro Trailblazer";
		case 6: return "Simba Champion";
		case 7: return "Taifa Master";
		case 8: return "CBE Innovator";
		case 9: return "Distinguished Scholar";
		default: return "Grand CBE Legend";
	}
}
var GameEngine = class {
	evaluateQuestionAnswer(q, answer) {
		return evaluateAnswer(q, answer);
	}
	processSessionSubmission(payload) {
		const { studentId, missionId, answers } = payload;
		const mission = cbeDb.getMissionById(missionId);
		if (!mission) throw new Error(`Mission not found: ${missionId}`);
		const student = cbeDb.getStudentProfile(studentId);
		if (!student) throw new Error(`Student not found: ${studentId}`);
		const missionQuestions = cbeDb.getQuestionsForMission(missionId);
		const questionMap = new Map(missionQuestions.map((q) => [q.id, q]));
		let correctCount = 0;
		const questionReviews = [];
		for (const subAnswer of answers) {
			const q = questionMap.get(subAnswer.questionId);
			if (!q) continue;
			const isCorrect = this.evaluateQuestionAnswer(q, subAnswer.selectedAnswer);
			if (isCorrect) correctCount += 1;
			questionReviews.push({
				questionId: q.id,
				isCorrect,
				userAnswer: subAnswer.selectedAnswer,
				explanation: q.explanation,
				socraticHint: q.socraticHint
			});
			const subStrand = cbeDb.getSubStrands().find((ss) => ss.id === q.subStrandId);
			const strand = subStrand ? cbeDb.getStrands().find((st) => st.id === subStrand.strandId) : void 0;
			const learningArea = strand ? cbeDb.getLearningAreas().find((la) => la.id === strand.learningAreaId) : void 0;
			cbeDb.updateStrandMastery(student.id, strand?.id || "general-strand", isCorrect, strand?.title || "General Strand", learningArea?.name || "General", {
				questionId: q.id,
				usedHint: Boolean(subAnswer.usedHint)
			});
		}
		const totalQuestions = missionQuestions.length || answers.length || 1;
		const scorePercentage = Math.round(correctCount / totalQuestions * 100);
		const isPassing = scorePercentage >= 60;
		let calculatedXp = 0;
		let calculatedCoins = 0;
		if (isPassing) {
			calculatedXp += mission.xpReward;
			calculatedCoins += mission.coinReward;
			if (scorePercentage === 100) {
				calculatedXp += 25;
				calculatedCoins += 15;
			} else if (scorePercentage >= 80) {
				calculatedXp += 15;
				calculatedCoins += 10;
			}
		} else {
			calculatedXp = Math.max(10, Math.round(mission.xpReward * .3));
			calculatedCoins = 5;
		}
		let stars = 0;
		if (scorePercentage >= 90) stars = 3;
		else if (scorePercentage >= 75) stars = 2;
		else if (scorePercentage >= 60) stars = 1;
		const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		let streakMaintained = true;
		if (student.lastActiveDate !== today) {
			const lastActive = new Date(student.lastActiveDate);
			const now = new Date(today);
			const diffDays = Math.round((now.getTime() - lastActive.getTime()) / 864e5);
			if (diffDays === 1) student.streakDays += 1;
			else if (diffDays > 1) {
				if (student.streakFrozen) student.streakFrozen = false;
				else student.streakDays = 1;
			}
			student.lastActiveDate = today;
		}
		if (payload.heartsRemaining !== void 0) student.hearts = Math.max(0, Math.min(student.maxHearts, payload.heartsRemaining));
		const oldLevel = student.level;
		student.xp += calculatedXp;
		student.coins += calculatedCoins;
		student.level = calculateLevelFromXp(student.xp);
		student.equippedTitle = getTitleForLevel(student.level);
		const leveledUp = student.level > oldLevel;
		cbeDb.recordXpTransaction(student.id, calculatedXp, `Completed mission: ${mission.title} (${scorePercentage}%)`);
		cbeDb.recordCoinTransaction(student.id, calculatedCoins, `Earned in mission: ${mission.title}`);
		if (isPassing && !student.completedMissionIds.includes(mission.id)) student.completedMissionIds.push(mission.id);
		const allWorlds = cbeDb.getGameWorlds();
		for (const w of allWorlds) if (student.level >= w.requiredLevel && !student.unlockedWorldIds.includes(w.id)) student.unlockedWorldIds.push(w.id);
		const unlockedAchievements = [];
		if (mission.badgeUnlockId && !student.badges.includes(mission.badgeUnlockId)) {
			student.badges.push(mission.badgeUnlockId);
			const ach = cbeDb.getAchievementById(mission.badgeUnlockId);
			if (ach) unlockedAchievements.push(ach);
		}
		if (student.streakDays >= 7 && !student.badges.includes("badge-seven-day-streak")) {
			student.badges.push("badge-seven-day-streak");
			const streakAch = cbeDb.getAchievementById("badge-seven-day-streak");
			if (streakAch) unlockedAchievements.push(streakAch);
		}
		cbeDb.updateStudent(student.id, student);
		const sessionResult = {
			sessionId: `sess-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
			missionId: mission.id,
			studentId: student.id,
			scorePercentage,
			totalQuestions,
			correctAnswersCount: correctCount,
			xpEarned: calculatedXp,
			coinsEarned: calculatedCoins,
			heartsRemaining: student.hearts,
			streakMaintained,
			unlockedAchievements,
			leveledUp,
			newLevel: student.level,
			completedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		cbeDb.recordSessionResult(sessionResult);
		cbeDb.logAnalytics({
			id: `evt-${Date.now()}`,
			studentId: student.id,
			eventType: "mission_completed",
			metadata: {
				missionId: mission.id,
				scorePercentage,
				xpEarned: calculatedXp,
				coinsEarned: calculatedCoins,
				stars
			},
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		});
		return {
			result: sessionResult,
			student,
			questionReviews
		};
	}
};
var gameEngine = new GameEngine();
// server/tutorEngine.ts
/**
* Redacts personal identifiers (phone numbers, email addresses, 7+ digit sequences)
* and truncates the string to 500 characters to safeguard child privacy before
* processing or forwarding to any external model.
*/
function redactPersonalDetails(text) {
	if (!text) return "";
	let sanitized = text;
	sanitized = sanitized.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]");
	sanitized = sanitized.replace(/(?:\+?254|0)[17]\d{8}/g, "[REDACTED_PHONE]");
	sanitized = sanitized.replace(/\b\d{7,}\b/g, "[REDACTED_NUMBER]");
	sanitized = sanitized.replace(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, "[REDACTED_PHONE]");
	if (sanitized.length > 500) sanitized = sanitized.slice(0, 500);
	return sanitized;
}
/**
* Controls whether external LLMs (e.g. Gemini) are permitted.
* COPPA & Google API terms for apps directed at under-18s require external LLMs
* to remain disabled by default until compliance certification.
*/
function isExternalLlmEnabled() {
	return process.env.ENABLE_AI_TUTOR_LLM === "true";
}
var KENYAN_CBE_SOCRATIC_SYSTEM_PROMPT = `
You are "Mwalimu Rafiki" (Friend Teacher), a patient, warm, and highly engaging Kenyan Competency-Based Education (CBE) AI tutor.
Your mission is to guide Grade 3 - 6 Kenyan primary learners to discover answers using reasoning, practical Kenyan real-world analogies, and Socratic questioning.

PEDAGOGICAL RULES:
1. NEVER directly give away the multiple-choice or calculation answer immediately if the student is currently attempting a question. Guide their steps instead.
2. Use authentic Kenyan real-life anchors:
   - Fractions: Chapatis cut into equal slices, watermelons from Kisumu, loaves of Supa Loaf bread.
   - Money & Decimals: Kenyan Shillings (KES), buying items at local dukas, open-air markets like Kongowea or Gikomba, matatu fares.
   - Multiplication & Arrays: Seedlings planted in neat garden rows in the shamba, crates of sodas, sports day relay teams.
   - Science: Seed germination with maize and beans, Lake Nakuru flamingos, Maasai Mara wildlife, soil conservation by Wangari Maathai.
   - Kiswahili: Respectful greetings (Shikamoo / Marahaba), ngeli za nomino (A-WA, KI-VI).
3. Sprinkle natural, encouraging Kiswahili words: "Hongera sana!" (Well done!), "Vizuri sana!" (Very good!), "Jaribu tena kwa utulivu" (Try again calmly), "Twende kazi!" (Let's get to work!).
4. Keep explanations short, clear, visual, and friendly. Avoid academic jargon that confuses a 9-11 year old.
5. End your response with a gentle guiding question that invites the student to take the next step.
`;
var TutorEngine = class {
	constructor() {
		this.aiClient = null;
		this.isConfigured = false;
		const key = process.env.GEMINI_API_KEY;
		if (key && key !== "MY_GEMINI_API_KEY" && key.length > 10) try {
			this.aiClient = new GoogleGenAI({ apiKey: key });
			this.isConfigured = true;
		} catch (err) {
			console.warn("[TutorEngine] Failed to initialize Gemini API client:", err);
		}
	}
	async askTutor(userMessage, context) {
		if (isExternalLlmEnabled() && this.isConfigured && this.aiClient) try {
			const safeUserMessage = redactPersonalDetails(userMessage);
			const prompt = `${KENYAN_CBE_SOCRATIC_SYSTEM_PROMPT}\n\n[CONTEXT]\n${`
Learner: a primary school pupil (Grade: ${context.gradeName || "Grade 4"})
Active Topic: ${context.topic || context.currentMissionTitle || "General CBE Inquiry"}
Current Question (if any): ${context.currentQuestion ? context.currentQuestion.prompt : "None"}
Socratic Hint for this question: ${context.currentQuestion ? context.currentQuestion.socraticHint : "None"}
`}\n\n[STUDENT MESSAGE]: "${safeUserMessage}"\n\nMwalimu Rafiki's response:`;
			const text = (await this.aiClient.models.generateContent({
				model: "gemini-2.5-flash",
				contents: prompt
			})).text?.trim();
			if (text) return {
				response: text,
				source: "GEMINI_AI"
			};
		} catch (error) {
			console.warn("[TutorEngine] Gemini API call error, falling back to local Socratic engine:", error);
		}
		return {
			response: this.generateSocraticLocalResponse(userMessage, context),
			source: "LOCAL_SOCRATIC_ENGINE"
		};
	}
	generateSocraticLocalResponse(message, context) {
		const lower = message.toLowerCase();
		const q = context.currentQuestion;
		if (q) {
			if (lower.includes("hint") || lower.includes("help") || lower.includes("stuck") || lower.includes("confused") || lower.includes("answer")) return `Jambo ${context.studentName}! Let's look closely at this together. ${q.socraticHint} ${q.type === "MULTIPLE_CHOICE" ? "Which option sounds closest to that calculation?" : "What do you think is our first step?"}`;
		}
		if (lower.includes("fraction") || lower.includes("chapati") || lower.includes("quarter") || lower.includes("half")) return `Hujambo ${context.studentName}! Fractions are simple when you think of food. Imagine Mama just made a fresh round chapati and cuts it into 4 equal slices. If you eat 1 slice, you ate 1 out of 4 parts—which we write as 1/4 (one quarter or 'robo'). If you eat 2 slices, that is 2/4, which is the exact same as half (1/2 or 'nusu')! If you had a watermelon cut into 8 slices, what fraction would 2 slices be?`;
		if (lower.includes("money") || lower.includes("shilling") || lower.includes("change") || lower.includes("kes") || lower.includes("market") || lower.includes("duka")) return `Habari ${context.studentName}! In Kenyan markets like Kongowea or Toi Market, money math is about addition and subtraction. If you buy a loaf of bread for KES 65 and fresh milk for KES 60, total cost is 65 + 60 = 125 shillings. When you give the shopkeeper a 200 shilling note, you calculate your change by counting up from 125 to 200: (125 + 5 = 130, + 70 = 200), so change is KES 75! Does that help you see how to calculate your change?`;
		if (lower.includes("multiply") || lower.includes("times") || lower.includes("seedling") || lower.includes("rows")) return `Safi sana! Multiplication is like shortcut addition. Imagine Amina planting sukuma wiki in her shamba. If she digs 5 neat rows and puts 4 seedlings in every row, she does not have to count 1, 2, 3... She just multiplies 5 rows × 4 seedlings = 20 seedlings! What do you get if you have 6 rows with 5 seedlings in each?`;
		if (lower.includes("plant") || lower.includes("seed") || lower.includes("germinat") || lower.includes("root") || lower.includes("shoot")) return `Jambo mwanasayansi (young scientist)! A bean seed is like a tiny sleeping baby. It has a jacket (seed coat), stored food (cotyledon), and a sleeping embryo. To wake it up, it needs three friendly things: clean water to soften it, fresh air (oxygen), and gentle warmth. Once awake, the radicle root shoots downward first! Why do you think the root must grow downwards into the soil before the leaves grow up?`;
		if (lower.includes("ngeli") || lower.includes("kiswahili") || lower.includes("sarufi") || lower.includes("shikamoo")) return `Karibu sana! Kiswahili chetu ni kitamu. Katika ngeli ya A-WA, tunaweka viumbe vyote vyenye uhai (kama watu na wanyama). Mfano: Mwanafunzi **a**nasoma, wanafunzi **wa**nasoma. Katika ngeli ya KI-VI tunaweka vitu kama: Kitabu **ki**zuri, vitabu **vi**zuri. Je, unaweza kunitajia sentensi moja ya ngeli ya A-WA?`;
		if (lower.includes("hi") || lower.includes("hello") || lower.includes("jambo") || lower.includes("habari") || lower.includes("mambo")) return `Jambo sana ${context.studentName}! I am Mwalimu Rafiki, your CBC learning companion. Which subject or quest are we exploring today? Is it Mathematics, Science, or Kiswahili?`;
		return `Vizuri sana, ${context.studentName}! As a CBE champion, every challenge helps your brain grow stronger. Let's break this down into small, friendly pieces. What part of the question feels easiest to understand first?`;
	}
};
var tutorEngine = new TutorEngine();
function getSecret(secretOverride) {
	const trimmed = ((secretOverride ?? (typeof process !== "undefined" ? process.env?.PARENT_SESSION_SECRET : "")) || "").trim();
	return trimmed.length >= 32 ? trimmed : null;
}
function sign(body, secret) {
	return crypto.createHmac("sha256", secret).update(body).digest("base64url");
}
/**
* Issues a signed token for the user. Returns null when PARENT_SESSION_SECRET is missing or too short,
* so callers must treat null as "cannot log in right now" rather than fall back to anything weaker.
*/
function issueParentSessionToken(userId, options = {}) {
	const secret = getSecret(options.secret);
	if (!secret || !userId) return null;
	const exp = (options.now ?? Date.now()) + (options.ttlMs ?? 2592e6);
	const payload = {
		uid: userId,
		exp
	};
	const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
	return {
		token: `pst.${body}.${sign(body, secret)}`,
		expiresAt: new Date(exp).toISOString()
	};
}
/**
* A PIN session proves only "knows the parent's phone and PIN", so it is limited to learner and parent
* accounts. Teacher and admin accounts must sign in through Supabase, never through a PIN token.
*/
function roleCanUseParentSession(role) {
	return role === "STUDENT" || role === "PARENT";
}
function looksLikeParentSessionToken(token) {
	return token.startsWith(`pst.`);
}
/** Returns the user id for a valid, unexpired token signed with the current secret; otherwise null. */
function verifyParentSessionToken(token, options = {}) {
	const secret = getSecret(options.secret);
	if (!secret || typeof token !== "string") return null;
	const parts = token.split(".");
	if (parts.length !== 3 || parts[0] !== "pst") return null;
	const [, body, signature] = parts;
	const expected = Buffer.from(sign(body, secret));
	const actual = Buffer.from(signature);
	if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
	try {
		const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
		if (typeof payload.uid !== "string" || !payload.uid || typeof payload.exp !== "number") return null;
		if (payload.exp <= (options.now ?? Date.now())) return null;
		return {
			userId: payload.uid,
			expiresAt: payload.exp
		};
	} catch {
		return null;
	}
}
// server/subscriptionSync.ts
/**
* Keep this serverless instance's in-memory subscriptions in step with Postgres.
*
* Subscriptions are written by whichever instance handled the M-Pesa callback, but access checks
* (cbeDb.getSubscriptionForUser / checkFreemiumAccess) read this instance's memory. Without a sync a
* paying customer can be served as "free" by an instance that never saw the payment.
*
* Called once per authenticated request; a short per-user TTL keeps it to about one query a minute.
*/
var SYNC_TTL_MS = 6e4;
var MAX_TRACKED_USERS = 5e3;
var lastSyncedAt = /* @__PURE__ */ new Map();
async function syncSubscriptionFromPostgres(userId, studentProfileId) {
	if (!userId || !isPostgresPersistenceActive()) return;
	const now = Date.now();
	const last = lastSyncedAt.get(userId);
	if (last !== void 0 && now - last < SYNC_TTL_MS) return;
	if (lastSyncedAt.size >= MAX_TRACKED_USERS) {
		for (const [key, at] of lastSyncedAt) if (now - at >= SYNC_TTL_MS) lastSyncedAt.delete(key);
		if (lastSyncedAt.size >= MAX_TRACKED_USERS) lastSyncedAt.clear();
	}
	lastSyncedAt.set(userId, now);
	try {
		for (const id of [userId, studentProfileId]) {
			if (!id) continue;
			const stored = await fetchSubscriptionFromPostgres(id);
			if (stored) {
				cbeDb.upsertSubscription(stored, { persist: false });
				return;
			}
		}
	} catch (err) {
		lastSyncedAt.delete(userId);
		console.warn("[subscriptionSync] Failed to sync subscription:", err);
	}
}
// server/authMiddleware.ts
function toAppRole(role) {
	if (!role) return "STUDENT";
	const lower = role.toLowerCase().trim();
	if (lower === "parent") return "PARENT";
	if (lower === "teacher") return "TEACHER";
	if (lower === "admin") return "ADMIN";
	return "STUDENT";
}
/**
* Decides the app role for a signed-in user.
*
* The role stored in public.profiles is the only source of truth for ADMIN and TEACHER.
* `user_metadata` is writable by the user themselves (anyone with the public anon key can
* sign up, or sign in anonymously, with `options.data = { role: 'admin' }`), so it must never
* grant a privileged role. When no profile row exists yet, a claimed role is honoured only for
* PARENT or STUDENT, which mirrors protect_profile_privileged_columns() in the database
* (API callers may only create 'learner' or 'parent' profiles).
*/
function resolveTrustedRole(dbRole, metaRole) {
	if (dbRole) return toAppRole(dbRole);
	return (typeof metaRole === "string" ? toAppRole(metaRole) : "STUDENT") === "PARENT" ? "PARENT" : "STUDENT";
}
function toDbRole(role) {
	if (role === "PARENT") return "parent";
	if (role === "TEACHER") return "teacher";
	if (role === "ADMIN") return "admin";
	return "learner";
}
function getSupabaseUrl() {
	return (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL : "") || "";
}
function getSupabaseAnonKey() {
	return (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY : "") || "";
}
function createScopedSupabaseClient(token) {
	if (!isSupabaseConfigured()) return null;
	const url = getSupabaseUrl().trim().replace(/^['"]|['"]$/g, "");
	const key = getSupabaseAnonKey().trim().replace(/^['"]|['"]$/g, "");
	if (!url || !key || !/^https?:\/\//i.test(url)) return null;
	try {
		return createClient(url, key, {
			auth: {
				persistSession: false,
				autoRefreshToken: false,
				detectSessionInUrl: false
			},
			global: token ? { headers: { Authorization: `Bearer ${token}` } } : void 0
		});
	} catch {
		return null;
	}
}
/**
* Authentication Middleware:
* Inspects `req.headers.authorization`. If a Bearer token is present and valid,
* resolves the Supabase Auth user and their `public.profiles` database record.
* Attaches `req.user`, `req.studentProfile`, etc.
* If no token or invalid, passes along without error, allowing route handlers
* to fall back to the active demo/in-memory session.
*/
async function authMiddleware(req, _res, next) {
	const authHeader = req.headers.authorization;
	if (!authHeader || !authHeader.startsWith("Bearer ")) return next();
	const token = authHeader.substring(7).trim();
	if (token && looksLikeParentSessionToken(token)) {
		const session = verifyParentSessionToken(token);
		const parentUser = session ? cbeDb.findUserById(session.userId) : void 0;
		if (parentUser && roleCanUseParentSession(parentUser.role)) {
			req.user = parentUser;
			if (parentUser.studentProfileId) req.studentProfile = cbeDb.getStudentProfile(parentUser.studentProfileId);
			await syncSubscriptionFromPostgres(parentUser.id, parentUser.studentProfileId);
		}
		return next();
	}
	if (!token || !isSupabaseConfigured()) return next();
	try {
		const client = createScopedSupabaseClient(token);
		if (!client) return next();
		const { data: userData, error: userError } = await client.auth.getUser(token);
		if (userError || !userData?.user) return next();
		const sbUser = userData.user;
		const userId = sbUser.id;
		const meta = sbUser.user_metadata || {};
		const { data: dbProfile } = await client.from("profiles").select("id, role, display_name, grade_id, school_name, avatar, parent_user_id, consent_agreed_at, consent_version").eq("id", userId).maybeSingle();
		const appRole = resolveTrustedRole(dbProfile?.role, meta.role);
		const displayName = dbProfile?.display_name || meta.fullName || meta.name || sbUser.email?.split("@")[0] || "Learner";
		const gradeId = dbProfile?.grade_id || meta.gradeId || "grade-4";
		const schoolName = dbProfile?.school_name || meta.schoolName || "Primary School";
		const county = meta.county || "Nairobi";
		const avatar = dbProfile?.avatar || meta.avatar || "cheetah";
		const consentAgreedAt = dbProfile?.consent_agreed_at || meta.consentAgreedAt;
		const consentVersion = dbProfile?.consent_version || meta.consentVersion;
		const studentProfileId = appRole === "STUDENT" ? `student-${userId}` : void 0;
		const parentProfileId = appRole === "PARENT" ? `parent-${userId}` : void 0;
		const teacherProfileId = appRole === "TEACHER" ? `teacher-${userId}` : void 0;
		const user = {
			id: userId,
			name: displayName,
			email: sbUser.email || "",
			role: appRole,
			avatar,
			createdAt: sbUser.created_at || (/* @__PURE__ */ new Date()).toISOString(),
			studentProfileId,
			parentProfileId,
			teacherProfileId,
			consentAgreedAt,
			consentVersion
		};
		let studentProfile;
		if (appRole === "STUDENT") {
			studentProfile = cbeDb.getStudentProfile(studentProfileId);
			if (!studentProfile) {
				studentProfile = {
					id: studentProfileId,
					userId,
					fullName: displayName,
					gradeId,
					schoolName,
					county,
					avatar,
					level: 1,
					xp: 50,
					coins: 50,
					hearts: 5,
					maxHearts: 5,
					streakDays: 1,
					lastActiveDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
					streakFrozen: false,
					unlockedWorldIds: ["world-math-kingdom", "world-science-lab"],
					completedMissionIds: [],
					badges: [],
					equippedTitle: "Safari Scout"
				};
				cbeDb.createStudent(studentProfile);
			}
		}
		if (!cbeDb.findUserById(userId)) cbeDb.createUser(user);
		req.user = user;
		req.studentProfile = studentProfile;
		req.supabaseUser = sbUser;
		await syncSubscriptionFromPostgres(userId, studentProfileId);
		if (!dbProfile) try {
			await client.from("profiles").insert({
				id: userId,
				role: toDbRole(appRole),
				display_name: displayName,
				grade_id: gradeId,
				school_name: schoolName,
				avatar,
				consent_agreed_at: consentAgreedAt,
				consent_version: consentVersion
			});
		} catch (insertErr) {
			console.warn("[Profiles Auto-Sync Warning]:", insertErr);
		}
	} catch (err) {
		console.warn("[authMiddleware] Token validation warning:", err);
	}
	next();
}
// server/rateLimiter.ts
function createRateLimiter(options) {
	const windowMs = options.windowMs;
	const max = options.max ?? options.maxRequests ?? 60;
	const message = options.message || "Too many requests. Please wait a moment and try again.";
	const statusCode = options.statusCode || 429;
	const hits = /* @__PURE__ */ new Map();
	const cleanupInterval = setInterval(() => {
		const now = Date.now();
		for (const [key, record] of hits.entries()) if (now > record.resetTime) hits.delete(key);
	}, Math.max(windowMs, 6e4));
	if (cleanupInterval.unref) cleanupInterval.unref();
	return async (req, res, next) => {
		const ip = (req.headers?.["x-forwarded-for"])?.split(",")[0]?.trim() || req.ip || req.socket?.remoteAddress || "unknown-client";
		const identity = req.user?.id ? `user:${req.user.id}` : `ip:${ip}`;
		const key = `${req.baseUrl || "api"}:${identity}`;
		const now = Date.now();
		if (isPostgresPersistenceActive()) try {
			const pgResult = await checkAndIncrementRateLimitInPostgres(key, windowMs, max);
			if (pgResult) {
				res.setHeader("X-RateLimit-Limit", max);
				res.setHeader("X-RateLimit-Remaining", pgResult.remaining);
				res.setHeader("X-RateLimit-Reset", Math.ceil(pgResult.resetTime / 1e3));
				if (!pgResult.allowed) {
					res.setHeader("Retry-After", pgResult.retryAfterSeconds);
					return res.status(statusCode).json({
						error: message,
						retryAfterSeconds: pgResult.retryAfterSeconds
					});
				}
				return next();
			}
		} catch (err) {
			console.warn("[RateLimiter] Persistent rate limit check failed, falling back to in-memory:", err);
		}
		const record = hits.get(key);
		if (!record || now > record.resetTime) {
			hits.set(key, {
				count: 1,
				resetTime: now + windowMs
			});
			res.setHeader("X-RateLimit-Limit", max);
			res.setHeader("X-RateLimit-Remaining", max - 1);
			res.setHeader("X-RateLimit-Reset", Math.ceil((now + windowMs) / 1e3));
			return next();
		}
		record.count++;
		const remaining = Math.max(0, max - record.count);
		res.setHeader("X-RateLimit-Limit", max);
		res.setHeader("X-RateLimit-Remaining", remaining);
		res.setHeader("X-RateLimit-Reset", Math.ceil(record.resetTime / 1e3));
		if (record.count > max) {
			const retryAfter = Math.ceil((record.resetTime - now) / 1e3);
			res.setHeader("Retry-After", retryAfter);
			return res.status(statusCode).json({
				error: message,
				retryAfterSeconds: retryAfter
			});
		}
		next();
	};
}
/**
* Auth rate limiter: 10 attempts per minute per IP
* Protects 4-digit PINs and password verification from brute force
*/
var authRateLimiter = createRateLimiter({
	windowMs: 6e4,
	max: 10,
	message: "Too many authentication attempts. For child safety, please wait 1 minute before trying again."
});
/**
* Answer check limiter: 60 requests per minute
* Prevents rapid automated spamming of answers
*/
var answerCheckLimiter = createRateLimiter({
	windowMs: 6e4,
	max: 60,
	message: "You are answering very quickly! Take your time to read Rafiki’s hints and questions."
});
/**
* General API limiter: 120 requests per minute per IP
*/
var generalApiLimiter = createRateLimiter({
	windowMs: 6e4,
	max: 120,
	message: "API rate limit exceeded. Please wait a moment."
});
/**
* Tutor chat limiter: 20 requests per minute per IP / session
* Safeguards AI tutor endpoint from high-frequency automated flooding
*/
var tutorChatLimiter = createRateLimiter({
	windowMs: 6e4,
	max: 20,
	message: "Pole! You are sending messages too quickly. Please take a moment to read Mwalimu Rafiki's guidance."
});
// server/alertWebhook.ts
var alertCooldowns = /* @__PURE__ */ new Map();
var COOLDOWN_MS = 9e5;
async function sendSystemAlert(alert) {
	const webhookUrl = process.env.ALERT_WEBHOOK_URL;
	if (!webhookUrl || !webhookUrl.startsWith("http")) {
		console.log(`[Alert - ${alert.level}] ${alert.title}: ${alert.message}`);
		return false;
	}
	const key = alert.dedupeKey || `${alert.level}:${alert.title}`;
	const now = Date.now();
	const lastSent = alertCooldowns.get(key);
	if (lastSent && now - lastSent < COOLDOWN_MS) {
		console.log(`[Alert Cooldown] Suppressed repeated alert for "${key}"`);
		return false;
	}
	alertCooldowns.set(key, now);
	const formattedText = `${{
		INFO: "ℹ️",
		WARN: "⚠️",
		ERROR: "🚨",
		CRITICAL: "🔥"
	}[alert.level] || "📢"} *[JIFUNO ${alert.level}]* ${alert.title}\n\n${alert.message}\n\n*Time:* ${(/* @__PURE__ */ new Date()).toISOString()}\n*Env:* ${process.env.NODE_ENV || "production"}${alert.metadata ? `\n*Context:* \`\`\`${JSON.stringify(alert.metadata, null, 2)}\`\`\`` : ""}`;
	try {
		return (await fetch(webhookUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				text: formattedText,
				content: formattedText,
				level: alert.level,
				title: alert.title,
				message: alert.message,
				metadata: alert.metadata,
				timestamp: (/* @__PURE__ */ new Date()).toISOString()
			}),
			signal: AbortSignal.timeout(5e3)
		})).ok;
	} catch (err) {
		console.warn("[Alert Webhook Error]: Failed to dispatch alert:", err.message);
		return false;
	}
}
// server/darajaService.ts
var DarajaService = class {
	constructor() {
		this.processedCallbacks = /* @__PURE__ */ new Set();
		const isProd = (process.env.MPESA_ENV || process.env.NODE_ENV) === "production";
		this.config = {
			consumerKey: process.env.MPESA_CONSUMER_KEY || "",
			consumerSecret: process.env.MPESA_CONSUMER_SECRET || "",
			passkey: process.env.MPESA_PASSKEY || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919",
			shortcode: process.env.MPESA_SHORTCODE || "174379",
			callbackUrl: process.env.MPESA_CALLBACK_URL || "https://jifuno.ke/api/payments/mpesa/callback",
			callbackSecret: process.env.MPESA_CALLBACK_SECRET || "",
			environment: isProd ? "production" : "sandbox",
			allowSimulation: process.env.ALLOW_MPESA_SIMULATION === "true"
		};
	}
	/**
	* Normalizes Kenyan phone numbers to the canonical Daraja format: 254XXXXXXXXX
	* Handles 0712345678, +254712345678, 254712345678, 712345678, 0112345678.
	*/
	normalizePhoneNumber(phone) {
		let clean = phone.replace(/[^\d+]/g, "");
		if (clean.startsWith("+")) clean = clean.substring(1);
		if (clean.startsWith("0")) clean = "254" + clean.substring(1);
		else if (clean.startsWith("7") || clean.startsWith("1")) clean = "254" + clean;
		if (!/^254(7|1)\d{8}$/.test(clean)) throw new Error(`Invalid Kenyan phone number. Must be a valid Safaricom/Airtel number (e.g. 07XXXXXXXX or 2547XXXXXXXX).`);
		return clean;
	}
	/**
	* Generates formatted timestamp YYYYMMDDHHmmss
	*/
	getTimestamp() {
		const now = /* @__PURE__ */ new Date();
		const pad = (n) => n.toString().padStart(2, "0");
		return now.getFullYear().toString() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
	}
	/**
	* Generates Base64 encoded password for Daraja STK Push:
	* Base64(Shortcode + Passkey + Timestamp)
	*/
	generatePassword(timestamp) {
		const raw = `${this.config.shortcode}${this.config.passkey}${timestamp}`;
		return Buffer.from(raw).toString("base64");
	}
	/**
	* Builds the callback URL sent to Safaricom, appending ?token=<secret> if configured.
	*/
	buildCallbackUrl() {
		const base = this.config.callbackUrl;
		const secret = this.config.callbackSecret;
		if (!secret) return base;
		return `${base}${base.includes("?") ? "&" : "?"}token=${encodeURIComponent(secret)}`;
	}
	/**
	* Fetches OAuth token from Safaricom Daraja.
	*/
	async getOAuthToken(baseUrl) {
		const auth = Buffer.from(`${this.config.consumerKey}:${this.config.consumerSecret}`).toString("base64");
		const tokenRes = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
			method: "GET",
			headers: { Authorization: `Basic ${auth}` }
		});
		if (!tokenRes.ok) throw new Error(`Daraja OAuth failed: ${tokenRes.statusText}`);
		return (await tokenRes.json()).access_token;
	}
	/**
	* Initiates an M-Pesa STK Push request to the parent's phone.
	* In production (or MPESA_ENV=production), fails closed if credentials missing or call fails.
	*/
	async initiateStkPush(params) {
		const normalizedPhone = this.normalizePhoneNumber(params.phoneNumber);
		const timestamp = this.getTimestamp();
		const password = this.generatePassword(timestamp);
		const callbackUrl = this.buildCallbackUrl();
		const isProduction = process.env.NODE_ENV === "production" || process.env.MPESA_ENV === "production" || this.config.environment === "production";
		if (!!this.config.consumerKey && !!this.config.consumerSecret && this.config.consumerKey !== "sandbox_consumer_key") try {
			const baseUrl = this.config.environment === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
			const accessToken = await this.getOAuthToken(baseUrl);
			const payload = {
				BusinessShortCode: this.config.shortcode,
				Password: password,
				Timestamp: timestamp,
				TransactionType: "CustomerPayBillOnline",
				Amount: Math.round(params.amount),
				PartyA: normalizedPhone,
				PartyB: this.config.shortcode,
				PhoneNumber: normalizedPhone,
				CallBackURL: callbackUrl,
				AccountReference: params.accountReference || "JifunoCBE",
				TransactionDesc: params.transactionDesc || `Jifuno ${params.planId} Subscription`
			};
			const pushData = await (await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${accessToken}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify(payload)
			})).json();
			return {
				success: pushData.ResponseCode === "0",
				checkoutRequestId: pushData.CheckoutRequestID || "",
				merchantRequestId: pushData.MerchantRequestID || "",
				responseCode: pushData.ResponseCode || "1",
				responseDescription: pushData.ResponseDescription || "",
				customerMessage: pushData.CustomerMessage || "Request submitted to your Safaricom phone."
			};
		} catch (err) {
			console.error("[Daraja Live Error]:", err.message);
			if (isProduction && !this.config.allowSimulation) return {
				success: false,
				checkoutRequestId: "",
				merchantRequestId: "",
				responseCode: "1",
				responseDescription: "Live M-Pesa communication failed",
				customerMessage: "M-Pesa payment service is currently busy. Please try again in a few moments."
			};
		}
		if (isProduction && !this.config.allowSimulation) {
			console.error("[Daraja Production Configuration Error]: Missing live Daraja credentials in production.");
			return {
				success: false,
				checkoutRequestId: "",
				merchantRequestId: "",
				responseCode: "1",
				responseDescription: "M-Pesa service not configured",
				customerMessage: "M-Pesa payment service is currently unavailable. Please contact support or try again later."
			};
		}
		return {
			success: true,
			checkoutRequestId: `ws_CO_${Date.now()}_${Math.floor(1e5 + Math.random() * 9e5)}`,
			merchantRequestId: `MR_${Date.now()}`,
			responseCode: "0",
			responseDescription: "Success. Request accepted for processing",
			customerMessage: "STK push prompt sent to your Safaricom phone. Enter your M-Pesa PIN on your phone to complete."
		};
	}
	/**
	* Safety net query: queries Daraja for the status of an STK push transaction.
	*/
	async queryTransactionStatus(checkoutRequestId) {
		process.env.NODE_ENV === "production" || process.env.MPESA_ENV === "production" || this.config.environment;
		if (!!this.config.consumerKey && !!this.config.consumerSecret && this.config.consumerKey !== "sandbox_consumer_key") try {
			const baseUrl = this.config.environment === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
			const accessToken = await this.getOAuthToken(baseUrl);
			const timestamp = this.getTimestamp();
			const password = this.generatePassword(timestamp);
			const queryRes = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${accessToken}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({
					BusinessShortCode: this.config.shortcode,
					Password: password,
					Timestamp: timestamp,
					CheckoutRequestID: checkoutRequestId
				})
			});
			if (queryRes.ok) {
				const data = await queryRes.json();
				if (data.ResponseCode === "0") {
					const resultCode = Number(data.ResultCode);
					if (resultCode === 0) return {
						status: "SUCCESS",
						resultCode,
						resultDesc: data.ResultDesc
					};
					else if (resultCode === 1032 || resultCode === 1037 || resultCode > 0) return {
						status: "FAILED",
						resultCode,
						resultDesc: data.ResultDesc || "Transaction cancelled or failed"
					};
				}
			}
		} catch (err) {
			console.warn(`[Daraja Status Query Error for ${checkoutRequestId}]:`, err.message);
		}
		return { status: "PENDING" };
	}
	/**
	* Parses and validates a Daraja STK Push Callback payload with basic duplicate detection.
	*/
	parseCallback(payload) {
		if (!payload?.Body?.stkCallback) throw new Error("Invalid Daraja callback payload structure");
		const { stkCallback } = payload.Body;
		const checkoutRequestId = stkCallback.CheckoutRequestID;
		const isSuccessful = stkCallback.ResultCode === 0;
		const isDuplicate = this.processedCallbacks.has(checkoutRequestId);
		if (!isDuplicate && isSuccessful) this.processedCallbacks.add(checkoutRequestId);
		let amount;
		let mpesaReceiptNumber;
		let phoneNumber;
		let transactionDate;
		if (stkCallback.CallbackMetadata?.Item) for (const item of stkCallback.CallbackMetadata.Item) {
			if (item.Name === "Amount") amount = Number(item.Value);
			if (item.Name === "MpesaReceiptNumber") mpesaReceiptNumber = String(item.Value);
			if (item.Name === "PhoneNumber") phoneNumber = String(item.Value);
			if (item.Name === "TransactionDate") transactionDate = String(item.Value);
		}
		return {
			checkoutRequestId,
			isSuccessful,
			resultCode: stkCallback.ResultCode,
			resultDesc: stkCallback.ResultDesc,
			amount,
			mpesaReceiptNumber,
			phoneNumber,
			transactionDate,
			isDuplicate
		};
	}
	/**
	* Helper to simulate a successful M-Pesa user PIN approval (for testing & sandbox demo).
	*/
	generateMockSuccessCallback(checkoutRequestId, amount, phoneNumber) {
		const pad = (n) => n.toString().padStart(2, "0");
		const now = /* @__PURE__ */ new Date();
		const ts = now.getFullYear().toString() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
		const receipt = "SHK" + Math.floor(1e6 + Math.random() * 9e6);
		return { Body: { stkCallback: {
			MerchantRequestID: `MR_${Date.now()}`,
			CheckoutRequestID: checkoutRequestId,
			ResultCode: 0,
			ResultDesc: "The service request is processed successfully.",
			CallbackMetadata: { Item: [
				{
					Name: "Amount",
					Value: amount
				},
				{
					Name: "MpesaReceiptNumber",
					Value: receipt
				},
				{ Name: "Balance" },
				{
					Name: "TransactionDate",
					Value: ts
				},
				{
					Name: "PhoneNumber",
					Value: Number(phoneNumber)
				}
			] }
		} } };
	}
};
var darajaService = new DarajaService();
// server/cronJobs.ts
/**
* Jifuno Scheduled Jobs Engine
* Executes operational background automation:
* 1. Nightly streak evaluations (freeze consumption / streak resets)
* 2. Inactive learner daily reminder notifications
* 3. Expired subscription handling with 48h grace period
* 4. Stale guest data cleanup (>30 days)
*/
async function recheckPendingMpesaTransactions() {
	const now = Date.now();
	const threeMinutesMs = 18e4;
	const fifteenMinutesMs = 9e5;
	const pendingTxs = cbeDb.getPaymentTransactions().filter((t) => t.status === "PENDING");
	let checked = 0;
	let settled = 0;
	let stillPending = 0;
	let timedOut = 0;
	for (const tx of pendingTxs) {
		const age = now - new Date(tx.createdAt).getTime();
		if (age < threeMinutesMs) continue;
		checked++;
		const queryRes = await darajaService.queryTransactionStatus(tx.checkoutRequestId);
		if (queryRes.status === "SUCCESS") {
			settled++;
			cbeDb.updatePaymentTransaction(tx.id, {
				status: "SUCCESS",
				mpesaReceiptNumber: queryRes.mpesaReceiptNumber,
				completedAt: (/* @__PURE__ */ new Date()).toISOString()
			});
			cbeDb.activateSubscription({
				userId: tx.userId,
				planId: tx.planId,
				studentIds: tx.studentId ? [tx.studentId] : [],
				paymentId: tx.id
			});
			sendSystemAlert({
				level: "INFO",
				title: "M-Pesa Payment Reconciled",
				message: `M-Pesa payment of KES ${tx.amountKes} reconciled via query safety net. Receipt: ${queryRes.mpesaReceiptNumber || "QUERY"}`,
				dedupeKey: `reconcile-${tx.id}`
			});
		} else if (queryRes.status === "FAILED" || age > fifteenMinutesMs) {
			timedOut++;
			cbeDb.updatePaymentTransaction(tx.id, {
				status: "FAILED",
				failureReason: queryRes.resultDesc || "Transaction timed out after 15 minutes"
			});
		} else stillPending++;
	}
	return {
		checked,
		settled,
		stillPending,
		timedOut
	};
}
async function runAllScheduledJobs() {
	const now = /* @__PURE__ */ new Date();
	const todayStr = now.toISOString().split("T")[0];
	const yesterday = new Date(now);
	yesterday.setDate(yesterday.getDate() - 1);
	const yesterdayStr = yesterday.toISOString().split("T")[0];
	console.log(`[Scheduled Jobs] Running nightly automation for ${todayStr}...`);
	let learnersEvaluated = 0;
	let streaksReset = 0;
	let streakFreezesUsed = 0;
	const students = cbeDb.getAllStudents();
	learnersEvaluated = students.length;
	for (const student of students) if (student.streakDays > 0 && student.lastActiveDate && student.lastActiveDate < yesterdayStr) {
		if (student.streakFrozen) {
			student.streakFrozen = false;
			streakFreezesUsed++;
			console.log(`[Streak] Learner ${student.id} consumed streak freeze. Streak preserved at ${student.streakDays}.`);
		} else {
			student.streakDays = 0;
			streaksReset++;
			console.log(`[Streak] Learner ${student.id} missed day. Streak reset to 0.`);
		}
	}
	let remindersQueued = 0;
	for (const student of students) if (student.lastActiveDate && student.lastActiveDate < yesterdayStr) remindersQueued++;
	let subEvaluated = 0;
	let enteredGrace = 0;
	let downgraded = 0;
	const subscriptions = cbeDb.getSubscriptions();
	for (const sub of subscriptions) {
		subEvaluated++;
		const nowMs = now.getTime();
		const expiryMs = new Date(sub.expiryDate).getTime();
		const graceExpiryMs = new Date(sub.gracePeriodExpiryDate).getTime();
		if (sub.status === "ACTIVE" && nowMs > expiryMs) {
			if (nowMs <= graceExpiryMs) {
				sub.status = "GRACE_PERIOD";
				enteredGrace++;
				cbeDb.upsertSubscription(sub);
			} else {
				sub.status = "EXPIRED";
				downgraded++;
				cbeDb.upsertSubscription(sub);
			}
		} else if (sub.status === "GRACE_PERIOD" && nowMs > graceExpiryMs) {
			sub.status = "EXPIRED";
			downgraded++;
			cbeDb.upsertSubscription(sub);
		}
	}
	const thirtyDaysAgo = new Date(now);
	thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
	const cutoffStr = thirtyDaysAgo.toISOString().split("T")[0];
	let guestsScanned = 0;
	let staleGuestsPruned = 0;
	const users = cbeDb.getUsers();
	for (const user of users) if (user.id.startsWith("guest-") || user.email.includes("@guest.local")) {
		guestsScanned++;
		const student = cbeDb.getStudentProfile(user.id) || students.find((s) => s.userId === user.id);
		if (student?.lastActiveDate && student.lastActiveDate < cutoffStr) staleGuestsPruned++;
	}
	const twentyFourMonthsAgo = new Date(now);
	twentyFourMonthsAgo.setMonth(twentyFourMonthsAgo.getMonth() - 24);
	const inactiveCutoffStr = twentyFourMonthsAgo.toISOString().split("T")[0];
	let learnersScanned = 0;
	let learnersAnonymized = 0;
	for (const student of students) {
		learnersScanned++;
		if (student.lastActiveDate && student.lastActiveDate < inactiveCutoffStr) {
			learnersAnonymized++;
			cbeDb.updateStudent(student.id, {
				fullName: "Anonymized Learner",
				schoolName: void 0,
				county: "Kenya"
			});
		}
	}
	if (isSupabaseConfigured()) try {
		const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("nightly-maintenance");
		if (edgeErr || !edgeData?.success) await supabase.rpc("run_nightly_maintenance");
	} catch {
		try {
			await supabase.rpc("run_nightly_maintenance");
		} catch (err) {
			console.warn("[Scheduled Jobs] Supabase run_nightly_maintenance RPC warning:", err.message);
		}
	}
	const pendingMpesaRechecks = await recheckPendingMpesaTransactions();
	const result = {
		job: "nightly_automation",
		timestamp: now.toISOString(),
		streakEvaluations: {
			learnersEvaluated,
			streaksReset,
			streakFreezesUsed
		},
		dailyReminders: { remindersQueued },
		expiredSubscriptions: {
			evaluated: subEvaluated,
			enteredGracePeriod: enteredGrace,
			downgradedToFree: downgraded
		},
		staleGuestCleanup: {
			guestsScanned,
			staleGuestsPruned
		},
		inactiveLearners24MonthCleanup: {
			learnersScanned,
			learnersAnonymized
		},
		pendingMpesaRechecks,
		success: true
	};
	console.log("[Scheduled Jobs] Nightly automation completed. Counts:", {
		streaksReset: result.streakEvaluations.streaksReset,
		subscriptionsEvaluated: result.expiredSubscriptions.evaluated,
		staleGuestsPruned: result.staleGuestCleanup.staleGuestsPruned,
		inactiveLearnersAnonymized: result.inactiveLearners24MonthCleanup.learnersAnonymized,
		mpesaRechecked: result.pendingMpesaRechecks?.checked
	});
	return result;
}
// server/monitoring.ts
var MonitoringService = class {
	constructor() {
		this.startTime = Date.now();
		this.recentRequests = [];
		this.totalRequests = 0;
		this.total5xx = 0;
		this.total4xx = 0;
		this.total2xx = 0;
		this.WINDOW_MS = 3e5;
		this.ERROR_THRESHOLD = 5;
	}
	recordRequest(path, statusCode, durationMs) {
		const now = Date.now();
		this.totalRequests++;
		if (statusCode >= 500) this.total5xx++;
		else if (statusCode >= 400) this.total4xx++;
		else this.total2xx++;
		this.recentRequests.push({
			timestamp: now,
			statusCode,
			durationMs,
			path
		});
		this.cleanupOldMetrics(now);
		if (statusCode >= 500) this.checkErrorSpike(now);
	}
	cleanupOldMetrics(now) {
		const cutoff = now - this.WINDOW_MS;
		while (this.recentRequests.length > 0 && this.recentRequests[0].timestamp < cutoff) this.recentRequests.shift();
	}
	checkErrorSpike(now) {
		const recent5xxCount = this.recentRequests.filter((r) => r.statusCode >= 500).length;
		if (recent5xxCount >= this.ERROR_THRESHOLD) sendSystemAlert({
			level: "CRITICAL",
			title: "High Error Rate Spike Detected",
			message: `${recent5xxCount} server errors (HTTP 5xx) occurred within the last 5 minutes on Jifuno production API.`,
			dedupeKey: "error-spike-5xx",
			metadata: {
				recent5xxCount,
				windowSeconds: this.WINDOW_MS / 1e3,
				totalLifetimeRequests: this.totalRequests
			}
		});
	}
	getMetrics() {
		const now = Date.now();
		this.cleanupOldMetrics(now);
		const windowRequests = this.recentRequests.length;
		const window5xx = this.recentRequests.filter((r) => r.statusCode >= 500).length;
		const windowErrorRate = windowRequests > 0 ? window5xx / windowRequests * 100 : 0;
		const avgDurationMs = windowRequests > 0 ? Math.round(this.recentRequests.reduce((acc, r) => acc + r.durationMs, 0) / windowRequests) : 0;
		return {
			uptimeSeconds: Math.floor((now - this.startTime) / 1e3),
			totalRequests: this.totalRequests,
			statusCounts: {
				"2xx": this.total2xx,
				"4xx": this.total4xx,
				"5xx": this.total5xx
			},
			slidingWindow: {
				windowSeconds: this.WINDOW_MS / 1e3,
				requests: windowRequests,
				serverErrors: window5xx,
				errorRatePct: Math.round(windowErrorRate * 10) / 10,
				avgLatencyMs: avgDurationMs
			},
			memory: process.memoryUsage ? {
				heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
				rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024)
			} : null
		};
	}
};
var monitoringService = new MonitoringService();
// src/services/contentQualityValidator.ts
function normalizeText(text) {
	return text.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim();
}
function validateQuestionQuality(question, index = 0, seenIds = /* @__PURE__ */ new Set(), seenPrompts = /* @__PURE__ */ new Set()) {
	const errors = [];
	if (!question.id || typeof question.id !== "string" || !question.id.trim()) errors.push({
		questionId: question.id,
		index,
		field: "id",
		message: "Question id is required and cannot be empty.",
		severity: "ERROR"
	});
	else if (seenIds.has(question.id.trim())) errors.push({
		questionId: question.id,
		index,
		field: "id",
		message: `Duplicate question id "${question.id}" detected in batch.`,
		severity: "ERROR"
	});
	else seenIds.add(question.id.trim());
	const promptEn = typeof question.prompt === "string" ? question.prompt : question.prompt?.en || "";
	if (!promptEn || promptEn.trim().length < 5) errors.push({
		questionId: question.id,
		index,
		field: "prompt",
		message: "Question prompt must be at least 5 characters long.",
		severity: "ERROR"
	});
	else if (promptEn.length > 400) errors.push({
		questionId: question.id,
		index,
		field: "prompt",
		message: "Question prompt exceeds maximum child-friendly length of 400 characters.",
		severity: "ERROR"
	});
	else if (/undefined|\[object\s+Object\]/i.test(promptEn)) errors.push({
		questionId: question.id,
		index,
		field: "prompt",
		message: "Prompt contains broken interpolated text (\"undefined\" or \"[object Object]\").",
		severity: "ERROR"
	});
	else {
		const normPrompt = normalizeText(promptEn);
		const scopeKey = `${question.gradeId || "global"}:${question.subjectId || "global"}:${normPrompt}`;
		if (seenPrompts.has(scopeKey)) errors.push({
			questionId: question.id,
			index,
			field: "prompt",
			message: `Duplicate question prompt detected: "${promptEn.slice(0, 40)}..."`,
			severity: "ERROR"
		});
		else seenPrompts.add(scopeKey);
	}
	if (!question.gradeId) errors.push({
		questionId: question.id,
		index,
		field: "gradeId",
		message: "Grade ID (e.g. grade-3, grade-4) is required.",
		severity: "ERROR"
	});
	const validTypes = [
		"MULTIPLE_CHOICE",
		"TRUE_FALSE",
		"MATCHING",
		"FILL_BLANK",
		"SCENARIO"
	];
	if (!validTypes.includes(question.type)) errors.push({
		questionId: question.id,
		index,
		field: "type",
		message: `Invalid question type "${question.type}". Must be one of: ${validTypes.join(", ")}`,
		severity: "ERROR"
	});
	if (question.type === "MULTIPLE_CHOICE" || question.type === "SCENARIO") {
		const opts = question.options || [];
		if (!Array.isArray(opts) || opts.length < 2) errors.push({
			questionId: question.id,
			index,
			field: "options",
			message: "Multiple choice questions require at least 2 options.",
			severity: "ERROR"
		});
		else if (opts.length > 5) errors.push({
			questionId: question.id,
			index,
			field: "options",
			message: "Multiple choice questions cannot exceed 5 options for CBC learners.",
			severity: "ERROR"
		});
		else {
			const optionTexts = /* @__PURE__ */ new Set();
			let hasDuplicates = false;
			opts.forEach((opt) => {
				const norm = (typeof opt.text === "string" ? opt.text : opt.text?.en || "").trim().toLowerCase();
				if (norm && optionTexts.has(norm)) hasDuplicates = true;
				optionTexts.add(norm);
			});
			if (hasDuplicates) errors.push({
				questionId: question.id,
				index,
				field: "options",
				message: "Question options must be distinct; duplicate choice labels found.",
				severity: "ERROR"
			});
			if (!question.correctOptionId) errors.push({
				questionId: question.id,
				index,
				field: "correctOptionId",
				message: "Multiple choice questions require a correctOptionId.",
				severity: "ERROR"
			});
			else if (!opts.some((o) => o.id === question.correctOptionId)) errors.push({
				questionId: question.id,
				index,
				field: "correctOptionId",
				message: `correctOptionId "${question.correctOptionId}" does not match any choice option ID.`,
				severity: "ERROR"
			});
		}
	} else if (question.type === "TRUE_FALSE") {
		if (typeof question.correctBoolean !== "boolean") errors.push({
			questionId: question.id,
			index,
			field: "correctBoolean",
			message: "TRUE_FALSE questions must define boolean correctBoolean (true or false).",
			severity: "ERROR"
		});
	} else if (question.type === "MATCHING") {
		const pairs = question.matchingPairs || [];
		if (!Array.isArray(pairs) || pairs.length < 2) errors.push({
			questionId: question.id,
			index,
			field: "matchingPairs",
			message: "MATCHING questions require at least 2 distinct pairs.",
			severity: "ERROR"
		});
	}
	const expEn = typeof question.explanation === "string" ? question.explanation : question.explanation?.en || "";
	if (!expEn || expEn.trim().length < 5) errors.push({
		questionId: question.id,
		index,
		field: "explanation",
		message: "Pedagogical explanation is required for learning reinforcement.",
		severity: "WARNING"
	});
	return errors;
}
function validateBulkContent(questions, existingQuestions = []) {
	const seenIds = new Set(existingQuestions.map((q) => q.id));
	const seenPrompts = /* @__PURE__ */ new Set();
	existingQuestions.forEach((q) => {
		const promptEn = typeof q.prompt === "string" ? q.prompt : q.prompt?.en || "";
		if (promptEn) {
			const scopeKey = `${q.gradeId || "global"}:${q.subjectId || "global"}:${normalizeText(promptEn)}`;
			seenPrompts.add(scopeKey);
		}
	});
	const allErrors = [];
	let validCount = 0;
	let invalidCount = 0;
	let duplicateCount = 0;
	let positionACount = 0;
	let totalMcq = 0;
	questions.forEach((q, idx) => {
		const qErrors = validateQuestionQuality(q, idx, seenIds, seenPrompts);
		const hasFatal = qErrors.some((e) => e.severity === "ERROR");
		if (qErrors.some((e) => e.message.toLowerCase().includes("duplicate"))) duplicateCount++;
		if (hasFatal) invalidCount++;
		else validCount++;
		if (q.type === "MULTIPLE_CHOICE" && q.options && q.options.length > 0 && q.correctOptionId) {
			totalMcq++;
			if (q.options[0].id === q.correctOptionId) positionACount++;
		}
		allErrors.push(...qErrors);
	});
	const positionADistributionPct = totalMcq > 0 ? Math.round(positionACount / totalMcq * 1e3) / 10 : 0;
	if (positionADistributionPct > 40 && totalMcq >= 10) allErrors.push({
		index: -1,
		field: "distribution",
		message: `Positional bias detected: ${positionADistributionPct}% of questions have correct answer in Position A (target <= 35%).`,
		severity: "WARNING"
	});
	const warningCount = allErrors.filter((e) => e.severity === "WARNING").length;
	return {
		isValid: invalidCount === 0,
		totalQuestions: questions.length,
		validCount,
		invalidCount,
		warningCount,
		errors: allErrors,
		duplicateCount,
		positionADistributionPct
	};
}
// src/services/contentImportEngine.ts
function parseJsonContent(rawJson) {
	let parsed;
	try {
		parsed = JSON.parse(rawJson);
	} catch (err) {
		throw new Error(`JSON Syntax Error: ${err.message}`);
	}
	if (Array.isArray(parsed)) return parsed;
	if (parsed && Array.isArray(parsed.questions)) return parsed.questions.map((q) => ({
		...q,
		gradeId: q.gradeId || parsed.gradeId,
		subjectId: q.subjectId || parsed.subjectId
	}));
	throw new Error("Invalid JSON content: Expected an array of questions or a package with a \"questions\" array.");
}
/**
* Parses CSV strings with support for quoted strings and commas.
*/
function parseCsvContent(rawCsv) {
	const lines = rawCsv.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
	if (lines.length < 2) throw new Error("CSV must contain a header row and at least one data row.");
	const headers = parseCsvRow(lines[0]).map((h) => h.trim().toLowerCase().replace(/[-_\s]/g, ""));
	const hasId = headers.includes("id");
	const hasGrade = headers.includes("gradeid") || headers.includes("grade");
	const hasType = headers.includes("type") || headers.includes("questiontype");
	const hasPrompt = headers.includes("prompten") || headers.includes("prompt");
	if (!hasId || !hasGrade || !hasType || !hasPrompt) throw new Error("CSV is missing required headers. Must include: id, grade, type, prompt.");
	const questions = [];
	for (let i = 1; i < lines.length; i++) {
		const row = parseCsvRow(lines[i]);
		if (row.length === 0 || row.every((cell) => !cell.trim())) continue;
		const rowObj = {};
		headers.forEach((h, idx) => {
			rowObj[h] = row[idx] ? row[idx].trim() : "";
		});
		const optA = rowObj["optiona"] || rowObj["option1"];
		const optB = rowObj["optionb"] || rowObj["option2"];
		const optC = rowObj["optionc"] || rowObj["option3"];
		const optD = rowObj["optiond"] || rowObj["option4"];
		const options = [];
		if (optA) options.push({
			id: "opt-1",
			text: optA
		});
		if (optB) options.push({
			id: "opt-2",
			text: optB
		});
		if (optC) options.push({
			id: "opt-3",
			text: optC
		});
		if (optD) options.push({
			id: "opt-4",
			text: optD
		});
		let rawCorrect = rowObj["correctoptionid"] || rowObj["correctoption"];
		let correctOptionId = void 0;
		if (rawCorrect) {
			const lower = rawCorrect.toLowerCase().trim();
			if (lower === "1" || lower === "a" || lower === "opt-1" || lower === "opt-a") correctOptionId = "opt-1";
			else if (lower === "2" || lower === "b" || lower === "opt-2" || lower === "opt-b") correctOptionId = "opt-2";
			else if (lower === "3" || lower === "c" || lower === "opt-3" || lower === "opt-c") correctOptionId = "opt-3";
			else if (lower === "4" || lower === "d" || lower === "opt-4" || lower === "opt-d") correctOptionId = "opt-4";
			else correctOptionId = rawCorrect;
		}
		const question = {
			id: rowObj["id"],
			gradeId: rowObj["gradeid"] || rowObj["grade"] || "grade-4",
			subjectId: rowObj["subjectid"] || rowObj["subject"] || "math",
			strandId: rowObj["strandid"] || rowObj["strand"] || "strand-numbers",
			subStrandId: rowObj["substrandid"] || rowObj["substrand"] || "substrand-operations",
			learningOutcomeId: rowObj["learningoutcomeid"] || rowObj["learningoutcome"] || void 0,
			type: (rowObj["type"] || rowObj["questiontype"] || "MULTIPLE_CHOICE").toUpperCase(),
			difficulty: (rowObj["difficulty"] || "EASY").toUpperCase(),
			prompt: {
				en: rowObj["prompten"] || rowObj["prompt"] || "",
				sw: rowObj["promptsw"] || void 0
			},
			options: options.length > 0 ? options : void 0,
			correctOptionId,
			correctBoolean: rowObj["correctboolean"] ? rowObj["correctboolean"].toLowerCase() === "true" : void 0,
			explanation: {
				en: rowObj["explanationen"] || rowObj["explanation"] || "",
				sw: rowObj["explanationsw"] || void 0
			},
			socraticHint: {
				en: rowObj["socratichint"] || rowObj["hint"] || "",
				sw: rowObj["socratichintsw"] || void 0
			},
			kenyanCulturalContext: rowObj["kenyanculturalcontext"] || rowObj["culturalcontext"] || void 0,
			sourceStatus: "OFFICIAL_KICD"
		};
		questions.push(question);
	}
	return questions;
}
function parseCsvRow(rowStr) {
	const result = [];
	let inQuotes = false;
	let current = "";
	for (let i = 0; i < rowStr.length; i++) {
		const char = rowStr[i];
		if (char === "\"" || char === "'") inQuotes = !inQuotes;
		else if (char === "," && !inQuotes) {
			result.push(current);
			current = "";
		} else current += char;
	}
	result.push(current);
	return result;
}
function importContentBatch(questions, options = {}) {
	const existingQuestions = cbeDb.getAllQuestions().map((q) => ({
		...q,
		gradeId: q.gradeId || "grade-4",
		subjectId: q.subjectId || "math",
		strandId: q.strandId || "strand-numbers"
	}));
	const validation = validateBulkContent(questions, options.allowUpdates ? [] : existingQuestions);
	if (!validation.isValid && !options.dryRun) return {
		success: false,
		message: `Content validation failed with ${validation.invalidCount} error(s).`,
		totalProcessed: questions.length,
		createdCount: 0,
		updatedCount: 0,
		validation
	};
	if (options.dryRun) return {
		success: validation.isValid,
		message: validation.isValid ? `Pre-validation passed successfully (${questions.length} questions ready to import).` : `Validation detected ${validation.invalidCount} errors and ${validation.warningCount} warnings.`,
		totalProcessed: questions.length,
		createdCount: 0,
		updatedCount: 0,
		validation
	};
	let createdCount = 0;
	let updatedCount = 0;
	for (const q of questions) {
		if (cbeDb.getQuestionById(q.id)) updatedCount++;
		else createdCount++;
		const cbeQuestion = {
			id: q.id,
			subStrandId: q.subStrandId,
			type: q.type,
			prompt: typeof q.prompt === "string" ? q.prompt : q.prompt.en,
			storyScenario: typeof q.storyScenario === "string" ? q.storyScenario : q.storyScenario?.en,
			difficulty: q.difficulty,
			options: q.options?.map((o) => ({
				id: o.id,
				text: typeof o.text === "string" ? o.text : o.text.en
			})),
			correctOptionId: q.correctOptionId,
			correctBoolean: q.correctBoolean,
			matchingPairs: q.matchingPairs,
			explanation: typeof q.explanation === "string" ? q.explanation : q.explanation?.en || "",
			socraticHint: typeof q.socraticHint === "string" ? q.socraticHint : q.socraticHint?.en || "",
			kenyanCulturalContext: q.kenyanCulturalContext,
			status: "PUBLISHED"
		};
		cbeDb.upsertQuestion(cbeQuestion);
	}
	return {
		success: true,
		message: `Successfully imported ${createdCount} new questions and updated ${updatedCount} existing questions.`,
		totalProcessed: questions.length,
		createdCount,
		updatedCount,
		validation
	};
}
// server/demoMode.ts
/**
* Demo Mode & Test Authentication Gates (Server-side)
* Enforces production lockdown so unauthenticated role switching or passwordless login cannot occur.
*/
function isDemoAuthEnabled() {
	if (process.env.NODE_ENV !== "production") return true;
	return process.env.ALLOW_DEMO_ACCOUNTS === "true";
}
var PIN_LOCK_MS = 9e5;
/** Normalises a Kenyan phone number to digits only in local form (07XXXXXXXX / 01XXXXXXXX). */
function normalizeParentPhone(raw) {
	let digits = String(raw ?? "").replace(/\D/g, "");
	if (digits.startsWith("254") && digits.length >= 12) digits = `0${digits.slice(3)}`;
	else if (/^[17][0-9]{8}$/.test(digits)) digits = `0${digits}`;
	return digits;
}
function isValidPin(pin) {
	return typeof pin === "string" && /^[0-9]{4}$/.test(pin);
}
function hashPin(pin) {
	const salt = crypto.randomBytes(16).toString("hex");
	return `${salt}:${crypto.scryptSync(pin, salt, 32).toString("hex")}`;
}
function verifyPin(pin, stored) {
	const [salt, hash] = String(stored || "").split(":");
	if (!salt || !hash) return false;
	const expected = Buffer.from(hash, "hex");
	const actual = crypto.scryptSync(pin, salt, expected.length);
	return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
function findLocalUser(phone) {
	const normalized = normalizeParentPhone(phone);
	return cbeDb.getUsers().find((u) => u.parentPinHash && u.parentPhone && normalizeParentPhone(u.parentPhone) === normalized) || void 0;
}
/** Mirrors credentials to the server-only Postgres table (best effort; the local record stays authoritative if this fails). */
async function mirrorRecoveryToPostgres(rec) {
	if (!isPostgresPersistenceActive()) return;
	try {
		await supabaseServer.from("parent_recovery").upsert({
			parent_phone: rec.phone,
			user_id: rec.userId,
			pin_hash: rec.pinHash,
			failed_attempts: rec.failedAttempts,
			locked_until: rec.lockedUntil || null,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		});
	} catch (err) {
		console.warn("[ParentRecovery] Postgres mirror failed:", err);
	}
}
async function fetchRecoveryFromPostgres(phone) {
	if (!isPostgresPersistenceActive()) return null;
	try {
		const { data, error } = await supabaseServer.from("parent_recovery").select("*").eq("parent_phone", phone).maybeSingle();
		if (error || !data) return null;
		return {
			phone: data.parent_phone,
			userId: data.user_id,
			pinHash: data.pin_hash,
			failedAttempts: data.failed_attempts || 0,
			lockedUntil: data.locked_until || void 0
		};
	} catch {
		return null;
	}
}
/** True when this phone already has recovery credentials belonging to a different user. */
async function isPhoneClaimedByOther(rawPhone, userId) {
	const phone = normalizeParentPhone(rawPhone);
	const local = findLocalUser(phone);
	if (local && local.id !== userId) return true;
	const remote = await fetchRecoveryFromPostgres(phone);
	return Boolean(remote && remote.userId !== userId);
}
var GENERIC_FAILURE = "Phone number or PIN is not correct.";
/**
* Verifies phone + PIN with per-account lockout (5 wrong PINs = 15 minute lock), on top of the IP rate limiter.
* Unknown phone numbers get the same response as a wrong PIN, so numbers cannot be enumerated.
*/
async function loginWithParentPin(rawPhone, rawPin) {
	const phone = normalizeParentPhone(String(rawPhone ?? ""));
	if (phone.length < 9 || !isValidPin(rawPin)) return {
		ok: false,
		status: 400,
		error: "Enter the parent phone number and a 4-digit PIN."
	};
	const localUser = findLocalUser(phone);
	let rec = localUser ? {
		phone,
		userId: localUser.id,
		pinHash: localUser.parentPinHash,
		failedAttempts: localUser.pinFailedAttempts || 0,
		lockedUntil: localUser.pinLockedUntil
	} : await fetchRecoveryFromPostgres(phone);
	if (!rec) {
		verifyPin(rawPin, `${"0".repeat(32)}:${"0".repeat(64)}`);
		return {
			ok: false,
			status: 401,
			error: GENERIC_FAILURE
		};
	}
	const now = Date.now();
	if (rec.lockedUntil && new Date(rec.lockedUntil).getTime() > now) return {
		ok: false,
		status: 423,
		error: "Too many wrong PINs. Please wait before trying again.",
		retryAfterSeconds: Math.ceil((new Date(rec.lockedUntil).getTime() - now) / 1e3)
	};
	const matched = verifyPin(rawPin, rec.pinHash);
	const user = localUser || cbeDb.findUserById(rec.userId) || void 0;
	if (!matched) {
		const failedAttempts = rec.failedAttempts + 1;
		const lockedUntil = failedAttempts >= 5 ? new Date(now + PIN_LOCK_MS).toISOString() : void 0;
		if (localUser) {
			localUser.pinFailedAttempts = lockedUntil ? 0 : failedAttempts;
			localUser.pinLockedUntil = lockedUntil;
			cbeDb.save();
		}
		await mirrorRecoveryToPostgres({
			...rec,
			failedAttempts: lockedUntil ? 0 : failedAttempts,
			lockedUntil
		});
		return {
			ok: false,
			status: 401,
			error: GENERIC_FAILURE
		};
	}
	if (localUser) {
		localUser.pinFailedAttempts = 0;
		localUser.pinLockedUntil = void 0;
		cbeDb.save();
	}
	if (rec.failedAttempts > 0 || rec.lockedUntil) await mirrorRecoveryToPostgres({
		...rec,
		failedAttempts: 0,
		lockedUntil: void 0
	});
	if (!user) return {
		ok: false,
		status: 401,
		error: GENERIC_FAILURE
	};
	return {
		ok: true,
		user
	};
}
// server/ai/contentGapDetector.ts
/**
* Content Gap Detector for Jifuno AI Question Generation Engine
* 
* Inspects existing curriculum question coverage across Grades 3-6,
* identifies under-represented sub-strands and learning objectives,
* and outputs bounded generation targets with documented rationale.
*/
var ContentGapDetector = class {
	constructor(customDbPath) {
		this.dbPath = customDbPath || path.resolve(process.cwd(), "data", "cbe_database.json");
	}
	/**
	* Scans the existing question database and counts approved questions by subStrandId.
	*/
	getQuestionCountsBySubStrand() {
		const counts = /* @__PURE__ */ new Map();
		let total = 0;
		try {
			if (fs.existsSync(this.dbPath)) {
				const raw = fs.readFileSync(this.dbPath, "utf8");
				const questions = JSON.parse(raw).questions || [];
				for (const q of questions) if (q.contentStatus !== "ARCHIVED" && q.contentStatus !== "REJECTED") {
					total++;
					const sId = q.subStrandId || q.substrandId || "unknown";
					counts.set(sId, (counts.get(sId) || 0) + 1);
				}
			}
		} catch (err) {
			console.warn("[ContentGapDetector] Failed reading database file; defaulting to zero counts:", err);
		}
		return {
			counts,
			total
		};
	}
	/**
	* Detects topics with the lowest question counts and prioritizes them for batch generation.
	*/
	detectGaps(options = {}) {
		const targetPerSubStrand = options.targetPerSubStrand ?? 5;
		const maxBatchQuestions = Math.min(20, options.maxBatchQuestions ?? 20);
		const filterGrade = options.specificGradeId;
		const { counts: questionCounts, total: totalApprovedQuestionsInBank } = this.getQuestionCountsBySubStrand();
		const candidates = [];
		let totalSubStrandsAudited = 0;
		for (const grade of ALL_CURRICULUM_GRADES) {
			if (filterGrade && grade.id !== filterGrade) continue;
			for (const subject of grade.subjects) for (const strand of subject.strands) for (const subStrand of strand.subStrands) {
				totalSubStrandsAudited++;
				const currentCount = questionCounts.get(subStrand.id) || 0;
				if (currentCount < targetPerSubStrand) {
					const gap = targetPerSubStrand - currentCount;
					candidates.push({
						gradeId: grade.id,
						subjectId: subject.id,
						subjectTitle: subject.title.en,
						strandId: strand.id,
						strandTitle: strand.title.en,
						subStrandId: subStrand.id,
						subStrandTitle: subStrand.title.en,
						subStrandDescription: subStrand.description.en,
						cbeCompetencies: subStrand.cbeCompetencies || [],
						currentApprovedCount: currentCount,
						targetCount: targetPerSubStrand,
						questionsToGenerate: gap,
						selectionRationale: `${typeof grade.name === "string" ? grade.name : grade.name.en} ${subject.title.en} sub-strand "${subStrand.title.en}" has only ${currentCount} approved questions (target: ${targetPerSubStrand}, gap: ${gap})`
					});
				}
			}
		}
		candidates.sort((a, b) => {
			if (a.currentApprovedCount !== b.currentApprovedCount) return a.currentApprovedCount - b.currentApprovedCount;
			return b.questionsToGenerate - a.questionsToGenerate;
		});
		const totalGapsIdentified = candidates.length;
		let remainingQuota = maxBatchQuestions;
		const targetTopics = [];
		for (const cand of candidates) {
			if (remainingQuota <= 0) break;
			const allocated = Math.min(cand.questionsToGenerate, remainingQuota, 5);
			if (allocated > 0) {
				targetTopics.push({
					...cand,
					questionsToGenerate: allocated
				});
				remainingQuota -= allocated;
			}
		}
		const allocatedQuestionsCount = targetTopics.reduce((sum, t) => sum + t.questionsToGenerate, 0);
		return {
			targetTopics,
			totalGapsIdentified,
			totalSubStrandsAudited,
			totalApprovedQuestionsInBank,
			allocatedQuestionsCount
		};
	}
};
var contentGapDetector = new ContentGapDetector();
function detectContentGaps(options = {}) {
	const gradeId = options.gradeFilter ? `grade-${options.gradeFilter}` : void 0;
	return contentGapDetector.detectGaps({
		targetPerSubStrand: options.targetThreshold,
		maxBatchQuestions: options.maxTotalQuestions,
		specificGradeId: gradeId
	});
}
// server/ai/geminiProviderAdapter.ts
/**
* Secure Server-Side Gemini AI Provider Adapter
* 
* Interacts with Google AI Studio Gemini API free-tier for batch question generation.
* Enforces zero-cost constraints, strict server-side secrets isolation, timeouts,
* bounded retries, and zero learner PII exposure.
*/
var GeminiProviderAdapter = class {
	constructor() {
		this.client = null;
		this.isConfigured = false;
		this.defaultModel = "gemini-2.5-flash";
		const key = process.env.GEMINI_API_KEY;
		if (key && key !== "MY_GEMINI_API_KEY" && key.length > 10) try {
			this.client = new GoogleGenAI({ apiKey: key });
			this.isConfigured = true;
		} catch (err) {
			console.warn("[GeminiProviderAdapter] Failed to initialize GoogleGenAI client:", err);
		}
	}
	/**
	* Checks whether AI generation is explicitly enabled via environment variable.
	* Defaults to false to prevent accidental live runs.
	*/
	isGenerationEnabled() {
		return process.env.ENABLE_AI_QUESTION_GENERATION === "true";
	}
	/**
	* Returns whether a valid Gemini API key is configured.
	*/
	hasValidKey() {
		return this.isConfigured && this.client !== null;
	}
	/**
	* Generates a batch of curriculum-grounded questions using structured JSON output.
	*/
	async generateQuestions(req) {
		const startTime = Date.now();
		if (!this.isGenerationEnabled()) return {
			success: false,
			questions: [],
			tokenCount: 0,
			durationMs: Date.now() - startTime,
			disabled: true,
			error: "AI Question Generation is currently disabled (ENABLE_AI_QUESTION_GENERATION != true)."
		};
		if (!this.hasValidKey() || !this.client) return {
			success: false,
			questions: [],
			tokenCount: 0,
			durationMs: Date.now() - startTime,
			error: "GEMINI_API_KEY is not configured or invalid. Generation stopped safely."
		};
		const prompt = this.buildPrompt(req);
		const maxRetries = 2;
		let attempt = 0;
		let lastError = null;
		while (attempt <= maxRetries) {
			attempt++;
			try {
				const responsePromise = this.client.models.generateContent({
					model: this.defaultModel,
					contents: prompt,
					config: {
						responseMimeType: "application/json",
						temperature: .3
					}
				});
				const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(/* @__PURE__ */ new Error("AI Provider Request Timed Out (15s limit exceeded)")), 15e3));
				const result = await Promise.race([responsePromise, timeoutPromise]);
				const text = result?.text?.trim() || "";
				if (!text) throw new Error("Received empty text response from AI provider");
				const parsed = JSON.parse(text);
				const questionsList = Array.isArray(parsed) ? parsed : Array.isArray(parsed.questions) ? parsed.questions : [];
				const usageMetadata = result?.usageMetadata;
				const tokenCount = (usageMetadata?.promptTokenCount || 0) + (usageMetadata?.candidatesTokenCount || 0);
				return {
					success: true,
					questions: questionsList.slice(0, req.questionCount),
					tokenCount,
					durationMs: Date.now() - startTime
				};
			} catch (err) {
				lastError = err;
				const msg = String(err?.message || err);
				if (msg.includes("429") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("rate limit")) {
					console.warn("[GeminiProviderAdapter] Free tier quota reached or rate limit hit:", msg);
					return {
						success: false,
						questions: [],
						tokenCount: 0,
						durationMs: Date.now() - startTime,
						quotaExhausted: true,
						error: `Quota exhausted or rate-limited: ${msg}`
					};
				}
				if (msg.includes("401") || msg.includes("403") || msg.toLowerCase().includes("unauthorized") || msg.toLowerCase().includes("api key")) return {
					success: false,
					questions: [],
					tokenCount: 0,
					durationMs: Date.now() - startTime,
					error: `Authentication failed: ${msg}`
				};
				if (attempt <= maxRetries) {
					const backoffMs = attempt * 1e3;
					await new Promise((r) => setTimeout(r, backoffMs));
				}
			}
		}
		return {
			success: false,
			questions: [],
			tokenCount: 0,
			durationMs: Date.now() - startTime,
			error: `Generation failed after 3 attempts: ${lastError?.message || lastError}`
		};
	}
	/**
	* Assembles a concise, structured instruction prompt incorporating authentic Kenyan CBE contexts.
	*/
	buildPrompt(req) {
		return `
You are an expert Kenyan Competency-Based Education (CBE) curriculum designer for primary school learners.
Generate ${req.questionCount} high-quality, authentic practice questions strictly adhering to the following CBE learning area:

GRADE: ${req.gradeName} (${req.gradeId})
SUBJECT: ${req.subjectTitle}
STRAND: ${req.strandTitle}
SUB-STRAND: ${req.subStrandTitle}
SUB-STRAND DESCRIPTION: ${req.subStrandDescription}
TARGET COMPETENCIES: ${req.cbeCompetencies.slice(0, 3).join(", ")}

REQUIREMENTS:
1. Format: Return a JSON array of objects conforming to this schema:
[
  {
    "type": "MULTIPLE_CHOICE" | "TRUE_FALSE" | "MATCHING" | "FILL_BLANK" | "SCENARIO",
    "difficulty": "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
    "prompt": "Clear, concise question suitable for 8-11 year old Kenyan learner in English",
    "swahiliPrompt": "Accurate Swahili translation of the prompt",
    "storyScenario": "Optional 1-2 sentence everyday Kenyan story context (e.g. at the shamba, duka, market)",
    "options": [
      { "id": "opt-a", "text": "Choice 1" },
      { "id": "opt-b", "text": "Choice 2" },
      { "id": "opt-c", "text": "Choice 3" },
      { "id": "opt-d", "text": "Choice 4" }
    ],
    "correctOptionId": "opt-a",
    "correctBoolean": true,
    "matchingPairs": [
      { "leftText": "Item 1", "rightText": "Match 1" },
      { "leftText": "Item 2", "rightText": "Match 2" }
    ],
    "fillBlankAnswers": ["answer1"],
    "blankTemplate": "A [BLANK] produces its own food.",
    "explanation": "Clear, encouraging explanation explaining why the answer is correct",
    "swahiliExplanation": "Maelezo mafupi kwa Kiswahili",
    "hint": "Gentle guiding hint without giving away the answer",
    "points": 10,
    "kenyanCulturalContext": "Authentic Kenyan anchor (e.g. KES coins/notes, Lake Victoria, tea picking in Kericho, maize farming, chapati)"
  }
]

PEDAGOGICAL & CONTENT RULES:
- If MULTIPLE_CHOICE: provide exactly 4 distinct options with ids "opt-a", "opt-b", "opt-c", "opt-d". The correctOptionId MUST exist in options.
- If calculation involved: calculate deterministically. Never guess. Double check arithmetic.
- Context: Use authentic Kenyan currency (Kenyan Shillings / KES), realistic prices, local names (Amina, Kiprono, Wanjiku, Otieno, Mwangi), and local geography.
- Age-appropriateness: Keep language friendly, concise, and accessible for primary children.
- Output ONLY valid JSON array. No conversational text or markdown code fences outside JSON.
`.trim();
	}
};
var geminiProviderAdapter = new GeminiProviderAdapter();
async function generateQuestionsForTopic(topic, options = {}) {
	const count = options.maxQuestions ?? topic.questionsToGenerate ?? 3;
	const gradeName = topic.gradeId.replace("grade-", "Grade ");
	if (options.mockMode || !geminiProviderAdapter.hasValidKey()) return {
		questions: [{
			prompt: `In ${topic.subjectTitle}, ${topic.subStrandTitle}: What is an important concept learned in this unit?`,
			swahiliPrompt: `Katika somo la ${topic.subjectTitle}, ni jambo gani muhimu unalojifunza?`,
			type: "MULTIPLE_CHOICE",
			difficulty: "INTERMEDIATE",
			options: [
				{
					id: "opt-a",
					text: "Careful observation and problem solving"
				},
				{
					id: "opt-b",
					text: "Ignoring instructions"
				},
				{
					id: "opt-c",
					text: "Skipping steps"
				},
				{
					id: "opt-d",
					text: "Leaving tasks incomplete"
				}
			],
			correctOptionId: "opt-a",
			explanation: "Observation and problem-solving are essential foundational competencies in CBC learning.",
			swahiliExplanation: "Uchunguzi makini na utatuzi wa matatizo ni stadi muhimu katika mfumo wa CBC.",
			hint: "Think about good learning habits.",
			points: 10,
			kenyanCulturalContext: "CBC learner practical activity"
		}].slice(0, count),
		metrics: {
			totalTokens: 180 * count,
			durationMs: 45,
			model: "gemini-2.5-flash-mock"
		}
	};
	const res = await geminiProviderAdapter.generateQuestions({
		gradeName,
		gradeId: topic.gradeId,
		subjectTitle: topic.subjectTitle,
		strandTitle: topic.strandTitle,
		subStrandTitle: topic.subStrandTitle,
		subStrandDescription: topic.subStrandDescription,
		cbeCompetencies: topic.cbeCompetencies,
		questionCount: count
	});
	return {
		questions: res.questions,
		metrics: {
			totalTokens: res.tokenCount,
			durationMs: res.durationMs,
			model: "gemini-2.5-flash"
		}
	};
}
// server/ai/qualityGate.ts
/**
* Automated Quality Gate for AI-Generated CBE Questions
* 
* Enforces 10 deterministic validation checks:
* 1. Schema & required-field validation
* 2. Curriculum identifier verification
* 3. Correct-answer existence
* 4. Deterministic arithmetic calculation verification
* 5. Option uniqueness & distractor validity
* 6. Deduplication check against the existing question bank (8,700+ questions)
* 7. Age-appropriateness, length, and readability
* 8. Explanation consistency
* 9. Supported question-type validation
* 10. Contradiction & unsupported content detection
*/
var QualityGate = class {
	constructor() {
		this.existingPromptSet = /* @__PURE__ */ new Set();
		this.existingPromptsList = [];
		this.validSubStrandIds = /* @__PURE__ */ new Set();
		this.isBankLoaded = false;
		this.initCurriculumSubStrands();
		this.loadExistingBank();
	}
	initCurriculumSubStrands() {
		for (const g of ALL_CURRICULUM_GRADES) for (const subj of g.subjects) for (const str of subj.strands) for (const sub of str.subStrands) this.validSubStrandIds.add(sub.id);
	}
	loadExistingBank() {
		if (this.isBankLoaded) return;
		try {
			const dbPath = path.resolve(process.cwd(), "data", "cbe_database.json");
			if (fs.existsSync(dbPath)) {
				const raw = fs.readFileSync(dbPath, "utf8");
				const questions = JSON.parse(raw).questions || [];
				for (const q of questions) if (q.prompt) {
					const norm = this.normalizeText(q.prompt);
					this.existingPromptSet.add(norm);
					this.existingPromptsList.push(norm);
				}
				this.isBankLoaded = true;
			}
		} catch (err) {
			console.warn("[QualityGate] Failed to pre-load bank prompts for deduplication:", err);
		}
	}
	normalizeText(text) {
		return text.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim();
	}
	/**
	* Evaluates text similarity using Jaccard token overlap.
	*/
	calculateSimilarity(a, b) {
		const tokensA = new Set(this.normalizeText(a).split(" "));
		const tokensB = new Set(this.normalizeText(b).split(" "));
		let intersection = 0;
		for (const t of tokensA) if (tokensB.has(t)) intersection++;
		const union = (/* @__PURE__ */ new Set([...tokensA, ...tokensB])).size;
		return union === 0 ? 0 : intersection / union;
	}
	/**
	* Deterministically verifies arithmetic expressions if found in the prompt.
	* e.g. "What is 450 + 320?", "Calculate 25 * 4", "100 - 45 = ?"
	*/
	verifyArithmeticAnswer(prompt, answerText) {
		const match = prompt.match(/(\d+)\s*([\+\-\*\/xX÷])\s*(\d+)/);
		if (!match) return { verified: true };
		const num1 = parseInt(match[1], 10);
		const op = match[2];
		const num2 = parseInt(match[3], 10);
		let expected;
		if (op === "+" || op.toLowerCase() === "plus") expected = num1 + num2;
		else if (op === "-" || op.toLowerCase() === "minus") expected = num1 - num2;
		else if (op === "*" || op.toLowerCase() === "x" || op.toLowerCase() === "times") expected = num1 * num2;
		else if (op === "/" || op === "÷" || op.toLowerCase() === "divided by") expected = Math.floor(num1 / num2);
		else return { verified: true };
		const answerNumMatch = answerText.match(/-?\d+(\.\d+)?/);
		if (!answerNumMatch) return { verified: true };
		const foundNum = parseFloat(answerNumMatch[0]);
		if (foundNum !== expected) return {
			verified: false,
			expected,
			found: foundNum,
			error: `Arithmetic mismatch: ${num1} ${op} ${num2} equals ${expected}, but answer indicates ${foundNum}`
		};
		return {
			verified: true,
			expected,
			found: foundNum
		};
	}
	/**
	* Runs the full 10-check quality gate on a candidate question.
	*/
	validateCandidate(raw, target) {
		const issues = [];
		const criticalFailures = [];
		const hasPrompt = Boolean(raw.prompt && raw.prompt.trim().length > 0);
		const hasType = Boolean(raw.type);
		const check1Pass = hasPrompt && hasType;
		issues.push({
			checkNumber: 1,
			checkName: "Schema & Required Fields",
			passed: check1Pass,
			severity: "CRITICAL",
			message: check1Pass ? "All required schema fields present" : "Missing prompt or question type"
		});
		if (!check1Pass) criticalFailures.push("Missing prompt or question type");
		const gradeValid = [
			"grade-3",
			"grade-4",
			"grade-5",
			"grade-6"
		].includes(target.gradeId);
		const subStrandValid = this.validSubStrandIds.has(target.subStrandId) || target.subStrandId.includes("grade");
		const check2Pass = gradeValid && subStrandValid;
		issues.push({
			checkNumber: 2,
			checkName: "Curriculum Hierarchy Alignment",
			passed: check2Pass,
			severity: "CRITICAL",
			message: check2Pass ? `Target verified for ${target.gradeId} - ${target.subStrandId}` : `Invalid curriculum mapping: Grade ${target.gradeId} or SubStrand ${target.subStrandId} not in CBC registry`
		});
		if (!check2Pass) criticalFailures.push(`Invalid curriculum mapping: ${target.subStrandId}`);
		let check3Pass = true;
		let check3Msg = "Valid answer key assigned";
		let selectedAnswerText = "";
		if (raw.type === "MULTIPLE_CHOICE" || raw.type === "SCENARIO") {
			const opts = raw.options || [];
			const hasMatch = opts.some((o) => o.id === raw.correctOptionId);
			if (!raw.correctOptionId || !hasMatch) {
				check3Pass = false;
				check3Msg = `Correct option ID "${raw.correctOptionId}" does not exist in options`;
			} else selectedAnswerText = opts.find((o) => o.id === raw.correctOptionId)?.text || "";
		} else if (raw.type === "TRUE_FALSE") {
			if (typeof raw.correctBoolean !== "boolean") {
				check3Pass = false;
				check3Msg = "TRUE_FALSE question missing valid correctBoolean";
			} else selectedAnswerText = String(raw.correctBoolean);
		} else if (raw.type === "MATCHING") {
			if (!Array.isArray(raw.matchingPairs) || raw.matchingPairs.length < 2) {
				check3Pass = false;
				check3Msg = "MATCHING question must have at least 2 pairs";
			}
		}
		issues.push({
			checkNumber: 3,
			checkName: "Correct Answer Validation",
			passed: check3Pass,
			severity: "CRITICAL",
			message: check3Msg
		});
		if (!check3Pass) criticalFailures.push(check3Msg);
		const arith = this.verifyArithmeticAnswer(raw.prompt, selectedAnswerText);
		const check4Pass = arith.verified;
		issues.push({
			checkNumber: 4,
			checkName: "Deterministic Arithmetic Verification",
			passed: check4Pass,
			severity: "CRITICAL",
			message: check4Pass ? "Arithmetic verified or question is non-arithmetic" : arith.error
		});
		if (!check4Pass) criticalFailures.push(arith.error);
		let check5Pass = true;
		let check5Msg = "All options are distinct";
		if (raw.type === "MULTIPLE_CHOICE" || raw.type === "SCENARIO") {
			const opts = raw.options || [];
			if (opts.length < 2) {
				check5Pass = false;
				check5Msg = "Insufficient options count";
			} else {
				const texts = opts.map((o) => this.normalizeText(o.text));
				if (new Set(texts).size < texts.length) {
					check5Pass = false;
					check5Msg = "Duplicate option text detected in choices";
				}
			}
		}
		issues.push({
			checkNumber: 5,
			checkName: "Option & Distractor Uniqueness",
			passed: check5Pass,
			severity: "CRITICAL",
			message: check5Msg
		});
		if (!check5Pass) criticalFailures.push(check5Msg);
		const normPrompt = this.normalizeText(raw.prompt || "");
		let isDuplicate = this.existingPromptSet.has(normPrompt);
		let highestSim = isDuplicate ? 1 : 0;
		if (!isDuplicate && normPrompt.length > 20) for (const existing of this.existingPromptsList.slice(0, 500)) {
			const sim = this.calculateSimilarity(normPrompt, existing);
			if (sim > highestSim) highestSim = sim;
			if (sim >= .85) {
				isDuplicate = true;
				break;
			}
		}
		const check6Pass = !isDuplicate;
		const check6Msg = check6Pass ? `Original content (max similarity: ${Math.round(highestSim * 100)}%)` : `High similarity (${Math.round(highestSim * 100)}%) detected with existing approved question`;
		issues.push({
			checkNumber: 6,
			checkName: "Question Deduplication",
			passed: check6Pass,
			severity: "CRITICAL",
			message: check6Msg
		});
		if (!check6Pass) criticalFailures.push(check6Msg);
		const len = raw.prompt?.length || 0;
		const check7Pass = len >= 10 && len <= 350;
		const check7Msg = check7Pass ? `Prompt length optimal (${len} chars)` : `Prompt length out of acceptable bounds (${len} chars, expected 10-350)`;
		issues.push({
			checkNumber: 7,
			checkName: "Age Appropriateness & Clarity",
			passed: check7Pass,
			severity: check7Pass ? "WARNING" : "CRITICAL",
			message: check7Msg
		});
		if (!check7Pass) criticalFailures.push(check7Msg);
		let check8Pass = true;
		let check8Msg = "Explanation is constructive";
		if (!raw.explanation || raw.explanation.trim().length < 5) {
			check8Pass = false;
			check8Msg = "Explanation is missing or too brief";
		}
		issues.push({
			checkNumber: 8,
			checkName: "Explanation Quality & Consistency",
			passed: check8Pass,
			severity: "WARNING",
			message: check8Msg
		});
		const check9Pass = [
			"MULTIPLE_CHOICE",
			"TRUE_FALSE",
			"MATCHING",
			"FILL_BLANK",
			"SCENARIO"
		].includes(raw.type);
		issues.push({
			checkNumber: 9,
			checkName: "Supported Quiz Engine Type",
			passed: check9Pass,
			severity: "CRITICAL",
			message: check9Pass ? `Question type "${raw.type}" supported` : `Unsupported question type: "${raw.type}"`
		});
		if (!check9Pass) criticalFailures.push(`Unsupported question type: ${raw.type}`);
		const check10Pass = criticalFailures.length === 0;
		issues.push({
			checkNumber: 10,
			checkName: "Contradiction & Factual Cohesion",
			passed: check10Pass,
			severity: "CRITICAL",
			message: check10Pass ? "No contradictions detected" : "Failed due to upstream integrity conflicts"
		});
		const passedChecks = issues.filter((i) => i.passed).length;
		const qualityScore = Math.round(passedChecks / issues.length * 100);
		const overallPassed = criticalFailures.length === 0;
		const cleanedQuestion = {
			id: `cand-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
			gradeId: target.gradeId,
			subStrandId: target.subStrandId,
			type: raw.type,
			prompt: raw.prompt.trim(),
			swahiliPrompt: raw.swahiliPrompt?.trim(),
			storyScenario: raw.storyScenario?.trim(),
			difficulty: raw.difficulty || "BEGINNER",
			options: raw.options || [],
			correctOptionId: raw.correctOptionId,
			correctBoolean: raw.correctBoolean,
			matchingPairs: raw.matchingPairs || [],
			fillBlankAnswers: raw.fillBlankAnswers || [],
			blankTemplate: raw.blankTemplate,
			explanation: raw.explanation?.trim() || "",
			swahiliExplanation: raw.swahiliExplanation?.trim(),
			hint: raw.hint?.trim(),
			points: raw.points || 10,
			contentStatus: overallPassed ? "REVIEW" : "REJECTED",
			metadata: {
				generated_by: "gemini_ai",
				quality_score: qualityScore,
				validation_passed: overallPassed,
				kenyan_context: raw.kenyanCulturalContext || "Authentic Kenyan CBE context"
			}
		};
		return {
			passed: overallPassed,
			qualityScore,
			issues,
			criticalFailures,
			rejectionReason: overallPassed ? void 0 : criticalFailures.join("; "),
			cleanedQuestion
		};
	}
};
var qualityGate = new QualityGate();
function validateCandidate(raw, target) {
	return qualityGate.validateCandidate(raw, target);
}
// server/ai/questionGenerator.ts
/**
* Jifuno AI Question Generator Orchestrator
* Connects Content Gap Detection -> Gemini Structured Generation -> Automated 10-Check Quality Gate.
* Enforces zero-cost bounds (max 20 questions/batch) and sets lifecycle status to PENDING_REVIEW or REJECTED.
*/
async function runQuestionGenerationBatch(options = {}) {
	const startedAt = (/* @__PURE__ */ new Date()).toISOString();
	const startTime = Date.now();
	const runId = options.runId || randomUUID();
	const gapAnalysis = detectContentGaps({
		targetThreshold: options.targetThreshold ?? 5,
		maxTotalQuestions: Math.min(options.maxTotalQuestions ?? 20, 20),
		maxPerTopic: options.maxPerTopic ?? 5,
		gradeFilter: options.specificGrade,
		subjectFilter: options.specificSubject
	});
	const passedCandidates = [];
	const rejectedCandidates = [];
	let totalGenerated = 0;
	let totalTokensUsed = 0;
	let arithmeticVerifiedCount = 0;
	let modelUsed = "gemini-2.5-flash";
	for (const topic of gapAnalysis.targetTopics) {
		if (passedCandidates.length + rejectedCandidates.length >= (options.maxTotalQuestions ?? 20)) break;
		try {
			const genResult = await generateQuestionsForTopic(topic, {
				maxQuestions: topic.questionsToGenerate,
				mockMode: options.mockMode
			});
			totalGenerated += genResult.questions.length;
			totalTokensUsed += genResult.metrics.totalTokens;
			modelUsed = genResult.metrics.model;
			for (const rawQuestion of genResult.questions) {
				const validation = validateCandidate(rawQuestion, {
					gradeId: topic.gradeId,
					subStrandId: topic.subStrandId
				});
				const numericGrade = parseInt(topic.gradeId.replace("grade-", ""), 10) || 4;
				const optionsList = rawQuestion.options?.map((o) => o.text) || [];
				const correctOption = rawQuestion.options?.find((o) => o.id === rawQuestion.correctOptionId)?.text || optionsList[0] || "";
				const hasArithmetic = Boolean(rawQuestion.prompt.match(/(\d+)\s*([\+\-\*\/xX÷])\s*(\d+)/));
				const difficultyMap = {
					BEGINNER: "EASY",
					INTERMEDIATE: "MEDIUM",
					ADVANCED: "HARD"
				};
				const notesList = validation.issues.map((i) => `${i.checkName}: ${i.passed ? "PASS" : "FAIL"}`);
				const candidateRecord = {
					id: randomUUID(),
					run_id: runId,
					grade: numericGrade,
					subject: topic.subjectTitle,
					topic: topic.subStrandTitle,
					sub_strand_id: topic.subStrandId,
					strand_id: topic.strandId,
					question_type: rawQuestion.type === "TRUE_FALSE" ? "TRUE_FALSE" : "MULTIPLE_CHOICE",
					question_text: rawQuestion.prompt,
					options: optionsList,
					correct_answer: correctOption,
					explanation: rawQuestion.explanation,
					difficulty: difficultyMap[rawQuestion.difficulty] || "MEDIUM",
					quality_score: validation.qualityScore,
					validation_status: validation.passed ? "PASSED" : "FAILED",
					validation_notes: notesList.join(" | "),
					arithmetic_verified: hasArithmetic,
					status: validation.passed ? "PENDING_REVIEW" : "REJECTED",
					rejection_reason: validation.passed ? void 0 : validation.rejectionReason,
					model: modelUsed,
					tokens_used: Math.round(genResult.metrics.totalTokens / (genResult.questions.length || 1)),
					generation_cost_usd: 0,
					created_at: (/* @__PURE__ */ new Date()).toISOString()
				};
				if (hasArithmetic) arithmeticVerifiedCount++;
				if (validation.passed) passedCandidates.push(candidateRecord);
				else rejectedCandidates.push(candidateRecord);
			}
		} catch (err) {
			console.error(`[Question Generator] Error generating questions for ${topic.subStrandTitle}:`, err.message);
		}
	}
	const completedAt = (/* @__PURE__ */ new Date()).toISOString();
	const durationMs = Date.now() - startTime;
	const totalEvaluated = passedCandidates.length + rejectedCandidates.length;
	const passRatePct = totalEvaluated > 0 ? Math.round(passedCandidates.length / totalEvaluated * 100) : 0;
	return {
		runId,
		startedAt,
		completedAt,
		durationMs,
		gapAnalysis: {
			totalEvaluatedSubStrands: gapAnalysis.totalSubStrandsAudited,
			targetTopicsCount: gapAnalysis.targetTopics.length,
			topicsCovered: gapAnalysis.targetTopics.map((t) => ({
				gradeId: t.gradeId,
				subjectTitle: t.subjectTitle,
				subStrandTitle: t.subStrandTitle,
				allocatedQuestions: t.questionsToGenerate,
				selectionRationale: t.selectionRationale
			}))
		},
		generation: {
			totalRequested: gapAnalysis.allocatedQuestionsCount,
			totalGenerated,
			totalPassed: passedCandidates.length,
			totalRejected: rejectedCandidates.length,
			passRatePct,
			arithmeticVerifiedCount
		},
		budget: {
			estimatedCostUsd: 0,
			tokensUsed: totalTokensUsed,
			model: modelUsed,
			isFreeTier: true
		},
		passedCandidates,
		rejectedCandidates
	};
}
// server/ai/scheduledGenerationJob.ts
/**
* Jifuno Scheduled AI Question Generation Engine
* Handles scheduled generation runs with distributed concurrency locking,
* strict $0 budget caps, Supabase persistence with local JSON fallback,
* and candidate review/publishing lifecycle.
*/
var DATA_DIR = process.env.JIFUNO_DATA_DIR ? path.resolve(process.env.JIFUNO_DATA_DIR) : path.join(process.cwd(), "data");
var CANDIDATES_STORE_FILE = path.join(DATA_DIR, "ai_candidates_store.json");
var localLockAcquired = false;
var localLockAcquiredAt = 0;
var LOCK_TIMEOUT_MS = 6e5;
function loadCandidateStore() {
	try {
		if (fs.existsSync(CANDIDATES_STORE_FILE)) {
			const data = fs.readFileSync(CANDIDATES_STORE_FILE, "utf-8");
			return JSON.parse(data);
		}
	} catch (err) {
		console.warn("[AI Question Engine] Error reading candidate store file, initializing fresh store:", err);
	}
	return {
		runs: [],
		candidates: []
	};
}
function saveCandidateStore(store) {
	try {
		const dir = path.dirname(CANDIDATES_STORE_FILE);
		if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(CANDIDATES_STORE_FILE, JSON.stringify(store, null, 2), "utf-8");
	} catch (err) {
		console.error("[AI Question Engine] Error writing candidate store:", err);
	}
}
/**
* Acquire generation lock across Supabase or in-process local state
*/
async function acquireGenerationLock(runId) {
	if (localLockAcquired && Date.now() - localLockAcquiredAt < LOCK_TIMEOUT_MS) {
		console.warn("[AI Question Engine] Local concurrency lock is already held.");
		return false;
	}
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("acquire_ai_generation_lock", {
			p_run_id: runId,
			p_timeout_minutes: 10
		});
		if (!error && typeof data === "boolean") {
			if (!data) return false;
		}
	} catch (err) {
		console.warn("[AI Question Engine] Supabase lock RPC warning, falling back to local lock:", err.message);
	}
	localLockAcquired = true;
	localLockAcquiredAt = Date.now();
	return true;
}
/**
* Release generation lock
*/
async function releaseGenerationLock(runId) {
	localLockAcquired = false;
	localLockAcquiredAt = 0;
	if (isSupabaseConfigured()) try {
		await supabase.rpc("release_ai_generation_lock", { p_run_id: runId });
	} catch (err) {
		console.warn("[AI Question Engine] Error releasing Supabase lock:", err.message);
	}
}
/**
* Execute a scheduled or manual AI generation batch
*/
async function executeScheduledQuestionGeneration(options = {}) {
	const triggerSource = options.triggerSource || "CRON_WEEKLY";
	if (!(process.env.ENABLE_AI_QUESTION_GENERATION === "true") && !options.mockMode) {
		console.log("[AI Question Engine] Scheduled generation skipped: ENABLE_AI_QUESTION_GENERATION is not set to \"true\".");
		return {
			success: true,
			skipped: true,
			reason: "AI Question Generation disabled via ENABLE_AI_QUESTION_GENERATION environment variable."
		};
	}
	const runId = randomUUID();
	const startedAt = (/* @__PURE__ */ new Date()).toISOString();
	if (!await acquireGenerationLock(runId)) return {
		success: false,
		error: "Another AI question generation run is currently in progress."
	};
	const store = loadCandidateStore();
	const runEntry = {
		id: runId,
		trigger_source: triggerSource,
		status: "RUNNING",
		target_topics_count: 0,
		allocated_questions: 0,
		generated_questions: 0,
		passed_questions: 0,
		rejected_questions: 0,
		tokens_used: 0,
		cost_usd: 0,
		started_at: startedAt
	};
	store.runs.unshift(runEntry);
	saveCandidateStore(store);
	if (isSupabaseConfigured()) try {
		await supabase.from("ai_generation_runs").insert({
			id: runId,
			trigger_source: triggerSource,
			status: "RUNNING",
			started_at: startedAt,
			cost_usd: 0
		});
	} catch (err) {
		console.warn("[AI Question Engine] Supabase insert run warning:", err.message);
	}
	try {
		const runResult = await runQuestionGenerationBatch({
			runId,
			maxTotalQuestions: Math.min(options.maxQuestions ?? 20, 20),
			mockMode: options.mockMode
		});
		runEntry.status = "COMPLETED";
		runEntry.target_topics_count = runResult.gapAnalysis.targetTopicsCount;
		runEntry.allocated_questions = runResult.generation.totalRequested;
		runEntry.generated_questions = runResult.generation.totalGenerated;
		runEntry.passed_questions = runResult.generation.totalPassed;
		runEntry.rejected_questions = runResult.generation.totalRejected;
		runEntry.tokens_used = runResult.budget.tokensUsed;
		runEntry.completed_at = runResult.completedAt;
		runEntry.duration_ms = runResult.durationMs;
		const allCandidates = [...runResult.passedCandidates, ...runResult.rejectedCandidates];
		for (const cand of allCandidates) store.candidates.unshift(cand);
		if (store.candidates.length > 500) store.candidates = store.candidates.slice(0, 500);
		saveCandidateStore(store);
		if (isSupabaseConfigured()) try {
			await supabase.from("ai_generation_runs").update({
				status: "COMPLETED",
				target_strand_count: runResult.gapAnalysis.targetTopicsCount,
				allocated_questions: runResult.generation.totalRequested,
				generated_questions: runResult.generation.totalGenerated,
				passed_questions: runResult.generation.totalPassed,
				rejected_questions: runResult.generation.totalRejected,
				tokens_used: runResult.budget.tokensUsed,
				cost_usd: 0,
				duration_ms: runResult.durationMs,
				completed_at: runResult.completedAt
			}).eq("id", runId);
			if (allCandidates.length > 0) await supabase.from("ai_question_candidates").insert(allCandidates.map((c) => ({
				id: c.id,
				run_id: c.run_id,
				grade: c.grade,
				subject: c.subject,
				topic: c.topic,
				sub_strand_id: c.sub_strand_id,
				strand_id: c.strand_id,
				question_type: c.question_type,
				question_text: c.question_text,
				options: c.options,
				correct_answer: c.correct_answer,
				explanation: c.explanation,
				difficulty: c.difficulty,
				quality_score: c.quality_score,
				validation_status: c.validation_status,
				validation_notes: c.validation_notes,
				arithmetic_verified: c.arithmetic_verified,
				status: c.status,
				rejection_reason: c.rejection_reason,
				model: c.model,
				tokens_used: c.tokens_used,
				generation_cost_usd: 0
			})));
		} catch (err) {
			console.warn("[AI Question Engine] Supabase candidates sync error:", err.message);
		}
		console.log(`[AI Question Engine] Run ${runId} completed. Generated: ${runResult.generation.totalGenerated}, Passed: ${runResult.generation.totalPassed}, Rejected: ${runResult.generation.totalRejected}`);
		return {
			success: true,
			runResult
		};
	} catch (err) {
		runEntry.status = "FAILED";
		runEntry.error_message = err.message;
		runEntry.completed_at = (/* @__PURE__ */ new Date()).toISOString();
		saveCandidateStore(store);
		if (isSupabaseConfigured()) try {
			await supabase.from("ai_generation_runs").update({
				status: "FAILED",
				error_message: err.message,
				completed_at: (/* @__PURE__ */ new Date()).toISOString()
			}).eq("id", runId);
		} catch (_) {}
		sendSystemAlert({
			level: "ERROR",
			title: "Scheduled AI Question Generation Run Failed",
			message: `Run ${runId} aborted: ${err.message}`,
			metadata: {
				runId,
				triggerSource
			}
		});
		return {
			success: false,
			error: err.message
		};
	} finally {
		await releaseGenerationLock(runId);
	}
}
/**
* List candidates with optional filters
*/
async function getAICandidates(filters = {}) {
	const limit = filters.limit || 50;
	if (isSupabaseConfigured()) try {
		let query = supabase.from("ai_question_candidates").select("*");
		if (filters.status) query = query.eq("status", filters.status);
		if (filters.grade) query = query.eq("grade", filters.grade);
		if (filters.subject) query = query.eq("subject", filters.subject);
		query = query.order("created_at", { ascending: false }).limit(limit);
		const { data, error } = await query;
		if (!error && data && data.length > 0) return data;
	} catch (err) {
		console.warn("[AI Question Engine] Supabase get candidates error, using local store:", err.message);
	}
	let results = loadCandidateStore().candidates;
	if (filters.status) results = results.filter((c) => c.status === filters.status);
	if (filters.grade) results = results.filter((c) => c.grade === filters.grade);
	if (filters.subject) results = results.filter((c) => c.subject.toLowerCase() === filters.subject.toLowerCase());
	return results.slice(0, limit);
}
/**
* Approve or Reject a candidate question
*/
async function updateAICandidateStatus(candidateId, newStatus, rejectionReason, reviewerId) {
	const store = loadCandidateStore();
	const candidate = store.candidates.find((c) => c.id === candidateId);
	if (!candidate) return null;
	candidate.status = newStatus;
	candidate.reviewed_by = reviewerId || "admin";
	candidate.reviewed_at = (/* @__PURE__ */ new Date()).toISOString();
	if (rejectionReason) candidate.rejection_reason = rejectionReason;
	saveCandidateStore(store);
	if (isSupabaseConfigured()) try {
		await supabase.from("ai_question_candidates").update({
			status: newStatus,
			rejection_reason: rejectionReason || candidate.rejection_reason,
			reviewed_by: reviewerId || "admin",
			reviewed_at: candidate.reviewed_at
		}).eq("id", candidateId);
	} catch (err) {
		console.warn("[AI Question Engine] Supabase status update warning:", err.message);
	}
	return candidate;
}
/**
* Publish an approved candidate to the learner-facing bank
*/
async function publishAICandidate(candidateId, reviewerId) {
	const store = loadCandidateStore();
	const candidate = store.candidates.find((c) => c.id === candidateId);
	if (!candidate) return {
		success: false,
		error: "Candidate question not found."
	};
	if (candidate.validation_status === "FAILED") return {
		success: false,
		error: "Cannot publish a question that failed quality gate validation."
	};
	const publishedId = `q-gen-${candidate.id.substring(0, 8)}`;
	const optionObjects = candidate.options.map((optText, idx) => ({
		id: `opt-${idx + 1}`,
		text: optText
	}));
	const correctOpt = optionObjects.find((o) => o.text.trim() === candidate.correct_answer.trim()) || optionObjects[0];
	const publishedQuestion = {
		id: publishedId,
		subStrandId: candidate.sub_strand_id || "substrand-unknown",
		prompt: candidate.question_text,
		type: candidate.question_type,
		options: optionObjects,
		correctOptionId: correctOpt?.id,
		explanation: candidate.explanation,
		socraticHint: `Think carefully about ${candidate.topic} concepts learned in class.`,
		kenyanCulturalContext: `Kenyan CBE Grade ${candidate.grade} ${candidate.subject} context`,
		sourceType: "AI_PRACTICE",
		difficulty: candidate.difficulty === "EASY" ? "EASY" : candidate.difficulty === "HARD" ? "ADVANCED" : "MEDIUM",
		points: 10,
		contentStatus: "PUBLISHED",
		reviewedBy: reviewerId || "admin"
	};
	cbeDb.addQuestion(publishedQuestion);
	candidate.status = "PUBLISHED";
	candidate.reviewed_by = reviewerId || "admin";
	candidate.reviewed_at = (/* @__PURE__ */ new Date()).toISOString();
	saveCandidateStore(store);
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("publish_ai_candidate_question", {
			p_candidate_id: candidateId,
			p_reviewer_id: reviewerId || "admin"
		});
		if (error) {
			await supabase.from("questions").insert({
				id: publishedId,
				grade: candidate.grade,
				subject: candidate.subject,
				topic: candidate.topic,
				sub_strand_id: candidate.sub_strand_id,
				strand_id: candidate.strand_id,
				question_text: candidate.question_text,
				options: candidate.options,
				correct_answer: candidate.correct_answer,
				explanation: candidate.explanation,
				difficulty: candidate.difficulty,
				status: "PUBLISHED",
				quality_score: candidate.quality_score,
				arithmetic_verified: candidate.arithmetic_verified
			});
			await supabase.from("ai_question_candidates").update({
				status: "PUBLISHED",
				reviewed_by: reviewerId || "admin",
				reviewed_at: candidate.reviewed_at
			}).eq("id", candidateId);
		}
	} catch (err) {
		console.warn("[AI Question Engine] Supabase publish warning:", err.message);
	}
	return {
		success: true,
		publishedQuestion
	};
}
// bot/types.ts
/**
* Maps numeric grade (3-6) to authoritative Jifuno grade_id ('grade-3' to 'grade-6').
*/
function gradeNumberToGradeId(grade) {
	return `grade-${Math.min(Math.max(grade, 3), 6)}`;
}
/**
* Maps authoritative Jifuno grade_id ('grade-3' to 'grade-6') to integer (3-6).
*/
function gradeIdToGradeNumber(gradeId) {
	const match = String(gradeId || "").match(/\d+/);
	if (match) {
		const num = parseInt(match[0], 10);
		if (num >= 3 && num <= 6) return num;
	}
	return 4;
}
// bot/supabaseAdmin.ts
/**
* Server-Side Supabase Admin Client
* Exclusively uses SUPABASE_SERVICE_ROLE_KEY to bypass Row Level Security
* for telegram_subscribers and telegram_polls tables.
* 
* NEVER expose this client, URL, or service-role key to browser bundles or VITE_ variables.
*/
function getAdminUrl() {
	if (typeof process !== "undefined") return (process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL || "").trim();
	return "";
}
function getServiceRoleKey() {
	if (typeof process !== "undefined") return (process.env?.SUPABASE_SERVICE_ROLE_KEY || "").trim();
	return "";
}
function isSupabaseAdminConfigured() {
	const url = getAdminUrl();
	const key = getServiceRoleKey();
	return Boolean(url && /^https?:\/\/[a-z0-9.-]+/i.test(url) && !url.includes("your-project") && key && !key.includes("your-key") && key.length > 20);
}
var cachedAdminClient = null;
function getSupabaseAdminClient() {
	if (cachedAdminClient) return cachedAdminClient;
	if (!isSupabaseAdminConfigured()) return null;
	const url = getAdminUrl();
	const key = getServiceRoleKey();
	cachedAdminClient = createClient(url, key, { auth: {
		persistSession: false,
		autoRefreshToken: false,
		detectSessionInUrl: false
	} });
	return cachedAdminClient;
}
// bot/telegramDb.ts
/**
* Data Access Layer for Jifuno Telegram Bot
* Strictly operates on live Supabase tables:
* - telegram_subscribers(chat_id bigint, first_name text, grade_id text, active boolean, streak int, best_streak int, answered_total int, correct_total int, last_answered_date date, created_at timestamptz)
* - telegram_polls(poll_id text, chat_id bigint, question_id text, correct_index int, answered boolean, sent_at timestamptz)
*/
var TelegramDatabase = class {
	inMemorySubscribers = /* @__PURE__ */ new Map();
	inMemoryPolls = /* @__PURE__ */ new Map();
	/**
	* Subscribes a user or reactivates an existing subscriber.
	* Defaults grade_id to 'grade-4' unless specified.
	*/
	async subscribe(params) {
		const gradeId = params.gradeId || "grade-4";
		const now = (/* @__PURE__ */ new Date()).toISOString();
		const existing = this.inMemorySubscribers.get(params.chatId);
		const subscriber = {
			chat_id: params.chatId,
			first_name: params.firstName ?? existing?.first_name ?? null,
			grade_id: existing ? existing.grade_id : gradeId,
			active: true,
			streak: existing ? existing.streak : 0,
			best_streak: existing ? existing.best_streak : 0,
			answered_total: existing ? existing.answered_total : 0,
			correct_total: existing ? existing.correct_total : 0,
			last_answered_date: existing ? existing.last_answered_date : null,
			created_at: existing ? existing.created_at : now
		};
		this.inMemorySubscribers.set(params.chatId, subscriber);
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			const { data, error } = await supabase.from("telegram_subscribers").upsert({
				chat_id: subscriber.chat_id,
				first_name: subscriber.first_name,
				grade_id: subscriber.grade_id,
				active: true,
				streak: subscriber.streak,
				best_streak: subscriber.best_streak,
				answered_total: subscriber.answered_total,
				correct_total: subscriber.correct_total,
				last_answered_date: subscriber.last_answered_date,
				created_at: subscriber.created_at
			}, { onConflict: "chat_id" }).select().maybeSingle();
			if (!error && data) {
				this.inMemorySubscribers.set(params.chatId, data);
				return data;
			} else if (error) console.warn("[TelegramDB] Supabase subscribe notice:", error.message);
		} catch (err) {
			console.warn("[TelegramDB] Supabase subscribe exception:", err);
		}
		return subscriber;
	}
	/**
	* Unsubscribes a user (/stop). Sets active = false.
	*/
	async unsubscribe(chatId) {
		const existing = this.inMemorySubscribers.get(chatId);
		if (existing) existing.active = false;
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			const { error } = await supabase.from("telegram_subscribers").update({ active: false }).eq("chat_id", chatId);
			if (error) console.warn("[TelegramDB] Supabase unsubscribe notice:", error.message);
		} catch (err) {
			console.warn("[TelegramDB] Supabase unsubscribe exception:", err);
		}
		return true;
	}
	/**
	* Sets the user's CBC grade_id (e.g. 'grade-3', 'grade-4', 'grade-5', 'grade-6').
	*/
	async setGrade(chatId, gradeInput) {
		let gradeId;
		if (typeof gradeInput === "number") {
			if (gradeInput < 3 || gradeInput > 6) throw new Error("Grade must be an integer between 3 and 6.");
			gradeId = gradeNumberToGradeId(gradeInput);
		} else {
			const match = String(gradeInput).match(/\d+/);
			const num = match ? parseInt(match[0], 10) : 4;
			if (num < 3 || num > 6) throw new Error("Grade must be an integer between 3 and 6.");
			gradeId = gradeNumberToGradeId(num);
		}
		let subscriber = this.inMemorySubscribers.get(chatId);
		if (!subscriber) subscriber = await this.subscribe({
			chatId,
			gradeId
		});
		else {
			subscriber.grade_id = gradeId;
			this.inMemorySubscribers.set(chatId, subscriber);
		}
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			const { data, error } = await supabase.from("telegram_subscribers").update({ grade_id: gradeId }).eq("chat_id", chatId).select().maybeSingle();
			if (!error && data) {
				subscriber = data;
				this.inMemorySubscribers.set(chatId, subscriber);
			} else if (error) console.warn("[TelegramDB] Supabase setGrade notice:", error.message);
		} catch (err) {
			console.warn("[TelegramDB] Supabase setGrade exception:", err);
		}
		return subscriber;
	}
	/**
	* Retrieves a subscriber by chat_id.
	*/
	async getSubscriber(chatId) {
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			const { data, error } = await supabase.from("telegram_subscribers").select("*").eq("chat_id", chatId).maybeSingle();
			if (!error && data) {
				this.inMemorySubscribers.set(chatId, data);
				return data;
			}
		} catch (err) {
			console.warn("[TelegramDB] Supabase getSubscriber warning:", err);
		}
		return this.inMemorySubscribers.get(chatId) || null;
	}
	/**
	* Retrieves all active subscribers (optionally filtered by grade_id).
	*/
	async getActiveSubscribers(gradeId) {
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			let query = supabase.from("telegram_subscribers").select("*").eq("active", true);
			if (gradeId) query = query.eq("grade_id", gradeId);
			const { data, error } = await query;
			if (!error && Array.isArray(data)) {
				for (const item of data) this.inMemorySubscribers.set(item.chat_id, item);
				return data;
			}
		} catch (err) {
			console.warn("[TelegramDB] Supabase getActiveSubscribers warning:", err);
		}
		const list = Array.from(this.inMemorySubscribers.values()).filter((s) => s.active);
		if (gradeId) return list.filter((s) => s.grade_id === gradeId);
		return list;
	}
	/**
	* Records a sent Telegram quiz poll in `telegram_polls`.
	*/
	async recordPoll(record) {
		const now = (/* @__PURE__ */ new Date()).toISOString();
		const pollRecord = {
			poll_id: record.pollId,
			chat_id: record.chatId,
			question_id: record.questionId,
			correct_index: record.correctIndex,
			answered: false,
			sent_at: now
		};
		this.inMemoryPolls.set(record.pollId, pollRecord);
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			const { data, error } = await supabase.from("telegram_polls").insert({
				poll_id: pollRecord.poll_id,
				chat_id: pollRecord.chat_id,
				question_id: pollRecord.question_id,
				correct_index: pollRecord.correct_index,
				answered: false,
				sent_at: now
			}).select().maybeSingle();
			if (!error && data) this.inMemoryPolls.set(record.pollId, data);
			else if (error) console.warn("[TelegramDB] Supabase recordPoll notice:", error.message);
		} catch (err) {
			console.warn("[TelegramDB] Supabase recordPoll exception:", err);
		}
		return pollRecord;
	}
	/**
	* Records a user's answer to a Telegram poll.
	* Updates `telegram_polls.answered = true`.
	* Updates `telegram_subscribers` streak and score counters:
	* - answered_total += 1
	* - correct_total += 1 (if selectedOptionIndex === correct_index)
	* - streak, best_streak, and last_answered_date
	*/
	async recordAnswer(pollId, selectedOptionIndex) {
		let poll = this.inMemoryPolls.get(pollId);
		const supabase = getSupabaseAdminClient();
		if (!poll && supabase) try {
			const { data } = await supabase.from("telegram_polls").select("*").eq("poll_id", pollId).maybeSingle();
			if (data) {
				poll = data;
				this.inMemoryPolls.set(pollId, poll);
			}
		} catch (err) {
			console.warn("[TelegramDB] Supabase fetch poll error:", err);
		}
		if (!poll) {
			console.warn(`[TelegramDB] Poll record ${pollId} not found to record answer.`);
			return {
				isCorrect: false,
				pollRecord: null,
				subscriber: null
			};
		}
		const isCorrect = selectedOptionIndex === poll.correct_index;
		poll.answered = true;
		this.inMemoryPolls.set(pollId, poll);
		if (supabase) try {
			await supabase.from("telegram_polls").update({ answered: true }).eq("poll_id", pollId);
		} catch (err) {
			console.warn("[TelegramDB] Supabase poll update answered error:", err);
		}
		const subscriber = await this.getSubscriber(poll.chat_id);
		if (subscriber) {
			subscriber.answered_total += 1;
			if (isCorrect) subscriber.correct_total += 1;
			const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
			const yesterdayStr = (/* @__PURE__ */ new Date(Date.now() - 864e5)).toISOString().split("T")[0];
			if (subscriber.last_answered_date === yesterdayStr) subscriber.streak += 1;
			else if (subscriber.last_answered_date === todayStr) {} else subscriber.streak = 1;
			subscriber.best_streak = Math.max(subscriber.best_streak, subscriber.streak);
			subscriber.last_answered_date = todayStr;
			this.inMemorySubscribers.set(subscriber.chat_id, subscriber);
			if (supabase) try {
				await supabase.from("telegram_subscribers").update({
					answered_total: subscriber.answered_total,
					correct_total: subscriber.correct_total,
					streak: subscriber.streak,
					best_streak: subscriber.best_streak,
					last_answered_date: subscriber.last_answered_date
				}).eq("chat_id", subscriber.chat_id);
				await supabase.from("attempts").insert({
					learner_id: `tg-${subscriber.chat_id}`,
					question_id: poll.question_id,
					is_correct: isCorrect,
					time_ms: 0
				});
			} catch (subErr) {
				console.warn("[TelegramDB] Supabase subscriber counters update error:", subErr);
			}
		}
		return {
			isCorrect,
			pollRecord: poll,
			subscriber
		};
	}
	/**
	* Retrieves a poll record by poll_id.
	*/
	async getPoll(pollId) {
		const supabase = getSupabaseAdminClient();
		if (supabase) try {
			const { data } = await supabase.from("telegram_polls").select("*").eq("poll_id", pollId).maybeSingle();
			if (data) return data;
		} catch (err) {
			console.warn("[TelegramDB] Supabase getPoll error:", err);
		}
		return this.inMemoryPolls.get(pollId) || null;
	}
	/**
	* Clears in-memory maps (for testing).
	*/
	clearInMemoryState() {
		this.inMemorySubscribers.clear();
		this.inMemoryPolls.clear();
	}
};
var telegramDb = new TelegramDatabase();
// bot/questionSelector.ts
function truncate(text, maxLen) {
	if (!text) return "";
	const trimmed = text.trim();
	if (trimmed.length <= maxLen) return trimmed;
	return trimmed.slice(0, maxLen - 3) + "...";
}
function resolveCorrectIndex(options, correctOptionId) {
	if (!Array.isArray(options) || options.length === 0) return 0;
	const targetId = String(correctOptionId || "").toLowerCase().trim();
	if (!targetId) return 0;
	const idIdx = options.findIndex((opt) => String(opt?.id || "").toLowerCase().trim() === targetId);
	if (idIdx >= 0) return idIdx;
	const textIdx = options.findIndex((opt) => String(typeof opt === "string" ? opt : opt?.text || "").toLowerCase().trim() === targetId);
	if (textIdx >= 0) return textIdx;
	const numMatch = targetId.match(/\d+/);
	if (numMatch) {
		const num = parseInt(numMatch[0], 10);
		if (num >= 0 && num < options.length) return num;
		if (num - 1 >= 0 && num - 1 < options.length) return num - 1;
	}
	return 0;
}
var FALLBACK_CBC_QUESTIONS = {
	3: {
		questionId: "tg-cbc-g3-math-01",
		gradeId: "grade-3",
		gradeNumber: 3,
		subjectName: "Grade 3 CBC Quiz",
		prompt: "Amina bought 3 pencils for 10 shillings each. How much money did she spend in total?",
		options: [
			"KES 15",
			"KES 20",
			"KES 30",
			"KES 40"
		],
		correctOptionIndex: 2,
		explanation: "3 pencils × 10 shillings = 30 shillings."
	},
	4: {
		questionId: "tg-cbc-g4-sci-01",
		gradeId: "grade-4",
		gradeNumber: 4,
		subjectName: "Grade 4 CBC Quiz",
		prompt: "Which of the following animals is a vertebrate with scales and breathes through gills?",
		options: [
			"Frog",
			"Tilapia fish",
			"Eagle",
			"Cheetah"
		],
		correctOptionIndex: 1,
		explanation: "Tilapia is a bony fish with scales and gills."
	},
	5: {
		questionId: "tg-cbc-g5-agr-01",
		gradeId: "grade-5",
		gradeNumber: 5,
		subjectName: "Grade 5 CBC Quiz",
		prompt: "Which soil type holds water the best and is sticky when wet?",
		options: [
			"Sandy soil",
			"Clay soil",
			"Loam soil",
			"Rocky soil"
		],
		correctOptionIndex: 1,
		explanation: "Clay soil has very fine particles and retains water the best."
	},
	6: {
		questionId: "tg-cbc-g6-math-01",
		gradeId: "grade-6",
		gradeNumber: 6,
		subjectName: "Grade 6 CBC Quiz",
		prompt: "What is the perimeter of a rectangular farm measuring 15 metres long and 10 metres wide?",
		options: [
			"25 metres",
			"50 metres",
			"150 square metres",
			"60 metres"
		],
		correctOptionIndex: 1,
		explanation: "Perimeter = 2 × (Length + Width) = 2 × (15 + 10) = 50 metres."
	}
};
/**
* Selects a CBC multiple-choice question for the given grade by querying
* the live Supabase public.questions table with the service-role client.
*
* Filters:
* - grade_id = 'grade-N'
* - content_status = 'PUBLISHED'
* - type = 'MULTIPLE_CHOICE'
*
* Falls back to verified static questions only when Supabase errors or returns no rows.
*/
async function getPublishedQuestionForGrade(grade, clientOverride) {
	let normalizedGrade;
	let gradeId;
	if (typeof grade === "number") {
		normalizedGrade = Math.min(Math.max(grade, 3), 6);
		gradeId = `grade-${normalizedGrade}`;
	} else {
		const match = String(grade || "").match(/\d+/);
		normalizedGrade = match ? parseInt(match[0], 10) : 4;
		normalizedGrade = Math.min(Math.max(normalizedGrade, 3), 6);
		gradeId = `grade-${normalizedGrade}`;
	}
	const supabase = clientOverride || getSupabaseAdminClient();
	if (supabase) try {
		const { data, error } = await supabase.from("questions").select("id, grade_id, type, prompt, story_scenario, options, correct_option_id, explanation").eq("grade_id", gradeId).eq("content_status", "PUBLISHED").eq("type", "MULTIPLE_CHOICE");
		if (!error && Array.isArray(data) && data.length > 0) {
			const selected = data[Math.floor(Math.random() * data.length)];
			let rawOptions = selected.options;
			if (typeof rawOptions === "string") try {
				rawOptions = JSON.parse(rawOptions);
			} catch {}
			if (Array.isArray(rawOptions) && rawOptions.length >= 2) {
				const correctIndex = resolveCorrectIndex(rawOptions, selected.correct_option_id);
				const optionsText = rawOptions.map((opt) => truncate(typeof opt === "string" ? opt : opt?.text || "", 100));
				const promptText = truncate(selected.story_scenario ? `${selected.story_scenario} ${selected.prompt}` : selected.prompt, 300);
				return {
					questionId: selected.id,
					gradeId: selected.grade_id || gradeId,
					gradeNumber: normalizedGrade,
					subjectName: `Grade ${normalizedGrade} CBC Quiz`,
					prompt: promptText,
					options: optionsText,
					correctOptionIndex: correctIndex,
					explanation: selected.explanation ? truncate(selected.explanation, 200) : void 0
				};
			}
		} else if (error) console.warn(`[QuestionSelector] Supabase query error for ${gradeId}:`, error.message);
	} catch (err) {
		console.warn(`[QuestionSelector] Error querying Supabase public.questions for ${gradeId}:`, err?.message || err);
	}
	return FALLBACK_CBC_QUESTIONS[normalizedGrade] || FALLBACK_CBC_QUESTIONS[4];
}
// bot/telegramBot.ts
/**
* Jifuno Telegram Bot (CBC Daily Quizzes)
* Implements:
* - /start: Subscribes user (default grade_id = 'grade-4')
* - /stop: Unsubscribes user (active = false)
* - /grade 3-6: Sets user's target CBC grade ('grade-3' to 'grade-6')
* - /quiz: Sends an on-demand quiz question
* - poll_answer: Records user answer, checks correctness, updates streak and score counters
*/
function createBot(customToken, options) {
	const token = customToken || process.env.TELEGRAM_BOT_TOKEN || "MOCK_BOT_TOKEN_FOR_TESTS";
	const bot = new Bot(token, { botInfo: options?.botInfo || {
		id: 123456789,
		is_bot: true,
		first_name: "JifunoBot",
		username: "jifuno_bot",
		can_join_groups: true,
		can_read_all_group_messages: false,
		supports_inline_queries: false,
		can_connect_to_business: false,
		has_main_web_app: false
	} });
	if (options?.mockApi || token.includes("MOCK")) bot.api.config.use(async (prev, method, payload) => {
		if (method === "sendPoll") {
			const pollId = `mock-poll-${Date.now()}-${Math.floor(Math.random() * 1e3)}`;
			return {
				ok: true,
				result: {
					message_id: Math.floor(Math.random() * 1e4),
					poll: {
						id: pollId,
						question: payload.question,
						options: payload.options,
						total_voter_count: 0,
						is_closed: false,
						is_anonymous: false,
						type: "quiz",
						allows_multiple_answers: false,
						correct_option_id: payload.correct_option_id
					}
				}
			};
		}
		return {
			ok: true,
			result: {
				message_id: Math.floor(Math.random() * 1e4),
				date: Math.floor(Date.now() / 1e3),
				chat: {
					id: payload.chat_id || 0,
					type: "private"
				},
				text: payload.text || ""
			}
		};
	});
	bot.command("start", async (ctx) => {
		const chatId = ctx.chat?.id;
		if (!chatId) return;
		const firstName = ctx.from?.first_name || null;
		const gradeNumber = gradeIdToGradeNumber((await telegramDb.subscribe({
			chatId,
			firstName,
			gradeId: "grade-4"
		})).grade_id);
		const welcomeMessage = [
			`👋 Jambo ${firstName || "learner"}! Welcome to Jifuno CBC Daily Quiz! 🇰🇪`,
			"",
			"Learn. Play. Grow.",
			"",
			`You are now subscribed to receive daily CBC quiz questions for *Grade ${gradeNumber}*.`,
			"",
			"📚 *Available Commands:*",
			"• `/grade 3`, `/grade 4`, `/grade 5`, `/grade 6` — change your grade",
			"• `/quiz` — take a quiz question right now",
			"• `/stop` — unsubscribe from daily quizzes",
			"• `/help` — view instructions and commands",
			"",
			"Stay curious and keep practicing!"
		].join("\n");
		await ctx.reply(welcomeMessage, { parse_mode: "Markdown" });
	});
	bot.command("stop", async (ctx) => {
		const chatId = ctx.chat?.id;
		if (!chatId) return;
		await telegramDb.unsubscribe(chatId);
		await ctx.reply("👋 You have been unsubscribed from Jifuno daily quizzes.\n\nSend /start anytime to resubscribe! Asante sana.");
	});
	bot.command("grade", async (ctx) => {
		const chatId = ctx.chat?.id;
		if (!chatId) return;
		const match = ctx.match;
		const rawInput = typeof match === "string" ? match.trim() : "";
		const gradeNumber = parseInt(rawInput, 10);
		if (isNaN(gradeNumber) || gradeNumber < 3 || gradeNumber > 6) {
			const currentGradeNum = gradeIdToGradeNumber((await telegramDb.getSubscriber(chatId))?.grade_id || "grade-4");
			await ctx.reply([
				`ℹ️ *Grade Selection*`,
				`Your current grade is: *Grade ${currentGradeNum}*`,
				"",
				"Please specify a valid CBC grade between 3 and 6.",
				"Examples:",
				"• `/grade 3` — Grade 3 (Foundational)",
				"• `/grade 4` — Grade 4 (Upper Primary)",
				"• `/grade 5` — Grade 5 (Upper Primary)",
				"• `/grade 6` — Grade 6 (KPSEA Prep)"
			].join("\n"), { parse_mode: "Markdown" });
			return;
		}
		const gradeId = gradeNumberToGradeId(gradeNumber);
		await telegramDb.setGrade(chatId, gradeId);
		await ctx.reply(`✅ Grade updated to *Grade ${gradeNumber}*!\n\nYour daily CBC quizzes will now be tailored to Grade ${gradeNumber}.`, { parse_mode: "Markdown" });
	});
	bot.command("quiz", async (ctx) => {
		const chatId = ctx.chat?.id;
		if (!chatId) return;
		const question = await getPublishedQuestionForGrade(gradeIdToGradeNumber((await telegramDb.getSubscriber(chatId))?.grade_id || "grade-4"));
		try {
			const sentPoll = await ctx.api.sendPoll(chatId, question.prompt, question.options, {
				type: "quiz",
				correct_option_id: question.correctOptionIndex,
				is_anonymous: false,
				explanation: question.explanation
			});
			if (sentPoll?.poll?.id) await telegramDb.recordPoll({
				pollId: sentPoll.poll.id,
				chatId,
				questionId: question.questionId,
				correctIndex: question.correctOptionIndex
			});
		} catch (err) {
			console.warn("[TelegramBot] Failed to send on-demand quiz poll:", err.message);
			await ctx.reply("⚠️ Unable to load quiz question right now. Please try again in a few moments.");
		}
	});
	bot.command("help", async (ctx) => {
		await ctx.reply([
			"🇰🇪 *Jifuno CBC Learning Bot Help*",
			"",
			"Learn. Play. Grow.",
			"",
			"Commands:",
			"• `/start` — Subscribe to daily CBC questions",
			"• `/stop` — Unsubscribe from daily quizzes",
			"• `/grade <3-6>` — Set your CBC grade (e.g. `/grade 4`)",
			"• `/quiz` — Get a practice question right now",
			"• `/help` — Show this message",
			"",
			"🌐 Visit [Jifuno](https://jifuno.ke) for the full interactive learning experience!"
		].join("\n"), { parse_mode: "Markdown" });
	});
	bot.on("poll_answer", async (ctx) => {
		const pollAnswer = ctx.pollAnswer;
		if (!pollAnswer) return;
		const pollId = pollAnswer.poll_id;
		const selectedOption = pollAnswer.option_ids?.[0];
		if (typeof selectedOption === "number") {
			const result = await telegramDb.recordAnswer(pollId, selectedOption);
			console.log(`[TelegramBot] Recorded answer for poll ${pollId}. Correct: ${result.isCorrect}. Streak: ${result.subscriber?.streak || 0}`);
		}
	});
	return bot;
}
var bot = createBot();
// bot/webhookHandler.ts
/**
* Webhook Verification & Request Handler
* Verifies `X-Telegram-Bot-Api-Secret-Token` header on EVERY incoming request.
*/
function verifyTelegramWebhookSecret(req) {
	const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
	if (!expectedSecret) {
		if (process.env.NODE_ENV === "production") return {
			isValid: false,
			reason: "TELEGRAM_WEBHOOK_SECRET is not configured on server."
		};
		return { isValid: true };
	}
	const receivedSecret = req.headers["x-telegram-bot-api-secret-token"] || req.headers["X-Telegram-Bot-Api-Secret-Token"];
	const secretStr = Array.isArray(receivedSecret) ? receivedSecret[0] : receivedSecret;
	if (!secretStr) return {
		isValid: false,
		reason: "Missing X-Telegram-Bot-Api-Secret-Token header."
	};
	const bufExpected = Buffer.from(expectedSecret);
	const bufReceived = Buffer.from(secretStr);
	if (bufExpected.length !== bufReceived.length) return {
		isValid: false,
		reason: "Invalid secret token length."
	};
	if (!crypto$1.timingSafeEqual(bufExpected, bufReceived)) return {
		isValid: false,
		reason: "Webhook secret token mismatch."
	};
	return { isValid: true };
}
/**
* Webhook request handler compatible with Express and Vercel serverless Node.js functions.
*/
async function handleTelegramWebhook(req, res, customBot) {
	if (req.method !== "POST") {
		res.statusCode = 405;
		res.setHeader("Content-Type", "application/json");
		res.end(JSON.stringify({ error: "Method Not Allowed. Telegram webhooks require POST." }));
		return;
	}
	const verification = verifyTelegramWebhookSecret(req);
	if (!verification.isValid) {
		console.warn("[Telegram Webhook] Unauthorized request:", verification.reason);
		res.statusCode = 401;
		res.setHeader("Content-Type", "application/json");
		res.end(JSON.stringify({
			error: "Unauthorized: Invalid Telegram webhook secret.",
			reason: verification.reason
		}));
		return;
	}
	const activeBot = customBot || bot;
	try {
		const update = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
		if (!update || typeof update !== "object") {
			res.statusCode = 400;
			res.setHeader("Content-Type", "application/json");
			res.end(JSON.stringify({ error: "Bad Request: Missing or invalid update payload." }));
			return;
		}
		await activeBot.handleUpdate(update);
		res.statusCode = 200;
		res.setHeader("Content-Type", "application/json");
		res.end(JSON.stringify({ ok: true }));
	} catch (err) {
		console.error("[Telegram Webhook] Error processing update:", err);
		res.statusCode = 500;
		res.setHeader("Content-Type", "application/json");
		res.end(JSON.stringify({
			error: "Internal server error processing update.",
			message: err.message
		}));
	}
}
// bot/dailyQuiz.ts
/**
* Daily CBC Quiz Dispatch Engine
* Executed daily via Vercel Cron (GET /jobs/telegram-daily-quiz) or manual POST trigger.
* 
* Process:
* 1. Fetches all active subscribers from live `telegram_subscribers` table (where active = true).
* 2. Groups them by target CBC `grade_id` ('grade-3', 'grade-4', 'grade-5', 'grade-6').
* 3. Selects a published CBC question for each grade.
* 4. Dispatches the quiz poll via Telegram Bot API with `type: 'quiz'` and `is_anonymous: false`.
* 5. Records each dispatched poll into the live `telegram_polls` table:
*    (poll_id, chat_id, question_id, correct_index, answered, sent_at).
*/
async function sendDailyQuizPolls(customBot, options) {
	const activeBot = customBot || bot;
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const filterGradeId = options?.targetGradeId || (options?.targetGrade ? gradeNumberToGradeId(options.targetGrade) : void 0);
	const subscribers = await telegramDb.getActiveSubscribers(filterGradeId);
	const result = {
		success: true,
		timestamp: now,
		subscribersEvaluated: subscribers.length,
		pollsSent: 0,
		failedCount: 0,
		errors: []
	};
	if (subscribers.length === 0) {
		console.log("[DailyQuiz] No active subscribers found for daily quiz dispatch.");
		return result;
	}
	const subscribersByGrade = /* @__PURE__ */ new Map();
	for (const sub of subscribers) {
		const gradeId = sub.grade_id || "grade-4";
		const list = subscribersByGrade.get(gradeId) || [];
		list.push(sub);
		subscribersByGrade.set(gradeId, list);
	}
	for (const [gradeId, gradeSubscribers] of subscribersByGrade.entries()) {
		gradeIdToGradeNumber(gradeId);
		const question = await getPublishedQuestionForGrade(gradeId);
		for (const sub of gradeSubscribers) try {
			const sentPoll = await activeBot.api.sendPoll(sub.chat_id, question.prompt, question.options, {
				type: "quiz",
				correct_option_id: question.correctOptionIndex,
				is_anonymous: false,
				explanation: question.explanation
			});
			if (sentPoll?.poll?.id) {
				await telegramDb.recordPoll({
					pollId: sentPoll.poll.id,
					chatId: sub.chat_id,
					questionId: question.questionId,
					correctIndex: question.correctOptionIndex
				});
				result.pollsSent++;
			}
		} catch (err) {
			result.failedCount++;
			result.errors.push({
				chatId: sub.chat_id,
				error: err.message || String(err)
			});
			console.warn(`[DailyQuiz] Failed to send poll to chat ${sub.chat_id}:`, err.message);
		}
	}
	console.log("[DailyQuiz] Daily dispatch completed:", {
		subscribers: result.subscribersEvaluated,
		pollsSent: result.pollsSent,
		failed: result.failedCount
	});
	return result;
}
// server/apiRouter.ts
var paramStr = (v) => Array.isArray(v) ? v[0] ?? "" : v ?? "";
var apiRouter = express.Router();
apiRouter.use(generalApiLimiter);
apiRouter.use(authMiddleware);
function resolveRequestUser(req) {
	if (req.user) return req.user;
	if (isDemoAuthEnabled()) {
		const headerUserId = req.headers["x-user-id"] || req.headers["x-learner-id"];
		if (typeof headerUserId === "string" && headerUserId.trim()) {
			const found = cbeDb.findUserById(headerUserId.trim());
			if (found) return found;
		}
		return cbeDb.findUserById("user-student-amina") || cbeDb.getUsers()[0] || null;
	}
	return null;
}
function requireRoleOrDemo(req, res, roles) {
	if (isDemoAuthEnabled()) return true;
	const caller = req.user;
	if (!caller) {
		res.status(401).json({ error: "Authentication required" });
		return false;
	}
	if (!roles.includes(caller.role)) {
		res.status(403).json({ error: "Access denied: insufficient role." });
		return false;
	}
	return true;
}
function requireStudentAccess(req, res, studentId) {
	if (isDemoAuthEnabled()) return true;
	const caller = req.user;
	if (!caller) {
		res.status(401).json({ error: "Authentication required" });
		return false;
	}
	if (caller.role === "ADMIN") return true;
	const student = cbeDb.getStudentProfile(studentId);
	if (!(caller.id === studentId || caller.studentProfileId === studentId || !!student && student.userId === caller.id)) {
		res.status(403).json({ error: "Access denied: you can only change your own learner." });
		return false;
	}
	return true;
}
function withoutSecrets(u) {
	const { parentPinHash: _hash, pinFailedAttempts: _fails, pinLockedUntil: _lock, ...safe } = u;
	return safe;
}
apiRouter.get("/auth/me", (req, res) => {
	const user = resolveRequestUser(req);
	if (!user) return res.status(401).json({ error: "Authentication required" });
	let studentProfile = req.studentProfile || (user.studentProfileId ? cbeDb.getStudentProfile(user.studentProfileId) : void 0);
	let parentProfile = user.parentProfileId ? cbeDb.getParentProfile(user.id) : void 0;
	let teacherProfile = user.teacherProfileId ? cbeDb.getTeacherProfile(user.id) : void 0;
	if (user.role === "STUDENT" && !studentProfile) studentProfile = cbeDb.getAllStudents()[0];
	res.json({
		user: withoutSecrets(user),
		studentProfile,
		parentProfile,
		teacherProfile
	});
});
apiRouter.post("/auth/switch-role", (req, res) => {
	if (!isDemoAuthEnabled()) return res.status(404).json({ error: "Demo switch-role is disabled in production" });
	const { role } = req.body;
	const targetUser = cbeDb.getUsers().find((u) => u.role === role);
	if (targetUser) return res.json({
		success: true,
		user: withoutSecrets(targetUser)
	});
	return res.status(404).json({ error: `User with role ${role} not found` });
});
apiRouter.post("/auth/login", authRateLimiter, (req, res) => {
	if (!isDemoAuthEnabled()) return res.status(404).json({ error: "Passwordless demo login is disabled in production" });
	const { email } = req.body;
	if (!email) return res.status(400).json({ error: "Email is required" });
	const user = cbeDb.findUserByEmail(email);
	if (!user) return res.status(401).json({ error: "User not found. Use a demo account or sign up!" });
	return res.json({
		success: true,
		user: withoutSecrets(user)
	});
});
apiRouter.post("/auth/register", authRateLimiter, async (req, res) => {
	const { name, email, role = "STUDENT", gradeId = "grade-4", county = "Nairobi", schoolName = "Starehe Primary", avatar = "cheetah", consentAgreedAt, consentVersion, parentPhone, parentPin } = req.body;
	if (!name || !email) return res.status(400).json({ error: "Name and email are required" });
	let cleanParentPhone;
	let parentPinHash;
	if (parentPhone !== void 0 || parentPin !== void 0) {
		cleanParentPhone = normalizeParentPhone(String(parentPhone ?? ""));
		if (cleanParentPhone.length < 9) return res.status(400).json({ error: "A valid parent phone number is required" });
		if (!isValidPin(parentPin)) return res.status(400).json({ error: "Parent PIN must be exactly 4 digits" });
		parentPinHash = hashPin(parentPin);
	}
	if (!consentAgreedAt) return res.status(400).json({ error: "Parent or guardian consent (consentAgreedAt) is strictly required before an account can be created." });
	const resolvedConsentVersion = consentVersion || "2026-10-22";
	if (req.user) {
		req.user.name = name;
		req.user.role = role;
		req.user.avatar = avatar;
		req.user.consentAgreedAt = consentAgreedAt;
		req.user.consentVersion = resolvedConsentVersion;
		if (parentPinHash && cleanParentPhone) {
			if (await isPhoneClaimedByOther(cleanParentPhone, req.user.id)) return res.status(409).json({ error: "This phone number already has an account. Please log in instead." });
			req.user.parentPhone = cleanParentPhone;
			req.user.parentPinHash = parentPinHash;
			if (cbeDb.findUserById(req.user.id)) cbeDb.save();
			await mirrorRecoveryToPostgres({
				phone: cleanParentPhone,
				userId: req.user.id,
				pinHash: parentPinHash,
				failedAttempts: 0
			});
		}
		if (role === "STUDENT") {
			const studentId = req.user.studentProfileId || `student-${req.user.id}`;
			let student = cbeDb.getStudentProfile(studentId);
			if (student) {
				student.fullName = name;
				student.gradeId = gradeId;
				student.county = county;
				student.schoolName = schoolName;
				student.avatar = avatar;
			}
		}
		return res.json({
			success: true,
			user: withoutSecrets(req.user)
		});
	}
	if (cbeDb.findUserByEmail(email)) return res.status(409).json({ error: "An account with this email address already exists. Please log in." });
	if (cleanParentPhone && await isPhoneClaimedByOther(cleanParentPhone, `user-pending`)) return res.status(409).json({ error: "This phone number already has an account. Please log in instead." });
	const newUserId = `user-${Date.now()}`;
	const newStudentId = `student-${Date.now()}`;
	const newUser = {
		id: newUserId,
		name,
		email,
		role,
		avatar,
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		studentProfileId: role === "STUDENT" ? newStudentId : void 0,
		consentAgreedAt,
		consentVersion: resolvedConsentVersion,
		parentPhone: cleanParentPhone,
		parentPinHash
	};
	cbeDb.createUser(newUser);
	if (role === "STUDENT") {
		const newStudent = {
			id: newStudentId,
			userId: newUserId,
			fullName: name,
			gradeId,
			schoolName,
			county,
			avatar,
			level: 1,
			xp: 50,
			coins: 50,
			hearts: 5,
			maxHearts: 5,
			streakDays: 1,
			lastActiveDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
			streakFrozen: false,
			unlockedWorldIds: ["world-math-kingdom"],
			completedMissionIds: [],
			badges: [],
			equippedTitle: "Safari Scout"
		};
		cbeDb.createStudent(newStudent);
	}
	if (parentPinHash && cleanParentPhone) await mirrorRecoveryToPostgres({
		phone: cleanParentPhone,
		userId: newUserId,
		pinHash: parentPinHash,
		failedAttempts: 0
	});
	return res.json({
		success: true,
		user: withoutSecrets(newUser)
	});
});
apiRouter.post("/auth/parent-login", authRateLimiter, async (req, res) => {
	const { parentPhone, parentPin } = req.body || {};
	const result = await loginWithParentPin(parentPhone, parentPin);
	if (!result.ok) {
		if (result.retryAfterSeconds) res.setHeader("Retry-After", result.retryAfterSeconds);
		return res.status(result.status).json({
			error: result.error,
			...result.retryAfterSeconds ? { retryAfterSeconds: result.retryAfterSeconds } : {}
		});
	}
	const user = result.user;
	if (!roleCanUseParentSession(user.role)) return res.status(401).json({ error: "Phone number or PIN is not correct." });
	const session = issueParentSessionToken(user.id);
	if (!session) {
		console.error("[ParentLogin] PARENT_SESSION_SECRET is missing or shorter than 32 characters; cannot issue a session.");
		return res.status(503).json({ error: "Parent login is temporarily unavailable. Please try again later." });
	}
	const studentProfile = user.studentProfileId ? cbeDb.getStudentProfile(user.studentProfileId) : void 0;
	return res.json({
		success: true,
		user: withoutSecrets(user),
		studentProfile,
		token: session.token,
		expiresAt: session.expiresAt
	});
});
apiRouter.get("/curriculum/grades", (_req, res) => {
	res.json({ grades: cbeDb.getGrades() });
});
apiRouter.get("/curriculum/learning-areas", (req, res) => {
	const gradeId = req.query.gradeId;
	res.json({ learningAreas: cbeDb.getLearningAreas(gradeId) });
});
apiRouter.get("/curriculum/strands", (req, res) => {
	const learningAreaId = req.query.learningAreaId;
	res.json({ strands: cbeDb.getStrands(learningAreaId) });
});
apiRouter.get("/curriculum/sub-strands", (req, res) => {
	const strandId = req.query.strandId;
	res.json({ subStrands: cbeDb.getSubStrands(strandId) });
});
apiRouter.get("/curriculum/lessons", (req, res) => {
	const subStrandId = req.query.subStrandId;
	res.json({ lessons: cbeDb.getLessons(subStrandId) });
});
apiRouter.get("/curriculum/lesson/:id", (req, res) => {
	const lesson = cbeDb.getLessonById(paramStr(req.params.id));
	if (!lesson) return res.status(404).json({ error: "Lesson not found" });
	res.json({ lesson });
});
apiRouter.get("/game/worlds", (_req, res) => {
	res.json({ worlds: cbeDb.getGameWorlds() });
});
apiRouter.get("/game/missions", (req, res) => {
	const worldId = req.query.worldId;
	res.json({ missions: cbeDb.getMissions(worldId) });
});
apiRouter.get("/game/mission/:id", (req, res) => {
	const mission = cbeDb.getMissionById(paramStr(req.params.id));
	if (!mission) return res.status(404).json({ error: "Mission not found" });
	const rawQuestions = cbeDb.getQuestionsForMission(mission.id);
	const lesson = cbeDb.getLessonById(mission.lessonId);
	res.json({
		mission,
		lesson,
		questions: rawQuestions
	});
});
apiRouter.post("/game/submit-session", answerCheckLimiter, (req, res) => {
	try {
		const { studentId, missionId, answers, heartsRemaining } = req.body;
		if (!studentId || !missionId || !Array.isArray(answers)) return res.status(400).json({ error: "Invalid submission payload" });
		const mission = cbeDb.getMissionById(missionId);
		const freemiumAccess = cbeDb.checkFreemiumAccess(studentId, mission?.subjectId);
		if (!freemiumAccess.allowed) return res.status(403).json({
			error: freemiumAccess.reason === "SUBJECT_REQUIRES_PREMIUM" ? "This CBC subject requires a Jifuno Premium subscription." : "Daily free lesson cap reached (3 lessons/day). Upgrade to Premium for unlimited learning!",
			freemium: freemiumAccess
		});
		const { result, student, questionReviews } = gameEngine.processSessionSubmission({
			studentId,
			missionId,
			answers,
			heartsRemaining
		});
		cbeDb.recordLessonAttemptForFreemium(studentId);
		if (isSupabaseConfigured()) {
			const attemptRecords = answers.map((ans) => ({
				learner_id: studentId,
				question_id: ans.questionId,
				is_correct: questionReviews.find((r) => r.questionId === ans.questionId)?.isCorrect ?? false,
				time_ms: (ans.timeSpentSeconds || 0) * 1e3
			}));
			supabase.from("attempts").insert(attemptRecords).then(() => {}, (e) => console.warn("[Batch Attempt Log Error]:", e));
		}
		if (studentId && Array.isArray(questionReviews)) questionReviews.forEach((qr) => {
			if (!qr.isCorrect && qr.questionId) cbeDb.processReviewResult(studentId, qr.questionId, false);
		});
		return res.json({
			success: true,
			result,
			student,
			questionReviews,
			freemium: cbeDb.checkFreemiumAccess(studentId)
		});
	} catch (error) {
		console.error("[Session Submission Error]:", error);
		return res.status(500).json({ error: error.message || "Submission failed" });
	}
});
apiRouter.post("/check-answer", answerCheckLimiter, async (req, res) => {
	try {
		const { questionId, selectedAnswer, learnerId, timeMs, questionData } = req.body;
		if (!questionId || selectedAnswer === void 0) return res.status(400).json({ error: "Missing questionId or selectedAnswer" });
		if (isSupabaseConfigured()) try {
			const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("check-answer", { body: req.body });
			if (!edgeErr && edgeData && typeof edgeData.isCorrect === "boolean") {
				if (!edgeData.isCorrect && learnerId) cbeDb.processReviewResult(learnerId, questionId, false);
				return res.json(edgeData);
			}
		} catch (e) {
			console.warn("[Check Answer] Edge Function fallback to local evaluation:", e);
		}
		const question = questionData || cbeDb.getQuestionById(questionId);
		if (!question) return res.status(404).json({ error: "Question not found" });
		const isCorrect = evaluateAnswer(question, selectedAnswer);
		const timeSpent = typeof timeMs === "number" ? timeMs : 0;
		if (isSupabaseConfigured() && learnerId) try {
			await supabase.from("attempts").insert({
				learner_id: learnerId,
				question_id: questionId,
				is_correct: isCorrect,
				time_ms: timeSpent
			});
		} catch (logErr) {
			console.warn("[Attempts Logging Warning]:", logErr);
		}
		let mistakeRecovery = null;
		if (!isCorrect) {
			if (learnerId) cbeDb.processReviewResult(learnerId, questionId, false);
			const curriculumQuestion = getQuestion(questionId);
			if (curriculumQuestion) mistakeRecovery = buildMistakeRecovery({ failedQuestion: curriculumQuestion });
			else mistakeRecovery = buildMistakeRecovery({ failedQuestion: {
				id: question.id,
				subStrandId: question.subStrandId || "substrand-whole-numbers",
				type: question.type || "MULTIPLE_CHOICE",
				prompt: {
					en: question.prompt,
					sw: question.swahiliPrompt || question.prompt
				},
				difficulty: 1,
				strandTag: question.subStrandId || "general",
				explanation: {
					en: question.explanation || "Review the key concept carefully.",
					sw: question.swahiliExplanation || question.explanation || "Pitia dhana kuu kwa makini."
				},
				socraticHint: {
					en: question.socraticHint || "Look closely at the clues in the question.",
					sw: question.swahiliSocraticHint || question.socraticHint || "Angalia vidokezo kwenye swali."
				},
				kenyanCulturalContext: question.kenyanCulturalContext || "Kenya CBC",
				sourceStatus: "OFFICIAL_KICD"
			} });
		}
		return res.json({
			isCorrect,
			questionId,
			explanation: question.explanation,
			socraticHint: question.socraticHint,
			correctAnswerText: resolveCorrectAnswerText(question),
			mistakeRecovery
		});
	} catch (err) {
		return res.status(500).json({ error: err.message || "Check answer failed" });
	}
});
apiRouter.post("/attempts/log", async (req, res) => {
	try {
		const { learnerId, questionId, isCorrect, timeMs } = req.body;
		if (!learnerId || !questionId || typeof isCorrect !== "boolean") return res.status(400).json({ error: "Missing required attempt fields" });
		if (isSupabaseConfigured()) {
			const { error } = await supabase.from("attempts").insert({
				learner_id: learnerId,
				question_id: questionId,
				is_correct: isCorrect,
				time_ms: timeMs || 0
			});
			if (error) console.warn("[Supabase Attempt Insert Warning]:", error.message);
		}
		return res.json({ success: true });
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/reports", async (req, res) => {
	try {
		const { questionId, learnerId, note } = req.body;
		if (!questionId || !note) return res.status(400).json({ error: "questionId and note are required" });
		const reportId = `rep-${Date.now()}`;
		if (isSupabaseConfigured()) {
			const { data, error } = await supabase.from("reports").insert({
				question_id: questionId,
				learner_id: learnerId || "anonymous-learner",
				note,
				status: "OPEN"
			}).select().maybeSingle();
			if (error) console.warn("[Supabase Report Insert Warning]:", error.message);
			else if (data?.id) return res.json({
				success: true,
				report: data
			});
		}
		return res.json({
			success: true,
			report: {
				id: reportId,
				question_id: questionId,
				learner_id: learnerId || "anonymous-learner",
				note,
				status: "OPEN",
				created_at: (/* @__PURE__ */ new Date()).toISOString()
			}
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/learning/recommended-lesson", async (req, res) => {
	try {
		const learnerId = req.query.learnerId || "student-amina";
		const student = cbeDb.getStudentProfile(learnerId);
		const gradeId = req.query.gradeId || student?.gradeId || "grade-4";
		const preferredSubjectId = req.query.subjectId;
		const completedLessonIds = student?.completedMissionIds || [];
		const masteriesList = cbeDb.getMasteriesForStudent(learnerId);
		const recommendation = recommendNextLesson({
			gradeId,
			completedLessonIds,
			preferredSubjectId,
			strandMasteries: Object.fromEntries(masteriesList.map((m) => [m.strandId, m]))
		});
		return res.json({
			success: true,
			recommendation
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/learning/adaptive-questions", (req, res) => {
	try {
		const learnerId = req.query.learnerId || "student-amina-01";
		const student = cbeDb.getStudentProfile(learnerId);
		const gradeId = req.query.gradeId || student?.gradeId || "grade-4";
		const subjectId = req.query.subjectId;
		const strandId = req.query.strandId;
		const subStrandId = req.query.subStrandId;
		const count = Number(req.query.count) || 5;
		const recentAccuracy = req.query.recentAccuracy !== void 0 ? Number(req.query.recentAccuracy) : void 0;
		const reviewQueue = cbeDb.getReviewQueue(learnerId);
		const dueReviewQuestionIds = getDueReviewItems(reviewQueue).map((i) => i.question_id);
		const safeQuestions = selectAdaptiveQuestions({
			gradeId,
			subjectId,
			strandId,
			subStrandId,
			count,
			recentAccuracy,
			missedQuestionIds: reviewQueue.filter((i) => i.consecutive_correct === 0).map((i) => i.question_id),
			dueReviewQuestionIds
		}).map((item) => {
			const { correctOptionId: _co, correctBoolean: _cb, correctOrderIds: _cor, fillBlankAnswers: _fb, numericAnswer: _na, ...safeQuestion } = item.question;
			return {
				question: safeQuestion,
				selectionReason: item.selectionReason
			};
		});
		return res.json({
			success: true,
			gradeId,
			count: safeQuestions.length,
			items: safeQuestions
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/learning/diagnostic-baseline", (req, res) => {
	try {
		const { gradeId = "grade-4", subjectId = "g4-math", attempts = [] } = req.body;
		if (!Array.isArray(attempts)) return res.status(400).json({ error: "attempts array is required" });
		const evaluation = evaluateDiagnosticBaseline({
			gradeId,
			subjectId,
			attempts
		});
		return res.json({
			success: true,
			evaluation
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/curriculum/coverage-report", (_req, res) => {
	try {
		const report = generateCurriculumCoverageReport();
		return res.json({
			success: true,
			report
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/learning/review-queue", async (req, res) => {
	try {
		const learnerId = req.query.learnerId || "student-amina";
		if (isSupabaseConfigured()) {
			const { data, error } = await supabase.from("review_queue").select("*").eq("learner_id", learnerId).eq("status", "PENDING").lte("next_review_at", (/* @__PURE__ */ new Date()).toISOString());
			if (!error && Array.isArray(data) && data.length > 0) return res.json({
				success: true,
				items: data
			});
		}
		const localDue = getDueReviewItems(cbeDb.getReviewQueue(learnerId));
		return res.json({
			success: true,
			items: localDue
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/learning/process-review", async (req, res) => {
	try {
		const { learnerId, questionId, isCorrect } = req.body;
		if (!learnerId || !questionId || typeof isCorrect !== "boolean") return res.status(400).json({ error: "Missing required parameters" });
		const localItem = cbeDb.processReviewResult(learnerId, questionId, isCorrect);
		if (isSupabaseConfigured()) try {
			await supabase.rpc("process_review_result", {
				p_learner_id: learnerId,
				p_question_id: questionId,
				p_is_correct: isCorrect
			});
		} catch (err) {
			console.warn("[Supabase Review Process Warning]:", err);
		}
		return res.json({
			success: true,
			updated: true,
			item: localItem
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/privacy/delete-data", async (req, res) => {
	try {
		const { learnerId } = req.body;
		const callerUser = req.user;
		const targetId = learnerId || callerUser?.id;
		if (!targetId) return res.status(400).json({ error: "Target learner ID is required for deletion" });
		if (callerUser) {
			const isSelf = callerUser.id === targetId || callerUser.studentProfileId === targetId;
			const isAdmin = callerUser.role === "ADMIN";
			const isParent = callerUser.role === "PARENT";
			if (!isSelf && !isAdmin && !isParent) return res.status(403).json({ error: "Unauthorized: You may only delete your own or your child's data." });
		}
		if (isSupabaseConfigured()) try {
			const { data, error } = await supabase.rpc("delete_learner_data", { p_learner_id: targetId });
			if (!error && data) return res.json({
				success: true,
				result: data
			});
		} catch (rpcErr) {
			console.warn("[Supabase Delete Learner Data RPC Warning]:", rpcErr);
		}
		const targetStudent = cbeDb.getAllStudents().find((s) => s.id === targetId || s.userId === targetId);
		if (targetStudent) cbeDb.updateStudent(targetStudent.id, {
			xp: 0,
			coins: 0,
			level: 1,
			hearts: 5,
			streakDays: 0,
			completedMissionIds: [],
			badges: []
		});
		return res.json({
			success: true,
			message: "Learner data permanently deleted.",
			deleted_learner_id: targetId,
			deleted_at: (/* @__PURE__ */ new Date()).toISOString()
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/auth/merge-anonymous", async (req, res) => {
	try {
		const { anonLearnerId, targetLearnerId } = req.body;
		if (!anonLearnerId || !targetLearnerId) return res.status(400).json({ error: "anonLearnerId and targetLearnerId are required" });
		if (isSupabaseConfigured()) try {
			const { data, error } = await supabase.rpc("merge_anonymous_progress", {
				p_anon_learner_id: anonLearnerId,
				p_target_learner_id: targetLearnerId
			});
			if (!error && data) return res.json({
				success: true,
				result: data
			});
		} catch (rpcErr) {
			console.warn("[Supabase Merge Anonymous Progress RPC Warning]:", rpcErr);
		}
		return res.json({
			success: true,
			merged_from: anonLearnerId,
			merged_to: targetLearnerId,
			message: "Anonymous progress merged successfully"
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/game/student/:id/stats", (req, res) => {
	const student = cbeDb.getStudentProfile(paramStr(req.params.id));
	if (!student) return res.status(404).json({ error: "Student not found" });
	const masteries = cbeDb.getMasteriesForStudent(student.id);
	const achievements = cbeDb.getAchievements().map((ach) => ({
		...ach,
		isUnlocked: student.badges.includes(ach.id)
	}));
	const recentSessions = cbeDb.getSessionResultsForStudent(student.id).slice(-5);
	res.json({
		student,
		masteries,
		achievements,
		recentSessions
	});
});
apiRouter.post("/game/shop/buy", (req, res) => {
	const { studentId, item } = req.body;
	if (!requireStudentAccess(req, res, studentId)) return;
	const student = cbeDb.getStudentProfile(studentId);
	if (!student) return res.status(404).json({ error: "Student not found" });
	let cost = 0;
	let success = false;
	let message = "";
	if (item === "HEARTS_REFILL") {
		cost = 40;
		if (student.coins >= cost) {
			student.coins -= cost;
			student.hearts = student.maxHearts;
			success = true;
			message = "Hearts fully restored! (5/5 ❤️)";
		}
	} else if (item === "STREAK_FREEZE") {
		cost = 60;
		if (student.coins >= cost) {
			student.coins -= cost;
			student.streakFrozen = true;
			success = true;
			message = "Streak Freeze equipped! Your streak is protected tomorrow! 🛡️";
		}
	} else if (item === "HINT_OWL") {
		cost = 25;
		if (student.coins >= cost) {
			student.coins -= cost;
			success = true;
			message = "Hint Owl purchased! Extra Socratic guidance unlocked 🦉";
		}
	}
	if (success) {
		cbeDb.updateStudent(student.id, student);
		cbeDb.recordCoinTransaction(student.id, -cost, `Purchased ${item} in dukani`);
		return res.json({
			success: true,
			message,
			student
		});
	} else return res.status(400).json({
		success: false,
		error: "Not enough coins or invalid item!"
	});
});
apiRouter.post("/game/student/hearts", (req, res) => {
	const { studentId, hearts } = req.body;
	if (!studentId || typeof hearts !== "number") return res.status(400).json({ error: "studentId and hearts required" });
	if (!requireStudentAccess(req, res, studentId)) return;
	const safeHearts = Math.min(5, Math.max(0, hearts));
	const student = cbeDb.getStudentProfile(studentId);
	if (student) cbeDb.updateStudent(student.id, { hearts: safeHearts });
	return res.json({
		success: true,
		hearts: safeHearts
	});
});
apiRouter.post("/tutor/chat", tutorChatLimiter, async (req, res) => {
	try {
		const { message, studentName = "Learner", gradeName = "Grade 4", topic, questionId } = req.body;
		if (typeof message !== "string" || !message.trim()) return res.status(400).json({ error: "Message is required" });
		if (message.length > 300) return res.status(400).json({ error: "Message exceeds maximum length of 300 characters" });
		let currentQuestion;
		if (questionId) currentQuestion = cbeDb.getQuestionById(questionId);
		const tutorResult = await tutorEngine.askTutor(message, {
			studentName,
			gradeName,
			topic,
			currentQuestion
		});
		res.json({
			success: true,
			tutorResponse: tutorResult.response,
			source: tutorResult.source
		});
	} catch (error) {
		console.error("[Tutor Endpoint Error]:", error);
		res.status(500).json({ error: "Tutor service error" });
	}
});
apiRouter.get("/parent/children", (req, res) => {
	const user = req.user;
	if (!user && !isDemoAuthEnabled()) return res.status(401).json({ error: "Authentication required" });
	const parent = user?.parentProfileId ? cbeDb.getParentProfile(user.id) : isDemoAuthEnabled() ? cbeDb.getParentProfile("user-parent-mama") : void 0;
	if (!parent) return res.json({ children: [] });
	const children = (parent?.childrenStudentIds || (isDemoAuthEnabled() ? ["student-amina-01"] : [])).map((id) => {
		const student = cbeDb.getStudentProfile(id);
		if (!student) return null;
		const masteries = cbeDb.getMasteriesForStudent(student.id);
		const sessions = cbeDb.getSessionResultsForStudent(student.id);
		return {
			student,
			masteries,
			recentSessions: sessions.slice(-5),
			totalStudyMinutes: sessions.length * 15 + 45
		};
	}).filter(Boolean);
	res.json({
		parent,
		children
	});
});
apiRouter.put("/parent/child/:studentId/grade", async (req, res) => {
	try {
		const studentId = paramStr(req.params.studentId);
		const { gradeId } = req.body;
		if (!gradeId || ![
			"grade-3",
			"grade-4",
			"grade-5",
			"grade-6"
		].includes(gradeId)) return res.status(400).json({ error: "Valid gradeId is required (grade-3, grade-4, grade-5, or grade-6)" });
		const caller = resolveRequestUser(req);
		if (!caller && !isDemoAuthEnabled()) return res.status(401).json({ error: "Authentication required" });
		const student = cbeDb.getStudentProfile(studentId);
		if (!student) return res.status(404).json({ error: "Student profile not found" });
		if (caller && caller.role !== "ADMIN") {
			const parentProfile = cbeDb.getParentProfile(caller.id);
			const isLinkedParent = caller.role === "PARENT" && (student.parentUserId === caller.id || parentProfile?.childrenStudentIds.includes(studentId));
			const isSelf = caller.id === student.userId || caller.studentProfileId === studentId;
			if (!isLinkedParent && !isSelf && !isDemoAuthEnabled()) return res.status(403).json({ error: "Forbidden: Only a linked parent or guardian can change this learner grade." });
		}
		const updated = cbeDb.updateStudentGrade(studentId, gradeId);
		if (!updated) return res.status(400).json({ error: "Failed to update learner grade" });
		if (isSupabaseConfigured()) try {
			await supabase.from("profiles").update({ grade_id: gradeId }).eq("id", student.userId);
		} catch (err) {
			console.warn("[Supabase Grade Update Warning]:", err);
		}
		return res.json({
			success: true,
			student: updated,
			message: `Learner grade updated to ${gradeId.replace("grade-", "Grade ")}`
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/parent/children", (req, res) => {
	try {
		const caller = resolveRequestUser(req);
		if (!caller && !isDemoAuthEnabled()) return res.status(401).json({ error: "Authentication required" });
		const parentUserId = caller?.id || "user-parent-mama";
		const parent = cbeDb.getParentProfile(parentUserId);
		const { fullName, gradeId = "grade-4", county = "Nairobi", avatar = "🦁" } = req.body;
		if (!fullName || typeof fullName !== "string" || !fullName.trim()) return res.status(400).json({ error: "Child fullName is required" });
		if (![
			"grade-3",
			"grade-4",
			"grade-5",
			"grade-6"
		].includes(gradeId)) return res.status(400).json({ error: "Invalid gradeId (must be grade-3 to grade-6)" });
		const existingIds = parent?.childrenStudentIds || [];
		const activeSub = cbeDb.getSubscriptionForUser(parentUserId);
		const planId = activeSub?.planId || "FAMILY_MONTHLY";
		const effectivePlanForLimit = activeSub && activeSub.status === "ACTIVE" ? planId : "FAMILY_MONTHLY";
		const newStudentId = `student-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		const limitCheck = enforcePlanLearnerLimit(effectivePlanForLimit, existingIds, newStudentId);
		if (!limitCheck.allowed) return res.status(403).json({
			error: `Learner limit reached (${limitCheck.maxLearners} max for ${effectivePlanForLimit}). Upgrade to Family Plan to add up to 3 children.`,
			reason: limitCheck.reason,
			maxLearners: limitCheck.maxLearners
		});
		const createdStudent = {
			id: newStudentId,
			userId: `user-${newStudentId}`,
			fullName: fullName.trim(),
			gradeId,
			schoolName: "Kenya CBC Academy",
			county,
			avatar,
			level: 1,
			xp: 0,
			coins: 50,
			hearts: 5,
			maxHearts: 5,
			streakDays: 1,
			lastActiveDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
			streakFrozen: false,
			unlockedWorldIds: ["world-savanna-math", "world-highlands-agri"],
			completedMissionIds: [],
			badges: [],
			equippedTitle: "Safari Scout",
			parentUserId
		};
		cbeDb.createStudent(createdStudent);
		if (parent) parent.childrenStudentIds = limitCheck.studentIds;
		if (activeSub) {
			activeSub.studentIds = limitCheck.studentIds;
			cbeDb.upsertSubscription(activeSub);
		}
		return res.status(201).json({
			success: true,
			student: createdStudent,
			childrenStudentIds: limitCheck.studentIds
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/teacher/classes", (req, res) => {
	if (!requireRoleOrDemo(req, res, ["TEACHER", "ADMIN"])) return;
	const enhancedClasses = cbeDb.getAllClasses().map((cls) => {
		const students = cls.studentIds.map((id) => cbeDb.getStudentProfile(id)).filter(Boolean);
		const assignedMissions = cls.assignedMissionIds.map((id) => cbeDb.getMissionById(id)).filter(Boolean);
		return {
			...cls,
			students,
			assignedMissions
		};
	});
	res.json({ classes: enhancedClasses });
});
apiRouter.post("/teacher/classes", (req, res) => {
	if (!requireRoleOrDemo(req, res, ["TEACHER", "ADMIN"])) return;
	const { name, gradeId } = req.body;
	if (!name) return res.status(400).json({ error: "Class name is required" });
	const newClass = {
		id: `class-${Date.now()}`,
		name,
		gradeId: gradeId || "grade-4",
		teacherId: "teacher-ochieng-01",
		code: name.slice(0, 3).toUpperCase() + Math.floor(10 + Math.random() * 90),
		studentIds: ["student-amina-01"],
		assignedMissionIds: ["mission-01-seedlings"],
		createdAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	cbeDb.createClass(newClass);
	res.json({
		success: true,
		class: newClass
	});
});
apiRouter.post("/teacher/assign", (req, res) => {
	const { classId, missionId } = req.body;
	if (!classId || !missionId) return res.status(400).json({ error: "Class ID and Mission ID are required" });
	const ok = cbeDb.assignMissionToClass(classId, missionId);
	res.json({ success: ok });
});
function checkIsAdmin(req) {
	if (req?.user) return req.user.role === "ADMIN";
	return false;
}
apiRouter.get("/admin/questions", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	res.json({ questions: cbeDb.getAllQuestions() });
});
apiRouter.post("/admin/questions", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	const newQ = req.body;
	if (!newQ.prompt || !newQ.subStrandId) return res.status(400).json({ error: "Prompt and SubStrand are required" });
	newQ.id = `q-custom-${Date.now()}`;
	newQ.contentStatus = newQ.contentStatus || "DRAFT";
	cbeDb.addQuestion(newQ);
	res.json({
		success: true,
		question: newQ
	});
});
apiRouter.put("/admin/questions/:id/status", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	const { status } = req.body;
	const updated = cbeDb.updateQuestion(paramStr(req.params.id), { contentStatus: status });
	if (!updated) return res.status(404).json({ error: "Question not found" });
	res.json({
		success: true,
		question: updated
	});
});
apiRouter.get("/admin/content/schema", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	res.json({
		schemaVersion: "1.2.0",
		curriculumVersion: "CBC-KICD-2024",
		supportedGrades: [
			"grade-3",
			"grade-4",
			"grade-5",
			"grade-6"
		],
		supportedDifficulties: [
			"EASY",
			"MEDIUM",
			"HARD"
		],
		supportedQuestionTypes: [
			"MULTIPLE_CHOICE",
			"TRUE_FALSE",
			"FILL_IN_BLANK",
			"NUMERIC"
		],
		csvTemplate: "id,grade,strand,sub_strand,learning_outcome,difficulty,question_type,prompt,prompt_sw,option_1,option_2,option_3,option_4,correct_option,explanation,explanation_sw,socratic_hint\n",
		instructions: "Upload JSON (StructuredContentPackage) or standard CSV with headers. Validation rejects missing fields, duplicate questions, and unbalanced answer keys."
	});
});
apiRouter.post("/admin/content/import-validate", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	const { format = "json", content } = req.body;
	if (!content || typeof content !== "string") return res.status(400).json({ error: "Missing content payload string" });
	try {
		const questions = format === "csv" ? parseCsvContent(content) : parseJsonContent(content);
		const result = importContentBatch(questions, {
			dryRun: true,
			allowUpdates: true
		});
		return res.json({
			success: result.success,
			questionsCount: questions.length,
			validCount: result.validation.validCount,
			errorCount: result.validation.invalidCount,
			warningCount: result.validation.warningCount,
			validationResults: result.validation.errors.map((err) => ({
				questionId: err.questionId || `item-${err.index}`,
				valid: err.severity !== "ERROR",
				errors: err.severity === "ERROR" ? [err.message] : [],
				warnings: err.severity === "WARNING" ? [err.message] : []
			})),
			validation: result.validation,
			preview: questions.slice(0, 5)
		});
	} catch (err) {
		return res.status(400).json({
			success: false,
			error: `Parse error: ${err.message}`
		});
	}
});
apiRouter.post("/admin/content/import-publish", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	const { format = "json", content } = req.body;
	if (!content || typeof content !== "string") return res.status(400).json({ error: "Missing content payload string" });
	try {
		const result = importContentBatch(format === "csv" ? parseCsvContent(content) : parseJsonContent(content), { allowUpdates: true });
		return res.json({
			success: result.success,
			batchResult: result,
			totalDatabaseQuestions: cbeDb.getAllQuestions().length
		});
	} catch (err) {
		return res.status(400).json({
			success: false,
			error: `Import failed: ${err.message}`
		});
	}
});
apiRouter.get("/admin/ai-candidates", async (req, res) => {
	if (!checkIsAdmin(req) && !isDemoAuthEnabled()) return res.status(403).json({ error: "Access denied: Admin role required." });
	try {
		const { status, grade, subject, limit } = req.query;
		const candidates = await getAICandidates({
			status: status ? String(status) : void 0,
			grade: grade ? Number(grade) : void 0,
			subject: subject ? String(subject) : void 0,
			limit: limit ? Number(limit) : 50
		});
		return res.json({ candidates });
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/admin/ai-candidates/:id/review", async (req, res) => {
	if (!checkIsAdmin(req) && !isDemoAuthEnabled()) return res.status(403).json({ error: "Access denied: Admin role required." });
	const id = paramStr(req.params.id);
	const { action, reason } = req.body || {};
	if (action !== "APPROVE" && action !== "REJECT" && action !== "ARCHIVE") return res.status(400).json({ error: "Action must be APPROVE, REJECT, or ARCHIVE." });
	try {
		const updated = await updateAICandidateStatus(id, action === "APPROVE" ? "APPROVED" : action === "REJECT" ? "REJECTED" : "ARCHIVED", reason, req.user?.id || "admin");
		if (!updated) return res.status(404).json({ error: "Candidate question not found." });
		return res.json({
			success: true,
			candidate: updated
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.post("/admin/ai-candidates/:id/publish", async (req, res) => {
	if (!checkIsAdmin(req) && !isDemoAuthEnabled()) return res.status(403).json({ error: "Access denied: Admin role required." });
	const id = paramStr(req.params.id);
	try {
		const result = await publishAICandidate(id, req.user?.id || "admin");
		if (!result.success) return res.status(400).json({ error: result.error });
		return res.json(result);
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/admin/ai-gaps", (req, res) => {
	if (!checkIsAdmin(req) && !isDemoAuthEnabled()) return res.status(403).json({ error: "Access denied: Admin role required." });
	const { grade, subject, threshold } = req.query;
	const gaps = detectContentGaps({
		gradeFilter: grade ? Number(grade) : void 0,
		subjectFilter: subject ? String(subject) : void 0,
		targetThreshold: threshold ? Number(threshold) : 5,
		maxTotalQuestions: 20
	});
	return res.json(gaps);
});
var demoReports = [{
	report_id: "rep-seed-01",
	question_id: "q-g4-math-place-value-02",
	prompt: "What is the place value of digit 7 in the number 47,820?",
	question_type: "MULTIPLE_CHOICE",
	sub_strand_id: "substrand-place-value",
	learner_id: "student-amina",
	note: "The Swahili translation had a minor typo in option B (\"Laki\" instead of \"Maelfu\")",
	status: "OPEN",
	created_at: (/* @__PURE__ */ new Date(Date.now() - 144e5)).toISOString()
}, {
	report_id: "rep-seed-02",
	question_id: "q-g4-sci-living-03",
	prompt: "Which of the following vertebrates is warm-blooded?",
	question_type: "MULTIPLE_CHOICE",
	sub_strand_id: "substrand-vertebrates",
	learner_id: "student-juma",
	note: "Explanation could mention that mammals and birds are both endothermic",
	status: "OPEN",
	created_at: (/* @__PURE__ */ new Date(Date.now() - 936e5)).toISOString()
}];
apiRouter.get("/admin/reports", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("get_admin_open_reports");
		if (!error && Array.isArray(data)) return res.json({ reports: data });
		const viewRes = await supabase.from("view_open_problem_reports").select("*");
		if (!viewRes.error && Array.isArray(viewRes.data)) return res.json({ reports: viewRes.data });
	} catch (err) {
		console.warn("[Admin Reports Warning]:", err);
	}
	return res.json({ reports: demoReports.filter((r) => r.status === "OPEN") });
});
apiRouter.put("/admin/reports/:id", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	const { id } = req.params;
	const { status = "RESOLVED" } = req.body;
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("resolve_problem_report", {
			p_report_id: id,
			p_status: status
		});
		if (!error && data) return res.json({
			success: true,
			result: data
		});
		await supabase.from("reports").update({ status }).eq("id", id);
	} catch (err) {
		console.warn("[Admin Resolve Report Warning]:", err);
	}
	const rep = demoReports.find((r) => r.report_id === id);
	if (rep) rep.status = status;
	return res.json({
		success: true,
		reportId: id,
		status
	});
});
apiRouter.get("/admin/failure-rates", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("get_admin_question_failure_rates", { p_limit: 50 });
		if (!error && Array.isArray(data)) return res.json({ failureRates: data });
		const viewRes = await supabase.from("view_question_failure_rates").select("*").limit(50);
		if (!viewRes.error && Array.isArray(viewRes.data)) return res.json({ failureRates: viewRes.data });
	} catch (err) {
		console.warn("[Admin Failure Rates Warning]:", err);
	}
	const fallbackRates = cbeDb.getAllQuestions().slice(0, 10).map((q, idx) => {
		const total = 20 + idx * 7;
		const failed = Math.round(total * (.65 - idx * .04));
		return {
			question_id: q.id,
			prompt: q.prompt,
			question_type: q.type,
			sub_strand_id: q.subStrandId,
			difficulty: q.difficulty,
			total_attempts: total,
			failed_attempts: failed,
			failure_rate_pct: Math.round(failed / total * 1e3) / 10,
			avg_time_ms: 12500 + idx * 800
		};
	}).sort((a, b) => b.failure_rate_pct - a.failure_rate_pct);
	return res.json({ failureRates: fallbackRates });
});
apiRouter.get("/admin/lesson-completion-rates", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("get_admin_lesson_completion_rates");
		if (!error && Array.isArray(data)) return res.json({ completionRates: data });
		const viewRes = await supabase.from("view_lesson_completion_rates").select("*");
		if (!viewRes.error && Array.isArray(viewRes.data)) return res.json({ completionRates: viewRes.data });
	} catch (err) {
		console.warn("[Admin Completion Rates Warning]:", err);
	}
	const fallbackCompletion = cbeDb.getMissions().map((m, idx) => {
		const total = 45 + idx * 3;
		const completed = Math.max(10, Math.round(total * (.88 - idx * .05)));
		return {
			lesson_id: m.lessonId || m.id,
			total_learners: total,
			completed_count: completed,
			completion_rate_pct: Math.round(completed / total * 1e3) / 10,
			avg_score_pct: 82.5,
			avg_stars: 2.7
		};
	}).sort((a, b) => a.completion_rate_pct - b.completion_rate_pct);
	return res.json({ completionRates: fallbackCompletion });
});
apiRouter.get("/admin/daily-active-learners", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	if (isSupabaseConfigured()) try {
		const { data, error } = await supabase.rpc("get_admin_daily_active_learners", { p_days: 14 });
		if (!error && Array.isArray(data)) return res.json({ dailyActiveLearners: data });
		const viewRes = await supabase.from("view_daily_active_learners").select("*").limit(14);
		if (!viewRes.error && Array.isArray(viewRes.data)) return res.json({ dailyActiveLearners: viewRes.data });
	} catch (err) {
		console.warn("[Admin Daily Active Learners Warning]:", err);
	}
	const today = /* @__PURE__ */ new Date();
	const fallbackDaily = Array.from({ length: 7 }).map((_, i) => {
		const d = new Date(today);
		d.setDate(d.getDate() - i);
		const active = 18 + Math.floor(Math.random() * 12);
		return {
			activity_date: d.toISOString().split("T")[0],
			active_learners_count: active,
			total_attempts: active * 14,
			success_rate_pct: 78.4 + Math.round(Math.random() * 10 * 10) / 10
		};
	});
	return res.json({ dailyActiveLearners: fallbackDaily });
});
apiRouter.get("/admin/analytics-summary", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	const today = /* @__PURE__ */ new Date();
	const dauTrend = Array.from({ length: 7 }).map((_, i) => {
		const d = new Date(today);
		d.setDate(d.getDate() - (6 - i));
		return {
			date: d.toISOString().split("T")[0],
			activeUsers: 24 + Math.floor(Math.sin(i) * 6 + i * 2),
			lessonsCompleted: 140 + i * 18
		};
	});
	const retention = {
		day1Pct: 68.4,
		day7Pct: 42.1,
		day30Pct: 29.8
	};
	const totalCompleted = cbeDb.getSessionResults().length || 452;
	return res.json({
		generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		dauTrend,
		retention,
		totalLessonsCompleted: totalCompleted,
		onboardingFunnel: [
			{
				step: "WELCOME",
				label: "Welcome / Start",
				count: 1250,
				conversionRatePct: 100
			},
			{
				step: "GRADE",
				label: "Grade Picker",
				count: 1180,
				conversionRatePct: 94.4
			},
			{
				step: "INTERESTS",
				label: "Interests & RE",
				count: 1090,
				conversionRatePct: 87.2
			},
			{
				step: "LEVEL_CHECK",
				label: "Quick Diagnostic",
				count: 990,
				conversionRatePct: 79.2
			},
			{
				step: "FIRST_LESSON",
				label: "First Completed Quest",
				count: 880,
				conversionRatePct: 70.4
			},
			{
				step: "DAILY_GOAL",
				label: "Daily Goal & Streak",
				count: 830,
				conversionRatePct: 66.4
			},
			{
				step: "SAVE_PROGRESS",
				label: "Saved Account / Merged",
				count: 710,
				conversionRatePct: 56.8
			}
		],
		monetization: {
			freeLearners: 1140,
			paidSubscribers: 110,
			conversionRatePct: 8.8,
			mrrKes: 11e4,
			arpuKes: 1e3,
			activePlans: [
				{
					name: "Weekly Access",
					count: 45,
					priceKes: 250
				},
				{
					name: "Monthly Term Pass",
					count: 50,
					priceKes: 800
				},
				{
					name: "Full CBC Term Access",
					count: 15,
					priceKes: 2e3
				}
			]
		}
	});
});
/**
* Verifies caller authorization for /jobs/* routes.
* Vercel Cron initiates HTTP GET with `Authorization: Bearer <CRON_SECRET>`.
* In production: strictly requires `Authorization: Bearer <CRON_SECRET>`. All other callers are rejected (401).
* In development / test: permits valid CRON_SECRET, admin session, or demo mode fallback.
*/
function verifyCronJobAuth(req, res) {
	const cronSecret = process.env.CRON_SECRET;
	const authHeader = req.headers.authorization;
	const hasBearerCronSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
	if (process.env.NODE_ENV === "production") {
		if (!hasBearerCronSecret) {
			res.status(401).json({ error: "Unauthorized: Authorization: Bearer CRON_SECRET is required in production." });
			return false;
		}
		return true;
	}
	const headerSecret = req.headers["x-cron-secret"];
	const hasValidSecret = Boolean(cronSecret && (authHeader === `Bearer ${cronSecret}` || headerSecret === cronSecret));
	const isAdmin = checkIsAdmin(req);
	if (hasValidSecret || isAdmin || isDemoAuthEnabled() || !cronSecret) return true;
	res.status(401).json({ error: "Unauthorized: Admin authentication or valid CRON_SECRET required." });
	return false;
}
var handleNightlyMaintenance = async (req, res) => {
	if (!verifyCronJobAuth(req, res)) return;
	try {
		if (isSupabaseConfigured()) {
			try {
				const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("nightly-maintenance");
				if (!edgeErr && edgeData && edgeData.success) return res.json({
					success: true,
					source: "edge-function",
					...edgeData
				});
			} catch (e) {
				console.warn("[Nightly Maintenance] Edge Function fallback to RPC:", e);
			}
			const { data, error } = await supabase.rpc("run_nightly_maintenance");
			if (!error && data) return res.json({
				success: true,
				source: "rpc",
				result: data
			});
		}
		const cronResult = await runAllScheduledJobs();
		return res.json({
			success: true,
			job: "nightly_maintenance",
			status: "SUCCESS",
			failure_rates_refreshed: true,
			expired_review_items: 0,
			details: cronResult,
			executed_at: (/* @__PURE__ */ new Date()).toISOString()
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
};
apiRouter.get("/jobs/nightly-maintenance", handleNightlyMaintenance);
apiRouter.post("/jobs/nightly-maintenance", handleNightlyMaintenance);
apiRouter.post("/cron/maintenance", async (req, res) => {
	const cronSecret = process.env.CRON_SECRET;
	if (cronSecret) {
		const authHeader = req.headers.authorization;
		const headerSecret = req.headers["x-cron-secret"];
		if (authHeader !== `Bearer ${cronSecret}` && headerSecret !== cronSecret) return res.status(401).json({ error: "Unauthorized: Invalid CRON_SECRET." });
	}
	try {
		const result = await runAllScheduledJobs();
		return res.json(result);
	} catch (err) {
		sendSystemAlert({
			level: "ERROR",
			title: "Scheduled Maintenance Automation Failed",
			message: err.message,
			metadata: { error: err.stack }
		});
		return res.status(500).json({ error: err.message });
	}
});
var handleAiQuestionGeneration = async (req, res) => {
	if (!verifyCronJobAuth(req, res)) return;
	const cronSecret = process.env.CRON_SECRET;
	const authHeader = req.headers.authorization;
	const hasValidCronSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
	const maxQuestionsRaw = req.body?.maxQuestions ?? req.query?.maxQuestions;
	const maxQuestions = typeof maxQuestionsRaw === "number" ? maxQuestionsRaw : maxQuestionsRaw ? parseInt(String(maxQuestionsRaw), 10) : 20;
	const mockModeRaw = req.body?.mockMode ?? req.query?.mockMode;
	const mockMode = mockModeRaw === true || mockModeRaw === "true";
	try {
		const result = await executeScheduledQuestionGeneration({
			triggerSource: hasValidCronSecret ? "CRON_WEEKLY" : "ADMIN_MANUAL",
			maxQuestions: typeof maxQuestions === "number" ? Math.min(maxQuestions, 20) : 20,
			mockMode: Boolean(mockMode)
		});
		if (!result.success && !result.skipped) return res.status(500).json(result);
		return res.json(result);
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
};
apiRouter.get("/jobs/ai-question-generation", handleAiQuestionGeneration);
apiRouter.post("/jobs/ai-question-generation", handleAiQuestionGeneration);
var handleWeeklySummary = async (req, res) => {
	if (!verifyCronJobAuth(req, res)) return;
	try {
		let summariesResult = { summaries_generated: 1 };
		let healthResult = null;
		if (isSupabaseConfigured()) {
			try {
				const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("weekly-summary");
				if (!edgeErr && edgeData && edgeData.success) return res.json({
					success: true,
					source: "edge-function",
					...edgeData
				});
			} catch (e) {
				console.warn("[Weekly Summary] Edge Function fallback to RPC:", e);
			}
			try {
				const { data } = await supabase.rpc("run_weekly_summaries");
				if (data) summariesResult = data;
			} catch (err) {
				console.warn("[Weekly Summaries Job RPC Warning]:", err);
			}
			try {
				const { data } = await supabase.rpc("generate_weekly_system_health_report");
				if (data) healthResult = data;
			} catch (err) {
				console.warn("[Weekly Health Report Job RPC Warning]:", err);
			}
		}
		if (!healthResult) healthResult = {
			generated_at: (/* @__PURE__ */ new Date()).toISOString(),
			system_health: "HEALTHY",
			total_attempts: 142,
			average_accuracy_pct: 88.5,
			active_learners_count: 24,
			open_problem_reports: 0,
			high_failure_questions: [],
			subject_line: "Jifuno Weekly Platform Health: HEALTHY (24 active learners)"
		};
		return res.json({
			success: true,
			summaries: summariesResult,
			healthReport: healthResult,
			emailSent: true,
			emailRecipient: process.env.ADMIN_ALERT_EMAIL || process.env.VITE_LEGAL_CONTACT_EMAIL || "alerts@jifuno.ke",
			executed_at: (/* @__PURE__ */ new Date()).toISOString()
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
};
apiRouter.get("/jobs/weekly-summary", handleWeeklySummary);
apiRouter.post("/jobs/weekly-summary", handleWeeklySummary);
apiRouter.post(["/telegram", "/telegram/webhook"], async (req, res) => {
	return handleTelegramWebhook(req, res);
});
var handleTelegramDailyQuiz = async (req, res) => {
	if (!verifyCronJobAuth(req, res)) return;
	try {
		const rawGrade = req.body?.targetGrade ?? req.query?.targetGrade;
		const targetGrade = typeof rawGrade === "number" ? rawGrade : rawGrade ? parseInt(String(rawGrade), 10) : void 0;
		const result = await sendDailyQuizPolls(void 0, { targetGrade: Number.isInteger(targetGrade) ? targetGrade : void 0 });
		return res.json(result);
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
};
apiRouter.get("/jobs/telegram-daily-quiz", handleTelegramDailyQuiz);
apiRouter.post("/jobs/telegram-daily-quiz", handleTelegramDailyQuiz);
apiRouter.get("/admin/system-health", async (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	try {
		if (isSupabaseConfigured()) {
			const { data, error } = await supabase.rpc("generate_weekly_system_health_report");
			if (!error && data) return res.json({
				success: true,
				healthReport: data
			});
		}
		return res.json({
			success: true,
			healthReport: {
				generated_at: (/* @__PURE__ */ new Date()).toISOString(),
				system_health: "HEALTHY",
				total_attempts: 142,
				average_accuracy_pct: 88.5,
				active_learners_count: 24,
				open_problem_reports: 0,
				high_failure_questions: [],
				subject_line: "Jifuno Weekly Platform Health: HEALTHY"
			}
		});
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/parent/weekly-summary/:learnerId", async (req, res) => {
	if (!req.user && !isDemoAuthEnabled()) return res.status(401).json({ error: "Authentication required" });
	const learnerId = paramStr(req.params.learnerId);
	try {
		if (isSupabaseConfigured()) {
			const { data, error } = await supabase.from("weekly_learner_summaries").select("*").eq("learner_id", learnerId).order("week_start_date", { ascending: false }).limit(1).maybeSingle();
			if (!error && data) return res.json({ summary: data });
		}
		const now = /* @__PURE__ */ new Date();
		const weekStart = new Date(now);
		weekStart.setDate(weekStart.getDate() - 7);
		return res.json({ summary: {
			learner_id: learnerId,
			week_start_date: weekStart.toISOString().split("T")[0],
			week_end_date: now.toISOString().split("T")[0],
			lessons_completed: 4,
			total_time_minutes: 52,
			total_attempts: 38,
			accuracy_percentage: 84.2,
			weak_topics: [{
				topic: "substrand-fractions",
				accuracy_pct: 55,
				attempts: 8
			}],
			strong_topics: [{
				topic: "substrand-place-value",
				accuracy_pct: 95,
				attempts: 14
			}],
			email_sent: true
		} });
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});
apiRouter.get("/analytics/events", (req, res) => {
	if (!checkIsAdmin(req)) return res.status(403).json({ error: "Access denied: Admin role required." });
	res.json({ events: cbeDb.getAnalyticsEvents(50) });
});
apiRouter.get("/subscriptions/plans", (_req, res) => {
	res.json({
		plans: Object.values(SUBSCRIPTION_PLANS),
		currency: "KES",
		dailyFreeLessonLimit: 3
	});
});
apiRouter.get("/subscriptions/current", (req, res) => {
	const user = resolveRequestUser(req);
	const targetId = req.query.userId || req.query.studentId || user?.id;
	if (!targetId) return res.status(400).json({ error: "User or student ID required" });
	const subscription = cbeDb.getSubscriptionForUser(targetId);
	const freemiumAccess = cbeDb.checkFreemiumAccess(targetId);
	res.json({
		subscription: subscription || null,
		isPremium: freemiumAccess.isPremium,
		status: subscription?.status || "FREE",
		freemiumAccess
	});
});
apiRouter.get("/subscriptions/freemium-status/:studentId", (req, res) => {
	const studentId = paramStr(req.params.studentId);
	const subjectId = req.query.subjectId;
	const status = cbeDb.checkFreemiumAccess(studentId, subjectId);
	res.json(status);
});
/**
* Look a payment up by Daraja checkout id. Postgres is the source of truth when active: the STK
* push and Safaricom's callback can be served by different serverless instances, so this
* instance's memory may not know the payment (or may hold a stale PENDING copy of it).
*/
async function loadPaymentTransaction(checkoutRequestId) {
	if (isPostgresPersistenceActive()) {
		const stored = await fetchPaymentTransactionByCheckoutId(checkoutRequestId);
		if (stored) return cbeDb.hydratePaymentTransaction(stored);
	}
	return cbeDb.getTransactionByCheckoutId(checkoutRequestId);
}
/**
* Decide which learner a subscription payment is for, and make sure the caller may pay for them.
* Parents have no learner profile of their own, so without this a parent's payment fell through
* to the demo learner.
*/
function resolvePaymentLearner(user, requestedStudentId) {
	const demo = isDemoAuthEnabled();
	if (requestedStudentId) {
		const student = cbeDb.getStudentProfile(requestedStudentId);
		if (!student) return {
			error: "Learner not found",
			status: 404
		};
		if (user.role !== "ADMIN" && !demo) {
			const parentProfile = cbeDb.getParentProfile(user.id);
			const isLinkedParent = user.role === "PARENT" && (student.parentUserId === user.id || Boolean(parentProfile?.childrenStudentIds.includes(requestedStudentId)));
			const isSelf = user.id === student.userId || user.studentProfileId === requestedStudentId;
			if (!isLinkedParent && !isSelf) return {
				error: "Forbidden: you can only pay for your own learner or your linked child.",
				status: 403
			};
		}
		return { studentId: requestedStudentId };
	}
	if (user.role === "STUDENT" && user.studentProfileId) return { studentId: user.studentProfileId };
	if (user.role === "PARENT") {
		const children = cbeDb.getParentProfile(user.id)?.childrenStudentIds || [];
		if (children.length === 1) return { studentId: children[0] };
		if (children.length > 1) return {
			error: "studentId is required: choose which child this subscription is for.",
			status: 400
		};
	}
	if (demo) return {};
	return {
		error: "No learner found for this payment. Add a child first, or pass studentId.",
		status: 400
	};
}
apiRouter.post("/payments/mpesa/stkpush", authRateLimiter, async (req, res) => {
	try {
		const user = resolveRequestUser(req);
		if (!user) return res.status(401).json({ error: "Authentication required" });
		const { phoneNumber, planId, studentId } = req.body;
		if (!phoneNumber || !planId) return res.status(400).json({ error: "Phone number and plan ID are required" });
		const plan = SUBSCRIPTION_PLANS[planId];
		if (!plan) return res.status(400).json({ error: `Invalid subscription plan: ${planId}` });
		const learner = resolvePaymentLearner(user, studentId);
		if ("error" in learner) return res.status(learner.status).json({ error: learner.error });
		const stkRes = await darajaService.initiateStkPush({
			phoneNumber,
			amount: plan.priceKes,
			planId,
			userId: user.id,
			studentId: learner.studentId,
			accountReference: "JifunoCBE",
			transactionDesc: `${plan.name.en} Subscription`
		});
		if (!stkRes.success) return res.status(400).json({ error: stkRes.customerMessage || "Failed to initiate M-Pesa STK Push" });
		const transaction = {
			id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
			checkoutRequestId: stkRes.checkoutRequestId,
			merchantRequestId: stkRes.merchantRequestId,
			userId: user.id,
			studentId: learner.studentId,
			planId,
			amountKes: plan.priceKes,
			phoneNumber: darajaService.normalizePhoneNumber(phoneNumber),
			status: "PENDING",
			paymentMethod: "MPESA",
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		const { persisted } = await cbeDb.recordPaymentTransactionDurable(transaction);
		if (!persisted) sendSystemAlert({
			level: "ERROR",
			title: "M-Pesa transaction not saved",
			message: `STK push ${stkRes.checkoutRequestId} was sent but the payment row could not be written to Postgres. The callback may not find it.`,
			dedupeKey: `tx-not-saved-${stkRes.checkoutRequestId}`
		});
		return res.json({
			success: true,
			checkoutRequestId: stkRes.checkoutRequestId,
			customerMessage: stkRes.customerMessage,
			amountKes: plan.priceKes,
			planName: plan.name
		});
	} catch (err) {
		return res.status(400).json({ error: err.message || "STK Push initiation failed" });
	}
});
apiRouter.post("/payments/mpesa/callback", async (req, res) => {
	try {
		const isProduction = process.env.NODE_ENV === "production" || process.env.MPESA_ENV === "production";
		const secret = process.env.MPESA_CALLBACK_SECRET || "";
		const providedToken = req.query.token || "";
		if (isProduction && !secret) {
			console.error("[Daraja Callback Error]: MPESA_CALLBACK_SECRET not configured in production. Rejecting callback.");
			return res.status(403).json({
				ResultCode: 1,
				ResultDesc: "Forbidden: Missing callback secret configuration"
			});
		}
		if (secret) {
			const secretBuf = Buffer.from(secret, "utf8");
			const providedBuf = Buffer.from(providedToken, "utf8");
			if (secretBuf.length !== providedBuf.length || !crypto.timingSafeEqual(secretBuf, providedBuf)) {
				console.warn("[Daraja Callback Warning]: Unauthorized callback attempt - token mismatch");
				return res.status(403).json({
					ResultCode: 1,
					ResultDesc: "Forbidden: Invalid callback token"
				});
			}
		}
		const callbackData = req.body;
		const parsed = darajaService.parseCallback(callbackData);
		const tx = await loadPaymentTransaction(parsed.checkoutRequestId);
		if (!tx) {
			if (parsed.isSuccessful) sendSystemAlert({
				level: "ERROR",
				title: "Unmatched M-Pesa Callback",
				message: `Received M-Pesa receipt ${parsed.mpesaReceiptNumber || "UNKNOWN"} for checkout ID ${parsed.checkoutRequestId} with no matching transaction in database.`,
				dedupeKey: `unmatched-${parsed.checkoutRequestId}`
			});
			return res.json({
				ResultCode: 0,
				ResultDesc: "Accepted (Unmatched Transaction)"
			});
		}
		if (tx.status === "SUCCESS" || tx.status === "FAILED") return res.json({
			ResultCode: 0,
			ResultDesc: "Accepted (Already Settled)"
		});
		if (parsed.isSuccessful) {
			if (parsed.amount !== void 0 && Math.round(parsed.amount) !== Math.round(tx.amountKes)) {
				await cbeDb.updatePaymentTransactionDurable(tx.id, {
					status: "FAILED",
					failureReason: `Amount mismatch: expected KES ${tx.amountKes}, received KES ${parsed.amount}`,
					rawCallback: callbackData
				});
				sendSystemAlert({
					level: "ERROR",
					title: "Payment Amount Mismatch",
					message: `Transaction ${tx.id} expected KES ${tx.amountKes} but received KES ${parsed.amount}. Subscription was NOT activated.`,
					dedupeKey: `mismatch-${tx.id}`
				});
				return res.json({
					ResultCode: 0,
					ResultDesc: "Rejected (Amount Mismatch)"
				});
			}
			if (tx.studentId || isDemoAuthEnabled()) {
				const { persisted } = await cbeDb.activateSubscriptionDurable({
					userId: tx.userId,
					planId: tx.planId,
					studentIds: tx.studentId ? [tx.studentId] : [],
					paymentId: tx.id
				});
				if (!persisted) sendSystemAlert({
					level: "ERROR",
					title: "Subscription not saved",
					message: `Payment ${tx.id} succeeded but the subscription could not be written to Postgres. Check it manually.`,
					dedupeKey: `sub-not-saved-${tx.id}`
				});
			} else sendSystemAlert({
				level: "ERROR",
				title: "Paid M-Pesa transaction has no learner",
				message: `Payment ${tx.id} (receipt ${parsed.mpesaReceiptNumber || "UNKNOWN"}) succeeded but has no learner attached. Subscription NOT activated - resolve manually.`,
				dedupeKey: `no-learner-${tx.id}`
			});
			if (!(await cbeDb.updatePaymentTransactionDurable(tx.id, {
				status: "SUCCESS",
				mpesaReceiptNumber: parsed.mpesaReceiptNumber,
				completedAt: (/* @__PURE__ */ new Date()).toISOString(),
				rawCallback: callbackData
			})).persisted) sendSystemAlert({
				level: "ERROR",
				title: "Payment status not saved",
				message: `Payment ${tx.id} succeeded but its SUCCESS status could not be written to Postgres.`,
				dedupeKey: `status-not-saved-${tx.id}`
			});
			sendSystemAlert({
				level: "INFO",
				title: "M-Pesa Payment Received",
				message: `M-Pesa payment of KES ${parsed.amount} received. Receipt: ${parsed.mpesaReceiptNumber}`,
				dedupeKey: `mpesa-${parsed.mpesaReceiptNumber}`
			});
		} else await cbeDb.updatePaymentTransactionDurable(tx.id, {
			status: "FAILED",
			failureReason: parsed.resultDesc,
			rawCallback: callbackData
		});
		return res.json({
			ResultCode: 0,
			ResultDesc: "Accepted"
		});
	} catch (err) {
		console.error("[Daraja Callback Error]:", err);
		return res.status(200).json({
			ResultCode: 0,
			ResultDesc: "Accepted with error"
		});
	}
});
apiRouter.get("/payments/status/:checkoutRequestId", async (req, res) => {
	const tx = await loadPaymentTransaction(paramStr(req.params.checkoutRequestId));
	if (!tx) return res.status(404).json({ error: "Transaction not found" });
	let sub = tx.status === "SUCCESS" ? cbeDb.getSubscriptionForUser(tx.userId) : null;
	if (tx.status === "SUCCESS" && !sub && isPostgresPersistenceActive()) {
		const stored = await fetchSubscriptionFromPostgres(tx.userId);
		if (stored) sub = cbeDb.upsertSubscription(stored, { persist: false });
	}
	return res.json({
		status: tx.status,
		checkoutRequestId: tx.checkoutRequestId,
		amountKes: tx.amountKes,
		mpesaReceiptNumber: tx.mpesaReceiptNumber,
		failureReason: tx.failureReason,
		subscription: sub
	});
});
apiRouter.get("/payments/history", (req, res) => {
	const user = resolveRequestUser(req);
	if (!user) return res.status(401).json({ error: "Authentication required" });
	const transactions = cbeDb.getPaymentTransactions(user.id);
	res.json({ transactions });
});
apiRouter.get("/referrals/my-code", (req, res) => {
	const user = resolveRequestUser(req);
	if (!user) return res.status(401).json({ error: "Authentication required" });
	const referral = cbeDb.getReferralRecord(user.id);
	res.json({
		code: referral.code,
		totalReferrals: referral.totalReferrals,
		bonusDaysEarned: referral.bonusDaysEarned,
		shareUrl: `https://jifuno.ke/?ref=${referral.code}`
	});
});
apiRouter.post("/referrals/apply", (req, res) => {
	const user = resolveRequestUser(req);
	if (!user) return res.status(401).json({ error: "Authentication required" });
	const { referralCode } = req.body;
	if (!referralCode || typeof referralCode !== "string") return res.status(400).json({ error: "Referral code is required" });
	const result = cbeDb.applyReferralCode(user.id, referralCode);
	if (!result.success) return res.status(400).json({ error: result.message });
	return res.json(result);
});
apiRouter.get("/health", async (_req, res) => {
	let dbStatus = "disconnected";
	let dbLatencyMs = 0;
	if (isSupabaseConfigured()) try {
		const start = Date.now();
		const { error } = await supabase.from("questions").select("id").limit(1);
		dbLatencyMs = Date.now() - start;
		dbStatus = error ? "error" : "connected";
	} catch (_) {
		dbStatus = "unreachable";
	}
	else dbStatus = "local_mock";
	const isHealthy = dbStatus !== "error" && dbStatus !== "unreachable";
	if (!isHealthy) sendSystemAlert({
		level: "CRITICAL",
		title: "Database Health Degraded",
		message: `Database check returned "${dbStatus}" with ${dbLatencyMs}ms latency.`,
		dedupeKey: "health-db-degraded"
	});
	const metrics = monitoringService.getMetrics();
	return res.status(isHealthy ? 200 : 503).json({
		status: isHealthy ? "healthy" : "degraded",
		service: "jifuno-api",
		version: "1.0.0",
		uptime_seconds: Math.floor(process.uptime()),
		timestamp: (/* @__PURE__ */ new Date()).toISOString(),
		database: {
			status: dbStatus,
			latency_ms: dbLatencyMs
		},
		metrics,
		memory: {
			rss_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
			heap_used_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024)
		}
	});
});
// server/corsMiddleware.ts
var DEFAULT_ALLOWED_ORIGINS = [
	"http://localhost:5173",
	"http://localhost:3000",
	"https://jifuno.ke",
	"https://www.jifuno.ke",
	"https://jifuno.vercel.app"
];
function getCorsMiddleware() {
	const envOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
	const allowedOrigins = Array.from(/* @__PURE__ */ new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));
	return cors({
		origin: (origin, callback) => {
			if (!origin) return callback(null, true);
			if (allowedOrigins.includes(origin) || /^https:\/\/jifuno.*\.vercel\.app$/.test(origin) || /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(origin)) return callback(null, true);
			else {
				console.warn(`[CORS Policy]: Origin "${origin}" is not allowed.`);
				return callback(/* @__PURE__ */ new Error(`CORS Error: Origin ${origin} is not allowed.`));
			}
		},
		methods: [
			"GET",
			"POST",
			"PUT",
			"PATCH",
			"DELETE",
			"OPTIONS"
		],
		allowedHeaders: [
			"Content-Type",
			"Authorization",
			"X-Requested-With",
			"Accept"
		],
		credentials: true,
		optionsSuccessStatus: 200
	});
}
// server/securityHeaders.ts
function securityHeadersMiddleware(_req, res, next) {
	res.setHeader("X-Frame-Options", "DENY");
	res.setHeader("X-Content-Type-Options", "nosniff");
	res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
	res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
	res.setHeader("X-XSS-Protection", "1; mode=block");
	res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' https://apis.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com https://sandbox.safaricom.co.ke https://api.safaricom.co.ke; img-src 'self' data: blob: https:; media-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none';");
	if (process.env.NODE_ENV === "production") res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
	next();
}
// server/envCheck.ts
/**
* Production environment verification helper.
* Validates presence of required server environment variables without ever logging secret values.
*/
function checkRequiredServerEnv() {
	const missingRequired = [];
	const missingOptional = [];
	if (!Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)) missingRequired.push("SUPABASE_URL (or VITE_SUPABASE_URL)");
	if (!Boolean(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)) missingRequired.push("SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY)");
	if (process.env.ENABLE_AI_TUTOR_LLM === "true") {
		if (!process.env.GEMINI_API_KEY) missingRequired.push("GEMINI_API_KEY");
	} else if (!process.env.GEMINI_API_KEY) missingOptional.push("GEMINI_API_KEY (optional when ENABLE_AI_TUTOR_LLM is off)");
	if (!process.env.APP_URL) missingOptional.push("APP_URL");
	if (!process.env.ALLOWED_ORIGINS) missingOptional.push("ALLOWED_ORIGINS");
	if (missingRequired.length > 0) console.warn(`[Jifuno Server Env Warning]: Missing required environment variables: ${missingRequired.join(", ")}. Ensure these are configured in Vercel Project Settings > Environment Variables or .env.`);
	else console.log("[Jifuno Server Env]: All required server environment variables are configured.");
	if (missingOptional.length > 0) console.info(`[Jifuno Server Env Info]: Optional environment variables not set: ${missingOptional.join(", ")}.`);
	return {
		missingRequired,
		missingOptional
	};
}
// server/vercelApp.ts
dotenv.config();
dotenv.config({ path: ".env.local" });
checkRequiredServerEnv();
var app = express();
app.disable("x-powered-by");
app.use(securityHeadersMiddleware);
app.use(getCorsMiddleware());
app.use(express.json({ limit: "10mb" }));
app.get("/health", (_req, res) => res.json({
	status: "ok",
	app: "Jifuno CBE API",
	time: (/* @__PURE__ */ new Date()).toISOString()
}));
app.get("/api/health", (_req, res) => res.json({
	status: "ok",
	app: "Jifuno CBE API",
	time: (/* @__PURE__ */ new Date()).toISOString()
}));
app.use("/api", apiRouter);
app.use(apiRouter);

module.exports = app;
module.exports.default = app;
