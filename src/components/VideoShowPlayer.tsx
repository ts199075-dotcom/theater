import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Music,
  Bell,
  Laugh,
  Sparkles,
  Megaphone,
  PartyPopper,
  Film,
  Theater,
  X,
} from 'lucide-react';
import { FULL_SLIDESHOW, type CastMember } from '../data/cast';
import { comedyAudio, MUSIC_TRACKS, type MusicTrackId } from '../audio/comedyAudio';

interface VideoShowPlayerProps {
  activeTrack: MusicTrackId;
  onTrackChange: (track: MusicTrackId) => void;
  requestedSlideIndex: number | null;
  requestedAutoPlayKey: number;
  onCelebrate: () => void;
  onBeat: (beat: number) => void;
  curtainsOpen: boolean;
  onToggleCurtains: () => void;
  onCloseFullscreen?: () => void;
  isModal?: boolean;
}

type SpeedOption = { label: string; ms: number };

const SPEEDS: SpeedOption[] = [
  { label: 'بطيء', ms: 5800 },
  { label: 'عادي', ms: 4200 },
  { label: 'سريع', ms: 2800 },
];

// Slide 0 = Title Intro ("مسرح شباب جامعة يقدم مسرحية الكريسماس")
// Slides 1..9 = FULL_SLIDESHOW (Maryam .. Bassoun Hany)
const TOTAL_SLIDES = 1 + FULL_SLIDESHOW.length;

export function VideoShowPlayer({
  activeTrack,
  onTrackChange,
  requestedSlideIndex,
  requestedAutoPlayKey,
  onCelebrate,
  onBeat,
  curtainsOpen,
  onToggleCurtains,
  onCloseFullscreen,
  isModal = false,
}: VideoShowPlayerProps) {
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideProgress, setSlideProgress] = useState(0);
  const progressRef = useRef(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [beatBounce, setBeatBounce] = useState(false);
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});

  const slideDurationMs = SPEEDS[speedIdx].ms;

  const currentMember: CastMember | null =
    slideIndex === 0 ? null : FULL_SLIDESHOW[slideIndex - 1] ?? null;

  // Bind audio beat pulse to UI bounce and 3D stage penguins
  useEffect(() => {
    comedyAudio.setOnBeat((beat) => {
      onBeat(beat);
      setBeatBounce(true);
      window.setTimeout(() => setBeatBounce(false), 180);
    });
    return () => {
      comedyAudio.setOnBeat(null);
    };
  }, [onBeat]);

  useEffect(() => {
    comedyAudio.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    comedyAudio.setMuted(muted);
  }, [muted]);

  // Stop music on unmount if modal or page leaves
  useEffect(() => {
    return () => {
      comedyAudio.stop();
    };
  }, []);

  // When the stage curtain closes, immediately pause playback & stop all audio
  useEffect(() => {
    if (!curtainsOpen) {
      setIsPlaying(false);
      comedyAudio.stop();
    }
  }, [curtainsOpen]);

  // Respond to external jump requests (e.g. clicking a cast card or hero CTA)
  useEffect(() => {
    if (requestedAutoPlayKey === 0) return;
    const nextIdx =
      requestedSlideIndex !== null && requestedSlideIndex >= 0 && requestedSlideIndex < TOTAL_SLIDES
        ? requestedSlideIndex
        : 0;
    setSlideIndex(nextIdx);
    progressRef.current = 0;
    setSlideProgress(0);
    setHasStarted(true);
    setIsPlaying(true);
    comedyAudio.start(activeTrack);
    onCelebrate();
  }, [requestedAutoPlayKey, requestedSlideIndex, activeTrack, onCelebrate]);

  // Smooth slideshow timer
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      const nextProgress = progressRef.current + (dt / slideDurationMs) * 100;

      if (nextProgress >= 100) {
        progressRef.current = 0;
        setSlideProgress(0);
        setSlideIndex((prev) => {
          const next = (prev + 1) % TOTAL_SLIDES;
          // Extra confetti when reaching Director Bassoun Hany or looping back to start
          if (next === TOTAL_SLIDES - 1 || next === 0) {
            onCelebrate();
            if (next === TOTAL_SLIDES - 1) {
              comedyAudio.playApplause();
            }
          }
          return next;
        });
      } else {
        progressRef.current = nextProgress;
        setSlideProgress(nextProgress);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, slideIndex, slideDurationMs, onCelebrate]);

  // Fullscreen state listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setHasStarted(true);
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        comedyAudio.start(activeTrack);
      } else {
        comedyAudio.stop();
      }
      return next;
    });
  }, [activeTrack]);

  const handleStartShow = useCallback(() => {
    setHasStarted(true);
    setIsPlaying(true);
    setSlideIndex(0);
    progressRef.current = 0;
    setSlideProgress(0);
    comedyAudio.playSleighBells();
    comedyAudio.start(activeTrack);
    onCelebrate();
  }, [activeTrack, onCelebrate]);

  const handleNext = useCallback(() => {
    setSlideIndex((prev) => {
      const next = (prev + 1) % TOTAL_SLIDES;
      if (next === TOTAL_SLIDES - 1) {
        onCelebrate();
        comedyAudio.playApplause();
      }
      return next;
    });
    progressRef.current = 0;
    setSlideProgress(0);
  }, [onCelebrate]);

  const handlePrev = useCallback(() => {
    setSlideIndex((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
    progressRef.current = 0;
    setSlideProgress(0);
  }, []);

  const handleRestart = useCallback(() => {
    setSlideIndex(0);
    progressRef.current = 0;
    setSlideProgress(0);
    setHasStarted(true);
    setIsPlaying(true);
    comedyAudio.playSleighBells();
    comedyAudio.start(activeTrack);
    onCelebrate();
  }, [activeTrack, onCelebrate]);

  const handleTrackPick = useCallback(
    (id: MusicTrackId) => {
      onTrackChange(id);
      comedyAudio.setTrack(id);
      if (isPlaying) {
        comedyAudio.start(id);
      }
    },
    [isPlaying, onTrackChange],
  );

  const handleToggleFullscreen = useCallback(async () => {
    const el = playerContainerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside sandboxed iframes
    }
  }, []);

  // Keyboard shortcuts while player is focused/active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hasStarted && !isModal) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowLeft') {
        // RTL: left moves forward
        handleNext();
      } else if (e.code === 'ArrowRight') {
        handlePrev();
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      } else if (e.key === 'Escape' && isModal && onCloseFullscreen) {
        comedyAudio.stop();
        onCloseFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasStarted, isModal, handleTogglePlay, handleNext, handlePrev, handleToggleFullscreen, onCloseFullscreen]);

  // Overall video timeline percent
  const overallPercent =
    ((slideIndex + slideProgress / 100) / TOTAL_SLIDES) * 100;

  const handleScrub = (pct: number) => {
    const exact = (pct / 100) * TOTAL_SLIDES;
    const targetSlide = Math.min(TOTAL_SLIDES - 1, Math.floor(exact));
    const remainder = (exact - targetSlide) * 100;
    progressRef.current = remainder;
    setSlideIndex(targetSlide);
    setSlideProgress(remainder);
    setHasStarted(true);
  };

  return (
    <div
      ref={playerContainerRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-[#d9a441]/35 bg-[#0b0e16] shadow-2xl ${
        isModal ? 'max-h-[94svh] h-full flex flex-col justify-between overflow-y-auto' : ''
      }`}
    >
      {/* Top Cinema Bar */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 border-b border-white/10 bg-[#121622] px-3 sm:px-5 py-2.5 sm:py-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Film className="w-4 h-4 sm:w-5 sm:h-5 text-[#d9a441] shrink-0" />
          <span className="font-display font-bold text-xs sm:text-base text-[#faf7f0] truncate">
            فيديو مسرحية الكريسماس
          </span>
          <span className="hidden sm:inline text-xs text-[#b7bdcc]" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-xs text-[#d9a441] tabular-nums whitespace-nowrap">
            {slideIndex + 1} / {TOTAL_SLIDES}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleCurtains}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#9e242f] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b52c38] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Theater className="w-3.5 h-3.5" />
            <span>{curtainsOpen ? 'اقفل الستارة' : 'افتح الستارة'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center justify-center rounded-lg p-2 text-[#cbd2e0] hover:bg-white/10 hover:text-white transition-colors"
            title="ملء الشاشة"
            aria-label="ملء الشاشة"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
          {isModal && onCloseFullscreen && (
            <button
              type="button"
              onClick={() => {
                comedyAudio.stop();
                onCloseFullscreen();
              }}
              className="inline-flex items-center justify-center rounded-lg p-2 text-[#cbd2e0] hover:bg-[#9e242f] hover:text-white transition-colors"
              title="إغلاق العرض"
              aria-label="إغلاق العرض"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Animated Video Viewport */}
      <div
        className={`relative w-full overflow-hidden bg-gradient-to-b from-[#170f18] via-[#0e1322] to-[#0a0c13] select-none flex flex-col justify-center ${
          isModal
            ? 'flex-1 min-h-[290px] sm:min-h-[380px]'
            : 'min-h-[420px] sm:min-h-[460px] md:aspect-[16/9]'
        }`}
      >
        {/* Theatrical Sweeping Spotlight Cones */}
        <div
          className="anim-spotlight pointer-events-none absolute -top-24 left-1/4 h-[140%] w-64 bg-gradient-to-b from-[#d9a441]/25 via-[#d9a441]/6 to-transparent blur-2xl"
          aria-hidden="true"
        />
        <div
          className="anim-spotlight pointer-events-none absolute -top-24 right-1/4 h-[140%] w-64 bg-gradient-to-b from-[#9e242f]/25 via-[#9e242f]/5 to-transparent blur-2xl"
          style={{ animationDelay: '-4s' }}
          aria-hidden="true"
        />

        {/* Subtle top crimson stage valance inside video screen */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-r from-[#6c1520] via-[#9e242f] to-[#6c1520] border-b border-[#d9a441]/50 z-20"
          aria-hidden="true"
        />

        {/* Unstarted Poster State with Big Inviting Play Button */}
        {!hasStarted ? (
          <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 py-10 text-center">
            {/* Subtle fanned preview thumbnails behind the play CTA */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25">
              <div className="grid grid-cols-3 gap-3 max-w-2xl w-full px-6 rotate-[-2deg] scale-95">
                {FULL_SLIDESHOW.slice(0, 6).map((m) => (
                  <div key={m.id} className="aspect-[4/3] overflow-hidden rounded-lg border border-white/15">
                    <img
                      src={m.image}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                ))}
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e16] via-[#0b0e16]/75 to-[#0b0e16]/70" />
            </div>

            <div className="relative z-20 flex flex-col items-center gap-5 max-w-xl">
              <p className="text-sm font-medium text-[#d9a441] tracking-wide">
                مسرح شباب جامعة · عرض الصور المتحرك بالموسيقى
              </p>
              <h3 className="font-display font-black text-3xl sm:text-5xl leading-tight text-3d-gold [text-wrap:balance]">
                اضغط تشغيل لمفاجأة الكريسماس
              </h3>
              <p className="text-sm sm:text-base text-[#d8dce6] max-w-md leading-relaxed">
                عرض فيديو كامل لصور أبطال المسرحية مع موسيقى رقصة البطريق ومؤثرات مضحكة لايف يوم العرض
              </p>
              <button
                type="button"
                onClick={handleStartShow}
                className="group inline-flex items-center justify-center gap-2.5 sm:gap-3 rounded-xl bg-[#d9a441] px-5 sm:px-8 py-3.5 sm:py-4 font-display font-extrabold text-sm sm:text-lg text-[#0e1017] shadow-[0_10px_30px_rgba(217,164,65,0.4)] hover:bg-[#e8b856] active:scale-[0.98] transition-all cursor-pointer max-w-full"
              >
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-[#0e1017] shrink-0" />
                <span>تشغيل الفيديو برقصة البطريق</span>
              </button>
            </div>
          </div>
        ) : slideIndex === 0 ? (
          /* Slide 0: Grand 3D Opening Title inside the Video */
          <div
            key="intro-slide"
            className="anim-comic-in relative z-10 flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center"
          >
            <div
              className="transition-transform duration-150"
              style={{ transform: beatBounce ? 'scale(1.045) rotate(-0.8deg)' : 'scale(1)' }}
            >
              <p className="text-base sm:text-xl font-bold text-[#d9a441] mb-3">
                مسرح شباب جامعة يقدم
              </p>
              <h3 className="font-display font-black text-4xl sm:text-6xl md:text-7xl leading-tight text-3d-gold [text-wrap:balance]">
                مسرحية الكريسماس
              </h3>
              <p className="mt-5 text-lg sm:text-2xl font-bold text-[#eef1f6] max-w-xl mx-auto">
                مستعدين ...؟؟ يلا بينا
              </p>
            </div>
            <p className="mt-6 text-xs sm:text-sm text-[#c3cad9]">
              بإشراف وإخراج: <span className="text-[#fce7a8] font-bold">المخرج باصون هاني</span>
            </p>
          </div>
        ) : currentMember ? (
          /* Slides 1..9: Cast Member / Director Video Showcase */
          <div
            key={currentMember.id}
            className="relative z-10 flex h-full w-full flex-col md:flex-row items-center justify-center gap-4 sm:gap-6 px-4 sm:px-10 py-5 sm:py-6"
          >
            {/* Framed Photo with Ken Burns + Beat Bounce */}
            <div
              className="anim-comic-in relative flex-shrink-0 transition-transform duration-150 max-w-full"
              style={{
                transform: beatBounce
                  ? `scale(1.035) rotate(${slideIndex % 2 === 0 ? 1.2 : -1.2}deg)`
                  : 'scale(1)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  comedyAudio.playDuckHonk();
                  onCelebrate();
                }}
                title="اضغط للمفاجأة!"
                className={`group relative block overflow-hidden rounded-2xl border-2 bg-[#0c0f16] shadow-[0_22px_50px_rgba(0,0,0,0.65)] cursor-pointer mx-auto ${
                  currentMember.isDirector
                    ? 'border-[#d9a441] w-[min(64vw,220px)] sm:w-[270px] md:w-[300px] aspect-[3/4]'
                    : 'border-[#d9a441]/70 w-[min(84vw,340px)] sm:w-[400px] md:w-[430px] lg:w-[480px] aspect-[4/3]'
                }`}
              >
                {imgErrorIds[currentMember.id] ? (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#231926] to-[#121826] p-6 text-center">
                    <Sparkles className="w-10 h-10 text-[#d9a441] mb-2" />
                    <span className="font-display font-bold text-2xl text-white">{currentMember.name}</span>
                  </div>
                ) : (
                  <img
                    src={currentMember.image}
                    alt={currentMember.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgErrorIds((prev) => ({ ...prev, [currentMember.id]: true }))
                    }
                    className={`h-full w-full ${
                      currentMember.isPortrait ? 'object-cover object-top' : 'object-contain bg-[#0c0f16]'
                    } ${slideIndex % 2 === 0 ? 'anim-ken-burns-a' : 'anim-ken-burns-b'}`}
                  />
                )}
                {/* Subtle bottom scrim inside photo */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent" />
                <span className="pointer-events-none absolute bottom-2.5 right-3 text-xs font-medium text-[#fce7a8]">
                  اضغط للصوت المضحك
                </span>
              </button>
            </div>

            {/* Big Character Name & Funny Theater Caption */}
            <div className="anim-caption-pop flex flex-col items-center md:items-start text-center md:text-right max-w-md">
              {currentMember.badgeText ? (
                <span className="text-xs sm:text-sm font-medium text-[#d9a441] mb-2">
                  {currentMember.badgeText}
                </span>
              ) : null}
              <h3
                className={`font-display font-black leading-tight text-3d-gold [text-wrap:balance] ${
                  currentMember.isDirector ? 'text-3xl sm:text-5xl' : 'text-4xl sm:text-6xl'
                }`}
              >
                {currentMember.name}
              </h3>
              {currentMember.roleTitle ? (
                <p className="mt-1.5 sm:mt-2 text-sm sm:text-lg font-bold text-[#faf7f0]">
                  {currentMember.roleTitle}
                </p>
              ) : null}
              <p className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold text-[#eef1f6] leading-relaxed">
                {currentMember.funnyLine}
              </p>

              {/* Fun little beat-synced indicator bars (pure audio visualizer, no dots!) */}
              <div className="mt-5 flex items-end gap-1.5 h-6" aria-hidden="true">
                {[0.55, 0.9, 0.7, 1.0, 0.65, 0.85, 0.5].map((h, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-t transition-transform duration-150 origin-bottom"
                    style={{
                      height: '24px',
                      backgroundColor: currentMember.accentHex,
                      transform: isPlaying
                        ? `scaleY(${beatBounce ? Math.min(1, h + 0.25) : Math.max(0.28, h * 0.45)})`
                        : 'scaleY(0.2)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Click-overlay prev/next quick arrows */}
        {hasStarted && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="الصورة السابقة"
              className="absolute right-1.5 sm:right-3 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center rounded-full bg-black/65 border border-white/15 p-2 sm:p-2.5 text-white hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="الصورة التالية"
              className="absolute left-1.5 sm:left-3 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center rounded-full bg-black/65 border border-white/15 p-2 sm:p-2.5 text-white hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </>
        )}
      </div>

      {/* Video Player Controls Bar */}
      <div className="border-t border-white/10 bg-[#121622] px-3 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4 shrink-0">
        {/* Progress Scrubber + Chapter Markers */}
        <div className="space-y-2">
          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={100}
              step={0.2}
              value={overallPercent}
              onChange={(e) => handleScrub(Number(e.target.value))}
              aria-label="شريط تقدم الفيديو"
              className="stage-slider w-full cursor-pointer"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setSlideIndex(0);
                progressRef.current = 0;
                setSlideProgress(0);
                setHasStarted(true);
              }}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                slideIndex === 0
                  ? 'bg-[#d9a441] text-[#0e1017] font-bold'
                  : 'bg-white/5 text-[#cbd2e0] hover:bg-white/15'
              }`}
            >
              المقدمة
            </button>
            {FULL_SLIDESHOW.map((m, idx) => {
              const target = idx + 1;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSlideIndex(target);
                    progressRef.current = 0;
                    setSlideProgress(0);
                    setHasStarted(true);
                  }}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    slideIndex === target
                      ? 'bg-[#d9a441] text-[#0e1017] font-bold'
                      : 'bg-white/5 text-[#cbd2e0] hover:bg-white/15'
                  }`}
                >
                  {m.isDirector ? 'باصون هاني' : m.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transport + Music + Volume Row */}
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 rounded-lg bg-[#d9a441] px-4 py-2 font-display font-bold text-sm text-[#0e1017] hover:bg-[#e8b856] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-[#0e1017]" /> : <Play className="w-4 h-4 fill-[#0e1017]" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center justify-center rounded-lg bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors cursor-pointer min-h-[40px] min-w-[40px]"
              title="السابق"
              aria-label="السابق"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center rounded-lg bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors cursor-pointer min-h-[40px] min-w-[40px]"
              title="التالي"
              aria-label="التالي"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center justify-center rounded-lg bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors cursor-pointer min-h-[40px] min-w-[40px]"
              title="إعادة من الأول"
              aria-label="إعادة من الأول"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Speed selector */}
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
              {SPEEDS.map((sp, i) => (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => setSpeedIdx(i)}
                  className={`px-2 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    speedIdx === i
                      ? 'bg-white/20 text-white font-semibold'
                      : 'text-[#aeb5c6] hover:text-white'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-between lg:justify-end gap-3">
            {/* Music Track Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-1 rounded-lg bg-white/5 p-1 max-w-full">
              <Music className="w-4 h-4 text-[#d9a441] mx-1 shrink-0" />
              {MUSIC_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTrackPick(t.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTrack === t.id
                      ? 'bg-[#9e242f] text-white font-semibold'
                      : 'text-[#c3cad9] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="inline-flex items-center justify-center rounded-lg bg-white/10 p-2 text-white hover:bg-white/20 transition-colors cursor-pointer min-h-[38px] min-w-[38px]"
                aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="مستوى الصوت"
                className="stage-slider w-20 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Live Comedy SFX Soundboard Strip for Show Day */}
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          <span className="text-xs text-[#a7aec0] ml-1 whitespace-nowrap">مؤثرات لايف يوم العرض:</span>
          <button
            type="button"
            onClick={() => {
              comedyAudio.playApplause();
              onCelebrate();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-1.5 text-xs text-[#f5f3ee] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
          >
            <PartyPopper className="w-3.5 h-3.5" />
            <span>تصفيق الجمهور</span>
          </button>
          <button
            type="button"
            onClick={() => comedyAudio.playDuckHonk()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-1.5 text-xs text-[#f5f3ee] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Laugh className="w-3.5 h-3.5" />
            <span>صوت البطريق</span>
          </button>
          <button
            type="button"
            onClick={() => comedyAudio.playBaDumTss()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-1.5 text-xs text-[#f5f3ee] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>ضربة كوميديا</span>
          </button>
          <button
            type="button"
            onClick={() => comedyAudio.playSlideWhistle()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-1.5 text-xs text-[#f5f3ee] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>صفارة مضحكة</span>
          </button>
          <button
            type="button"
            onClick={() => comedyAudio.playSleighBells()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-1.5 text-xs text-[#f5f3ee] hover:bg-[#d9a441] hover:text-[#0e1017] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>أجراس الكريسماس</span>
          </button>
        </div>
      </div>
    </div>
  );
}
