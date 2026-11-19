import React from 'react';
import { BuddySvgProps } from './types.js';
import { AccessoriesOverlay } from './AccessoriesOverlay.js';

/**
 * Duma (Grade 3 · Savannah Sunrise)
 * Original flat cheetah cub with spots, tear-marks, huge eyes, and a yellow scarf.
 */
export const DumaSvg: React.FC<BuddySvgProps> = ({ emotion, accessory }) => {
  const raisedPaws = emotion === 'cheering' || emotion === 'celebrating';

  return (
    <svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Curly Spotted Tail */}
      <path
        d="M 114 128 Q 144 126 142 98 Q 140 86 130 92"
        stroke="#F59E0B"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 114 128 Q 144 126 142 98 Q 140 86 130 92"
        stroke="#2B1A00"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="130" cy="92" r="6" fill="#2B1A00" />

      {/* Torso */}
      <rect x="46" y="102" width="68" height="44" rx="22" fill="#FBBF24" stroke="#2B1A00" strokeWidth="4" />
      <ellipse cx="80" cy="126" rx="18" ry="15" fill="#FFFBEB" />

      {/* Signature Yellow Scarf (behind extra accessories) */}
      <path
        d="M 48 100 Q 80 116 112 100 L 114 112 Q 80 126 46 112 Z"
        fill="#FFD23F"
        stroke="#2B1A00"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="64" y="110" width="14" height="19" rx="6" fill="#FFD23F" stroke="#2B1A00" strokeWidth="3.5" />

      {/* Rounded Cheetah Ears */}
      <circle cx="48" cy="44" r="14" fill="#FBBF24" stroke="#2B1A00" strokeWidth="4" />
      <circle cx="48" cy="45" r="7" fill="#78350F" />
      <circle cx="112" cy="44" r="14" fill="#FBBF24" stroke="#2B1A00" strokeWidth="4" />
      <circle cx="112" cy="45" r="7" fill="#78350F" />

      {/* Head */}
      <ellipse cx="80" cy="72" rx="40" ry="35" fill="#FBBF24" stroke="#2B1A00" strokeWidth="4" />

      {/* Forehead & Cheek Spots */}
      <circle cx="62" cy="49" r="3.5" fill="#78350F" />
      <circle cx="80" cy="45" r="4" fill="#78350F" />
      <circle cx="98" cy="49" r="3.5" fill="#78350F" />
      <circle cx="49" cy="75" r="3" fill="#78350F" />
      <circle cx="111" cy="75" r="3" fill="#78350F" />

      {/* Cream Muzzle */}
      <ellipse cx="80" cy="83" rx="17" ry="13" fill="#FFFBEB" />

      {/* Cheetah Tear Marks */}
      <path d="M 65 76 Q 66 84 62 90" stroke="#2B1A00" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M 95 76 Q 94 84 98 90" stroke="#2B1A00" strokeWidth="3.5" strokeLinecap="round" />

      {/* Eyes by Emotion */}
      {emotion === 'cheering' ? (
        <g stroke="#2B1A00" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 56 68 Q 64 58 72 68" />
          <path d="M 88 68 Q 96 58 104 68" />
        </g>
      ) : emotion === 'sleepy' ? (
        <g stroke="#2B1A00" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 56 68 Q 64 75 72 68" />
          <path d="M 88 68 Q 96 75 104 68" />
        </g>
      ) : (
        <g>
          <circle cx="64" cy="67" r="9" fill="#FFFFFF" stroke="#2B1A00" strokeWidth="3.5" />
          <circle cx="96" cy="67" r="9" fill="#FFFFFF" stroke="#2B1A00" strokeWidth="3.5" />
          <circle cx={emotion === 'thinking' ? 66 : 64} cy={emotion === 'thinking' ? 64 : 67} r="5.5" fill="#2B1A00" />
          <circle cx={emotion === 'thinking' ? 98 : 96} cy={emotion === 'thinking' ? 64 : 67} r="5.5" fill="#2B1A00" />
          <circle cx="62" cy="64" r="2.2" fill="#FFFFFF" />
          <circle cx="94" cy="64" r="2.2" fill="#FFFFFF" />
        </g>
      )}

      {/* Pink Nose */}
      <ellipse cx="80" cy="79" rx="5.5" ry="4" fill="#FF7A1A" stroke="#2B1A00" strokeWidth="3" />

      {/* Mouth by Emotion */}
      {emotion === 'oops' ? (
        <path d="M 73 88 Q 77 84 80 88 Q 83 84 87 88" stroke="#2B1A00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      ) : emotion === 'thinking' || emotion === 'sleepy' ? (
        <circle cx="80" cy="89" r="3.5" fill="#78350F" />
      ) : emotion === 'cheering' || emotion === 'celebrating' ? (
        <path d="M 70 85 Q 80 96 90 85 Z" fill="#FF7A1A" stroke="#2B1A00" strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path d="M 72 86 Q 80 93 88 86" stroke="#2B1A00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}

      {/* Paws */}
      <circle cx={raisedPaws ? 38 : 48} cy={raisedPaws ? 92 : 124} r="10" fill="#FBBF24" stroke="#2B1A00" strokeWidth="4" />
      <circle cx={raisedPaws ? 122 : 112} cy={raisedPaws ? 92 : 124} r="10" fill="#FBBF24" stroke="#2B1A00" strokeWidth="4" />

      {/* Emotion Sparkles / Thinking Bubbles */}
      {emotion === 'celebrating' && (
        <g>
          <circle cx="24" cy="36" r="5" fill="#12B5A5" />
          <circle cx="136" cy="38" r="5" fill="#7A5CFF" />
          <circle cx="28" cy="66" r="4" fill="#FF7A1A" />
          <circle cx="132" cy="68" r="4" fill="#2FBF71" />
        </g>
      )}
      {emotion === 'thinking' && (
        <g>
          <circle cx="128" cy="34" r="3.5" fill="#FFFFFF" stroke="#2B1A00" strokeWidth="3" />
          <circle cx="139" cy="22" r="5.5" fill="#FFFFFF" stroke="#2B1A00" strokeWidth="3" />
        </g>
      )}

      <AccessoriesOverlay accessory={accessory} character="duma" />
    </svg>
  );
};
