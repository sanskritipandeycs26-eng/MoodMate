import React from 'react';
import { MoodPatternObservation } from '../utils/beyondInsights';

/**
 * Editorial hero illustration for Dashboard:
 * Layered horizon curves, rising orbital equilibrium arcs, and gentle botanical/geometric forms
 * crafted strictly in MoodMate's cream, navy, lavender, teal, and soft coral palette.
 */
export const DashboardHeroArtwork: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 360 220"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="mmHeroSky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E9E3F5" stopOpacity="0.85" />
        <stop offset="55%" stopColor="#E4F3F2" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#FCEEE9" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="mmHeroWave1" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#238783" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#75649D" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id="mmHeroWave2" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#E99A85" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#238783" stopOpacity="0.18" />
      </linearGradient>
      <linearGradient id="mmHeroOrb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E99A85" />
        <stop offset="100%" stopColor="#DF7D65" />
      </linearGradient>
    </defs>

    {/* Soft organic backdrop */}
    <rect x="8" y="8" width="344" height="204" rx="28" fill="url(#mmHeroSky)" />

    {/* Concentric editorial orbital rings */}
    <circle
      cx="225"
      cy="92"
      r="74"
      stroke="#202C46"
      strokeOpacity="0.09"
      strokeWidth="1.25"
      strokeDasharray="4 6"
    />
    <circle
      cx="225"
      cy="92"
      r="50"
      stroke="#238783"
      strokeOpacity="0.22"
      strokeWidth="1.4"
    />

    {/* Coral rising sun / equilibrium disc */}
    <circle cx="225" cy="92" r="24" fill="url(#mmHeroOrb)" fillOpacity="0.92" />
    <circle cx="225" cy="92" r="32" stroke="#E99A85" strokeOpacity="0.45" strokeWidth="1.5" />

    {/* Floating slate-navy crescent / pebble form */}
    <path
      d="M112 68C112 52.536 124.536 40 140 40C155.464 40 168 52.536 168 68C168 83.464 155.464 96 140 96C124.536 96 112 83.464 112 68Z"
      fill="#202C46"
      fillOpacity="0.08"
    />
    <path
      d="M128 74C128 60.745 138.745 50 152 50C158.9 50 165.1 52.9 169.5 57.6C161.5 58.6 155.2 65.4 155.2 73.7C155.2 82.1 161.6 89 169.8 89.9C165.3 94.9 159 98 152 98C138.745 98 128 87.255 128 74Z"
      fill="#75649D"
      fillOpacity="0.48"
    />

    {/* Layered undulating horizon hills */}
    <path
      d="M8 148C68 118 122 162 184 136C246 110 292 142 352 122V184C352 199.464 339.464 212 324 212H36C20.536 212 8 199.464 8 184V148Z"
      fill="url(#mmHeroWave1)"
    />
    <path
      d="M8 168C76 148 134 186 206 162C264 143 308 166 352 152V184C352 199.464 339.464 212 324 212H36C20.536 212 8 199.464 8 184V168Z"
      fill="url(#mmHeroWave2)"
    />

    {/* Crisp foreground horizon stroke & botanical leaf line */}
    <path
      d="M28 176C88 158 144 190 212 166C262 149 298 168 332 158"
      stroke="#202C46"
      strokeOpacity="0.32"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M78 152C78 130 92 114 110 108C108 128 96 144 78 152Z"
      fill="#238783"
      fillOpacity="0.35"
      stroke="#1A6A67"
      strokeOpacity="0.45"
      strokeWidth="1.2"
    />
    <path
      d="M78 152C68 138 56 130 44 128C48 142 60 150 78 152Z"
      fill="#74CCC8"
      fillOpacity="0.45"
    />

    {/* Minimal geometric anchor nodes */}
    <circle cx="96" cy="52" r="4" fill="#238783" fillOpacity="0.55" />
    <circle cx="292" cy="58" r="5" fill="#75649D" fillOpacity="0.35" />
    <circle cx="276" cy="116" r="3" fill="#202C46" fillOpacity="0.35" />
  </svg>
);

/**
 * Subtle organic corner contour for editorial cards.
 */
export const EditorialCornerMotif: React.FC<{
  variant?: 'teal' | 'lavender' | 'coral' | 'navy';
  className?: string;
}> = ({ variant = 'lavender', className = '' }) => {
  const strokeMap = {
    teal: '#238783',
    lavender: '#75649D',
    coral: '#DF7D65',
    navy: '#202C46',
  };
  const stroke = strokeMap[variant];

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="132"
        cy="48"
        r="72"
        stroke={stroke}
        strokeOpacity="0.14"
        strokeWidth="1.4"
      />
      <circle
        cx="132"
        cy="48"
        r="46"
        stroke={stroke}
        strokeOpacity="0.18"
        strokeWidth="1.4"
        strokeDasharray="3 5"
      />
      <path
        d="M64 16C92 48 132 54 166 96"
        stroke={stroke}
        strokeOpacity="0.14"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="92" cy="64" r="4" fill={stroke} fillOpacity="0.18" />
    </svg>
  );
};

/**
 * Visual pattern representations for Beyond the Mood Insight cards.
 * Communicates pattern type visually without clutter or fake numbers.
 */
export const InsightPatternVisual: React.FC<{
  category: MoodPatternObservation['category'];
  tone: MoodPatternObservation['tone'];
}> = ({ category, tone }) => {
  const accent =
    tone === 'teal'
      ? '#238783'
      : tone === 'lavender'
        ? '#75649D'
        : tone === 'coral'
          ? '#DF7D65'
          : '#202C46';

  return (
    <svg
      width="68"
      height="40"
      viewBox="0 0 68 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="66"
        height="38"
        rx="11"
        fill="#FFFFFF"
        fillOpacity="0.72"
        stroke="#202C46"
        strokeOpacity="0.08"
      />

      {category === 'High-Mood Context' && (
        <>
          <rect x="12" y="22" width="7" height="10" rx="3" fill="#202C46" fillOpacity="0.16" />
          <rect x="23" y="17" width="7" height="15" rx="3" fill="#202C46" fillOpacity="0.24" />
          <rect x="34" y="13" width="7" height="19" rx="3" fill={accent} fillOpacity="0.6" />
          <rect x="45" y="8" width="11" height="24" rx="3.5" fill={accent} />
        </>
      )}

      {category === 'Lower-Mood Context' && (
        <>
          <rect x="12" y="10" width="9" height="22" rx="3" fill="#238783" fillOpacity="0.32" />
          <rect x="25" y="16" width="9" height="16" rx="3" fill="#202C46" fillOpacity="0.16" />
          <rect x="38" y="21" width="10" height="11" rx="3" fill={accent} />
          <path d="M12 10L48 21" stroke={accent} strokeWidth="1.4" strokeDasharray="2.5 2.5" strokeLinecap="round" />
        </>
      )}

      {category === 'Tag Pairing' && (
        <>
          <circle cx="26" cy="20" r="10.5" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.5" />
          <circle cx="42" cy="20" r="10.5" fill="#238783" fillOpacity="0.2" stroke="#238783" strokeWidth="1.5" />
          <circle cx="34" cy="20" r="2.2" fill="#202C46" />
        </>
      )}

      {category === 'Weekly Rhythm' && (
        <>
          <path
            d="M10 26C18 26 20 14 29 14C37 14 39 24 47 22C52 21 55 12 59 12"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="29" cy="14" r="2.5" fill="#FFFFFF" stroke={accent} strokeWidth="1.6" />
          <circle cx="58" cy="12" r="2.5" fill={accent} />
        </>
      )}

      {category === 'Mood Range' && (
        <>
          <line x1="12" y1="22" x2="56" y2="22" stroke="#202C46" strokeOpacity="0.15" strokeWidth="3" strokeLinecap="round" />
          <line x1="20" y1="22" x2="50" y2="22" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="20" cy="22" r="3.5" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
          <circle cx="50" cy="22" r="3.5" fill={accent} />
          <path d="M20 15C28 9 42 9 50 15" stroke={accent} strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

/**
 * Tasteful editorial SVG illustrations for empty states across MoodMate.
 */
export const EmptyStateIllustration: React.FC<{
  variant: 'journal' | 'filter' | 'patterns' | 'timeline' | 'chart';
  className?: string;
}> = ({ variant, className = '' }) => (
  <svg
    viewBox="0 0 140 100"
    fill="none"
    aria-hidden="true"
    className={`w-32 h-24 mx-auto ${className}`}
  >
    <defs>
      <linearGradient id="mmEmptyBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E9E3F5" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#E4F3F2" stopOpacity="0.7" />
      </linearGradient>
    </defs>

    {/* Soft organic pebble frame */}
    <path
      d="M22 52C18 28 38 12 72 12C106 12 124 28 120 56C116 82 94 90 66 88C38 86 26 74 22 52Z"
      fill="url(#mmEmptyBg)"
    />

    {variant === 'journal' && (
      <>
        <rect x="44" y="24" width="52" height="54" rx="10" fill="#FFFFFF" stroke="#202C46" strokeOpacity="0.16" strokeWidth="1.5" />
        <line x1="54" y1="38" x2="86" y2="38" stroke="#238783" strokeWidth="2" strokeLinecap="round" />
        <line x1="54" y1="48" x2="82" y2="48" stroke="#202C46" strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="54" y1="57" x2="74" y2="57" stroke="#202C46" strokeOpacity="0.18" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="95" cy="27" r="8" fill="#FCEEE9" stroke="#DF7D65" strokeWidth="1.5" />
        <path d="M95 23.5V30.5M91.5 27H98.5" stroke="#A34A34" strokeWidth="1.5" strokeLinecap="round" />
      </>
    )}

    {variant === 'filter' && (
      <>
        <circle cx="66" cy="48" r="19" fill="#FFFFFF" stroke="#202C46" strokeOpacity="0.22" strokeWidth="1.6" />
        <circle cx="66" cy="48" r="11" fill="#E4F3F2" />
        <path d="M80 62L95 76" stroke="#202C46" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
        <circle cx="42" cy="30" r="4" fill="#E99A85" fillOpacity="0.65" />
        <circle cx="96" cy="34" r="3" fill="#75649D" fillOpacity="0.45" />
      </>
    )}

    {variant === 'patterns' && (
      <>
        <circle cx="54" cy="50" r="17" fill="#FFFFFF" fillOpacity="0.9" stroke="#238783" strokeWidth="1.6" />
        <circle cx="82" cy="46" r="17" fill="#FCEEE9" fillOpacity="0.82" stroke="#DF7D65" strokeWidth="1.6" />
        <circle cx="68" cy="48" r="4" fill="#202C46" />
        <path d="M36 74C52 66 86 66 102 74" stroke="#75649D" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 3" />
      </>
    )}

    {variant === 'timeline' && (
      <>
        <line x1="46" y1="22" x2="46" y2="78" stroke="#202C46" strokeOpacity="0.2" strokeWidth="1.8" strokeDasharray="3 4" />
        <circle cx="46" cy="34" r="5" fill="#238783" />
        <rect x="58" y="27" width="46" height="14" rx="6" fill="#FFFFFF" stroke="#202C46" strokeOpacity="0.12" />
        <circle cx="46" cy="58" r="5" fill="#E99A85" />
        <rect x="58" y="51" width="38" height="14" rx="6" fill="#FFFFFF" stroke="#202C46" strokeOpacity="0.12" />
      </>
    )}

    {variant === 'chart' && (
      <>
        <rect x="34" y="24" width="72" height="52" rx="12" fill="#FFFFFF" stroke="#202C46" strokeOpacity="0.14" strokeWidth="1.5" />
        <path
          d="M44 60C52 60 56 44 66 44C74 44 78 52 86 40C90 35 94 36 98 34"
          stroke="#238783"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="66" cy="44" r="3" fill="#FFFFFF" stroke="#75649D" strokeWidth="2" />
        <circle cx="98" cy="34" r="3.5" fill="#DF7D65" />
      </>
    )}
  </svg>
);
