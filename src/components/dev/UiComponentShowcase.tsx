import React, { useState, useEffect } from 'react';
import { GradeTheme, applyGradeTheme, normalizeGrade } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { ChunkyButton, OptionCard, LessonProgressBar, StatChip } from '../ui/index.js';

const GRADES: GradeTheme[] = ['3', '4', '5', '6'];

function getInitialGradeFromUrl(): GradeTheme {
  if (typeof window === 'undefined') return '3';
  const params = new URLSearchParams(window.location.search);
  return normalizeGrade(params.get('grade') || '3');
}

export const UiComponentShowcase: React.FC = () => {
  const [grade, setGrade] = useState<GradeTheme>(getInitialGradeFromUrl);
  const [progress, setProgress] = useState<number>(62);
  const tokens = getGradeUiTokens(grade);

  useEffect(() => {
    applyGradeTheme(grade);
  }, [grade]);

  const handleSelectGrade = (g: GradeTheme) => {
    setGrade(g);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('grade', g);
      window.history.replaceState({}, '', url.toString());
    }
  };

  return (
    <div
      className="min-h-screen w-full py-6 px-4 transition-colors duration-200"
      style={{
        backgroundColor: tokens.pageBg,
        color: tokens.headingText,
        fontFamily: "'Nunito', sans-serif"
      }}
    >
      <div className="max-w-[420px] mx-auto space-y-6">
        {/* Header & Grade Switcher */}
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
                Dev UI Foundation · Stage 7A
              </p>
              <h1 className="text-2xl font-black leading-tight" style={{ color: tokens.headingText }}>
                {tokens.name}
              </h1>
            </div>
            <a
              href="/"
              className="text-xs font-extrabold underline px-2 py-1"
              style={{ color: tokens.headingText }}
            >
              Back to app
            </a>
          </div>

          <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="Grade theme selector">
            {GRADES.map((g) => {
              const active = g === grade;
              return (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectGrade(g)}
                  className="min-h-[44px] rounded-[12px] font-extrabold text-sm border-2 transition-transform active:translate-y-[1px]"
                  style={{
                    backgroundColor: active ? tokens.primary : tokens.neutralBg,
                    color: active ? tokens.primaryText : tokens.neutralText,
                    borderColor: active ? tokens.primaryEdge : tokens.neutralBorder
                  }}
                >
                  Grade {g}
                </button>
              );
            })}
          </div>
        </header>

        {/* StatChips */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
            StatChip
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <StatChip type="streak" value={7} grade={grade} />
            <StatChip type="xp" value={140} grade={grade} />
            <StatChip type="coins" value={25} grade={grade} />
            <StatChip type="hearts" value={5} grade={grade} />
          </div>
        </section>

        {/* LessonProgressBar */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
              LessonProgressBar ({progress}%)
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setProgress((p) => Math.max(0, p - 20))}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold border"
                style={{
                  backgroundColor: tokens.neutralBg,
                  color: tokens.neutralText,
                  borderColor: tokens.neutralBorder
                }}
              >
                -20%
              </button>
              <button
                type="button"
                onClick={() => setProgress((p) => Math.min(100, p + 20))}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold border"
                style={{
                  backgroundColor: tokens.neutralBg,
                  color: tokens.neutralText,
                  borderColor: tokens.neutralBorder
                }}
              >
                +20%
              </button>
            </div>
          </div>
          <LessonProgressBar progress={progress} grade={grade} />
        </section>

        {/* OptionCard states */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
            OptionCard (all states)
          </h2>
          <div className="space-y-2.5">
            <OptionCard state="default" grade={grade} leading="A" subtitle="Default unselected state">
              460 shillings
            </OptionCard>
            <OptionCard state="hover" grade={grade} leading="B" subtitle="Hover preview state">
              480 shillings
            </OptionCard>
            <OptionCard state="selected" grade={grade} leading="C" subtitle="Selected light-blue state">
              500 shillings
            </OptionCard>
            <OptionCard state="correct" grade={grade} leading="D" subtitle="Correct state with tick icon">
              520 shillings
            </OptionCard>
            <OptionCard state="wrong" grade={grade} leading="E" subtitle="Wrong state with cross icon">
              390 shillings
            </OptionCard>
          </div>
        </section>

        {/* ChunkyButton variants */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
            ChunkyButton (all variants)
          </h2>
          <div className="space-y-3">
            <ChunkyButton variant="primary" grade={grade}>
              Check Answer
            </ChunkyButton>
            <ChunkyButton variant="secondary" grade={grade}>
              I Already Have an Account
            </ChunkyButton>
            <ChunkyButton variant="success" grade={grade}>
              Continue
            </ChunkyButton>
            <ChunkyButton variant="danger" grade={grade}>
              Got It · Try Next
            </ChunkyButton>
            <ChunkyButton variant="disabled" disabled grade={grade}>
              Select an Answer
            </ChunkyButton>
          </div>
        </section>
      </div>
    </div>
  );
};

export default UiComponentShowcase;
