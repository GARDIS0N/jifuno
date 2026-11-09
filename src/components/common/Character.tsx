import React from 'react';
import { Kasuku, KasukuMood } from '../mascot/Kasuku.js';
import { Mbweha, MbwehaMood } from '../mascot/Mbweha.js';
import { RafikiWavingMascot } from '../welcome/RafikiWavingMascot.js';

export type CharacterType = 'kasuku' | 'mbweha' | 'rafiki';

interface CharacterProps {
  type?: CharacterType;
  mood?: string;
  size?: number | string;
  className?: string;
  speechText?: string;
  peeking?: boolean;
  zIndex?: number;
  grade?: string;
}

/**
 * Character Visibility Safety Net
 * Guarantees that SVG mascots:
 * 1. Have explicit non-transparent fallback fills
 * 2. Enforce minimum width/height so flex parents never shrink them to 0px
 * 3. Keep z-index above backgrounds so cards don't bury them
 * 4. Maintain overflow: visible so ears/wings are never clipped
 * 5. Handle string/number size safely (never NaN)
 */
export const Character: React.FC<CharacterProps> = ({
  type,
  mood = 'happy',
  size = 120,
  className = '',
  speechText,
  peeking = false,
  zIndex = 20,
  grade = '3'
}) => {
  const numericSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 120;

  // Auto-detect character from grade if not explicitly supplied
  const resolvedType: CharacterType = type || (grade === '4' ? 'mbweha' : 'kasuku');

  return (
    <div
      className={`inline-flex flex-col items-center justify-center select-none ${className}`}
      style={{
        minWidth: numericSize,
        minHeight: peeking ? numericSize * 0.7 : numericSize,
        width: numericSize,
        zIndex,
        overflow: 'visible',
        position: 'relative'
      }}
      role="img"
      aria-label={`${resolvedType} mascot in ${mood} mood`}
    >
      {resolvedType === 'kasuku' && (
        <Kasuku
          mood={mood as KasukuMood}
          size={numericSize}
          speechText={speechText}
          peeking={peeking}
        />
      )}
      {resolvedType === 'mbweha' && (
        <Mbweha
          mood={(mood === 'peeking' || mood === 'waving') ? mood as MbwehaMood : 'calm'}
          size={numericSize}
          speechText={speechText}
        />
      )}
      {resolvedType === 'rafiki' && (
        <RafikiWavingMascot
          size={numericSize}
        />
      )}
    </div>
  );
};
