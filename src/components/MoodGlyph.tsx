import React from 'react';
import { MoodLevel } from '../types/moodmate';

interface MoodGlyphProps {
  level: MoodLevel;
  size?: number;
  className?: string;
}

/**
 * Expressive, modern geometric emblems representing the 5 emotional states
 * (Heavy, Drained, Steady, Clear, Energised) with tactile duotone depth.
 */
export const MoodGlyph: React.FC<MoodGlyphProps> = ({
  level,
  size = 24,
  className = '',
}) => {
  const strokeProps = {
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
    >
      {/* 1. Heavy — weighted crescent settling toward a low horizon */}
      {level === 1 && (
        <>
          <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.08" />
          <path d="M5.5 16.5h13" {...strokeProps} />
          <path
            d="M7.5 11.2c1.1 2.2 2.8 3.3 4.5 3.3s3.4-1.1 4.5-3.3"
            {...strokeProps}
          />
          <circle cx="12" cy="8.2" r="1.4" fill="currentColor" fillOpacity="0.65" />
        </>
      )}

      {/* 2. Drained — gentle waning wave and quiet tide */}
      {level === 2 && (
        <>
          <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.09" />
          <path
            d="M5.5 11.5c1.7-1.5 3.3-1.5 4.8 0s3.1 1.5 4.8 0c1-.9 2-1.2 3.4-.9"
            {...strokeProps}
          />
          <path
            d="M7 15.8c1.6-.9 3.1-.9 4.7 0s3.2.9 5.3-.1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity="0.6"
            fill="none"
          />
          <circle cx="8.5" cy="7.5" r="1.1" fill="currentColor" fillOpacity="0.55" />
        </>
      )}

      {/* 3. Steady — balanced horizon and centred equilibrium ring */}
      {level === 3 && (
        <>
          <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.09" />
          <circle cx="12" cy="12" r="4.2" {...strokeProps} />
          <path d="M4.5 12h3.2" {...strokeProps} />
          <path d="M16.3 12h3.2" {...strokeProps} />
          <circle cx="12" cy="12" r="1.3" fill="currentColor" />
        </>
      )}

      {/* 4. Clear — open rising sun-arc over a crisp horizon */}
      {level === 4 && (
        <>
          <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.1" />
          <path
            d="M7.2 14.2a4.8 4.8 0 0 1 9.6 0"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path d="M5 14.5h14" {...strokeProps} />
          <path d="M12 5.2v2" {...strokeProps} />
          <path d="M7.2 7.2l1.4 1.4" {...strokeProps} />
          <path d="M16.8 7.2l-1.4 1.4" {...strokeProps} />
        </>
      )}

      {/* 5. Energised — luminous radial bloom with warm inner core */}
      {level === 5 && (
        <>
          <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.11" />
          <circle
            cx="12"
            cy="12"
            r="3.8"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path d="M12 4.3v2" {...strokeProps} />
          <path d="M12 17.7v2" {...strokeProps} />
          <path d="M4.3 12h2" {...strokeProps} />
          <path d="M17.7 12h2" {...strokeProps} />
          <path d="M6.6 6.6l1.4 1.4" {...strokeProps} />
          <path d="M16 16l1.4 1.4" {...strokeProps} />
          <path d="M17.4 6.6L16 8" {...strokeProps} />
          <path d="M8 16l-1.4 1.4" {...strokeProps} />
        </>
      )}
    </svg>
  );
};
