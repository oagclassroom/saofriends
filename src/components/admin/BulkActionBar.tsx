import React, { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

interface BulkActionBarProps {
  entityLabel: string;
  totalCount: number;
  selectedCount: number;
  allSelected: boolean;
  busy?: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onConfirmDeleteSelected: () => Promise<void> | void;
  onConfirmClearAll: () => Promise<void> | void;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  entityLabel,
  totalCount,
  selectedCount,
  allSelected,
  busy = false,
  onToggleSelectAll,
  onClearSelection,
  onConfirmDeleteSelected,
  onConfirmClearAll,
}) => {
  const [confirmMode, setConfirmMode] = useState<'selected' | 'all' | null>(null);
  const [working, setWorking] = useState(false);

  if (totalCount === 0) return null;

  const handleConfirm = async () => {
    setWorking(true);
    try {
      if (confirmMode === 'selected') {
        await onConfirmDeleteSelected();
        onClearSelection();
      } else if (confirmMode === 'all') {
        await onConfirmClearAll();
        onClearSelection();
      }
      setConfirmMode(null);
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <div className="px-4 sm:px-5 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium text-slate-700">
            <input
              type="checkbox"
              checked={allSelected && totalCount > 0}
              onChange={onToggleSelectAll}
              disabled={busy || working}
              className="w-4 h-4 rounded accent-[#2878c2] cursor-pointer"
            />
            <span>เลือกทั้งหมด ({totalCount})</span>
          </label>

          {selectedCount > 0 && (
            <span className="font-mono font-semibold text-[#164675] tabular-nums">
              เลือกแล้ว {selectedCount} รายการ
            </span>
          )}

          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              disabled={busy || working}
              className="text-slate-500 hover:text-slate-800 underline underline-offset-2"
            >
              ยกเลิกการเลือก
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCount > 0 && (
            <button
              type="button"
              disabled={busy || working}
              onClick={() => setConfirmMode('selected')}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="tabular-nums">ลบที่เลือก ({selectedCount})</span>
            </button>
          )}

          <button
            type="button"
            disabled={busy || working}
            onClick={() => setConfirmMode('all')}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ล้าง{entityLabel}ทั้งหมด</span>
          </button>
        </div>
      </div>

      {confirmMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !working && setConfirmMode(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  {confirmMode === 'selected'
                    ? `ยืนยันการลบ${entityLabel}ที่เลือก?`
                    : `ยืนยันล้าง${entityLabel}ทั้งหมด?`}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {confirmMode === 'selected' ? (
                    <>
                      ระบบจะลบ{entityLabel}ที่เลือกไว้จำนวน{' '}
                      <strong className="font-mono tabular-nums text-rose-700">
                        {selectedCount}
                      </strong>{' '}
                      รายการอย่างถาวร
                    </>
                  ) : (
                    <>
                      ระบบจะลบ{entityLabel}ทั้งหมดจำนวน{' '}
                      <strong className="font-mono tabular-nums text-rose-700">
                        {totalCount}
                      </strong>{' '}
                      รายการออกจากตารางนี้เพื่อเริ่มต้นใหม่
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={working}
                onClick={() => setConfirmMode(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={working}
                onClick={() => void handleConfirm()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-sm font-semibold"
              >
                {working
                  ? 'กำลังลบข้อมูล...'
                  : confirmMode === 'selected'
                  ? `ลบ ${selectedCount} รายการ`
                  : 'ยืนยันล้างทั้งหมด'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
