import React, { useState } from 'react';

export interface TrendPoint {
  label: string;
  value: number;
  secondary?: number;
}

/**
 * Lightweight, zero-dependency SVG area chart (lazy-loaded) for 7/30/90-day admin trends.
 * Uses Jifuno deep forest green (#0F5132 / #10B981) and gold (#D4A017).
 */
const TrendChart: React.FC<{
  data: TrendPoint[];
  valueLabel: string;
  secondaryLabel?: string;
  height?: number;
}> = ({ data, valueLabel, secondaryLabel, height = 210 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-600 dark:text-slate-400">
        No trend data available for this period.
      </div>
    );
  }

  const width = 640;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(1, ...data.map(d => d.value));
  const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;

  const points = data.map((d, idx) => {
    const x = padL + (data.length === 1 ? plotW / 2 : idx * stepX);
    const y = padT + plotH - (d.value / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const labelStride = Math.max(1, Math.ceil(data.length / 7));

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 dark:bg-emerald-400" />
            {valueLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 dark:bg-amber-400" />
              {secondaryLabel}
            </span>
          )}
        </div>
        {activePoint && (
          <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
            {activePoint.label}:{' '}
            <span className="text-emerald-800 dark:text-emerald-300">{activePoint.value}</span>
            {secondaryLabel && activePoint.secondary !== undefined && (
              <span className="ml-2 text-amber-800 dark:text-amber-300">
                ({activePoint.secondary} {secondaryLabel})
              </span>
            )}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${valueLabel} trend chart`}
      >
        <defs>
          <linearGradient id="jifunoAdminGreenFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F5132" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0F5132" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => {
          const y = padT + plotH - (tick / maxVal) * plotH;
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-600 dark:fill-slate-400 text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#jifunoAdminGreenFill)" />
        <path
          d={linePath}
          fill="none"
          className="stroke-emerald-800 dark:stroke-emerald-400"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {points.map((p, idx) => (
          <g key={p.label + idx}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === idx ? 5 : 3}
              className="fill-emerald-800 dark:fill-emerald-400 stroke-white dark:stroke-slate-900 cursor-pointer"
              strokeWidth="1.5"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            />
            {(idx % labelStride === 0 || idx === points.length - 1) && (
              <text
                x={p.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-600 dark:fill-slate-400 text-[10px]"
              >
                {p.label.slice(-5)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

export default TrendChart;
