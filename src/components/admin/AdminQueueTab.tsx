import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellRing,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  ExternalLink,
  GripVertical,
  Megaphone,
  Monitor,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  PersonnelType,
  PositionItem,
  QueueEntry,
  QueueStatus,
  UnitInfo,
} from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminQueueTabProps {
  queue: QueueEntry[];
  positions: PositionItem[];
  units: UnitInfo[];
  tvDisplayMode: 'live' | 'loop';
  onNavigateTab: (tab: 'positions' | 'units') => void;
  onChangeTvDisplayMode: (mode: 'live' | 'loop') => Promise<void> | void;
  onCallNext: () => Promise<void> | void;
  onCallSpecific: (queueId: string) => Promise<void> | void;
  onRecall: (queueId: string) => Promise<void> | void;
  onUpdateStatus: (queueId: string, status: QueueStatus) => Promise<void> | void;
  onUpdateQueueFields: (
    queueId: string,
    patch: Partial<Pick<QueueEntry, 'fullName' | 'positionId' | 'positionTitle' | 'unitId'>>
  ) => Promise<void> | void;
  onReorderQueue: (ordered: QueueEntry[]) => Promise<void> | void;
  onDeleteQueue: (queueId: string) => Promise<void> | void;
  onBulkDeleteQueue: (ids: string[]) => Promise<void> | void;
  onClearAllQueue: () => Promise<void> | void;
  onAddQueue: (entry: {
    fullName: string;
    positionId?: string;
    positionTitle?: string;
    personnelType: PersonnelType;
    batchCode: string;
    unitId: string;
  }) => Promise<void> | void;
  onBulkAddQueue: (
    rows: { fullName: string; positionId?: string; positionTitle?: string; unitId?: string }[]
  ) => Promise<void> | void;
}

interface UnitSlotStatus {
  unit: UnitInfo;
  quota: number;
  assigned: number;
  remaining: number;
}

interface InlineQueueRowProps {
  item: QueueEntry;
  index: number;
  total: number;
  positions: PositionItem[];
  unitSlotList: UnitSlotStatus[];
  selected: boolean;
  busyAction: boolean;
  isDragging: boolean;
  isDragOver: boolean;
  onToggleSelect: (id: string) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
  onMove: (index: number, delta: -1 | 1) => Promise<void>;
  onUpdateFields: (
    queueId: string,
    patch: Partial<Pick<QueueEntry, 'fullName' | 'positionId' | 'positionTitle' | 'unitId'>>
  ) => Promise<void>;
  onUpdateStatus: (queueId: string, status: QueueStatus) => Promise<void>;
  onCallSpecific: (queueId: string) => Promise<void>;
  onRecall: (queueId: string) => Promise<void>;
  onRequestDelete: (entry: QueueEntry) => void;
}

const STATUS_STYLE: Record<QueueStatus, string> = {
  waiting: 'text-slate-700 bg-slate-100 border-slate-200',
  calling: 'text-[#194f82] bg-[#eff6fc] border-[#2878c2]/40',
  completed: 'text-emerald-800 bg-emerald-50 border-emerald-200',
};

function formatPositionLabel(p: PositionItem): string {
  return p.level ? `${p.title} (${p.level})` : p.title;
}

const InlineQueueRow: React.FC<InlineQueueRowProps> = ({
  item,
  index,
  total,
  positions,
  unitSlotList,
  selected,
  busyAction,
  isDragging,
  isDragOver,
  onToggleSelect,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMove,
  onUpdateFields,
  onUpdateStatus,
  onCallSpecific,
  onRecall,
  onRequestDelete,
}) => {
  const [nameDraft, setNameDraft] = useState(item.fullName);

  useEffect(() => {
    setNameDraft(item.fullName);
  }, [item.fullName]);

  const isCalling = item.status === 'calling';

  const matchedPosition = useMemo(() => {
    if (item.positionId) {
      const byId = positions.find((p) => p.id === item.positionId);
      if (byId) return byId;
    }
    if (item.positionTitle) {
      return positions.find(
        (p) => p.title === item.positionTitle || formatPositionLabel(p) === item.positionTitle
      );
    }
    return undefined;
  }, [positions, item.positionId, item.positionTitle]);

  const positionSelectValue = matchedPosition
    ? matchedPosition.id
    : item.positionTitle
    ? '__custom__'
    : '';

  const openUnits = useMemo(
    () => unitSlotList.filter((s) => s.remaining > 0 || s.unit.id === item.unitId),
    [unitSlotList, item.unitId]
  );

  const fullUnits = useMemo(
    () => unitSlotList.filter((s) => s.remaining <= 0 && s.unit.id !== item.unitId),
    [unitSlotList, item.unitId]
  );

  const commitName = async () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      setNameDraft(item.fullName);
      return;
    }
    if (trimmed === item.fullName) return;
    await onUpdateFields(item.id, { fullName: trimmed });
  };

  return (
    <tr
      draggable={!busyAction}
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
      onDragEnd={onDragEnd}
      className={`transition-colors ${
        isDragOver
          ? 'bg-sky-50 ring-2 ring-inset ring-[#2878c2]/50'
          : selected
          ? 'bg-[#eff6fc]/90'
          : isCalling
          ? 'bg-[#eff6fc]/70'
          : 'hover:bg-slate-50/70'
      } ${isDragging ? 'opacity-50' : ''}`}
    >
      {/* Row Selection Checkbox */}
      <td className="py-2.5 pl-4 pr-1 w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(item.id)}
          aria-label={`เลือกคิว ${item.fullName}`}
          className="w-4 h-4 rounded accent-[#2878c2] cursor-pointer"
        />
      </td>

      {/* Order Handle + Move Arrows + Queue Number */}
      <td className="py-2.5 px-3 w-40">
        <div className="flex items-center gap-1.5">
          <span
            title="ลากเพื่อสลับลำดับ"
            className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-700 p-1 rounded"
          >
            <GripVertical className="w-4 h-4" />
          </span>

          <div className="inline-flex items-center gap-0.5">
            <button
              type="button"
              disabled={busyAction || index === 0}
              onClick={() => void onMove(index, -1)}
              aria-label={`เลื่อนคิว ${item.fullName} ขึ้น`}
              className="min-h-[30px] min-w-[28px] flex items-center justify-center rounded-md border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 disabled:opacity-30 text-slate-600 transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={busyAction || index === total - 1}
              onClick={() => void onMove(index, 1)}
              aria-label={`เลื่อนคิว ${item.fullName} ลง`}
              className="min-h-[30px] min-w-[28px] flex items-center justify-center rounded-md border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 disabled:opacity-30 text-slate-600 transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="font-mono font-bold text-sm tabular-nums text-[#164675] pl-1">
            {item.queueNumber}
          </span>
        </div>
      </td>

      {/* Inline Full Name */}
      <td className="py-2.5 px-2.5 min-w-[200px]">
        <input
          type="text"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => void commitName()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
          aria-label={`ชื่อ–นามสกุลคิว ${item.queueNumber}`}
          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-[#2878c2] focus:bg-white bg-transparent text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2878c2]/20 transition-colors"
        />
      </td>

      {/* Position Dropdown */}
      <td className="py-2.5 px-2.5 w-60">
        <select
          aria-label={`เลือกตำแหน่งของ ${item.fullName}`}
          value={positionSelectValue}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              void onUpdateFields(item.id, { positionId: '', positionTitle: '' });
              return;
            }
            const picked = positions.find((p) => p.id === val);
            if (picked) {
              void onUpdateFields(item.id, {
                positionId: picked.id,
                positionTitle: formatPositionLabel(picked),
              });
            }
          }}
          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
        >
          <option value="">— เลือกตำแหน่ง —</option>
          {!matchedPosition && item.positionTitle && (
            <option value="__custom__">{item.positionTitle}</option>
          )}
          {positions.map((pos) => (
            <option key={pos.id} value={pos.id}>
              {formatPositionLabel(pos)}
            </option>
          ))}
        </select>
      </td>

      {/* Smart Vacant-Slot Affiliation Dropdown */}
      <td className="py-2.5 px-2.5 w-72">
        <select
          aria-label={`เลือกสังกัดที่ว่างให้ ${item.fullName}`}
          value={item.unitId}
          onChange={(e) => void onUpdateFields(item.id, { unitId: e.target.value })}
          className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 ${
            item.unitId
              ? 'border-indigo-200 bg-indigo-50/40 text-indigo-950 font-medium'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          <option value="">— รอเลือกสังกัดที่โต๊ะ —</option>
          {openUnits.length > 0 && (
            <optgroup label="สังกัดที่ยังมีอัตราว่าง">
              {openUnits.map((slot) => {
                const isSelected = slot.unit.id === item.unitId;
                const statusText =
                  slot.remaining > 0
                    ? `ว่าง ${slot.remaining}/${slot.quota}`
                    : isSelected
                    ? `เต็มแล้ว ${slot.assigned}/${slot.quota} (เลือกอยู่)`
                    : `เต็มแล้ว ${slot.assigned}/${slot.quota}`;
                return (
                  <option key={slot.unit.id} value={slot.unit.id}>
                    {slot.unit.name} ({statusText})
                  </option>
                );
              })}
            </optgroup>
          )}
          {fullUnits.length > 0 && (
            <optgroup label="สังกัดที่เต็มแล้ว (ไม่ว่าง)">
              {fullUnits.map((slot) => (
                <option key={slot.unit.id} value={slot.unit.id} disabled>
                  {slot.unit.name} (เต็มแล้ว {slot.assigned}/{slot.quota})
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </td>

      {/* Status */}
      <td className="py-2.5 px-2.5 w-36">
        <select
          aria-label={`เปลี่ยนสถานะของ ${item.fullName}`}
          value={item.status}
          onChange={(e) => void onUpdateStatus(item.id, e.target.value as QueueStatus)}
          className={`w-full min-h-[38px] px-2 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none ${
            STATUS_STYLE[item.status]
          }`}
        >
          <option value="waiting">รอเรียก</option>
          <option value="calling">กำลังรายงานตัว</option>
          <option value="completed">เสร็จสิ้น</option>
        </select>
      </td>

      {/* Actions */}
      <td className="py-2.5 px-3 text-right w-48">
        <div className="inline-flex items-center justify-end gap-1.5">
          {isCalling ? (
            <>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void onRecall(item.id)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>เรียกซ้ำ</span>
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void onUpdateStatus(item.id, 'completed')}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>เสร็จ</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void onCallSpecific(item.id)}
              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 text-[#194f82] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>เรียกคิว</span>
            </button>
          )}
          <button
            type="button"
            disabled={busyAction}
            onClick={() => onRequestDelete(item)}
            aria-label={`ลบคิว ${item.fullName}`}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
};

function parseBulkQueueRows(
  raw: string,
  positions: PositionItem[]
): { fullName: string; positionId?: string; positionTitle?: string }[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.includes('\t')
        ? line.split('\t').map((p) => p.trim())
        : line.includes('|')
        ? line.split('|').map((p) => p.trim())
        : [line];
      const fullName = parts[0] || '';
      const rawPos = parts[1] || '';
      if (!rawPos) {
        return { fullName };
      }
      const matched = positions.find(
        (p) =>
          p.title.toLowerCase() === rawPos.toLowerCase() ||
          formatPositionLabel(p).toLowerCase() === rawPos.toLowerCase()
      );
      if (matched) {
        return {
          fullName,
          positionId: matched.id,
          positionTitle: formatPositionLabel(matched),
        };
      }
      return {
        fullName,
        positionTitle: rawPos,
      };
    })
    .filter((r) => r.fullName.length > 0);
}

export const AdminQueueTab: React.FC<AdminQueueTabProps> = ({
  queue,
  positions,
  units,
  tvDisplayMode,
  onNavigateTab,
  onChangeTvDisplayMode,
  onCallNext,
  onCallSpecific,
  onRecall,
  onUpdateStatus,
  onUpdateQueueFields,
  onReorderQueue,
  onDeleteQueue,
  onBulkDeleteQueue,
  onClearAllQueue,
  onAddQueue,
  onBulkAddQueue,
}) => {
  const [showTvPreview, setShowTvPreview] = useState(true);
  const [showVacantBoard, setShowVacantBoard] = useState(false);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [pendingDelete, setPendingDelete] = useState<QueueEntry | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [previewLoopIdx, setPreviewLoopIdx] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(queue.map((q) => q.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [queue]);

  // Quick-add row state
  const [newName, setNewName] = useState('');
  const [newPositionId, setNewPositionId] = useState('');
  const [newUnitId, setNewUnitId] = useState('');

  // Drag-and-drop state
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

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

  // Compute live remaining vacant slots across all units
  const unitSlotList = useMemo<UnitSlotStatus[]>(() => {
    const assignedCounts = new Map<string, number>();
    queue.forEach((entry) => {
      if (entry.unitId) {
        assignedCounts.set(entry.unitId, (assignedCounts.get(entry.unitId) || 0) + 1);
      }
    });
    return units.map((unit) => {
      const quota = typeof unit.vacantSlots === 'number' ? unit.vacantSlots : 1;
      const assigned = assignedCounts.get(unit.id) || 0;
      const remaining = Math.max(0, quota - assigned);
      return { unit, quota, assigned, remaining };
    });
  }, [units, queue]);

  const vacantSummary = useMemo(() => {
    const openList = unitSlotList.filter((s) => s.remaining > 0);
    const totalRemaining = openList.reduce((sum, s) => sum + s.remaining, 0);
    const totalQuota = unitSlotList.reduce((sum, s) => sum + s.quota, 0);
    const assignedQueueCount = queue.filter((q) => Boolean(q.unitId)).length;
    return { openList, totalRemaining, totalQuota, assignedQueueCount };
  }, [unitSlotList, queue]);

  const parsedBulkRows = useMemo(
    () => parseBulkQueueRows(bulkText, positions),
    [bulkText, positions]
  );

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

  const handleQuickAddRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const pickedPos = positions.find((p) => p.id === newPositionId);
    await runAction(() =>
      onAddQueue({
        fullName: newName.trim(),
        positionId: pickedPos?.id,
        positionTitle: pickedPos ? formatPositionLabel(pickedPos) : undefined,
        personnelType: 'civil_servant',
        batchCode: '',
        unitId: newUnitId || '',
      })
    );
    setNewName('');
    setNewUnitId('');
  };

  const handleBulkImport = async () => {
    if (parsedBulkRows.length === 0) return;
    await runAction(() => onBulkAddQueue(parsedBulkRows));
    setBulkText('');
    setShowBulkPaste(false);
  };

  const handleMoveRow = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= queue.length) return;
    const next = [...queue];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    await runAction(() => onReorderQueue(next));
  };

  const handleDropRow = async (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    const next = [...queue];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setDragIdx(null);
    setDragOverIdx(null);
    await runAction(() => onReorderQueue(next));
  };

  const quickAddOpenUnits = useMemo(
    () => unitSlotList.filter((s) => s.remaining > 0),
    [unitSlotList]
  );

  return (
    <div className="space-y-5">
      {/* Live Queue Control Bar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">
              สถานะหน้าจอแสดงคิวปัจจุบัน (ซิงก์แบบ Real-time ข้ามเครื่องไปยัง /tv)
            </div>
            {currentQueue ? (
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-3xl font-bold text-[#2878c2] tabular-nums">
                  {currentQueue.queueNumber}
                </span>
                <span className="text-lg font-semibold text-slate-900">
                  {currentQueue.fullName}
                </span>
                {currentQueue.positionTitle && (
                  <span className="text-sm text-violet-700 font-medium">
                    · {currentQueue.positionTitle}
                  </span>
                )}
                <span className="text-sm text-indigo-700 font-medium">
                  · {currentUnit ? currentUnit.name : 'รอเลือกสังกัด'}
                </span>
              </div>
            ) : (
              <div className="text-lg font-semibold text-slate-700">
                ยังไม่มีคิวที่กำลังเรียกรายงานตัว
              </div>
            )}
            <div className="text-xs text-slate-500 tabular-nums pt-0.5">
              ทั้งหมด {queue.length} คน · รอเรียก {waitingCount} คน · เลือกสังกัดแล้ว{' '}
              {vacantSummary.assignedQueueCount} คน · เสร็จสิ้น {completedCount} คน
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={waitingCount === 0 || busyAction}
              onClick={() => void runAction(onCallNext)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Megaphone className="w-4 h-4" />
              <span>เรียกคิวถัดไป</span>
            </button>

            <button
              type="button"
              disabled={!currentQueue || busyAction}
              onClick={() => currentQueue && void runAction(() => onRecall(currentQueue.id))}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-900 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <BellRing className="w-4 h-4 text-amber-600" />
              <span>เรียกซ้ำ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTvPreview((v) => !v)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showTvPreview
                  ? 'border-[#2878c2]/40 bg-[#eff6fc] text-[#194f82]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>{showTvPreview ? 'ซ่อนพรีวิวทีวี' : 'พรีวิวทีวี'}</span>
            </button>
          </div>
        </div>

        {/* TV Mode Switcher */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <strong className="text-slate-800">โหมดหน้าจอทีวี (/tv):</strong>{' '}
            สลับเป็นโหมดวนรายชื่อและสังกัดอัตโนมัติได้ทันทีหลังเรียกคิวครบ
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void runAction(() => onChangeTvDisplayMode('live'))}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                tvDisplayMode === 'live'
                  ? 'bg-[#2878c2] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>เรียกคิวสด</span>
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void runAction(() => onChangeTvDisplayMode('loop'))}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                tvDisplayMode === 'loop'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>วนรายชื่อและสังกัด</span>
            </button>
          </div>
        </div>
      </section>

      {/* Embedded Live TV Preview Panel */}
      {showTvPreview && (
        <section className="rounded-2xl bg-[#091829] text-white border border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-[#0d2138] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-sky-200">
              <Monitor className="w-4 h-4 text-amber-300" />
              <span>
                พรีวิวจอทีวี (
                {tvDisplayMode === 'loop' ? 'โหมดวนรายชื่อและสังกัดอัตโนมัติ' : 'โหมดเรียกคิวสด'})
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
            <div className="lg:col-span-8 rounded-2xl bg-[#10253d] border border-white/15 p-5 flex flex-col justify-center">
              {activePreviewEntry ? (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tracking-wide">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 font-mono text-xs font-bold text-amber-300 tabular-nums">
                        คิว {activePreviewEntry.queueNumber}
                      </span>
                      <span className={tvDisplayMode === 'loop' ? 'text-amber-300' : 'text-sky-300'}>
                        {tvDisplayMode === 'loop'
                          ? `วนอัตโนมัติ ${(previewLoopIdx % queue.length) + 1}/${queue.length}`
                          : `เรียกเมื่อ ${activePreviewEntry.calledAt || '--:--'} น.`}
                      </span>
                    </div>
                    {tvDisplayMode === 'live' && activePreviewEntry.recallCount > 0 && (
                      <span className="text-amber-300">
                        เรียกซ้ำครั้งที่ {activePreviewEntry.recallCount}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                      {activePreviewEntry.fullName}
                    </div>
                    {activePreviewEntry.positionTitle && (
                      <div className="text-sm sm:text-base text-sky-200 truncate">
                        ตำแหน่ง {activePreviewEntry.positionTitle}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl bg-[#0a1a2b] border border-sky-400/25 px-4 py-3">
                    <div className="text-xs font-medium text-sky-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      <span>สังกัด / หน่วยงานที่ได้รับการบรรจุ</span>
                    </div>
                    <div className="text-lg sm:text-xl font-bold text-white mt-0.5">
                      {activePreviewUnit ? activePreviewUnit.name : 'อยู่ระหว่างเลือกสังกัดที่โต๊ะเจ้าหน้าที่'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full py-6 text-center space-y-1">
                  <div className="text-base font-semibold text-slate-200">
                    {queue.length === 0
                      ? 'กรอกชื่อและตำแหน่งลงในตารางด้านล่างเพื่อเริ่มต้น'
                      : 'กด “เรียกคิวถัดไป” หรือสลับเป็น “วนรายชื่อและสังกัด”'}
                  </div>
                  <p className="text-xs text-slate-400">
                    หน้าจอทีวี /tv จะอัปเดตหมายเลขคิว ชื่อ–นามสกุล ตำแหน่ง และสังกัดที่เลือกแบบเรียลไทม์
                  </p>
                </div>
              )}
            </div>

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
                            {u ? u.shortName : item.positionTitle || 'รอเลือกสังกัด'}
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

      {/* Live Vacant Affiliations Availability Strip */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-indigo-50/80 border-b border-indigo-200/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
            <span className="font-semibold text-indigo-950 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-indigo-700" />
              <span>สังกัดที่ยังมีอัตราว่างให้เลือกที่โต๊ะ:</span>
            </span>
            <span className="font-mono font-bold text-emerald-700 tabular-nums">
              ว่าง {vacantSummary.totalRemaining} / {vacantSummary.totalQuota} อัตรา
            </span>
            <span className="text-slate-500 tabular-nums">
              ({vacantSummary.openList.length} จาก {units.length} สังกัด)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('positions')}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-violet-200 bg-white hover:bg-violet-50 text-violet-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>ตารางตำแหน่ง ({positions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('units')}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>ตารางสังกัด ({units.length})</span>
            </button>
            {units.length > 0 && (
              <button
                type="button"
                onClick={() => setShowVacantBoard((v) => !v)}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
              >
                <span>{showVacantBoard ? 'ซ่อนรายการว่าง' : 'ดูสังกัดที่ว่าง'}</span>
                {showVacantBoard ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {showVacantBoard && (
          <div className="p-4 bg-white">
            {vacantSummary.openList.length === 0 ? (
              <p className="text-xs text-rose-700 font-medium text-center py-2">
                ไม่มีสังกัดที่มีอัตราว่างคงเหลือในขณะนี้ (สามารถเพิ่มโควตาได้ที่หน้า “ตารางสังกัด & อัตราว่าง”)
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {vacantSummary.openList.map((slot) => (
                  <div
                    key={slot.unit.id}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-slate-900 truncate">
                      {slot.unit.name}
                    </span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                      ว่าง {slot.remaining}/{slot.quota}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Editable & Reorderable Queue Spreadsheet Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 bg-[#eff6fc] border-b border-[#2878c2]/15 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#164675]">
              ตารางคิวรายงานตัว ({queue.length} คน) — กรอกแก้ไขและลากสลับลำดับได้
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              ลากไอคอนจุดด้านซ้ายหรือกดลูกศร ขึ้น/ลง เพื่อสลับลำดับคิว · ช่องสังกัดจะตัดยอดอัตราว่างให้อัตโนมัติและซิงก์ขึ้นทีวีทันที
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowBulkPaste((v) => !v)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              showBulkPaste
                ? 'border-[#2878c2] bg-[#2878c2] text-white'
                : 'border-[#2878c2]/30 bg-white hover:bg-[#eff6fc] text-[#164675]'
            }`}
          >
            <ClipboardPaste className="w-4 h-4" />
            <span>วางรายชื่อจาก Excel</span>
          </button>
        </div>

        {/* Optional Bulk Paste Panel for Queue */}
        {showBulkPaste && (
          <div className="p-4 sm:p-5 bg-sky-50/70 border-b border-sky-200 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#164675]">
                  วางรายชื่อผู้รายงานตัวทีละหลายแถวจาก Excel
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  วาง 1 คอลัมน์ (ชื่อ–นามสกุล) หรือ 2 คอลัมน์ (ชื่อ–นามสกุล [Tab] ตำแหน่ง) ระบบจะจับคู่กับตารางตำแหน่งให้อัตโนมัติ ส่วนสังกัดค่อยเลือกที่โต๊ะเจ้าหน้าที่ภายหลังได้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkPaste(false)}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                'นายธนพล ใจดี\tนักวิชาการตรวจเงินแผ่นดินปฏิบัติการ\nนางสาวปิยะดา รักษาธรรม\tนิติกรปฏิบัติการ'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2878c2]/25 focus:border-[#2878c2]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#164675] tabular-nums">
                ตรวจพบรายชื่อพร้อมนำเข้า {parsedBulkRows.length} คน
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkText('')}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                >
                  ล้างข้อความ
                </button>
                <button
                  type="button"
                  disabled={busyAction || parsedBulkRows.length === 0}
                  onClick={() => void handleBulkImport()}
                  className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold"
                >
                  {busyAction
                    ? 'กำลังนำเข้า...'
                    : `นำเข้าลงตารางคิว (${parsedBulkRows.length} คน)`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Inline Quick-Add Row Bar */}
        <form
          onSubmit={handleQuickAddRow}
          className="p-4 bg-slate-50/80 border-b border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
        >
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              เพิ่มแถวใหม่: ชื่อ–นามสกุล
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="พิมพ์ชื่อ–นามสกุล แล้วกด Enter"
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2878c2]/25 focus:border-[#2878c2]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ตำแหน่ง (จากตารางตำแหน่ง)
            </label>
            <select
              value={newPositionId}
              onChange={(e) => setNewPositionId(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
            >
              <option value="">— เลือกตำแหน่ง —</option>
              {positions.map((pos) => (
                <option key={pos.id} value={pos.id}>
                  {formatPositionLabel(pos)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              สังกัด (เว้นว่างไว้เลือกที่โต๊ะได้)
            </label>
            <select
              value={newUnitId}
              onChange={(e) => setNewUnitId(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            >
              <option value="">— รอเลือกสังกัดที่โต๊ะ —</option>
              {quickAddOpenUnits.map((slot) => (
                <option key={slot.unit.id} value={slot.unit.id}>
                  {slot.unit.name} (ว่าง {slot.remaining}/{slot.quota})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busyAction || !newName.trim()}
              className="w-full min-h-[40px] px-4 py-1.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มแถว</span>
            </button>
          </div>
        </form>

        {/* Bulk Selection & Clear All Bar */}
        <BulkActionBar
          entityLabel="คิวรายงานตัว"
          totalCount={queue.length}
          selectedCount={selectedIds.length}
          allSelected={queue.length > 0 && selectedIds.length === queue.length}
          busy={busyAction}
          onToggleSelectAll={() =>
            setSelectedIds((prev) =>
              prev.length === queue.length ? [] : queue.map((q) => q.id)
            )
          }
          onClearSelection={() => setSelectedIds([])}
          onConfirmDeleteSelected={() => runAction(() => onBulkDeleteQueue(selectedIds))}
          onConfirmClearAll={() => runAction(() => onClearAllQueue())}
        />

        {/* Data Grid */}
        {queue.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">ยังไม่มีรายชื่อในตารางคิวรายงานตัว</p>
            <p className="text-xs text-slate-500">
              พิมพ์ชื่อ–นามสกุลและเลือกตำแหน่งในแถบด้านบน หรือกด “วางรายชื่อจาก Excel” เพื่อนำเข้าหลายคนพร้อมกัน
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1080px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-1 w-10">
                    <span className="sr-only">เลือก</span>
                  </th>
                  <th className="py-3 px-3 w-40">สลับลำดับ / คิว</th>
                  <th className="py-3 px-2.5">ชื่อ–นามสกุล</th>
                  <th className="py-3 px-2.5 w-60">ตำแหน่ง</th>
                  <th className="py-3 px-2.5 w-72">สังกัดที่เลือก (เฉพาะที่ยังว่าง)</th>
                  <th className="py-3 px-2.5 w-36">สถานะ</th>
                  <th className="py-3 px-3 text-right w-48">คำสั่งเรียกคิว</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {queue.map((item, idx) => (
                  <InlineQueueRow
                    key={item.id}
                    item={item}
                    index={idx}
                    total={queue.length}
                    positions={positions}
                    unitSlotList={unitSlotList}
                    selected={selectedIds.includes(item.id)}
                    busyAction={busyAction}
                    isDragging={dragIdx === idx}
                    isDragOver={dragOverIdx === idx && dragIdx !== idx}
                    onToggleSelect={(id) =>
                      setSelectedIds((prev) =>
                        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                      )
                    }
                    onDragStart={(i) => setDragIdx(i)}
                    onDragOver={(e, i) => {
                      e.preventDefault();
                      if (dragOverIdx !== i) setDragOverIdx(i);
                    }}
                    onDrop={(i) => void handleDropRow(i)}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    onMove={handleMoveRow}
                    onUpdateFields={(id, patch) => runAction(() => onUpdateQueueFields(id, patch))}
                    onUpdateStatus={(id, status) => runAction(() => onUpdateStatus(id, status))}
                    onCallSpecific={(id) => runAction(() => onCallSpecific(id))}
                    onRecall={(id) => runAction(() => onRecall(id))}
                    onRequestDelete={setPendingDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
              ต้องการลบคิว <strong>{pendingDelete.queueNumber} ({pendingDelete.fullName})</strong>{' '}
              ออกจากรายการใช่หรือไม่ (หากเลือกสังกัดไว้แล้ว ระบบจะคืนอัตราว่างให้โดยอัตโนมัติ)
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
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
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
