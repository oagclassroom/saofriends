import React, { useState } from 'react';
import { Building2, X } from 'lucide-react';
import { AppSettings, PersonnelType, UnitInfo, UserProfile } from '../../types/sao';

const HR_MASCOT_URL = '/assets/aistudio/Gemini_Generated_Image_giaz6igiaz6igiaz_a73a7637.png';

interface ProfileSetupModalProps {
  units: UnitInfo[];
  settings: AppSettings;
  existingProfile: UserProfile | null;
  onClose: () => void;
  onSave: (data: { personnelType: PersonnelType; batchCode: string; unitId: string }) => void;
}

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  units,
  settings,
  existingProfile,
  onClose,
  onSave,
}) => {
  const [unitId, setUnitId] = useState<string>(existingProfile?.unitId || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      personnelType: 'civil_servant',
      batchCode: '',
      unitId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-indigo-700 px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="absolute top-3.5 right-3.5 min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-white/85 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
              <img
                src={HR_MASCOT_URL}
                alt="มาสคอต สบท. สตง."
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <p className="text-xs text-indigo-200 font-medium">
                {settings.appName} · ข้าราชการบรรจุใหม่ สตง.
              </p>
              <h2 className="text-lg font-bold tracking-tight mt-0.5">
                เลือกสังกัด / หน่วยบรรจุของคุณ
              </h2>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="unitId"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              สังกัด / หน่วยบรรจุ (ไม่บังคับ สามารถเปลี่ยนได้ตลอดเวลา)
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="unitId"
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
              >
                <option value="">ยังไม่ระบุ / ดูข้อมูลทุกหน่วยงาน</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800">ปลอดภัยตามหลัก PDPA:</span>{' '}
            ระบบไม่ขอเลขบัตรประชาชน ชื่อ–นามสกุล หรือข้อมูลส่วนบุคคลใดๆ
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-sm transition-colors"
            >
              บันทึกสังกัด
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
