import React, { useState } from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { CoinIcon, HeartIcon, ShieldIcon, LightbulbIcon, TrophyIcon } from '../common/JifunoIcons.js';
import { staggerContainerVariants, staggerItemVariants, tapSpringFeedback } from '../../motion/motionPresets.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { useGradeUI } from '../../utils/themeManager.js';

interface Props {
  student: StudentProfile;
  onStudentUpdated: (student: StudentProfile) => void;
  language?: 'en' | 'sw';
}

interface ShopItem {
  id: string;
  titleEn: string;
  titleSw: string;
  descriptionEn: string;
  descriptionSw: string;
  icon: string;
  cost: number;
  category: 'HEARTS' | 'STREAK' | 'TITLE' | 'POWER';
  action: (current: StudentProfile) => Partial<StudentProfile>;
}

export const DukaniShopView: React.FC<Props> = ({
  student,
  onStudentUpdated,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const [purchaseMsg, setPurchaseMsg] = useState<string | null>(null);
  const gradeUI = useGradeUI();

  const ITEMS: ShopItem[] = [
    {
      id: 'item-heart-refill',
      titleEn: 'Full Heart Refill',
      titleSw: 'Jaza Nishati (Mioyo 5)',
      descriptionEn: 'Refill all 5 learning hearts instantly so you can keep practicing without waiting.',
      descriptionSw: 'Pata mioyo yote 5 mara moja uendelee na masomo bila kukwama.',
      icon: 'HEART',
      cost: 20,
      category: 'HEARTS',
      action: () => ({ hearts: 5 })
    },
    {
      id: 'item-streak-freeze',
      titleEn: 'Streak Freeze',
      titleSw: 'Kizuia Mfululizo',
      descriptionEn: 'Protects your streak flame if you miss practice for one day.',
      descriptionSw: 'Inalinda moto wako wa mfululizo usizime ukikosa kusoma kwa siku moja.',
      icon: 'SHIELD',
      cost: 50,
      category: 'STREAK',
      action: () => ({ streakFrozen: true })
    },
    {
      id: 'item-hints-bundle',
      titleEn: '5 Question Hints',
      titleSw: 'Vidokezo 5 vya Rafiki',
      descriptionEn: 'Ask Rafiki for worked steps whenever a question gets tricky.',
      descriptionSw: 'Pata vidokezo vya hatua za kufanya swali likiwa gumu.',
      icon: 'HINT',
      cost: 15,
      category: 'POWER',
      action: () => ({})
    },
    {
      id: 'item-title-savanna',
      titleEn: 'Savanna Champion Title',
      titleSw: 'Cheo cha Bingwa wa Savanna',
      descriptionEn: 'Display the legendary Savanna Champion badge on your profile.',
      descriptionSw: 'Onyesha beji ya hadhi ya Bingwa wa Savanna kwenye wasifu wako.',
      icon: 'TITLE',
      cost: 80,
      category: 'TITLE',
      action: () => ({ equippedTitle: 'Savanna Champion' })
    }
  ];

  const handleBuy = (item: ShopItem) => {
    if (student.coins < item.cost) {
      sound.playIncorrect();
      setPurchaseMsg(
        language === 'sw'
          ? `Huna Shilingi za kutosha! Unahitaji Shilingi ${item.cost}.`
          : `Not enough Shilingi! You need ${item.cost} Shilingi.`
      );
      setTimeout(() => setPurchaseMsg(null), 3500);
      return;
    }

    sound.playLevelUp();
    const updates = item.action(student);
    if (updates.hearts !== undefined) {
      try {
        localStorage.setItem('jifuno_hearts', String(updates.hearts));
      } catch (e) {}
    }
    const updatedStudent: StudentProfile = {
      ...student,
      ...updates,
      coins: student.coins - item.cost
    };
    onStudentUpdated(updatedStudent);

    setPurchaseMsg(
      language === 'sw'
        ? `Hongera! Umenunua ${item.titleSw}!`
        : `Awesome! You purchased ${item.titleEn}!`
    );
    setTimeout(() => setPurchaseMsg(null), 3500);
  };

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 text-left py-4 px-2 sm:px-0">
      {/* Header Banner */}
      <div className={`p-6 bg-card border-2 flex items-center justify-between gap-4 ${cardBorderClass}`}>
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-on-cta bg-cta px-2.5 py-0.5 rounded-md">
            Jifuno Dukani • Shop
          </span>
          <h2 className="text-2xl font-black text-foreground mt-1.5">
            {language === 'sw' ? 'Duka la Shilingi' : 'Shilingi Marketplace'}
          </h2>
          <p className="text-xs text-muted mt-1 leading-relaxed">
            {language === 'sw'
              ? 'Tumia Shilingi ulizoshinda kupata vifaa vya rafiki, vidokezo na tuzo.'
              : 'Use your earned Shilingi to unlock buddy items, hints, and streak protection.'}
          </p>
        </div>

        <div className={`px-4 py-3 bg-reward border-2 border-line text-center shrink-0 ${
          gradeUI.isGrade5 ? 'rounded-[12px] border-[2px] border-[#0D0D0D]' : 'rounded-2xl shadow-sm'
        }`}>
          <span className="text-[10px] text-foreground font-black uppercase block">Your Balance</span>
          <div className="flex items-center gap-1.5 justify-center mt-0.5">
            <CoinIcon size={20} />
            <span className="text-xl font-black text-foreground">{student.coins}</span>
          </div>
        </div>
      </div>

      {/* Purchase Feedback Banner */}
      {purchaseMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-2xl bg-reward border-2 border-line text-foreground font-black text-xs text-center shadow-lg"
        >
          {purchaseMsg}
        </motion.div>
      )}

      {/* Shop Items Grid */}
      <motion.div variants={staggerContainerVariants} initial="hidden" animate="show" custom={reducedMotion} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ITEMS.map(item => {
          const canAfford = student.coins >= item.cost;
          const isFullHearts = item.category === 'HEARTS' && student.hearts >= student.maxHearts;
          const isStreakActive = item.category === 'STREAK' && student.streakFrozen;

          return (
            <motion.div
              key={item.id}
              variants={staggerItemVariants}
              custom={reducedMotion}
              whileTap={tapSpringFeedback(reducedMotion).whileTap}
              className={`p-5 bg-card border-2 flex flex-col justify-between gap-4 ${cardBorderClass}`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-14 h-14 bg-surface border-2 border-line flex items-center justify-center text-3xl shrink-0 ${
                  gradeUI.isGrade5 ? 'rounded-[12px] border-[2px] border-[#0D0D0D]' : 'rounded-2xl'
                }`}>
                  {item.icon === "HEART" ? <HeartIcon state="full" size={32} /> : item.icon === "SHIELD" ? <ShieldIcon size={32} /> : item.icon === "HINT" ? <LightbulbIcon size={32} /> : <TrophyIcon size={32} />}
                </div>
                <div>
                  <h4 className="text-sm font-black text-foreground">
                    {language === 'sw' ? item.titleSw : item.titleEn}
                  </h4>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    {language === 'sw' ? item.descriptionSw : item.descriptionEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line">
                <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                  <CoinIcon size={16} />
                  <span>{item.cost} Shilingi</span>
                </div>

                <button
                  type="button"
                  disabled={!canAfford || isFullHearts || isStreakActive}
                  onClick={() => handleBuy(item)}
                  className={`px-4 py-2 font-black text-xs transition-all cursor-pointer min-h-[44px] ${
                    gradeUI.isGrade5
                      ? 'rounded-[10px] border-[2px] border-[#0D0D0D]'
                      : gradeUI.isGrade6
                      ? 'rounded-[12px]'
                      : 'rounded-xl'
                  } ${
                    isFullHearts || isStreakActive
                      ? 'bg-surface text-muted cursor-not-allowed'
                      : canAfford
                      ? 'bg-reward hover:opacity-90 text-foreground shadow-sm active:scale-95'
                      : 'bg-surface text-muted cursor-not-allowed'
                  }`}
                >
                  {isFullHearts
                    ? 'Full Sparks'
                    : isStreakActive
                    ? 'Protected'
                    : canAfford
                    ? (language === 'sw' ? 'Chukua' : 'Get Item')
                    : 'Need Shilingi'}
                </button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};
