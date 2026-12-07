import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  Delete,
  ExternalLink,
  FileText,
  KeyRound,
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
import { AdminQueueTab } from '../components/admin/AdminQueueTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminUnitsTab } from '../components/admin/AdminUnitsTab';
import { PixelCharacter } from '../components/pixel/PixelArtEngine';
import {
  addQueueEntry,
  callNextQueue,
  callSpecificQueue,
  deleteAnnouncement,
  deleteDocument,
  deleteFaq,
  deleteSystemGuide,
  deleteUnit,
  deleteVideo,
  getAnalyticsRecords,
  getAnnouncements,
  getAppSettings,
  getDocuments,
  getFaqs,
  getQueueList,
  getSystemGuides,
  getUnits,
  getVideos,
  recallQueue,
  resendAnnouncementPush,
  saveAppSettings,
  subscribeToSync,
  updateQueueStatus,
  updateQueueUnit,
  upsertAnnouncement,
  upsertDocument,
  upsertFaq,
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
  QueueEntry,
  QueueStatus,
  SystemGuide,
  UnitInfo,
} from '../types/sao';

type AdminTabId =
  | 'queue'
  | 'announcements'
  | 'documents'
  | 'content'
  | 'units'
  | 'analytics'
  | 'settings';

const SESSION_AUTH_KEY = 'sao_friends_admin_auth_v1';

export const AdminPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(() => getAppSettings());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => sessionStorage.getItem(SESSION_AUTH_KEY) === 'true'
  );
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const [activeTab, setActiveTab] = useState<AdminTabId>('queue');
  const [queue, setQueue] = useState<QueueEntry[]>(() => getQueueList());
  const [units, setUnits] = useState<UnitInfo[]>(() => getUnits());
  const [documents, setDocuments] = useState<DocumentItem[]>(() => getDocuments());
  const [videos, setVideos] = useState<MicroLearningVideo[]>(() => getVideos());
  const [guides, setGuides] = useState<SystemGuide[]>(() => getSystemGuides());
  const [faqs, setFaqs] = useState<FaqItem[]>(() => getFaqs());
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() =>
    getAnnouncements()
  );
  const [analytics, setAnalytics] = useState<AnalyticsRecord[]>(() =>
    getAnalyticsRecords()
  );

  const reloadAllData = useCallback(() => {
    setSettings(getAppSettings());
    setQueue(getQueueList());
    setUnits(getUnits());
    setDocuments(getDocuments());
    setVideos(getVideos());
    setGuides(getSystemGuides());
    setFaqs(getFaqs());
    setAnnouncements(getAnnouncements());
    setAnalytics(getAnalyticsRecords());
  }, []);

  useEffect(() => {
    return subscribeToSync((msg) => {
      if (msg.type === 'QUEUE_UPDATED') setQueue(getQueueList());
      else if (msg.type === 'UNITS_UPDATED') setUnits(getUnits());
      else if (msg.type === 'ANALYTICS_UPDATED') setAnalytics(getAnalyticsRecords());
      else if (msg.type === 'ANNOUNCEMENTS_UPDATED' || msg.type === 'ANNOUNCEMENT_POSTED') {
        setAnnouncements(getAnnouncements());
      } else if (msg.type === 'CMS_UPDATED') {
        if (msg.payload.entity === 'documents') setDocuments(getDocuments());
        if (msg.payload.entity === 'videos') setVideos(getVideos());
        if (msg.payload.entity === 'guides') setGuides(getSystemGuides());
        if (msg.payload.entity === 'faqs') setFaqs(getFaqs());
        if (msg.payload.entity === 'settings') setSettings(getAppSettings());
      }
    });
  }, []);

  const verifyPin = useCallback(
    (candidate: string) => {
      const expected = settings.adminPin || '1234';
      if (candidate === expected) {
        sessionStorage.setItem(SESSION_AUTH_KEY, 'true');
        setIsAuthenticated(true);
        setPinError('');
        setPinInput('');
      } else {
        setPinError('รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        setPinInput('');
      }
    },
    [settings.adminPin]
  );

  const handleDigitClick = (digit: string) => {
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError('');
    if (next.length === 4) {
      verifyPin(next);
    }
  };

  const handleBackspace = () => {
    setPinInput((prev) => prev.slice(0, -1));
    setPinError('');
  };

  useEffect(() => {
    if (isAuthenticated) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        setPinInput((prev) => {
          if (prev.length >= 4) return prev;
          const next = prev + e.key;
          if (next.length === 4) {
            setTimeout(() => verifyPin(next), 60);
          }
          return next;
        });
        setPinError('');
      } else if (e.key === 'Backspace') {
        setPinInput((prev) => prev.slice(0, -1));
        setPinError('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated, verifyPin]);

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    setIsAuthenticated(false);
    setPinInput('');
  };

  // --- PIN LOGIN SCREEN ---
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#164675] px-6 py-6 text-white text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-3">
              <PixelCharacter character="praewa" size={52} label="น้องแพร" />
            </div>
            <h1 className="text-lg font-semibold">ระบบหลังบ้านเจ้าหน้าที่ สบท.</h1>
            <p className="text-xs text-white/80 mt-1">
              {settings.appName} Admin Console · สตง.
            </p>
          </div>

          <div className="p-6 space-y-6">
            <div className="text-center">
              <p className="text-sm font-medium text-slate-700 mb-3 flex items-center justify-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#2878c2]" />
                <span>กรอกรหัส PIN 4 หลักเพื่อเข้าสู่ระบบ</span>
              </p>
              <div className="flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = idx < pinInput.length;
                  return (
                    <div
                      key={idx}
                      className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-xl font-bold transition-colors ${
                        filled
                          ? 'border-[#2878c2] bg-[#eff6fc] text-[#164675]'
                          : 'border-slate-200 bg-slate-50 text-slate-300'
                      }`}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {pinError ? (
                <p className="text-xs font-medium text-rose-600 mt-3">{pinError}</p>
              ) : (
                <p className="text-xs text-slate-400 mt-3">
                  รหัสผ่านเริ่มต้น:{' '}
                  <span className="font-mono font-semibold text-slate-600">1234</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigitClick(digit)}
                  className="min-h-[52px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-[#eff6fc] font-mono text-lg font-semibold text-slate-800 transition-colors"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPinInput('');
                  setPinError('');
                }}
                className="min-h-[52px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600"
              >
                ล้างค่า
              </button>
              <button
                type="button"
                onClick={() => handleDigitClick('0')}
                className="min-h-[52px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-[#eff6fc] font-mono text-lg font-semibold text-slate-800 transition-colors"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="ลบตัวเลข"
                className="min-h-[52px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- ADMIN CMS WORKSPACE (7 FULL MODULES) ---
  const sidebarItems: {
    id: AdminTabId;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'queue', label: 'จัดการคิวรายงานตัว', icon: Users },
    { id: 'announcements', label: 'ข่าวประกาศ & แจ้งเตือน', icon: Megaphone },
    { id: 'documents', label: 'เอกสาร & Google Drive', icon: FileText },
    { id: 'content', label: 'วิดีโอ คู่มือ & FAQ', icon: PlayCircle },
    { id: 'units', label: 'หน่วยงานและบ้านพัก', icon: Building2 },
    { id: 'analytics', label: 'สถิติการเรียนรู้ & CSV', icon: BarChart3 },
    { id: 'settings', label: 'ตั้งค่าระบบ & สำรองข้อมูล', icon: Settings2 },
  ];

  const activeTitle =
    sidebarItems.find((i) => i.id === activeTab)?.label || 'จัดการระบบ';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#eff6fc] border border-[#2878c2]/20 flex items-center justify-center shrink-0 overflow-hidden">
              <PixelCharacter character="phum" size={32} label="พี่ภูมิ" />
            </span>
            <div className="min-w-0">
              <div className="font-semibold text-sm text-slate-900 truncate">
                {settings.appName} CMS
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                สำนักบริหารทรัพยากรบุคคล (สบท.)
              </div>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#eff6fc] text-[#194f82] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#2878c2]' : 'text-slate-400'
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
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#2878c2]" />
              เปิดหน้าจอทีวี (/tv)
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">
              {settings.appName} / หลังบ้าน สบท. สตง.
            </div>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/tv"
              target="_blank"
              rel="noopener noreferrer"
              className="lg:hidden min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Monitor className="w-4 h-4 text-[#2878c2]" />
              <span>จอทีวี /tv</span>
            </a>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>ดูหน้าผู้บรรจุใหม่</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-rose-700"
              aria-label="ออกจากระบบ"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'queue' && (
            <AdminQueueTab
              queue={queue}
              units={units}
              onCallNext={() => setQueue(callNextQueue())}
              onCallSpecific={(id) => setQueue(callSpecificQueue(id))}
              onRecall={(id) => setQueue(recallQueue(id))}
              onUpdateStatus={(id: string, status: QueueStatus) =>
                setQueue(updateQueueStatus(id, status))
              }
              onUpdateUnit={(id: string, unitId: string) =>
                setQueue(updateQueueUnit(id, unitId))
              }
              onAddQueue={(entry: {
                fullName: string;
                personnelType: PersonnelType;
                batchCode: string;
                unitId: string;
              }) => setQueue(addQueueEntry(entry))}
            />
          )}

          {activeTab === 'announcements' && (
            <AdminAnnouncementsTab
              announcements={announcements}
              onSaveAnnouncement={(item, triggerPush) =>
                setAnnouncements(upsertAnnouncement(item, triggerPush))
              }
              onResendPush={(item) => resendAnnouncementPush(item)}
              onDeleteAnnouncement={(id) => setAnnouncements(deleteAnnouncement(id))}
            />
          )}

          {activeTab === 'documents' && (
            <AdminDocumentsTab
              documents={documents}
              onSaveDocument={(doc) => setDocuments(upsertDocument(doc))}
              onDeleteDocument={(id) => setDocuments(deleteDocument(id))}
            />
          )}

          {activeTab === 'content' && (
            <AdminContentTab
              videos={videos}
              guides={guides}
              faqs={faqs}
              onSaveVideo={(v) => setVideos(upsertVideo(v))}
              onDeleteVideo={(id) => setVideos(deleteVideo(id))}
              onSaveGuide={(g) => setGuides(upsertSystemGuide(g))}
              onDeleteGuide={(id) => setGuides(deleteSystemGuide(id))}
              onSaveFaq={(f) => setFaqs(upsertFaq(f))}
              onDeleteFaq={(id) => setFaqs(deleteFaq(id))}
            />
          )}

          {activeTab === 'units' && (
            <AdminUnitsTab
              units={units}
              onSaveUnit={(unit) => setUnits(upsertUnit(unit))}
              onDeleteUnit={(id) => setUnits(deleteUnit(id))}
            />
          )}

          {activeTab === 'analytics' && <AdminAnalyticsTab records={analytics} />}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              onSaveSettings={(next) => setSettings(saveAppSettings(next))}
              onDataReloaded={reloadAllData}
            />
          )}
        </main>
      </div>
    </div>
  );
};
