import React from 'react';

interface Props {
  size?: number | string;
  className?: string;
  variant?: 'welcome' | 'empty' | 'celebrate';
  minHeight?: number;
}

/**
 * Editorial Spot Illustration: Kenyan Scholar with a Giant Pencil
 * Designed for Grade 6 ("Clean and Modern / Mature Scholar").
 *
 * Guaranteed non-transparent SVG fills, modern flat editorial style,
 * deep indigo (#4B3FC4) / apricot (#E07A3C) accents, clean hairline strokes (#D6D6E2).
 * Visible at 220px+ on onboarding and empty states.
 */
export const StudentPencilIllustration: React.FC<Props> = ({
  size = 240,
  className = '',
  variant = 'welcome',
  minHeight = 220
}) => {
  const numericSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 240;
  const effectiveHeight = Math.max(minHeight, numericSize);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{
        width: numericSize,
        height: effectiveHeight,
        minHeight
      }}
    >
      <svg
        viewBox="0 0 280 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm"
        aria-label="Student scholar holding a giant pencil"
      >
        <defs>
          <linearGradient id="pencilBodyGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4B3FC4" />
            <stop offset="100%" stopColor="#3B2FA8" />
          </linearGradient>
          <linearGradient id="pencilWoodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5D0A9" />
            <stop offset="100%" stopColor="#E07A3C" />
          </linearGradient>
          <linearGradient id="skinToneGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7A4B2A" />
            <stop offset="100%" stopColor="#5C361D" />
          </linearGradient>
          <linearGradient id="jacketGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E8E8F0" />
          </linearGradient>
          <linearGradient id="accentBadgeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E07A3C" />
            <stop offset="100%" stopColor="#D9823F" />
          </linearGradient>
          <linearGradient id="haloGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4B3FC4" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#E07A3C" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        {/* 1. Backdrop Studio Disc (Solid Opaque base) */}
        <circle cx="140" cy="140" r="126" fill="#F4F4F8" />
        <circle cx="140" cy="140" r="126" fill="url(#haloGrad)" />
        <circle cx="140" cy="140" r="126" stroke="#D6D6E2" strokeWidth="1.5" strokeDasharray="4 4" />

        {/* 2. Background Geometric Accent Details (Compass circle & Grid marks) */}
        <path
          d="M 50 140 A 90 90 0 0 1 230 140"
          stroke="#B8B8C4"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.6"
        />
        {/* Floating knowledge nodes */}
        <circle cx="64" cy="92" r="5" fill="#8E72E0" />
        <circle cx="218" cy="80" r="4" fill="#3FA9E0" />
        <circle cx="226" cy="170" r="6" fill="#E07A3C" />
        <circle cx="58" cy="188" r="4" fill="#17B890" />

        {/* 3. THE GIANT PENCIL (Tilted at 38 deg behind/alongside student) */}
        <g transform="rotate(-34 140 140)">
          {/* Pencil Eraser (Top) */}
          <rect x="124" y="14" width="32" height="26" rx="6" fill="#D63A40" />
          <rect x="124" y="32" width="32" height="4" fill="#B8282E" />

          {/* Metal Ferrule */}
          <rect x="122" y="40" width="36" height="18" rx="2" fill="#B8B8C4" stroke="#8E8E9E" strokeWidth="0.8" />
          <line x1="122" y1="46" x2="158" y2="46" stroke="#FFFFFF" strokeWidth="1" />
          <line x1="122" y1="52" x2="158" y2="52" stroke="#717182" strokeWidth="0.8" />

          {/* Hexagonal Pencil Shaft */}
          <rect x="124" y="58" width="32" height="150" fill="url(#pencilBodyGrad)" />
          {/* Shaft Facet Highlights */}
          <rect x="124" y="58" width="10" height="150" fill="#3B2FA8" opacity="0.6" />
          <rect x="134" y="58" width="12" height="150" fill="#6558DF" opacity="0.5" />
          {/* Pencil Label Gold Foil */}
          <rect x="132" y="90" width="16" height="40" rx="2" fill="#F2B705" />
          <text
            x="140"
            y="114"
            fill="#161622"
            fontSize="8"
            fontWeight="bold"
            textAnchor="middle"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            transform="rotate(90 140 114)"
          >
            CBC 2B
          </text>

          {/* Sharpened Wood Cone */}
          <polygon points="124,208 156,208 140,248" fill="url(#pencilWoodGrad)" stroke="#C86A30" strokeWidth="0.5" />
          {/* Wood scallop curve */}
          <path d="M 124 208 Q 132 214 140 208 Q 148 214 156 208 Z" fill="#F5D0A9" />

          {/* Graphite Lead Tip */}
          <polygon points="135,236 145,236 140,248" fill="#161622" />
          <polygon points="138,236 142,236 140,248" fill="#4B4B63" />
        </g>

        {/* 4. THE SCHOLAR (Kenyan Teenager) */}
        {/* Shadow under feet / body */}
        <ellipse cx="140" cy="254" rx="48" ry="8" fill="#161622" opacity="0.1" />

        {/* Torso / Crisp Scholar Blazer */}
        <path
          d="M 106 172 C 106 156, 120 148, 140 148 C 160 148, 174 156, 174 172 L 178 244 L 102 244 Z"
          fill="url(#jacketGrad)"
          stroke="#D6D6E2"
          strokeWidth="1.2"
        />

        {/* Inner Shirt / Tie */}
        <polygon points="134,148 146,148 143,184 137,184" fill="#FFFFFF" />
        {/* Apricot Tie */}
        <polygon points="138,152 142,152 144,188 140,194 136,188" fill="#E07A3C" />

        {/* Left Arm (Resting gracefully on hip) */}
        <path
          d="M 106 172 C 92 186, 92 208, 102 222 C 106 226, 114 220, 112 214 C 106 204, 104 190, 114 180 Z"
          fill="#FFFFFF"
          stroke="#D6D6E2"
          strokeWidth="1.2"
        />
        {/* Left Hand */}
        <circle cx="106" cy="222" r="7" fill="url(#skinToneGrad)" />

        {/* Right Arm (Holding/embracing the giant pencil) */}
        <path
          d="M 170 172 C 182 182, 192 196, 196 210 C 198 218, 190 224, 184 218 C 178 208, 172 198, 164 182 Z"
          fill="#FFFFFF"
          stroke="#D6D6E2"
          strokeWidth="1.2"
        />
        {/* Right Hand gripped on pencil */}
        <ellipse cx="188" cy="214" rx="8" ry="7" fill="url(#skinToneGrad)" />

        {/* Scholar Neck */}
        <rect x="133" y="134" width="14" height="18" fill="url(#skinToneGrad)" rx="2" />

        {/* Head / Face */}
        <ellipse cx="140" cy="116" rx="22" ry="24" fill="url(#skinToneGrad)" />

        {/* Modern Teen Hairstyle (Clean fade / textured curls) */}
        <path
          d="M 118 114 C 117 96, 126 84, 140 84 C 154 84, 163 96, 162 114 C 160 102, 152 94, 140 94 C 128 94, 120 102, 118 114 Z"
          fill="#161622"
        />
        <circle cx="127" cy="88" r="7" fill="#161622" />
        <circle cx="138" cy="85" r="8" fill="#161622" />
        <circle cx="149" cy="87" r="7.5" fill="#161622" />

        {/* Ears */}
        <circle cx="118" cy="118" r="4.5" fill="url(#skinToneGrad)" />
        <circle cx="162" cy="118" r="4.5" fill="url(#skinToneGrad)" />

        {/* Modern Round Glasses (Editorial Scholar vibe) */}
        <circle cx="132" cy="116" r="7.5" stroke="#4B3FC4" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.4" />
        <circle cx="148" cy="116" r="7.5" stroke="#4B3FC4" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.4" />
        <line x1="139.5" y1="116" x2="140.5" y2="116" stroke="#4B3FC4" strokeWidth="1.6" />
        <line x1="124.5" y1="115" x2="119" y2="117" stroke="#4B3FC4" strokeWidth="1.4" />
        <line x1="155.5" y1="115" x2="161" y2="117" stroke="#4B3FC4" strokeWidth="1.4" />

        {/* Eyes behind glasses */}
        <circle cx="132" cy="116" r="2.4" fill="#161622" />
        <circle cx="148" cy="116" r="2.4" fill="#161622" />
        <circle cx="133" cy="115" r="0.8" fill="#FFFFFF" />
        <circle cx="149" cy="115" r="0.8" fill="#FFFFFF" />

        {/* Confident Smile */}
        <path d="M 136 127 Q 140 131 144 127" stroke="#161622" strokeWidth="1.6" strokeLinecap="round" fill="none" />

        {/* Scholar Achievement Lapel Pin */}
        <circle cx="124" cy="182" r="4" fill="#F2B705" />
        <circle cx="124" cy="182" r="2.5" fill="#4B3FC4" />

        {/* 5. Floating Editorial Tag: "GRADE 6 SCHOLAR" */}
        <g transform="translate(140, 260)">
          <rect
            x="-68"
            y="-14"
            width="136"
            height="24"
            rx="12"
            fill="#FFFFFF"
            stroke="#D6D6E2"
            strokeWidth="1"
          />
          <circle cx="-54" cy="-2" r="4" fill="#178F45" />
          <text
            x="4"
            y="2"
            fill="#161622"
            fontSize="10"
            fontWeight="bold"
            textAnchor="middle"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            letterSpacing="0.4"
          >
            GRADE 6 • CBC ACADEMY
          </text>
        </g>
      </svg>
    </div>
  );
};
