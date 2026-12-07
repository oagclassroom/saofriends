import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  ClipboardPaste,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PositionItem, QueueEntry } from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminPositionsTabProps {
  positions: PositionItem[];
  queue: QueueEntry[];
  onSavePosition: (item: PositionItem) => Promise<void> | void;
  onBulkAddPositions: (rows: { title: string; level?: string }[]) => Promise<void> | void;
  onReorderPositions: (ordered: PositionItem[]) => Promise<void> | void;
  onDeletePosition: (positionId: string) => Promise<void> | void;
  onBulkDeletePositions: (ids: string[]) => Promise<void> | void;
  onClearAllPositions: () => Promise<void> | void;
}

interface InlinePositionRowProps {
  item: PositionItem;
  index: number;
  total: number;
  usageCount: number;
  selected: boolean;
  busy: boolean;
  canReorder: boolean;
  onToggleSelect: (id: string) => void;
  onCommit: (next: PositionItem) => Promise<void>;
  onMove: (index: number, delta: -1 | 1) => Promise<void>;
  onRequestDelete: (item: PositionItem) => void;
}

const InlinePositionRow: React.FC<InlinePositionRowProps> = ({
  item,
  index,
  total,
  usageCount,
  selected,
  busy,
  canReorder,
  onToggleSelect,
  onCommit,
  onMove,
  onRequestDelete,
}) => {
  const [titleDraft, setTitleDraft] = useState(item.title);
  const [levelDraft, setLevelDraft] = useState(item.level);

  useEffect(() => {
    setTitleDraft(item.title);
    setLevelDraft(item.level);
  }, [item.title, item.level]);

  const commitIfChanged = async () => {
    const trimmedTitle = titleDraft.trim();
    const trimmedLevel = levelDraft.trim();
    if (!trimmedTitle) {
      setTitleDraft(item.title);
      return;
    }
    if (trimmedTitle === item.title && trimmedLevel === item.level) return;
    await onCommit({
      ...item,
      title: trimmedTitle,
      level: trimmedLevel,
    });
  };

  return (
    <tr className={`transition-colors ${selected ? 'bg-violet-50/70' : 'hover:bg-violet-50/35'}`}>
      <td className="py-2.5 pl-4 pr-1 w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(item.id)}
          aria-label={`เลือกตำแหน่ง ${item.title}`}
          className="w-4 h-4 rounded accent-violet-700 cursor-pointer"
        />
      </td>
      <td className="py-2.5 px-3 w-28">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums w-6 text-right">
            {index + 1}
          </span>
          {canReorder && (
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={busy || index === 0}
                onClick={() => void onMove(index, -1)}
                aria-label={`เลื่อนตำแหน่ง ${item.title} ขึ้น`}
                className="min-h-[32px] min-w-[30px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-violet-50 hover:border-violet-300 disabled:opacity-30 text-slate-600 transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={busy || index === total - 1}
                onClick={() => void onMove(index, 1)}
                aria-label={`เลื่อนตำแหน่ง ${item.title} ลง`}
                className="min-h-[32px] min-w-[30px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-violet-50 hover:border-violet-300 disabled:opacity-30 text-slate-600 transition-colors"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </td>

      <td className="py-2.5 px-3">
        <input
          type="text"
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onBlur={() => void commitIfChanged()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          aria-label={`ชื่อตำแหน่งลำดับที่ ${index + 1}`}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-violet-500 focus:bg-white bg-transparent text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-colors"
        />
      </td>

      <td className="py-2.5 px-3 w-52">
        <input
          type="text"
          value={levelDraft}
          onChange={(e) => setLevelDraft(e.target.value)}
          onBlur={() => void commitIfChanged()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          placeholder="เช่น ปฏิบัติการ"
          aria-label={`ระดับของตำแหน่ง ${item.title}`}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-violet-500 focus:bg-white bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-colors"
        />
      </td>

      <td className="py-2.5 px-3 w-36 text-right font-mono text-xs text-slate-600 tabular-nums">
        {usageCount > 0 ? (
          <span className="font-semibold text-violet-700">{usageCount} คนในคิว</span>
        ) : (
          <span className="text-slate-400">0 คน</span>
        )}
      </td>

      <td className="py-2.5 px-3 w-16 text-right">
        <button
          type="button"
          disabled={busy}
          onClick={() => onRequestDelete(item)}
          aria-label={`ลบตำแหน่ง ${item.title}`}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  );
};

function parseBulkPositions(raw: string): { title: string; level: string }[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      // Support Tab (Excel/Google Sheets), pipe, or comma separated
      const parts = line.includes('\t')
        ? line.split('\t')
        : line.includes('|')
        ? line.split('|')
        : [line];
      const title = (parts[0] || '').trim();
      const level = (parts[1] || '').trim();
      return { title, level };
    })
    .filter((row) => row.title.length > 0);
}

export const AdminPositionsTab: React.FC<AdminPositionsTabProps> = ({
  positions,
  queue,
  onSavePosition,
  onBulkAddPositions,
  onReorderPositions,
  onDeletePosition,
  onBulkDeletePositions,
  onClearAllPositions,
}) => {
  const [search, setSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newLevel, setNewLevel] = useState('');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PositionItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(positions.map((p) => p.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [positions]);

  const usageByPositionId = useMemo(() => {
    const counts = new Map<string, number>();
    queue.forEach((entry) => {
      if (entry.positionId) {
        counts.set(entry.positionId, (counts.get(entry.positionId) || 0) + 1);
      }
    });
    return counts;
  }, [queue]);

  const filteredPositions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return positions;
    return positions.filter(
      (p) => p.title.toLowerCase().includes(q) || p.level.toLowerCase().includes(q)
    );
  }, [positions, search]);

  const parsedBulk = useMemo(() => parseBulkPositions(bulkText), [bulkText]);

  const runBusy = async (fn: () => Promise<void> | void) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const maxOrder = positions.reduce((max, p) => Math.max(max, p.orderIndex || 0), 0);
    const nextItem: PositionItem = {
      id: `pos-${Date.now()}`,
      title: newTitle.trim(),
      level: newLevel.trim(),
      orderIndex: maxOrder + 1,
    };
    await runBusy(() => onSavePosition(nextItem));
    setNewTitle('');
    setNewLevel('');
  };

  const handleBulkImport = async () => {
    if (parsedBulk.length === 0) return;
    await runBusy(() => onBulkAddPositions(parsedBulk));
    setBulkText('');
    setShowBulkPaste(false);
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= positions.length) return;
    const next = [...positions];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    await runBusy(() => onReorderPositions(next));
  };

  const isSearching = search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Summary & Quick Action Bar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ตารางข้อมูลตำแหน่ง (สำหรับเลือกในหน้าคิวรายงานตัว)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
              ตำแหน่งทั้งหมด {positions.length} รายการ · กดพิมพ์แก้ในตารางได้ทันที หรือวางหลายบรรทัดจาก Excel
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาตำแหน่ง..."
                className="min-h-[40px] w-48 sm:w-56 pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowBulkPaste((v) => !v)}
              className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showBulkPaste
                  ? 'border-violet-300 bg-violet-50 text-violet-900'
                  : 'border-slate-200 bg-white hover:bg-violet-50/60 text-slate-800'
              }`}
            >
              <ClipboardPaste className="w-4 h-4 text-violet-600" />
              <span>วางหลายแถวจาก Excel</span>
            </button>
          </div>
        </div>

        {/* Inline Quick-Add Form */}
        <form
          onSubmit={handleQuickAdd}
          className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ชื่อตำแหน่ง
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="เช่น นักวิชาการตรวจเงินแผ่นดินปฏิบัติการ"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ระดับ / สายงาน (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value)}
              placeholder="เช่น ปฏิบัติการ หรือ ปฏิบัติงาน"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy || !newTitle.trim()}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มตำแหน่ง</span>
            </button>
          </div>
        </form>

        {/* Bulk Paste Drawer */}
        {showBulkPaste && (
          <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-violet-950">
                  วางรายชื่อตำแหน่งทีละหลายบรรทัด (Copy จาก Excel / Word ได้ทันที)
                </div>
                <p className="text-xs text-violet-900/75 mt-0.5">
                  พิมพ์ 1 ตำแหน่งต่อ 1 บรรทัด หรือคัดลอก 2 คอลัมน์ (ชื่อตำแหน่ง และ ระดับ) จาก Excel มาวางได้เลย
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkPaste(false)}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-violet-700 hover:bg-violet-100"
                aria-label="ปิดหน้าต่างวางข้อมูล"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                'นักวิชาการตรวจเงินแผ่นดิน\tปฏิบัติการ\nนักทรัพยากรบุคคล\tปฏิบัติการ\nนิติกร\tปฏิบัติการ\nเจ้าพนักงานธุรการ\tปฏิบัติงาน'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 bg-white text-sm font-sans focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-violet-900 tabular-nums">
                ตรวจพบข้อมูลพร้อมนำเข้า {parsedBulk.length} ตำแหน่ง
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkText('')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-violet-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  ล้างข้อความ
                </button>
                <button
                  type="button"
                  disabled={busy || parsedBulk.length === 0}
                  onClick={() => void handleBulkImport()}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-violet-700 hover:bg-violet-800 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  {busy ? 'กำลังนำเข้า...' : `นำเข้าทั้งหมด (${parsedBulk.length} รายการ)`}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Positions Spreadsheet Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-violet-50 border-b border-violet-200/70 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-semibold text-violet-950 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-violet-700" />
            <span>รายการตำแหน่งทั้งหมด ({filteredPositions.length})</span>
          </h3>
          <span className="text-xs text-violet-900/75">
            คลิกแก้ไขข้อความในช่องตารางแล้วกด Enter หรือคลิกออกเพื่อบันทึกอัตโนมัติ
          </span>
        </div>

        <BulkActionBar
          entityLabel="ตำแหน่ง"
          totalCount={positions.length}
          selectedCount={selectedIds.length}
          allSelected={
            filteredPositions.length > 0 &&
            filteredPositions.every((p) => selectedIds.includes(p.id))
          }
          busy={busy}
          onToggleSelectAll={() => {
            const visibleIds = filteredPositions.map((p) => p.id);
            const allVisibleSelected =
              visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
            if (allVisibleSelected) {
              setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
            } else {
              setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
            }
          }}
          onClearSelection={() => setSelectedIds([])}
          onConfirmDeleteSelected={() => runBusy(() => onBulkDeletePositions(selectedIds))}
          onConfirmClearAll={() => runBusy(() => onClearAllPositions())}
        />

        {filteredPositions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">
              {isSearching ? 'ไม่พบตำแหน่งที่ค้นหา' : 'ยังไม่มีข้อมูลตำแหน่งในระบบ'}
            </p>
            <p className="text-xs text-slate-500">
              {isSearching
                ? 'ลองพิมพ์คำค้นหาใหม่อีกครั้ง'
                : 'พิมพ์เพิ่มตำแหน่งด้านบน หรือกดปุ่ม “วางหลายแถวจาก Excel” เพื่อนำเข้าทั้งหมดในครั้งเดียว'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-1 w-10">
                    <span className="sr-only">เลือก</span>
                  </th>
                  <th className="py-3 px-3 w-28">ลำดับ</th>
                  <th className="py-3 px-3">ชื่อตำแหน่ง</th>
                  <th className="py-3 px-3 w-52">ระดับ / สายงาน</th>
                  <th className="py-3 px-3 w-36 text-right">ใช้งานในคิว</th>
                  <th className="py-3 px-3 w-16 text-right">ลบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPositions.map((item, idx) => (
                  <InlinePositionRow
                    key={item.id}
                    item={item}
                    index={idx}
                    total={filteredPositions.length}
                    usageCount={usageByPositionId.get(item.id) || 0}
                    selected={selectedIds.includes(item.id)}
                    busy={busy}
                    canReorder={!isSearching}
                    onToggleSelect={(id) =>
                      setSelectedIds((prev) =>
                        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                      )
                    }
                    onCommit={async (next) => {
                      await runBusy(() => onSavePosition(next));
                    }}
                    onMove={handleMove}
                    onRequestDelete={setPendingDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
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
            <h3 className="text-base font-semibold text-slate-900">ยืนยันการลบตำแหน่ง?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ต้องการลบตำแหน่ง <strong>{pendingDelete.title}</strong> ออกจากตัวเลือกใช่หรือไม่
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
                  void runBusy(() => onDeletePosition(id));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
              >
                ลบตำแหน่ง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
