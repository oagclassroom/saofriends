import React, { useState } from 'react';
import { Briefcase, Building2, Check, UserCheck, X } from 'lucide-react';
import { AppSettings, PersonnelType, UnitInfo, UserProfile } from '../../types/sao';
import { PixelCharacter } from '../pixel/PixelArtEngine';

interface ProfileSetupModalProps {
  units: UnitInfo[];
  settings: AppSettings;
  existingProfile: UserProfile | null;
  isModal?: boolean;
  onClose?: () => void;
  onSave: (data: { personnelType: PersonnelType; batchCode: string; unitId: string }) => void;
}

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  units,
  settings,
  existingProfile,
  isModal = false,
  onClose,
  onSave,
}) => {
  const [personnelType, setPersonnelType] = useState<PersonnelType>(
    existingProfile?.personnelType || 'civil_servant'
  );
  const [batchCode, setBatchCode] = useState<string>(
    existingProfile?.batchCode || settings.defaultBatchCode || ''
  );
  const [unitId, setUnitId] = useState<string>(existingProfile?.unitId || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      personnelType,
      batchCode: batchCode.trim() || settings.defaultBatchCode || 'ผู้บรรจุใหม่',
      unitId: isModal ? unitId : existingProfile?.unitId || '',
    });
  };

  const formContent = (
    <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-br from-[#194f82] via-[#2878c2] to-[#3489d6] px-6 py-6 text-white relative">
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white/85 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <PixelCharacter character="phum" size={56} label="พี่ภูมิ" />
          </div>
          <div>
            <p className="text-xs text-amber-200 font-medium">
              {settings.appName} · สำนักงานการตรวจเงินแผ่นดิน
            </p>
            <h1 className="text-xl font-semibold tracking-tight mt-0.5">
              {isModal ? 'ปรับปรุงข้อมูลโปรไฟล์' : 'สวัสดีครับ! พี่ภูมิยินดีต้อนรับ'}
            </h1>
          </div>
        </div>
        <p className="text-sm text-white/90 leading-relaxed mt-3.5">
          เลือกประเภทบุคลากรของคุณ เพื่อให้ระบบแสดงรายการเอกสารและสิทธิสวัสดิการให้ตรงกับคุณมากที่สุดครับ (ยังไม่ต้องเลือกสังกัด/หน่วยบรรจุ)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-800 mb-2.5">
            ประเภทบุคลากรบรรจุใหม่
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPersonnelType('civil_servant')}
              className={`min-h-[78px] p-4 rounded-xl border text-left transition-all flex items-start gap-3 ${
                personnelType === 'civil_servant'
                  ? 'border-[#2878c2] bg-[#eff6fc] text-[#164675]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  personnelType === 'civil_servant'
                    ? 'bg-[#2878c2] text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm flex items-center justify-between gap-2">
                  <span>ข้าราชการบรรจุใหม่</span>
                  {personnelType === 'civil_servant' && (
                    <Check className="w-4 h-4 text-[#2878c2] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  สิทธิ กบข. · จ่ายตรงกรมบัญชีกลาง
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPersonnelType('employee')}
              className={`min-h-[78px] p-4 rounded-xl border text-left transition-all flex items-start gap-3 ${
                personnelType === 'employee'
                  ? 'border-[#2878c2] bg-[#eff6fc] text-[#164675]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  personnelType === 'employee'
                    ? 'bg-[#2878c2] text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm flex items-center justify-between gap-2">
                  <span>ลูกจ้างใหม่</span>
                  {personnelType === 'employee' && (
                    <Check className="w-4 h-4 text-[#2878c2] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  ประกันสังคม · กองทุนสำรองเลี้ยงชีพ
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className={isModal && units.length > 0 ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : ''}>
          <div>
            <label
              htmlFor="batchCode"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              รหัสรุ่น / ปีงบประมาณ (ไม่บังคับ)
            </label>
            <input
              id="batchCode"
              type="text"
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value)}
              placeholder="เช่น รุ่นที่ 1/2569"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
            />
          </div>

          {isModal && units.length > 0 && (
            <div>
              <label
                htmlFor="unitId"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                สังกัด / หน่วยบรรจุ (เลือกภายหลังได้)
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="unitId"
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#2878c2]/30 focus:border-[#2878c2]"
                >
                  <option value="">ยังไม่ระบุ / ดูทั้งหมด</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-slate-800">ปลอดภัยตามหลัก PDPA:</span>{' '}
          ระบบไม่ขอเลขบัตรประชาชน ชื่อ–นามสกุล หรือข้อมูลอ่อนไหวใดๆ คุณสามารถเข้าใช้งานได้ทันทีโดยยังไม่ต้องเลือกหน่วยบรรจุ
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
          )}
          <button
            type="submit"
            className={`${
              isModal ? 'px-6' : 'w-full'
            } min-h-[48px] py-3 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] active:scale-[0.99] text-white font-semibold text-sm transition-all`}
          >
            {isModal ? 'บันทึกการเปลี่ยนแปลง' : 'เข้าสู่ระบบ SAO Friends'}
          </button>
        </div>

        {!isModal && (
          <p className="text-center text-[11px] text-slate-400 pt-1">
            {settings.organizationCredit}
          </p>
        )}
      </form>
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full sm:w-auto max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl">
          {formContent}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center px-4 py-10">
      {formContent}
    </div>
  );
};
