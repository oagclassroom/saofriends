import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  UserCog,
  X,
} from 'lucide-react';
import { PixelCharacter } from '../components/pixel/PixelArtEngine';
import { AddToHomeScreenModal } from '../components/portal/AddToHomeScreenModal';
import { ChecklistTab } from '../components/portal/ChecklistTab';
import { HomeTab } from '../components/portal/HomeTab';
import { LearnTab } from '../components/portal/LearnTab';
import { NotificationsDrawer } from '../components/portal/NotificationsDrawer';
import { ProfileSetupModal } from '../components/portal/ProfileSetupModal';
import { UnitsTab } from '../components/portal/UnitsTab';
import {
  calculateProgressMetrics,
  getAnnouncements,
  getAppSettings,
  getDocuments,
  getFaqs,
  getFontSizePreference,
  getLearningState,
  getMobileNotifOptIn,
  getSystemGuides,
  getUnits,
  getUserProfile,
  getVideos,
  saveFontSizePreference,
  saveLearningState,
  saveMobileNotifOptIn,
  saveUserProfile,
  subscribeToSync,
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
 * Route 1: Onboarding Portal for New Civil Servants & Employees (/)
 * SECURITY: Strictly NO links, buttons, or references to /admin or /tv anywhere on this page.
 */
export const PortalPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [settings, setSettings] = useState<AppSettings>(() => getAppSettings());
  const [units, setUnits] = useState<UnitInfo[]>(() => getUnits());
  const [documents, setDocuments] = useState<DocumentItem[]>(() => getDocuments());
  const [videos, setVideos] = useState<MicroLearningVideo[]>(() => getVideos());
  const [systemGuides, setSystemGuides] = useState<SystemGuide[]>(() => getSystemGuides());
  const [faqs, setFaqs] = useState<FaqItem[]>(() => getFaqs());
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() =>
    getAnnouncements()
  );

  const [profile, setProfile] = useState<UserProfile | null>(() => getUserProfile());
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
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const deepLinkUnitParam = searchParams.get('unit');

  const dispatchMobilePush = useCallback((item: AnnouncementItem) => {
    setLiveToast(item);
    playSoftNotifyTone();

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      getMobileNotifOptIn()
    ) {
      try {
        new Notification(`SAO Friends · ${item.title}`, {
          body: item.body,
          tag: item.id,
        });
      } catch {
        // Fallback to in-app mobile banner toast already visible
      }
    }
  }, []);

  // Subscribe to real-time CMS & Announcement updates from Admin
  useEffect(() => {
    return subscribeToSync((msg) => {
      if (msg.type === 'UNITS_UPDATED') {
        const freshUnits = getUnits();
        setUnits(freshUnits);
        setSelectedUnit((prev) =>
          prev ? freshUnits.find((u) => u.id === prev.id) || null : null
        );
      } else if (msg.type === 'CMS_UPDATED') {
        if (msg.payload.entity === 'documents') setDocuments(getDocuments());
        if (msg.payload.entity === 'videos') setVideos(getVideos());
        if (msg.payload.entity === 'guides') setSystemGuides(getSystemGuides());
        if (msg.payload.entity === 'faqs') setFaqs(getFaqs());
        if (msg.payload.entity === 'settings') setSettings(getAppSettings());
      } else if (msg.type === 'ANNOUNCEMENTS_UPDATED') {
        setAnnouncements(getAnnouncements());
      } else if (msg.type === 'ANNOUNCEMENT_POSTED') {
        setAnnouncements(getAnnouncements());
        if (getAppSettings().enableMobileNotifications && msg.payload.announcement.notifyMobile) {
          dispatchMobilePush(msg.payload.announcement);
        }
      }
    });
  }, [dispatchMobilePush]);

  // Deep Linking Support: /?unit=เชียงใหม่ -> auto-switch to Units tab & open unit detail
  useEffect(() => {
    if (!deepLinkUnitParam) return;
    const query = deepLinkUnitParam.trim().toLowerCase();
    if (!query) return;

    const matched = units.find(
      (u) =>
        u.name.toLowerCase().includes(query) ||
        u.shortName.toLowerCase().includes(query) ||
        u.province.toLowerCase().includes(query) ||
        query.includes(u.shortName.toLowerCase()) ||
        query.includes(u.province.toLowerCase())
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

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const result = await Notification.requestPermission();
        setBrowserPermission(result);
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
    const saved = saveUserProfile(data);
    setProfile(saved);
    setShowProfileEdit(false);
  };

  const handleToggleDoc = (docId: string) => {
    const next = saveLearningState((prev) => {
      const exists = prev.checkedDocIds.includes(docId);
      return {
        ...prev,
        checkedDocIds: exists
          ? prev.checkedDocIds.filter((id) => id !== docId)
          : [...prev.checkedDocIds, docId],
      };
    });
    setLearning(next);
  };

  const handleToggleVideo = (videoId: string) => {
    const next = saveLearningState((prev) => {
      const exists = prev.watchedVideoIds.includes(videoId);
      return {
        ...prev,
        watchedVideoIds: exists
          ? prev.watchedVideoIds.filter((id) => id !== videoId)
          : [...prev.watchedVideoIds, videoId],
      };
    });
    setLearning(next);
  };

  const handleCompleteStage = (stageId: string) => {
    const next = saveLearningState((prev) => {
      if (prev.completedStageIds.includes(stageId)) return prev;
      return {
        ...prev,
        completedStageIds: [...prev.completedStageIds, stageId],
      };
    });
    setLearning(next);
  };

  const handleCompleteMiniGame = (gameId: string) => {
    const next = saveLearningState((prev) => {
      if (prev.completedMiniGameIds.includes(gameId)) return prev;
      return {
        ...prev,
        completedMiniGameIds: [...prev.completedMiniGameIds, gameId],
      };
    });
    setLearning(next);
  };

  const handleMarkAnnouncementRead = (id: string) => {
    const next = saveLearningState((prev) => {
      if (prev.readAnnouncementIds.includes(id)) return prev;
      return {
        ...prev,
        readAnnouncementIds: [...prev.readAnnouncementIds, id],
      };
    });
    setLearning(next);
  };

  const handleMarkAllAnnouncementsRead = () => {
    const allIds = announcements.map((a) => a.id);
    const next = saveLearningState((prev) => ({
      ...prev,
      readAnnouncementIds: Array.from(new Set([...prev.readAnnouncementIds, ...allIds])),
    }));
    setLearning(next);
  };

  const handleSavePreTest = (score: number, total: number) => {
    setLearning(
      saveLearningState((prev) => ({
        ...prev,
        preTestScore: score,
        preTestTotal: total,
      }))
    );
  };

  const handleSavePostTest = (score: number, total: number) => {
    setLearning(
      saveLearningState((prev) => ({
        ...prev,
        postTestScore: score,
        postTestTotal: total,
      }))
    );
  };

  const handleSaveSatisfaction = (rating: number, comment: string) => {
    setLearning(
      saveLearningState((prev) => ({
        ...prev,
        satisfactionRating: rating,
        satisfactionComment: comment,
      }))
    );
  };

  const effectivePersonnelType: PersonnelType = profile?.personnelType || 'civil_servant';

  const metrics = useMemo(
    () =>
      calculateProgressMetrics(learning, effectivePersonnelType, documents, videos),
    [learning, effectivePersonnelType, documents, videos]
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

  if (!profile && !deepLinkUnitParam) {
    return (
      <div className={fontSizeClass}>
        <ProfileSetupModal
          units={units}
          settings={settings}
          existingProfile={null}
          onSave={handleSaveProfile}
        />
      </div>
    );
  }

  const navItems: {
    id: MainTabId;
    label: string;
    mobileLabel: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'หน้าแรก', mobileLabel: 'หน้าแรก', icon: Home },
    { id: 'checklist', label: 'เตรียมเอกสาร', mobileLabel: 'เอกสาร', icon: ClipboardCheck },
    { id: 'units', label: 'หน่วยบรรจุและที่พัก', mobileLabel: 'ที่พัก', icon: Building2 },
    { id: 'learn', label: 'เรียนรู้ & มินิเกม', mobileLabel: 'เรียนรู้', icon: BookOpenCheck },
  ];

  return (
    <div className={`min-h-screen bg-[#f8fafc] text-slate-900 pb-24 md:pb-12 ${fontSizeClass}`}>
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {/* Zone 1: Brand Title with tiny pixel mascot avatar */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#eff6fc] border border-[#2878c2]/20 flex items-center justify-center shrink-0 overflow-hidden">
              <PixelCharacter character="phum" size={30} label="พี่ภูมิ" />
            </span>
            <span className="font-semibold text-base tracking-tight text-slate-900">
              {settings.appName}
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-[#2878c2] text-[#2878c2] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact Utility Controls (Font size, Install Guide, Notifications, Profile) */}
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
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center gap-1 text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Smartphone className="w-4 h-4 text-[#2878c2]" />
              <span className="hidden lg:inline">เพิ่มลงจอ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              aria-label="เปิดข่าวประกาศและการแจ้งเตือน"
              className="relative min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors"
            >
              <Bell className="w-4 h-4 text-[#2878c2]" />
              {unreadAnnouncementsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAnnouncementsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowProfileEdit(true)}
              aria-label="ตั้งค่าโปรไฟล์บุคลากร"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors"
            >
              <UserCog className="w-4 h-4 text-[#2878c2]" />
            </button>
          </div>
        </div>
      </header>

      {/* Live Push Notification Toast Banner when Admin posts an urgent announcement */}
      {liveToast && (
        <div className="fixed top-16 left-4 right-4 z-50 max-w-lg mx-auto">
          <div className="rounded-2xl bg-[#164675] text-white shadow-xl border border-white/15 p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-[#0c2640] flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-amber-300">
                แจ้งเตือนประกาศใหม่จาก สบท. สตง.
              </div>
              <div className="text-sm font-semibold leading-snug mt-0.5">
                {liveToast.title}
              </div>
              <p className="text-xs text-white/85 mt-1 line-clamp-2">{liveToast.body}</p>
              <button
                type="button"
                onClick={() => {
                  handleMarkAnnouncementRead(liveToast.id);
                  setLiveToast(null);
                  setShowNotifications(true);
                }}
                className="mt-2 text-xs font-semibold text-amber-300 underline"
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
        {/* Mobile Font Size Quick Switcher (shown on narrow screens below header) */}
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

        {/* Non-blocking Profile Setup Prompt if arrived via QR Deep Link without profile yet */}
        {!profile && (
          <div className="rounded-xl bg-[#eff6fc] border border-[#2878c2]/25 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#164675]">
              ตั้งค่าประเภทบุคลากร (ข้าราชการ/ลูกจ้าง) เพื่อรับข้อมูลสิทธิสวัสดิการและบันทึกความคืบหน้าของคุณ
            </p>
            <button
              type="button"
              onClick={() => setShowProfileEdit(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#2878c2] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              ตั้งค่าโปรไฟล์
            </button>
          </div>
        )}

        {/* Top Overall Progress Bar Strip */}
        <section
          aria-label="ความคืบหน้าโดยรวม"
          className="rounded-2xl bg-white border border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700">
              <span>ความพร้อมการปฐมนิเทศโดยรวม</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-bold text-[#2878c2] tabular-nums">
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
              className="h-full bg-[#2878c2] rounded-full transition-all duration-300"
              style={{ width: `${metrics.overallPct}%` }}
            />
          </div>
        </section>

        {/* Active Tab View */}
        {activeTab === 'home' && (
          <HomeTab
            profile={profile}
            settings={settings}
            assignedUnit={assignedUnit}
            latestAnnouncement={announcements[0]}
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
            personnelType={effectivePersonnelType}
            checkedDocIds={learning.checkedDocIds}
            onToggleDoc={handleToggleDoc}
          />
        )}

        {activeTab === 'units' && (
          <UnitsTab
            units={units}
            personnelType={effectivePersonnelType}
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
            personnelType={effectivePersonnelType}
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
          {settings.appName} · ระบบรับรายงานตัว ปฐมนิเทศ และเรียนรู้แบบปฏิสัมพันธ์
        </p>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="เมนูด้านล่าง"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center max-w-lg mx-auto">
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
                className={`min-h-[52px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#2878c2]' : 'text-slate-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      {showProfileEdit && (
        <ProfileSetupModal
          units={units}
          settings={settings}
          existingProfile={profile}
          isModal
          onClose={() => setShowProfileEdit(false)}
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
