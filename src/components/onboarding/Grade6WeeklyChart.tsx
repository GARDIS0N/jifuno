import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

interface Props {
  selectedMinutes: number;
  onSelectMinutes: (mins: number) => void;
  language?: 'en' | 'sw';
}

const WEEK_DAYS = [
  { dayEn: 'Mon', daySw: 'Jumatatu', factor: 1.0 },
  { dayEn: 'Tue', daySw: 'Jumanne', factor: 1.0 },
  { dayEn: 'Wed', daySw: 'Jumatano', factor: 1.0 },
  { dayEn: 'Thu', daySw: 'Alhamisi', factor: 1.0 },
  { dayEn: 'Fri', daySw: 'Ijumaa', factor: 0.8 },
];

/**
 * Grade 6 Clean Study Plan & Weekly Schedule Visualiser
 * Provides an interactive daily minutes selector with live weekly chart preview.
 */
export const Grade6WeeklyChart: React.FC<Props> = ({
  selectedMinutes,
  onSelectMinutes,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const weeklyTotal = Math.round(selectedMinutes * 4.8);

  return (
    <div className="space-y-4 text-left">
      {/* Slider & Count Display */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="grade6-slider" className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {language === 'sw' ? 'Muda wa Kila Siku' : 'Daily Study Target'}
          </label>
          <div className="text-right">
            <span className="text-2xl font-black text-[#5B4FD1] font-mono">
              {selectedMinutes}
            </span>
            <span className="text-xs font-bold text-slate-400 ml-1">
              {language === 'sw' ? 'dakika' : 'mins / day'}
            </span>
          </div>
        </div>

        <input
          id="grade6-slider"
          type="range"
          min="5"
          max="30"
          step="5"
          value={selectedMinutes}
          onChange={e => onSelectMinutes(parseInt(e.target.value, 10))}
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#5B4FD1]"
          aria-label={language === 'sw' ? 'Chagua dakika za masomo' : 'Select daily study minutes'}
        />

        <div className="flex justify-between text-[11px] text-slate-400 font-mono">
          <span>5m</span>
          <span>10m</span>
          <span>15m</span>
          <span>20m</span>
          <span>30m</span>
        </div>
      </div>

      {/* Weekly Schedule Preview Bar Chart */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-white">
            {language === 'sw' ? 'Ratiba ya Wiki ya CBC' : 'Weekly CBC Study Plan'}
          </span>
          <span className="text-[#6CC1E8] font-mono">
            {weeklyTotal} {language === 'sw' ? 'dakika / wiki' : 'mins / week'}
          </span>
        </div>

        <div className="h-28 flex items-end justify-between gap-2 pt-3 px-1 border-b border-slate-800 pb-2">
          {WEEK_DAYS.map((wd, i) => {
            const dayMins = Math.round(selectedMinutes * wd.factor);
            const heightPercent = Math.min(100, Math.round((dayMins / 30) * 100));

            return (
              <div key={wd.dayEn} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="text-[10px] font-mono text-slate-400">
                  {dayMins}m
                </div>
                <div className="w-full bg-slate-800 rounded-t-sm h-full flex items-end">
                  <motion.div
                    className="w-full bg-[#5B4FD1] hover:bg-[#6CC1E8] transition-colors rounded-t-sm"
                    initial={reducedMotion ? false : { height: 0 }}
                    animate={{ height: `${heightPercent}%` }}
                    transition={{ duration: 0.4, delay: i * 0.05 }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-400">
                  {language === 'sw' ? wd.daySw.slice(0, 3) : wd.dayEn}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-400 text-center">
          {language === 'sw'
            ? 'Mpango huu hubadilika kulingana na kasi yako ya kujifunza.'
            : 'Plan calibrates automatically based on your CBC learning pace.'}
        </p>
      </div>
    </div>
  );
};
