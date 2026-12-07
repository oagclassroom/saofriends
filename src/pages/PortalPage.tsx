import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Home,
  Megaphone,
  Smartphone,
  Trophy,
  X,
} from 'lucide-react';
import { AddToHomeScreenModal } from '../components/portal/AddToHomeScreenModal';
import { ChecklistTab } from '../components/portal/ChecklistTab';
import { HomeTab } from '../components/portal/HomeTab';
import { LearnTab } from '../components/portal/LearnTab';
import { NotificationsDrawer } from '../components/portal/NotificationsDrawer';
import { ProfileSetupModal } from '../components/portal/ProfileSetupModal';
import { UnitsTab } from '../components/portal/UnitsTab';
import { DEFAULT_APP_SETTINGS } from '../data/mockData';
import {
  calculateProgressMetrics,
  ensureCivilServantProfile,
  ensureNotificationServiceWorker,
  getFontSizePreference,
  getLearningState,
  getMobileNotifOptIn,
  saveFontSizePreference,
  saveLearningState,
  saveMobileNotifOptIn,
  saveUserProfile,
  subscribeAnnouncements,
  subscribeDocuments,
  subscribeFaqs,
  subscribeSettings,
  subscribeSystemGuides,
  subscribeUnits,
  subscribeVideos,
  triggerRealSystemNotification,
} from '../services/dataService';
import {
  AnnouncementItem,
  AppSettings,
  DocumentItem,
  FaqItem,
  FontSizePreference,
  LearnSubTabId,
  MainTabId,
  MicroLearningVideo,
  PersonnelType,
  SystemGuide,
  UnitInfo,
  UserLearningState,
  UserProfile,
} from '../types/sao';

const HR_MASCOT_URL = '/assets/aistudio/Gemini_Generated_Image_giaz6igiaz6igiaz_a73a7637.png';

function playSoftNotifyTone(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
    setTimeout(() => ctx.close().catch(() => {}), 600);
  } catch {
    // Ignore autoplay restriction
  }
}

/**
 * Route 1: Onboarding Portal for Newly Appointed Civil Servants (/)
 * SECURITY: Strictly NO links, buttons, or references to /admin or /tv anywhere on this page.
 */
export const PortalPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [units, setUnits] = useState<UnitInfo[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [videos, setVideos] = useState<MicroLearningVideo[]>([]);
  const [systemGuides, setSystemGuides] = useState<SystemGuide[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  // Directly initialize civil-servant profile with NO first-visit login wall
  const [profile, setProfile] = useState<UserProfile>(() => ensureCivilServantProfile());
  const [learning, setLearning] = useState<UserLearningState>(() => getLearningState());
  const [fontSize, setFontSize] = useState<FontSizePreference>(() =>
    getFontSizePreference()
  );

  const [mobileNotifEnabled, setMobileNotifEnabled] = useState<boolean>(() =>
    getMobileNotifOptIn()
  );
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [liveToast, setLiveToast] = useState<AnnouncementItem | null>(null);

  const [activeTab, setActiveTab] = useState<MainTabId>('home');
  const [learnSubTab, setLearnSubTab] = useState<LearnSubTabId>('quest');
  const [selectedUnit, setSelectedUnit] = useState<UnitInfo | null>(null);
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const deepLinkUnitParam = searchParams.get('unit');

  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;
  const hasLoadedAnnouncementsRef = useRef(false);
  const seenPushNonceRef = useRef<Map<string, number>>(new Map());

  const dispatchMobilePush = useCallback((item: AnnouncementItem) => {
    setLiveToast(item);
    playSoftNotifyTone();

    if (getMobileNotifOptIn()) {
      void triggerRealSystemNotification(
        `${settingsRef.current.appName} · ${item.title}`,
        item.body || 'มีประกาศใหม่จากสำนักบริหารทรัพยากรบุคคล สตง.',
        `ann-${item.id}-${item.pushNonce}`
      );
    }
  }, []);

  useEffect(() => {
    void ensureNotificationServiceWorker();
  }, []);

  useEffect(() => {
    const unsubSettings = subscribeSettings(setSettings);
    const unsubUnits = subscribeUnits((freshUnits) => {
      setUnits(freshUnits);
      setSelectedUnit((prev) =>
        prev ? freshUnits.find((u) => u.id === prev.id) || null : null
      );
    });
    const unsubDocs = subscribeDocuments(setDocuments);
    const unsubVideos = subscribeVideos(setVideos);
    const unsubGuides = subscribeSystemGuides(setSystemGuides);
    const unsubFaqs = subscribeFaqs(setFaqs);

    const unsubAnnouncements = subscribeAnnouncements((freshList) => {
      setAnnouncements(freshList);

      if (!hasLoadedAnnouncementsRef.current) {
        const initialMap = new Map<string, number>();
        freshList.forEach((a) => initialMap.set(a.id, a.pushNonce || 0));
        seenPushNonceRef.current = initialMap;
        hasLoadedAnnouncementsRef.current = true;
        return;
      }

      const prevMap = seenPushNonceRef.current;
      let triggeredItem: AnnouncementItem | null = null;
      const nextMap = new Map<string, number>();

      freshList.forEach((item) => {
        const currentNonce = item.pushNonce || 0;
        nextMap.set(item.id, currentNonce);
        const prevNonce = prevMap.get(item.id);
        const isNewWithNotify = prevNonce === undefined && item.notifyMobile;
        const isRepushed =
          prevNonce !== undefined && currentNonce > prevNonce && item.notifyMobile;

        if (!triggeredItem && (isNewWithNotify || isRepushed)) {
          triggeredItem = item;
        }
      });

      seenPushNonceRef.current = nextMap;

      if (triggeredItem && settingsRef.current.enableMobileNotifications) {
        dispatchMobilePush(triggeredItem);
      }
    });

    return () => {
      unsubSettings();
      unsubUnits();
      unsubDocs();
      unsubVideos();
      unsubGuides();
      unsubFaqs();
      unsubAnnouncements();
    };
  }, [dispatchMobilePush]);

  useEffect(() => {
    if (!deepLinkUnitParam) return;
    const queryStr = deepLinkUnitParam.trim().toLowerCase();
    if (!queryStr) return;

    const matched = units.find(
      (u) =>
        u.name.toLowerCase().includes(queryStr) ||
        u.shortName.toLowerCase().includes(queryStr) ||
        u.province.toLowerCase().includes(queryStr) ||
        queryStr.includes(u.shortName.toLowerCase()) ||
        queryStr.includes(u.province.toLowerCase())
    );

    setActiveTab('units');
    if (matched) {
      setSelectedUnit(matched);
    }
  }, [deepLinkUnitParam, units]);

  const handleToggleMobileNotif = async () => {
    if (mobileNotifEnabled) {
      setMobileNotifEnabled(false);
      saveMobileNotifOptIn(false);
      return;
    }

    await ensureNotificationServiceWorker();

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const result = await Notification.requestPermission();
        setBrowserPermission(result);
        if (result === 'granted') {
          await triggerRealSystemNotification(
            `${settings.appName} พร้อมแจ้งเตือนแล้ว`,
            'เมื่อเจ้าหน้าที่ สบท. สตง. เพิ่มประกาศใหม่ ระบบจะส่งแจ้งเตือนไปยังอุปกรณ์ของคุณทันที',
            'sao-notif-ready'
          );
        }
      } catch {
        // Continue with in-app toast notifications
      }
    }
    setMobileNotifEnabled(true);
    saveMobileNotifOptIn(true);
    playSoftNotifyTone();
  };

  const handleCloseUnitModal = (unit: UnitInfo | null) => {
    setSelectedUnit(unit);
    if (!unit && searchParams.has('unit')) {
      const next = new URLSearchParams(searchParams);
      next.delete('unit');
      setSearchParams(next, { replace: true });
    }
  };

  const handleChangeFontSize = (size: FontSizePreference) => {
    setFontSize(size);
    saveFontSizePreference(size);
  };

  const handleSaveProfile = (data: {
    personnelType: PersonnelType;
    batchCode: string;
    unitId: string;
  }) => {
    const saved = saveUserProfile(data, documents, videos);
    setProfile(saved);
    setShowUnitPicker(false);
  };

  const handleToggleDoc = (docId: string) => {
    const next = saveLearningState(
      (prev) => {
        const exists = prev.checkedDocIds.includes(docId);
        return {
          ...prev,
          checkedDocIds: exists
            ? prev.checkedDocIds.filter((id) => id !== docId)
            : [...prev.checkedDocIds, docId],
        };
      },
      documents,
      videos
    );
    setLearning(next);
  };

  const handleToggleVideo = (videoId: string) => {
    const next = saveLearningState(
      (prev) => {
        const exists = prev.watchedVideoIds.includes(videoId);
        return {
          ...prev,
          watchedVideoIds: exists
            ? prev.watchedVideoIds.filter((id) => id !== videoId)
            : [...prev.watchedVideoIds, videoId],
        };
      },
      documents,
      videos
    );
    setLearning(next);
  };

  const handleCompleteStage = (stageId: string) => {
    const next = saveLearningState(
      (prev) => {
        if (prev.completedStageIds.includes(stageId)) return prev;
        return {
          ...prev,
          completedStageIds: [...prev.completedStageIds, stageId],
        };
      },
      documents,
      videos
    );
    setLearning(next);
  };

  const handleCompleteMiniGame = (gameId: string) => {
    const next = saveLearningState(
      (prev) => {
        if (prev.completedMiniGameIds.includes(gameId)) return prev;
        return {
          ...prev,
          completedMiniGameIds: [...prev.completedMiniGameIds, gameId],
        };
      },
      documents,
      videos
    );
    setLearning(next);
  };

  const handleMarkAnnouncementRead = (id: string) => {
    const next = saveLearningState(
      (prev) => {
        if (prev.readAnnouncementIds.includes(id)) return prev;
        return {
          ...prev,
          readAnnouncementIds: [...prev.readAnnouncementIds, id],
        };
      },
      documents,
      videos
    );
    setLearning(next);
  };

  const handleMarkAllAnnouncementsRead = () => {
    const allIds = announcements.map((a) => a.id);
    const next = saveLearningState(
      (prev) => ({
        ...prev,
        readAnnouncementIds: Array.from(new Set([...prev.readAnnouncementIds, ...allIds])),
      }),
      documents,
      videos
    );
    setLearning(next);
  };

  const handleSavePreTest = (score: number, total: number) => {
    setLearning(
      saveLearningState(
        (prev) => ({
          ...prev,
          preTestScore: score,
          preTestTotal: total,
        }),
        documents,
        videos
      )
    );
  };

  const handleSavePostTest = (score: number, total: number) => {
    setLearning(
      saveLearningState(
        (prev) => ({
          ...prev,
          postTestScore: score,
          postTestTotal: total,
        }),
        documents,
        videos
      )
    );
  };

  const handleSaveSatisfaction = (rating: number, comment: string) => {
    setLearning(
      saveLearningState(
        (prev) => ({
          ...prev,
          satisfactionRating: rating,
          satisfactionComment: comment,
        }),
        documents,
        videos
      )
    );
  };

  const metrics = useMemo(
    () => calculateProgressMetrics(learning, 'civil_servant', documents, videos),
    [learning, documents, videos]
  );

  const assignedUnit = useMemo(
    () => units.find((u) => u.id === profile?.unitId),
    [units, profile?.unitId]
  );

  const unreadAnnouncementsCount = useMemo(
    () =>
      announcements.filter((a) => !learning.readAnnouncementIds.includes(a.id)).length,
    [announcements, learning.readAnnouncementIds]
  );

  const fontSizeClass =
    fontSize === 'sm' ? 'sao-text-sm' : fontSize === 'lg' ? 'sao-text-lg' : 'sao-text-md';

  // Distinct color theme per major page tab
  const navItems: {
    id: MainTabId;
    label: string;
    mobileLabel: string;
    icon: React.FC<{ className?: string }>;
    desktopActive: string;
    mobileActive: string;
    progressBar: string;
    progressText: string;
    pageBg: string;
  }[] = [
    {
      id: 'home',
      label: 'หน้าแรก',
      mobileLabel: 'หน้าแรก',
      icon: Home,
      desktopActive: 'border-[#1e5fa8] text-[#1e5fa8] bg-[#eff6fc]',
      mobileActive: 'text-[#1e5fa8] bg-[#eff6fc]',
      progressBar: 'bg-[#2878c2]',
      progressText: 'text-[#1e5fa8]',
      pageBg: 'bg-[#f4f8fc]',
    },
    {
      id: 'checklist',
      label: 'เตรียมเอกสาร',
      mobileLabel: 'เอกสาร',
      icon: ClipboardCheck,
      desktopActive: 'border-emerald-700 text-emerald-800 bg-emerald-50',
      mobileActive: 'text-emerald-700 bg-emerald-50',
      progressBar: 'bg-emerald-600',
      progressText: 'text-emerald-700',
      pageBg: 'bg-[#f2fbf7]',
    },
    {
      id: 'units',
      label: 'หน่วยบรรจุและที่พัก',
      mobileLabel: 'ที่พัก',
      icon: Building2,
      desktopActive: 'border-indigo-700 text-indigo-800 bg-indigo-50',
      mobileActive: 'text-indigo-700 bg-indigo-50',
      progressBar: 'bg-indigo-600',
      progressText: 'text-indigo-700',
      pageBg: 'bg-[#f4f5fe]',
    },
    {
      id: 'learn',
      label: 'เรียนรู้ & มินิเกม',
      mobileLabel: 'เรียนรู้',
      icon: BookOpenCheck,
      desktopActive: 'border-amber-600 text-amber-800 bg-amber-50',
      mobileActive: 'text-amber-700 bg-amber-50',
      progressBar: 'bg-amber-500',
      progressText: 'text-amber-700',
      pageBg: 'bg-[#fdfaf3]',
    },
  ];

  const activeTheme = navItems.find((i) => i.id === activeTab) || navItems[0];

  return (
    <div
      className={`min-h-screen ${activeTheme.pageBg} text-slate-900 pb-24 md:pb-12 transition-colors duration-200 ${fontSizeClass}`}
    >
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-5xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          {/* Zone 1: Brand Title with Official HR Mascot */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-full bg-[#eff6fc] border border-[#2878c2]/25 p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={HR_MASCOT_URL}
                alt="มาสคอต สบท. สตง."
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </span>
            <span className="font-bold text-base tracking-tight text-[#164675]">
              {settings.appName}
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Color-Coded Navigation Tabs */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden md:flex items-center gap-1.5 text-sm font-medium"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? `${item.desktopActive} font-semibold`
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              role="group"
              aria-label="ปรับขนาดตัวอักษร"
              className="hidden sm:flex items-center bg-slate-100 rounded-lg p-0.5"
            >
              {(
                [
                  { id: 'sm', label: 'เล็ก' },
                  { id: 'md', label: 'กลาง' },
                  { id: 'lg', label: 'ใหญ่' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleChangeFontSize(opt.id)}
                  aria-pressed={fontSize === opt.id}
                  className={`min-h-[30px] px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    fontSize === opt.id
                      ? 'bg-white text-[#194f82] shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowInstallGuide(true)}
              aria-label="วิธีเพิ่มลงหน้าจอมือถือ"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 flex items-center justify-center gap-1 text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Smartphone className="w-4 h-4 text-indigo-600" />
              <span className="hidden lg:inline">เพิ่มลงจอ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              aria-label="เปิดข่าวประกาศและการแจ้งเตือน"
              className="relative min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-700 flex items-center justify-center transition-colors"
            >
              <Bell className="w-4 h-4 text-rose-600" />
              {unreadAnnouncementsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAnnouncementsCount}
                </span>
              )}
            </button>

            {units.length > 0 && (
              <button
                type="button"
                onClick={() => setShowUnitPicker(true)}
                aria-label="เลือกสังกัดหรือหน่วยบรรจุ"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 flex items-center justify-center transition-colors"
              >
                <Building2 className="w-4 h-4 text-indigo-600" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Live Push Notification Toast Banner when Admin posts/pushes an announcement */}
      {liveToast && (
        <div className="fixed top-16 left-4 right-4 z-50 max-w-lg mx-auto">
          <div className="rounded-2xl bg-rose-700 text-white shadow-xl border border-white/15 p-4 flex items-start gap-3">
            {liveToast.imageDataUrl ? (
              <img
                src={liveToast.imageDataUrl}
                alt={liveToast.title}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/20"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-amber-300 text-slate-950 flex items-center justify-center shrink-0 mt-0.5">
                <Megaphone className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-amber-200">
                แจ้งเตือนประกาศใหม่จาก สบท. สตง.
              </div>
              <div className="text-sm font-semibold leading-snug mt-0.5">
                {liveToast.title}
              </div>
              {liveToast.body && (
                <p className="text-xs text-white/85 mt-1 line-clamp-2">{liveToast.body}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  handleMarkAnnouncementRead(liveToast.id);
                  setLiveToast(null);
                  setShowNotifications(true);
                }}
                className="mt-2 text-xs font-semibold text-amber-200 underline"
              >
                เปิดอ่านรายละเอียด
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label="ปิดการแจ้งเตือน"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-white/75 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="max-w-5xl mx-auto px-4 pt-4 sm:pt-6 space-y-5">
        {/* Mobile Font Size Quick Switcher */}
        <div className="flex sm:hidden items-center justify-between gap-2 text-xs text-slate-600">
          <span>ขนาดตัวอักษร:</span>
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5">
            {(
              [
                { id: 'sm', label: 'เล็ก' },
                { id: 'md', label: 'กลาง' },
                { id: 'lg', label: 'ใหญ่' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChangeFontSize(opt.id)}
                className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-medium ${
                  fontSize === opt.id
                    ? 'bg-[#2878c2] text-white font-semibold'
                    : 'text-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Top Overall Progress Bar Strip */}
        <section
          aria-label="ความคืบหน้าโดยรวม"
          className="rounded-2xl bg-white border border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700">
              <span>ความพร้อมข้าราชการบรรจุใหม่</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className={`font-bold tabular-nums ${activeTheme.progressText}`}>
                {metrics.overallPct}%
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                {metrics.totalXp.toLocaleString()} XP
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                {metrics.unlockedBadgeIds.length} เหรียญตรา
              </span>
            </div>
          </div>

          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${activeTheme.progressBar}`}
              style={{ width: `${metrics.overallPct}%` }}
            />
          </div>
        </section>

        {/* Active Tab View */}
        {activeTab === 'home' && (
          <HomeTab
            settings={settings}
            assignedUnit={assignedUnit}
            announcements={announcements}
            metrics={metrics}
            onNavigateTab={(tab, sub) => {
              setActiveTab(tab);
              if (sub) setLearnSubTab(sub);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenUnitDetail={(unit) => {
              setActiveTab('units');
              setSelectedUnit(unit);
            }}
            onOpenInstallGuide={() => setShowInstallGuide(true)}
            onOpenAnnouncements={() => setShowNotifications(true)}
          />
        )}

        {activeTab === 'checklist' && (
          <ChecklistTab
            documents={documents}
            checkedDocIds={learning.checkedDocIds}
            onToggleDoc={handleToggleDoc}
          />
        )}

        {activeTab === 'units' && (
          <UnitsTab
            units={units}
            selectedUnit={selectedUnit}
            onSelectUnit={handleCloseUnitModal}
          />
        )}

        {activeTab === 'learn' && (
          <LearnTab
            activeSubTab={learnSubTab}
            onChangeSubTab={setLearnSubTab}
            enableMiniGames={settings.enableMiniGames}
            videos={videos}
            systemGuides={systemGuides}
            faqs={faqs}
            learning={learning}
            onCompleteStage={handleCompleteStage}
            onCompleteMiniGame={handleCompleteMiniGame}
            onToggleVideo={handleToggleVideo}
            onSavePreTest={handleSavePreTest}
            onSavePostTest={handleSavePostTest}
            onSaveSatisfaction={handleSaveSatisfaction}
          />
        )}
      </main>

      {/* Official Credit Footer (Strictly NO links to /admin or /tv) */}
      <footer className="max-w-5xl mx-auto px-4 mt-10 pb-4 text-center space-y-1">
        <p className="text-xs font-medium text-slate-600">{settings.organizationCredit}</p>
        <p className="text-[11px] text-slate-400">
          {settings.appName} · ระบบรับรายงานตัว ปฐมนิเทศ และเรียนรู้สำหรับข้าราชการบรรจุใหม่ สตง.
        </p>
      </footer>

      {/* Mobile Bottom Navigation Bar (Color-Coded Active States) */}
      <nav
        aria-label="เมนูด้านล่าง"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center max-w-lg mx-auto px-1.5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? `${item.mobileActive} font-semibold` : 'text-slate-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] tracking-tight leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Optional Unit Picker Modal (Only when HR has added units) */}
      {showUnitPicker && (
        <ProfileSetupModal
          units={units}
          settings={settings}
          existingProfile={profile}
          onClose={() => setShowUnitPicker(false)}
          onSave={handleSaveProfile}
        />
      )}

      {showInstallGuide && (
        <AddToHomeScreenModal onClose={() => setShowInstallGuide(false)} />
      )}

      {showNotifications && (
        <NotificationsDrawer
          announcements={announcements}
          readIds={learning.readAnnouncementIds}
          mobileNotifEnabled={mobileNotifEnabled}
          browserPermission={browserPermission}
          onToggleMobileNotif={handleToggleMobileNotif}
          onMarkRead={handleMarkAnnouncementRead}
          onMarkAllRead={handleMarkAllAnnouncementsRead}
          onClose={() => setShowNotifications(false)}
        />
      )}
    </div>
  );
};
