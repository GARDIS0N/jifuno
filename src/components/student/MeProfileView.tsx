import { BoltIcon, FlameIcon, HeartIcon, CheckIcon, CloseIcon, ParentFamilyIcon, ShieldIcon, SparklesIcon, MedalIcon, SpeakerIcon, SpeakerMuteIcon, CoinIcon } from '../common/JifunoIcons.js';
import React, { useState } from 'react';
import { StudentProfile, Grade, User } from '../../types/cbe.js';
import { getAvatar, AVATARS } from '../../utils/avatars.js';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference, setReducedMotionPreference } from '../../utils/motion.js';
import { useDataSaver, setDataSaverEnabled } from '../../utils/dataSaver.js';
import { ReduceMotionToggle } from '../common/ReduceMotionToggle.js';
import { CurriculumStrandsTab } from '../subject/CurriculumStrandsTab.js';
import { cbeApi } from '../../services/cbeApi.js';
import { parentService } from '../../services/parentService.js';
import {
  getAccessibilityPreferences,
  saveAccessibilityPreferences,
  AccessibilityPreferences,
  ReadingFontChoice,
  TextScaleOption
} from '../../utils/accessibilitySettings.js';
import { ParentGate } from '../common/ParentGate.js';
import { Mbweha } from '../mascot/Mbweha.js';
import { StorybookScene } from '../illustrations/StorybookScenes.js';
import { KenyanAvatar, KENYAN_AVATAR_LIST } from '../illustrations/KenyanAvatars.js';

interface Props {
  student: StudentProfile;
  currentUser: User | null;
  grades: Grade[];
  onGradeChange: (gradeId: string) => void;
  language: 'en' | 'sw';
  onToggleLanguage: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onStudentUpdated: (student: StudentProfile) => void;
  onLogout: () => void;
  onOpenAuthModal: () => void;
  onOpenTutor?: () => void;
  onStartMission?: (missionId: string) => void;
  onOpenShop?: () => void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
}

export const MeProfileView: React.FC<Props> = ({
  student,
  currentUser,
  grades,
  onGradeChange,
  language,
  onToggleLanguage,
  isMuted,
  onToggleMute,
  onStudentUpdated,
  onLogout,
  onOpenAuthModal,
  onOpenTutor,
  onStartMission,
  onOpenShop,
  onNavigateLegal
}) => {
  const avatarInfo = getAvatar(student.avatar);
  const currentGrade = grades.find(g => g.id === student.gradeId) || grades[1] || grades[0];
  const isG3 = student.gradeId === 'grade-3' || student.gradeId === '3' || currentGrade?.id === 'grade-3' || currentGrade?.id === '3';
  const isG4 = student.gradeId === 'grade-4' || student.gradeId === '4' || currentGrade?.id === 'grade-4' || currentGrade?.id === '4';
  const isG5 = student.gradeId === 'grade-5' || student.gradeId === '5' || currentGrade?.id === 'grade-5' || currentGrade?.id === '5';
  const isG6 = student.gradeId === 'grade-6' || student.gradeId === '6' || currentGrade?.id === 'grade-6' || currentGrade?.id === '6';
  const reducedMotion = useReducedMotionPreference();
  const [a11yPrefs, setA11yPrefs] = useState<AccessibilityPreferences>(() =>
    getAccessibilityPreferences()
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(10);
  const [isChangingAvatar, setIsChangingAvatar] = useState(false);
  const [showFullRubric, setShowFullRubric] = useState(false);
  const [showLinkParent, setShowLinkParent] = useState(false);
  const [parentLinkCode, setParentLinkCode] = useState('');
  const [linkingParent, setLinkingParent] = useState(false);
  const [linkParentFeedback, setLinkParentFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);

  const handleRedeemParentCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentLinkCode.trim()) return;
    setLinkingParent(true);
    setLinkParentFeedback(null);
    sound.playClick();
    try {
      const res = await parentService.redeemLinkCode(parentLinkCode.trim());
      if (res.success) {
        sound.playCorrect();
        setLinkParentFeedback({
          success: true,
          message: language === 'sw'
            ? `Umefaulu kuunganishwa na mzazi (${res.childName || 'Akaunti'})!`
            : `Successfully linked with parent account (${res.childName || 'Family'})!`
        });
        setParentLinkCode('');
      } else {
        sound.playIncorrect();
        setLinkParentFeedback({
          success: false,
          message: res.error?.message || (language === 'sw' ? 'Msimbo si sahihi au umekwisha muda.' : 'Invalid or expired link code.')
        });
      }
    } catch (err: any) {
      sound.playIncorrect();
      setLinkParentFeedback({
        success: false,
        message: err?.message || 'Failed to redeem link code.'
      });
    } finally {
      setLinkingParent(false);
    }
  };

  const handleDeleteData = async () => {
    try {
      setIsDeleting(true);
      sound.playClick();
      await cbeApi.deleteLearnerData(student.userId || student.id);
      setDeleteSuccess(true);
      setTimeout(() => {
        onLogout();
      }, 1500);
    } catch (err) {
      console.error('Failed to delete learner data:', err);
      setIsDeleting(false);
    }
  };

  const handleSelectAvatar = (avatarId: string) => {
    sound.playClick();
    const updated = { ...student, avatar: avatarId };
    onStudentUpdated(updated);
    setIsChangingAvatar(false);
  };

  const handleGoalChange = (minutes: number) => {
    sound.playClick();
    setDailyGoalMinutes(minutes);
    try {
      localStorage.setItem('jifuno_daily_goal_minutes', String(minutes));
    } catch (_) {}
  };

  const dataSaver = useDataSaver();

  const handleToggleMotion = () => {
    sound.playClick();
    setReducedMotionPreference(!reducedMotion);
  };

  const handleToggleDataSaver = () => {
    sound.playClick();
    setDataSaverEnabled(!dataSaver);
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 text-left py-2 px-2 sm:px-0">
      {/* 1. Main Profile Card */}
      <div className={`shadow-xl flex flex-col border-2 overflow-hidden ${
        isG6
          ? 'p-6 rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.10)] text-[#161622]'
          : isG5
          ? 'p-6 rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
          : isG3
          ? 'p-6 rounded-[28px] bg-white border-[#E2CFAE] text-[#1A1A2E]'
          : isG4
          ? 'rounded-[22px] bg-white border-[#DCC9AC] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.18)]'
          : 'p-6 rounded-[28px] bg-card border-primary/40'
      }`}>
        {isG6 && (
          <div className="bg-[#161622] text-white px-5 py-2.5 flex items-center justify-between -mx-6 -mt-6 mb-5 border-b border-[#2D2D3D]">
            <div className="flex items-center gap-2">
              <span className="text-base">🎓</span>
              <span className="font-extrabold text-xs uppercase tracking-wider text-[#D6D6E2]">
                CBC SCHOLAR IDENTITY
              </span>
            </div>
            <span className="text-xs font-bold bg-[#4B3FC4] px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider">
              GRADE 6
            </span>
          </div>
        )}
        {isG5 && (
          <div className="bg-[#0D0D0D] text-white px-4 py-2 flex items-center justify-between -mx-6 -mt-6 mb-5 border-b-[3px] border-[#0D0D0D]">
            <div className="flex items-center gap-2">
              <span className="text-xl">🎮</span>
              <span className="font-black text-xs uppercase tracking-wider text-[#F5C437]">
                PLAYER IDENTITY CARD
              </span>
            </div>
            <span className="text-xs font-bold bg-[#E9442F] px-2.5 py-0.5 rounded text-white border border-white/20">
              GRADE 5
            </span>
          </div>
        )}
        {isG4 && (
          <div className="relative">
            <StorybookScene sceneId="mtkenya" height={130} parallax waveColor="#FFFFFF" />
            <div className="absolute -bottom-2 right-4 z-10 pointer-events-none">
              <Mbweha mood="calm" size={88} />
            </div>
          </div>
        )}
        <div className={`flex flex-col sm:flex-row items-center sm:items-start gap-5 ${isG4 ? 'p-6 pt-2 bg-white' : ''}`}>
          <div className="relative group">
            {isG6 ? (
              <div
                className="cursor-pointer rounded-full border border-[#D6D6E2] bg-white p-1 shadow-xs"
                onClick={() => setIsChangingAvatar(!isChangingAvatar)}
                title="Tap to change scholar avatar"
              >
                <KenyanAvatar characterId={student.avatar || 'amina'} size={120} level={student.level} />
              </div>
            ) : isG5 ? (
              <div
                className="cursor-pointer"
                onClick={() => setIsChangingAvatar(!isChangingAvatar)}
                title="Tap to change player avatar"
              >
                <KenyanAvatar characterId={student.avatar || 'amina'} size={80} level={student.level} />
              </div>
            ) : (
              <div
                className={`w-20 h-20 rounded-3xl bg-gradient-to-tr ${avatarInfo.bgGradient} flex items-center justify-center text-4xl shadow-xl shrink-0 cursor-pointer ${
                  isG3
                    ? 'ring-4 ring-[#5B3FD9]/30'
                    : isG4
                    ? 'ring-4 ring-[#4F35C2]/30 rounded-[22px]'
                    : 'ring-4 ring-emerald-500/30'
                }`}
                onClick={() => setIsChangingAvatar(!isChangingAvatar)}
                title="Tap to change avatar"
              >
                {avatarInfo.emoji}
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsChangingAvatar(!isChangingAvatar)}
              className={`absolute -bottom-2 -right-2 text-[10px] font-black px-2 py-0.5 shadow-md cursor-pointer ${
                isG6
                  ? 'bg-[#4B3FC4] text-white border border-[#3B2FA8] rounded-full font-bold'
                  : isG5
                  ? 'bg-[#F5C437] text-[#0D0D0D] border-2 border-[#0D0D0D] rounded-md shadow-[2px_2px_0_#0D0D0D]'
                  : isG3
                  ? 'bg-[#5B3FD9] text-white border border-[#3F28A8] rounded-full'
                  : isG4
                  ? 'bg-[#4F35C2] text-white border border-[#35238F] rounded-[12px]'
                  : 'bg-slate-900 border border-emerald-400 text-emerald-300 rounded-full'
              }`}
            >
              ✏️ {language === 'sw' ? 'Badili' : 'Edit'}
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className={`text-xl md:text-2xl font-black ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A] uppercase tracking-wide' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>{student.fullName}</h2>
              <span className={`text-xs font-bold px-2.5 py-0.5 border ${
                isG6
                  ? 'bg-[#CFC7FF] text-[#161622] border-[#D6D6E2] rounded-full font-bold'
                  : isG5
                  ? 'bg-[#FFD60A] text-[#0D0D0D] border-2 border-[#0D0D0D] rounded-md shadow-[2px_2px_0_#0D0D0D] font-black uppercase'
                  : isG3
                  ? 'bg-[#FFC21A] text-[#1A1A2E] border-2 border-[#FF6A00] rounded-full'
                  : isG4
                  ? 'bg-[#4F3CD0] text-white border border-[#6A4DFF] rounded-[14px]'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 rounded-full'
              }`}>
                Level {student.level}
              </span>
            </div>

            <p className={`text-xs font-bold ${isG6 ? 'text-[#4B3FC4] font-extrabold' : isG5 ? 'text-[#5A48D8] font-black uppercase' : isG3 ? 'text-[#FF8A1F]' : isG4 ? 'text-[#4F35C2]' : 'text-amber-400'}`}>
              {student.equippedTitle || (isG6 ? 'CBC ACADEMY SCHOLAR' : isG5 ? 'ARCADE MASTER' : 'Savanna Explorer')}
            </p>

            <p className={`text-xs ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
              🏫 {student.schoolName} • 📍 {student.county} County, Kenya
            </p>
          </div>
        </div>
      </div>

      {/* 2. PROMINENT XP & COINS REWARDS SHOWCASE (Moved from Top HUD) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Experience Points (XP) */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG6
            ? 'rounded-[16px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
            : isG5
            ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-[#1A1A1A]'
            : isG3
            ? 'rounded-3xl border-2 shadow-lg text-center space-y-1 bg-white border-[#17B890]/50 text-[#1A1A2E]'
            : isG4
            ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.10)] text-[#1A1A2E]'
            : 'rounded-3xl border-2 bg-emerald-950/40 border-emerald-600/50'
        }`}>
          <BoltIcon size={24} className="inline text-reward" />
          <span className={`text-xl sm:text-2xl font-black block tabular-nums ${
            isG6 ? 'text-[#4B3FC4] font-extrabold' : isG5 ? 'text-[#5A48D8]' : isG3 ? 'text-[#17B890]' : isG4 ? 'text-[#4F35C2]' : 'text-emerald-400'
          }`}>
            {student.xp}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-300'}`}>
            {language === 'sw' ? 'Jumla ya XP' : 'Total XP'}
          </span>
          <span className={`text-[10px] block ${isG6 ? 'text-[#4B3FC4] font-bold' : isG5 ? 'text-[#5A48D8] font-bold' : isG3 ? 'text-[#17B890]' : isG4 ? 'text-[#4F35C2]' : 'text-emerald-300/80'}`}>
            Level {student.level} Rank
          </span>
        </div>

        {/* Shilingi Coins */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG6
            ? 'rounded-[16px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
            : isG5
            ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-[#1A1A1A]'
            : isG3
            ? 'rounded-3xl border-2 shadow-lg text-center space-y-1 bg-white border-[#FFB800]/60 text-[#1A1A2E]'
            : isG4
            ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.10)] text-[#1A1A2E]'
            : 'rounded-3xl border-2 bg-yellow-950/40 border-yellow-600/50'
        }`}>
          <span className="text-2xl block"><CoinIcon size={24} /></span>
          <span className={`text-xl sm:text-2xl font-black block tabular-nums ${
            isG6 ? 'text-[#E07A3C] font-extrabold' : isG5 ? 'text-[#0D0D0D]' : isG3 ? 'text-[#FF8A1F]' : isG4 ? 'text-[#F28C28]' : 'text-yellow-400'
          }`}>
            {student.coins}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-300'}`}>
            {language === 'sw' ? 'Sarafu za Dukani' : 'Shilingi Coins'}
          </span>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className={`text-[10px] font-bold underline cursor-pointer ${
                isG6 ? 'text-[#E07A3C] hover:text-[#4B3FC4]' : isG5 ? 'text-[#0D0D0D] hover:text-[#5A48D8]' : isG3 ? 'text-[#FF8A1F] hover:text-[#5B3FD9]' : isG4 ? 'text-[#F28C28] hover:text-[#4F35C2]' : 'text-yellow-300 hover:text-white'
              }`}
            >
              {language === 'sw' ? 'Enda Dukani ➔' : 'Spend in Dukani ➔'}
            </button>
          )}
        </div>

        {/* Streak Days */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG6
            ? 'rounded-[16px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
            : isG5
            ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-[#1A1A1A]'
            : isG3
            ? 'rounded-3xl border-2 shadow-lg text-center space-y-1 bg-white border-[#FF8A1F]/50 text-[#1A1A2E]'
            : isG4
            ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.10)] text-[#1A1A2E]'
            : 'rounded-3xl border-2 bg-amber-950/40 border-amber-600/50'
        }`}>
          <FlameIcon size={24} className="inline text-[#FF5A1F]" />
          <span className={`text-xl sm:text-2xl font-black block tabular-nums ${
            isG6 ? 'text-[#F2B705] font-extrabold' : isG5 ? 'text-[#E9442F]' : isG3 ? 'text-[#FF8A1F]' : isG4 ? 'text-[#F28C28]' : 'text-amber-400'
          }`}>
            {student.streakDays}d
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-300'}`}>
            {language === 'sw' ? 'Mfululizo' : 'Daily Streak'}
          </span>
          <span className={`text-[10px] block ${isG6 ? 'text-[#F2B705] font-bold' : isG5 ? 'text-[#E9442F] font-bold' : isG3 ? 'text-[#FF8A1F]' : isG4 ? 'text-[#F28C28]' : 'text-amber-300/80'}`}>
            {student.streakDays > 0 ? 'Burning Bright' : 'Start Today!'}
          </span>
        </div>

        {/* Energy Hearts */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG6
            ? 'rounded-[16px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
            : isG5
            ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-[#1A1A1A]'
            : isG3
            ? 'rounded-3xl border-2 shadow-lg text-center space-y-1 bg-white border-[#FF4D6A]/50 text-[#1A1A2E]'
            : isG4
            ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.10)] text-[#1A1A2E]'
            : 'rounded-3xl border-2 bg-rose-950/40 border-rose-600/50'
        }`}>
          <HeartIcon state="full" size={24} />
          <span className={`text-xl sm:text-2xl font-black block tabular-nums ${
            isG6 ? 'text-[#D63A40] font-extrabold' : isG5 ? 'text-[#E9442F]' : isG3 ? 'text-[#FF4D6A]' : isG4 ? 'text-[#E8707A]' : 'text-rose-400'
          }`}>
            {student.hearts} / {student.maxHearts}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-300'}`}>
            {language === 'sw' ? 'Nishati ya Moyo' : 'Lesson Hearts'}
          </span>
          <span className={`text-[10px] block ${isG6 ? 'text-[#D63A40] font-bold' : isG5 ? 'text-[#E9442F] font-bold' : isG3 ? 'text-[#FF4D6A]' : isG4 ? 'text-[#E8707A]' : 'text-rose-300/80'}`}>
            {student.hearts === student.maxHearts ? 'Full Energy' : 'Refill in Shop'}
          </span>
        </div>
      </div>

      {/* Avatar Picker Drawer */}
      {isChangingAvatar && (
        <div className={`p-4 space-y-3 animate-fade-in ${
          isG6
            ? 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.10)] text-[#161622]'
            : isG5
            ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
            : 'rounded-3xl bg-slate-900 border border-emerald-500/50'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${
              isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#0D0D0D] font-black' : 'text-emerald-300'
            }`}>
              {isG6
                ? (language === 'sw' ? 'CHAGUA PICHA YA WASIFU WA MSOMI:' : 'CHOOSE SCHOLAR AVATAR:')
                : isG5
                ? (language === 'sw' ? 'CHAGUA MCHEZAJI WAKO (AVATAR):' : 'CHOOSE YOUR PLAYER AVATAR:')
                : (language === 'sw' ? 'Chagua Picha ya Mnyama:' : 'Choose Your Savanna Avatar:')}
            </span>
            <button
              type="button"
              onClick={() => setIsChangingAvatar(false)}
              className={`text-xs cursor-pointer ${
                isG6 ? 'text-[#4B4B63] font-bold hover:text-[#161622]' : isG5 ? 'text-[#0D0D0D] font-bold hover:text-[#E9442F]' : 'text-gray-400 hover:text-white'
              }`}
            >
              ✕ {language === 'sw' ? 'Funga' : 'Close'}
            </button>
          </div>
          {isG6 ? (
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {KENYAN_AVATAR_LIST.map(av => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handleSelectAvatar(av.id)}
                  className={`p-2 rounded-[14px] border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    student.avatar === av.id
                      ? 'border-[#4A34E0] bg-[#CFC7FF] ring-2 ring-[#4A34E0]'
                      : 'border-[#D6D6E2] bg-white hover:bg-[#CFC7FF]/30'
                  }`}
                >
                  <KenyanAvatar characterId={av.id} size={48} level={student.level} />
                  <span className="text-[10px] font-extrabold text-[#161622] mt-1 uppercase truncate max-w-[56px]">
                    {av.name}
                  </span>
                </button>
              ))}
            </div>
          ) : isG5 ? (
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {KENYAN_AVATAR_LIST.map(av => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handleSelectAvatar(av.id)}
                  className={`p-2 rounded-[14px] border-[3px] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    student.avatar === av.id
                      ? 'border-[#0D0D0D] bg-[#FFD60A] shadow-[3px_3px_0_#0D0D0D]'
                      : 'border-[#0D0D0D] bg-white hover:bg-[#FFD60A]/20 shadow-[2px_2px_0_#0D0D0D]'
                  }`}
                >
                  <KenyanAvatar characterId={av.id} size={48} level={student.level} />
                  <span className="text-[10px] font-black text-[#1A1A1A] mt-1 uppercase truncate max-w-[56px]">
                    {av.name}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {Object.values(AVATARS).map(av => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handleSelectAvatar(av.id)}
                  className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    student.avatar === av.id
                      ? 'border-emerald-400 bg-emerald-950/60 ring-2 ring-emerald-400'
                      : 'border-slate-800 bg-slate-950 hover:border-emerald-700'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${av.bgGradient} flex items-center justify-center text-xl shadow-md`}>
                    {av.emoji}
                  </div>
                  <span className="text-[10px] font-bold text-white mt-1 truncate max-w-[60px]">
                    {av.name.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Grade Selection */}
      <div className={`p-5 space-y-3 ${
        isG6
          ? 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
          : isG5
          ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
          : isG3
          ? 'rounded-[28px] bg-white border-2 border-[#E2CFAE] text-[#1A1A2E]'
          : isG4
          ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
          : 'rounded-[28px] bg-card border-2 border-border'
      }`}>
        <h3 className={`text-sm font-black flex items-center gap-2 ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A] uppercase' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>
          <span>📚</span>
          <span>{language === 'sw' ? 'Darasa la Mtaala wa CBC' : 'CBC Grade Level'}</span>
        </h3>
        <p className={`text-xs ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-muted-foreground'}`}>
          {language === 'sw'
            ? 'Masomo, dhana na changamoto zimepangwa kulingana na muundo wa KICD.'
            : 'Curriculum strands, competencies, and quests are tailored for this grade level.'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {grades.map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                sound.playClick();
                onGradeChange(g.id);
              }}
              className={`p-3 border-2 text-center transition-all cursor-pointer min-h-[56px] flex flex-col items-center justify-center ${
                student.gradeId === g.id
                  ? isG6
                    ? 'rounded-[14px] border border-[#4B3FC4] bg-[#4B3FC4]/10 text-[#4B3FC4] ring-1 ring-[#4B3FC4] font-extrabold shadow-xs'
                    : isG5
                    ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-[#F5C437] text-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D] font-black'
                    : isG3
                    ? 'rounded-2xl border-[#5B3FD9] bg-[#5B3FD9]/15 text-[#5B3FD9] ring-2 ring-[#5B3FD9]'
                    : isG4
                    ? 'rounded-[18px] border-[#4F35C2] bg-[#4F35C2]/15 text-[#4F35C2] ring-2 ring-[#4F35C2]'
                    : 'rounded-2xl border-primary bg-primary/20 text-primary ring-2 ring-primary'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-white text-[#161622] hover:border-[#4A34E0]'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white text-[#0D0D0D] hover:bg-[#FFD60A]/20'
                  : isG3
                  ? 'rounded-2xl border-2 border-[#E2CFAE] bg-white text-[#1A1A2E] hover:border-[#5B2EFF]'
                  : isG4
                  ? 'rounded-[18px] border-2 border-[#DCC9AC] bg-white text-[#1A1A2E] hover:border-[#6A4DFF]'
                  : 'rounded-2xl border-border bg-surface text-muted-foreground hover:border-primary/50'
              }`}
            >
              <span className={`text-sm font-black ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A]' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>{g.name}</span>
              <span className={`text-[10px] ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-muted-foreground'}`}>{g.ageRange}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Religious Education Stream Selection (Family Choice) */}
      <div className={`p-5 border-2 space-y-3 ${
        isG6
          ? 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
          : isG5
          ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
          : isG3
          ? 'rounded-[28px] bg-white border-[#E2CFAE] text-[#1A1A2E]'
          : isG4
          ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
          : 'rounded-[28px] bg-card border-border'
      }`}>
        <h3 className={`text-sm font-black flex items-center gap-2 ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A] uppercase' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>
          <span>⛪</span>
          <span>{language === 'sw' ? 'Elimu ya Dini (Chaguo la Familia)' : 'Religious Education (Family Choice)'}</span>
        </h3>
        <p className={`text-xs ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-muted-foreground'}`}>
          {language === 'sw'
            ? 'Chagua somo la dini la familia yako (Kikristo, Kiislamu au Kihindu) litakaloonekana kwenye masomo yako.'
            : 'Select your family\'s religious education track to display in your curriculum.'}
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: 'CRE', label: 'Christian (CRE)', icon: '⛪' },
            { id: 'IRE', label: 'Islamic (IRE)', icon: '🌙' },
            { id: 'HRE', label: 'Hindu (HRE)', icon: '🕉️' }
          ].map(re => {
            const isSelected = (student.religiousStream || 'CRE') === re.id;
            return (
              <button
                key={re.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  const updated = { ...student, religiousStream: re.id as 'CRE' | 'IRE' | 'HRE' };
                  onStudentUpdated(updated);
                  try {
                    localStorage.setItem('jifuno_religious_stream', re.id);
                  } catch (_) {}
                }}
                className={`p-3 border-2 text-center transition-all cursor-pointer min-h-[56px] flex flex-col items-center justify-center ${
                  isSelected
                    ? isG6
                      ? 'rounded-[14px] border border-[#00B894] bg-[#00B894]/20 text-[#161622] font-extrabold ring-1 ring-[#00B894]'
                      : isG5
                      ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-[#00D1A0] text-[#0D0D0D] font-black shadow-[3px_3px_0_#0D0D0D]'
                      : isG3
                      ? 'rounded-2xl border-2 border-[#00C2A0] bg-[#00C2A0]/25 text-[#1A1A2E] ring-2 ring-[#00C2A0]'
                      : isG4
                      ? 'rounded-[18px] border-2 border-[#00B89C] bg-[#00B89C]/25 text-[#1A1A2E] ring-2 ring-[#00B89C]'
                      : 'rounded-2xl border-emerald-400 bg-emerald-950/60 text-emerald-300 ring-2 ring-emerald-400'
                    : isG6
                    ? 'rounded-[14px] border border-[#D6D6E2] bg-white text-[#161622] hover:border-[#00B894]'
                    : isG5
                    ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white text-[#0D0D0D] hover:bg-[#FFD60A]/20'
                    : isG3
                    ? 'rounded-2xl border-2 border-[#E2CFAE] bg-white text-[#1A1A2E] hover:border-[#00C2A0]'
                    : isG4
                    ? 'rounded-[18px] border-2 border-[#DCC9AC] bg-white text-[#1A1A2E] hover:border-[#00B89C]'
                    : 'rounded-2xl border-slate-800 bg-slate-900 text-gray-400 hover:border-emerald-700'
                }`}
              >
                <span className="text-xl">{re.icon}</span>
                <span className={`text-xs font-black mt-1 ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A]' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>{re.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Daily Learning Goal */}
      <div className={`p-5 border-2 space-y-3 ${
        isG6
          ? 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
          : isG5
          ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
          : isG3
          ? 'rounded-[28px] bg-white border-[#E2CFAE] text-[#1A1A2E]'
          : isG4
          ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
          : 'rounded-[28px] bg-card border-border'
      }`}>
        <h3 className={`text-sm font-black flex items-center gap-2 ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A] uppercase' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>
          <span>🎯</span>
          <span>{language === 'sw' ? 'Lengo la Kila Siku' : 'Daily Learning Goal'}</span>
        </h3>
        <p className={`text-xs ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-muted-foreground'}`}>
          {language === 'sw'
            ? 'Je, unakusudia kufanya mazoezi kwa dakika ngapi kila siku?'
            : 'How many minutes of learning do you aim to complete each day?'}
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          {[5, 10, 15].map(min => (
            <button
              key={min}
              type="button"
              onClick={() => handleGoalChange(min)}
              className={`p-3 border-2 text-center transition-all cursor-pointer min-h-[52px] ${
                dailyGoalMinutes === min
                  ? isG6
                    ? 'rounded-[14px] border border-[#4B3FC4] bg-[#4B3FC4] text-white font-extrabold shadow-xs'
                    : isG5
                    ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-[#5A48D8] text-white font-black shadow-[3px_3px_0_#0D0D0D]'
                    : isG3
                    ? 'rounded-2xl border-[#5B3FD9] bg-[#5B3FD9]/15 text-[#5B3FD9] ring-1 ring-[#5B3FD9]'
                    : isG4
                    ? 'rounded-[18px] border-[#4F35C2] bg-[#4F35C2]/15 text-[#4F35C2] ring-2 ring-[#4F35C2]'
                    : 'rounded-2xl border-primary bg-primary/20 text-primary ring-1 ring-primary'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-white text-[#161622] hover:border-[#4A34E0]'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white text-[#0D0D0D] hover:bg-[#FFD60A]/20'
                  : isG3
                  ? 'rounded-2xl border-2 border-[#E2CFAE] bg-white text-[#1A1A2E] hover:border-[#5B2EFF]'
                  : isG4
                  ? 'rounded-[18px] border-2 border-[#DCC9AC] bg-white text-[#1A1A2E] hover:border-[#6A4DFF]'
                  : 'rounded-2xl border-border bg-surface text-muted-foreground hover:border-primary/50'
              }`}
            >
              <div className={`text-base font-black ${isG6 ? (dailyGoalMinutes === min ? 'text-white' : 'text-[#161622]') : isG5 ? 'text-inherit' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>{min} Min</div>
              <div className={`text-[10px] mt-0.5 ${isG6 ? (dailyGoalMinutes === min ? 'text-white/80' : 'text-[#4B4B63]') : isG5 ? 'text-inherit opacity-80' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-muted-foreground'}`}>
                {min === 5 ? 'Easy' : min === 10 ? 'Regular' : 'Intense'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 4b. Accessibility & Reading Support Settings (Prompt 22) */}
      <div className="p-5 rounded-[24px] bg-card border-2 border-border space-y-4 text-foreground">
        <div>
          <h3 className="text-base font-black">
            {language === 'sw' ? 'Mipangilio ya Ufikiaji na Usomaji' : 'Accessibility & Reading Support'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {language === 'sw'
              ? 'Rekebisha mwendo, sauti, herufi rafiki za kusoma, na ukubwa wa maandishi.'
              : 'Customise motion, sound, haptics, reading font, and larger text (up to 130%).'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = saveAccessibilityPreferences(
                { reduceMotion: !a11yPrefs.reduceMotion },
                student.gradeId
              );
              setA11yPrefs(next);
            }}
            className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-border bg-surface text-xs font-extrabold cursor-pointer flex items-center justify-between"
          >
            <span>{language === 'sw' ? 'Punguza Mwendo' : 'Reduce Motion'}</span>
            <span>{a11yPrefs.reduceMotion ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = saveAccessibilityPreferences(
                { hapticsEnabled: !a11yPrefs.hapticsEnabled },
                student.gradeId
              );
              setA11yPrefs(next);
            }}
            className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-border bg-surface text-xs font-extrabold cursor-pointer flex items-center justify-between"
          >
            <span>{language === 'sw' ? 'Mtetemo (Haptics)' : 'Haptics'}</span>
            <span>{a11yPrefs.hapticsEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = saveAccessibilityPreferences(
                { grade6ReadAloudEnabled: !a11yPrefs.grade6ReadAloudEnabled },
                student.gradeId
              );
              setA11yPrefs(next);
            }}
            className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-border bg-surface text-xs font-extrabold cursor-pointer flex items-center justify-between"
          >
            <span>{language === 'sw' ? 'Soma kwa Sauti' : 'Question Read Aloud'}</span>
            <span>{a11yPrefs.grade6ReadAloudEnabled ? 'ON' : 'AUTO'}</span>
          </button>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-extrabold block">
            {language === 'sw' ? 'Aina ya Herufi ya Kusoma' : 'Dyslexia-Friendly Reading Font'}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'default', label: 'Grade Default' },
              { id: 'lexend', label: 'Lexend' },
              { id: 'atkinson', label: 'Atkinson Hyperlegible' }
            ] as Array<{ id: ReadingFontChoice; label: string }>).map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setA11yPrefs(saveAccessibilityPreferences({ readingFont: opt.id }, student.gradeId))
                }
                className={`min-h-[48px] px-2.5 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                  a11yPrefs.readingFont === opt.id
                    ? 'bg-primary text-on-cta border-primary'
                    : 'bg-surface border-border text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-extrabold block">
            {language === 'sw' ? 'Ukubwa wa Maandishi' : 'Larger Text Scale'}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {([100, 115, 130] as TextScaleOption[]).map(scale => (
              <button
                key={scale}
                type="button"
                onClick={() =>
                  setA11yPrefs(saveAccessibilityPreferences({ textScale: scale }, student.gradeId))
                }
                className={`min-h-[48px] px-3 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                  a11yPrefs.textScale === scale
                    ? 'bg-primary text-on-cta border-primary'
                    : 'bg-surface border-border text-foreground'
                }`}
              >
                {scale}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. PARENT & TEACHER ZONE (Moved Rubric & Sparkle Button here) */}
      <div className={`p-5 border-2 space-y-4 ${
        isG6
          ? 'rounded-[18px] bg-white border border-[#D6D6E2] text-[#161622] shadow-[0_4px_16px_rgba(22,22,34,0.08)]'
          : isG3
          ? 'rounded-[28px] bg-white border-[#E2CFAE] text-[#1A1A2E]'
          : isG4
          ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
          : 'rounded-[28px] bg-card border-2 border-border'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ParentFamilyIcon size={24} className="inline" />
            <div>
              <h3 className={`text-sm font-black ${isG6 ? 'text-[#161622] font-extrabold' : isG3 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>
                {language === 'sw' ? 'Eneo la Wazazi na Walimu' : 'Parent & Teacher Area'}
              </h3>
              <p className={`text-xs font-medium ${isG6 ? 'text-[#4B3FC4] font-bold' : isG3 ? 'text-[#5B3FD9]' : 'text-primary'}`}>
                KICD Rubrics, Competency Breakdown & Pedagogy
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* Toggle Full Strands Rubric */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowFullRubric(!showFullRubric);
            }}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer shadow-md group ${
              isG6
                ? 'rounded-[14px] bg-white hover:bg-[#CFC7FF]/30 border border-[#D6D6E2]'
                : isG3
                ? 'bg-white hover:bg-[#FFC21A]/20 border-2 border-[#FFC21A]'
                : 'bg-slate-900 hover:bg-slate-850 border border-emerald-600/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">📊</span>
              <div>
                <span className={`text-xs font-black block ${
                  isG6 ? 'text-[#161622] group-hover:text-[#4B3FC4]' : isG3 ? 'text-[#1A1A2E] group-hover:text-[#5B3FD9]' : 'text-white group-hover:text-emerald-300'
                }`}>
                  {showFullRubric ? 'Hide Full Rubric' : 'Full Strands Rubric'}
                </span>
                <span className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG3 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
                  View CBC mastery levels & competencies
                </span>
              </div>
            </div>
          </button>

          {/* Socratic AI Tutor Button (The Sparkle Companion) */}
          {onOpenTutor && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenTutor();
              }}
              className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer shadow-md group ${
                isG6
                  ? 'rounded-[14px] bg-white hover:bg-[#CFC7FF]/30 border border-[#D6D6E2]'
                  : isG3
                  ? 'bg-white hover:bg-[#FFC21A]/20 border-2 border-[#FFC21A]'
                  : 'bg-slate-900 hover:bg-slate-850 border border-amber-500/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <SparklesIcon size={24} className="inline text-reward" />
                <div>
                  <span className={`text-xs font-black block ${
                    isG6 ? 'text-[#FF7A2F] group-hover:text-[#4A34E0]' : isG3 ? 'text-[#FF8A00] group-hover:text-[#5B2EFF]' : 'text-amber-300 group-hover:text-amber-200'
                  }`}>
                    Socratic AI Companion
                  </span>
                  <span className={`text-[11px] ${isG6 ? 'text-[#3F3F5C]' : isG3 ? 'text-[#3D3D5C]' : 'text-gray-400'}`}>
                    Consult Rafiki for pedagogical coaching
                  </span>
                </div>
              </div>
            </button>
          )}

          {/* Link Parent Account Button (redeem_parent_link_code) */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowLinkParent(!showLinkParent);
            }}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer shadow-md group sm:col-span-2 ${
              isG6
                ? 'rounded-[14px] bg-white hover:bg-[#CFC7FF]/30 border border-[#D6D6E2]'
                : isG3
                ? 'bg-white hover:bg-[#FFC21A]/20 border-2 border-[#FFC21A]'
                : 'bg-slate-900 hover:bg-slate-850 border border-teal-500/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🔗</span>
              <div>
                <span className={`text-xs font-black block ${
                  isG6 ? 'text-[#17B890] group-hover:text-[#4B3FC4]' : isG3 ? 'text-[#17B890] group-hover:text-[#5B3FD9]' : 'text-teal-300 group-hover:text-teal-200'
                }`}>
                  {showLinkParent
                    ? (language === 'sw' ? 'Funga Kiungo cha Mzazi' : 'Hide Parent Link')
                    : (language === 'sw' ? 'Unganisha na Akaunti ya Mzazi' : 'Link with Parent Account')}
                </span>
                <span className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG3 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
                  {language === 'sw' ? 'Weka msimbo wa tarakimu 6 uliotolewa na mzazi wako' : 'Enter 6-character code generated on parent’s phone'}
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Inline Parent Link Redeemer */}
        {showLinkParent && (
          <div className={`pt-3 border-t space-y-3 animate-fade-in ${isG6 ? 'border-[#D6D6E2]' : isG3 ? 'border-[#E2CFAE]' : 'border-emerald-900/60'}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold flex items-center gap-1.5 ${isG6 ? 'text-[#17B890] font-extrabold' : isG3 ? 'text-[#17B890]' : 'text-teal-300'}`}>
                <span>🔗</span>
                <span>{language === 'sw' ? 'Unganisha Akaunti ya Mzazi' : 'Link with Parent Account'}</span>
              </span>
              <button
                type="button"
                onClick={() => setShowLinkParent(false)}
                className={`text-xs cursor-pointer ${isG6 ? 'text-[#4B4B63] hover:text-[#161622]' : isG3 ? 'text-[#4A4A6A] hover:text-[#1A1A2E]' : 'text-gray-400 hover:text-white'}`}
              >
                ✕ Close
              </button>
            </div>

            <p className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG3 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
              {language === 'sw'
                ? 'Uliza mzazi wako atoe msimbo wa herufi 6 kwenye dashibodi yao, kisha uingize hapa chini:'
                : 'Ask your parent to tap "Generate Link Code" on their Parent Dashboard and enter the 6-character code here:'}
            </p>

            {linkParentFeedback && (
              <div className={`p-2.5 rounded-xl text-xs font-semibold ${
                linkParentFeedback.success
                  ? isG6
                    ? 'bg-[#178F45]/15 border border-[#178F45] text-[#161622]'
                    : isG3
                    ? 'bg-[#1FA85A]/15 border border-[#1FA85A] text-[#1A1A2E]'
                    : 'bg-emerald-950 border border-emerald-500/80 text-emerald-200'
                  : isG6
                    ? 'bg-[#D63A40]/15 border border-[#D63A40] text-[#161622]'
                    : isG3
                    ? 'bg-[#D92D45]/15 border border-[#D92D45] text-[#1A1A2E]'
                    : 'bg-rose-950 border border-rose-500/80 text-rose-200'
              }`}>
                {linkParentFeedback.message}
              </div>
            )}

            <form onSubmit={handleRedeemParentCode} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={parentLinkCode}
                onChange={(e) => setParentLinkCode(e.target.value.toUpperCase())}
                placeholder="e.g. JIF482"
                className={`w-36 text-center font-mono font-black text-sm tracking-widest rounded-xl px-3 py-2 uppercase focus:outline-none ${
                  isG6
                    ? 'bg-white border border-[#D6D6E2] text-[#161622] focus:border-[#4A34E0]'
                    : isG3
                    ? 'bg-white border-2 border-[#FF6A00] text-[#1A1A2E] focus:border-[#5B2EFF]'
                    : 'bg-slate-900 border border-teal-500/60 text-white focus:border-teal-400'
                }`}
              />
              <button
                type="submit"
                disabled={linkingParent || parentLinkCode.trim().length !== 6}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all cursor-pointer shadow disabled:opacity-50 ${
                  isG6
                    ? 'bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white'
                    : isG3
                    ? 'bg-[#5B3FD9] hover:bg-[#3F28A8] text-white'
                    : 'bg-teal-600 hover:bg-teal-500 text-white'
                }`}
              >
                {linkingParent
                  ? (language === 'sw' ? 'Inaunganisha...' : 'Linking...')
                  : (language === 'sw' ? 'Unganisha' : 'Connect Family')}
              </button>
            </form>
          </div>
        )}

        {/* Inline Rubric Viewer */}
        {showFullRubric && (
          <div className={`pt-3 border-t space-y-3 animate-fade-in ${isG3 ? 'border-[#E2CFAE]' : 'border-emerald-900/60'}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${isG3 ? 'text-[#17B890]' : 'text-emerald-400'}`}>
                CBC Grade Matrix: {currentGrade.name}
              </span>
              <button
                type="button"
                onClick={() => setShowFullRubric(false)}
                className={`text-xs cursor-pointer ${isG3 ? 'text-[#4A4A6A] hover:text-[#1A1A2E]' : 'text-gray-400 hover:text-white'}`}
              >
                ✕ Close
              </button>
            </div>
            <CurriculumStrandsTab
              gradeId={student.gradeId}
              student={student}
              onStartQuest={onStartMission || (() => {})}
              language={language}
            />
          </div>
        )}
      </div>

      {/* 6. Preferences: Language, Sound, Motion */}
      <div className={`p-5 border-2 space-y-4 ${
        isG6
          ? 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622]'
          : isG5
          ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
          : isG3
          ? 'rounded-[28px] bg-white border-[#E2CFAE] text-[#1A1A2E]'
          : isG4
          ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
          : 'rounded-[28px] bg-card border border-border'
      }`}>
        <h3 className={`text-sm font-black flex items-center gap-2 ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A] uppercase' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-foreground'}`}>
          <span>⚙️</span>
          <span>{language === 'sw' ? 'Mipangilio ya Programu' : 'App Preferences'}</span>
        </h3>

        <div className={`divide-y ${isG6 ? 'divide-[#D6D6E2]' : isG5 ? 'divide-[#0D0D0D]' : isG3 ? 'divide-[#E2CFAE]' : isG4 ? 'divide-[#DCC9AC]' : 'divide-emerald-950/60'}`}>
          {/* Language Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className={`text-xs font-bold block ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A]' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>
                {language === 'sw' ? 'Lugha ya Mfumo' : 'Interface Language'}
              </span>
              <span className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
                {language === 'en' ? 'English (Default)' : 'Kiswahili'}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleLanguage}
              className={`px-3.5 py-1.5 font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
                isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-white hover:bg-[#CFC7FF]/30 text-[#161622] shadow-xs'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD60A]/20 text-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                  : isG3
                  ? 'rounded-full border-2 border-[#E2CFAE] bg-white hover:bg-[#FFC21A]/20 text-[#1A1A2E]'
                  : isG4
                  ? 'rounded-[16px] border-2 border-[#DCC9AC] bg-white hover:bg-[#4F3CD0]/10 text-[#1A1A2E]'
                  : 'rounded-xl bg-slate-900 border border-emerald-700/80 text-emerald-300 hover:border-emerald-400'
              }`}
            >
              {language === 'en' ? 'Switch to Kiswahili (SW)' : 'Badili hadi English (EN)'}
            </button>
          </div>

          {/* Sound Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className={`text-xs font-bold block ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A]' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>Sound Effects</span>
              <span className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
                {isMuted ? 'Muted' : 'Enabled'}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`px-3.5 py-1.5 font-bold text-xs cursor-pointer transition-all flex items-center gap-1.5 min-h-[44px] ${
                isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-white hover:bg-[#CFC7FF]/30 text-[#161622] shadow-xs'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD60A]/20 text-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                  : isG3
                  ? 'rounded-full border-2 border-[#E2CFAE] bg-white hover:bg-[#FFC21A]/20 text-[#1A1A2E]'
                  : isG4
                  ? 'rounded-[16px] border-2 border-[#DCC9AC] bg-white hover:bg-[#4F3CD0]/10 text-[#1A1A2E]'
                  : 'rounded-xl bg-slate-900 border border-emerald-700/80 text-gray-200 hover:border-emerald-400'
              }`}
            >
              <span>{isMuted ? <SpeakerMuteIcon size={16} className="inline" /> : <SpeakerIcon size={16} className="inline" />}</span>
              <span>{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>
          </div>

          {/* Reduced Motion Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className={`text-xs font-bold block ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A]' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>Smooth Animations</span>
              <span className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
                {reducedMotion ? 'Reduced for battery' : 'Full Motion'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleMotion}
              className={`px-3.5 py-1.5 font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
                isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-white hover:bg-[#CFC7FF]/30 text-[#161622] shadow-xs'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD60A]/20 text-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                  : isG3
                  ? 'rounded-full border-2 border-[#E2CFAE] bg-white hover:bg-[#FFC21A]/20 text-[#1A1A2E]'
                  : isG4
                  ? 'rounded-[16px] border-2 border-[#DCC9AC] bg-white hover:bg-[#4F3CD0]/10 text-[#1A1A2E]'
                  : 'rounded-xl bg-slate-900 border border-emerald-700/80 text-gray-200 hover:border-emerald-400'
              }`}
            >
              {reducedMotion ? 'Enable Full' : 'Reduce Motion'}
            </button>
          </div>

          {/* Data Saver Mode Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className={`text-xs font-bold block ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A]' : isG3 || isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>Data Saver Mode</span>
              <span className={`text-[11px] ${isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 || isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'}`}>
                {dataSaver ? 'Active (Minimal bandwidth & images)' : 'Standard'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleDataSaver}
              className={`px-3.5 py-1.5 border font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
                isG6
                  ? dataSaver
                    ? 'rounded-[14px] bg-[#00B894] border border-[#00B894] text-[#161622] font-bold shadow-xs'
                    : 'rounded-[14px] bg-white border border-[#D6D6E2] text-[#161622] hover:bg-[#CFC7FF]/30'
                  : isG5
                  ? dataSaver
                    ? 'rounded-[12px] bg-[#00D1A0] border-2 border-[#0D0D0D] text-[#0D0D0D] font-black shadow-[2px_2px_0_#0D0D0D]'
                    : 'rounded-[12px] bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] hover:bg-[#FFD60A]/20 shadow-[2px_2px_0_#0D0D0D]'
                  : isG3
                  ? dataSaver
                    ? 'rounded-full bg-[#00C2A0] border-2 border-[#00C2A0] text-[#1A1A2E] font-black'
                    : 'rounded-full bg-white border-2 border-[#E2CFAE] text-[#1A1A2E] hover:bg-[#FFC21A]/20'
                  : isG4
                  ? dataSaver
                    ? 'rounded-[16px] bg-[#00B89C] border-2 border-[#00B89C] text-[#1A1A2E] font-bold'
                    : 'rounded-[16px] bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] hover:bg-[#4F3CD0]/10'
                  : dataSaver
                    ? 'rounded-xl bg-emerald-950 border-emerald-400 text-emerald-300'
                    : 'rounded-xl bg-slate-900 border-emerald-700/80 text-gray-200 hover:border-emerald-400'
              }`}
            >
              {dataSaver ? 'Data Saver: On' : 'Data Saver: Off'}
            </button>
          </div>

          {/* Reduced Motion Setting Toggle */}
          <ReduceMotionToggle className="py-3 border-t border-line/30" />
        </div>
      </div>

      {/* 7. Child Safety & Data Protection Notice */}
      <div className={`p-4 border-2 text-xs space-y-3 leading-relaxed ${
        isG6
          ? 'rounded-[18px] bg-white border border-[#D6D6E2] text-[#4B4B63] shadow-[0_4px_16px_rgba(22,22,34,0.08)]'
          : isG5
          ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#444444]'
          : isG3
          ? 'rounded-[28px] bg-white border-[#E2CFAE] text-[#4A4A6A]'
          : isG4
          ? 'rounded-[22px] bg-white border-2 border-[#DCC9AC] text-[#4A4A6A]'
          : 'rounded-[28px] bg-slate-900/80 border border-emerald-900/60 text-gray-400'
      }`}>
        <div>
          <span className={`font-bold flex items-center gap-1.5 ${isG6 ? 'text-[#178F45] font-extrabold' : isG5 ? 'text-[#17B890] font-black' : isG3 ? 'text-[#17B890]' : 'text-emerald-400'}`}>
            <ShieldIcon size={16} className="inline" />
            <span>Child Privacy & Kenya Data Protection Act</span>
          </span>
          <p className="mt-1">
            Jifuno stores only minimal learner data (grade level and optional school name). No tracking cookies, no public chat, and all records are safeguarded under parent/guardian consent.
          </p>
          <div className="flex items-center gap-3 pt-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onNavigateLegal) onNavigateLegal('privacy');
                else window.location.href = '/privacy';
              }}
              className={`underline font-semibold cursor-pointer ${
                isG6 ? 'text-[#4B3FC4] font-extrabold' : isG5 ? 'text-[#5A48D8] font-black' : isG3 ? 'text-[#5B3FD9] hover:text-[#3F28A8]' : 'text-emerald-400 hover:text-emerald-300'
              }`}
            >
              Privacy Policy
            </button>
            <span className={isG6 ? 'text-[#D6D6E2]' : isG5 ? 'text-[#0D0D0D]' : isG3 ? 'text-[#E2CFAE]' : 'text-gray-600'}>•</span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onNavigateLegal) onNavigateLegal('terms');
                else window.location.href = '/terms';
              }}
              className={`underline font-semibold cursor-pointer ${
                isG6 ? 'text-[#4B3FC4] font-extrabold' : isG5 ? 'text-[#5A48D8] font-black' : isG3 ? 'text-[#5B3FD9] hover:text-[#3F28A8]' : 'text-emerald-400 hover:text-emerald-300'
              }`}
            >
              Terms of Service
            </button>
          </div>
        </div>

        {/* Data Deletion Path */}
        <div className={`pt-2 border-t ${isG6 ? 'border-[#D6D6E2]' : isG3 ? 'border-[#E2CFAE]' : 'border-emerald-950/80'}`}>
          {!showDeleteConfirm ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowDeleteConfirm(true);
              }}
              className="text-[11px] font-bold text-rose-500 hover:text-rose-600 underline cursor-pointer flex items-center gap-1"
            >
              <span>🗑️</span>
              <span>{language === 'sw' ? 'Omba Kufuta Data Yangu (Haki ya Kusahaulika)' : 'Delete My Learning Data (Right to be Forgotten)'}</span>
            </button>
          ) : (
            <ParentGate
              onCancel={() => setShowDeleteConfirm(false)}
              actionDescription="permanently delete child learning data"
            >
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/60 space-y-2.5 animate-fade-in">
                {deleteSuccess ? (
                  <p className="text-emerald-300 font-bold text-xs text-center">
                    {language === 'sw' ? 'Data yako imefutwa kabisa.' : 'Your learning data has been permanently deleted.'}
                  </p>
                ) : (
                  <>
                    <p className="text-rose-200 font-bold text-[11px]">
                      {language === 'sw'
                        ? 'Una uhakika unataka kufuta kabisa masomo yote, alama, na historia yako? Hatua hii haiwezi kutenguliwa.'
                        : 'Are you sure you want to permanently delete all your quiz attempts, review schedule, and learning progress? This action cannot be undone.'}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={handleDeleteData}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer shadow transition-all disabled:opacity-50"
                      >
                        {isDeleting ? 'Deleting...' : (language === 'sw' ? 'Ndio, Futa Data' : 'Yes, Permanently Delete')}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setShowDeleteConfirm(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-300 font-bold text-xs cursor-pointer transition-all"
                      >
                        {language === 'sw' ? 'Ghairi' : 'Cancel'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </ParentGate>
          )}
        </div>
      </div>

      {/* 8. Account Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={onOpenAuthModal}
          className={`flex-1 py-3 border-2 font-bold text-xs transition-all cursor-pointer text-center min-h-[48px] ${
            isG6
              ? 'rounded-[14px] bg-white border border-[#D6D6E2] text-[#161622] font-extrabold shadow-xs hover:bg-[#CFC7FF]/30'
              : isG5
              ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] text-[#0D0D0D] font-black shadow-[4px_4px_0_#0D0D0D] hover:bg-[#FFD60A] active:translate-x-[1px] active:translate-y-[1px]'
              : isG3
              ? 'rounded-full bg-white border-2 border-[#E2CFAE] text-[#1A1A2E] hover:bg-[#FFC21A]/20'
              : 'rounded-2xl bg-slate-900 hover:bg-slate-800 border border-emerald-800 text-gray-300'
          }`}
        >
          Switch Role / Parent Zone
        </button>

        <button
          type="button"
          onClick={onLogout}
          className={`flex-1 py-3 border-2 font-bold text-xs transition-all cursor-pointer text-center min-h-[48px] ${
            isG6
              ? 'rounded-[14px] bg-white border border-[#D63A40] text-[#D63A40] font-extrabold shadow-xs hover:bg-[#D63A40]/10'
              : isG5
              ? 'rounded-[14px] bg-[#E9442F] text-white border-[3px] border-[#0D0D0D] font-black shadow-[4px_4px_0_#0D0D0D] hover:bg-[#d63824] active:translate-x-[1px] active:translate-y-[1px]'
              : isG3
              ? 'rounded-full bg-white border-[#FF4D6A] text-[#FF4D6A] hover:bg-[#FF4D6A]/10'
              : 'rounded-2xl bg-rose-950/40 hover:bg-rose-950/80 border border-rose-800/80 text-rose-300'
          }`}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
};
