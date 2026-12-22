import { useCallback, useEffect, useState } from 'react';
import {
  Play,
  ChevronDown,
  ChevronUp,
  Snowflake,
  Sparkles,
  SunMedium,
  Music,
  Theater,
  Maximize2,
  ArrowUp,
  Menu,
  X,
} from 'lucide-react';
import { TheaterStage3D, type StageLightingPreset } from './scene/TheaterStage3D';
import { VideoShowPlayer } from './components/VideoShowPlayer';
import { CastShowcase } from './components/CastShowcase';
import { ConfettiBurst } from './components/ConfettiBurst';
import { FullscreenCurtain } from './components/FullscreenCurtain';
import { comedyAudio, type MusicTrackId } from './audio/comedyAudio';

const StageCurtainIcon = Theater;

export default function App() {
  const [curtainsOpen, setCurtainsOpen] = useState(true);
  const [penguinDancing, setPenguinDancing] = useState(true);
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [lightingPreset, setLightingPreset] = useState<StageLightingPreset>('festive');
  const [dockExpanded, setDockExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeTrack, setActiveTrack] = useState<MusicTrackId>('penguin');
  const [beatPulse, setBeatPulse] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);

  const [requestedSlideIndex, setRequestedSlideIndex] = useState<number | null>(null);
  const [requestedAutoPlayKey, setRequestedAutoPlayKey] = useState(0);
  const [cinemaModalOpen, setCinemaModalOpen] = useState(false);

  const triggerConfetti = useCallback(() => {
    setConfettiKey((k) => k + 1);
  }, []);

  const handleBeat = useCallback((beat: number) => {
    setBeatPulse(beat);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const launchVideoAt = useCallback(
    (slideIndex: number, openFullscreenModal = false) => {
      setCurtainsOpen(true);
      setPenguinDancing(true);
      setRequestedSlideIndex(slideIndex);
      setRequestedAutoPlayKey((k) => k + 1);
      if (openFullscreenModal) {
        setCinemaModalOpen(true);
      } else {
        scrollToSection('video');
      }
    },
    [],
  );

  const closeEverythingWithCurtain = useCallback(() => {
    comedyAudio.stop();
    setCurtainsOpen(false);
    setPenguinDancing(false);
    setCinemaModalOpen(false);
    setConfettiKey(0);
  }, []);

  const openCurtain = useCallback(() => {
    setCurtainsOpen(true);
    setPenguinDancing(true);
  }, []);

  const toggleCurtains = useCallback(() => {
    setCurtainsOpen((prev) => {
      if (prev) {
        comedyAudio.stop();
        setPenguinDancing(false);
        setCinemaModalOpen(false);
        setConfettiKey(0);
        return false;
      }
      setPenguinDancing(true);
      return true;
    });
  }, []);

  // Keyboard shortcuts: H toggles 3D dock, C opens/closes full stage curtain
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setDockExpanded((prev) => !prev);
      } else if (key === 'c') {
        toggleCurtains();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleCurtains]);

  return (
    <div className="min-h-screen bg-[#0e1017] text-[#f5f3ee] overflow-x-clip">
      {/* Celebratory Confetti Layer */}
      <ConfettiBurst burstKey={confettiKey} />

      {/* Top Navigation Bar (Responsive 3-zone contract + mobile menu drawer) */}
      <header className="sticky top-0 z-40 bg-[#0e1017]/95 border-b border-white/10">
        <div className="flex items-center justify-between gap-3 sm:gap-6 px-4 sm:px-8 py-3">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#stage"
            onClick={() => setMobileMenuOpen(false)}
            className="font-display font-black text-base sm:text-xl text-[#fce7a8] whitespace-nowrap shrink-0"
          >
            مسرح شباب جامعة
          </a>

          {/* Zone 2: Clean Typography Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#cbd2e0]">
            <a href="#stage" className="hover:text-[#fce7a8] transition-colors whitespace-nowrap shrink-0">
              المسرح
            </a>
            <a href="#video" className="hover:text-[#fce7a8] transition-colors whitespace-nowrap shrink-0">
              الفيديو
            </a>
            <a href="#cast" className="hover:text-[#fce7a8] transition-colors whitespace-nowrap shrink-0">
              الأبطال
            </a>
            <a href="#director" className="hover:text-[#fce7a8] transition-colors whitespace-nowrap shrink-0">
              المخرج
            </a>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                launchVideoAt(0, true);
              }}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-[#d9a441] px-3 sm:px-4 py-2 font-display font-bold text-xs sm:text-sm text-[#0e1017] hover:bg-[#e8b856] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-[#0e1017]" />
              <span>شغّل العرض</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="القائمة"
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-[#faf7f0] hover:bg-white/15 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden flex flex-col border-t border-white/10 bg-[#121622] px-4 py-2 text-sm font-medium text-[#cbd2e0]">
            {[
              { href: '#stage', label: 'المسرح' },
              { href: '#video', label: 'الفيديو' },
              { href: '#cast', label: 'الأبطال' },
              { href: '#director', label: 'المخرج' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-2 rounded-lg hover:bg-white/5 hover:text-[#fce7a8] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO SECTION: Full-Viewport 3D Christmas Theater Stage */}
      <section
        id="stage"
        className="relative w-full min-h-[calc(100svh-57px)] flex flex-col items-center justify-between pt-10 sm:pt-14 pb-3 overflow-hidden gap-6"
      >
        {/* Dedicated Three.js WebGL Stage Canvas Container (No backdrop-filter over WebGL!) */}
        <TheaterStage3D
          curtainsOpen={curtainsOpen}
          penguinDancing={penguinDancing}
          snowEnabled={snowEnabled}
          lightingPreset={lightingPreset}
          beatPulse={beatPulse}
        />

        {/* Soft top/bottom vignette scrims for guaranteed text readability without covering the 3D penguins & trees */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0c0f1a]/65 via-transparent to-[#0c0f1a]/80"
          aria-hidden="true"
        />

        {/* Center 3D Opener Headline */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center px-4 sm:px-5 max-w-4xl w-full pointer-events-auto">
          <p className="text-xs sm:text-lg font-bold text-[#fce7a8] mb-2 sm:mb-3 tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            ليلة العرض الكبير · مسرح شباب جامعة يقدم
          </p>

          <h1 className="font-display font-black text-3xl sm:text-6xl md:text-7xl leading-[1.18] text-3d-gold [text-wrap:balance]">
            مسرحية الكريسماس
          </h1>

          <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-[#eef1f6] max-w-xl leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            أضحك عرض مسرحي مع أبطالنا وطيور البطريق الراقصة · بإخراج الأستاذ باصون هاني
          </p>

          <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 w-full max-w-xs sm:max-w-none">
            <button
              type="button"
              onClick={() => {
                comedyAudio.playSleighBells();
                launchVideoAt(0, true);
              }}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#d9a441] px-6 sm:px-7 py-3 sm:py-3.5 font-display font-extrabold text-sm sm:text-base text-[#0e1017] shadow-[0_12px_32px_rgba(217,164,65,0.42)] hover:bg-[#e8b856] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-[#0e1017]" />
              <span>ابدأ الفيديو بالصوت</span>
            </button>
            <button
              type="button"
              onClick={closeEverythingWithCurtain}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d9a441]/60 bg-[#9e242f] px-5 sm:px-6 py-3 sm:py-3.5 font-display font-bold text-sm sm:text-base text-white shadow-[0_8px_24px_rgba(158,36,47,0.45)] hover:bg-[#b52c38] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <StageCurtainIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>اقفل ستارة المسرح</span>
            </button>
            <button
              type="button"
              onClick={() => {
                comedyAudio.playDuckHonk();
                triggerConfetti();
                scrollToSection('cast');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-[#0e1017]/80 px-5 sm:px-6 py-3 sm:py-3.5 font-display font-bold text-sm sm:text-base text-[#faf7f0] hover:bg-[#1a1f2e] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <span>شاهد أبطال العرض</span>
            </button>
          </div>
        </div>

        {/* Collapsible Bottom Control Dock (In-flow so it NEVER collides with Hero CTA buttons on mobile!) */}
        <div className="relative z-20 flex flex-col items-center w-full max-w-[min(920px,95vw)] px-2">
          <button
            type="button"
            onClick={() => setDockExpanded((v) => !v)}
            className={`inline-flex items-center gap-1.5 border border-white/15 bg-[#121622]/95 px-4 py-1.5 text-xs font-medium text-[#d9a441] hover:text-[#fce7a8] transition-colors cursor-pointer whitespace-nowrap ${
              dockExpanded ? 'rounded-t-lg border-b-0' : 'rounded-lg'
            }`}
          >
            {dockExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockExpanded ? 'إخفاء تحكم المسرح' : 'عرض تحكم المسرح'}</span>
          </button>

          {dockExpanded && (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#121622]/95 px-3 py-2.5 shadow-2xl w-full sm:w-auto">
            <button
              type="button"
              onClick={toggleCurtains}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                curtainsOpen ? 'bg-[#9e242f] text-white' : 'bg-white/10 text-[#d8dce6] hover:bg-white/20'
              }`}
            >
              <StageCurtainIcon className="w-3.5 h-3.5" />
              <span>{curtainsOpen ? 'قفل الستارة' : 'فتح الستارة'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPenguinDancing((d) => !d);
                comedyAudio.playDuckHonk();
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                penguinDancing ? 'bg-[#d9a441] text-[#0e1017] font-bold' : 'bg-white/10 text-[#d8dce6] hover:bg-white/20'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{penguinDancing ? 'البطريق بيرقص' : 'وقّف البطريق'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSnowEnabled((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                snowEnabled ? 'bg-[#1f5c43] text-white' : 'bg-white/10 text-[#d8dce6] hover:bg-white/20'
              }`}
            >
              <Snowflake className="w-3.5 h-3.5" />
              <span>ثلج المسرح</span>
            </button>

            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
              <SunMedium className="w-3.5 h-3.5 text-[#d9a441] mx-1 shrink-0" />
              {(
                [
                  { id: 'festive', label: 'احتفالي' },
                  { id: 'spotlight', label: 'سبوت' },
                  { id: 'comedy', label: 'كوميدي' },
                ] as { id: StageLightingPreset; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setLightingPreset(preset.id)}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    lightingPreset === preset.id
                      ? 'bg-white/20 text-white font-semibold'
                      : 'text-[#aeb5c6] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                triggerConfetti();
                comedyAudio.playApplause();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-[#fce7a8] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>كونفيتي</span>
            </button>
          </div>
          )}
        </div>
      </section>

      {/* EMBEDDED VIDEO PRESENTATION SECTION */}
      <section id="video" className="mx-auto max-w-6xl px-5 sm:px-8 pt-20 sm:pt-24 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-[#d9a441] mb-2">العرض المصوّر بالموسيقى</p>
            <h2 className="font-display font-black text-3xl sm:text-5xl text-[#faf7f0] [text-wrap:balance]">
              فيديو عرض صور الأبطال
            </h2>
          </div>
          <button
            type="button"
            onClick={() => launchVideoAt(0, true)}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-[#d9a441]/40 bg-[#151925] px-4 py-2 text-sm font-bold text-[#fce7a8] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-4 h-4" />
            <span>افتح العرض بملء الشاشة</span>
          </button>
        </div>

        <VideoShowPlayer
          activeTrack={activeTrack}
          onTrackChange={setActiveTrack}
          requestedSlideIndex={cinemaModalOpen ? null : requestedSlideIndex}
          requestedAutoPlayKey={cinemaModalOpen ? 0 : requestedAutoPlayKey}
          onCelebrate={triggerConfetti}
          onBeat={handleBeat}
          curtainsOpen={curtainsOpen}
          onToggleCurtains={toggleCurtains}
        />
      </section>

      {/* CAST LINEUP + DIRECTOR SPOTLIGHT */}
      <CastShowcase
        onSelectForVideo={(idx) => launchVideoAt(idx, true)}
        onCelebrate={triggerConfetti}
      />

      {/* Clean Minimal Footer */}
      <footer className="border-t border-white/10 bg-[#0b0d13] px-5 sm:px-8 py-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#aeb6c9]">
          <div className="text-center sm:text-right">
            <span className="font-display font-bold text-[#fce7a8]">مسرح شباب جامعة</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>مسرحية الكريسماس</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>إخراج باصون هاني</span>
          </div>
          <button
            type="button"
            onClick={() => scrollToSection('stage')}
            className="inline-flex items-center gap-1.5 text-[#d9a441] hover:text-[#fce7a8] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUp className="w-4 h-4" />
            <span>رجوع للمسرح 3D</span>
          </button>
        </div>
      </footer>

      {/* FULLSCREEN CINEMA MODAL FOR SHOW DAY */}
      {cinemaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-2 sm:p-6">
          <div className="w-full h-full max-w-6xl max-h-[95svh]">
            <VideoShowPlayer
              isModal
              activeTrack={activeTrack}
              onTrackChange={setActiveTrack}
              requestedSlideIndex={requestedSlideIndex}
              requestedAutoPlayKey={requestedAutoPlayKey}
              onCelebrate={triggerConfetti}
              onBeat={handleBeat}
              curtainsOpen={curtainsOpen}
              onToggleCurtains={toggleCurtains}
              onCloseFullscreen={() => setCinemaModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* FULLSCREEN MASTER CURTAIN — hides EVERYTHING and silences all audio when closed */}
      <FullscreenCurtain closed={!curtainsOpen} onOpen={openCurtain} />
    </div>
  );
}
