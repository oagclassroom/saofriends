import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Building2,
  CheckCircle2,
  Clock,
  QrCode,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PixelCharacter } from '../components/pixel/PixelArtEngine';
import { DEFAULT_APP_SETTINGS } from '../data/mockData';
import {
  subscribeQueue,
  subscribeSettings,
  subscribeUnits,
} from '../services/dataService';
import { AppSettings, QueueEntry, UnitInfo } from '../types/sao';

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
    // Ignore autoplay policy restriction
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

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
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
    if (soundEnabledRef.current) {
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

  const currentUnit = currentQueue ? unitMap.get(currentQueue.unitId) || null : null;

  const qrTargetUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    if (!currentUnit) return origin || 'https://saofriends.vercel.app';
    return `${origin}/?unit=${encodeURIComponent(currentUnit.name)}`;
  }, [currentUnit]);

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

  const housingLabelMap = {
    available: {
      text: 'มีบ้านพักราชการ',
      cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    },
    limited: {
      text: 'บ้านพักมีจำกัด',
      cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    },
    none: {
      text: 'ไม่มีบ้านพักราชการ',
      cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    },
  };

  return (
    <div className="min-h-screen w-full bg-[#091829] text-white flex flex-col justify-between overflow-x-hidden">
      <header className="px-6 lg:px-10 py-5 border-b border-white/15 bg-[#0d2138] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#164675] border border-white/15 flex items-center justify-center shrink-0">
            <PixelCharacter character="phum" size={48} label="พี่ภูมิ" />
          </div>
          <div>
            <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-white">
              {settings.appName} — จอแสดงคิวรายงานตัวบรรจุใหม่
            </h1>
            <p className="text-sm lg:text-base text-slate-300">
              {settings.organizationCredit}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => {
              soundTouchedRef.current = true;
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playQueueChime();
            }}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
              soundEnabled
                ? 'bg-[#2878c2]/25 border-[#56a8f5]/50 text-white hover:bg-[#2878c2]/40'
                : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-5 h-5 text-amber-300" />
                <span>เสียงแจ้งเตือน: เปิด</span>
              </>
            ) : (
              <>
                <VolumeX className="w-5 h-5 text-slate-400" />
                <span>เสียงแจ้งเตือน: ปิด</span>
              </>
            )}
          </button>

          <div className="text-right">
            <div className="text-xs lg:text-sm text-slate-300">{thaiDate}</div>
            <div className="text-2xl lg:text-3xl font-mono font-bold text-amber-300 tabular-nums tracking-wide">
              {thaiTime} น.
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <section
          className={`lg:col-span-8 rounded-3xl border-2 p-6 lg:p-10 flex flex-col justify-between transition-all duration-300 ${
            highlightCall
              ? 'bg-[#123154] border-amber-400 shadow-[0_0_50px_rgba(251,191,36,0.28)]'
              : 'bg-[#10253d] border-white/15'
          }`}
        >
          <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-5">
            <div>
              <div className="text-base lg:text-lg font-semibold text-sky-300 tracking-wide">
                คิวที่กำลังเรียกรายงานตัว (NOW CALLING)
              </div>
              <p className="text-sm text-slate-300 mt-0.5">
                โปรดเตรียมเอกสารฉบับจริงและยื่นที่โต๊ะลงทะเบียนเจ้าหน้าที่ สบท.
              </p>
            </div>
            {currentQueue?.calledAt && (
              <div className="flex items-center gap-2 text-base lg:text-lg font-mono text-slate-200 tabular-nums shrink-0">
                <Clock className="w-5 h-5 text-sky-300" />
                <span>เรียกเมื่อ {currentQueue.calledAt} น.</span>
              </div>
            )}
          </div>

          {currentQueue ? (
            <div className="my-auto py-6 grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
              <div className="xl:col-span-8 space-y-5">
                <div className="flex items-baseline gap-4 flex-wrap">
                  <span className="font-mono font-bold text-amber-300 tabular-nums leading-none text-[clamp(4.5rem,8.5vw,7.5rem)] tracking-tight">
                    {currentQueue.queueNumber}
                  </span>
                  {currentQueue.recallCount > 0 && (
                    <span className="text-lg font-semibold text-amber-200 bg-amber-500/20 border border-amber-400/40 px-3.5 py-1 rounded-xl">
                      เรียกซ้ำครั้งที่ {currentQueue.recallCount}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight text-balance">
                    {currentQueue.fullName}
                  </div>
                  <div className="text-lg lg:text-xl text-slate-300">
                    {currentQueue.personnelType === 'civil_servant'
                      ? 'ข้าราชการบรรจุใหม่'
                      : 'ลูกจ้างใหม่'}{' '}
                    {currentQueue.batchCode ? `· ${currentQueue.batchCode}` : ''}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0a1a2b] border border-white/15 p-5 space-y-2">
                  <div className="text-sm font-medium text-sky-300 flex items-center gap-2">
                    <Building2 className="w-5 h-5 shrink-0" />
                    <span>หน่วยงานที่ได้รับการบรรจุ</span>
                  </div>
                  <div className="text-2xl lg:text-3xl font-semibold text-white leading-snug">
                    {currentUnit ? currentUnit.name : 'อยู่ระหว่างระบุหน่วยงาน'}
                  </div>
                  {currentUnit && (
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-base">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-lg border text-sm font-semibold ${
                          housingLabelMap[currentUnit.housingStatus].cls
                        }`}
                      >
                        {housingLabelMap[currentUnit.housingStatus].text}
                      </span>
                      {currentUnit.coordinatorPhone && (
                        <span className="text-slate-300 text-sm lg:text-base">
                          โทรประสานงานหน่วย: {currentUnit.coordinatorPhone}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="xl:col-span-4 flex flex-col items-center justify-center bg-[#0a1a2b] border border-white/15 rounded-3xl p-6 text-center space-y-4">
                <div className="flex items-center gap-2 text-sky-300 text-base font-semibold">
                  <QrCode className="w-5 h-5" />
                  <span>สแกนรับข้อมูลหน่วยบรรจุ</span>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-lg">
                  <QRCodeSVG
                    value={qrTargetUrl}
                    size={200}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#091829"
                  />
                </div>

                <div className="space-y-1">
                  <div className="text-base font-semibold text-amber-300">
                    {currentUnit ? currentUnit.shortName : settings.appName}
                  </div>
                  <p className="text-xs lg:text-sm text-slate-300 leading-relaxed">
                    สแกนด้วยมือถือเพื่อเปิดดูข้อมูลบ้านพัก พิกัดแผนที่ และเบอร์ผู้ประสานงานทันที
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="my-auto py-16 text-center space-y-3">
              <div className="text-3xl lg:text-4xl font-bold text-slate-200">
                {queue.length === 0
                  ? 'พร้อมเริ่มการเรียกรายงานตัว'
                  : 'รอเรียกคิวรายงานตัวถัดไป'}
              </div>
              <p className="text-lg text-slate-400">
                {queue.length === 0
                  ? 'เมื่อเจ้าหน้าที่ สบท. เพิ่มคิวและกดเรียกคิวจากหน้าหลังบ้าน หน้าจอนี้จะอัปเดตอัตโนมัติทันที'
                  : 'กรุณานั่งรอสักครู่ เจ้าหน้าที่ สบท. จะเรียกคิวของท่านในลำดับถัดไป'}
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-sm lg:text-base text-slate-300">
            <span>{settings.tvFooterNotice}</span>
            <span className="tabular-nums font-medium text-sky-300">
              รายงานตัวเสร็จสิ้นแล้ว {completedCount} คน · รอเรียก {waitingQueues.length} คน
            </span>
          </div>
        </section>

        <aside className="lg:col-span-4 rounded-3xl bg-[#10253d] border border-white/15 p-6 lg:p-7 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
            <h2 className="text-xl lg:text-2xl font-bold text-white flex items-center gap-2.5">
              <Users className="w-6 h-6 text-sky-300" />
              <span>คิวถัดไป (UP NEXT)</span>
            </h2>
            <span className="text-base font-mono font-bold text-amber-300 tabular-nums">
              {waitingQueues.length} คิว
            </span>
          </div>

          <div className="flex-1 divide-y divide-white/10 mt-2 overflow-y-auto">
            {waitingQueues.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-12 text-center text-slate-300 gap-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                <div className="text-xl font-semibold">
                  {queue.length === 0 ? 'ยังไม่มีรายการคิวในระบบ' : 'ไม่มีคิวรอเรียกเพิ่มเติม'}
                </div>
                <p className="text-sm text-slate-400">
                  {queue.length === 0
                    ? 'รอเจ้าหน้าที่ สบท. เพิ่มรายชื่อผู้มารายงานตัว'
                    : 'ดำเนินการเรียกรายงานตัวครบทุกรายการแล้ว'}
                </p>
              </div>
            ) : (
              waitingQueues.map((item, idx) => {
                const u = unitMap.get(item.unitId);
                return (
                  <div
                    key={item.id}
                    className={`py-4 flex items-center gap-4 ${
                      idx === 0 ? 'bg-white/[0.04] -mx-3 px-3 rounded-2xl' : ''
                    }`}
                  >
                    <div
                      className={`min-w-[82px] py-2 px-3 rounded-xl font-mono font-bold text-2xl text-center tabular-nums shrink-0 ${
                        idx === 0
                          ? 'bg-[#2878c2] text-white'
                          : 'bg-[#0a1a2b] text-sky-200 border border-white/10'
                      }`}
                    >
                      {item.queueNumber}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-lg lg:text-xl font-semibold text-white truncate">
                        {item.fullName}
                      </div>
                      <div className="text-sm lg:text-base text-slate-300 truncate mt-0.5">
                        {u ? u.shortName : 'รอระบุหน่วย'}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </main>
    </div>
  );
};
