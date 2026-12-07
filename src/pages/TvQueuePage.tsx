import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Megaphone,
  Pause,
  Play,
  Repeat,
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

export const TvQueuePage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [units, setUnits] = useState<UnitInfo[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    DEFAULT_APP_SETTINGS.enableTvSoundByDefault
  );
  const [highlightCall, setHighlightCall] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());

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
    if (soundEnabledRef.current && displayModeRef.current === 'live') {
      playQueueChime();
    }
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => setHighlightCall(false), 3200);
  }, []);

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
    // Sync back to Firestore so Admin panel reflects current TV mode too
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
    <div className="min-h-screen w-full bg-[#071526] text-white flex flex-col justify-between overflow-x-hidden">
      {/* High-Contrast Top Bar */}
      <header className="px-6 lg:px-10 py-4 border-b border-white/15 bg-[#0d223b] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-white p-1 border-2 border-amber-300/80 flex items-center justify-center shrink-0 overflow-hidden shadow-md">
            <img
              src={HR_MASCOT_URL}
              alt="มาสคอต สบท. สตง."
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div>
            <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-white">
              {settings.appName} — รายชื่อผู้บรรจุใหม่และสังกัด
            </h1>
            <p className="text-sm lg:text-base text-sky-200/80">
              {settings.organizationCredit}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:gap-4">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-xl bg-[#071526] p-1 border border-white/15">
            <button
              type="button"
              onClick={() => handleSwitchMode('live')}
              className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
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
              className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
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
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs lg:text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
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

          <div className="text-right pl-1">
            <div className="text-xs lg:text-sm text-slate-300">{thaiDate}</div>
            <div className="text-2xl lg:text-3xl font-mono font-bold text-amber-300 tabular-nums tracking-wide">
              {thaiTime} น.
            </div>
          </div>
        </div>
      </header>

      {/* Main 16:9 Stage — Pure Focus on WHO is Assigned WHERE */}
      <main className="flex-1 p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Spotlight Panel */}
        <section
          className={`lg:col-span-8 rounded-3xl border-2 p-6 lg:p-10 flex flex-col justify-between transition-all duration-300 relative overflow-hidden ${
            isLoop
              ? 'bg-[#102642] border-amber-400/70'
              : highlightCall
              ? 'bg-[#13355c] border-amber-400 shadow-[0_0_55px_rgba(251,191,36,0.3)]'
              : 'bg-[#0f243d] border-white/15'
          }`}
        >
          {/* Animated Auto-Loop Countdown Bar */}
          {isLoop && queue.length > 1 && (
            <div className="absolute top-0 inset-x-0 h-2 bg-white/10">
              <div
                className="h-full bg-amber-400 transition-all duration-100 ease-linear"
                style={{ width: `${loopProgressPct}%` }}
              />
            </div>
          )}

          {/* Panel Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
            <div>
              <div
                className={`text-lg lg:text-xl font-bold tracking-wide flex items-center gap-2.5 ${
                  isLoop ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                {isLoop ? (
                  <>
                    <Repeat className="w-6 h-6" />
                    <span>แสดงรายชื่อและสังกัดที่บรรจุ (วนอัตโนมัติ)</span>
                  </>
                ) : (
                  <>
                    <Megaphone className="w-6 h-6" />
                    <span>คิวที่กำลังเรียกรายงานตัว (NOW CALLING)</span>
                  </>
                )}
              </div>
            </div>

            {isLoop && queue.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-bold text-amber-200 tabular-nums mr-1">
                  {(loopIndex % queue.length) + 1} / {queue.length}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setLoopTick(0);
                    setLoopIndex((i) => (i - 1 + queue.length) % queue.length);
                  }}
                  aria-label="รายชื่อก่อนหน้า"
                  className="min-h-[38px] min-w-[38px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoopPaused((p) => !p)}
                  className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {loopPaused ? (
                    <>
                      <Play className="w-4 h-4 text-emerald-300" />
                      <span>เล่นต่อ</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4 text-amber-300" />
                      <span>หยุดชั่วคราว</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoopTick(0);
                    setLoopIndex((i) => (i + 1) % queue.length);
                  }}
                  aria-label="รายชื่อถัดไป"
                  className="min-h-[38px] min-w-[38px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" />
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
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-colors ${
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
                <div className="flex items-center gap-2 text-base lg:text-lg font-mono text-slate-200 tabular-nums shrink-0">
                  <Clock className="w-5 h-5 text-sky-300" />
                  <span>เรียกเมื่อ {spotlightEntry.calledAt} น.</span>
                </div>
              )
            )}
          </div>

          {/* Giant High-Contrast Name + Assigned Unit Showcase */}
          {spotlightEntry ? (
            <div className="my-auto py-8 space-y-8">
              <div className="flex flex-wrap items-center gap-5">
                <div className="px-6 py-3 rounded-2xl bg-amber-400 text-slate-950 font-mono font-extrabold tabular-nums leading-none text-[clamp(3.2rem,6.5vw,5.5rem)] tracking-tight shadow-lg">
                  {spotlightEntry.queueNumber}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="text-sm lg:text-base font-semibold uppercase tracking-wider text-sky-300">
                    ข้าราชการบรรจุใหม่ สำนักงานการตรวจเงินแผ่นดิน
                  </div>
                  <div className="text-[clamp(2.4rem,5vw,4.4rem)] font-bold text-white leading-tight text-balance">
                    {spotlightEntry.fullName}
                  </div>
                  {spotlightEntry.positionTitle && (
                    <div className="text-lg lg:text-2xl font-medium text-sky-200">
                      ตำแหน่ง {spotlightEntry.positionTitle}
                    </div>
                  )}
                  {!isLoop && spotlightEntry.recallCount > 0 && (
                    <span className="inline-block text-base font-semibold text-amber-200 bg-amber-500/20 border border-amber-400/40 px-3.5 py-1 rounded-xl">
                      เรียกซ้ำครั้งที่ {spotlightEntry.recallCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Prominent Assigned Unit Box */}
              <div className="rounded-3xl bg-[#071526] border-2 border-sky-400/35 p-6 lg:p-8 space-y-3">
                <div className="text-base lg:text-lg font-semibold text-sky-300 flex items-center gap-2.5">
                  <Building2 className="w-6 h-6 shrink-0 text-amber-300" />
                  <span>สังกัด / หน่วยงานที่ได้รับการบรรจุ</span>
                </div>
                <div className="text-[clamp(1.85rem,3.6vw,3.2rem)] font-bold text-amber-300 leading-snug text-balance">
                  {spotlightUnit ? spotlightUnit.name : 'อยู่ระหว่างระบุสังกัด'}
                </div>
                {spotlightUnit?.province && (
                  <div className="text-lg lg:text-xl text-slate-300 font-medium">
                    จังหวัด{spotlightUnit.province}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="my-auto py-16 text-center space-y-4">
              <div className="text-3xl lg:text-4xl font-bold text-slate-100">
                {queue.length === 0
                  ? 'พร้อมเริ่มแสดงรายชื่อผู้บรรจุใหม่'
                  : 'รอเรียกคิวรายงานตัวถัดไป'}
              </div>
              <p className="text-lg lg:text-xl text-slate-400 max-w-2xl mx-auto">
                {queue.length === 0
                  ? 'เมื่อเจ้าหน้าที่ สบท. เพิ่มรายชื่อจากหน้าหลังบ้าน หน้าจอนี้จะอัปเดตอัตโนมัติทันที'
                  : 'กดปุ่ม “วนรายชื่ออัตโนมัติ” ด้านบนขวา เพื่อแสดงรายชื่อและสังกัดทั้งหมดวนต่อเนื่องบนหน้าจอ'}
              </p>
            </div>
          )}

          {/* Clean Footer Strip */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-sm lg:text-base text-slate-300">
            <span>{settings.tvFooterNotice || settings.organizationCredit}</span>
            <span className="tabular-nums font-semibold text-sky-300">
              ทั้งหมด {queue.length} คน · เสร็จสิ้น {completedCount} คน · รอเรียก {waitingQueues.length} คน
            </span>
          </div>
        </section>

        {/* Right Roster Column */}
        <aside className="lg:col-span-4 rounded-3xl bg-[#0f243d] border border-white/15 p-6 lg:p-7 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
            <h2 className="text-xl lg:text-2xl font-bold text-white flex items-center gap-2.5">
              <Users className="w-6 h-6 text-amber-300" />
              <span>{isLoop ? 'รายชื่อและสังกัดทั้งหมด' : 'คิวถัดไป (UP NEXT)'}</span>
            </h2>
            <span className="text-base font-mono font-bold text-amber-300 tabular-nums">
              {isLoop ? `${queue.length} คน` : `${waitingQueues.length} คิว`}
            </span>
          </div>

          <div className="flex-1 divide-y divide-white/10 mt-2 overflow-y-auto max-h-[68vh] pr-1">
            {(isLoop ? queue : waitingQueues).length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-12 text-center text-slate-300 gap-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                <div className="text-xl font-semibold">
                  {queue.length === 0 ? 'ยังไม่มีรายชื่อในระบบ' : 'เรียกคิวครบทุกรายการแล้ว'}
                </div>
                {queue.length > 0 && !isLoop && (
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('loop')}
                    className="mt-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors"
                  >
                    <Repeat className="w-4 h-4" />
                    <span>เปิดโหมดวนรายชื่อและสังกัดทั้งหมด</span>
                  </button>
                )}
              </div>
            ) : (
              (isLoop ? queue : waitingQueues).map((item, idx) => {
                const u = unitMap.get(item.unitId);
                const isActiveRow = isLoop
                  ? spotlightEntry?.id === item.id
                  : idx === 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (isLoop) {
                        setLoopIndex(idx);
                        setLoopTick(0);
                      }
                    }}
                    className={`w-full text-left py-4 flex items-center gap-4 transition-colors ${
                      isLoop ? 'cursor-pointer hover:bg-white/[0.06]' : 'cursor-default'
                    } ${
                      isActiveRow
                        ? 'bg-amber-400/15 -mx-3 px-3 rounded-2xl border border-amber-400/40'
                        : ''
                    }`}
                  >
                    <div
                      className={`min-w-[82px] py-2 px-3 rounded-xl font-mono font-bold text-2xl text-center tabular-nums shrink-0 ${
                        isActiveRow
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#071526] text-sky-200 border border-white/10'
                      }`}
                    >
                      {item.queueNumber}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-lg lg:text-xl font-bold text-white truncate">
                        {item.fullName}
                      </div>
                      {item.positionTitle && (
                        <div className="text-xs lg:text-sm text-slate-300 truncate">
                          {item.positionTitle}
                        </div>
                      )}
                      <div className="text-sm lg:text-base text-amber-300 truncate mt-0.5 font-medium">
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
