import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useTheme, ReadingFontOption } from '../../context/ThemeProvider.js';
import { ChunkyButton, OptionCard, LessonProgressBar, StatChip } from '../ui/index.js';

const GRADES: GradeTheme[] = ['3', '4', '5', '6'];

interface TypeSpec {
  screenTitlePx: number;
  questionPx: number;
  answerPx: number;
  passagePx: number;
  buttonPx: number;
  helperPx: number;
  fontLabel: string;
}

const TYPE_SPECS: Record<GradeTheme, TypeSpec> = {
  '1': {
    screenTitlePx: 32,
    questionPx: 28,
    answerPx: 22,
    passagePx: 18,
    buttonPx: 20,
    helperPx: 16,
    fontLabel: 'Fredoka Bold / Andika Regular'
  },
  '2': {
    screenTitlePx: 32,
    questionPx: 28,
    answerPx: 22,
    passagePx: 18,
    buttonPx: 20,
    helperPx: 16,
    fontLabel: 'Fredoka Bold / Andika Regular'
  },
  '3': {
    screenTitlePx: 32,
    questionPx: 28,
    answerPx: 22,
    passagePx: 18,
    buttonPx: 20,
    helperPx: 16,
    fontLabel: 'Fredoka Bold / Andika Regular'
  },
  '4': {
    screenTitlePx: 30,
    questionPx: 24,
    answerPx: 20,
    passagePx: 17,
    buttonPx: 18,
    helperPx: 16,
    fontLabel: 'Baloo 2 ExtraBold / Nunito SemiBold'
  },
  '5': {
    screenTitlePx: 28,
    questionPx: 22,
    answerPx: 18,
    passagePx: 16,
    buttonPx: 17,
    helperPx: 16,
    fontLabel: 'Baloo 2 Bold / Nunito'
  },
  '6': {
    screenTitlePx: 28,
    questionPx: 20,
    answerPx: 18,
    passagePx: 16,
    buttonPx: 16,
    helperPx: 16,
    fontLabel: 'Poppins SemiBold / Nunito Sans'
  },
  '7': {
    screenTitlePx: 26,
    questionPx: 19,
    answerPx: 17,
    passagePx: 16,
    buttonPx: 16,
    helperPx: 15,
    fontLabel: 'Poppins SemiBold / Nunito Sans'
  },
  '8': {
    screenTitlePx: 26,
    questionPx: 19,
    answerPx: 17,
    passagePx: 16,
    buttonPx: 16,
    helperPx: 15,
    fontLabel: 'Poppins SemiBold / Nunito Sans'
  },
  '9': {
    screenTitlePx: 26,
    questionPx: 19,
    answerPx: 17,
    passagePx: 16,
    buttonPx: 16,
    helperPx: 15,
    fontLabel: 'Poppins SemiBold / Nunito Sans'
  }
};

export const DevThemesScreen: React.FC = () => {
  const { readingFont, setReadingFont } = useTheme();

  const resolveBodyFont = (defaultFont: string): string => {
    if (readingFont === 'lexend') return "'Lexend', sans-serif";
    if (readingFont === 'atkinson') return "'Atkinson Hyperlegible', sans-serif";
    return defaultFont;
  };

  return (
    <div className="min-h-screen w-full bg-app-bg text-app-text py-6 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-app-card border border-app-line rounded-2xl p-4 sm:p-5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-app-text-muted">
              Jifuno CBC Developer Reference · /dev/themes
            </p>
            <h1 className="text-2xl font-black text-app-text">
              Four Grade Themes, Design Tokens & Type Scale
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-app-text-muted mr-1">
              Reading-support font:
            </span>
            {(['default', 'lexend', 'atkinson'] as ReadingFontOption[]).map((opt) => {
              const active = readingFont === opt;
              const label =
                opt === 'default'
                  ? 'Grade Default'
                  : opt === 'lexend'
                  ? 'Lexend'
                  : 'Atkinson Hyperlegible';
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setReadingFont(opt)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-app-primary text-white border-app-primary'
                      : 'bg-app-surface text-app-text border-app-line hover:border-app-primary'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <a
              href="/dev/buddies"
              className="px-3 py-2 rounded-xl text-xs font-extrabold bg-app-surface text-app-primary border border-app-line hover:border-app-primary"
            >
              /dev/buddies
            </a>
            <a
              href="/"
              className="px-3 py-2 rounded-xl text-xs font-extrabold underline text-app-text"
            >
              Back to app
            </a>
          </div>
        </header>

        {/* Side-by-side 4 Grade Themes */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
          {GRADES.map((g) => {
            const tokens = getGradeUiTokens(g);
            const spec = TYPE_SPECS[g];
            const bodyFont = resolveBodyFont(tokens.fontBody);

            const swatches: Array<{ label: string; hex: string }> = [
              { label: 'Bg', hex: tokens.pageBg },
              { label: 'Surf', hex: tokens.surfaceBg },
              { label: 'CTA', hex: tokens.primary },
              { label: 'Acc1', hex: tokens.accent1 },
              { label: 'Acc2', hex: tokens.accent2 },
              { label: 'OK', hex: tokens.correctBorder },
              { label: 'Try', hex: tokens.wrongBorder }
            ];

            return (
              <section
                key={g}
                data-grade={g}
                style={{
                  backgroundColor: tokens.pageBg,
                  color: tokens.headingText,
                  borderRadius: tokens.cardRadius,
                  fontFamily: bodyFont
                }}
                className="p-4 sm:p-5 space-y-4 border-2 border-black/15"
              >
                {/* Theme Title Header */}
                <div
                  style={{
                    backgroundColor: tokens.surfaceBg,
                    borderRadius: tokens.buttonRadius,
                    color: tokens.headingText
                  }}
                  className="p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider">
                    <span>Grade {g}</span>
                    <span>{tokens.buddyName} · {tokens.minTouchTarget}px</span>
                  </div>
                  <h2
                    style={{
                      fontFamily: tokens.fontDisplay,
                      fontSize: `${spec.screenTitlePx}px`,
                      lineHeight: 1.15
                    }}
                    className="font-bold"
                  >
                    {tokens.themeName}
                  </h2>
                </div>

                {/* Swatch Strip */}
                <div className="grid grid-cols-7 gap-1.5">
                  {swatches.map((s) => (
                    <div key={s.label} className="text-center space-y-1">
                      <div
                        className="h-7 rounded-lg border border-black/20"
                        style={{ backgroundColor: s.hex }}
                        title={`${s.label}: ${s.hex}`}
                      />
                      <span className="block text-[10px] font-bold leading-none">
                        {s.label}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Progress Bar & Stat Chips */}
                <div className="space-y-2.5">
                  <LessonProgressBar progress={68} grade={g} label={`Grade ${g} progress`} />
                  <div className="flex flex-wrap gap-1.5">
                    <StatChip type="streak" value={4} grade={g} />
                    <StatChip type="xp" value={125} grade={g} />
                    <StatChip type="coins" value={30} grade={g} />
                  </div>
                </div>

                {/* Sample Card */}
                <div
                  style={{
                    backgroundColor: tokens.neutralBg,
                    color: tokens.neutralText,
                    borderColor: tokens.neutralBorder,
                    borderRadius: tokens.cardRadius
                  }}
                  className="p-4 border-2 space-y-2"
                >
                  <p
                    style={{
                      fontSize: `${spec.passagePx}px`,
                      lineHeight: 1.45,
                      color: tokens.cardMutedText
                    }}
                    className="font-semibold"
                  >
                    Amina buys 3 chapatis at KSh 20 each in Mombasa.
                  </p>
                  <p
                    style={{
                      fontFamily: tokens.fontDisplay,
                      fontSize: `${spec.questionPx}px`,
                      lineHeight: 1.3
                    }}
                    className="font-bold"
                  >
                    How much does she pay?
                  </p>
                  <div className="pt-1 border-t border-black/10 space-y-1">
                    <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tokens.cardMutedText }}>
                      Type: {spec.fontLabel}
                    </div>
                    <div className="text-sm font-bold num-lining" style={{ letterSpacing: '0.06em' }}>
                      Disambiguation: 1 l I 0 O · +25 XP
                    </div>
                    <div className="text-xs font-semibold" style={{ color: tokens.cardMutedText }}>
                      Scale: {spec.screenTitlePx}/{spec.questionPx}/{spec.answerPx}/{spec.passagePx}/{spec.buttonPx}/{spec.helperPx}px
                    </div>
                  </div>
                </div>

                {/* Option Cards */}
                <div className="space-y-2">
                  <OptionCard state="default" grade={g} leading="A">
                    <span style={{ fontSize: `${spec.answerPx}px` }}>KSh 40</span>
                  </OptionCard>
                  <OptionCard state="selected" grade={g} leading="B">
                    <span style={{ fontSize: `${spec.answerPx}px` }}>KSh 60</span>
                  </OptionCard>
                  <OptionCard state="correct" grade={g} leading="C">
                    <span style={{ fontSize: `${spec.answerPx}px` }}>Correct! +10 XP</span>
                  </OptionCard>
                  <OptionCard state="wrong" grade={g} leading="D">
                    <span style={{ fontSize: `${spec.answerPx}px` }}>Try again!</span>
                  </OptionCard>
                </div>

                {/* Primary Chunky Button */}
                <ChunkyButton
                  variant="primary"
                  grade={g}
                  style={{ fontSize: `${spec.buttonPx}px`, fontFamily: bodyFont }}
                >
                  Check Answer
                </ChunkyButton>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DevThemesScreen;
