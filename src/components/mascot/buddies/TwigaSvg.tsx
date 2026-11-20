import React from 'react';
import { BuddySvgProps } from './types.js';
import { AccessoriesOverlay } from './AccessoriesOverlay.js';

/**
 * Twiga (Grade 5 · Rift Valley Explorers)
 * Curious giraffe with patterned neck, round glasses, and a small explorer satchel.
 */
export const TwigaSvg: React.FC<BuddySvgProps> = ({ emotion, accessory }) => {
  return (
    <svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Giraffe Ossicones & Ears */}
      <line x1="65" y1="34" x2="62" y2="18" stroke="#102A24" strokeWidth="4" strokeLinecap="round" />
      <circle cx="62" cy="17" r="5.5" fill="#9A3412" stroke="#102A24" strokeWidth="3.5" />
      <line x1="95" y1="34" x2="98" y2="18" stroke="#102A24" strokeWidth="4" strokeLinecap="round" />
      <circle cx="98" cy="17" r="5.5" fill="#9A3412" stroke="#102A24" strokeWidth="3.5" />

      <ellipse cx="42" cy="48" rx="11" ry="6" transform="rotate(-18 42 48)" fill="#FBBF24" stroke="#102A24" strokeWidth="3.5" />
      <ellipse cx="118" cy="48" rx="11" ry="6" transform="rotate(18 118 48)" fill="#FBBF24" stroke="#102A24" strokeWidth="3.5" />

      {/* Tall Patterned Neck */}
      <rect x="60" y="92" width="40" height="54" rx="14" fill="#FBBF24" stroke="#102A24" strokeWidth="4" />
      <circle cx="72" cy="112" r="5.5" fill="#B45309" />
      <circle cx="88" cy="124" r="6" fill="#B45309" />
      <circle cx="71" cy="135" r="4.5" fill="#B45309" />

      {/* Small Explorer Satchel & Strap */}
      <path d="M 60 104 L 100 132" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
      <rect x="94" y="122" width="28" height="22" rx="6" fill="#17806B" stroke="#102A24" strokeWidth="3.5" />
      <path d="M 94 128 L 122 128" stroke="#FFC84A" strokeWidth="3" />

      {/* Giraffe Head */}
      <rect x="46" y="34" width="68" height="64" rx="28" fill="#FBBF24" stroke="#102A24" strokeWidth="4" />
      <circle cx="58" cy="47" r="4" fill="#B45309" />
      <circle cx="102" cy="47" r="4" fill="#B45309" />

      {/* Muzzle */}
      <ellipse cx="80" cy="82" rx="22" ry="13" fill="#FFFBEB" stroke="#102A24" strokeWidth="3" />
      <circle cx="73" cy="78" r="2.8" fill="#102A24" />
      <circle cx="87" cy="78" r="2.8" fill="#102A24" />

      {/* Eyes inside Round Glasses */}
      {emotion === 'cheering' ? (
        <g stroke="#102A24" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M 57 60 Q 64 53 71 60" />
          <path d="M 89 60 Q 96 53 103 60" />
        </g>
      ) : emotion === 'sleepy' ? (
        <g stroke="#102A24" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M 57 60 Q 64 65 71 60" />
          <path d="M 89 60 Q 96 65 103 60" />
        </g>
      ) : (
        <g>
          <circle cx="64" cy="59" r="5" fill="#102A24" />
          <circle cx="96" cy="59" r="5" fill="#102A24" />
          <circle cx="62" cy="57" r="1.8" fill="#FFFFFF" />
          <circle cx="94" cy="57" r="1.8" fill="#FFFFFF" />
        </g>
      )}

      {/* Signature Round Explorer Glasses */}
      <g stroke="#102A24" strokeWidth="3.5" fill="none">
        <circle cx="64" cy="59" r="12" />
        <circle cx="96" cy="59" r="12" />
        <line x1="76" y1="59" x2="84" y2="59" />
      </g>

      {/* Mouth by Emotion */}
      {emotion === 'oops' ? (
        <path d="M 73 88 Q 80 84 87 88" stroke="#102A24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      ) : emotion === 'thinking' || emotion === 'sleepy' ? (
        <line x1="74" y1="88" x2="86" y2="88" stroke="#102A24" strokeWidth="3.5" strokeLinecap="round" />
      ) : emotion === 'cheering' || emotion === 'celebrating' ? (
        <path d="M 70 84 Q 80 94 90 84 Z" fill="#FF6B5A" stroke="#102A24" strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path d="M 72 86 Q 80 92 88 86" stroke="#102A24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}

      {emotion === 'celebrating' && (
        <g>
          <circle cx="24" cy="30" r="5" fill="#FFC84A" />
          <circle cx="136" cy="30" r="5" fill="#FF6B5A" />
          <circle cx="132" cy="70" r="4" fill="#7ED6C4" />
        </g>
      )}

      <AccessoriesOverlay accessory={accessory} character="twiga" />
    </svg>
  );
};
