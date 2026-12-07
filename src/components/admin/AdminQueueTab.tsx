import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Building2,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  Monitor,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PersonnelType, QueueEntry, QueueStatus, UnitInfo } from '../../types/sao';

interface AdminQueueTabProps {
  queue: QueueEntry[];
  units: UnitInfo[];
  tvDisplayMode: 'live' | 'loop';
  onChangeTvDisplayMode: (mode: 'live' | 'loop') => Promise<void> | void;
  onCallNext: () => Promise<void> | void;
  onCallSpecific: (queueId: string) => Promise<void> | void;
  onRecall: (queueId: string) => Promise<void> | void;
  onUpdateStatus: (queueId: string, status: QueueStatus) => Promise<void> | void;
  onUpdateUnit: (queueId: string, unitId: string) => Promise<void> | void;
  onDeleteQueue: (queueId: string) => Promise<void> | void;
  onAddQueue: (entry: {
    fullName: string;
    personnelType: PersonnelType;
    batchCode: string;
    unitId: string;
  }) => Promise<void> | void;
}

export const AdminQueueTab: React.FC<AdminQueueTabProps> = ({
  queue,
  units,
  tvDisplayMode,
  onChangeTvDisplayMode,
  onCallNext,
  onCallSpecific,
  onRecall,
  onUpdateStatus,
  onUpdateUnit,
  onDeleteQueue,
  onAddQueue,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTvPreview, setShowTvPreview] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<QueueEntry | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [previewLoopIdx, setPreviewLoopIdx] = useState(0);

  const [fullName, setFullName] = useState('');
  const [unitId, setUnitId] = useState('');

  // Auto-cycle preview card when tvDisplayMode === 'loop'
  useEffect(() => {
    if (tvDisplayMode !== 'loop' || queue.length <= 1) {
      setPreviewLoopIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setPreviewLoopIdx((prev) => (prev + 1) % queue.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [tvDisplayMode, queue.length]);

  const currentQueue = useMemo(
    () => queue.find((item) => item.status === 'calling') || null,
    [queue]
  );

  const waitingQueues = useMemo(
    () => queue.filter((item) => item.status === 'waiting'),
    [queue]
  );

  const waitingCount = waitingQueues.length;

  const completedCount = useMemo(
    () => queue.filter((item) => item.status === 'completed').length,
    [queue]
  );

  const unitMap = useMemo(() => {
    const map = new Map<string, UnitInfo>();
    units.forEach((u) => map.set(u.id, u));
    return map;
  }, [units]);

  const activePreviewEntry = useMemo(() => {
    if (tvDisplayMode === 'loop') {
      return queue[previewLoopIdx % Math.max(queue.length, 1)] || null;
    }
    return currentQueue;
  }, [tvDisplayMode, queue, previewLoopIdx, currentQueue]);

  const activePreviewUnit = activePreviewEntry
    ? unitMap.get(activePreviewEntry.unitId) || null
    : null;

  const currentUnit = currentQueue ? unitMap.get(currentQueue.unitId) || null : null;

  const runAction = async (fn: () => Promise<void> | void) => {
    setBusyAction(true);
    try {
      await fn();
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    await runAction(() =>
      onAddQueue({
        fullName: fullName.trim(),
        personnelType: 'civil_servant',
        batchCode: '',
        unitId: unitId || '',
      })
    );
    setFullName('');
    setUnitId('');
    setShowAddModal(false);
  };

  const statusMeta: Record<QueueStatus, { label: string; style: string }> = {
    waiting: { label: 'รอเรียก', style: 'text-slate-700 bg-slate-100 border-slate-200' },
    calling: { label: 'กำลังรายงานตัว', style: 'text-[#194f82] bg-[#eff6fc] border-[#2878c2]/40' },
    completed: { label: 'เสร็จสิ้น', style: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
  };

  return (
    <div className="space-y-6">
      {/* Live Queue Control Bar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">
              สถานะหน้าจอแสดงคิวปัจจุบัน (ซิงก์แบบ Real-time ข้ามเครื่องไปยัง /tv)
            </div>
            {currentQueue ? (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-[#2878c2] tabular-nums">
                  {currentQueue.queueNumber}
                </span>
                <span className="text-lg font-semibold text-slate-900">
                  {currentQueue.fullName}
                </span>
                <span className="text-sm text-indigo-700 font-medium">
                  · {currentUnit ? currentUnit.name : 'ยังไม่ระบุสังกัด'}
                </span>
              </div>
            ) : (
              <div className="text-lg font-semibold text-slate-700">
                ยังไม่มีคิวที่กำลังเรียกรายงานตัว
              </div>
            )}
            <div className="text-xs text-slate-500 tabular-nums pt-0.5">
              ทั้งหมด {queue.length} คน · รอเรียก {waitingCount} คน · เสร็จสิ้นแล้ว {completedCount} คน
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={waitingCount === 0 || busyAction}
              onClick={() => void runAction(onCallNext)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Megaphone className="w-4 h-4" />
              <span>เรียกคิวถัดไป (Call Next)</span>
            </button>

            <button
              type="button"
              disabled={!currentQueue || busyAction}
              onClick={() => currentQueue && void runAction(() => onRecall(currentQueue.id))}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-900 text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <BellRing className="w-4 h-4 text-amber-600" />
              <span>เรียกซ้ำ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายชื่อ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTvPreview((v) => !v)}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showTvPreview
                  ? 'border-[#2878c2]/40 bg-[#eff6fc] text-[#194f82]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>{showTvPreview ? 'ซ่อนพรีวิวทีวี' : 'แสดงพรีวิวทีวี'}</span>
            </button>
          </div>
        </div>

        {/* TV Mode Switcher: Live Queue vs Auto-Loop Showcase */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              โหมดแสดงผลบนหน้าจอทีวี (/tv)
            </div>
            <p className="text-xs text-slate-500">
              สลับเป็นโหมดวนรายชื่อและสังกัดอัตโนมัติได้ทันทีหลังเรียกคิวครบ เพื่อให้ผู้บรรจุใหม่ดูรายชื่อและสังกัดวนไปเรื่อยๆ
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void runAction(() => onChangeTvDisplayMode('live'))}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                tvDisplayMode === 'live'
                  ? 'bg-[#2878c2] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>โหมดเรียกคิวสด</span>
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void runAction(() => onChangeTvDisplayMode('loop'))}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                tvDisplayMode === 'loop'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>โหมดวนรายชื่อและสังกัด</span>
            </button>
          </div>
        </div>
      </section>

      {/* Embedded Live TV Preview Panel — Clean Name + Assigned Unit Only (No QR, No Docs) */}
      {showTvPreview && (
        <section className="rounded-2xl bg-[#091829] text-white border border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-[#0d2138] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-sky-200">
              <Monitor className="w-4 h-4 text-amber-300" />
              <span>
                พรีวิวจอทีวี ({tvDisplayMode === 'loop' ? 'โหมดวนรายชื่อและสังกัดอัตโนมัติ' : 'โหมดเรียกคิวสด'})
              </span>
            </div>
            <a
              href="/tv"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[#2878c2] hover:bg-[#1f63a3] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>เปิดเต็มจอบนทีวี (/tv)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Spotlight Area */}
            <div className="lg:col-span-8 rounded-2xl bg-[#10253d] border border-white/15 p-5 sm:p-6 flex flex-col justify-center">
              {activePreviewEntry ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tracking-wide">
                    <span className={tvDisplayMode === 'loop' ? 'text-amber-300' : 'text-sky-300'}>
                      {tvDisplayMode === 'loop'
                        ? `AUTO-LOOP SHOWCASE · แสดงรายชื่อที่ ${(previewLoopIdx % queue.length) + 1} จาก ${queue.length}`
                        : `NOW CALLING · เรียกเมื่อ ${activePreviewEntry.calledAt || '--:--'} น.`}
                    </span>
                    {tvDisplayMode === 'live' && activePreviewEntry.recallCount > 0 && (
                      <span className="text-amber-300">
                        เรียกซ้ำครั้งที่ {activePreviewEntry.recallCount}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-4 flex-wrap">
                    <span className="font-mono text-4xl sm:text-5xl font-bold text-amber-300 tabular-nums">
                      {activePreviewEntry.queueNumber}
                    </span>
                    <span className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                      {activePreviewEntry.fullName}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#0a1a2b] border border-sky-400/25 px-4 py-3.5">
                    <div className="text-xs font-medium text-sky-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      <span>สังกัด / หน่วยงานที่ได้รับการบรรจุ</span>
                    </div>
                    <div className="text-lg sm:text-xl font-bold text-white mt-1">
                      {activePreviewUnit ? activePreviewUnit.name : 'อยู่ระหว่างระบุสังกัด'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full py-6 text-center space-y-1">
                  <div className="text-base font-semibold text-slate-200">
                    {queue.length === 0
                      ? 'ยังไม่มีรายชื่อในระบบ — กดปุ่ม “เพิ่มรายชื่อ” เพื่อเริ่มต้น'
                      : 'กด “เรียกคิวถัดไป” หรือสลับเป็น “โหมดวนรายชื่อและสังกัด”'}
                  </div>
                  <p className="text-xs text-slate-400">
                    หน้าจอทีวี /tv เน้นแสดงหมายเลขคิว ชื่อ–นามสกุล และสังกัดที่บรรจุอย่างชัดเจน
                  </p>
                </div>
              )}
            </div>

            {/* Side Roster */}
            <div className="lg:col-span-4 rounded-2xl bg-[#10253d] border border-white/15 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-semibold text-sky-300 pb-2 border-b border-white/10">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {tvDisplayMode === 'loop' ? 'รายชื่อที่วนแสดงทั้งหมด' : 'คิวถัดไป (UP NEXT)'}
                </span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {tvDisplayMode === 'loop' ? `${queue.length} คน` : `${waitingCount} คิว`}
                </span>
              </div>

              <div className="divide-y divide-white/10 mt-1 flex-1">
                {(tvDisplayMode === 'loop' ? queue : waitingQueues).length === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-400">
                    {tvDisplayMode === 'loop' ? 'ยังไม่มีรายชื่อในระบบ' : 'ไม่มีคิวรอเรียกเพิ่มเติม'}
                  </div>
                ) : (
                  (tvDisplayMode === 'loop' ? queue : waitingQueues).slice(0, 4).map((item, idx) => {
                    const u = unitMap.get(item.unitId);
                    const isHighlighted =
                      tvDisplayMode === 'loop'
                        ? activePreviewEntry?.id === item.id
                        : idx === 0;
                    return (
                      <div key={item.id} className="py-2 flex items-center gap-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold tabular-nums shrink-0 ${
                            isHighlighted
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-[#0a1a2b] text-sky-200 border border-white/10'
                          }`}
                        >
                          {item.queueNumber}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-medium text-white truncate">
                            {item.fullName}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {u ? u.shortName : 'ยังไม่ระบุสังกัด'}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Queue Candidates Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 bg-[#eff6fc] border-b border-[#2878c2]/15 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#164675]">
            รายชื่อข้าราชการบรรจุใหม่ ({queue.length} รายการ)
          </h2>
          <span className="text-xs text-slate-600">
            การเปลี่ยนสังกัดหรือสถานะจะอัปเดตบนหน้าจอทีวี (/tv) ทันที
          </span>
        </div>

        {queue.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-800">ยังไม่มีรายชื่อคิวรายงานตัว</p>
            <p className="text-xs text-slate-500">
              กดปุ่ม “เพิ่มรายชื่อ” ด้านบนเพื่อเพิ่มรายชื่อและสังกัดที่บรรจุขึ้นหน้าจอทีวี
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-24">หมายเลขคิว</th>
                  <th className="py-3 px-4">ชื่อ–นามสกุล</th>
                  <th className="py-3 px-4 w-72">สังกัด / หน่วยงานที่บรรจุ</th>
                  <th className="py-3 px-4 w-44">สถานะ</th>
                  <th className="py-3 px-4 text-right w-56">คำสั่งเรียกคิว</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {queue.map((item) => {
                  const isCalling = item.status === 'calling';
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isCalling ? 'bg-[#eff6fc]/60' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-base tabular-nums text-slate-900">
                        {item.queueNumber}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{item.fullName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">ข้าราชการบรรจุใหม่ สตง.</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`เปลี่ยนหน่วยงานของ ${item.fullName}`}
                          value={item.unitId}
                          onChange={(e) =>
                            void runAction(() => onUpdateUnit(item.id, e.target.value))
                          }
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
                        >
                          <option value="">— ยังไม่ระบุสังกัด —</option>
                          {units.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`เปลี่ยนสถานะของ ${item.fullName}`}
                          value={item.status}
                          onChange={(e) =>
                            void runAction(() =>
                              onUpdateStatus(item.id, e.target.value as QueueStatus)
                            )
                          }
                          className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none ${
                            statusMeta[item.status].style
                          }`}
                        >
                          <option value="waiting">รอเรียก</option>
                          <option value="calling">กำลังรายงานตัว</option>
                          <option value="completed">เสร็จสิ้น</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isCalling ? (
                            <>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => void runAction(() => onRecall(item.id))}
                                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>เรียกซ้ำ</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() =>
                                  void runAction(() => onUpdateStatus(item.id, 'completed'))
                                }
                                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>เสร็จสิ้น</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => void runAction(() => onCallSpecific(item.id))}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 text-[#194f82] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>เรียกคิวนี้</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPendingDelete(item)}
                            aria-label={`ลบคิว ${item.fullName}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Queue Candidate Modal (Streamlined: Name + Assigned Unit) */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#eff6fc] border-b border-[#2878c2]/15 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[#164675]">
                <UserPlus className="w-5 h-5 text-[#2878c2]" />
                <span>เพิ่มรายชื่อข้าราชการบรรจุใหม่</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ชื่อ–นามสกุล
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="เช่น นายธนพล ใจดี"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  สังกัด / หน่วยงานที่บรรจุ (สามารถเลือกหรือเปลี่ยนภายหลังได้)
                </label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">— ยังไม่ระบุสังกัด —</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-300 text-white font-semibold"
                >
                  {busyAction ? 'กำลังบันทึก...' : 'เพิ่มลงรายการ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Queue Entry Confirmation */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">ยืนยันการลบรายชื่อคิว?</h3>
            <p className="text-sm text-slate-600">
              ต้องการลบคิว <strong>{pendingDelete.queueNumber} ({pendingDelete.fullName})</strong> ออกจากรายการใช่หรือไม่
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = pendingDelete.id;
                  setPendingDelete(null);
                  void runAction(() => onDeleteQueue(id));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                ลบคิว
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
