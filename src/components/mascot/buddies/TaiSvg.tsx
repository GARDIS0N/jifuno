import React from 'react';
import { BuddySvgProps } from './types.js';
import { AccessoriesOverlay } from './AccessoriesOverlay.js';

/**
 * Tai (Grade 6 · Coast to Sky)
 * Sleek brown eagle with a navy cap and a small backpack. Calm and confident.
 */
export const TaiSvg: React.FC<BuddySvgProps> = ({ emotion, accessory }) => {
  const spreadWings = emotion === 'cheering' || emotion === 'celebrating';

  return (
    <svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Small Backpack Peek Behind Wings */}
      <rect x="42" y="102" width="76" height="36" rx="14" fill="#153172" stroke="#0B1F4B" strokeWidth="3.5" />

      {/* Torso & Wings */}
      <path
        d={spreadWings ? 'M 42 110 Q 16 86 24 68 Q 42 82 54 100 Z' : 'M 44 106 Q 28 118 36 140 Q 48 134 54 114 Z'}
        fill="#78350F"
        stroke="#0B1F4B"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d={spreadWings ? 'M 118 110 Q 144 86 136 68 Q 118 82 106 100 Z' : 'M 116 106 Q 132 118 124 140 Q 112 134 106 114 Z'}
        fill="#78350F"
        stroke="#0B1F4B"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect x="48" y="96" width="64" height="50" rx="22" fill="#92400E" stroke="#0B1F4B" strokeWidth="4" />
      <ellipse cx="80" cy="124" rx="18" ry="16" fill="#FEF3C7" />

      {/* Backpack Straps */}
      <line x1="59" y1="100" x2="56" y2="140" stroke="#B8F23A" strokeWidth="5" strokeLinecap="round" />
      <line x1="101" y1="100" x2="104" y2="140" stroke="#B8F23A" strokeWidth="5" strokeLinecap="round" />

      {/* Eagle Head */}
      <ellipse cx="80" cy="68" rx="36" ry="33" fill="#92400E" stroke="#0B1F4B" strokeWidth="4" />
      <path d="M 52 72 Q 80 50 108 72 Q 108 98 80 98 Q 52 98 52 72 Z" fill="#FFFBEB" />

      {/* Signature Navy Cap */}
      {accessory !== 'cap' && (
        <g>
          <path d="M 48 47 C 48 24, 112 24, 112 47 Z" fill="#0B1F4B" stroke="#0B1F4B" strokeWidth="3.5" />
          <path d="M 44 47 Q 84 40 122 50 Q 105 55 44 50 Z" fill="#153172" stroke="#0B1F4B" strokeWidth="3.5" />
          <circle cx="80" cy="36" r="4.5" fill="#B8F23A" />
        </g>
      )}

      {/* Confident Eyes */}
      {emotion === 'cheering' ? (
        <g stroke="#0B1F4B" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 57 68 Q 64 60 71 68" />
          <path d="M 89 68 Q 96 60 103 68" />
        </g>
      ) : emotion === 'sleepy' ? (
        <g stroke="#0B1F4B" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 57 69 Q 64 75 71 69" />
          <path d="M 89 69 Q 96 75 103 69" />
        </g>
      ) : (
        <g>
          <circle cx="64" cy="68" r="8" fill="#FFFFFF" stroke="#0B1F4B" strokeWidth="3.5" />
          <circle cx="96" cy="68" r="8" fill="#FFFFFF" stroke="#0B1F4B" strokeWidth="3.5" />
          <circle cx={emotion === 'thinking' ? 66 : 64} cy={emotion === 'thinking' ? 66 : 68} r="4.5" fill="#0B1F4B" />
          <circle cx={emotion === 'thinking' ? 98 : 96} cy={emotion === 'thinking' ? 66 : 68} r="4.5" fill="#0B1F4B" />
          <circle cx="62" cy="65" r="2" fill="#FFFFFF" />
          <circle cx="94" cy="65" r="2" fill="#FFFFFF" />
        </g>
      )}

      {/* Golden Eagle Beak */}
      <path
        d="M 71 76 Q 80 71 89 76 Q 85 90 80 92 Q 75 90 71 76 Z"
        fill="#FFC400"
        stroke="#0B1F4B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {(emotion === 'cheering' || emotion === 'celebrating') && (
        <path d="M 74 82 Q 80 88 86 82" stroke="#0B1F4B" strokeWidth="3" strokeLinecap="round" fill="none" />
      )}
      {emotion === 'oops' && (
        <path d="M 57 58 L 70 61" stroke="#0B1F4B" strokeWidth="3.5" strokeLinecap="round" />
      )}

      {emotion === 'celebrating' && (
        <g>
          <circle cx="24" cy="36" r="5" fill="#B8F23A" />
          <circle cx="136" cy="36" r="5" fill="#2EC4F1" />
        </g>
      )}

      <AccessoriesOverlay accessory={accessory} character="tai" />
    </svg>
  );
};
