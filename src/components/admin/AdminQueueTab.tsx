import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Megaphone,
  Play,
  Plus,
  RotateCcw,
  UserPlus,
  X,
} from 'lucide-react';
import { PersonnelType, QueueEntry, QueueStatus, UnitInfo } from '../../types/sao';

interface AdminQueueTabProps {
  queue: QueueEntry[];
  units: UnitInfo[];
  onCallNext: () => void;
  onCallSpecific: (queueId: string) => void;
  onRecall: (queueId: string) => void;
  onUpdateStatus: (queueId: string, status: QueueStatus) => void;
  onUpdateUnit: (queueId: string, unitId: string) => void;
  onAddQueue: (entry: {
    fullName: string;
    personnelType: PersonnelType;
    batchCode: string;
    unitId: string;
  }) => void;
}

export const AdminQueueTab: React.FC<AdminQueueTabProps> = ({
  queue,
  units,
  onCallNext,
  onCallSpecific,
  onRecall,
  onUpdateStatus,
  onUpdateUnit,
  onAddQueue,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [personnelType, setPersonnelType] = useState<PersonnelType>('civil_servant');
  const [batchCode, setBatchCode] = useState('รุ่นที่ 1/2569');
  const [unitId, setUnitId] = useState(units[0]?.id || '');

  const currentQueue = useMemo(
    () => queue.find((item) => item.status === 'calling') || null,
    [queue]
  );

  const waitingCount = useMemo(
    () => queue.filter((item) => item.status === 'waiting').length,
    [queue]
  );

  const completedCount = useMemo(
    () => queue.filter((item) => item.status === 'completed').length,
    [queue]
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    onAddQueue({
      fullName: fullName.trim(),
      personnelType,
      batchCode: batchCode.trim() || 'รุ่นที่ 1/2569',
      unitId: unitId || units[0]?.id || '',
    });
    setFullName('');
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
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">
              สถานะหน้าจอแสดงคิวปัจจุบัน (ซิงก์อัตโนมัติไปยัง /tv)
            </div>
            {currentQueue ? (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-[#2878c2] tabular-nums">
                  {currentQueue.queueNumber}
                </span>
                <span className="text-lg font-semibold text-slate-900">
                  {currentQueue.fullName}
                </span>
                <span className="text-sm text-slate-500">
                  · {units.find((u) => u.id === currentQueue.unitId)?.shortName || 'ยังไม่ระบุหน่วย'}
                </span>
              </div>
            ) : (
              <div className="text-lg font-semibold text-slate-700">
                ยังไม่มีคิวที่กำลังรายงานตัว
              </div>
            )}
            <div className="text-xs text-slate-500 tabular-nums pt-0.5">
              ทั้งหมด {queue.length} คน · รอเรียก {waitingCount} คน · เสร็จสิ้นแล้ว {completedCount} คน
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={waitingCount === 0}
              onClick={onCallNext}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Megaphone className="w-4 h-4" />
              <span>เรียกคิวถัดไป (Call Next)</span>
            </button>

            <button
              type="button"
              disabled={!currentQueue}
              onClick={() => currentQueue && onRecall(currentQueue.id)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-900 text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <BellRing className="w-4 h-4 text-amber-600" />
              <span>เรียกซ้ำ (Recall)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคิว</span>
            </button>
          </div>
        </div>
      </section>

      {/* Queue Candidates Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            รายชื่อผู้มารายงานตัว ({queue.length} รายการ)
          </h2>
          <span className="text-xs text-slate-500">
            การเปลี่ยนหน่วยงานหรือสถานะจะอัปเดต QR Code บนจอ /tv ทันที
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-24">หมายเลขคิว</th>
                <th className="py-3 px-4">ชื่อ–นามสกุล</th>
                <th className="py-3 px-4 w-64">หน่วยงานที่บรรจุ (เปลี่ยนได้ทันที)</th>
                <th className="py-3 px-4 w-44">สถานะ</th>
                <th className="py-3 px-4 text-right w-48">คำสั่งเรียกคิว</th>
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
                      <div className="font-medium text-slate-900">{item.fullName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.personnelType === 'civil_servant'
                          ? 'ข้าราชการบรรจุใหม่'
                          : 'ลูกจ้างใหม่'}{' '}
                        · {item.batchCode}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`เปลี่ยนหน่วยงานของ ${item.fullName}`}
                        value={item.unitId}
                        onChange={(e) => onUpdateUnit(item.id, e.target.value)}
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.shortName}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`เปลี่ยนสถานะของ ${item.fullName}`}
                        value={item.status}
                        onChange={(e) =>
                          onUpdateStatus(item.id, e.target.value as QueueStatus)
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
                              onClick={() => onRecall(item.id)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>เรียกซ้ำ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(item.id, 'completed')}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>เสร็จสิ้น</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onCallSpecific(item.id)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 text-[#194f82] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>เรียกคิวนี้</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Queue Candidate Modal */}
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
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <UserPlus className="w-5 h-5 text-[#2878c2]" />
                <span>เพิ่มรายชื่อผู้มารายงานตัว</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ประเภทบุคลากร
                  </label>
                  <select
                    value={personnelType}
                    onChange={(e) => setPersonnelType(e.target.value as PersonnelType)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="civil_servant">ข้าราชการบรรจุใหม่</option>
                    <option value="employee">ลูกจ้างใหม่</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    รุ่นบรรจุ
                  </label>
                  <input
                    type="text"
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  หน่วยงานที่บรรจุ
                </label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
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
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white font-semibold"
                >
                  เพิ่มลงคิวรอเรียก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
