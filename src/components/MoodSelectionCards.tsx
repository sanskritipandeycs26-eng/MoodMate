import React from 'react';
import { Check } from 'lucide-react';
import { MOOD_DEFINITIONS } from '../data/demoStore';
import { MoodLevel } from '../types/moodmate';
import { MoodGlyph } from './MoodGlyph';

interface MoodSelectionCardsProps {
  selectedMood: MoodLevel | null;
  onSelect: (mood: MoodLevel) => void;
  compact?: boolean;
}

const CARD_REST_GRADIENT: Record<MoodLevel, string> = {
  1: 'bg-gradient-to-b from-[#F6F7FA] to-[#EBEEF5]/70 border-[#202C46]/12 text-[#3A465C] hover:border-[#3A4766]/45',
  2: 'bg-gradient-to-b from-[#FAF8FD] to-[#E9E3F5]/65 border-[#75649D]/18 text-[#4E3F73] hover:border-[#75649D]/45',
  3: 'bg-gradient-to-b from-[#FDFBF7] to-[#FAF1E4]/75 border-[#B9843E]/20 text-[#7C5522] hover:border-[#B9843E]/45',
  4: 'bg-gradient-to-b from-[#F6FCFB] to-[#E4F3F2]/75 border-[#238783]/20 text-[#1A6A67] hover:border-[#238783]/45',
  5: 'bg-gradient-to-b from-[#FFF9F7] to-[#FCEEE9]/80 border-[#E99A85]/28 text-[#A34A34] hover:border-[#DF7D65]/55',
};

const CARD_SELECTED_STYLE: Record<MoodLevel, string> = {
  1: 'bg-gradient-to-br from-[#EBEEF5] via-white to-[#DCE2EF] border-[#3A4766] text-[#202C46] ring-2 ring-[#202C46]/18 shadow-md shadow-[#202C46]/10',
  2: 'bg-gradient-to-br from-[#E9E3F5] via-white to-[#DCD1F0] border-[#75649D] text-[#3F3161] ring-2 ring-[#75649D]/22 shadow-md shadow-[#75649D]/12',
  3: 'bg-gradient-to-br from-[#FAF1E4] via-white to-[#F4E3CA] border-[#B9843E] text-[#6B471A] ring-2 ring-[#B9843E]/22 shadow-md shadow-[#B9843E]/12',
  4: 'bg-gradient-to-br from-[#E4F3F2] via-white to-[#CEECEA] border-[#238783] text-[#145855] ring-2 ring-[#238783]/22 shadow-md shadow-[#238783]/12',
  5: 'bg-gradient-to-br from-[#FCEEE9] via-white to-[#F7DDD4] border-[#DF7D65] text-[#8F3B26] ring-2 ring-[#DF7D65]/25 shadow-md shadow-[#DF7D65]/15',
};

export const MoodSelectionCards: React.FC<MoodSelectionCardsProps> = ({
  selectedMood,
  onSelect,
  compact = false,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
      {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
        const def = MOOD_DEFINITIONS[lvl];
        const isSelected = selectedMood === lvl;
        return (
          <button
            key={lvl}
            type="button"
            onClick={() => onSelect(lvl)}
            aria-pressed={isSelected}
            className={`group relative rounded-2xl border p-3.5 flex flex-col items-center justify-center gap-2.5 text-center transition-all duration-150 ${
              compact ? 'min-h-[104px]' : 'min-h-[118px]'
            } ${
              isSelected
                ? `${CARD_SELECTED_STYLE[lvl]} -translate-y-1`
                : `${CARD_REST_GRADIENT[lvl]} hover:-translate-y-0.5 hover:shadow-sm`
            }`}
          >
            {/* Selected corner check badge */}
            {isSelected && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white shadow-xs"
                style={{ backgroundColor: def.accentHex }}
              >
                <Check className="w-3 h-3" strokeWidth={2.5} />
              </span>
            )}

            {/* Expressive Medallion */}
            <span
              className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 ${
                isSelected
                  ? 'bg-white shadow-sm ring-1 ring-[#202C46]/8'
                  : 'bg-white/85 border border-[#202C46]/8'
              }`}
              style={{ color: def.accentHex }}
            >
              <MoodGlyph level={lvl} size={24} />
            </span>

            <div>
              <span className="block text-xs font-semibold whitespace-nowrap tracking-tight">
                {def.shortLabel}
              </span>
              <span className="block font-mono text-[10px] opacity-75 tabular-nums mt-0.5">
                {lvl} / 5
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
