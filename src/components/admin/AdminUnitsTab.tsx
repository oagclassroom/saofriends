import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { HOUSING_STATUS_META } from '../portal/UnitsTab';
import { HousingStatus, UnitInfo } from '../../types/sao';

interface AdminUnitsTabProps {
  units: UnitInfo[];
  onSaveUnit: (unit: UnitInfo) => void;
  onDeleteUnit: (unitId: string) => void;
}

const EMPTY_UNIT: Omit<UnitInfo, 'id'> = {
  name: '',
  shortName: '',
  province: '',
  region: 'ภาคกลาง',
  housingStatus: 'available',
  housingDetails: '',
  rentAllowanceSummary:
    'กรณีบรรจุครั้งแรกยังไม่มีสิทธิเบิกค่าเช่าบ้าน แต่สามารถยื่นคำร้องขอเข้าพักบ้านพักราชการได้ตามเกณฑ์ของหน่วย',
  employeeHousingNote:
    'ลูกจ้าง สตง. สามารถติดต่อฝ่ายบริหารทั่วไปของหน่วยเพื่อสอบถามข้อมูลที่พักใกล้เคียงได้',
  coordinatorName: '',
  coordinatorRole: 'นักทรัพยากรบุคคลชำนาญการ',
  coordinatorPhone: '',
  mapsUrl: '',
  address: '',
};

export const AdminUnitsTab: React.FC<AdminUnitsTabProps> = ({
  units,
  onSaveUnit,
  onDeleteUnit,
}) => {
  const [search, setSearch] = useState('');
  const [editingUnit, setEditingUnit] = useState<UnitInfo | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingDeleteUnit, setPendingDeleteUnit] = useState<UnitInfo | null>(null);

  const [formState, setFormState] = useState<Omit<UnitInfo, 'id'>>(EMPTY_UNIT);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return units;
    return units.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.province.toLowerCase().includes(q) ||
        u.coordinatorName.toLowerCase().includes(q)
    );
  }, [units, search]);

  const openCreate = () => {
    setIsCreating(true);
    setEditingUnit(null);
    setFormState(EMPTY_UNIT);
  };

  const openEdit = (unit: UnitInfo) => {
    setIsCreating(false);
    setEditingUnit(unit);
    const { id: _id, ...rest } = unit;
    void _id;
    setFormState(rest);
  };

  const closeForm = () => {
    setIsCreating(false);
    setEditingUnit(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.province.trim()) return;

    const unitToSave: UnitInfo = {
      id: editingUnit ? editingUnit.id : `unit-${Date.now()}`,
      ...formState,
      name: formState.name.trim(),
      shortName: formState.shortName.trim() || formState.province.trim(),
      province: formState.province.trim(),
      mapsUrl:
        formState.mapsUrl.trim() ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formState.name.trim())}`,
    };

    onSaveUnit(unitToSave);
    closeForm();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อหน่วยงาน จังหวัด หรือผู้ประสานงาน..."
            className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
          />
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มหน่วยงานใหม่</span>
        </button>
      </section>

      {/* Units Management Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            ฐานข้อมูลหน่วยงานและบ้านพัก สตง. ({filteredUnits.length} แห่ง)
          </h2>
        </div>

        {filteredUnits.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            ไม่พบข้อมูลหน่วยงาน
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">หน่วยงาน / จังหวัด</th>
                  <th className="py-3 px-4 w-36">สถานะบ้านพัก</th>
                  <th className="py-3 px-4 w-56">ผู้ประสานงาน</th>
                  <th className="py-3 px-4 w-28">พิกัดแผนที่</th>
                  <th className="py-3 px-4 text-right w-36">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUnits.map((unit) => {
                  const statusMeta = HOUSING_STATUS_META[unit.housingStatus];
                  const StatusIcon = statusMeta.icon;
                  return (
                    <tr key={unit.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{unit.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          จ.{unit.province} · {unit.region}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${statusMeta.bgClass} ${statusMeta.textClass} ${statusMeta.borderClass}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-xs sm:text-sm font-medium text-slate-800">
                          {unit.coordinatorName}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 tabular-nums">
                          <Phone className="w-3 h-3" />
                          <span>{unit.coordinatorPhone}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <a
                          href={unit.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#2878c2] hover:underline whitespace-nowrap"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>เปิดแผนที่</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(unit)}
                            aria-label={`แก้ไข ${unit.name}`}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>แก้ไข</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteUnit(unit)}
                            aria-label={`ลบ ${unit.name}`}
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

      {/* Add / Edit Unit Modal */}
      {(isCreating || editingUnit) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={closeForm}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingUnit ? 'แก้ไขข้อมูลหน่วยงานและบ้านพัก' : 'เพิ่มหน่วยงาน สตง. ใหม่'}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 overflow-y-auto space-y-4 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อหน่วยงานเต็ม
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="เช่น สำนักตรวจเงินแผ่นดินจังหวัดนครราชสีมา"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อย่อ / สำหรับแสดงบนคิว
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.shortName}
                    onChange={(e) =>
                      setFormState({ ...formState, shortName: e.target.value })
                    }
                    placeholder="เช่น นครราชสีมา"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    จังหวัด
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.province}
                    onChange={(e) =>
                      setFormState({ ...formState, province: e.target.value })
                    }
                    placeholder="เช่น นครราชสีมา"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ภูมิภาค
                  </label>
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

                <div>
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
                    <option value="available">มีบ้านพัก (สีเขียว)</option>
                    <option value="limited">มีจำกัด (สีเหลือง)</option>
                    <option value="none">ไม่มีบ้านพัก (สีแดง)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  รายละเอียดบ้านพักราชการ
                </label>
                <textarea
                  rows={2}
                  required
                  value={formState.housingDetails}
                  onChange={(e) =>
                    setFormState({ ...formState, housingDetails: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  สรุปสิทธิค่าเช่าบ้านเบื้องต้น
                </label>
                <textarea
                  rows={2}
                  required
                  value={formState.rentAllowanceSummary}
                  onChange={(e) =>
                    setFormState({ ...formState, rentAllowanceSummary: e.target.value })
                  }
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
                    required
                    value={formState.coordinatorName}
                    onChange={(e) =>
                      setFormState({ ...formState, coordinatorName: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เบอร์โทรศัพท์ผู้ประสานงาน
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.coordinatorPhone}
                    onChange={(e) =>
                      setFormState({ ...formState, coordinatorPhone: e.target.value })
                    }
                    placeholder="เช่น 044-251-100"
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
                    onChange={(e) =>
                      setFormState({ ...formState, mapsUrl: e.target.value })
                    }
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
                    onChange={(e) =>
                      setFormState({ ...formState, address: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white font-semibold"
                >
                  บันทึกข้อมูลหน่วยงาน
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
            <h3 className="text-base font-semibold text-slate-900">
              ยืนยันการลบข้อมูลหน่วยงาน?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ต้องการลบ <strong>{pendingDeleteUnit.name}</strong> ออกจากระบบใช่หรือไม่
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
                  onDeleteUnit(pendingDeleteUnit.id);
                  setPendingDeleteUnit(null);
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
