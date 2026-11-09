import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

interface Props {
  selectedMinutes: number;
  onSelectMinutes: (mins: number) => void;
  language?: 'en' | 'sw';
}

const WEEK_DAYS = [
  { dayEn: 'Mon', daySw: 'Jumatatu', factor: 1.0, color: '#8A5CFF' },
  { dayEn: 'Tue', daySw: 'Jumanne', factor: 1.0, color: '#FF7A2F' },
  { dayEn: 'Wed', daySw: 'Jumatano', factor: 1.0, color: '#8A5CFF' },
  { dayEn: 'Thu', daySw: 'Alhamisi', factor: 1.0, color: '#00B894' },
  { dayEn: 'Fri', daySw: 'Ijumaa', factor: 0.8, color: '#FF7A2F' },
];

/**
 * Grade 6 Clean Study Plan & Weekly Schedule Visualiser
 * Provides an interactive daily minutes selector with live bar chart that grows with ease-out.
 * Designed with Grade 6 tokens: #4B3FC4, #D9823F, #8E72E0, #D6D6E2.
 */
export const Grade6WeeklyChart: React.FC<Props> = ({
  selectedMinutes,
  onSelectMinutes,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const weeklyTotal = Math.round(selectedMinutes * 4.8);

  return (
    <div className="space-y-3.5 text-left">
      {/* Slider & Count Display */}
      <div className="p-4 rounded-[16px] bg-white border border-[#D6D6E2] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="grade6-slider" className="text-xs font-bold uppercase tracking-wider text-[#3F3F5C]">
            {language === 'sw' ? 'Muda wa Kila Siku' : 'Daily Study Target'}
          </label>
          <div className="text-right">
            <span
              className="text-2xl font-extrabold text-[#4A34E0]"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {selectedMinutes}
            </span>
            <span className="text-xs font-bold text-[#3F3F5C] ml-1">
              {language === 'sw' ? 'dakika' : 'mins / day'}
            </span>
          </div>
        </div>

        <input
          id="grade6-slider"
          type="range"
          min="10"
          max="60"
          step="5"
          value={selectedMinutes}
          onChange={e => onSelectMinutes(parseInt(e.target.value, 10))}
          className="w-full h-2.5 bg-[#CFC7FF] rounded-lg appearance-none cursor-pointer accent-[#4A34E0]"
          aria-label={language === 'sw' ? 'Chagua dakika za masomo' : 'Select daily study minutes'}
        />

        <div className="flex justify-between text-[11px] text-[#3F3F5C] font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
          <span>10m</span>
          <span>20m</span>
          <span>30m (Target)</span>
          <span>45m</span>
          <span>60m</span>
        </div>
      </div>

      {/* Weekly Schedule Preview Bar Chart that grows dynamically */}
      <div className="p-4 rounded-[16px] bg-white border border-[#D6D6E2] shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[#161622] font-display">
            {language === 'sw' ? 'Mpango wa Wiki wa CBC' : 'Projected Weekly Study Plan'}
          </span>
          <span className="text-[#FF7A2F] font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {weeklyTotal} {language === 'sw' ? 'dakika / wiki' : 'mins / week'}
          </span>
        </div>

        <div className="h-28 flex items-end justify-between gap-2.5 pt-3 px-1 border-b border-[#D6D6E2] pb-2">
          {WEEK_DAYS.map((wd) => {
            const dayMins = Math.round(selectedMinutes * wd.factor);
            const heightPercent = Math.min(100, Math.round((dayMins / 60) * 100));

            return (
              <div key={wd.dayEn} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span
                  className="text-[10px] font-bold text-[#161622]"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {dayMins}m
                </span>
                <div className="w-full bg-[#CFC7FF] rounded-t-md h-full flex items-end overflow-hidden">
                  <motion.div
                    className="w-full rounded-t-md transition-all"
                    style={{ backgroundColor: wd.color }}
                    initial={reducedMotion ? false : { height: 0 }}
                    animate={{ height: `${heightPercent}%` }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-[#4B4B63]">
                  {language === 'sw' ? wd.daySw.slice(0, 3) : wd.dayEn}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-[#4B4B63] leading-relaxed">
          {language === 'sw'
            ? 'Ratiba imeboreshwa kwa maandalizi thabiti ya CBC bila kuleta uchovu.'
            : 'Paced evenly across weekdays to guarantee consistent CBC topic retention without cramming.'}
        </p>
      </div>
    </div>
  );
};
