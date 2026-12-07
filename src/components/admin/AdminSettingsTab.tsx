import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clearAllCmsData,
  exportFullCmsBackupJson,
  importFullCmsBackupJson,
} from '../../services/dataService';
import {
  AnnouncementItem,
  AppSettings,
  DocumentItem,
  FaqItem,
  MicroLearningVideo,
  PositionItem,
  QueueEntry,
  SystemGuide,
  UnitInfo,
} from '../../types/sao';

interface AdminSettingsTabProps {
  settings: AppSettings;
  cmsData: {
    positions: PositionItem[];
    units: UnitInfo[];
    documents: DocumentItem[];
    videos: MicroLearningVideo[];
    guides: SystemGuide[];
    faqs: FaqItem[];
    announcements: AnnouncementItem[];
    queue: QueueEntry[];
  };
  onSaveSettings: (next: AppSettings) => Promise<void> | void;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  cmsData,
  onSaveSettings,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [pinWarning, setPinWarning] = useState('');
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPin = (draft.adminPin || '').replace(/\D/g, '');
    if (cleanedPin.length !== 4) {
      setPinWarning('กรุณากำหนดรหัสผ่านหลังบ้านเป็นตัวเลข 4 หลักเท่านั้น (เช่น 5555)');
      return;
    }
    setPinWarning('');
    setSaving(true);
    try {
      const next: AppSettings = {
        ...draft,
        adminPin: cleanedPin,
        appName: draft.appName.trim() || 'SAO Friends',
        organizationCredit:
          draft.organizationCredit.trim() ||
          'จัดทำโดย สำนักบริหารทรัพยากรบุคคล สำนักงานการตรวจเงินแผ่นดิน',
      };
      setDraft(next);
      await onSaveSettings(next);
      setSavedMsg('บันทึกการตั้งค่าระบบและรหัสผ่านหลังบ้านเรียบร้อยแล้ว');
      setTimeout(() => setSavedMsg(''), 4000);
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const json = exportFullCmsBackupJson({
      settings,
      ...cmsData,
    });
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
    setImportMsg({ ok: true, text: 'กำลังนำเข้าข้อมูลสำรองขึ้นฐานข้อมูล...' });
    const text = await file.text();
    const result = await importFullCmsBackupJson(text);
    if (result.ok) {
      setImportMsg({
        ok: true,
        text: 'นำเข้าข้อมูลสำรองสำเร็จ ระบบบันทึกและอัปเดตทุกอุปกรณ์แล้ว',
      });
    } else {
      setImportMsg({ ok: false, text: result.error || 'ไม่สามารถนำเข้าไฟล์ได้' });
    }
    e.target.value = '';
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearAllCmsData();
      setConfirmClear(false);
      setImportMsg({
        ok: true,
        text: 'ล้างข้อมูลคิว หน่วยงาน เอกสาร วิดีโอ ประกาศ และสถิติทั้งหมดเรียบร้อยแล้ว',
      });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
        {/* General Branding & Copy */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 bg-[#eff6fc] border-b border-[#2878c2]/15 flex items-center gap-2.5">
            <Settings2 className="w-5 h-5 text-[#2878c2]" />
            <div>
              <h2 className="text-base font-semibold text-[#164675]">
                ตั้งค่าข้อมูลทั่วไปและข้อความต้อนรับ
              </h2>
              <p className="text-xs text-slate-600">
                ปรับแต่งชื่อระบบ ข้อความต้อนรับ และเครดิตหน่วยงานผู้จัดทำ
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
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
                โหมดหน้าจอทีวี (/tv) ปัจจุบัน
              </label>
              <select
                value={draft.tvDisplayMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    tvDisplayMode: e.target.value as 'live' | 'loop',
                  })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="live">โหมดเรียกคิวสด (Live Queue)</option>
                <option value="loop">โหมดวนรายชื่อและสังกัดอัตโนมัติ (Auto-Loop)</option>
              </select>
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
                ข้อความแถบล่างหน้าจอทีวี (/tv)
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

        {/* Feature Toggles & Admin PIN */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 bg-indigo-50 border-b border-indigo-200/70 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-indigo-700" />
            <div>
              <h2 className="text-base font-semibold text-indigo-950">
                เปิด–ปิดฟีเจอร์ และรหัสผ่านหลังบ้าน (Admin PIN)
              </h2>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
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
                    แสดงมินิเกมคัดแยกแฟ้มและเช็กชัวร์สิทธิ–ระเบียบ สตง. บนหน้าข้าราชการใหม่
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
                    อนุญาตให้เด้งแถบเตือนและ Web Notification ข้ามเครื่องเมื่อ สบท. ประกาศข่าวใหม่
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
                    เล่นเสียงระฆังเบาๆ ทุกครั้งที่มีการเรียกคิวถัดไปหรือเรียกซ้ำในโหมดเรียกคิวสด
                  </div>
                </div>
              </label>

              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="text-xs font-semibold text-amber-950 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  <span>รหัสผ่านเข้าหน้าหลังบ้าน (ตัวเลข 4 หลัก)</span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={draft.adminPin}
                  onChange={(e) => {
                    setPinWarning('');
                    setDraft({
                      ...draft,
                      adminPin: e.target.value.replace(/\D/g, '').slice(0, 4),
                    });
                  }}
                  placeholder="5555"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-amber-300 bg-white font-mono text-base font-bold tracking-[0.35em] text-slate-900"
                />
                <p className="text-[11px] text-amber-900/80">
                  รหัสผ่านเริ่มต้นคือ <strong className="font-mono">5555</strong> สามารถเปลี่ยนเป็นเลข 4 หลักใหม่และกดบันทึกได้ทันที
                </p>
                {pinWarning && (
                  <p className="text-xs font-medium text-rose-700">{pinWarning}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-300 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าทั้งหมด'}</span>
              </button>
              {savedMsg && (
                <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {savedMsg}
                </span>
              )}
            </div>
          </div>
        </section>
      </form>

      {/* Backup / Restore JSON & Clear All */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-slate-100 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            สำรองข้อมูล / นำเข้าข้อมูล CMS (JSON Backup & Restore)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            ส่งออกข้อมูลคิว หน่วยงาน เอกสาร Google Drive วิดีโอ ข่าวประกาศ และการตั้งค่าทั้งหมดเก็บไว้เป็นไฟล์สำรอง หรือนำเข้ากลับขึ้นฐานข้อมูลได้ทันที
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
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
              onClick={() => setConfirmClear(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-sm font-semibold text-rose-700 inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>ล้างข้อมูลทั้งหมดในฐานข้อมูล</span>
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
        </div>
      </section>

      {confirmClear && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !clearing && setConfirmClear(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">
              ยืนยันการล้างข้อมูลทั้งหมด?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ข้อมูลคิว หน่วยงาน เอกสาร วิดีโอ คู่มือ คำถามที่พบบ่อย ข่าวประกาศ และสถิติทั้งหมดในฐานข้อมูลจะถูกลบออกทั้งหมดเพื่อเริ่มต้นใหม่
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleClearAll()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 disabled:bg-rose-300 text-white text-sm font-semibold"
              >
                {clearing ? 'กำลังล้างข้อมูล...' : 'ยืนยันล้างข้อมูล'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
