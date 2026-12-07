import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Home,
  MapPin,
  Phone,
  Search,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { HousingStatus, PersonnelType, UnitInfo } from '../../types/sao';

interface UnitsTabProps {
  units: UnitInfo[];
  personnelType: PersonnelType;
  selectedUnit: UnitInfo | null;
  onSelectUnit: (unit: UnitInfo | null) => void;
}

export const HOUSING_STATUS_META: Record<
  HousingStatus,
  {
    label: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  available: {
    label: 'มีบ้านพัก',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
    icon: CheckCircle2,
  },
  limited: {
    label: 'มีจำกัด',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    icon: AlertTriangle,
  },
  none: {
    label: 'ไม่มีบ้านพัก',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-800',
    borderClass: 'border-rose-200',
    icon: XCircle,
  },
};

export const UnitsTab: React.FC<UnitsTabProps> = ({
  units,
  personnelType,
  selectedUnit,
  onSelectUnit,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | HousingStatus>('all');

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      const matchesStatus = statusFilter === 'all' || u.housingStatus === statusFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.province.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.region.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [units, searchQuery, statusFilter]);

  const cleanPhoneHref = (phone: string) => {
    const digits = phone.split('ต่อ')[0].replace(/[^0-9+]/g, '');
    return `tel:${digits}`;
  };

  return (
    <div className="space-y-5">
      {/* Search & Status Filter Header */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            ข้อมูลหน่วยบรรจุและบ้านพักราชการ
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            ตรวจสอบสถานะบ้านพัก สิทธิค่าเช่าบ้านเบื้องต้น พิกัดที่ตั้ง และเบอร์ผู้ประสานงานประจำหน่วย
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อหน่วยงาน หรือจังหวัด เช่น เชียงใหม่, ขอนแก่น, สงขลา..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'available', label: 'มีบ้านพัก' },
                { id: 'limited', label: 'มีจำกัด' },
                { id: 'none', label: 'ไม่มีบ้านพัก' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === f.id
                    ? 'bg-[#2878c2] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Unit Cards Grid */}
      {filteredUnits.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-800">
            {units.length === 0
              ? 'ยังไม่มีข้อมูลหน่วยบรรจุในระบบ'
              : `ไม่พบหน่วยงานที่ตรงกับคำค้นหา "${searchQuery}"`}
          </p>
          {units.length === 0 ? (
            <p className="text-xs text-slate-500">
              เมื่อเจ้าหน้าที่ สบท. เพิ่มข้อมูลหน่วยงานและสถานะบ้านพักในระบบหลังบ้าน ข้อมูลจะแสดงที่นี่ทันที
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="mt-2 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-[#2878c2] hover:bg-[#eff6fc]"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredUnits.map((unit) => {
            const statusMeta = HOUSING_STATUS_META[unit.housingStatus];
            const StatusIcon = statusMeta.icon;
            return (
              <article
                key={unit.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-[#2878c2]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        จ.{unit.province} · {unit.region}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 mt-0.5 leading-snug">
                        {unit.name}
                      </h3>
                    </div>

                    {/* Explicit color-coded housing status label with icon */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${statusMeta.bgClass} ${statusMeta.textClass} ${statusMeta.borderClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{statusMeta.label}</span>
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {unit.housingDetails}
                  </p>

                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">
                      {personnelType === 'civil_servant'
                        ? 'สิทธิค่าเช่าบ้านเบื้องต้น:'
                        : 'คำแนะนำที่พัก (ลูกจ้างใหม่):'}
                    </span>{' '}
                    <span className="line-clamp-2">
                      {personnelType === 'civil_servant'
                        ? unit.rentAllowanceSummary
                        : unit.employeeHousingNote}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      ผู้ประสานงาน: <strong className="text-slate-800">{unit.coordinatorName}</strong> ({unit.coordinatorPhone})
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <a
                    href={unit.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-800 flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-[#2878c2] shrink-0" />
                    <span>Google Maps</span>
                  </a>

                  <a
                    href={cleanPhoneHref(unit.coordinatorPhone)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-xs sm:text-sm font-medium text-white flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>โทรประสานงาน</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onSelectUnit(unit)}
                    aria-label={`ดูรายละเอียดทั้งหมดของ ${unit.name}`}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-[#2878c2] hover:bg-[#eff6fc] flex items-center gap-0.5 whitespace-nowrap transition-colors"
                  >
                    <span>รายละเอียด</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Unit Full Detail Modal (also opened automatically via Deep Linking /?unit=...) */}
      {selectedUnit && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => onSelectUnit(null)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">
                  จังหวัด{selectedUnit.province} · {selectedUnit.region}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5 leading-snug">
                  {selectedUnit.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectUnit(null)}
                aria-label="ปิดรายละเอียดหน่วยงาน"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              {/* Housing Status Box */}
              {(() => {
                const statusMeta = HOUSING_STATUS_META[selectedUnit.housingStatus];
                const StatusIcon = statusMeta.icon;
                return (
                  <div
                    className={`rounded-xl border p-4 ${statusMeta.bgClass} ${statusMeta.borderClass}`}
                  >
                    <div
                      className={`font-semibold flex items-center gap-2 mb-1.5 ${statusMeta.textClass}`}
                    >
                      <StatusIcon className="w-4 h-4 shrink-0" />
                      <span>สถานะบ้านพักราชการ: {statusMeta.label}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                      {selectedUnit.housingDetails}
                    </p>
                  </div>
                );
              })()}

              {/* Rent Allowance / Employee Housing Summary */}
              <div>
                <h4 className="font-semibold text-slate-900 flex items-center gap-2 mb-1.5">
                  <Home className="w-4 h-4 text-[#2878c2]" />
                  <span>
                    {personnelType === 'civil_servant'
                      ? 'สรุปสิทธิค่าเช่าบ้านเบื้องต้น (ข้าราชการ)'
                      : 'แนวทางที่พักอาศัยสำหรับลูกจ้างใหม่'}
                  </span>
                </h4>
                <p className="text-slate-700 leading-relaxed text-xs sm:text-sm">
                  {personnelType === 'civil_servant'
                    ? selectedUnit.rentAllowanceSummary
                    : selectedUnit.employeeHousingNote}
                </p>
              </div>

              {/* Address */}
              <div>
                <h4 className="font-semibold text-slate-900 flex items-center gap-2 mb-1.5">
                  <MapPin className="w-4 h-4 text-[#2878c2]" />
                  <span>ที่อยู่สำนักงาน</span>
                </h4>
                <p className="text-slate-700 leading-relaxed text-xs sm:text-sm">
                  {selectedUnit.address}
                </p>
              </div>

              {/* Coordinator Info */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                <div className="text-xs text-slate-500 mb-1">ผู้ประสานงานประจำหน่วย</div>
                <div className="font-semibold text-slate-900">{selectedUnit.coordinatorName}</div>
                <div className="text-xs text-slate-600 mt-0.5">{selectedUnit.coordinatorRole}</div>
                <div className="text-sm font-semibold text-[#2878c2] mt-2 tabular-nums">
                  โทร. {selectedUnit.coordinatorPhone}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-center gap-3">
              <a
                href={selectedUnit.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#2878c2]" />
                <span>เปิดพิกัด Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
              <a
                href={cleanPhoneHref(selectedUnit.coordinatorPhone)}
                className="w-full sm:flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>โทรหาผู้ประสานงาน</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
