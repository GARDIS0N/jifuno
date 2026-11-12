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
        isG5
          ? 'p-6 rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
          : isG6
          ? 'p-6 rounded-[18px] bg-card border border-[#D6D6E2] shadow-card text-foreground'
          : 'p-6 rounded-card bg-card border-2 border-line text-foreground shadow-card'
      }`}>
        {isG6 && (
          <div className="bg-[#161622] text-white px-5 py-2.5 flex items-center justify-between -mx-6 -mt-6 mb-5 border-b border-[#D6D6E2]">
            <div className="flex items-center gap-2">
              <span className="text-base">🎓</span>
              <span className="font-extrabold text-xs uppercase tracking-wider text-[#D6D6E2]">
                CBC SCHOLAR IDENTITY
              </span>
            </div>
            <span className="text-xs font-bold bg-primary px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider">
              GRADE 6
            </span>
          </div>
        )}
        {isG5 && (
          <div className="bg-[#0D0D0D] text-white px-4 py-2 flex items-center justify-between -mx-6 -mt-6 mb-5 border-b-[3px] border-[#0D0D0D]">
            <div className="flex items-center gap-2">
              <span className="text-xl">🎮</span>
              <span className="font-black text-xs uppercase tracking-wider text-cta">
                PLAYER IDENTITY CARD
              </span>
            </div>
            <span className="text-xs font-bold bg-error px-2.5 py-0.5 rounded text-white border border-white/20">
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
                    ? 'ring-4 ring-[var(--accent)]/30'
                    : isG4
                    ? 'ring-4 ring-primary/30 rounded-card'
                    : 'ring-4 ring-primary/30'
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
                isG5
                  ? 'bg-cta text-on-cta border-2 border-[#0D0D0D] rounded-md shadow-[2px_2px_0_#0D0D0D]'
                  : isG6
                  ? 'bg-primary text-white border border-primary-dark rounded-full font-bold'
                  : 'bg-cta text-on-cta border border-line rounded-button'
              }`}
            >
              ✏️ {language === 'sw' ? 'Badili' : 'Edit'}
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className="text-xl md:text-2xl font-black text-foreground">{student.fullName}</h2>
              <span className={`text-xs font-bold px-2.5 py-0.5 border ${
                isG5
                  ? 'bg-cta text-on-cta border-2 border-[#0D0D0D] rounded-md shadow-[2px_2px_0_#0D0D0D] font-black uppercase'
                  : isG6
                  ? 'bg-surface text-foreground border border-[#D6D6E2] rounded-full font-bold'
                  : 'bg-surface text-foreground border-2 border-line rounded-full'
              }`}>
                Level {student.level}
              </span>
            </div>

            <p className="text-xs font-bold text-primary">
              🏅 {student.equippedTitle || (isG6 ? 'CBC ACADEMY SCHOLAR' : isG5 ? 'ARCADE MASTER' : 'Savanna Explorer')}
            </p>

            <p className="text-xs text-text-muted">
              🏫 {student.schoolName} • 📍 {student.county} County, Kenya
            </p>
          </div>
        </div>
      </div>

      {/* 2. PROMINENT XP & COINS REWARDS SHOWCASE (Moved from Top HUD) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Experience Points (XP) */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG5
            ? 'rounded-[14px] bg-card border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-foreground'
            : isG6
            ? 'rounded-[16px] bg-card border border-[#D6D6E2] shadow-xs text-foreground'
            : 'rounded-card border-2 border-line bg-card text-foreground shadow-card'
        }`}>
          <span className="text-2xl block">⚡</span>
          <span className="text-xl sm:text-2xl font-black block tabular-nums text-primary">
            {student.xp}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider block text-text-muted">
            {language === 'sw' ? 'Jumla ya XP' : 'Total XP'}
          </span>
          <span className="text-[10px] block text-primary font-bold">
            Level {student.level} Rank
          </span>
        </div>

        {/* Shilingi Coins */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG5
            ? 'rounded-[14px] bg-card border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-foreground'
            : isG6
            ? 'rounded-[16px] bg-card border border-[#D6D6E2] shadow-xs text-foreground'
            : 'rounded-card border-2 border-line bg-card text-foreground shadow-card'
        }`}>
          <span className="text-2xl block">🪙</span>
          <span className="text-xl sm:text-2xl font-black block tabular-nums text-reward">
            {student.coins}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider block text-text-muted">
            {language === 'sw' ? 'Sarafu za Dukani' : 'Shilingi Coins'}
          </span>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="text-[10px] font-bold underline cursor-pointer text-cta hover:text-primary"
            >
              {language === 'sw' ? 'Enda Dukani ➔' : 'Spend in Dukani ➔'}
            </button>
          )}
        </div>

        {/* Streak Days */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG5
            ? 'rounded-[14px] bg-card border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-foreground'
            : isG6
            ? 'rounded-[16px] bg-card border border-[#D6D6E2] shadow-xs text-foreground'
            : 'rounded-card border-2 border-line bg-card text-foreground shadow-card'
        }`}>
          <span className="text-2xl block">🔥</span>
          <span className="text-xl sm:text-2xl font-black block tabular-nums text-cta">
            {student.streakDays}d
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider block text-text-muted">
            {language === 'sw' ? 'Mfululizo' : 'Daily Streak'}
          </span>
          <span className="text-[10px] block text-cta font-bold">
            {student.streakDays > 0 ? 'Burning Bright' : 'Start Today!'}
          </span>
        </div>

        {/* Energy Hearts */}
        <div className={`p-4 border-2 shadow-lg text-center space-y-1 ${
          isG5
            ? 'rounded-[14px] bg-card border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-foreground'
            : isG6
            ? 'rounded-[16px] bg-card border border-[#D6D6E2] shadow-xs text-foreground'
            : 'rounded-card border-2 border-line bg-card text-foreground shadow-card'
        }`}>
          <span className="text-2xl block">❤️</span>
          <span className="text-xl sm:text-2xl font-black block tabular-nums text-error">
            {student.hearts} / {student.maxHearts}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider block text-text-muted">
            {language === 'sw' ? 'Nishati ya Moyo' : 'Lesson Hearts'}
          </span>
          <span className="text-[10px] block text-error font-bold">
            {student.hearts === student.maxHearts ? 'Full Energy' : 'Refill in Shop'}
          </span>
        </div>
      </div>

      {/* Avatar Picker Drawer */}
      {isChangingAvatar && (
        <div className={`p-4 space-y-3 animate-fade-in ${
          isG5
            ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
            : isG6
            ? 'rounded-[18px] bg-card border border-[#D6D6E2] shadow-card text-foreground'
            : 'rounded-card bg-card border-2 border-line text-foreground shadow-card'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              {isG6
                ? (language === 'sw' ? 'CHAGUA PICHA YA WASIFU WA MSOMI:' : 'CHOOSE SCHOLAR AVATAR:')
                : isG5
                ? (language === 'sw' ? 'CHAGUA MCHEZAJI WAKO (AVATAR):' : 'CHOOSE YOUR PLAYER AVATAR:')
                : (language === 'sw' ? 'Chagua Picha ya Mnyama:' : 'Choose Your Savanna Avatar:')}
            </span>
            <button
              type="button"
              onClick={() => setIsChangingAvatar(false)}
              className="text-xs cursor-pointer text-text-muted hover:text-foreground"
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
                      ? 'border-primary bg-surface ring-2 ring-primary'
                      : 'border-[#D6D6E2] bg-card hover:bg-surface/30'
                  }`}
                >
                  <KenyanAvatar characterId={av.id} size={48} level={student.level} />
                  <span className="text-[10px] font-extrabold text-foreground mt-1 uppercase truncate max-w-[56px]">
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
                      ? 'border-[#0D0D0D] bg-cta text-on-cta shadow-[3px_3px_0_#0D0D0D]'
                      : 'border-[#0D0D0D] bg-card text-foreground hover:bg-cta/20 shadow-[2px_2px_0_#0D0D0D]'
                  }`}
                >
                  <KenyanAvatar characterId={av.id} size={48} level={student.level} />
                  <span className="text-[10px] font-black text-foreground mt-1 uppercase truncate max-w-[56px]">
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
                  className={`p-3 rounded-card border-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    student.avatar === av.id
                      ? 'border-primary bg-primary-soft ring-2 ring-primary text-foreground'
                      : 'border-line bg-card hover:bg-surface text-foreground'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${av.bgGradient} flex items-center justify-center text-xl shadow-md`}>
                    {av.emoji}
                  </div>
                  <span className="text-[10px] font-bold text-foreground mt-1 truncate max-w-[60px]">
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
        isG5
          ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
          : isG6
          ? 'rounded-[18px] bg-card border border-[#D6D6E2] shadow-card text-foreground'
          : 'rounded-card bg-card border-2 border-line text-foreground shadow-card'
      }`}>
        <h3 className="text-sm font-black flex items-center gap-2 text-foreground">
          <span>📚</span>
          <span>{language === 'sw' ? 'Darasa la Mtaala wa CBC' : 'CBC Grade Level'}</span>
        </h3>
        <p className="text-xs text-text-muted">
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
                  ? isG5
                    ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-cta text-on-cta shadow-[3px_3px_0_#0D0D0D] font-black'
                    : isG6
                    ? 'rounded-[14px] border border-primary bg-primary/10 text-primary ring-1 ring-primary font-extrabold shadow-xs'
                    : 'rounded-card border-2 border-primary bg-primary-soft text-primary ring-2 ring-primary'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card text-foreground hover:bg-cta/20'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-card text-foreground hover:border-primary'
                  : 'rounded-card border-2 border-line bg-card text-foreground hover:border-primary'
              }`}
            >
              <span className="text-sm font-black text-foreground">{g.name}</span>
              <span className="text-[10px] text-text-muted">{g.ageRange}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Religious Education Stream Selection (Family Choice) */}
      <div className={`p-5 border-2 space-y-3 ${
        isG5
          ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
          : isG6
          ? 'rounded-[18px] bg-card border border-[#D6D6E2] shadow-card text-foreground'
          : 'rounded-card bg-card border-2 border-line text-foreground shadow-card'
      }`}>
        <h3 className="text-sm font-black flex items-center gap-2 text-foreground">
          <span>⛪</span>
          <span>{language === 'sw' ? 'Elimu ya Dini (Chaguo la Familia)' : 'Religious Education (Family Choice)'}</span>
        </h3>
        <p className="text-xs text-text-muted">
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
                    ? isG5
                      ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-kiswahili text-[#0D0D0D] font-black shadow-[3px_3px_0_#0D0D0D]'
                      : isG6
                      ? 'rounded-[14px] border border-kiswahili bg-kiswahili/20 text-foreground font-extrabold ring-1 ring-kiswahili'
                      : 'rounded-card border-2 border-kiswahili bg-kiswahili/20 text-foreground ring-2 ring-kiswahili'
                    : isG5
                    ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card text-foreground hover:bg-cta/20'
                    : isG6
                    ? 'rounded-[14px] border border-[#D6D6E2] bg-card text-foreground hover:border-kiswahili'
                    : 'rounded-card border-2 border-line bg-card text-foreground hover:border-kiswahili'
                }`}
              >
                <span className="text-xl">{re.icon}</span>
                <span className="text-xs font-black mt-1 text-foreground">{re.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Daily Learning Goal */}
      <div className={`p-5 border-2 space-y-3 ${
        isG5
          ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
          : isG6
          ? 'rounded-[18px] bg-card border border-[#D6D6E2] shadow-card text-foreground'
          : 'rounded-card bg-card border-2 border-line text-foreground shadow-card'
      }`}>
        <h3 className="text-sm font-black flex items-center gap-2 text-foreground">
          <span>🎯</span>
          <span>{language === 'sw' ? 'Lengo la Kila Siku' : 'Daily Learning Goal'}</span>
        </h3>
        <p className="text-xs text-text-muted">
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
                  ? isG5
                    ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-primary text-white font-black shadow-[3px_3px_0_#0D0D0D]'
                    : isG6
                    ? 'rounded-[14px] border border-primary bg-primary text-white font-extrabold shadow-xs'
                    : 'rounded-card border-2 border-primary bg-primary text-white ring-1 ring-primary'
                  : isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card text-foreground hover:bg-cta/20'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-card text-foreground hover:border-primary'
                  : 'rounded-card border-2 border-line bg-card text-foreground hover:border-primary'
              }`}
            >
              <div className={`text-base font-black ${dailyGoalMinutes === min ? 'text-white' : 'text-foreground'}`}>{min} Min</div>
              <div className={`text-[10px] mt-0.5 ${dailyGoalMinutes === min ? 'text-white/80' : 'text-text-muted'}`}>
                {min === 5 ? 'Easy' : min === 10 ? 'Regular' : 'Intense'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 5. PARENT & TEACHER ZONE (Moved Rubric & Sparkle Button here) */}
      <div className={`p-5 border-2 space-y-4 ${
        isG6
          ? 'rounded-[18px] bg-card border border-[#D6D6E2] text-foreground shadow-card'
          : 'rounded-card bg-card border-2 border-line text-foreground shadow-card'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">👨‍👩‍👧</span>
            <div>
              <h3 className="text-sm font-black text-foreground">
                {language === 'sw' ? 'Eneo la Wazazi na Walimu' : 'Parent & Teacher Area'}
              </h3>
              <p className="text-xs font-medium text-primary">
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
            className={`p-4 rounded-card border-2 text-left transition-all cursor-pointer shadow-md group ${
              isG6
                ? 'rounded-[14px] bg-card hover:bg-surface/30 border border-[#D6D6E2]'
                : 'bg-card hover:bg-surface border-2 border-line'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">📊</span>
              <div>
                <span className="text-xs font-black block text-foreground group-hover:text-primary">
                  {showFullRubric ? 'Hide Full Rubric' : 'Full Strands Rubric'}
                </span>
                <span className="text-[11px] text-text-muted">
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
              className={`p-4 rounded-card border-2 text-left transition-all cursor-pointer shadow-md group ${
                isG6
                  ? 'rounded-[14px] bg-card hover:bg-surface/30 border border-[#D6D6E2]'
                  : 'bg-card hover:bg-surface border-2 border-line'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🦉</span>
                <div>
                  <span className="text-xs font-black block text-cta group-hover:text-primary">
                    Socratic AI Companion
                  </span>
                  <span className="text-[11px] text-text-muted">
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
            className={`p-4 rounded-card border-2 text-left transition-all cursor-pointer shadow-md group sm:col-span-2 ${
              isG6
                ? 'rounded-[14px] bg-card hover:bg-surface/30 border border-[#D6D6E2]'
                : 'bg-card hover:bg-surface border-2 border-line'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🔗</span>
              <div>
                <span className="text-xs font-black block text-primary group-hover:text-primary">
                  {showLinkParent
                    ? (language === 'sw' ? 'Funga Kiungo cha Mzazi' : 'Hide Parent Link')
                    : (language === 'sw' ? 'Unganisha na Akaunti ya Mzazi' : 'Link with Parent Account')}
                </span>
                <span className="text-[11px] text-text-muted">
                  {language === 'sw' ? 'Weka msimbo wa tarakimu 6 uliotolewa na mzazi wako' : 'Enter 6-character code generated on parent’s phone'}
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Inline Parent Link Redeemer */}
        {showLinkParent && (
          <div className={`pt-3 border-t space-y-3 animate-fade-in ${isG6 ? 'border-[#D6D6E2]' : 'border-line'}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5 text-primary">
                <span>🔗</span>
                <span>{language === 'sw' ? 'Unganisha Akaunti ya Mzazi' : 'Link with Parent Account'}</span>
              </span>
              <button
                type="button"
                onClick={() => setShowLinkParent(false)}
                className="text-xs cursor-pointer text-text-muted hover:text-foreground"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-[11px] text-text-muted">
              {language === 'sw'
                ? 'Uliza mzazi wako atoe msimbo wa herufi 6 kwenye dashibodi yao, kisha uingize hapa chini:'
                : 'Ask your parent to tap "Generate Link Code" on their Parent Dashboard and enter the 6-character code here:'}
            </p>

            {linkParentFeedback && (
              <div className={`p-2.5 rounded-xl text-xs font-semibold ${
                linkParentFeedback.success
                  ? 'bg-success-soft border border-success text-foreground'
                  : 'bg-error-soft border border-error text-foreground'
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
                    ? 'bg-card border border-[#D6D6E2] text-foreground focus:border-primary'
                    : 'bg-surface border-2 border-line text-foreground focus:border-primary'
                }`}
              />
              <button
                type="submit"
                disabled={linkingParent || parentLinkCode.trim().length !== 6}
                className="px-4 py-2 font-bold text-xs rounded-xl transition-all cursor-pointer shadow disabled:opacity-50 bg-cta hover:opacity-90 text-on-cta"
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
          <div className="pt-3 border-t border-line space-y-3 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-primary">
                CBC Grade Matrix: {currentGrade.name}
              </span>
              <button
                type="button"
                onClick={() => setShowFullRubric(false)}
                className="text-xs cursor-pointer text-text-muted hover:text-foreground"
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
        isG5
          ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
          : isG6
          ? 'rounded-[18px] bg-card border border-[#D6D6E2] shadow-card text-foreground'
          : 'rounded-card bg-card border-2 border-line text-foreground shadow-card'
      }`}>
        <h3 className="text-sm font-black flex items-center gap-2 text-foreground">
          <span>⚙️</span>
          <span>{language === 'sw' ? 'Mipangilio ya Programu' : 'App Preferences'}</span>
        </h3>

        <div className={`divide-y ${isG5 ? 'divide-[#0D0D0D]' : isG6 ? 'divide-[#D6D6E2]' : 'divide-line'}`}>
          {/* Language Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold block text-foreground">
                {language === 'sw' ? 'Lugha ya Mfumo' : 'Interface Language'}
              </span>
              <span className="text-[11px] text-text-muted">
                {language === 'en' ? 'English (Default)' : 'Kiswahili'}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleLanguage}
              className={`px-3.5 py-1.5 font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
                isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card hover:bg-cta/20 text-foreground shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-card hover:bg-surface/30 text-foreground shadow-xs'
                  : 'rounded-button border-2 border-line bg-card hover:bg-surface text-foreground'
              }`}
            >
              {language === 'en' ? 'Switch to Kiswahili (SW)' : 'Badili hadi English (EN)'}
            </button>
          </div>

          {/* Sound Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold block text-foreground">Sound Effects</span>
              <span className="text-[11px] text-text-muted">
                {isMuted ? 'Muted' : 'Enabled'}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`px-3.5 py-1.5 font-bold text-xs cursor-pointer transition-all flex items-center gap-1.5 min-h-[44px] ${
                isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card hover:bg-cta/20 text-foreground shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-card hover:bg-surface/30 text-foreground shadow-xs'
                  : 'rounded-button border-2 border-line bg-card hover:bg-surface text-foreground'
              }`}
            >
              <span>{isMuted ? '🔇' : '🔊'}</span>
              <span>{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>
          </div>

          {/* Reduced Motion Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold block text-foreground">Smooth Animations</span>
              <span className="text-[11px] text-text-muted">
                {reducedMotion ? 'Reduced for battery' : 'Full Motion'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleMotion}
              className={`px-3.5 py-1.5 font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
                isG5
                  ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card hover:bg-cta/20 text-foreground shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                  : isG6
                  ? 'rounded-[14px] border border-[#D6D6E2] bg-card hover:bg-surface/30 text-foreground shadow-xs'
                  : 'rounded-button border-2 border-line bg-card hover:bg-surface text-foreground'
              }`}
            >
              {reducedMotion ? 'Enable Full' : 'Reduce Motion'}
            </button>
          </div>

          {/* Data Saver Mode Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold block text-foreground">Data Saver Mode</span>
              <span className="text-[11px] text-text-muted">
                {dataSaver ? 'Active (Minimal bandwidth & images)' : 'Standard'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleDataSaver}
              className={`px-3.5 py-1.5 border font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
                dataSaver
                  ? 'rounded-button bg-kiswahili border-2 border-kiswahili text-white font-bold'
                  : isG5
                  ? 'rounded-[12px] bg-card border-2 border-[#0D0D0D] text-foreground hover:bg-cta/20 shadow-[2px_2px_0_#0D0D0D]'
                  : isG6
                  ? 'rounded-[14px] bg-card border border-[#D6D6E2] text-foreground hover:bg-surface/30'
                  : 'rounded-button bg-card border-2 border-line text-foreground hover:bg-surface'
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
        isG5
          ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-text-muted'
          : isG6
          ? 'rounded-[18px] bg-card border border-[#D6D6E2] text-text-muted shadow-card'
          : 'rounded-card bg-card border-2 border-line text-text-muted shadow-card'
      }`}>
        <div>
          <span className="font-bold flex items-center gap-1.5 text-success">
            <span>🛡️</span>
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
              className="underline font-semibold cursor-pointer text-primary"
            >
              Privacy Policy
            </button>
            <span className="text-text-muted">•</span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onNavigateLegal) onNavigateLegal('terms');
                else window.location.href = '/terms';
              }}
              className="underline font-semibold cursor-pointer text-primary"
            >
              Terms of Service
            </button>
          </div>
        </div>

        {/* Data Deletion Path */}
        <div className={`pt-2 border-t ${isG6 ? 'border-[#D6D6E2]' : 'border-line'}`}>
          {!showDeleteConfirm ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowDeleteConfirm(true);
              }}
              className="text-[11px] font-bold text-error hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>🗑️</span>
              <span>{language === 'sw' ? 'Omba Kufuta Data Yangu (Haki ya Kusahaulika)' : 'Delete My Learning Data (Right to be Forgotten)'}</span>
            </button>
          ) : (
            <ParentGate
              onCancel={() => setShowDeleteConfirm(false)}
              actionDescription="permanently delete child learning data"
            >
              <div className="p-3 rounded-xl bg-error-soft border border-error space-y-2.5 animate-fade-in text-foreground">
                {deleteSuccess ? (
                  <p className="text-success font-bold text-xs text-center">
                    ✅ {language === 'sw' ? 'Data yako imefutwa kabisa.' : 'Your learning data has been permanently deleted.'}
                  </p>
                ) : (
                  <>
                    <p className="text-error font-bold text-[11px]">
                      ⚠️ {language === 'sw'
                        ? 'Una uhakika unataka kufuta kabisa masomo yote, alama, na historia yako? Hatua hii haiwezi kutenguliwa.'
                        : 'Are you sure you want to permanently delete all your quiz attempts, review schedule, and learning progress? This action cannot be undone.'}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={handleDeleteData}
                        className="px-3 py-1.5 rounded-lg bg-error hover:opacity-90 text-white font-bold text-xs cursor-pointer shadow transition-all disabled:opacity-50"
                      >
                        {isDeleting ? 'Deleting...' : (language === 'sw' ? 'Ndio, Futa Data' : 'Yes, Permanently Delete')}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setShowDeleteConfirm(false)}
                        className="px-3 py-1.5 rounded-lg bg-surface hover:opacity-80 text-foreground font-bold text-xs cursor-pointer transition-all border border-line"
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
            isG5
              ? 'rounded-[14px] bg-card border-[3px] border-[#0D0D0D] text-foreground font-black shadow-[4px_4px_0_#0D0D0D] hover:bg-cta active:translate-x-[1px] active:translate-y-[1px]'
              : isG6
              ? 'rounded-[14px] bg-card border border-[#D6D6E2] text-foreground font-extrabold shadow-xs hover:bg-surface/30'
              : 'rounded-button bg-card border-2 border-line text-foreground hover:bg-surface shadow-sm'
          }`}
        >
          👨‍👩‍👧 Switch Role / Parent Zone
        </button>

        <button
          type="button"
          onClick={onLogout}
          className={`flex-1 py-3 border-2 font-bold text-xs transition-all cursor-pointer text-center min-h-[48px] ${
            isG5
              ? 'rounded-[14px] bg-error text-white border-[3px] border-[#0D0D0D] font-black shadow-[4px_4px_0_#0D0D0D] hover:opacity-90 active:translate-x-[1px] active:translate-y-[1px]'
              : 'rounded-button bg-card border-2 border-error text-error hover:bg-error-soft shadow-sm'
          }`}
        >
          🚪 Sign Out
        </button>
      </div>
    </div>
  );
};
