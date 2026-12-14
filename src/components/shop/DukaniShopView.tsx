import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Lock, Sparkles, Award, Users } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { CoinIcon, ShieldIcon, TrophyIcon } from '../common/JifunoIcons.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { Buddy, getBuddyForGrade } from '../mascot/Buddy.js';
import { ChunkyButton } from '../ui/ChunkyButton.js';
import {
  SHOP_ITEMS,
  STICKER_CATALOG,
  ShopCatalogItem,
  StickerCatalogItem,
  getShopInventory,
  purchaseShopItem,
  equipShopItem,
  getCrewStatus
} from '../../services/shopCatalog.js';

interface Props {
  student: StudentProfile;
  onStudentUpdated: (student: StudentProfile) => void;
  language?: 'en' | 'sw';
}

type ShopSubTab = 'SHOP' | 'STICKERS' | 'CREW';

const StickerSvg: React.FC<{ motif: StickerCatalogItem['motif']; primary: string; accent: string }> = ({
  motif,
  primary,
  accent
}) => (
  <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
    <circle cx="32" cy="32" r="28" fill={accent} opacity="0.22" stroke={primary} strokeWidth="3" />
    {motif === 'mtkenya' && (
      <path d="M12 48 L32 14 L52 48 Z" fill={primary} stroke={accent} strokeWidth="2.5" />
    )}
    {motif === 'flamingos' && (
      <>
        <circle cx="28" cy="22" r="6" fill={primary} />
        <path d="M28 28 Q24 38 36 42 L34 52" stroke={primary} strokeWidth="4" fill="none" strokeLinecap="round" />
      </>
    )}
    {motif === 'baobab' || motif === 'acacia' ? (
      <>
        <rect x="29" y="28" width="6" height="22" rx="3" fill={primary} />
        <ellipse cx="32" cy="24" rx="16" ry="9" fill={accent} />
      </>
    ) : motif !== 'mtkenya' && motif !== 'flamingos' ? (
      <circle cx="32" cy="32" r="12" fill={primary} />
    ) : null}
  </svg>
);

export const DukaniShopView: React.FC<Props> = ({
  student,
  onStudentUpdated,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);

  const [subTab, setSubTab] = useState<ShopSubTab>('SHOP');
  const [inventory, setInventory] = useState(() => getShopInventory(student.id));
  const [confirmItem, setConfirmItem] = useState<ShopCatalogItem | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [equipPulse, setEquipPulse] = useState(false);

  // Re-sync shop inventory whenever the active learner changes (multi-child switching)
  useEffect(() => {
    setInventory(getShopInventory(student.id));
    setConfirmItem(null);
    setStatusMessage(null);
  }, [student.id]);

  // Allow Escape key to dismiss purchase confirmation modal
  useEffect(() => {
    if (!confirmItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmItem]);

  const currentBuddyId = getBuddyForGrade(gradeUI.grade);
  const crewList = useMemo(() => getCrewStatus(gradeUI.grade), [gradeUI.grade]);
  const pastCrewBuddies = useMemo(() => crewList.filter(c => c.unlocked), [crewList]);

  const unlockedStickers = useMemo(
    () => STICKER_CATALOG.filter(st => inventory.unlockedStickerIds.includes(st.id)),
    [inventory.unlockedStickerIds]
  );

  const handleConfirmPurchase = () => {
    if (!confirmItem) return;
    const res = purchaseShopItem(student.id, confirmItem.id, student.coins);
    setConfirmItem(null);

    if (!res.ok) {
      sound.playIncorrect();
      setStatusMessage(
        language === 'sw'
          ? `Unahitaji Shilingi ${res.missingShilingi ?? confirmItem.costShilingi} zaidi.`
          : `You need ${res.missingShilingi ?? confirmItem.costShilingi} more Shilingi.`
      );
      return;
    }

    sound.playLevelUp();
    setInventory(res.inventory);
    if (confirmItem.category === 'STREAK') {
      onStudentUpdated({ ...student, coins: res.remainingShilingi, streakFrozen: true });
    } else {
      onStudentUpdated({ ...student, coins: res.remainingShilingi });
    }
    setEquipPulse(true);
    setTimeout(() => setEquipPulse(false), 750);
    setStatusMessage(
      language === 'sw'
        ? `Hongera! Umepata ${confirmItem.titleSw}!`
        : `Awesome! You unlocked ${confirmItem.titleEn}!`
    );
  };

  const handleEquip = (itemId: string) => {
    sound.playClick();
    const updated = equipShopItem(student.id, itemId);
    setInventory(updated);
    setEquipPulse(true);
    setTimeout(() => setEquipPulse(false), 750);
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-5 text-left py-4 px-2 sm:px-0">
      {/* Header Banner: Balance strictly in Shilingi + Live Buddy Preview */}
      <div
        style={{
          backgroundColor: tokens.neutralBg,
          borderColor: tokens.neutralBorder,
          color: tokens.neutralText
        }}
        className="rounded-[22px] border-2 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <motion.div
            animate={
              equipPulse && !reducedMotion
                ? { scale: [1, 1.15, 1], rotate: [0, -6, 6, 0] }
                : { scale: 1 }
            }
            transition={{ duration: 0.45 }}
            className="shrink-0 p-2 rounded-[18px] border-2"
            style={{
              backgroundColor:
                inventory.equippedColorId === 'gold-glow'
                  ? tokens.chipBg
                  : inventory.equippedColorId === 'meadow-glow'
                  ? tokens.correctBg
                  : tokens.pageBg,
              borderColor: tokens.neutralBorder
            }}
          >
            <Buddy
              character={currentBuddyId}
              emotion={equipPulse ? 'cheering' : 'happy'}
              size="sm"
              accessory={inventory.equippedAccessory}
              ariaLabel="Your buddy wearing equipped gear"
            />
          </motion.div>

          <div>
            <span
              className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
              style={{
                backgroundColor: tokens.chipBg,
                borderColor: tokens.chipBorder,
                color: tokens.chipText
              }}
            >
              {language === 'sw' ? 'Duka la Shilingi' : 'Shilingi Shop'}
            </span>
            <h2 className="text-2xl font-black font-display mt-1" style={{ color: tokens.cardHeadingText }}>
              {language === 'sw' ? 'Zawadi, Stika na Marafiki' : 'Gear, Stickers & Crew'}
            </h2>
            <p className="text-xs font-semibold mt-0.5" style={{ color: tokens.cardMutedText }}>
              {language === 'sw'
                ? 'Tumia Shilingi ulizoshinda darasani pekee.'
                : 'Spend Shilingi earned from lessons and quests.'}
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundColor: tokens.primary,
            borderColor: tokens.primaryEdge,
            color: tokens.primaryText
          }}
          className="px-4 py-3 rounded-[16px] border-2 border-b-[4px] text-center shrink-0"
        >
          <span className="text-[10px] font-black uppercase block">
            {language === 'sw' ? 'Salio Lako' : 'Your Shilingi'}
          </span>
          <div className="flex items-center gap-1.5 justify-center mt-0.5">
            <CoinIcon size={20} />
            <span className="text-xl font-black tabular-nums num-lining">{student.coins}</span>
          </div>
        </div>
      </div>

      {/* 3 Sub-Tabs: Shop, Sticker Book, Crew */}
      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Shop sections">
        {[
          { id: 'SHOP' as const, labelEn: 'Shop', labelSw: 'Duka', Icon: Sparkles },
          { id: 'STICKERS' as const, labelEn: 'Sticker Book', labelSw: 'Kitabu cha Stika', Icon: Award },
          { id: 'CREW' as const, labelEn: 'Crew', labelSw: 'Marafiki', Icon: Users }
        ].map(t => {
          const active = subTab === t.id;
          const Icon = t.Icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                sound.playClick();
                setSubTab(t.id);
              }}
              style={{
                backgroundColor: active ? tokens.primary : tokens.neutralBg,
                borderColor: active ? tokens.primaryEdge : tokens.neutralBorder,
                color: active ? tokens.primaryText : tokens.neutralText
              }}
              className="min-h-[48px] px-3 py-2 rounded-[14px] border-2 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{language === 'sw' ? t.labelSw : t.labelEn}</span>
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div
          role="status"
          style={{
            backgroundColor: tokens.correctBg,
            borderColor: tokens.correctBorder,
            color: tokens.correctText
          }}
          className="p-3.5 rounded-[16px] border-2 text-sm font-extrabold text-center"
        >
          {statusMessage}
        </div>
      )}

      {/* TAB 1: SHILINGI SHOP */}
      {subTab === 'SHOP' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SHOP_ITEMS.map(item => {
            const isOwned = inventory.ownedItemIds.includes(item.id) && item.category !== 'STREAK';
            const isStreakProtected = item.category === 'STREAK' && student.streakFrozen;
            const isEquipped =
              (item.accessoryValue && inventory.equippedAccessory === item.accessoryValue) ||
              (item.colorVariant && inventory.equippedColorId === item.colorVariant);
            const canAfford = student.coins >= item.costShilingi;
            const missing = Math.max(0, item.costShilingi - student.coins);
            const dimmed = !isOwned && !isStreakProtected && !canAfford;

            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: tokens.neutralBg,
                  borderColor: isEquipped ? tokens.selectedBorder : tokens.neutralBorder,
                  color: tokens.neutralText
                }}
                className={`p-5 rounded-[20px] border-2 flex flex-col justify-between gap-4 transition-opacity ${
                  dimmed ? 'opacity-70' : 'opacity-100'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    style={{ backgroundColor: tokens.chipBg, borderColor: tokens.chipBorder }}
                    className="w-12 h-12 rounded-[14px] border-2 flex items-center justify-center shrink-0"
                  >
                    {item.category === 'STREAK' ? (
                      <ShieldIcon size={26} />
                    ) : (
                      <TrophyIcon size={26} />
                    )}
                  </div>
                  <div>
                    <h4 className="text-base font-black" style={{ color: tokens.cardHeadingText }}>
                      {language === 'sw' ? item.titleSw : item.titleEn}
                    </h4>
                    <p className="text-xs font-semibold mt-1 leading-relaxed" style={{ color: tokens.cardMutedText }}>
                      {language === 'sw' ? item.descriptionSw : item.descriptionEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
                  <div className="inline-flex items-center gap-1.5 text-sm font-black num-lining">
                    <CoinIcon size={16} />
                    <span>{item.costShilingi} Shilingi</span>
                  </div>

                  {isStreakProtected ? (
                    <span
                      style={{ backgroundColor: tokens.correctBg, color: tokens.correctText }}
                      className="px-3 py-2 rounded-[12px] text-xs font-black"
                    >
                      {language === 'sw' ? 'Imelindwa' : 'Protected'}
                    </span>
                  ) : isOwned ? (
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: tokens.chipBg, color: tokens.chipText }}
                        className="px-2.5 py-1 rounded-full text-[11px] font-black"
                      >
                        {language === 'sw' ? 'Unamiliki' : 'Owned'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEquip(item.id)}
                        style={{
                          backgroundColor: isEquipped ? tokens.selectedBg : tokens.primary,
                          borderColor: isEquipped ? tokens.selectedBorder : tokens.primaryEdge,
                          color: isEquipped ? tokens.selectedText : tokens.primaryText
                        }}
                        className="min-h-[44px] px-3.5 py-2 rounded-[12px] border-2 text-xs font-black cursor-pointer"
                      >
                        {isEquipped
                          ? language === 'sw'
                            ? 'Imevaliwa'
                            : 'Equipped'
                          : language === 'sw'
                          ? 'Vaa'
                          : 'Equip'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        sound.playClick();
                        setConfirmItem(item);
                      }}
                      style={{
                        backgroundColor: canAfford ? tokens.primary : tokens.disabledBg,
                        borderColor: canAfford ? tokens.primaryEdge : tokens.disabledBorder,
                        color: canAfford ? tokens.primaryText : tokens.disabledText
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-[12px] border-2 text-xs font-black ${
                        canAfford ? 'cursor-pointer' : 'cursor-not-allowed'
                      }`}
                    >
                      {canAfford
                        ? language === 'sw'
                          ? 'Pata sasa'
                          : 'Unlock'
                        : language === 'sw'
                        ? `Bado ${missing} Shilingi`
                        : `Need ${missing} more Shilingi`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: STICKER BOOK */}
      {subTab === 'STICKERS' && (
        <div className="space-y-4">
          {unlockedStickers.length === 0 ? (
            <div
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder,
                color: tokens.neutralText
              }}
              className="rounded-[20px] border-2 p-6 text-center space-y-2"
            >
              <p className="text-lg font-black" style={{ color: tokens.cardHeadingText }}>
                {language === 'sw' ? 'Bado hujakusanya stika' : 'Your Sticker Book is ready!'}
              </p>
              <p className="text-sm font-semibold" style={{ color: tokens.cardMutedText }}>
                {language === 'sw'
                  ? 'Maliza vitengo na ufungue Kasha la Kila Siku kukusanya stika za Kenya.'
                  : 'Complete lessons and open Daily Chests to collect Kenyan animals, foods and landmarks.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {unlockedStickers.map(st => (
                <div
                  key={st.id}
                  style={{
                    backgroundColor: tokens.neutralBg,
                    borderColor: tokens.neutralBorder,
                    color: tokens.neutralText
                  }}
                  className="p-4 rounded-[18px] border-2 flex items-start gap-3.5"
                >
                  <StickerSvg motif={st.motif} primary={tokens.primary} accent={tokens.accent1} />
                  <div>
                    <h4 className="font-black text-base" style={{ color: tokens.cardHeadingText }}>
                      {language === 'sw' ? st.titleSw : st.titleEn}
                    </h4>
                    <p className="text-xs font-semibold mt-1 leading-relaxed" style={{ color: tokens.cardMutedText }}>
                      {language === 'sw' ? st.funFactSw : st.funFactEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Graduated Past-Grade Buddies Stay Forever */}
          <div
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: tokens.neutralBorder,
              color: tokens.neutralText
            }}
            className="p-4 rounded-[18px] border-2 space-y-2"
          >
            <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tokens.cardMutedText }}>
              {language === 'sw' ? 'Marafiki Wako wa Darasa' : 'Saved Grade Buddies'}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {pastCrewBuddies.map(b => (
                <div
                  key={b.character}
                  style={{ borderColor: tokens.neutralBorder }}
                  className="px-3 py-2 rounded-[14px] border-2 flex items-center gap-2"
                >
                  <Buddy character={b.character} emotion="happy" size="sm" ariaLabel={b.name} />
                  <span className="text-xs font-black">{b.name} (G{b.grade})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CREW SCREEN (Unlocked & Locked Silhouette Future Buddies) */}
      {subTab === 'CREW' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {crewList.map(member => (
            <div
              key={member.character}
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: member.isCurrent ? tokens.selectedBorder : tokens.neutralBorder,
                color: tokens.neutralText
              }}
              className="p-4 rounded-[20px] border-2 text-center flex flex-col items-center justify-between gap-2.5"
            >
              <div
                style={!member.unlocked ? { filter: 'brightness(0)', opacity: 0.45 } : undefined}
                aria-hidden={!member.unlocked}
              >
                <Buddy
                  character={member.character}
                  emotion={member.isCurrent ? 'cheering' : 'happy'}
                  size="sm"
                  accessory={member.isCurrent ? inventory.equippedAccessory : 'none'}
                  ariaLabel={member.unlocked ? member.name : `Locked Grade ${member.grade} buddy`}
                />
              </div>

              <div className="space-y-1">
                <h4 className="font-black text-base" style={{ color: tokens.cardHeadingText }}>
                  {member.unlocked ? member.name : `Grade ${member.grade}`}
                </h4>
                {member.unlocked ? (
                  <span
                    style={{ backgroundColor: tokens.correctBg, color: tokens.correctText }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black"
                  >
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                    <span>{member.isCurrent ? 'Your Buddy' : `Grade ${member.grade} Buddy`}</span>
                  </span>
                ) : (
                  <span
                    style={{ backgroundColor: tokens.disabledBg, color: tokens.disabledText }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Unlocks in Grade {member.grade}</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Purchase Confirmation Modal */}
      <AnimatePresence>
        {confirmItem && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={language === 'sw' ? confirmItem.titleSw : confirmItem.titleEn}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
            onClick={() => setConfirmItem(null)}
          >
            <motion.div
              initial={reducedMotion ? undefined : { scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? undefined : { scale: 0.92, opacity: 0 }}
              transition={springTransition}
              onClick={e => e.stopPropagation()}
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder,
                color: tokens.neutralText
              }}
              className="w-full max-w-sm rounded-[22px] border-2 p-6 space-y-4 text-center shadow-2xl"
            >
              <h3 className="text-xl font-black font-display" style={{ color: tokens.cardHeadingText }}>
                {language === 'sw' ? 'Thibitisha Chaguo Lako' : 'Confirm with Shilingi'}
              </h3>
              <p className="text-sm font-semibold" style={{ color: tokens.cardMutedText }}>
                {language === 'sw'
                  ? `Je, ungependa kupata ${confirmItem.titleSw} kwa Shilingi ${confirmItem.costShilingi}?`
                  : `Get ${confirmItem.titleEn} for ${confirmItem.costShilingi} Shilingi?`}
              </p>

              <div className="space-y-2">
                <ChunkyButton grade={gradeUI.grade} variant="primary" onClick={handleConfirmPurchase}>
                  {language === 'sw' ? 'NDIO, PATA SASA' : 'CONFIRM'}
                </ChunkyButton>
                <button
                  type="button"
                  onClick={() => setConfirmItem(null)}
                  style={{ color: tokens.cardMutedText }}
                  className="w-full min-h-[44px] text-sm font-extrabold cursor-pointer"
                >
                  {language === 'sw' ? 'Ghairi' : 'Cancel'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
