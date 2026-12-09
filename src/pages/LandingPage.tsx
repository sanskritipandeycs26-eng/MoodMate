import React, { useState } from 'react';
import { ArrowRight, Lock, Compass, CalendarDays, PenLine } from 'lucide-react';
import { GENERATED_IMAGES, MOOD_DEFINITIONS } from '../data/demoStore';
import { AppRoute, MoodLevel } from '../types/moodmate';
import { MoodGlyph } from '../components/MoodGlyph';
import { BrandMark } from '../components/AppShell';
import { EditorialCornerMotif } from '../components/WellnessIllustrations';

interface LandingPageProps {
  isAuthenticated: boolean;
  onStartJourney: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  onStartJourney,
  onNavigate,
}) => {
  const [previewMood, setPreviewMood] = useState<MoodLevel>(4);
  const [heroImgError, setHeroImgError] = useState(false);
  const [sculptureImgError, setSculptureImgError] = useState(false);
  const [sanctuaryImgError, setSanctuaryImgError] = useState(false);

  const selectedMoodDef = MOOD_DEFINITIONS[previewMood];

  return (
    <div className="min-h-screen bg-[#F8F5EF] text-[#202C46]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-[#202C46]/10 bg-[#F8F5EF]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#202C46] whitespace-nowrap shrink-0"
          >
            <BrandMark />
            <span>MoodMate</span>
          </a>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#556175]"
          >
            <a
              href="#capabilities"
              className="hover:text-[#202C46] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#reflection-scale"
              className="hover:text-[#202C46] transition-colors whitespace-nowrap shrink-0"
            >
              Mood Scale
            </a>
            <a
              href="#privacy"
              className="hover:text-[#202C46] transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </a>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'auth')}
              className="hover:text-[#202C46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Workspace' : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onStartJourney}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Start Your Journey'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="top"
        className="relative overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-14 lg:pt-16 lg:pb-20"
      >
        <EditorialCornerMotif
          variant="lavender"
          className="hidden lg:block absolute -left-16 top-6 w-64 h-64 opacity-50 pointer-events-none"
        />
        <div className="relative z-10 grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#238783] mb-4">
              Mood &amp; Wellness Journal for Students and Working Adults
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4.3vw,3.85rem)] font-bold leading-[1.06] tracking-tight text-[#202C46] text-balance">
              Make Space for How You Feel
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#4A566D] leading-relaxed max-w-xl">
              A quiet, structured daily check-in space to capture mood shifts, sort thoughts across study, work, and personal life, and notice weekly patterns without noise or social feeds.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartJourney}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#238783] hover:bg-[#1A6A67] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center gap-2 transition-all shadow-sm shadow-[#238783]/20 whitespace-nowrap shrink-0"
              >
                <span>Start Your Journey</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'auth')}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-white border border-[#202C46]/15 hover:bg-[#EFEAE0] text-[#202C46] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Sign In'}
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#202C46]/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#556175]">
              <span>Protected personal accounts</span>
              <span aria-hidden="true">·</span>
              <span>7-day pattern insights</span>
              <span aria-hidden="true">·</span>
              <span>JSON &amp; Markdown export</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] rounded-3xl overflow-hidden bg-[#EAE5DA] border border-[#202C46]/10 mm-card-shadow">
              {!heroImgError ? (
                <img
                  src={GENERATED_IMAGES.heroStillLife}
                  alt="Linen-bound journal beside a matte teal ceramic mug in morning sunlight"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#F8F5EF] via-[#E9E3F5] to-[#E4F3F2] text-center">
                  <PenLine className="w-10 h-10 text-[#238783] mb-3" />
                  <p className="font-display text-lg font-semibold text-[#202C46]">
                    Daily Reflection Space
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Capability Strip */}
        <div
          id="capabilities"
          className="mt-14 pt-10 border-t border-[#202C46]/12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
        >
          <div>
            <p className="font-mono text-xs text-[#238783] mb-2 tabular-nums">01.</p>
            <h2 className="font-display text-base font-semibold text-[#202C46]">
              Two-Minute Check-Ins
            </h2>
            <p className="mt-1.5 text-sm text-[#556175] leading-relaxed">
              Log your energy on a calm five-level scale and write freely without formatting clutter.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#75649D] mb-2 tabular-nums">02.</p>
            <h2 className="font-display text-base font-semibold text-[#202C46]">
              Life Context Tagging
            </h2>
            <p className="mt-1.5 text-sm text-[#556175] leading-relaxed">
              Link entries to Study, Exam, Work, Family, Friends, Health, or Relaxation to spot triggers.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#A34A34] mb-2 tabular-nums">03.</p>
            <h2 className="font-display text-base font-semibold text-[#202C46]">
              Seven-Day Pattern View
            </h2>
            <p className="mt-1.5 text-sm text-[#556175] leading-relaxed">
              See weekly mood averages, tag correlations, and concise reflections generated from your entries.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#202C46] mb-2 tabular-nums">04.</p>
            <h2 className="font-display text-base font-semibold text-[#202C46]">
              Private by Default
            </h2>
            <p className="mt-1.5 text-sm text-[#556175] leading-relaxed">
              Everything stays inside your browser storage with instant export and full deletion controls.
            </p>
          </div>
        </div>
      </section>

      {/* Editorial Bento Showcase + Interactive Mood Scale */}
      <section
        id="reflection-scale"
        className="border-t border-[#202C46]/10 bg-gradient-to-b from-[#EFEAE0]/70 to-[#E9E3F5]/35 py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#75649D] mb-2">
              Designed for Everyday Clarity
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#202C46] tracking-tight text-balance">
              Grounded emotional tracking without clinical coldness
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Large Bento Panel: Interactive Mood Scale */}
            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#202C46]/10 p-6 sm:p-8 flex flex-col justify-between mm-card-shadow">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <h3 className="font-display text-lg font-semibold text-[#202C46]">
                    Interactive Five-Level Mood Scale
                  </h3>
                  <span className="text-xs text-[#556175]">
                    Select a state to preview
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2 sm:gap-3">
                  {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
                    const def = MOOD_DEFINITIONS[lvl];
                    const active = previewMood === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setPreviewMood(lvl)}
                        aria-pressed={active}
                        className={`min-h-[86px] rounded-2xl border p-2.5 flex flex-col items-center justify-center gap-1.5 transition-all duration-150 ${
                          active
                            ? `${def.softBgClass} ${def.borderClass} ${def.textClass} ring-2 ring-[#202C46]/12 -translate-y-0.5`
                            : 'bg-[#F8F5EF] border-[#202C46]/10 text-[#556175] hover:border-[#202C46]/25 hover:-translate-y-0.5'
                        }`}
                      >
                        <MoodGlyph level={lvl} size={22} />
                        <span className="text-xs font-semibold whitespace-nowrap">
                          {def.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 pt-5 border-t border-[#202C46]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#556175] font-mono tabular-nums">
                      Level {selectedMoodDef.level} of 5
                    </p>
                    <p className="font-display text-xl font-semibold text-[#202C46] mt-0.5">
                      {selectedMoodDef.label}
                    </p>
                    <p className="text-sm text-[#4A566D] mt-1">
                      {selectedMoodDef.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartJourney}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    Try Check-in
                  </button>
                </div>
              </div>

              <div className="mt-8 rounded-2xl overflow-hidden border border-[#202C46]/10 aspect-[16/9] bg-[#EAE5DA]">
                {!sculptureImgError ? (
                  <img
                    src={GENERATED_IMAGES.geometricSculpture}
                    alt="Balanced ceramic and frosted glass sculptural forms in cream, lavender, navy, teal, and coral"
                    referrerPolicy="no-referrer"
                    onError={() => setSculptureImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-[#E9E3F5] via-[#F8F5EF] to-[#E4F3F2]">
                    <Compass className="w-8 h-8 text-[#75649D]" />
                  </div>
                )}
              </div>
            </div>

            {/* Right Bento Column: Sanctuary Image + Privacy Promise */}
            <div
              id="privacy"
              className="relative overflow-hidden lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#202C46] via-[#243354] to-[#1A4B52] text-white p-6 sm:p-8 flex flex-col justify-between mm-card-shadow"
            >
              <EditorialCornerMotif
                variant="teal"
                className="absolute -right-10 -bottom-10 w-44 h-44 opacity-35 pointer-events-none"
              />
              <div>
                <div className="rounded-2xl overflow-hidden aspect-[4/3] mb-6 bg-[#2D3C5E]">
                  {!sanctuaryImgError ? (
                    <img
                      src={GENERATED_IMAGES.readingSanctuary}
                      alt="Quiet sunlit study corner with oak desk and ceramic vessels"
                      referrerPolicy="no-referrer"
                      onError={() => setSanctuaryImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#2D3C5E]">
                      <Lock className="w-8 h-8 text-[#74CCC8]" />
                    </div>
                  )}
                </div>

                <p className="text-xs font-medium text-[#74CCC8] mb-2">
                  Privacy Architecture
                </p>
                <h3 className="font-display text-2xl font-bold tracking-tight text-balance">
                  Your thoughts stay in your own hands
                </h3>
                <p className="mt-3 text-sm text-[#D6DCE8] leading-relaxed">
                  MoodMate stores entries locally in your browser during this phase—no external servers, no feeds, and no algorithmic scoring. Export your complete journal to JSON or Markdown whenever you choose.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#74CCC8]">
                    <Lock className="w-4 h-4" />
                    <span>Zero Cloud Lock-In</span>
                  </div>
                  <p className="mt-1 text-xs text-[#BAC4D6]">
                    Full erase &amp; local reset anytime
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#E99A85]">
                    <CalendarDays className="w-4 h-4" />
                    <span>Weekly Rhythm</span>
                  </div>
                  <p className="mt-1 text-xs text-[#BAC4D6]">
                    Built for semesters &amp; work weeks
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Conversion & Footer */}
      <footer className="border-t border-[#202C46]/10 bg-[#F8F5EF] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-bold text-[#202C46]">
              MoodMate
            </p>
            <p className="text-xs text-[#556175] mt-1">
              Mood and Wellness Journal · Private daily reflection &amp; mood tracking
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'auth')}
              className="text-sm font-medium text-[#556175] hover:text-[#202C46] transition-colors"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onStartJourney}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Start Your Journey'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
