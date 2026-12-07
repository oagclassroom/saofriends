import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Maximize2,
  Megaphone,
  Minimize2,
  Pause,
  Play,
  Repeat,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_APP_SETTINGS } from '../data/mockData';
import {
  saveAppSettings,
  subscribeQueue,
  subscribeSettings,
  subscribeUnits,
} from '../services/dataService';
import { AppSettings, QueueEntry, UnitInfo } from '../types/sao';

const HR_MASCOT_URL = '/assets/aistudio/Gemini_Generated_Image_giaz6igiaz6igiaz_a73a7637.png';

function playQueueChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 659.25, start: 0, duration: 0.28 },
      { freq: 880.0, start: 0.22, duration: 0.5 },
    ];

    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // Ignore autoplay restriction
  }
}

/**
 * Dynamically fits text onto ONE crisp single horizontal line inside its container,
 * ensuring long Thai full names or position titles never wrap onto two lines while
 * shorter names scale up generously for distant TV legibility.
 */
interface AutoFitSingleLineProps {
  text: string;
  minPx: number;
  maxPx: number;
  className?: string;
}

const AutoFitSingleLine: React.FC<AutoFitSingleLineProps> = ({
  text,
  minPx,
  maxPx,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [fontSize, setFontSize] = useState<number>(maxPx);

  const fitText = useCallback(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    const availableWidth = container.clientWidth;
    if (availableWidth <= 0) return;

    // Binary search for the largest font size that fits cleanly in one line
    let low = minPx;
    let high = maxPx;
    let best = minPx;

    for (let step = 0; step < 9; step += 1) {
      const mid = (low + high) / 2;
      textEl.style.fontSize = `${mid}px`;
      if (textEl.scrollWidth <= availableWidth - 2) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    const finalPx = Math.max(minPx, Math.floor(best));
    textEl.style.fontSize = `${finalPx}px`;
    setFontSize(finalPx);
  }, [minPx, maxPx]);

  useLayoutEffect(() => {
    fitText();
  }, [text, fitText]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => {
      fitText();
    });
    ro.observe(container);

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitText();
      });
    }

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [fitText]);

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <span
        ref={textRef}
        style={{ fontSize: `${fontSize}px` }}
        className={`inline-block whitespace-nowrap leading-[1.18] ${className}`}
      >
        {text}
      </span>
    </div>
  );
};

/**
 * Subtle procedural ambient graphics & celebratory gold sparkle burst canvas
 * rendered behind the TV stage.
 */
interface AmbientOrb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  hue: 'gold' | 'sky';
  alpha: number;
  phase: number;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const TvAmbientCanvas: React.FC<{ burstTrigger: number; isLoop: boolean }> = ({
  burstTrigger,
  isLoop,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparklesRef = useRef<SparkleParticle[]>([]);
  const isLoopRef = useRef(isLoop);
  isLoopRef.current = isLoop;

  // Spawn celebratory gold & sky sparkles whenever a new queue is spotlighted
  useEffect(() => {
    if (burstTrigger <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const originX = w * 0.36;
    const originY = h * 0.38;

    const count = isLoopRef.current ? 18 : 34;
    const palette = ['#fbbf24', '#fde68a', '#38bdf8', '#ffffff'];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.4 + Math.random() * 4.2;
      sparklesRef.current.push({
        x: originX + (Math.random() - 0.5) * 160,
        y: originY + (Math.random() - 0.5) * 70,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 1.8 + Math.random() * 3.4,
        life: 0,
        maxLife: 48 + Math.random() * 40,
        color: palette[i % palette.length],
      });
    }
  }, [burstTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const orbs: AmbientOrb[] = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 36 + Math.random() * 110,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.12 - Math.random() * 0.22,
      hue: i % 3 === 0 ? 'gold' : 'sky',
      alpha: 0.03 + Math.random() * 0.055,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;

    const drawFrame = () => {
      tick += 0.014;
      ctx.clearRect(0, 0, width, height);

      // Subtle diagonal architectural light sweep
      const beamGrad = ctx.createLinearGradient(0, 0, width * 0.75, height);
      beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
      beamGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.035)');
      beamGrad.addColorStop(1, 'rgba(7, 21, 38, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft drifting bokeh orbs
      for (const orb of orbs) {
        if (!prefersReduced) {
          orb.x += orb.vx + Math.sin(tick + orb.phase) * 0.14;
          orb.y += orb.vy;
          if (orb.y < -orb.r) {
            orb.y = height + orb.r;
            orb.x = Math.random() * width;
          }
          if (orb.x < -orb.r) orb.x = width + orb.r;
          if (orb.x > width + orb.r) orb.x = -orb.r;
        }

        const pulseAlpha = orb.alpha * (0.78 + 0.22 * Math.sin(tick * 1.4 + orb.phase));
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        if (orb.hue === 'gold') {
          g.addColorStop(0, `rgba(251, 191, 36, ${pulseAlpha})`);
          g.addColorStop(1, 'rgba(251, 191, 36, 0)');
        } else {
          g.addColorStop(0, `rgba(56, 189, 248, ${pulseAlpha})`);
          g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Celebratory gold sparkles on queue change
      if (!prefersReduced && sparklesRef.current.length > 0) {
        const alive: SparkleParticle[] = [];
        for (const p of sparklesRef.current) {
          p.life += 1;
          if (p.life >= p.maxLife) continue;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 + 0.04;

          const progress = p.life / p.maxLife;
          const opacity = Math.sin(progress * Math.PI);
          ctx.save();
          ctx.globalAlpha = Math.max(0, opacity * 0.85);
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          // 4-point star sparkle
          const s = p.size * (1 - progress * 0.35);
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.8);
          ctx.quadraticCurveTo(0, 0, s * 1.8, 0);
          ctx.quadraticCurveTo(0, 0, 0, s * 1.8);
          ctx.quadraticCurveTo(0, 0, -s * 1.8, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s * 1.8);
          ctx.fill();
          ctx.restore();
          alive.push(p);
        }
        sparklesRef.current = alive;
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
};

export const TvQueuePage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [units, setUnits] = useState<UnitInfo[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    DEFAULT_APP_SETTINGS.enableTvSoundByDefault
  );
  const [highlightCall, setHighlightCall] = useState<boolean>(false);
  const [burstTrigger, setBurstTrigger] = useState<number>(0);
  const [now, setNow] = useState<Date>(() => new Date());

  // Fullscreen / Presentation Theater Mode (supports both native Web Fullscreen API and iframe fallback)
  const [isFullscreenView, setIsFullscreenView] = useState<boolean>(false);
  const [showFloatingControls, setShowFloatingControls] = useState<boolean>(true);
  const hideControlsTimerRef = useRef<number | null>(null);

  // Auto-Loop Showcase state
  const [displayMode, setDisplayMode] = useState<'live' | 'loop'>('live');
  const [loopIndex, setLoopIndex] = useState(0);
  const [loopPaused, setLoopPaused] = useState(false);
  const [loopSeconds, setLoopSeconds] = useState<3 | 5 | 8>(5);
  const [loopTick, setLoopTick] = useState(0);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const displayModeRef = useRef(displayMode);
  displayModeRef.current = displayMode;
  const soundTouchedRef = useRef(false);
  const hasLoadedQueueRef = useRef(false);
  const lastCalledSigRef = useRef<string>('');
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const triggerCallAttention = useCallback(() => {
    setHighlightCall(true);
    setBurstTrigger((n) => n + 1);
    if (soundEnabledRef.current && displayModeRef.current === 'live') {
      playQueueChime();
    }
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => setHighlightCall(false), 3200);
  }, []);

  // Fullscreen Toggle (Native Fullscreen API + Presentation fallback)
  const enterFullscreen = useCallback(() => {
    setIsFullscreenView(true);
    setShowFloatingControls(true);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {
          // Sandboxed iframe fallback stays cleanly in presentation fullscreen mode
        });
      }
    } catch {
      // Fallback already active
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreenView(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreenView) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreenView, enterFullscreen, exitFullscreen]);

  // Sync native browser fullscreen exit (e.g., pressing browser Esc) + F/Esc keyboard shortcuts
  useEffect(() => {
    const handleNativeFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreenView(false);
      } else {
        setIsFullscreenView(true);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'Escape' && isFullscreenView) {
        exitFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', handleNativeFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleNativeFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toggleFullscreen, exitFullscreen, isFullscreenView]);

  // Auto-fade floating controls softly when idle in fullscreen mode (reappear on mouse/touch)
  useEffect(() => {
    if (!isFullscreenView) {
      setShowFloatingControls(true);
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
      return;
    }

    const revealTemporarily = () => {
      setShowFloatingControls(true);
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
      hideControlsTimerRef.current = window.setTimeout(() => {
        setShowFloatingControls(false);
      }, 3600);
    };

    revealTemporarily();
    window.addEventListener('mousemove', revealTemporarily);
    window.addEventListener('touchstart', revealTemporarily);
    return () => {
      window.removeEventListener('mousemove', revealTemporarily);
      window.removeEventListener('touchstart', revealTemporarily);
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, [isFullscreenView]);

  // Real-time Cross-Device Subscriptions via Firestore
  useEffect(() => {
    const unsubSettings = subscribeSettings((fresh) => {
      setSettings(fresh);
      setDisplayMode(fresh.tvDisplayMode || 'live');
      if (!soundTouchedRef.current) {
        setSoundEnabled(fresh.enableTvSoundByDefault);
      }
    });

    const unsubUnits = subscribeUnits(setUnits);

    const unsubQueue = subscribeQueue((freshQueue) => {
      setQueue(freshQueue);
      const calling = freshQueue.find((item) => item.status === 'calling') || null;
      const sig = calling
        ? `${calling.id}:${calling.calledAt || ''}:${calling.recallCount || 0}`
        : '';

      if (!hasLoadedQueueRef.current) {
        lastCalledSigRef.current = sig;
        hasLoadedQueueRef.current = true;
        return;
      }

      if (sig && sig !== lastCalledSigRef.current) {
        lastCalledSigRef.current = sig;
        triggerCallAttention();
      } else if (!sig) {
        lastCalledSigRef.current = '';
      }
    });

    return () => {
      unsubSettings();
      unsubUnits();
      unsubQueue();
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, [triggerCallAttention]);

  // Keep loop index in bounds when queue size changes
  useEffect(() => {
    if (queue.length === 0) {
      setLoopIndex(0);
    } else if (loopIndex >= queue.length) {
      setLoopIndex(0);
    }
  }, [queue.length, loopIndex]);

  // Auto-Loop Timer with smooth 100ms progress bar tick
  useEffect(() => {
    if (displayMode !== 'loop' || loopPaused || queue.length <= 1) {
      setLoopTick(0);
      return;
    }

    const totalTicks = loopSeconds * 10;
    const interval = window.setInterval(() => {
      setLoopTick((prev) => {
        if (prev + 1 >= totalTicks) {
          setLoopIndex((idx) => (idx + 1) % queue.length);
          setBurstTrigger((n) => n + 1);
          return 0;
        }
        return prev + 1;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [displayMode, loopPaused, loopSeconds, queue.length]);

  const handleSwitchMode = (nextMode: 'live' | 'loop') => {
    setDisplayMode(nextMode);
    setLoopTick(0);
    if (nextMode === 'loop') {
      setLoopPaused(false);
    }
    void saveAppSettings({ ...settings, tvDisplayMode: nextMode }).catch(() => {});
  };

  const currentQueue = useMemo(
    () => queue.find((item) => item.status === 'calling') || null,
    [queue]
  );

  const waitingQueues = useMemo(
    () => queue.filter((item) => item.status === 'waiting'),
    [queue]
  );

  const completedCount = useMemo(
    () => queue.filter((item) => item.status === 'completed').length,
    [queue]
  );

  const unitMap = useMemo(() => {
    const map = new Map<string, UnitInfo>();
    units.forEach((u) => map.set(u.id, u));
    return map;
  }, [units]);

  const spotlightEntry: QueueEntry | null =
    displayMode === 'loop'
      ? queue[loopIndex % Math.max(queue.length, 1)] || null
      : currentQueue;

  const spotlightUnit = spotlightEntry ? unitMap.get(spotlightEntry.unitId) || null : null;

  const loopProgressPct =
    displayMode === 'loop' && queue.length > 1
      ? Math.min(100, Math.round((loopTick / (loopSeconds * 10)) * 100))
      : 0;

  const thaiDate = now.toLocaleDateString('th-TH', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const thaiTime = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const isLoop = displayMode === 'loop';

  return (
    <div
      className={`w-full bg-[#061322] text-white flex flex-col justify-between overflow-x-hidden relative ${
        isFullscreenView ? 'h-screen overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Procedural Ambient Bokeh & Gold Sparkle Canvas */}
      <TvAmbientCanvas burstTrigger={burstTrigger} isLoop={isLoop} />

      {/* Decorative Subtle Grid Pattern Overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(186, 230, 253, 0.8) 1px, transparent 0)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Standard High-Contrast Top Bar (Hidden in Fullscreen Theater Mode) */}
      {!isFullscreenView && (
        <header className="relative z-10 px-5 lg:px-9 py-3.5 border-b border-white/15 bg-[#0b1f38]/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-white p-1 border-2 border-amber-300/80 flex items-center justify-center shrink-0 overflow-hidden shadow-md">
              <img
                src={HR_MASCOT_URL}
                alt="มาสคอต สบท. สตง."
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg lg:text-2xl font-bold tracking-tight text-white truncate">
                {settings.appName} — รายชื่อผู้บรรจุใหม่และสังกัด
              </h1>
              <p className="text-xs lg:text-sm text-sky-200/80 truncate">
                {settings.organizationCredit}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:gap-3.5">
            {/* Mode Switcher */}
            <div className="inline-flex rounded-xl bg-[#071526] p-1 border border-white/15">
              <button
                type="button"
                onClick={() => handleSwitchMode('live')}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  !isLoop
                    ? 'bg-[#2878c2] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Megaphone className="w-4 h-4" />
                <span>เรียกคิวสด</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('loop')}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isLoop
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Repeat className="w-4 h-4" />
                <span>วนรายชื่ออัตโนมัติ</span>
              </button>
            </div>

            {!isLoop && (
              <button
                type="button"
                onClick={() => {
                  soundTouchedRef.current = true;
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playQueueChime();
                }}
                className={`min-h-[42px] px-3 py-1.5 rounded-xl border text-xs lg:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  soundEnabled
                    ? 'bg-[#2878c2]/25 border-[#56a8f5]/50 text-white hover:bg-[#2878c2]/40'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-amber-300" />
                    <span>เสียง: เปิด</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-400" />
                    <span>เสียง: ปิด</span>
                  </>
                )}
              </button>
            )}

            {/* Fullscreen Button */}
            <button
              type="button"
              onClick={enterFullscreen}
              title="แสดงผลเต็มจอ (กดปุ่ม F)"
              className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-amber-300/45 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>เต็มจอ</span>
            </button>

            <div className="text-right pl-1 hidden sm:block">
              <div className="text-[11px] lg:text-xs text-slate-300">{thaiDate}</div>
              <div className="text-xl lg:text-2xl font-mono font-bold text-amber-300 tabular-nums tracking-wide">
                {thaiTime} น.
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Floating Compact Controls Overlay in Fullscreen Mode */}
      {isFullscreenView && (
        <div
          className={`fixed top-3.5 right-4 z-30 flex items-center gap-2 rounded-2xl bg-[#071526]/85 backdrop-blur-md border border-white/15 px-3 py-2 shadow-xl transition-opacity duration-300 ${
            showFloatingControls
              ? 'opacity-100'
              : 'opacity-0 hover:opacity-100 focus-within:opacity-100'
          }`}
        >
          <span className="text-sm font-mono font-bold text-amber-300 tabular-nums pr-2 border-r border-white/15">
            {thaiTime} น.
          </span>

          <button
            type="button"
            onClick={() => handleSwitchMode(isLoop ? 'live' : 'loop')}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {isLoop ? (
              <>
                <Megaphone className="w-3.5 h-3.5 text-sky-300" />
                <span>สลับเรียกคิวสด</span>
              </>
            ) : (
              <>
                <Repeat className="w-3.5 h-3.5 text-amber-300" />
                <span>สลับวนรายชื่อ</span>
              </>
            )}
          </button>

          {!isLoop && (
            <button
              type="button"
              onClick={() => {
                soundTouchedRef.current = true;
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playQueueChime();
              }}
              aria-label={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
              className="min-h-[34px] min-w-[34px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-amber-300"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={exitFullscreen}
            title="ออกจากโหมดเต็มจอ (Esc)"
            className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>ออกจากเต็มจอ</span>
          </button>
        </div>
      )}

      {/* Main 16:9 Stage — Pure Focus on WHO is Assigned WHERE */}
      <main
        className={`relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-0 ${
          isFullscreenView ? 'p-4 lg:p-6 gap-5' : 'p-5 lg:p-8 gap-6'
        }`}
      >
        {/* Left Spotlight Panel */}
        <section
          className={`lg:col-span-8 rounded-3xl border-2 flex flex-col justify-between transition-all duration-300 relative overflow-hidden backdrop-blur-md ${
            isFullscreenView ? 'p-6 lg:p-9' : 'p-6 lg:p-8'
          } ${
            isLoop
              ? 'bg-[#0e2440]/92 border-amber-400/65 shadow-[0_0_45px_rgba(251,191,36,0.12)]'
              : highlightCall
              ? 'bg-[#123359]/95 border-amber-400 shadow-[0_0_60px_rgba(251,191,36,0.32)]'
              : 'bg-[#0d223b]/90 border-white/15'
          }`}
        >
          {/* Animated Auto-Loop Countdown Bar */}
          {isLoop && queue.length > 1 && (
            <div className="absolute top-0 inset-x-0 h-1.5 bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-amber-300 via-amber-400 to-sky-300 transition-all duration-100 ease-linear"
                style={{ width: `${loopProgressPct}%` }}
              />
            </div>
          )}

          {/* Subtle Decorative Top Corner Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl"
          />

          {/* Compact Panel Header — Queue Number is neatly tucked here */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <div
                className={`text-base lg:text-lg font-bold tracking-wide flex items-center gap-2 ${
                  isLoop ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      isLoop ? 'bg-amber-300' : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                      isLoop ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                </span>
                {isLoop ? (
                  <>
                    <Repeat className="w-5 h-5" />
                    <span>แสดงรายชื่อและสังกัด (วนอัตโนมัติ)</span>
                  </>
                ) : (
                  <>
                    <Megaphone className="w-5 h-5" />
                    <span>กำลังเรียกรายงานตัว</span>
                  </>
                )}
              </div>

              {/* Compact Tucked-Away Queue Number Badge */}
              {spotlightEntry && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400/18 border border-amber-300/45 text-amber-200 font-mono font-bold text-xs lg:text-sm tabular-nums">
                  <span className="text-amber-300/80 font-sans font-semibold">คิว</span>
                  <span className="text-amber-200 tracking-wide">
                    {spotlightEntry.queueNumber}
                  </span>
                </span>
              )}

              {spotlightEntry && !isLoop && spotlightEntry.recallCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold text-amber-950 bg-amber-300">
                  เรียกซ้ำครั้งที่ {spotlightEntry.recallCount}
                </span>
              )}
            </div>

            {isLoop && queue.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-sm font-bold text-amber-200 tabular-nums mr-1">
                  {(loopIndex % queue.length) + 1} / {queue.length}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setLoopTick(0);
                    setLoopIndex((i) => (i - 1 + queue.length) % queue.length);
                    setBurstTrigger((n) => n + 1);
                  }}
                  aria-label="รายชื่อก่อนหน้า"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoopPaused((p) => !p)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1"
                >
                  {loopPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 text-emerald-300" />
                      <span>เล่นต่อ</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 text-amber-300" />
                      <span>พัก</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoopTick(0);
                    setLoopIndex((i) => (i + 1) % queue.length);
                    setBurstTrigger((n) => n + 1);
                  }}
                  aria-label="รายชื่อถัดไป"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="inline-flex rounded-lg bg-[#071526] p-0.5 border border-white/15 ml-1">
                  {([3, 5, 8] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setLoopSeconds(sec);
                        setLoopTick(0);
                      }}
                      className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold transition-colors ${
                        loopSeconds === sec
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {sec}วิ
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              spotlightEntry?.calledAt && (
                <div className="flex items-center gap-1.5 text-sm lg:text-base font-mono text-slate-300 tabular-nums shrink-0">
                  <Clock className="w-4 h-4 text-sky-300" />
                  <span>เรียกเมื่อ {spotlightEntry.calledAt} น.</span>
                </div>
              )
            )}
          </div>

          {/* Center Stage — Full-Width Single-Line Name + Dedicated Second-Line Position + Unit Showcase */}
          <div className="relative z-10 my-auto py-5 lg:py-7">
            <AnimatePresence mode="wait">
              {spotlightEntry ? (
                <motion.div
                  key={`${spotlightEntry.id}-${spotlightEntry.recallCount || 0}`}
                  initial={{ opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.985 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6 lg:space-y-8"
                >
                  {/* Candidate Identity Block (100% Width — Zero Crowding!) */}
                  <div className="space-y-2.5">
                    <div className="inline-flex items-center gap-2 text-xs lg:text-sm font-semibold tracking-wider text-sky-300/90">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>ข้าราชการบรรจุใหม่ สำนักงานการตรวจเงินแผ่นดิน</span>
                    </div>

                    {/* LINE 1: Full Name strictly on ONE responsive auto-fit line */}
                    <AutoFitSingleLine
                      text={spotlightEntry.fullName}
                      minPx={24}
                      maxPx={isFullscreenView ? 92 : 76}
                      className="font-bold text-white tracking-tight drop-shadow-[0_2px_16px_rgba(56,189,248,0.22)]"
                    />

                    {/* LINE 2: Position strictly on its OWN dedicated second line */}
                    {spotlightEntry.positionTitle && (
                      <AutoFitSingleLine
                        text={`ตำแหน่ง ${spotlightEntry.positionTitle}`}
                        minPx={17}
                        maxPx={isFullscreenView ? 38 : 30}
                        className="font-medium text-sky-200"
                      />
                    )}
                  </div>

                  {/* Prominent Assigned Unit Showcase Card with Animated Gold Accent */}
                  <div className="relative rounded-3xl bg-gradient-to-br from-[#071526] via-[#091c34] to-[#0a2240] border-2 border-sky-400/35 p-5 lg:p-7 overflow-hidden shadow-lg">
                    {/* Shimmer Accent Bar */}
                    <motion.div
                      aria-hidden="true"
                      initial={{ x: '-100%' }}
                      animate={{ x: '220%' }}
                      transition={{
                        duration: 2.2,
                        ease: 'easeInOut',
                        repeat: highlightCall ? 1 : 0,
                      }}
                      className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-amber-300/12 to-transparent skew-x-[-20deg]"
                    />

                    <div className="relative z-10 flex items-center justify-between gap-4">
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="text-sm lg:text-base font-semibold text-sky-300 flex items-center gap-2">
                          <Building2 className="w-5 h-5 shrink-0 text-amber-300" />
                          <span>สังกัด / หน่วยงานที่ได้รับการบรรจุ</span>
                        </div>
                        <div
                          className={`font-bold text-amber-300 leading-snug text-balance ${
                            isFullscreenView
                              ? 'text-[clamp(1.9rem,3.6vw,3.3rem)]'
                              : 'text-[clamp(1.65rem,3.1vw,2.85rem)]'
                          }`}
                        >
                          {spotlightUnit ? spotlightUnit.name : 'อยู่ระหว่างระบุสังกัด'}
                        </div>
                        {spotlightUnit?.province && (
                          <div className="text-base lg:text-xl text-slate-300 font-medium">
                            จังหวัด{spotlightUnit.province}
                          </div>
                        )}
                      </div>

                      {/* Friendly Mascot Celebration Touch */}
                      <motion.div
                        animate={
                          highlightCall
                            ? { y: [0, -8, 0, -5, 0], rotate: [0, -4, 4, -2, 0] }
                            : { y: [0, -4, 0] }
                        }
                        transition={{
                          duration: highlightCall ? 1.1 : 3.6,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="hidden sm:flex w-20 h-20 lg:w-24 lg:h-24 rounded-full bg-white/95 p-1.5 border-2 border-amber-300/80 shadow-[0_8px_28px_rgba(251,191,36,0.22)] shrink-0 items-center justify-center overflow-hidden"
                      >
                        <img
                          src={HR_MASCOT_URL}
                          alt="มาสคอต สบท. ยินดีต้อนรับ"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain rounded-full"
                        />
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty-stage"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 text-center space-y-4"
                >
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-24 h-24 rounded-full bg-white p-1.5 border-2 border-amber-300/80 mx-auto shadow-lg overflow-hidden"
                  >
                    <img
                      src={HR_MASCOT_URL}
                      alt="มาสคอต สบท."
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-full"
                    />
                  </motion.div>
                  <div className="text-3xl lg:text-4xl font-bold text-slate-100">
                    {queue.length === 0
                      ? 'พร้อมเริ่มแสดงรายชื่อผู้บรรจุใหม่'
                      : 'รอเรียกคิวรายงานตัวถัดไป'}
                  </div>
                  <p className="text-base lg:text-lg text-slate-400 max-w-2xl mx-auto">
                    {queue.length === 0
                      ? 'เมื่อเจ้าหน้าที่ สบท. เพิ่มรายชื่อจากหน้าหลังบ้าน หน้าจอนี้จะอัปเดตอัตโนมัติทันที'
                      : 'กดปุ่ม “วนรายชื่ออัตโนมัติ” เพื่อแสดงรายชื่อและสังกัดทั้งหมดวนต่อเนื่องบนหน้าจอ'}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Clean Footer Strip */}
          <div className="relative z-10 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs lg:text-sm text-slate-300">
            <span className="truncate">
              {settings.tvFooterNotice || settings.organizationCredit}
            </span>
            <span className="tabular-nums font-semibold text-sky-300 whitespace-nowrap">
              ทั้งหมด {queue.length} คน · เสร็จสิ้น {completedCount} คน · รอเรียก{' '}
              {waitingQueues.length} คน
            </span>
          </div>
        </section>

        {/* Right Roster Column */}
        <aside className="lg:col-span-4 rounded-3xl bg-[#0d223b]/90 backdrop-blur-md border border-white/15 p-5 lg:p-6 flex flex-col min-h-0">
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/15 shrink-0">
            <h2 className="text-lg lg:text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-300 shrink-0" />
              <span className="truncate">
                {isLoop ? 'รายชื่อและสังกัดทั้งหมด' : 'คิวถัดไป (UP NEXT)'}
              </span>
            </h2>
            <span className="text-sm font-mono font-bold text-amber-300 tabular-nums shrink-0">
              {isLoop ? `${queue.length} คน` : `${waitingQueues.length} คิว`}
            </span>
          </div>

          <div
            className={`flex-1 divide-y divide-white/10 mt-1.5 overflow-y-auto pr-1 ${
              isFullscreenView ? 'max-h-[calc(100vh-140px)]' : 'max-h-[68vh]'
            }`}
          >
            {(isLoop ? queue : waitingQueues).length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-12 text-center text-slate-300 gap-3">
                <CheckCircle2 className="w-11 h-11 text-emerald-400" />
                <div className="text-lg font-semibold">
                  {queue.length === 0 ? 'ยังไม่มีรายชื่อในระบบ' : 'เรียกคิวครบทุกรายการแล้ว'}
                </div>
                {queue.length > 0 && !isLoop && (
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('loop')}
                    className="mt-2 min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors"
                  >
                    <Repeat className="w-4 h-4" />
                    <span>เปิดโหมดวนรายชื่อและสังกัด</span>
                  </button>
                )}
              </div>
            ) : (
              (isLoop ? queue : waitingQueues).map((item, idx) => {
                const u = unitMap.get(item.unitId);
                const isActiveRow = isLoop ? spotlightEntry?.id === item.id : idx === 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (isLoop) {
                        setLoopIndex(idx);
                        setLoopTick(0);
                        setBurstTrigger((n) => n + 1);
                      }
                    }}
                    className={`w-full text-left py-3 flex items-start gap-3 transition-colors ${
                      isLoop ? 'cursor-pointer hover:bg-white/[0.06]' : 'cursor-default'
                    } ${
                      isActiveRow
                        ? 'bg-amber-400/14 -mx-2.5 px-2.5 rounded-2xl border border-amber-400/40'
                        : ''
                    }`}
                  >
                    {/* Compact Queue Number Pill — Does not crowd candidate name */}
                    <span
                      className={`mt-0.5 min-w-[52px] py-1 px-2 rounded-lg font-mono font-bold text-xs lg:text-sm text-center tabular-nums shrink-0 ${
                        isActiveRow
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#071526] text-sky-200 border border-white/10'
                      }`}
                    >
                      {item.queueNumber}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="text-base lg:text-lg font-bold text-white truncate leading-snug">
                        {item.fullName}
                      </div>
                      {item.positionTitle && (
                        <div className="text-xs text-slate-300 truncate mt-0.5">
                          {item.positionTitle}
                        </div>
                      )}
                      <div className="text-xs lg:text-sm text-amber-300 truncate mt-0.5 font-medium">
                        {u ? u.shortName : 'รอเลือกสังกัด'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </main>
    </div>
  );
};
