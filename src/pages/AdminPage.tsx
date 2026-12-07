import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Delete,
  ExternalLink,
  FileText,
  Lock,
  LogOut,
  Megaphone,
  Monitor,
  PlayCircle,
  Settings2,
  Users,
} from 'lucide-react';
import { AdminAnalyticsTab } from '../components/admin/AdminAnalyticsTab';
import { AdminAnnouncementsTab } from '../components/admin/AdminAnnouncementsTab';
import { AdminContentTab } from '../components/admin/AdminContentTab';
import { AdminDocumentsTab } from '../components/admin/AdminDocumentsTab';
import { AdminPositionsTab } from '../components/admin/AdminPositionsTab';
import { AdminQueueTab } from '../components/admin/AdminQueueTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminUnitsTab } from '../components/admin/AdminUnitsTab';
import { DEFAULT_APP_SETTINGS } from '../data/mockData';
import {
  addQueueEntry,
  bulkAddPositions,
  bulkAddQueueEntries,
  bulkAddUnits,
  bulkDeleteCollectionDocs,
  callNextQueue,
  callSpecificQueue,
  clearCollectionDocs,
  DeletableCmsCollection,
  deleteAnnouncement,
  deleteDocument,
  deleteFaq,
  deletePosition,
  deleteQueueEntry,
  deleteSystemGuide,
  deleteUnit,
  deleteVideo,
  recallQueue,
  reorderPositions,
  reorderQueueEntries,
  reorderUnits,
  resendAnnouncementPush,
  saveAppSettings,
  subscribeAnalytics,
  subscribeAnnouncements,
  subscribeDocuments,
  subscribeFaqs,
  subscribePositions,
  subscribeQueue,
  subscribeSettings,
  subscribeSystemGuides,
  subscribeUnits,
  subscribeVideos,
  updateQueueEntryFields,
  updateQueueStatus,
  upsertAnnouncement,
  upsertDocument,
  upsertFaq,
  upsertPosition,
  upsertSystemGuide,
  upsertUnit,
  upsertVideo,
} from '../services/dataService';
import {
  AnalyticsRecord,
  AnnouncementItem,
  AppSettings,
  DocumentItem,
  FaqItem,
  MicroLearningVideo,
  PersonnelType,
  PositionItem,
  QueueEntry,
  QueueStatus,
  SystemGuide,
  UnitInfo,
} from '../types/sao';

type AdminTabId =
  | 'queue'
  | 'positions'
  | 'units'
  | 'announcements'
  | 'documents'
  | 'content'
  | 'analytics'
  | 'settings';

const ADMIN_SESSION_KEY = 'sao_friends_admin_pin_verified';
const HR_MASCOT_URL = '/assets/aistudio/Gemini_Generated_Image_giaz6igiaz6igiaz_a73a7637.png';

export const AdminPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTabId>('queue');
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [positions, setPositions] = useState<PositionItem[]>([]);
  const [units, setUnits] = useState<UnitInfo[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [videos, setVideos] = useState<MicroLearningVideo[]>([]);
  const [guides, setGuides] = useState<SystemGuide[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsRecord[]>([]);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  // Load settings immediately so live PIN (default 5555) is always current
  useEffect(() => {
    return subscribeSettings(setSettings);
  }, []);

  // Subscribe to all live Cloud Firestore collections once PIN unlocked
  useEffect(() => {
    if (!isUnlocked) return;
    const unsubs = [
      subscribeQueue(setQueue),
      subscribePositions(setPositions),
      subscribeUnits(setUnits),
      subscribeDocuments(setDocuments),
      subscribeVideos(setVideos),
      subscribeSystemGuides(setGuides),
      subscribeFaqs(setFaqs),
      subscribeAnnouncements(setAnnouncements),
      subscribeAnalytics(setAnalytics),
    ];
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isUnlocked]);

  const expectedPin = /^\d{4}$/.test(settings.adminPin || '') ? settings.adminPin : '5555';

  const verifyPin = useCallback(
    (candidate: string) => {
      if (candidate === expectedPin) {
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
        } catch {
          // ignore storage errors
        }
        setPinError('');
        setPinInput('');
        setIsUnlocked(true);
      } else {
        setPinError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        setPinInput('');
      }
    },
    [expectedPin]
  );

  const handleAppendDigit = useCallback(
    (digit: string) => {
      setPinError('');
      setPinInput((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          window.setTimeout(() => verifyPin(next), 120);
        }
        return next;
      });
    },
    [verifyPin]
  );

  const handleBackspace = useCallback(() => {
    setPinError('');
    setPinInput((prev) => prev.slice(0, -1));
  }, []);

  // Allow typing PIN on physical keyboard
  useEffect(() => {
    if (isUnlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleAppendDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isUnlocked, handleAppendDigit, handleBackspace]);

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsUnlocked(false);
    setPinInput('');
    setPinError('');
  };

  const runMutation = async (fn: () => Promise<void>, successText?: string) => {
    try {
      await fn();
      if (successText) showToast('ok', successText);
    } catch {
      showToast(
        'err',
        'บันทึกข้อมูลไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'
      );
    }
  };

  const handleBulkDelete = (
    collectionName: DeletableCmsCollection,
    ids: string[],
    entityLabel: string
  ) =>
    runMutation(async () => {
      const removed = await bulkDeleteCollectionDocs(collectionName, ids);
      if (removed > 0) {
        showToast('ok', `ลบ${entityLabel}ที่เลือกจำนวน ${removed} รายการเรียบร้อยแล้ว`);
      }
    });

  const handleClearCollection = (
    collectionName: DeletableCmsCollection,
    entityLabel: string
  ) =>
    runMutation(async () => {
      const removed = await clearCollectionDocs(collectionName);
      showToast(
        'ok',
        removed > 0
          ? `ล้าง${entityLabel}ทั้งหมดจำนวน ${removed} รายการเรียบร้อยแล้ว`
          : `ไม่มี${entityLabel}ค้างอยู่ในตารางแล้ว`
      );
    });

  // --- 4-DIGIT PIN LOGIN SCREEN ---
  if (!isUnlocked) {
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-lg overflow-hidden">
          <div className="bg-[#164675] px-6 py-6 text-white text-center">
            <div className="w-20 h-20 rounded-full bg-white p-1.5 shadow-md mx-auto mb-3 overflow-hidden flex items-center justify-center">
              <img
                src={HR_MASCOT_URL}
                alt="มาสคอต สบท. สตง."
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <h1 className="text-lg font-bold tracking-tight">ระบบหลังบ้านเจ้าหน้าที่ สบท.</h1>
            <p className="text-xs text-sky-200 mt-1">
              {settings.appName} Admin Console · สตง.
            </p>
          </div>

          <div className="p-6 space-y-5">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <Lock className="w-4 h-4 text-[#2878c2]" />
                <span>กรอกรหัสผ่านผู้ดูแลระบบ 4 หลัก</span>
              </div>
              <p className="text-xs text-slate-500">
                พิมพ์ตัวเลขจากแป้นพิมพ์หรือกดปุ่มด้านล่างเพื่อเข้าสู่ระบบจัดการ
              </p>
            </div>

            {/* 4 PIN Dots */}
            <div className="flex items-center justify-center gap-3.5 py-1">
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pinInput.length;
                return (
                  <div
                    key={idx}
                    className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center font-mono text-2xl font-bold transition-all ${
                      filled
                        ? 'border-[#2878c2] bg-[#eff6fc] text-[#164675] scale-105'
                        : 'border-slate-200 bg-slate-50 text-slate-300'
                    }`}
                  >
                    {filled ? '•' : ''}
                  </div>
                );
              })}
            </div>

            {pinError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800 text-center">
                {pinError}
              </div>
            )}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {digits.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAppendDigit(d)}
                  className="min-h-[52px] rounded-xl border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 active:scale-95 text-lg font-mono font-bold text-slate-800 transition-all"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPinInput('');
                  setPinError('');
                }}
                className="min-h-[52px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors"
              >
                ล้างค่า
              </button>
              <button
                type="button"
                onClick={() => handleAppendDigit('0')}
                className="min-h-[52px] rounded-xl border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/40 active:scale-95 text-lg font-mono font-bold text-slate-800 transition-all"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="ลบตัวเลข"
                className="min-h-[52px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:text-rose-700 text-slate-600 flex items-center justify-center transition-colors"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- ADMIN CMS WORKSPACE (8 FULL MODULES WITH DISTINCT COLOR CODING) ---
  const sidebarItems: {
    id: AdminTabId;
    label: string;
    icon: React.FC<{ className?: string }>;
    activeBg: string;
    activeText: string;
    iconColor: string;
    headerBar: string;
  }[] = [
    {
      id: 'queue',
      label: 'จัดการคิวรายงานตัว & ทีวี',
      icon: Users,
      activeBg: 'bg-[#eff6fc] border-[#2878c2]/30',
      activeText: 'text-[#164675]',
      iconColor: 'text-[#2878c2]',
      headerBar: 'bg-[#1e5fa8]',
    },
    {
      id: 'positions',
      label: 'ตารางตำแหน่ง',
      icon: Briefcase,
      activeBg: 'bg-violet-50 border-violet-200',
      activeText: 'text-violet-950',
      iconColor: 'text-violet-600',
      headerBar: 'bg-violet-700',
    },
    {
      id: 'units',
      label: 'ตารางสังกัด & อัตราว่าง',
      icon: Building2,
      activeBg: 'bg-indigo-50 border-indigo-200',
      activeText: 'text-indigo-950',
      iconColor: 'text-indigo-600',
      headerBar: 'bg-indigo-700',
    },
    {
      id: 'announcements',
      label: 'ประกาศ รูปหน้าแรก & แจ้งเตือน',
      icon: Megaphone,
      activeBg: 'bg-rose-50 border-rose-200',
      activeText: 'text-rose-900',
      iconColor: 'text-rose-600',
      headerBar: 'bg-rose-700',
    },
    {
      id: 'documents',
      label: 'เอกสาร & Google Drive',
      icon: FileText,
      activeBg: 'bg-emerald-50 border-emerald-200',
      activeText: 'text-emerald-900',
      iconColor: 'text-emerald-600',
      headerBar: 'bg-emerald-700',
    },
    {
      id: 'content',
      label: 'วิดีโอ คู่มือ & FAQ',
      icon: PlayCircle,
      activeBg: 'bg-amber-50 border-amber-200',
      activeText: 'text-amber-950',
      iconColor: 'text-amber-600',
      headerBar: 'bg-amber-600',
    },
    {
      id: 'analytics',
      label: 'สถิติการเรียนรู้ & CSV',
      icon: BarChart3,
      activeBg: 'bg-teal-50 border-teal-200',
      activeText: 'text-teal-900',
      iconColor: 'text-teal-600',
      headerBar: 'bg-teal-700',
    },
    {
      id: 'settings',
      label: 'ตั้งค่าระบบ & รหัสผ่าน',
      icon: Settings2,
      activeBg: 'bg-slate-100 border-slate-300',
      activeText: 'text-slate-900',
      iconColor: 'text-slate-700',
      headerBar: 'bg-slate-800',
    },
  ];

  const activeItem =
    sidebarItems.find((i) => i.id === activeTab) || sidebarItems[0];

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-68 lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#eff6fc] border border-[#2878c2]/25 p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={HR_MASCOT_URL}
                alt="มาสคอต สบท."
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </span>
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">
                {settings.appName} CMS
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                สำนักบริหารทรัพยากรบุคคล (สบท.)
              </div>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? `${item.activeBg} ${item.activeText} font-semibold`
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? item.iconColor : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-100 space-y-2">
          <a
            href="/tv"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#091829] hover:bg-[#10253d] text-xs font-semibold text-white flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-amber-300" />
              เปิดหน้าจอทีวี (/tv)
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-sky-300" />
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>ล็อกหน้าจอหลังบ้าน</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`${activeItem.headerBar} text-white px-5 sm:px-8 py-4 flex items-center justify-between gap-4 sticky top-0 z-20 shadow-xs transition-colors`}
        >
          <div className="min-w-0">
            <div className="text-xs text-white/75">
              {settings.appName} / ระบบหลังบ้าน สบท. สตง.
            </div>
            <h1 className="text-base sm:text-xl font-bold truncate">
              {activeItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/tv"
              target="_blank"
              rel="noopener noreferrer"
              className="lg:hidden min-h-[40px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Monitor className="w-4 h-4 text-amber-300" />
              <span>จอทีวี /tv</span>
            </a>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>ดูหน้าข้าราชการใหม่</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/80" />
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/15 text-white hover:bg-rose-600"
              aria-label="ล็อกหน้าจอหลังบ้าน"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-5">
          {statusBanner && (
            <div
              className={`rounded-xl px-4 py-3 text-sm flex items-center gap-2.5 border ${
                statusBanner.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {statusBanner.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
          )}

          {activeTab === 'queue' && (
            <AdminQueueTab
              queue={queue}
              positions={positions}
              units={units}
              tvDisplayMode={settings.tvDisplayMode}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onChangeTvDisplayMode={(mode) =>
                runMutation(
                  () => saveAppSettings({ ...settings, tvDisplayMode: mode }),
                  mode === 'loop'
                    ? 'สลับหน้าจอทีวี (/tv) เป็นโหมดวนรายชื่อและสังกัดอัตโนมัติแล้ว'
                    : 'สลับหน้าจอทีวี (/tv) เป็นโหมดเรียกคิวสดแล้ว'
                )
              }
              onCallNext={() => runMutation(() => callNextQueue(queue))}
              onCallSpecific={(id) => runMutation(() => callSpecificQueue(id, queue))}
              onRecall={(id) => runMutation(() => recallQueue(id, queue))}
              onUpdateStatus={(id: string, status: QueueStatus) =>
                runMutation(() => updateQueueStatus(id, status, queue))
              }
              onUpdateQueueFields={(id, patch) =>
                runMutation(() => updateQueueEntryFields(id, patch, queue))
              }
              onReorderQueue={(ordered) =>
                runMutation(
                  () => reorderQueueEntries(ordered),
                  'สลับลำดับคิวรายงานตัวเรียบร้อยแล้ว'
                )
              }
              onDeleteQueue={(id: string) =>
                runMutation(() => deleteQueueEntry(id), 'ลบคิวรายงานตัวเรียบร้อยแล้ว')
              }
              onBulkDeleteQueue={(ids) => handleBulkDelete('queue', ids, 'คิวรายงานตัว')}
              onClearAllQueue={() => handleClearCollection('queue', 'คิวรายงานตัว')}
              onAddQueue={(entry: {
                fullName: string;
                positionId?: string;
                positionTitle?: string;
                personnelType: PersonnelType;
                batchCode: string;
                unitId: string;
              }) =>
                runMutation(
                  () => addQueueEntry(entry, queue),
                  'เพิ่มรายชื่อลงตารางคิวรายงานตัวแล้ว'
                )
              }
              onBulkAddQueue={(rows) =>
                runMutation(async () => {
                  const count = await bulkAddQueueEntries(rows, queue);
                  if (count > 0) {
                    showToast('ok', `นำเข้ารายชื่อลงตารางคิวแล้ว ${count} คน`);
                  }
                })
              }
            />
          )}

          {activeTab === 'positions' && (
            <AdminPositionsTab
              positions={positions}
              queue={queue}
              onSavePosition={(item) =>
                runMutation(() => upsertPosition(item), 'บันทึกข้อมูลตำแหน่งเรียบร้อยแล้ว')
              }
              onBulkAddPositions={(rows) =>
                runMutation(async () => {
                  const count = await bulkAddPositions(rows, positions);
                  if (count > 0) {
                    showToast('ok', `นำเข้าตำแหน่งใหม่แล้ว ${count} รายการ`);
                  }
                })
              }
              onReorderPositions={(ordered) =>
                runMutation(() => reorderPositions(ordered), 'จัดลำดับตำแหน่งเรียบร้อยแล้ว')
              }
              onDeletePosition={(id) =>
                runMutation(() => deletePosition(id), 'ลบตำแหน่งเรียบร้อยแล้ว')
              }
              onBulkDeletePositions={(ids) => handleBulkDelete('positions', ids, 'ตำแหน่ง')}
              onClearAllPositions={() => handleClearCollection('positions', 'ตำแหน่ง')}
            />
          )}

          {activeTab === 'units' && (
            <AdminUnitsTab
              units={units}
              queue={queue}
              onSaveUnit={(unit) =>
                runMutation(() => upsertUnit(unit), 'บันทึกข้อมูลสังกัดเรียบร้อยแล้ว')
              }
              onBulkAddUnits={(rows) =>
                runMutation(async () => {
                  const count = await bulkAddUnits(rows, units);
                  if (count > 0) {
                    showToast('ok', `นำเข้าสังกัดและอัตราว่างแล้ว ${count} แห่ง`);
                  }
                })
              }
              onReorderUnits={(ordered) =>
                runMutation(() => reorderUnits(ordered), 'จัดลำดับสังกัดเรียบร้อยแล้ว')
              }
              onDeleteUnit={(id) =>
                runMutation(() => deleteUnit(id), 'ลบข้อมูลสังกัดเรียบร้อยแล้ว')
              }
              onBulkDeleteUnits={(ids) => handleBulkDelete('units', ids, 'สังกัด')}
              onClearAllUnits={() => handleClearCollection('units', 'สังกัด')}
            />
          )}

          {activeTab === 'announcements' && (
            <AdminAnnouncementsTab
              announcements={announcements}
              onSaveAnnouncement={(item, triggerPush) =>
                runMutation(() => upsertAnnouncement(item, triggerPush))
              }
              onResendPush={(item) => runMutation(() => resendAnnouncementPush(item))}
              onDeleteAnnouncement={(id) =>
                runMutation(() => deleteAnnouncement(id), 'ลบข่าวประกาศเรียบร้อยแล้ว')
              }
              onBulkDeleteAnnouncements={(ids) =>
                handleBulkDelete('announcements', ids, 'ข่าวประกาศ')
              }
              onClearAllAnnouncements={() =>
                handleClearCollection('announcements', 'ข่าวประกาศ')
              }
            />
          )}

          {activeTab === 'documents' && (
            <AdminDocumentsTab
              documents={documents}
              onSaveDocument={(docItem) =>
                runMutation(() => upsertDocument(docItem), 'บันทึกข้อมูลเอกสารเรียบร้อยแล้ว')
              }
              onDeleteDocument={(id) =>
                runMutation(() => deleteDocument(id), 'ลบรายการเอกสารเรียบร้อยแล้ว')
              }
              onBulkDeleteDocuments={(ids) =>
                handleBulkDelete('documents', ids, 'เอกสาร')
              }
              onClearAllDocuments={() => handleClearCollection('documents', 'เอกสาร')}
            />
          )}

          {activeTab === 'content' && (
            <AdminContentTab
              videos={videos}
              guides={guides}
              faqs={faqs}
              onSaveVideo={(v) =>
                runMutation(() => upsertVideo(v), 'บันทึกข้อมูลวิดีโอเรียบร้อยแล้ว')
              }
              onDeleteVideo={(id) =>
                runMutation(() => deleteVideo(id), 'ลบวิดีโอเรียบร้อยแล้ว')
              }
              onBulkDeleteVideos={(ids) => handleBulkDelete('videos', ids, 'คลิปวิดีโอ')}
              onClearAllVideos={() => handleClearCollection('videos', 'คลิปวิดีโอ')}
              onSaveGuide={(g) =>
                runMutation(() => upsertSystemGuide(g), 'บันทึกคู่มือระบบเรียบร้อยแล้ว')
              }
              onDeleteGuide={(id) =>
                runMutation(() => deleteSystemGuide(id), 'ลบคู่มือระบบเรียบร้อยแล้ว')
              }
              onBulkDeleteGuides={(ids) => handleBulkDelete('guides', ids, 'คู่มือระบบ')}
              onClearAllGuides={() => handleClearCollection('guides', 'คู่มือระบบ')}
              onSaveFaq={(f) =>
                runMutation(() => upsertFaq(f), 'บันทึกคำถามที่พบบ่อยเรียบร้อยแล้ว')
              }
              onDeleteFaq={(id) =>
                runMutation(() => deleteFaq(id), 'ลบคำถามเรียบร้อยแล้ว')
              }
              onBulkDeleteFaqs={(ids) => handleBulkDelete('faqs', ids, 'คำถาม FAQ')}
              onClearAllFaqs={() => handleClearCollection('faqs', 'คำถาม FAQ')}
            />
          )}

          {activeTab === 'analytics' && (
            <AdminAnalyticsTab
              records={analytics}
              onBulkDeleteAnalytics={(ids) =>
                handleBulkDelete('analytics', ids, 'ข้อมูลสถิติ')
              }
              onClearAllAnalytics={() => handleClearCollection('analytics', 'ข้อมูลสถิติ')}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              cmsData={{
                positions,
                units,
                documents,
                videos,
                guides,
                faqs,
                announcements,
                queue,
              }}
              onSaveSettings={(next) => runMutation(() => saveAppSettings(next))}
            />
          )}
        </main>
      </div>
    </div>
  );
};
