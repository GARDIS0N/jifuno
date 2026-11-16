import React from 'react';

export interface IconProps {
  size?: number | string;
  className?: string;
  color?: string;
  strokeWidth?: number;
}

/**
 * Clean Animated / Static Green Checkmark in Jifuno emerald palette (#10B981 / #00C2A0)
 */
export const CheckIcon: React.FC<IconProps & { animated?: boolean }> = ({
  size = 24,
  className = '',
  color = '#10B981',
  strokeWidth = 3,
  animated = false
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" fill={color} fillOpacity="0.18" />
    <path
      d="M7 12.5L10.5 16L17 8.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={animated ? 'animate-[dash_0.4s_ease-out_forwards]' : ''}
    />
  </svg>
);

/**
 * Radiant Star in Jifuno Gold (#FFB800)
 */
export const StarIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 24,
  className = '',
  color = '#FFB800',
  filled = true
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
      fill={filled ? color : 'none'}
      stroke={filled ? '#D97706' : color}
      strokeWidth={filled ? 1.5 : 2}
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Championship Trophy in Jifuno Gold and Amber
 */
export const TrophyIcon: React.FC<IconProps> = ({
  size = 28,
  className = '',
  color = '#FFB800'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    {/* Cup body */}
    <path
      d="M5 4H19V10C19 13.866 15.866 17 12 17C8.134 17 5 13.866 5 10V4Z"
      fill={color}
      stroke="#D97706"
      strokeWidth="1.5"
    />
    {/* Left handle */}
    <path
      d="M5 6H3C2.448 6 2 6.448 2 7C2 9.5 3.5 11.5 5 12"
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Right handle */}
    <path
      d="M19 6H21C21.552 6 22 6.448 22 7C22 9.5 20.5 11.5 19 12"
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Stem & base */}
    <path d="M12 17V20" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
    <path d="M8 20H16" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
    {/* Star on cup */}
    <path
      d="M12 8L12.9 9.8L15 10.1L13.5 11.6L13.9 13.6L12 12.6L10.1 13.6L10.5 11.6L9 10.1L11.1 9.8L12 8Z"
      fill="#FFFFFF"
    />
  </svg>
);

/**
 * Crown for Level Up / Royal Mastery
 */
export const CrownIcon: React.FC<IconProps> = ({
  size = 28,
  className = '',
  color = '#FFB800'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M2 19H22V21H2V19ZM3 6L7 11L12 4L17 11L21 6V17H3V6Z"
      fill={color}
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="3" cy="5" r="1.5" fill="#FDE68A" />
    <circle cx="12" cy="3" r="1.5" fill="#FDE68A" />
    <circle cx="21" cy="5" r="1.5" fill="#FDE68A" />
  </svg>
);

/**
 * Warm Streak Flame
 */
export const FlameIcon: React.FC<IconProps> = ({
  size = 24,
  className = '',
  color = '#FF5A1F'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M12 2C10.5 4.5 10 7 11 9C11.5 10 11.5 10.5 11 11C10.5 11.5 10 11.5 9 11C7 10 7 8 7 8C5.5 10 4 12.5 4 15.5C4 19.642 7.582 23 12 23C16.418 23 20 19.642 20 15.5C20 11 16 6 12 2Z"
      fill={color}
    />
    <path
      d="M12 12C10 13.5 10 15 10.5 16C11 17 11 17.5 10.5 18C10 18.5 9.5 18 9 17.5C8 16.5 8 15 8 15C7 16 6.5 17.5 6.5 18.5C6.5 20.433 8.962 22 12 22C15.038 22 17.5 20.433 17.5 18.5C17.5 16 15 13.5 12 12Z"
      fill="#FFB800"
    />
  </svg>
);

/**
 * Protective Shield for Streak Freeze
 */
export const ShieldIcon: React.FC<IconProps> = ({
  size = 22,
  className = '',
  color = '#00C2A0'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M12 2L4 5V11.5C4 16.5 7.5 21 12 22C16.5 21 20 16.5 20 11.5V5L12 2Z"
      fill={color}
      stroke="#0B7A66"
      strokeWidth="1.5"
    />
    <path
      d="M12 5L6 7.5V11.5C6 15.2 8.6 18.8 12 19.8V5Z"
      fill="#FFFFFF"
      fillOpacity="0.25"
    />
    <path
      d="M10 11.5L11.5 13L15 9.5"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Gem / Diamond
 */
export const GemIcon: React.FC<IconProps> = ({
  size = 22,
  className = '',
  color = '#00C2A0'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M6 3H18L22 9L12 22L2 9L6 3Z"
      fill={color}
      stroke="#047857"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M2 9H22" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.6" />
    <path d="M12 22L8 9L10 3" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.5" />
    <path d="M12 22L16 9L14 3" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.5" />
  </svg>
);

/**
 * Jifuno Gold Coin with 'J' symbol
 */
export const CoinIcon: React.FC<IconProps> = ({
  size = 22,
  className = '',
  color = '#FFB800'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" fill={color} stroke="#D97706" strokeWidth="2" />
    <circle cx="12" cy="12" r="7.5" stroke="#D97706" strokeWidth="1" strokeDasharray="2.5 1.5" />
    <text
      x="12"
      y="16"
      textAnchor="middle"
      fontSize="11"
      fontWeight="900"
      fill="#78350F"
      fontFamily="'Lilita One', 'Fredoka', 'Rubik', sans-serif"
    >
      J
    </text>
  </svg>
);

/**
 * Vector Heart (Full, Empty, or Cracked)
 */
export const HeartIcon: React.FC<IconProps & { state?: 'full' | 'empty' | 'cracked' }> = ({
  size = 22,
  className = '',
  color = '#FF4D6A',
  state = 'full'
}) => {
  if (state === 'cracked') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`inline-block ${className}`}
        aria-hidden="true"
      >
        <path
          d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
          fill={color}
          fillOpacity="0.4"
          stroke={color}
          strokeWidth="1.5"
        />
        <path
          d="M12 5L10 9L13 12L9 16L12 21"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const isFilled = state === 'full';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block ${className}`}
      aria-hidden="true"
    >
      <path
        d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
        fill={isFilled ? color : 'none'}
        stroke={isFilled ? '#D92D45' : '#94A3B8'}
        strokeWidth={isFilled ? 1.5 : 2}
      />
    </svg>
  );
};

/**
 * Energy / XP Lightning Bolt
 */
export const BoltIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = '#FFB800'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M13 2L3 14H12L11 22L21 10H12L13 2Z"
      fill={color}
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Medals for Leaderboards (Rank 1: Gold, Rank 2: Silver, Rank 3: Bronze)
 */
export const MedalIcon: React.FC<IconProps & { rank?: 1 | 2 | 3 }> = ({
  size = 24,
  className = '',
  rank = 1
}) => {
  const medalColor = rank === 1 ? '#FFB800' : rank === 2 ? '#94A3B8' : '#D97706';
  const ribbonColor = rank === 1 ? '#E11D48' : rank === 2 ? '#3B82F6' : '#10B981';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block ${className}`}
      aria-hidden="true"
    >
      {/* Ribbon */}
      <path d="M7 2L12 9L9 15L4 4L7 2Z" fill={ribbonColor} />
      <path d="M17 2L12 9L15 15L20 4L17 2Z" fill={ribbonColor} fillOpacity="0.8" />
      {/* Medal Coin */}
      <circle cx="12" cy="15" r="7" fill={medalColor} stroke="#475569" strokeWidth="1" />
      <circle cx="12" cy="15" r="5" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="0.8" />
      <text
        x="12"
        y="18"
        textAnchor="middle"
        fontSize="8"
        fontWeight="900"
        fill="#FFFFFF"
        fontFamily="sans-serif"
      >
        {rank}
      </text>
    </svg>
  );
};

/**
 * Sparkles / Celebration burst (SVG, not emoji)
 */
export const SparklesIcon: React.FC<IconProps> = ({
  size = 22,
  className = '',
  color = '#FFB800'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M12 3L13.5 8.5L19 10L13.5 11.5L12 17L10.5 11.5L5 10L10.5 8.5L12 3Z"
      fill={color}
    />
    <path
      d="M19 16L19.8 18.2L22 19L19.8 19.8L19 22L18.2 19.8L16 19L18.2 18.2L19 16Z"
      fill="#10B981"
    />
    <path
      d="M5 4L5.6 5.4L7 6L5.6 6.6L5 8L4.4 6.6L3 6L4.4 5.4L5 4Z"
      fill="#5B2EFF"
    />
  </svg>
);

/**
 * Lightbulb for Hints and Tips
 */
export const LightbulbIcon: React.FC<IconProps> = ({
  size = 22,
  className = '',
  color = '#FFB800'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M9 18H15M10 21H14M12 2C8.13401 2 5 5.13401 5 9C5 11.3867 6.19688 13.4937 8 14.7397V16C8 16.5523 8.44772 17 9 17H15C15.5523 17 16 16.5523 16 16V14.7397C17.8031 13.4937 19 11.3867 19 9C19 5.13401 15.866 2 12 2Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={color}
      fillOpacity="0.2"
    />
  </svg>
);

/**
 * Lock for Locked Lessons / Admin Access
 */
export const LockIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = 'currentColor'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <rect x="5" y="11" width="14" height="10" rx="3" stroke={color} strokeWidth="2" fill="none" />
    <path d="M8 11V7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7V11" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="16" r="1.5" fill={color} />
  </svg>
);

/**
 * Clean Arrow Right (➔) SVG
 */
export const ArrowRightIcon: React.FC<IconProps> = ({
  size = 18,
  className = '',
  color = 'currentColor',
  strokeWidth = 2.5
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M5 12H19M19 12L13 6M19 12L13 18"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Audio Speaker Icons
 */
export const SpeakerIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = 'currentColor'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M11 5L6 9H2V15H6L11 19V5Z"
      fill={color}
      stroke={color}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M19.07 4.93C20.9447 6.80528 21.9979 9.34836 21.9979 12C21.9979 14.6516 20.9447 17.1947 19.07 19.07"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const SpeakerMuteIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = 'currentColor'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M11 5L6 9H2V15H6L11 19V5Z"
      fill={color}
      stroke={color}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M23 9L17 15M17 9L23 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/**
 * Parent / Family Area Icon
 */
export const ParentFamilyIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = 'currentColor'
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    {/* Adult Left */}
    <circle cx="7" cy="8" r="3" stroke={color} strokeWidth="1.8" />
    <path d="M2 19C2 15.5 4 14 7 14C10 14 12 15.5 12 19" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    {/* Adult Right */}
    <circle cx="17" cy="8" r="3" stroke={color} strokeWidth="1.8" />
    <path d="M12 19C12 15.5 14 14 17 14C20 14 22 15.5 22 19" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    {/* Child Center */}
    <circle cx="12" cy="12" r="2" fill={color} />
    <path d="M9 20C9 18 10.3 17 12 17C13.7 17 15 18 15 20" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/**
 * Close / Dismiss X Icon
 */
export const CloseIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = 'currentColor',
  strokeWidth = 2.5
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M18 6L6 18M6 6L18 18"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Animated Celebration Burst for correct quiz questions
 * Renders small gold stars and emerald shapes floating up smoothly.
 */
export const CelebrationBurst: React.FC<{ size?: number; className?: string }> = ({
  size = 80,
  className = ''
}) => (
  <div
    className={`relative pointer-events-none select-none ${className}`}
    style={{ width: size, height: size }}
    aria-hidden="true"
  >
    <div className="absolute inset-0 flex items-center justify-center animate-ping opacity-30">
      <div className="w-12 h-12 rounded-full bg-[#10B981]" />
    </div>
    <div className="absolute top-1 left-2 animate-bounce">
      <StarIcon size={16} color="#FFB800" />
    </div>
    <div className="absolute top-2 right-2 animate-pulse">
      <SparklesIcon size={18} color="#FFB800" />
    </div>
    <div className="absolute bottom-1 right-3 animate-bounce">
      <StarIcon size={14} color="#10B981" />
    </div>
  </div>
);
