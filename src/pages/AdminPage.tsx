import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  LogIn,
  LogOut,
  Megaphone,
  Monitor,
  PlayCircle,
  Settings2,
  ShieldAlert,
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
import { DEFAULT_APP_SETTINGS } from '../data/mockData';
import {
  addQueueEntry,
  callNextQueue,
  callSpecificQueue,
  deleteAnnouncement,
  deleteDocument,
  deleteFaq,
  deleteQueueEntry,
  deleteSystemGuide,
  deleteUnit,
  deleteVideo,
  recallQueue,
  resendAnnouncementPush,
  saveAppSettings,
  subscribeAnalytics,
  subscribeAnnouncements,
  subscribeDocuments,
  subscribeFaqs,
  subscribeQueue,
  subscribeSettings,
  subscribeSystemGuides,
  subscribeUnits,
  subscribeVideos,
  updateQueueStatus,
  updateQueueUnit,
  upsertAnnouncement,
  upsertDocument,
  upsertFaq,
  upsertSystemGuide,
  upsertUnit,
  upsertVideo,
} from '../services/dataService';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, googleProvider } from '../services/firebase';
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

export const AdminPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTabId>('queue');
  const [queue, setQueue] = useState<QueueEntry[]>([]);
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

  // Load app name/settings for login header
  useEffect(() => {
    return subscribeSettings(setSettings);
  }, []);

  // Firebase Authentication + RBAC Verification
  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthError('');
      if (!user) {
        setIsAdminAuthorized(false);
        setAuthReady(true);
        return;
      }

      setCheckingRole(true);
      try {
        const isBootstrapAdmin =
          Boolean(user.email) &&
          user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
          user.emailVerified;

        if (isBootstrapAdmin) {
          setIsAdminAuthorized(true);
        } else {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          setIsAdminAuthorized(adminDoc.exists() && adminDoc.data()?.role === 'admin');
        }
      } catch {
        setIsAdminAuthorized(false);
      } finally {
        setCheckingRole(false);
        setAuthReady(true);
      }
    });
  }, []);

  // Subscribe to all live Cloud Firestore collections once verified as Admin
  useEffect(() => {
    if (!isAdminAuthorized) return;
    const unsubs = [
      subscribeQueue(setQueue),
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
  }, [isAdminAuthorized]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') return;
      setAuthError(
        'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาอนุญาตป๊อปอัปเบราว์เซอร์แล้วลองใหม่อีกครั้ง'
      );
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsAdminAuthorized(false);
  };

  const runMutation = async (fn: () => Promise<void>, successText?: string) => {
    try {
      await fn();
      if (successText) showToast('ok', successText);
    } catch {
      showToast(
        'err',
        'บันทึกข้อมูลไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือสิทธิ์ผู้ดูแลระบบ'
      );
    }
  };

  // --- LOADING AUTH STATE ---
  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="rounded-2xl bg-white border border-slate-200 px-8 py-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#eff6fc] flex items-center justify-center mx-auto">
            <PixelCharacter character="praewa" size={40} label="น้องแพร" />
          </div>
          <p className="text-sm font-medium text-slate-700">กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...</p>
        </div>
      </div>
    );
  }

  // --- GOOGLE SIGN-IN SCREEN ---
  if (!authUser) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#164675] px-6 py-6 text-white text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-3">
              <PixelCharacter character="praewa" size={52} label="น้องแพร" />
            </div>
            <h1 className="text-lg font-semibold">ระบบหลังบ้านเจ้าหน้าที่ สบท.</h1>
            <p className="text-xs text-white/80 mt-1">
              {settings.appName} Cloud CMS · สตง.
            </p>
          </div>

          <div className="p-6 space-y-5 text-center">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-800">
                เข้าสู่ระบบด้วยบัญชี Google ผู้ดูแลระบบ
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                เพื่อความปลอดภัยของฐานข้อมูลกลางและการควบคุมหน้าจอทีวี (/tv) กรุณายืนยันตัวตนเจ้าหน้าที่ สบท. สตง.
              </p>
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>เข้าสู่ระบบด้วย Google</span>
            </button>

            <p className="text-[11px] text-slate-400">
              สิทธิ์ผู้ดูแลหลัก: <span className="font-mono">{BOOTSTRAP_ADMIN_EMAIL}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- UNAUTHORIZED ACCOUNT SCREEN ---
  if (!isAdminAuthorized) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-sm p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            บัญชี <strong className="font-mono text-slate-900">{authUser.email}</strong>{' '}
            ไม่ได้รับสิทธิ์เข้าถึงระบบหลังบ้าน สบท. สตง. กรุณาเข้าสู่ระบบด้วยบัญชีเจ้าหน้าที่ที่ได้รับอนุญาต (
            <span className="font-mono">{BOOTSTRAP_ADMIN_EMAIL}</span>)
          </p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบและสลับบัญชี Google</span>
          </button>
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
    { id: 'queue', label: 'จัดการคิวรายงานตัว & ทีวี', icon: Users },
    { id: 'announcements', label: 'ประกาศ รูปหน้าแรก & แจ้งเตือน', icon: Megaphone },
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
          <div className="px-2 pb-1 text-[11px] text-slate-500 truncate">
            ผู้ดูแล: <span className="font-mono text-slate-700">{authUser.email}</span>
          </div>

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
            onClick={() => void handleLogout()}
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
              {settings.appName} / หลังบ้าน สบท. สตง. (Cloud Real-Time)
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
              onClick={() => void handleLogout()}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-rose-700"
              aria-label="ออกจากระบบ"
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
              units={units}
              defaultBatchCode={settings.defaultBatchCode}
              onCallNext={() => runMutation(() => callNextQueue(queue))}
              onCallSpecific={(id) => runMutation(() => callSpecificQueue(id, queue))}
              onRecall={(id) => runMutation(() => recallQueue(id, queue))}
              onUpdateStatus={(id: string, status: QueueStatus) =>
                runMutation(() => updateQueueStatus(id, status, queue))
              }
              onUpdateUnit={(id: string, unitId: string) =>
                runMutation(() => updateQueueUnit(id, unitId, queue))
              }
              onDeleteQueue={(id: string) =>
                runMutation(() => deleteQueueEntry(id), 'ลบคิวรายงานตัวเรียบร้อยแล้ว')
              }
              onAddQueue={(entry: {
                fullName: string;
                personnelType: PersonnelType;
                batchCode: string;
                unitId: string;
              }) =>
                runMutation(
                  () => addQueueEntry(entry, queue),
                  'เพิ่มคิวรายงานตัวลงฐานข้อมูลแล้ว'
                )
              }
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
              onSaveGuide={(g) =>
                runMutation(() => upsertSystemGuide(g), 'บันทึกคู่มือระบบเรียบร้อยแล้ว')
              }
              onDeleteGuide={(id) =>
                runMutation(() => deleteSystemGuide(id), 'ลบคู่มือระบบเรียบร้อยแล้ว')
              }
              onSaveFaq={(f) =>
                runMutation(() => upsertFaq(f), 'บันทึกคำถามที่พบบ่อยเรียบร้อยแล้ว')
              }
              onDeleteFaq={(id) =>
                runMutation(() => deleteFaq(id), 'ลบคำถามเรียบร้อยแล้ว')
              }
            />
          )}

          {activeTab === 'units' && (
            <AdminUnitsTab
              units={units}
              onSaveUnit={(unit) =>
                runMutation(() => upsertUnit(unit), 'บันทึกข้อมูลหน่วยบรรจุเรียบร้อยแล้ว')
              }
              onDeleteUnit={(id) =>
                runMutation(() => deleteUnit(id), 'ลบข้อมูลหน่วยบรรจุเรียบร้อยแล้ว')
              }
            />
          )}

          {activeTab === 'analytics' && <AdminAnalyticsTab records={analytics} />}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              adminEmail={authUser.email || ''}
              cmsData={{
                units,
                documents,
                videos,
                guides,
                faqs,
                announcements,
                queue,
              }}
              onSaveSettings={(next) =>
                runMutation(() => saveAppSettings(next))
              }
            />
          )}
        </main>
      </div>
    </div>
  );
};
