import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  ClipboardPaste,
  Edit3,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { HousingStatus, QueueEntry, UnitInfo } from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminUnitsTabProps {
  units: UnitInfo[];
  queue: QueueEntry[];
  onSaveUnit: (unit: UnitInfo) => Promise<void> | void;
  onBulkAddUnits: (
    rows: { name: string; shortName?: string; province?: string; vacantSlots?: number }[]
  ) => Promise<void> | void;
  onReorderUnits: (ordered: UnitInfo[]) => Promise<void> | void;
  onDeleteUnit: (unitId: string) => Promise<void> | void;
  onBulkDeleteUnits: (ids: string[]) => Promise<void> | void;
  onClearAllUnits: () => Promise<void> | void;
}

const EMPTY_UNIT: Omit<UnitInfo, 'id'> = {
  name: '',
  shortName: '',
  province: '',
  region: 'ส่วนกลาง',
  housingStatus: 'none',
  housingDetails: '',
  rentAllowanceSummary:
    'กรณีบรรจุครั้งแรกยังไม่มีสิทธิเบิกค่าเช่าบ้าน แต่สามารถยื่นคำร้องขอเข้าพักบ้านพักราชการได้ตามเกณฑ์ของหน่วย',
  employeeHousingNote: '',
  coordinatorName: '',
  coordinatorRole: 'นักทรัพยากรบุคคลชำนาญการ',
  coordinatorPhone: '',
  mapsUrl: '',
  address: '',
  vacantSlots: 1,
};

interface InlineUnitRowProps {
  unit: UnitInfo;
  index: number;
  total: number;
  assignedCount: number;
  selected: boolean;
  busy: boolean;
  canReorder: boolean;
  onToggleSelect: (id: string) => void;
  onCommitUnit: (next: UnitInfo) => Promise<void>;
  onMove: (index: number, delta: -1 | 1) => Promise<void>;
  onEditDetails: (unit: UnitInfo) => void;
  onRequestDelete: (unit: UnitInfo) => void;
}

const InlineUnitRow: React.FC<InlineUnitRowProps> = ({
  unit,
  index,
  total,
  assignedCount,
  selected,
  busy,
  canReorder,
  onToggleSelect,
  onCommitUnit,
  onMove,
  onEditDetails,
  onRequestDelete,
}) => {
  const [nameDraft, setNameDraft] = useState(unit.name);
  const [provinceDraft, setProvinceDraft] = useState(unit.province);
  const quota = typeof unit.vacantSlots === 'number' ? unit.vacantSlots : 1;
  const [quotaDraft, setQuotaDraft] = useState(String(quota));

  useEffect(() => {
    setNameDraft(unit.name);
    setProvinceDraft(unit.province);
    setQuotaDraft(String(typeof unit.vacantSlots === 'number' ? unit.vacantSlots : 1));
  }, [unit.name, unit.province, unit.vacantSlots]);

  const remaining = quota - assignedCount;

  const commitTextFields = async () => {
    const trimmedName = nameDraft.trim();
    const trimmedProvince = provinceDraft.trim();
    if (!trimmedName) {
      setNameDraft(unit.name);
      return;
    }
    if (trimmedName === unit.name && trimmedProvince === unit.province) return;
    await onCommitUnit({
      ...unit,
      name: trimmedName,
      shortName:
        unit.shortName === unit.name || !unit.shortName.trim() ? trimmedName : unit.shortName,
      province: trimmedProvince,
    });
  };

  const commitQuota = async (nextVal: number) => {
    const clamped = Math.max(0, Math.min(500, Math.floor(nextVal)));
    setQuotaDraft(String(clamped));
    if (clamped === quota) return;
    await onCommitUnit({
      ...unit,
      vacantSlots: clamped,
    });
  };

  return (
    <tr className={`transition-colors ${selected ? 'bg-indigo-50/70' : 'hover:bg-indigo-50/35'}`}>
      <td className="py-2.5 pl-4 pr-1 w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(unit.id)}
          aria-label={`เลือกสังกัด ${unit.name}`}
          className="w-4 h-4 rounded accent-indigo-700 cursor-pointer"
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
                aria-label={`เลื่อนสังกัด ${unit.name} ขึ้น`}
                className="min-h-[32px] min-w-[30px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-300 disabled:opacity-30 text-slate-600 transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={busy || index === total - 1}
                onClick={() => void onMove(index, 1)}
                aria-label={`เลื่อนสังกัด ${unit.name} ลง`}
                className="min-h-[32px] min-w-[30px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-300 disabled:opacity-30 text-slate-600 transition-colors"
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
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => void commitTextFields()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
          aria-label={`ชื่อสังกัดลำดับที่ ${index + 1}`}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-indigo-500 focus:bg-white bg-transparent text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
        />
      </td>

      <td className="py-2.5 px-3 w-40">
        <input
          type="text"
          value={provinceDraft}
          onChange={(e) => setProvinceDraft(e.target.value)}
          onBlur={() => void commitTextFields()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
          placeholder="ไม่ระบุ"
          aria-label={`จังหวัดของสังกัด ${unit.name}`}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-transparent hover:border-slate-200 focus:border-indigo-500 focus:bg-white bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
        />
      </td>

      <td className="py-2.5 px-3 w-40">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={busy || quota <= 0}
            onClick={() => void commitQuota(quota - 1)}
            aria-label={`ลดอัตราว่างของ ${unit.name}`}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 text-slate-700"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            type="number"
            min={0}
            max={500}
            value={quotaDraft}
            onChange={(e) => setQuotaDraft(e.target.value)}
            onBlur={() => {
              const parsed = Number.parseInt(quotaDraft, 10);
              void commitQuota(Number.isNaN(parsed) ? quota : parsed);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
            aria-label={`จำนวนอัตราว่างของ ${unit.name}`}
            className="w-14 min-h-[34px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-center font-mono text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
          />
          <button
            type="button"
            disabled={busy || quota >= 500}
            onClick={() => void commitQuota(quota + 1)}
            aria-label={`เพิ่มอัตราว่างของ ${unit.name}`}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 text-slate-700"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>

      <td className="py-2.5 px-3 w-44 text-xs font-mono tabular-nums">
        {remaining > 0 ? (
          <div className="text-emerald-700 font-semibold">
            ว่างอีก {remaining} <span className="text-slate-400 font-normal">({assignedCount}/{quota})</span>
          </div>
        ) : remaining === 0 ? (
          <div className="text-rose-700 font-semibold">
            เต็มแล้ว <span className="text-rose-500/80 font-normal">({assignedCount}/{quota})</span>
          </div>
        ) : (
          <div className="text-amber-700 font-semibold">
            เกินโควตา {Math.abs(remaining)} <span className="text-slate-500 font-normal">({assignedCount}/{quota})</span>
          </div>
        )}
      </td>

      <td className="py-2.5 px-3 w-44 text-right">
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onEditDetails(unit)}
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
            <span>บ้านพัก/พิกัด</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRequestDelete(unit)}
            aria-label={`ลบ ${unit.name}`}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
};

function parseBulkUnits(
  raw: string
): { name: string; province: string; vacantSlots: number }[] {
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

      const name = parts[0] || '';
      let province = '';
      let vacantSlots = 1;

      if (parts.length === 2) {
        const maybeNum = Number.parseInt(parts[1], 10);
        if (!Number.isNaN(maybeNum) && /^\d+$/.test(parts[1])) {
          vacantSlots = Math.max(0, Math.min(500, maybeNum));
        } else {
          province = parts[1];
        }
      } else if (parts.length >= 3) {
        province = parts[1] || '';
        const maybeNum = Number.parseInt(parts[2], 10);
        if (!Number.isNaN(maybeNum)) {
          vacantSlots = Math.max(0, Math.min(500, maybeNum));
        }
      }

      return { name, province, vacantSlots };
    })
    .filter((row) => row.name.length > 0);
}

export const AdminUnitsTab: React.FC<AdminUnitsTabProps> = ({
  units,
  queue,
  onSaveUnit,
  onBulkAddUnits,
  onReorderUnits,
  onDeleteUnit,
  onBulkDeleteUnits,
  onClearAllUnits,
}) => {
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newProvince, setNewProvince] = useState('');
  const [newSlots, setNewSlots] = useState('1');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [editingUnit, setEditingUnit] = useState<UnitInfo | null>(null);
  const [pendingDeleteUnit, setPendingDeleteUnit] = useState<UnitInfo | null>(null);
  const [formState, setFormState] = useState<Omit<UnitInfo, 'id'>>(EMPTY_UNIT);

  useEffect(() => {
    const valid = new Set(units.map((u) => u.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [units]);

  const assignedCountMap = useMemo(() => {
    const map = new Map<string, number>();
    queue.forEach((entry) => {
      if (entry.unitId) {
        map.set(entry.unitId, (map.get(entry.unitId) || 0) + 1);
      }
    });
    return map;
  }, [queue]);

  const summaryStats = useMemo(() => {
    let totalSlots = 0;
    let totalAssigned = 0;
    let totalRemaining = 0;
    let openUnitsCount = 0;

    units.forEach((u) => {
      const quota = typeof u.vacantSlots === 'number' ? u.vacantSlots : 1;
      const assigned = assignedCountMap.get(u.id) || 0;
      const rem = Math.max(0, quota - assigned);
      totalSlots += quota;
      totalAssigned += assigned;
      totalRemaining += rem;
      if (rem > 0) openUnitsCount += 1;
    });

    return { totalSlots, totalAssigned, totalRemaining, openUnitsCount };
  }, [units, assignedCountMap]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return units;
    return units.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.province.toLowerCase().includes(q)
    );
  }, [units, search]);

  const parsedBulk = useMemo(() => parseBulkUnits(bulkText), [bulkText]);
  const parsedBulkTotalSlots = useMemo(
    () => parsedBulk.reduce((sum, r) => sum + r.vacantSlots, 0),
    [parsedBulk]
  );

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
    if (!newName.trim()) return;
    const parsedSlots = Number.parseInt(newSlots, 10);
    const slots = Number.isNaN(parsedSlots) ? 1 : Math.max(0, Math.min(500, parsedSlots));
    const maxOrder = units.reduce(
      (max, item, idx) =>
        Math.max(max, typeof item.orderIndex === 'number' ? item.orderIndex : idx + 1),
      0
    );
    const trimmedName = newName.trim();
    const unitToSave: UnitInfo = {
      id: `unit-${Date.now()}`,
      ...EMPTY_UNIT,
      name: trimmedName,
      shortName: trimmedName,
      province: newProvince.trim(),
      vacantSlots: slots,
      orderIndex: maxOrder + 1,
    };
    await runBusy(() => onSaveUnit(unitToSave));
    setNewName('');
    setNewProvince('');
    setNewSlots('1');
  };

  const handleBulkImport = async () => {
    if (parsedBulk.length === 0) return;
    await runBusy(() => onBulkAddUnits(parsedBulk));
    setBulkText('');
    setShowBulkPaste(false);
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= units.length) return;
    const next = [...units];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    await runBusy(() => onReorderUnits(next));
  };

  const openEditDetails = (unit: UnitInfo) => {
    setEditingUnit(unit);
    const { id: _id, ...rest } = unit;
    void _id;
    setFormState({
      ...EMPTY_UNIT,
      ...rest,
      vacantSlots: typeof unit.vacantSlots === 'number' ? unit.vacantSlots : 1,
    });
  };

  const handleSaveModalDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnit || !formState.name.trim()) return;
    const unitToSave: UnitInfo = {
      id: editingUnit.id,
      ...formState,
      name: formState.name.trim(),
      shortName: formState.shortName.trim() || formState.name.trim(),
      province: formState.province.trim(),
      vacantSlots:
        typeof formState.vacantSlots === 'number'
          ? Math.max(0, Math.min(500, Math.floor(formState.vacantSlots)))
          : 1,
      mapsUrl: formState.mapsUrl.trim(),
    };
    await runBusy(() => onSaveUnit(unitToSave));
    setEditingUnit(null);
  };

  const isSearching = search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Live Quota KPI Strip (Clean Flat Grid) */}
      <section className="rounded-2xl bg-white border border-slate-200 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-100">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">สังกัดทั้งหมด</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {units.length}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">แห่ง</span>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">อัตราว่างรวมทั้งหมด</div>
          <div className="text-2xl font-bold font-mono text-indigo-700 tabular-nums mt-1">
            {summaryStats.totalSlots}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">อัตรา</span>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">เลือกสังกัดแล้วในคิว</div>
          <div className="text-2xl font-bold font-mono text-[#2878c2] tabular-nums mt-1">
            {summaryStats.totalAssigned}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">คน</span>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">คงเหลือว่างให้เลือก</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
            {summaryStats.totalRemaining}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">
              อัตรา ({summaryStats.openUnitsCount} สังกัด)
            </span>
          </div>
        </div>
      </section>

      {/* Quick-Add + Search + Bulk Paste */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ตารางสังกัดและจำนวนอัตราว่าง (ตัดยอดอัตโนมัติเมื่อเลือกในหน้าคิว)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              เพิ่มรายชื่อสังกัดพร้อมจำนวนอัตราว่าง เพื่อให้เจ้าหน้าที่เลือกให้ผู้มารายงานตัวจาก Dropdown ได้อย่างแม่นยำ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อสังกัด/จังหวัด..."
                className="min-h-[40px] w-48 sm:w-56 pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowBulkPaste((v) => !v)}
              className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showBulkPaste
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                  : 'border-slate-200 bg-white hover:bg-indigo-50/60 text-slate-800'
              }`}
            >
              <ClipboardPaste className="w-4 h-4 text-indigo-600" />
              <span>วางหลายแถวจาก Excel</span>
            </button>
          </div>
        </div>

        {/* Inline Quick-Add Row */}
        <form
          onSubmit={handleQuickAdd}
          className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ชื่อสังกัด / หน่วยงาน
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="เช่น สตจ.เชียงใหม่ หรือ สำนักตรวจสอบการเงินที่ 1"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              จังหวัด (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={newProvince}
              onChange={(e) => setNewProvince(e.target.value)}
              placeholder="เช่น เชียงใหม่"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              อัตราว่าง (คน)
            </label>
            <input
              type="number"
              min={0}
              max={500}
              value={newSlots}
              onChange={(e) => setNewSlots(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 font-mono text-sm font-bold text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy || !newName.trim()}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มสังกัด</span>
            </button>
          </div>
        </form>

        {/* Bulk Paste Panel */}
        {showBulkPaste && (
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-indigo-950">
                  วางรายชื่อสังกัดและจำนวนอัตราว่างจาก Excel ได้ทันที
                </div>
                <p className="text-xs text-indigo-900/80 mt-0.5">
                  รองรับ 1 คอลัมน์ (ชื่อสังกัด — ตั้งค่าว่าง 1 อัตรา), 2 คอลัมน์ (ชื่อสังกัด [Tab] จำนวนอัตราว่าง) หรือ 3 คอลัมน์ (ชื่อสังกัด [Tab] จังหวัด [Tab] จำนวนอัตราว่าง)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkPaste(false)}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-indigo-700 hover:bg-indigo-100"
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
                'สำนักตรวจเงินแผ่นดินจังหวัดเชียงใหม่\tเชียงใหม่\t2\nสำนักตรวจเงินแผ่นดินจังหวัดขอนแก่น\tขอนแก่น\t3\nสำนักบริหารทรัพยากรบุคคล\tกรุงเทพมหานคร\t1'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-indigo-900 tabular-nums">
                ตรวจพบ {parsedBulk.length} สังกัด · รวม {parsedBulkTotalSlots} อัตราว่าง
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkText('')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  ล้างข้อความ
                </button>
                <button
                  type="button"
                  disabled={busy || parsedBulk.length === 0}
                  onClick={() => void handleBulkImport()}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  {busy ? 'กำลังนำเข้า...' : `นำเข้าทั้งหมด (${parsedBulk.length} สังกัด)`}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Units Master Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-indigo-50 border-b border-indigo-200/70 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-semibold text-indigo-950 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-700" />
            <span>ตารางสังกัดและโควตาอัตราว่าง ({filteredUnits.length} แห่ง)</span>
          </h3>
          <span className="text-xs text-indigo-900/75">
            แก้ไขชื่อสังกัด จังหวัด หรือกด + / - ปรับอัตราว่างในตารางได้ทันที
          </span>
        </div>

        <BulkActionBar
          entityLabel="สังกัด"
          totalCount={units.length}
          selectedCount={selectedIds.length}
          allSelected={
            filteredUnits.length > 0 && filteredUnits.every((u) => selectedIds.includes(u.id))
          }
          busy={busy}
          onToggleSelectAll={() => {
            const visibleIds = filteredUnits.map((u) => u.id);
            const allVisibleSelected =
              visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
            if (allVisibleSelected) {
              setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
            } else {
              setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
            }
          }}
          onClearSelection={() => setSelectedIds([])}
          onConfirmDeleteSelected={() => runBusy(() => onBulkDeleteUnits(selectedIds))}
          onConfirmClearAll={() => runBusy(() => onClearAllUnits())}
        />

        {filteredUnits.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">
              {isSearching ? 'ไม่พบสังกัดที่ค้นหา' : 'ยังไม่มีข้อมูลสังกัดในระบบ'}
            </p>
            <p className="text-xs text-slate-500">
              {isSearching
                ? 'ลองพิมพ์คำค้นหาใหม่อีกครั้ง'
                : 'เพิ่มสังกัดและจำนวนอัตราว่างด้านบน หรือวางจาก Excel เพื่อให้ขึ้นเป็นตัวเลือกในหน้าคิวรายงานตัว'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-1 w-10">
                    <span className="sr-only">เลือก</span>
                  </th>
                  <th className="py-3 px-3 w-28">ลำดับ</th>
                  <th className="py-3 px-3">ชื่อสังกัด / หน่วยงาน</th>
                  <th className="py-3 px-3 w-40">จังหวัด</th>
                  <th className="py-3 px-3 w-40">อัตราว่าง (โควตา)</th>
                  <th className="py-3 px-3 w-44">คงเหลือ (เลือกแล้ว/โควตา)</th>
                  <th className="py-3 px-3 w-44 text-right">รายละเอียด / ลบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.map((unit, idx) => (
                  <InlineUnitRow
                    key={unit.id}
                    unit={unit}
                    index={idx}
                    total={filteredUnits.length}
                    assignedCount={assignedCountMap.get(unit.id) || 0}
                    selected={selectedIds.includes(unit.id)}
                    busy={busy}
                    canReorder={!isSearching}
                    onToggleSelect={(id) =>
                      setSelectedIds((prev) =>
                        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                      )
                    }
                    onCommitUnit={async (next) => {
                      await runBusy(() => onSaveUnit(next));
                    }}
                    onMove={handleMove}
                    onEditDetails={openEditDetails}
                    onRequestDelete={setPendingDeleteUnit}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Optional Full Housing / Maps / Coordinator Modal */}
      {editingUnit && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingUnit(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-indigo-50 border-b border-indigo-200/70 flex items-center justify-between">
              <h3 className="text-base font-semibold text-indigo-950">
                รายละเอียดบ้านพัก พิกัด และผู้ประสานงาน
              </h3>
              <button
                type="button"
                onClick={() => setEditingUnit(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveModalDetails}
              className="p-6 overflow-y-auto space-y-4 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อสังกัดเต็ม
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อย่อ (แสดงในรายชื่อคิวด้านขวาจอทีวี)
                  </label>
                  <input
                    type="text"
                    value={formState.shortName}
                    onChange={(e) => setFormState({ ...formState, shortName: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    จำนวนอัตราว่าง (คน)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={formState.vacantSlots ?? 1}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        vacantSlots: Math.max(0, Math.min(500, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">จังหวัด</label>
                  <input
                    type="text"
                    value={formState.province}
                    onChange={(e) => setFormState({ ...formState, province: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ภูมิภาค</label>
                  <select
                    value={formState.region}
                    onChange={(e) => setFormState({ ...formState, region: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="ส่วนกลาง">ส่วนกลาง</option>
                    <option value="ภาคเหนือ">ภาคเหนือ</option>
                    <option value="ภาคตะวันออกเฉียงเหนือ">ภาคตะวันออกเฉียงเหนือ</option>
                    <option value="ภาคกลาง">ภาคกลาง</option>
                    <option value="ภาคตะวันออก">ภาคตะวันออก</option>
                    <option value="ภาคใต้">ภาคใต้</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    สถานะบ้านพักราชการ
                  </label>
                  <select
                    value={formState.housingStatus}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        housingStatus: e.target.value as HousingStatus,
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="available">มีบ้านพัก</option>
                    <option value="limited">มีจำกัด</option>
                    <option value="none">ไม่มีบ้านพัก / ยังไม่ระบุ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  รายละเอียดบ้านพักราชการ
                </label>
                <textarea
                  rows={2}
                  value={formState.housingDetails}
                  onChange={(e) => setFormState({ ...formState, housingDetails: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อผู้ประสานงาน
                  </label>
                  <input
                    type="text"
                    value={formState.coordinatorName}
                    onChange={(e) =>
                      setFormState({ ...formState, coordinatorName: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เบอร์โทรศัพท์
                  </label>
                  <input
                    type="text"
                    value={formState.coordinatorPhone}
                    onChange={(e) =>
                      setFormState({ ...formState, coordinatorPhone: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ลิงก์ Google Maps
                  </label>
                  <input
                    type="url"
                    value={formState.mapsUrl}
                    onChange={(e) => setFormState({ ...formState, mapsUrl: e.target.value })}
                    placeholder="https://www.google.com/maps/..."
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ที่อยู่สำนักงาน
                  </label>
                  <input
                    type="text"
                    value={formState.address}
                    onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDeleteUnit && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDeleteUnit(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">ยืนยันการลบสังกัด?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ต้องการลบ <strong>{pendingDeleteUnit.name}</strong> ออกจากตารางสังกัดใช่หรือไม่
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteUnit(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = pendingDeleteUnit.id;
                  setPendingDeleteUnit(null);
                  void runBusy(() => onDeleteUnit(id));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
