import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import './CinematicHero.css';

interface CinematicHeroProps {
  onStartOnboarding: () => void;
  onNavigate: (view: string) => void;
  onScrollToSection: (id: string) => void;
}

interface EditorialScene {
  id: string;
  eyebrow: string;
  headline: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

const EDITORIAL_SCENES: EditorialScene[] = [
  {
    id: 'business-growth',
    eyebrow: 'Business Growth',
    headline: 'Give your business a clearer direction.',
    description:
      'Understand your business priorities, identify opportunities, and build a more focused path towards growth.',
    imageSrc: '/hero/scene-1.jpg',
    imageAlt:
      'Architectural studio workspace with smoked oak planning table, open notebook, and structured strategy cards in natural daylight',
  },
  {
    id: 'ai-guidance',
    eyebrow: 'AI-Powered Guidance',
    headline: 'Turn complex business decisions into clear next steps.',
    description:
      'Get practical AI-powered insights and recommendations that help you understand what your business needs next.',
    imageSrc: '/hero/scene-2.jpg',
    imageAlt:
      'Executive desk with strategy analytics display, growth outlook charts, and printed performance reports in natural light',
  },
  {
    id: 'professional-talent',
    eyebrow: 'Professional Talent',
    headline: 'Connect with expertise that moves your business forward.',
    description:
      'Discover skilled professionals, explore relevant services, and find the right expertise for your business requirements.',
    imageSrc: '/hero/scene-3.jpg',
    imageAlt:
      'Specialists collaborating across a warm oak studio table over wireframe layouts, scale rulers, and material swatches',
  },
  {
    id: 'project-execution',
    eyebrow: 'Project Execution',
    headline: 'Bring your business plans to life with focused execution.',
    description:
      'Organise projects, collaborate with professionals, and keep track of your work and progress in one place.',
    imageSrc: '/hero/scene-4.jpg',
    imageAlt:
      'Organised studio workspace with numbered project binders, milestone schedule cards, and architectural notebook',
  },
];

// Full 5 seconds of readable display time after text animations settle
const READABLE_HOLD_MS = 5000;
const TEXT_EXIT_MS = 210;

type TextTransitionPhase = 'entering' | 'exiting' | 'preparing';

function getSceneAnimationSettleMs(scene: EditorialScene): number {
  const headlineChars = scene.headline.replace(/\s+/g, '').length;
  const descWords = scene.description.trim().split(/\s+/).length;
  const headlineEnd = 40 + Math.max(0, headlineChars - 1) * 10 + 380;
  const descEnd = 280 + Math.max(0, descWords - 1) * 15 + 360;
  return Math.max(headlineEnd, descEnd);
}

interface IndexedWord {
  word: string;
  chars: { char: string; index: number }[];
}

function buildHeadlineWords(headline: string): IndexedWord[] {
  let runningCharIdx = 0;
  return headline.split(' ').map((word) => {
    const chars = Array.from(word).map((char) => {
      const current = runningCharIdx;
      runningCharIdx += 1;
      return { char, index: current };
    });
    return { word, chars };
  });
}

export const CinematicHero: React.FC<CinematicHeroProps> = ({
  onStartOnboarding,
  onScrollToSection,
}) => {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [textIdx, setTextIdx] = useState(0);
  const [textPhase, setTextPhase] = useState<TextTransitionPhase>('entering');
  const [hasTransitionedOnce, setHasTransitionedOnce] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const exitTimeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const photoIdxRef = useRef(0);
  const heroRef = useRef<HTMLElement>(null);

  const clearScheduledTextTimers = useCallback(() => {
    if (exitTimeoutRef.current !== null) {
      window.clearTimeout(exitTimeoutRef.current);
      exitTimeoutRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const advanceToScene = useCallback(
    (nextIndex: number) => {
      clearScheduledTextTimers();
      photoIdxRef.current = nextIndex;
      setPhotoIdx(nextIndex);
      setHasTransitionedOnce(true);

      if (prefersReducedMotion) {
        setTextIdx(nextIndex);
        setTextPhase('entering');
        return;
      }

      // Clean exit before mounting incoming headline characters and paragraph words
      setTextPhase('exiting');
      exitTimeoutRef.current = window.setTimeout(() => {
        setTextIdx(nextIndex);
        setTextPhase('preparing');
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = window.requestAnimationFrame(() => {
            setTextPhase('entering');
          });
        });
      }, TEXT_EXIT_MS);
    },
    [clearScheduledTextTimers, prefersReducedMotion]
  );

  // Sync reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', onChange);
    return () => mediaQuery.removeEventListener('change', onChange);
  }, []);

  // Pause timers when tab is hidden; snap text/photo sync cleanly upon return
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      const hidden = document.hidden;
      setIsTabHidden(hidden);
      if (hidden) {
        clearScheduledTextTimers();
      } else {
        setTextIdx(photoIdxRef.current);
        setTextPhase('entering');
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [clearScheduledTextTimers]);

  // Preload all 4 hero photographs on mount
  useEffect(() => {
    EDITORIAL_SCENES.forEach((scene) => {
      const img = new Image();
      img.src = scene.imageSrc;
    });
  }, []);

  // Wait for scene text animation settle (when transitioning) + 5000ms full readable hold
  useEffect(() => {
    if (prefersReducedMotion || isTabHidden) return;
    const activeScene = EDITORIAL_SCENES[photoIdx];
    const transitionOverhead = hasTransitionedOnce
      ? TEXT_EXIT_MS + 35 + getSceneAnimationSettleMs(activeScene)
      : 0;
    const delayMs = READABLE_HOLD_MS + transitionOverhead;

    const timer = window.setTimeout(() => {
      const nextIdx = (photoIdx + 1) % EDITORIAL_SCENES.length;
      advanceToScene(nextIdx);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [photoIdx, hasTransitionedOnce, prefersReducedMotion, isTabHidden, advanceToScene]);

  useEffect(() => clearScheduledTextTimers, [clearScheduledTextTimers]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      advanceToScene((photoIdx + 1) % EDITORIAL_SCENES.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      advanceToScene((photoIdx - 1 + EDITORIAL_SCENES.length) % EDITORIAL_SCENES.length);
    }
  };

  const activeTextScene = EDITORIAL_SCENES[textIdx];

  const headlineWords = useMemo(
    () => buildHeadlineWords(activeTextScene.headline),
    [activeTextScene.headline]
  );

  const descriptionWords = useMemo(
    () => activeTextScene.description.split(' '),
    [activeTextScene.description]
  );

  return (
    <section
      ref={heroRef}
      id="hero"
      aria-roledescription="carousel"
      aria-label="AIZDIGI Platform Highlights"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative min-h-[max(520px,calc(100svh-4rem))] bg-brand-dark text-white flex items-center overflow-hidden outline-none border-b border-white/10"
    >
      {/* Left subtle tonal depth harmonizing navbar (#0C1733) and editorial canvas */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-full lg:w-[52%] pointer-events-none z-10 bg-[radial-gradient(ellipse_at_18%_28%,rgba(37,71,200,0.16),transparent_66%)]"
      />

      {/* Right-weighted editorial photograph stage */}
      <div
        className="absolute inset-0 lg:left-[38%] z-0 overflow-hidden pointer-events-none bg-brand-dark"
        aria-hidden="true"
      >
        {EDITORIAL_SCENES.map((scene, idx) => {
          const isActive = idx === photoIdx;
          return (
            <div
              key={scene.id}
              className={`aiz-hero-layer absolute inset-0 ${
                isActive ? 'aiz-hero-layer--active opacity-100 z-10' : 'opacity-0 z-0'
              }`}
            >
              <img
                src={scene.imageSrc}
                alt={scene.imageAlt}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                className="aiz-hero-img w-full h-full object-cover object-center sm:object-[60%_50%]"
              />
            </div>
          );
        })}

        <div className="hidden lg:block absolute inset-y-0 left-0 w-56 bg-gradient-to-r from-[#0C1733] via-[#0C1733]/85 to-transparent z-20" />
        <div className="lg:hidden absolute inset-0 bg-gradient-to-r from-[#0C1733]/96 via-[#0C1733]/84 to-[#0C1733]/48 z-20" />
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0C1733]/55 to-transparent z-20" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0C1733]/70 to-transparent z-20" />
      </div>

      {/* Left Editorial Content Column + Stable CTAs */}
      <div className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20 w-full">
        <div className="w-full max-w-xl lg:max-w-[500px] space-y-6">
          <div
            data-phase={textPhase}
            className="aiz-hero-text-group min-h-[248px] sm:min-h-[260px] lg:min-h-[280px] flex flex-col justify-start pt-2 space-y-4"
            aria-live="polite"
          >
            <div className="aiz-hero-eyebrow">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs border border-white/15 text-xs font-medium tracking-wide text-blue-200">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>{activeTextScene.eyebrow}</span>
              </span>
            </div>

            <h1
              aria-label={activeTextScene.headline}
              className="aiz-hero-headline text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-white tracking-tight leading-[1.13]"
            >
              <span aria-hidden="true">
                {headlineWords.map((wordObj, wIdx) => (
                  <React.Fragment key={`${activeTextScene.id}-w-${wIdx}`}>
                    <span className="aiz-hero-word-wrap">
                      {wordObj.chars.map(({ char, index }) => (
                        <span
                          key={`${activeTextScene.id}-c-${index}`}
                          className="aiz-hero-char"
                          style={{ '--char-i': index } as React.CSSProperties}
                        >
                          {char}
                        </span>
                      ))}
                    </span>
                    {wIdx < headlineWords.length - 1 ? ' ' : ''}
                  </React.Fragment>
                ))}
              </span>
            </h1>

            <p
              aria-label={activeTextScene.description}
              className="text-base sm:text-lg text-white/80 leading-relaxed max-w-md"
            >
              <span aria-hidden="true">
                {descriptionWords.map((word, wIdx) => (
                  <React.Fragment key={`${activeTextScene.id}-dw-${wIdx}`}>
                    <span
                      className="aiz-hero-word"
                      style={{ '--word-i': wIdx } as React.CSSProperties}
                    >
                      {word}
                    </span>
                    {wIdx < descriptionWords.length - 1 ? ' ' : ''}
                  </React.Fragment>
                ))}
              </span>
            </p>
          </div>

          {/* Stable, Fixed-Position CTA Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="px-6 py-3 rounded-lg bg-brand hover:bg-brand-hover active:bg-brand-active text-white text-sm font-semibold shadow-card transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-2 group"
            >
              <span>Get started free</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onScrollToSection('how-it-works')}
              className="px-5 py-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-medium border border-white/20 backdrop-blur-xs transition-all duration-150 active:scale-[0.98]"
            >
              See how it works
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
