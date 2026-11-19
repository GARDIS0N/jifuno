import React from 'react';
import { BuddyAccessory, BuddyCharacter } from './types.js';

interface Props {
  accessory: BuddyAccessory;
  character: BuddyCharacter;
}

const HEAD_OFFSET_Y: Record<BuddyCharacter, number> = {
  duma: 0,
  sungura: 6,
  twiga: -8,
  tai: 0
};

const NECK_OFFSET_Y: Record<BuddyCharacter, number> = {
  duma: 0,
  sungura: 4,
  twiga: -4,
  tai: 2
};

/**
 * Layered vector accessories (scarf, cap, sunglasses) with thick >= 3px strokes.
 */
export const AccessoriesOverlay: React.FC<Props> = ({ accessory, character }) => {
  if (accessory === 'none') return null;

  const hy = HEAD_OFFSET_Y[character];
  const ny = NECK_OFFSET_Y[character];

  if (accessory === 'scarf') {
    return (
      <g transform={`translate(0, ${ny})`} data-accessory="scarf">
        <path
          d="M 48 101 Q 80 117 112 101 L 116 113 Q 80 129 44 113 Z"
          fill="#FF5A7A"
          stroke="#2B1A00"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect
          x="90"
          y="108"
          width="16"
          height="24"
          rx="6"
          fill="#FF5A7A"
          stroke="#2B1A00"
          strokeWidth="3.5"
        />
        <line x1="93" y1="122" x2="103" y2="122" stroke="#FFD23F" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    );
  }

  if (accessory === 'cap') {
    return (
      <g transform={`translate(0, ${hy})`} data-accessory="cap">
        <path
          d="M 47 45 C 47 22, 113 22, 113 45 Z"
          fill="#12B5A5"
          stroke="#0B1F4B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 44 45 Q 84 37 124 47 Q 108 53 44 48 Z"
          fill="#B8F23A"
          stroke="#0B1F4B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="80" cy="24" r="4" fill="#FFD23F" stroke="#0B1F4B" strokeWidth="3" />
      </g>
    );
  }

  if (accessory === 'sunglasses') {
    return (
      <g transform={`translate(0, ${hy})`} data-accessory="sunglasses">
        <line x1="42" y1="68" x2="53" y2="68" stroke="#0B1F4B" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="107" y1="68" x2="118" y2="68" stroke="#0B1F4B" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="52" y="59" width="24" height="18" rx="7" fill="#1B1245" stroke="#B8F23A" strokeWidth="3.5" />
        <rect x="84" y="59" width="24" height="18" rx="7" fill="#1B1245" stroke="#B8F23A" strokeWidth="3.5" />
        <line x1="76" y1="67" x2="84" y2="67" stroke="#B8F23A" strokeWidth="3.5" />
      </g>
    );
  }

  return null;
};
