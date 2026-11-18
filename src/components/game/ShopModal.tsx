import React, { useState } from 'react';
import { StudentProfile } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { CoinIcon } from '../common/CoinIcon.js';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  student: StudentProfile;
  onStudentUpdated: (student: StudentProfile) => void;
}

export const ShopModal: React.FC<Props> = ({
  isOpen,
  onClose,
  student,
  onStudentUpdated
}) => {
  const [loadingItem, setLoadingItem] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const gradeUI = useGradeUI();

  if (!isOpen) return null;

  const items = [
    {
      id: 'HEARTS_REFILL',
      title: 'Full Hearts Refill',
      swahiliTitle: 'Rejesha Uhai Wote',
      cost: 40,
      icon: '❤️',
      description: 'Restores your hearts to maximum (5/5) so you can keep playing and exploring without pause!'
    },
    {
      id: 'STREAK_FREEZE',
      title: 'Streak Freeze Shield',
      swahiliTitle: 'Ngao ya Kulinda Mfululizo',
      cost: 60,
      icon: '🛡️',
      description: 'Protects your active daily streak from resetting if you miss practice for a busy school day.'
    },
    {
      id: 'HINT_OWL',
      title: 'Hint Owl Feather',
      swahiliTitle: 'Bundi wa Mashauri',
      cost: 25,
      icon: '🦉',
      description: 'Summons Mwalimu Rafiki for instant Socratic guidance on challenging CBE questions.'
    }
  ];

  const handleBuy = async (item: any) => {
    if (student.coins < item.cost) {
      sound.playIncorrect();
      setToastMessage('Not enough coins! Complete more missions to earn coins.');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    setLoadingItem(item.id);
    try {
      const res = await cbeApi.buyShopItem(student.id, item.id);
      sound.playCoin();
      setToastMessage(res.message);
      onStudentUpdated(res.student);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      sound.playIncorrect();
      setToastMessage(err.message || 'Purchase failed');
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setLoadingItem(null);
    }
  };

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] rounded-[18px]'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className={`bg-card border-2 w-full max-w-lg shadow-2xl overflow-hidden space-y-4 p-5 md:p-6 text-foreground ${cardBorderClass}`}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🏬</span>
            <div>
              <h3 className="text-lg font-black text-foreground">Dukani Safari Shop</h3>
              <p className="text-xs text-muted">Spend your hard-earned Kenyan coins on power-ups!</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-reward border-2 border-line px-3 py-1 rounded-full text-xs font-black text-foreground">
              <span>{student.coins}</span>
              <CoinIcon size={15} />
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="text-muted hover:text-foreground font-bold text-lg p-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="p-3 rounded-xl bg-reward border-2 border-line text-foreground text-xs font-black text-center animate-fade-in shadow-sm">
            {toastMessage}
          </div>
        )}

        {/* Items List */}
        <div className="space-y-3">
          {items.map(item => {
            const canAfford = student.coins >= item.cost;

            return (
              <div
                key={item.id}
                className={`p-4 border-2 transition-all flex items-center justify-between gap-4 ${
                  gradeUI.isGrade5
                    ? 'rounded-[12px] border-[2px] border-[#0D0D0D] bg-card hover:bg-surface'
                    : gradeUI.isGrade6
                    ? 'rounded-[14px] border border-line bg-card hover:bg-surface'
                    : 'rounded-2xl border-line bg-surface hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 flex items-center justify-center text-2xl shrink-0 bg-card border-2 border-line ${
                    gradeUI.isGrade5 ? 'rounded-[10px]' : 'rounded-2xl'
                  }`}>
                    {item.icon}
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                      <span>{item.title}</span>
                      <span className="text-[10px] text-muted font-medium">({item.swahiliTitle})</span>
                    </h4>
                    <p className="text-xs text-muted leading-snug mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loadingItem === item.id || !canAfford}
                  onClick={() => handleBuy(item)}
                  className={`px-4 py-2.5 font-black text-xs shrink-0 transition-all cursor-pointer min-h-[44px] ${
                    gradeUI.isGrade5
                      ? 'rounded-[10px] border-[2px] border-[#0D0D0D]'
                      : gradeUI.isGrade6
                      ? 'rounded-[12px]'
                      : 'rounded-xl'
                  } ${
                    canAfford
                      ? 'bg-reward hover:opacity-90 text-foreground shadow-sm active:scale-95'
                      : 'bg-surface text-muted cursor-not-allowed opacity-60'
                  }`}
                >
                  {loadingItem === item.id ? (
                    '...'
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <span>{item.cost}</span>
                      <CoinIcon size={14} />
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="text-xs text-muted hover:text-foreground font-bold cursor-pointer"
          >
            Back to Adventure
          </button>
        </div>
      </div>
    </div>
  );
};
