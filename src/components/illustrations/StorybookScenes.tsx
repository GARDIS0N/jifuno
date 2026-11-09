import React from 'react';

export type StorySceneId = 'savannah' | 'mtkenya' | 'lake' | 'market';

interface Props {
  sceneId: StorySceneId;
  className?: string;
  height?: number | string;
}

/**
 * 4 Original Illustrated Storybook Kenyan Scenes for Grade 4
 * Gentle, warm, storybook aesthetic with 3 visual parallax layers:
 * - Sky / background mountains
 * - Midground landscape / trees
 * - Foreground elements with curved bottom wave
 */
export const StorybookScene: React.FC<Props> = ({
  sceneId,
  className = '',
  height = 180
}) => {
  return (
    <div
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ height }}
      role="img"
      aria-label={`Kenyan illustrated scene: ${sceneId}`}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {sceneId === 'mtkenya' ? (
          /* Mount Kenya Peaks with Tea Terraces */
          <>
            <defs>
              <linearGradient id="mkSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#93C5FD" />
                <stop offset="60%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#FBF7F2" />
              </linearGradient>
            </defs>
            <rect width="400" height="200" fill="url(#mkSky)" />
            {/* Sun Rays */}
            <circle cx="280" cy="50" r="28" fill="#FDE047" fillOpacity="0.4" />
            <circle cx="280" cy="50" r="16" fill="#FDE047" />
            {/* Distant Ridge */}
            <path d="M40 140 L120 70 L190 135 L260 55 L340 140 Z" fill="#94A3B8" />
            {/* Snow on Batian / Nelion Peaks */}
            <path d="M120 70 L108 90 L132 90 Z" fill="#FFFFFF" />
            <path d="M260 55 L248 76 L272 76 Z" fill="#FFFFFF" />
            {/* Lush Green Foothills / Tea Terraces */}
            <path d="M-20 160 Q100 120 220 150 T420 145 L420 200 L-20 200 Z" fill="#10B981" />
            <path d="M-20 175 Q120 145 260 170 T420 165 L420 200 L-20 200 Z" fill="#059669" />
          </>
        ) : sceneId === 'lake' ? (
          /* Lake Naivasha with Papyrus & Flamingos */
          <>
            <defs>
              <linearGradient id="lakeSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#BAE6FD" />
                <stop offset="50%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#FBF7F2" />
              </linearGradient>
              <linearGradient id="lakeWater" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <rect width="400" height="200" fill="url(#lakeSky)" />
            {/* Distant Escarpment */}
            <path d="M-20 120 Q120 90 260 115 T420 100 L420 140 L-20 140 Z" fill="#CBD5E1" />
            {/* Shimmering Lake Water */}
            <rect y="125" width="400" height="75" fill="url(#lakeWater)" />
            {/* Floating Flamingos (Silhouette) */}
            <circle cx="160" cy="142" r="3" fill="#FDA4AF" />
            <path d="M160 145 Q163 138 166 142" stroke="#FDA4AF" strokeWidth="1.5" />
            <circle cx="178" cy="144" r="3" fill="#FDA4AF" />
            <path d="M178 147 Q181 140 184 144" stroke="#FDA4AF" strokeWidth="1.5" />
            {/* Papyrus Reeds Foreground */}
            <path d="M10 200 L15 150 M18 200 L22 145 M26 200 L30 155 M380 200 L375 148 M388 200 L385 142" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : sceneId === 'market' ? (
          /* Open-Air Kenyan Market with Woven Baskets */
          <>
            <defs>
              <linearGradient id="mktSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FED7AA" />
                <stop offset="60%" stopColor="#FFEDD5" />
                <stop offset="100%" stopColor="#FBF7F2" />
              </linearGradient>
            </defs>
            <rect width="400" height="200" fill="url(#mktSky)" />
            {/* Striped Market Stalls */}
            <path d="M30 65 L170 65 L160 95 L20 95 Z" fill="#F87171" />
            <path d="M50 65 L75 65 L65 95 L40 95 Z" fill="#FFFFFF" />
            <path d="M100 65 L125 65 L115 95 L90 95 Z" fill="#FFFFFF" />
            <path d="M220 60 L360 60 L350 90 L210 90 Z" fill="#34D399" />
            <path d="M245 60 L270 60 L260 90 L235 90 Z" fill="#FFFFFF" />
            <path d="M295 60 L320 60 L310 90 L285 90 Z" fill="#FFFFFF" />
            {/* Wooden stall frames */}
            <line x1="30" y1="95" x2="30" y2="170" stroke="#78350F" strokeWidth="3" />
            <line x1="160" y1="95" x2="160" y2="170" stroke="#78350F" strokeWidth="3" />
            <line x1="220" y1="90" x2="220" y2="170" stroke="#78350F" strokeWidth="3" />
            <line x1="350" y1="90" x2="350" y2="170" stroke="#78350F" strokeWidth="3" />
            {/* Woven Kiondo Baskets with Mangoes & Sukuma */}
            <ellipse cx="95" cy="155" rx="22" ry="14" fill="#D97706" />
            <circle cx="90" cy="148" r="6" fill="#F97316" />
            <circle cx="102" cy="148" r="6" fill="#FBBF24" />
            <ellipse cx="285" cy="155" rx="24" ry="14" fill="#D97706" />
            <ellipse cx="285" cy="148" rx="16" ry="6" fill="#16A34A" />
          </>
        ) : (
          /* Savannah Acacia Landscape (Default) */
          <>
            <defs>
              <linearGradient id="savSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#FED7AA" />
                <stop offset="100%" stopColor="#FBF7F2" />
              </linearGradient>
            </defs>
            <rect width="400" height="200" fill="url(#savSky)" />
            {/* Distant Horizon Mountains */}
            <path d="M60 145 Q160 105 260 135 T420 120 L420 200 L-20 200 Z" fill="#FDBA74" />
            <path d="M-20 155 Q100 130 240 150 T420 140 L420 200 L-20 200 Z" fill="#E2E8F0" />
            {/* Acacia Tree Silhouette */}
            {/* Trunk */}
            <path d="M110 180 Q108 140 102 110 Q98 90 92 80 L96 80 Q106 95 110 115 Q115 145 118 180 Z" fill="#475569" />
            <path d="M104 110 Q120 95 138 90 L136 94 Q118 100 108 116 Z" fill="#475569" />
            {/* Characteristic Flat Umbrella Canopy */}
            <ellipse cx="92" cy="74" rx="36" ry="10" fill="#334155" />
            <ellipse cx="138" cy="88" rx="24" ry="7" fill="#334155" />
            <ellipse cx="78" cy="70" rx="18" ry="6" fill="#475569" />
          </>
        )}

        {/* Curved bottom wave for smooth transition into content cards */}
        <path
          d="M0 178 Q100 162 200 178 T400 178 L400 200 L0 200 Z"
          fill="var(--card, #FFFFFF)"
        />
      </svg>
    </div>
  );
};
