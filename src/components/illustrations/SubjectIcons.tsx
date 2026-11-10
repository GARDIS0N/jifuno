import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';

export type SubjectIconType =
  | 'math'
  | 'english'
  | 'kiswahili'
  | 'science'
  | 'social'
  | 'agriculture'
  | 'arts'
  | 're'
  | 'default';

interface Props {
  subject: SubjectIconType | string;
  grade?: GradeTheme;
  size?: number | string;
  className?: string;
  color?: string;
}

/**
 * Normalizes learning area IDs and codes to canonical icon types
 */
export function normalizeSubjectIconType(subjectIdOrName: string): SubjectIconType {
  const s = subjectIdOrName.toLowerCase();
  if (s.includes('math') || s.includes('hisabati')) return 'math';
  if (s.includes('kiswahili')) return 'kiswahili';
  if (s.includes('english') || s.includes('reading')) return 'english';
  if (s.includes('science') || s.includes('sayansi') || s.includes('technology')) return 'science';
  if (s.includes('social') || s.includes('jamii') || s.includes('history')) return 'social';
  if (s.includes('agri') || s.includes('kilimo') || s.includes('nutrition')) return 'agriculture';
  if (s.includes('art') || s.includes('craft') || s.includes('music') || s.includes('sanaa')) return 'arts';
  if (s.includes('cre') || s.includes('ire') || s.includes('religious') || s.includes('dini')) return 're';
  return 'default';
}

/**
 * Dual-Style Subject Icons:
 * - Grades 3-5: Filled, friendly, bubbly, high-energy icons
 * - Grade 6: Thin 1.5px hairline geometric icons for clean dashboard look
 */
export const SubjectIcon: React.FC<Props> = ({
  subject,
  grade = '3',
  size = 28,
  className = '',
  color
}) => {
  const type = normalizeSubjectIconType(subject);
  const isGrade6 = grade === '6';
  const effectiveColor = color || (type === 'kiswahili' ? 'var(--subject-kiswahili, var(--tile-2))' : 'currentColor');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block select-none ${className}`}
      style={{ color: effectiveColor }}
      role="img"
      aria-label={`${type} subject icon`}
    >
      {isGrade6 ? (
        /* ================= Grade 6: Thin Line Geometric Icons ================= */
        type === 'math' ? (
          /* Geometry & Math */
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <line x1="7" y1="8" x2="11" y2="8" />
            <line x1="9" y1="6" x2="9" y2="10" />
            <line x1="13" y1="8" x2="17" y2="8" />
            <line x1="7" y1="16" x2="11" y2="16" />
            <line x1="13" y1="15" x2="17" y2="15" />
            <line x1="13" y1="17" x2="17" y2="17" />
          </g>
        ) : type === 'kiswahili' ? (
          /* Shield & Talking Drum */
          <g stroke="var(--subject-kiswahili, var(--tile-2))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 C18 3 19 8 19 13 C19 18 14 21 12 21 C10 21 5 18 5 13 C5 8 6 3 12 3 Z" />
            <line x1="12" y1="3" x2="12" y2="21" />
            <circle cx="12" cy="12" r="3" />
          </g>
        ) : type === 'english' ? (
          /* Book & Quill */
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5 C4 18.1 5.1 17 6.5 17 H20" />
            <path d="M6.5 2 H20 V22 H6.5 C5.1 22 4 20.9 4 19.5 V4.5 C4 3.1 5.1 2 6.5 2 Z" />
            <line x1="8" y1="6" x2="16" y2="6" />
            <line x1="8" y1="10" x2="14" y2="10" />
          </g>
        ) : type === 'science' ? (
          /* Atom / Flask */
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 3 H15 M10 3 V8 L6 17 C5 19 6.5 21 9 21 H15 C17.5 21 19 19 18 17 L14 8 V3" />
            <line x1="8" y1="14" x2="16" y2="14" />
          </g>
        ) : type === 'social' ? (
          /* Globe */
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <ellipse cx="12" cy="12" rx="4" ry="9" />
            <line x1="3" y1="12" x2="21" y2="12" />
          </g>
        ) : type === 'agriculture' ? (
          /* Sprout / Seedling */
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21 V11" />
            <path d="M12 14 C12 8 6 8 6 8 C6 14 12 14 12 14 Z" />
            <path d="M12 11 C12 5 18 5 18 5 C18 11 12 11 12 11 Z" />
          </g>
        ) : type === 'arts' ? (
          /* Palette */
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 C6.5 3 2 7.5 2 13 C2 16.5 4.8 19 8 19 C9.5 19 10 18 11 18 C12 18 12.5 19 14 19 C18 19 22 15.5 22 11 C22 6.5 17.5 3 12 3 Z" />
            <circle cx="7" cy="9" r="1.2" fill="currentColor" />
            <circle cx="12" cy="7" r="1.2" fill="currentColor" />
            <circle cx="17" cy="9" r="1.2" fill="currentColor" />
          </g>
        ) : (
          /* Default Star */
          <path d="M12 2 L15 8.5 L22 9.5 L17 14.5 L18 21.5 L12 18 L6 21.5 L7 14.5 L2 9.5 L9 8.5 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        )
      ) : (
        /* ================= Grades 3-5: Filled Friendly Cute Icons ================= */
        type === 'math' ? (
          /* Cute Abacus & Numbers */
          <>
            <rect x="3" y="4" width="18" height="16" rx="4" fill="#FFA24D" />
            <line x1="7" y1="9" x2="17" y2="9" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="7" y1="15" x2="17" y2="15" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <circle cx="9" cy="9" r="2.5" fill="#6C5CE7" />
            <circle cx="15" cy="9" r="2.5" fill="#FFC93C" />
            <circle cx="13" cy="15" r="2.5" fill="#3CCFA4" />
          </>
        ) : type === 'kiswahili' ? (
          /* Maasai-Inspired Shield with Teal Identity */
          <>
            <path d="M12 2 C19 2 20 8 20 14 C20 19 15 22 12 22 C9 22 4 19 4 14 C4 8 5 2 12 2 Z" fill="var(--subject-kiswahili, var(--tile-2))" />
            <path d="M12 4 L14 10 L12 20 L10 10 Z" fill="#FFC93C" />
            <circle cx="12" cy="12" r="3" fill="#FFFFFF" />
          </>
        ) : type === 'english' ? (
          /* Open Storybook */
          <>
            <path d="M3 6 C6 4 11 4 12 6 C13 4 18 4 21 6 V19 C18 17 13 17 12 19 C11 17 6 17 3 19 Z" fill="#6C5CE7" />
            <path d="M5 8 C7.5 6.5 11 6.8 11.5 8 V16.5 C11 15.5 7.5 15.5 5 16.8 Z" fill="#FFFFFF" fillOpacity="0.85" />
            <path d="M19 8 C16.5 6.5 13 6.8 12.5 8 V16.5 C13 15.5 16.5 15.5 19 16.8 Z" fill="#FFFFFF" fillOpacity="0.85" />
          </>
        ) : type === 'science' ? (
          /* Flask with Bubbling Liquid */
          <>
            <path d="M9 3 H15 V7 L19 17 C20 19.5 18 21 16 21 H8 C6 21 4 19.5 5 17 L9 7 Z" fill="#3CCFA4" />
            <path d="M6.5 16 L17.5 16 C17 18.5 16 20 14.5 20 H9.5 C8 20 7 18.5 6.5 16 Z" fill="var(--subject-kiswahili, var(--tile-2))" />
            <circle cx="10" cy="18" r="1.5" fill="#FFFFFF" />
            <circle cx="13" cy="15" r="1.2" fill="#FFFFFF" />
          </>
        ) : type === 'social' ? (
          /* Colorful Earth Globe */
          <>
            <circle cx="12" cy="12" r="9" fill="#0984E3" />
            <path d="M6 10 Q10 8 11 12 Q13 15 15 13 Q17 16 14 18 Q8 19 6 15 Z" fill="#2DBE6C" />
            <path d="M15 6 Q18 7 19 10 Q16 11 14 8 Z" fill="#2DBE6C" />
          </>
        ) : type === 'agriculture' ? (
          /* Plant Sprout */
          <>
            <ellipse cx="12" cy="19" rx="8" ry="3" fill="#D97706" />
            <path d="M12 18 V10" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M12 13 C12 7 6 7 6 7 C6 13 12 13 12 13 Z" fill="#2DBE6C" />
            <path d="M12 10 C12 4 18 4 18 4 C18 10 12 10 12 10 Z" fill="#86EFAC" />
          </>
        ) : type === 'arts' ? (
          /* Artist Paint Palette */
          <>
            <path d="M12 3 C6 3 2 7 2 13 C2 16.5 4.5 19 8 19 C9.5 19 10 18 11 18 C12 18 12.5 19 14 19 C18.5 19 22 15.5 22 11 C22 6.5 17.5 3 12 3 Z" fill="#FFC93C" />
            <circle cx="7" cy="9" r="1.8" fill="#FF5A6E" />
            <circle cx="12" cy="7" r="1.8" fill="#6C5CE7" />
            <circle cx="17" cy="9" r="1.8" fill="#3CCFA4" />
          </>
        ) : (
          /* Star Token */
          <path d="M12 2 L15 8.5 L22 9.5 L17 14.5 L18 21.5 L12 18 L6 21.5 L7 14.5 L2 9.5 L9 8.5 Z" fill="#FFC93C" stroke="#D97706" strokeWidth="1" />
        )
      )}
    </svg>
  );
};
