import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  RotateCcw,
  Save,
  Settings2,
  Upload,
} from 'lucide-react';
import {
  exportFullCmsBackupJson,
  importFullCmsBackupJson,
  resetAllCmsToDefault,
} from '../../services/dataService';
import { AppSettings } from '../../types/sao';

interface AdminSettingsTabProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onDataReloaded: () => void;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  onSaveSettings,
  onDataReloaded,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [savedMsg, setSavedMsg] = useState('');
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPin = /^\d{4}$/.test(draft.adminPin) ? draft.adminPin : settings.adminPin;
    const next: AppSettings = {
      ...draft,
      adminPin: cleanedPin,
      appName: draft.appName.trim() || 'SAO Friends',
      organizationCredit:
        draft.organizationCredit.trim() ||
        'จัดทำโดย สำนักบริหารทรัพยากรบุคคล สำนักงานการตรวจเงินแผ่นดิน',
    };
    setDraft(next);
    onSaveSettings(next);
    setSavedMsg('บันทึกการตั้งค่าระบบและซิงก์ไปยังหน้าผู้ใช้งานเรียบร้อยแล้ว');
    setTimeout(() => setSavedMsg(''), 3500);
  };

  const handleExportJson = () => {
    const json = exportFullCmsBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sao-friends-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = importFullCmsBackupJson(text);
    if (result.ok) {
      setImportMsg({ ok: true, text: 'นำเข้าข้อมูลสำรองสำเร็จ ระบบอัปเดตข้อมูลทั้งหมดแล้ว' });
      onDataReloaded();
    } else {
      setImportMsg({ ok: false, text: result.error || 'ไม่สามารถนำเข้าไฟล์ได้' });
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
        {/* General Branding & Copy */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Settings2 className="w-5 h-5 text-[#2878c2]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                ตั้งค่าข้อมูลทั่วไปและข้อความต้อนรับ
              </h2>
              <p className="text-xs text-slate-500">
                ปรับแต่งชื่อระบบ ข้อความต้อนรับ รหัสรุ่นเริ่มต้น และเครดิตหน่วยงานผู้จัดทำ
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อแอปพลิเคชัน
              </label>
              <input
                type="text"
                value={draft.appName}
                onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รหัสรุ่นบรรจุเริ่มต้น
              </label>
              <input
                type="text"
                value={draft.defaultBatchCode}
                onChange={(e) => setDraft({ ...draft, defaultBatchCode: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หัวข้อต้อนรับหน้าแรก
              </label>
              <input
                type="text"
                value={draft.welcomeHeadline}
                onChange={(e) => setDraft({ ...draft, welcomeHeadline: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                คำอธิบายต้อนรับหน้าแรก
              </label>
              <textarea
                rows={2}
                value={draft.welcomeSubtitle}
                onChange={(e) => setDraft({ ...draft, welcomeSubtitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เครดิตหน่วยงานผู้จัดทำ (แสดงท้ายหน้าและจอ /tv)
              </label>
              <input
                type="text"
                value={draft.organizationCredit}
                onChange={(e) => setDraft({ ...draft, organizationCredit: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ข้อความแจ้งเตือนแถบล่างหน้าจอทีวี (/tv)
              </label>
              <input
                type="text"
                value={draft.tvFooterNotice}
                onChange={(e) => setDraft({ ...draft, tvFooterNotice: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>
        </section>

        {/* Feature Toggles & Admin PIN Security */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <KeyRound className="w-5 h-5 text-[#2878c2]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                เปิด–ปิดฟีเจอร์ และความปลอดภัยรหัส PIN หลังบ้าน
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableMiniGames}
                onChange={(e) =>
                  setDraft({ ...draft, enableMiniGames: e.target.checked })
                }
                className="mt-1 w-4 h-4 accent-[#2878c2]"
              />
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-slate-900">เปิดใช้งานมินิเกมทดสอบความเข้าใจ</div>
                <div className="text-slate-600 mt-0.5">
                  แสดงมินิเกมคัดแยกแฟ้มและนักสืบความโปร่งใสบนหน้าผู้บรรจุใหม่
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableMobileNotifications}
                onChange={(e) =>
                  setDraft({ ...draft, enableMobileNotifications: e.target.checked })
                }
                className="mt-1 w-4 h-4 accent-[#2878c2]"
              />
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-slate-900">เปิดระบบส่งแจ้งเตือนข่าวประกาศบนมือถือ</div>
                <div className="text-slate-600 mt-0.5">
                  อนุญาตให้เด้งแถบเตือนและ Web Notification เมื่อ สบท. ประกาศข่าวใหม่
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableTvSoundByDefault}
                onChange={(e) =>
                  setDraft({ ...draft, enableTvSoundByDefault: e.target.checked })
                }
                className="mt-1 w-4 h-4 accent-[#2878c2]"
              />
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-slate-900">เปิดเสียงแจ้งเตือนคิวบนจอทีวี (/tv) เป็นค่าเริ่มต้น</div>
                <div className="text-slate-600 mt-0.5">
                  เล่นเสียงระฆังเบาๆ ทุกครั้งที่มีการเรียกคิวถัดไปหรือเรียกซ้ำ
                </div>
              </div>
            </label>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <label className="block text-xs font-semibold text-slate-900 mb-1.5">
                รหัส PIN 4 หลักสำหรับเข้าหน้า /admin
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                value={draft.adminPin}
                onChange={(e) =>
                  setDraft({ ...draft, adminPin: e.target.value.replace(/\D/g, '').slice(0, 4) })
                }
                className="w-36 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-base font-bold tracking-widest text-center"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                ระบุตัวเลข 4 หลัก (ค่าเริ่มต้นคือ 1234)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกการตั้งค่าทั้งหมด</span>
            </button>
            {savedMsg && (
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {savedMsg}
              </span>
            )}
          </div>
        </section>
      </form>

      {/* Backup / Restore JSON & Reset */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            สำรองข้อมูล / นำเข้าข้อมูล CMS (JSON Backup & Restore)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            ส่งออกข้อมูลหน่วยงาน เอกสาร Google Drive วิดีโอ ข่าวประกาศ และการตั้งค่าทั้งหมดเก็บไว้เป็นไฟล์สำรอง หรือย้ายไปเปิดบนเครื่องอื่นได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#2878c2]" />
            <span>สำรองข้อมูลทั้งหมด (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>นำเข้าไฟล์สำรอง (.json)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportJson}
          />

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-sm font-semibold text-rose-700 inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>รีเซ็ตเป็นค่าเริ่มต้น สตง.</span>
          </button>
        </div>

        {importMsg && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-medium ${
              importMsg.ok
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border border-rose-200 text-rose-900'
            }`}
          >
            {importMsg.text}
          </div>
        )}
      </section>

      {confirmReset && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmReset(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">
              ยืนยันการรีเซ็ตข้อมูลทั้งหมด?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ข้อมูลคิว หน่วยงาน เอกสาร วิดีโอ ข่าวประกาศ และการตั้งค่าทั้งหมดจะกลับไปเป็นข้อมูลตัวอย่างเริ่มต้นของ สตง.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllCmsToDefault();
                  onDataReloaded();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                ยืนยันรีเซ็ต
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
