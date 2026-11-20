import React, { useState } from 'react';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import {
  Buddy,
  BUDDY_ACCESSORIES,
  BUDDY_CHARACTERS,
  BUDDY_EMOTIONS,
  BUDDY_META,
  BuddyAccessory,
  BuddySize
} from '../mascot/Buddy.js';

export const DevBuddiesScreen: React.FC = () => {
  const [accessory, setAccessory] = useState<BuddyAccessory>('none');
  const [size, setSize] = useState<BuddySize>('md');
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);

  return (
    <div className="min-h-screen w-full bg-app-bg text-app-text py-6 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-app-card border border-app-line rounded-2xl p-4 sm:p-5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-app-text-muted">
              Jifuno CBC Developer Reference · /dev/buddies
            </p>
            <h1 className="text-2xl font-black text-app-text">
              Grade Buddy Characters & Six Emotions
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/dev/themes"
              className="px-3 py-2 rounded-xl text-xs font-extrabold bg-app-surface text-app-primary border border-app-line hover:border-app-primary"
            >
              /dev/themes
            </a>
            <a
              href="/"
              className="px-3 py-2 rounded-xl text-xs font-extrabold underline text-app-text"
            >
              Back to app
            </a>
          </div>
        </header>

        {/* Controls: Accessory, Size, Reduce Motion */}
        <section className="flex flex-wrap items-center gap-4 bg-app-card border border-app-line rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-app-text-muted mr-1">Accessory:</span>
            {BUDDY_ACCESSORIES.map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => setAccessory(acc)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold capitalize border-2 cursor-pointer ${
                  accessory === acc
                    ? 'bg-app-primary text-white border-app-primary'
                    : 'bg-app-surface text-app-text border-app-line'
                }`}
              >
                {acc}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-app-text-muted mr-1">Size:</span>
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSize(sz)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase border-2 cursor-pointer ${
                  size === sz
                    ? 'bg-app-primary text-white border-app-primary'
                    : 'bg-app-surface text-app-text border-app-line'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setReduceMotion((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
              reduceMotion
                ? 'bg-app-primary text-white border-app-primary'
                : 'bg-app-surface text-app-text border-app-line'
            }`}
          >
            Reduce motion: {reduceMotion ? 'ON' : 'OFF'}
          </button>
        </section>

        {/* All 4 Buddies x 6 Emotions */}
        <div className="space-y-6">
          {BUDDY_CHARACTERS.map((charId) => {
            const meta = BUDDY_META[charId];
            const tokens = getGradeUiTokens(meta.grade);

            return (
              <section
                key={charId}
                style={{
                  backgroundColor: tokens.pageBg,
                  color: tokens.headingText,
                  borderRadius: tokens.cardRadius
                }}
                className="p-5 border-2 border-black/15 space-y-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider opacity-90">
                      Grade {meta.grade} · {meta.themeName}
                    </span>
                    <h2
                      className="text-2xl font-bold"
                      style={{ fontFamily: tokens.fontDisplay }}
                    >
                      {meta.name} the {meta.species}
                    </h2>
                  </div>
                  <span
                    className="text-xs font-bold px-3 py-1 rounded-full"
                    style={{
                      backgroundColor: tokens.surfaceBg,
                      color: tokens.headingText
                    }}
                  >
                    {meta.personality} · {meta.signatureItem}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {BUDDY_EMOTIONS.map((emotion) => (
                    <div
                      key={emotion}
                      style={{
                        backgroundColor: tokens.neutralBg,
                        color: tokens.neutralText,
                        borderColor: tokens.neutralBorder,
                        borderRadius: tokens.buttonRadius
                      }}
                      className="p-3 border-2 flex flex-col items-center justify-between gap-2 text-center"
                    >
                      <Buddy
                        character={charId}
                        emotion={emotion}
                        size={size}
                        accessory={accessory}
                        reducedMotionOverride={reduceMotion}
                      />
                      <span className="text-xs font-extrabold uppercase tracking-wider">
                        {emotion}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DevBuddiesScreen;
