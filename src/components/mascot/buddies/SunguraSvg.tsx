import React from 'react';
import { BuddySvgProps } from './types.js';
import { AccessoriesOverlay } from './AccessoriesOverlay.js';

/**
 * Sungura (Grade 4 · Twilight Market)
 * Orange Kenyan hare with tall white inner ears and a woven green market basket.
 */
export const SunguraSvg: React.FC<BuddySvgProps> = ({ emotion, accessory }) => {
  const earDroop = emotion === 'oops' || emotion === 'sleepy';

  return (
    <svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Tall Hare Ears with White Inner Ears */}
      <g transform={earDroop ? 'rotate(-14 60 54)' : undefined}>
        <ellipse cx="60" cy="34" rx="11" ry="26" fill="#F28C28" stroke="#1B1245" strokeWidth="4" />
        <ellipse cx="60" cy="36" rx="5.5" ry="17" fill="#FFFFFF" />
      </g>
      <g transform={earDroop ? 'rotate(14 100 54)' : undefined}>
        <ellipse cx="100" cy="34" rx="11" ry="26" fill="#F28C28" stroke="#1B1245" strokeWidth="4" />
        <ellipse cx="100" cy="36" rx="5.5" ry="17" fill="#FFFFFF" />
      </g>

      {/* Torso */}
      <rect x="46" y="102" width="60" height="44" rx="22" fill="#F28C28" stroke="#1B1245" strokeWidth="4" />
      <ellipse cx="76" cy="126" rx="17" ry="15" fill="#FFFFFF" />

      {/* Head */}
      <ellipse cx="78" cy="76" rx="37" ry="32" fill="#F28C28" stroke="#1B1245" strokeWidth="4" />
      <ellipse cx="78" cy="88" rx="18" ry="12" fill="#FFFFFF" />

      {/* Eyes */}
      {emotion === 'cheering' ? (
        <g stroke="#1B1245" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 55 72 Q 62 63 69 72" />
          <path d="M 87 72 Q 94 63 101 72" />
        </g>
      ) : emotion === 'sleepy' ? (
        <g stroke="#1B1245" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 55 73 Q 62 79 69 73" />
          <path d="M 87 73 Q 94 79 101 73" />
        </g>
      ) : (
        <g>
          <circle cx="62" cy="72" r="8.5" fill="#FFFFFF" stroke="#1B1245" strokeWidth="3.5" />
          <circle cx="94" cy="72" r="8.5" fill="#FFFFFF" stroke="#1B1245" strokeWidth="3.5" />
          <circle cx={emotion === 'thinking' ? 64 : 62} cy={emotion === 'thinking' ? 69 : 72} r="5" fill="#1B1245" />
          <circle cx={emotion === 'thinking' ? 96 : 94} cy={emotion === 'thinking' ? 69 : 72} r="5" fill="#1B1245" />
          <circle cx="60" cy="69" r="2" fill="#FFFFFF" />
          <circle cx="92" cy="69" r="2" fill="#FFFFFF" />
        </g>
      )}

      {/* Hare Nose & Smile */}
      <ellipse cx="78" cy="83" rx="5" ry="3.8" fill="#FF5A7A" stroke="#1B1245" strokeWidth="3" />
      {emotion === 'oops' ? (
        <path d="M 71 92 Q 78 88 85 92" stroke="#1B1245" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      ) : emotion === 'thinking' || emotion === 'sleepy' ? (
        <line x1="73" y1="91" x2="83" y2="91" stroke="#1B1245" strokeWidth="3.5" strokeLinecap="round" />
      ) : emotion === 'cheering' || emotion === 'celebrating' ? (
        <path d="M 69 89 Q 78 98 87 89 Z" fill="#FF5A7A" stroke="#1B1245" strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path d="M 70 89 Q 78 96 86 89" stroke="#1B1245" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}

      {/* Green Market Basket at Side */}
      <g>
        <path d="M 108 118 Q 123 102 138 118" stroke="#0F766E" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path
          d="M 103 118 L 143 118 L 137 146 Q 123 149 109 146 Z"
          fill="#14B8A6"
          stroke="#1B1245"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <line x1="106" y1="130" x2="140" y2="130" stroke="#0B1F4B" strokeWidth="3" />
      </g>

      {/* Celebrating Accents */}
      {emotion === 'celebrating' && (
        <g>
          <circle cx="24" cy="48" r="5" fill="#FFC400" />
          <circle cx="136" cy="44" r="5" fill="#14B8A6" />
          <circle cx="30" cy="84" r="4" fill="#FF5A7A" />
        </g>
      )}

      <AccessoriesOverlay accessory={accessory} character="sungura" />
    </svg>
  );
};
