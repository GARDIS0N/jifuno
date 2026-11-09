import React, { useState } from 'react';
import { Kasuku, KasukuMood } from '../mascot/Kasuku.js';
import { Mbweha, MbwehaMood } from '../mascot/Mbweha.js';
import { Character } from '../common/Character.js';
import { KenyanAvatar, KENYAN_AVATAR_LIST } from '../illustrations/KenyanAvatars.js';
import { StudentPencilIllustration } from '../illustrations/StudentPencilIllustration.js';

const KASUKU_MOODS: { mood: KasukuMood; label: string; sampleText: string }[] = [
  { mood: 'happy', label: 'Happy (Idle / Blink)', sampleText: 'Jambo, rafiki!' },
  { mood: 'waving', label: 'Waving (Welcome)', sampleText: 'Karibu Jifuno!' },
  { mood: 'cheering', label: 'Cheering (Correct / Win)', sampleText: 'Safi sana! Umepatia!' },
  { mood: 'thinking', label: 'Thinking (Question / Hint)', sampleText: 'Hebu tufikirie pamoja...' },
  { mood: 'oops', label: 'Oops (Gentle, Not Scary)', sampleText: 'Jaribu tena! Unaweza!' },
  { mood: 'sleepy', label: 'Sleepy (Rest / Inactive)', sampleText: 'Zzz...' },
  { mood: 'celebrating', label: 'Celebrating (Quest Complete)', sampleText: 'Hongera sana!' }
];

const MBWEHA_MOODS: { mood: MbwehaMood; label: string; sampleText: string }[] = [
  { mood: 'calm', label: 'Calm / Grounded (Idle)', sampleText: 'Niko hapa kusaidia.' },
  { mood: 'waving', label: 'Waving (Welcome / Hello)', sampleText: 'Karibu msafiri!' },
  { mood: 'peeking', label: 'Peeking (Over Cards / Horizon)', sampleText: 'Tuko tayari?' },
  { mood: 'thinking', label: 'Thinking (Clues / Lessons)', sampleText: 'Hebu tusome kwa makini...' },
  { mood: 'cheering', label: 'Cheering (Quest Complete / Win)', sampleText: 'Hongera sana! Umefaulu!' },
  { mood: 'curious', label: 'Curious (Quests / Exploration)', sampleText: 'Kuna nini hapa?' }
];

interface Props {
  onClose: () => void;
}

export const CharacterGalleryModal: React.FC<Props> = ({ onClose }) => {
  const [bgStyle, setBgStyle] = useState<'sand' | 'parchment' | 'beige' | 'light6' | 'dark' | 'white'>('light6');

  const bgClasses = {
    sand: 'bg-[#FFF1DC] text-[#1A1A2E]',
    parchment: 'bg-[#F6EBDD] text-[#1A1A2E]',
    beige: 'bg-[#EADFCF] text-[#1A1A1A]',
    light6: 'bg-[#F4F4F8] text-[#161622]',
    dark: 'bg-[#0F172A] text-white',
    white: 'bg-white text-slate-900'
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/80 backdrop-blur-md p-4 sm:p-6 flex flex-col items-center">
      <div className={`w-full max-w-5xl rounded-3xl p-6 sm:p-8 shadow-2xl transition-colors duration-200 ${bgClasses[bgStyle]}`}>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4 mb-6 border-current/20">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🦜</span>
              <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight">
                Character Inspection Gallery
              </h1>
            </div>
            <p className="text-xs sm:text-sm opacity-70 mt-1">
              Dev-Only Tool (?dev=characters) • 180px Scale Verification • Contrast & Fill Validation
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Background Selector */}
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/10 dark:bg-white/10 text-xs font-bold">
              <button
                type="button"
                onClick={() => setBgStyle('sand')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  bgStyle === 'sand' ? 'bg-[#FF8A1F] text-white font-black shadow-sm' : 'hover:bg-black/5'
                }`}
              >
                Warm Sand (#FFF1DC)
              </button>
              <button
                type="button"
                onClick={() => setBgStyle('parchment')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  bgStyle === 'parchment' ? 'bg-[#4F35C2] text-white font-black shadow-sm' : 'hover:bg-black/5'
                }`}
              >
                Parchment (#F6EBDD)
              </button>
              <button
                type="button"
                onClick={() => setBgStyle('beige')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  bgStyle === 'beige' ? 'bg-[#5A48D8] text-white font-black shadow-sm' : 'hover:bg-black/5'
                }`}
              >
                Grade 5 Beige (#EADFCF)
              </button>
              <button
                type="button"
                onClick={() => setBgStyle('light6')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  bgStyle === 'light6' ? 'bg-[#4B3FC4] text-white font-black shadow-sm' : 'hover:bg-black/5'
                }`}
              >
                Grade 6 Academy (#F4F4F8)
              </button>
              <button
                type="button"
                onClick={() => setBgStyle('dark')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  bgStyle === 'dark' ? 'bg-[#5B3FD9] text-white font-black shadow-sm' : 'hover:bg-black/5'
                }`}
              >
                Dark (#0F172A)
              </button>
              <button
                type="button"
                onClick={() => setBgStyle('white')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  bgStyle === 'white' ? 'bg-slate-900 text-white font-black shadow-sm' : 'hover:bg-black/5'
                }`}
              >
                Pure White
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-12 h-12 rounded-2xl bg-black/10 dark:bg-white/10 hover:bg-black/20 text-xl font-black cursor-pointer flex items-center justify-center transition-all"
              aria-label="Close Character Gallery"
            >
              ✕
            </button>
          </div>
        </div>

        {/* SECTION 1: KASUKU (Grade 3 Mascot) - All 7 Moods */}
        <section className="space-y-4 mb-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black flex items-center gap-2">
              <span>Kasuku The Parrot</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#17B890] text-slate-950 font-black">
                Grade 3 Official Mascot
              </span>
            </h2>
            <span className="text-xs opacity-60 font-mono font-bold">Size: 180px • All 7 Moods</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {KASUKU_MOODS.map(({ mood, label, sampleText }) => (
              <div
                key={mood}
                className="p-5 rounded-3xl bg-white/40 dark:bg-black/30 border border-current/15 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="min-h-[220px] flex items-center justify-center">
                  <Kasuku
                    mood={mood}
                    size={180}
                    speechText={sampleText}
                  />
                </div>
                <div className="mt-3 pt-2 border-t border-current/10 w-full">
                  <div className="font-black text-sm capitalize">{mood}</div>
                  <div className="text-[11px] opacity-70 mt-0.5">{label}</div>
                </div>
              </div>
            ))}

            {/* Peeking variant */}
            <div className="p-5 rounded-3xl bg-white/40 dark:bg-black/30 border border-current/15 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
              <div className="min-h-[220px] flex items-end justify-center w-full">
                <div className="w-full h-16 bg-[#5B3FD9] rounded-2xl relative flex items-center justify-center text-white font-bold text-xs">
                  <span className="relative z-10">Card Edge</span>
                  <div className="absolute -top-16 left-1/2 -translate-x-1/2">
                    <Kasuku
                      mood="happy"
                      size={120}
                      peeking={true}
                    />
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-current/10 w-full">
                <div className="font-black text-sm">Peeking (Hero Card)</div>
                <div className="text-[11px] opacity-70 mt-0.5">Top-half clip over hero container</div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: MBWEHA (Grade 4 Fox Companion) */}
        <section className="space-y-4 mb-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black flex items-center gap-2">
              <span>Mbweha The Bat-Eared Fox</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#4F35C2] text-white font-black">
                Grade 4 Official Companion
              </span>
            </h2>
            <span className="text-xs opacity-60 font-mono font-bold">Size: 140px • All 6 Story Moods • Scarf #4F35C2</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {MBWEHA_MOODS.map(({ mood, label, sampleText }) => (
              <div
                key={mood}
                className="p-5 rounded-3xl bg-white/40 dark:bg-black/30 border border-current/15 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="min-h-[180px] flex items-center justify-center">
                  <Mbweha
                    mood={mood}
                    size={140}
                    speechText={sampleText}
                  />
                </div>
                <div className="mt-3 pt-2 border-t border-current/10 w-full">
                  <div className="font-black text-sm capitalize">{mood}</div>
                  <div className="text-[11px] opacity-70 mt-0.5">{label}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: GRADE 5 PLAYER IDENTITIES (8 Diverse Kenyan Avatars - NO MASCOT) */}
        <section className="space-y-4 mb-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black flex items-center gap-2">
                <span>🕹️ Grade 5 Player Identities (No Mascot)</span>
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#5A48D8] text-white font-black border border-[#0D0D0D]">
                  8 Kenyan Kids • 160px & 64px Scales
                </span>
              </h2>
              <p className="text-xs opacity-70 mt-0.5">
                Arcade Player Identities in square outlined frames with LV badges. Verified non-transparent fills.
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-[#F5C437] text-[#0D0D0D] border-2 border-[#0D0D0D]">
              GRADE 5 THEME
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {KENYAN_AVATAR_LIST.map(av => (
              <div
                key={av.id}
                className="p-5 rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A] flex flex-col items-center text-center"
              >
                {/* 160px Preview */}
                <div className="min-h-[170px] flex items-center justify-center p-2">
                  <KenyanAvatar characterId={av.id} size={150} level={5} />
                </div>

                {/* 64px HUD Scale Comparison */}
                <div className="flex items-center gap-2 mt-2 p-1.5 rounded-lg bg-[#EADFCF] border-2 border-[#0D0D0D]">
                  <KenyanAvatar characterId={av.id} size={52} level={1} />
                  <div className="text-left">
                    <div className="text-[10px] font-black uppercase text-[#0D0D0D]">HUD Scale (64px)</div>
                    <div className="text-[9px] font-bold text-[#5A48D8]">LV 1 Active</div>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t-2 border-[#0D0D0D] w-full">
                  <div className="font-black text-sm uppercase text-[#1A1A1A]">{av.name}</div>
                  <div className="text-[11px] font-bold text-[#5A48D8]">{av.region}</div>
                  <div className="text-[10px] text-[#444444] mt-0.5">{av.description}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

                {/* SECTION 4: GRADE 6 SCHOLAR & TEEN AVATARS (NO MASCOT) */}
        <section className="space-y-4 mb-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black flex items-center gap-2">
                <span>🎓 Grade 6 CBC Scholar & Teen Avatars (No Mascot)</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#4B3FC4] text-white font-extrabold border border-[#3B2FA8]">
                  Editorial Illustration & Circular Avatars
                </span>
              </h2>
              <p className="text-xs opacity-70 mt-0.5">
                Mature Scholar personality: Student with Giant 2B Pencil (≥220px on onboarding & empty states) + 8 diverse circular teen avatars.
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#E8E8F0] text-[#161622] border border-[#D6D6E2]">
              GRADE 6 ACADEMY
            </span>
          </div>

          {/* Spot Editorial Illustration Showcase (Student with Giant 2B Pencil) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] flex flex-col items-center text-center">
              <div className="min-h-[240px] flex items-center justify-center p-2">
                <StudentPencilIllustration size={230} />
              </div>
              <div className="mt-4 pt-3 border-t border-[#D6D6E2] w-full text-left">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-[#161622]">Student with Giant 2B Pencil</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#4B3FC4]/10 text-[#4B3FC4]">230px Onboarding Scale</span>
                </div>
                <p className="text-xs text-[#4B4B63] mt-1">
                  Original editorial vector SVG: deep indigo blazer (#3B2FA8), gold accents (#F2B705), apricot notepad (#D9823F), circular spectacles, and "GRADE 6 • CBC ACADEMY" banner.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] flex flex-col items-center text-center">
              <div className="min-h-[240px] flex items-center justify-center p-2">
                <StudentPencilIllustration size={220} variant="empty" />
              </div>
              <div className="mt-4 pt-3 border-t border-[#D6D6E2] w-full text-left">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-[#161622]">Empty State / Revision Cleared</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#178F45]/10 text-[#178F45]">Empty State Scale</span>
                </div>
                <p className="text-xs text-[#4B4B63] mt-1">
                  Editorial variant for zero reviews pending, completed assessment modules, and milestone checkpoints.
                </p>
              </div>
            </div>
          </div>

          {/* 8 Circular Kenyan Teen Avatars */}
          <div className="mt-6">
            <h3 className="text-sm font-extrabold text-[#161622] mb-3 flex items-center gap-2">
              <span>8 Diverse Kenyan Teen Avatars (120px Profile & 48px Header Scales)</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#E8E8F0] text-[#4B4B63]">Circular Framing • Hairline #D6D6E2 Border</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {KENYAN_AVATAR_LIST.map(av => (
                <div
                  key={av.id}
                  className="p-5 rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] text-[#161622] flex flex-col items-center text-center"
                >
                  {/* 120px Profile Scale */}
                  <div className="min-h-[140px] flex items-center justify-center p-2">
                    <div className="rounded-full border border-[#D6D6E2] bg-white p-1 shadow-xs">
                      <KenyanAvatar characterId={av.id} size={120} level={6} />
                    </div>
                  </div>

                  {/* 48px Header Scale Comparison */}
                  <div className="flex items-center gap-2.5 mt-2 p-2 rounded-[14px] bg-[#F4F4F8] border border-[#D6D6E2] w-full">
                    <div className="rounded-full border border-[#D6D6E2] bg-white p-0.5">
                      <KenyanAvatar characterId={av.id} size={44} level={6} />
                    </div>
                    <div className="text-left">
                      <div className="text-[10px] font-extrabold uppercase text-[#161622]">Header HUD (48px)</div>
                      <div className="text-[9px] font-semibold text-[#4B3FC4]">Grade 6 Scholar</div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#D6D6E2] w-full">
                    <div className="font-extrabold text-sm text-[#161622]">{av.name}</div>
                    <div className="text-[11px] font-semibold text-[#4B3FC4]">{av.region}</div>
                    <div className="text-[10px] text-[#4B4B63] mt-0.5">{av.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: RAFIKI (Savanna Owl / App Guide) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black flex items-center gap-2">
              <span>Rafiki The Owl</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1FA85A] text-white font-black">
                AI Companion / Savanna Guide
              </span>
            </h2>
            <span className="text-xs opacity-60 font-mono font-bold">Size: 180px • Universal Guide</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-5 rounded-3xl bg-white/40 dark:bg-black/30 border border-current/15 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
              <div className="min-h-[220px] flex items-center justify-center">
                <Character
                  type="rafiki"
                  size={180}
                />
              </div>
              <div className="mt-3 pt-2 border-t border-current/10 w-full">
                <div className="font-black text-sm">Rafiki Waving</div>
                <div className="text-[11px] opacity-70 mt-0.5">Welcome & AI Tutor Guide</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
