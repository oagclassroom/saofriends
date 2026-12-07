import React, { useState } from 'react';
import {
  Award,
  BookOpenCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  Gamepad2,
  Image as ImageIcon,
  Megaphone,
  PlayCircle,
  Shield,
  Smartphone,
  Trophy,
  X,
  ZoomIn,
} from 'lucide-react';
import heroBannerImg from '../../assets/images/hero_sao_friends_banner_1796648836294.jpg';
import { BADGE_DEFINITIONS } from '../../data/mockData';
import {
  AnnouncementItem,
  AppSettings,
  LearnSubTabId,
  MainTabId,
  UnitInfo,
} from '../../types/sao';
import { PixelBadgeArt, PixelCharacter } from '../pixel/PixelArtEngine';

const HR_MASCOT_URL = '/assets/aistudio/Gemini_Generated_Image_giaz6igiaz6igiaz_a73a7637.png';

interface HomeTabProps {
  settings: AppSettings;
  assignedUnit: UnitInfo | undefined;
  announcements: AnnouncementItem[];
  metrics: {
    docsPct: number;
    checkedRelevantCount: number;
    totalRelevantDocs: number;
    videosPct: number;
    watchedVideosCount: number;
    totalVideos: number;
    questsPct: number;
    completedStagesCount: number;
    totalStages: number;
    completedMiniGamesCount: number;
    overallPct: number;
    unlockedBadgeIds: string[];
    totalXp: number;
  };
  onNavigateTab: (tab: MainTabId, learnSubTab?: LearnSubTabId) => void;
  onOpenUnitDetail: (unit: UnitInfo) => void;
  onOpenInstallGuide: () => void;
  onOpenAnnouncements: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  settings,
  assignedUnit,
  announcements,
  metrics,
  onNavigateTab,
  onOpenUnitDetail,
  onOpenInstallGuide,
  onOpenAnnouncements,
}) => {
  const [zoomedPoster, setZoomedPoster] = useState<AnnouncementItem | null>(null);
  const [bannerFallback, setBannerFallback] = useState(false);

  const latestAnnouncement = announcements[0];
  const imageBanners = announcements.filter(
    (item) => Boolean(item.imageDataUrl) && item.showImageOnHome !== false
  );

  const storyTip =
    metrics.totalRelevantDocs > 0 && metrics.docsPct < 100
      ? `ตอนนี้คุณเตรียมเอกสารไปแล้ว ${metrics.checkedRelevantCount}/${metrics.totalRelevantDocs} รายการ แนะนำเช็กเอกสารให้ครบก่อนวันรายงานตัว พร้อมเปิดดูตัวอย่าง PDF จาก Google Drive ได้เลยครับ`
      : metrics.completedStagesCount < metrics.totalStages
        ? `มาลุยภารกิจ ${metrics.totalStages} ด่านและมินิเกมสั้นๆ เพื่อทำความเข้าใจชีวิตการทำงาน สิทธิสวัสดิการ และระบบดิจิทัลของ สตง. แบบเข้าใจง่ายกันครับ`
        : 'สุดยอดเลยครับ! คุณพร้อมเต็มร้อยสำหรับการเริ่มต้นบทบาทข้าราชการบรรจุใหม่ สตง. แล้ว ขอเป็นกำลังใจให้ตลอดช่วงทดลองปฏิบัติราชการครับ';

  const timelinePhases = [
    {
      phase: 'บทที่ 1 · ก่อนวันรายงานตัว',
      title: 'เตรียมเอกสาร & เช็กที่พัก',
      description:
        'เช็กลิสต์เอกสารพร้อมพรีวิวตัวอย่างจาก Google Drive และดูสถานะบ้านพักของหน่วยบรรจุ',
      statusText:
        metrics.totalRelevantDocs > 0
          ? `เอกสารครบ ${metrics.checkedRelevantCount}/${metrics.totalRelevantDocs} รายการ`
          : 'ตรวจสอบรายการเอกสาร',
      completed: metrics.totalRelevantDocs > 0 && metrics.docsPct === 100,
      actionLabel: 'ไปเตรียมเอกสาร',
      onClick: () => onNavigateTab('checklist'),
      icon: FileCheck2,
      cardBorder: 'border-emerald-200',
      iconBg: 'bg-emerald-600 text-white',
      phaseColor: 'text-emerald-700',
      btnStyle: 'text-emerald-700 hover:bg-emerald-50',
    },
    {
      phase: 'บทที่ 2 · วันรายงานตัวและปฐมนิเทศ',
      title: `ภารกิจ ${metrics.totalStages} ด่าน & มินิเกม`,
      description:
        'ทำ Pre-test เรียนรู้ผ่านสถานการณ์จำลอง เล่นมินิเกมทบทวน และทำ Post-test วัดพัฒนาการ',
      statusText: `ผ่านภารกิจ ${metrics.completedStagesCount}/${metrics.totalStages} ด่าน`,
      completed: metrics.questsPct === 100,
      actionLabel: 'เข้าสู่ภารกิจเรียนรู้',
      onClick: () => onNavigateTab('learn', 'quest'),
      icon: BookOpenCheck,
      cardBorder: 'border-amber-200',
      iconBg: 'bg-amber-500 text-white',
      phaseColor: 'text-amber-700',
      btnStyle: 'text-amber-800 hover:bg-amber-50',
    },
    {
      phase: 'บทที่ 3 · ทดลองปฏิบัติราชการ 6 เดือน',
      title: 'ตั้งค่าระบบดิจิทัล สตง.',
      description:
        'ดูคลิปแนะนำสั้นๆ และคู่มือตั้งค่า DPIS 6, e-Office และระบบลาออนไลน์อย่างง่าย',
      statusText:
        metrics.totalVideos > 0
          ? `ดูคลิปแล้ว ${metrics.watchedVideosCount}/${metrics.totalVideos} เรื่อง`
          : 'เปิดดูคู่มือและคลิปแนะนำ',
      completed:
        (metrics.totalVideos === 0 || metrics.videosPct === 100) &&
        metrics.completedStagesCount >= 2,
      actionLabel: 'เปิดคลิป & คู่มือ',
      onClick: () => onNavigateTab('learn', 'media'),
      icon: CalendarClock,
      cardBorder: 'border-indigo-200',
      iconBg: 'bg-indigo-600 text-white',
      phaseColor: 'text-indigo-700',
      btnStyle: 'text-indigo-700 hover:bg-indigo-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. ROYAL BLUE HERO BANNER CARD (Custom SAO FRIENDS Banner + Attached HR Mascot) */}
      <section className="rounded-2xl bg-white border border-[#2878c2]/25 overflow-hidden shadow-xs">
        <div className="relative bg-gradient-to-br from-[#164675] via-[#2878c2] to-[#3c95e2] border-b border-[#2878c2]/20">
          {!bannerFallback ? (
            <img
              src={heroBannerImg}
              alt="SAO FRIENDS ยินดีต้อนรับข้าราชการบรรจุใหม่ สำนักงานการตรวจเงินแผ่นดิน"
              referrerPolicy="no-referrer"
              onError={() => setBannerFallback(true)}
              className="w-full aspect-[16/9] sm:aspect-[21/9] object-cover object-center block"
            />
          ) : (
            <div className="w-full aspect-[16/9] sm:aspect-[21/9] flex items-center justify-between px-6 sm:px-10 text-white">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-widest text-amber-200">
                  สำนักงานการตรวจเงินแผ่นดิน
                </div>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight">
                  SAO FRIENDS
                </div>
              </div>
              <img
                src={HR_MASCOT_URL}
                alt="มาสคอต สบท."
                referrerPolicy="no-referrer"
                className="w-28 h-28 sm:w-40 sm:h-40 object-contain rounded-full bg-white p-2 shadow-lg"
              />
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-[#1e5fa8]">
                ข้าราชการบรรจุใหม่ · สำนักงานการตรวจเงินแผ่นดิน
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
                {settings.welcomeHeadline}
              </h1>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {settings.welcomeSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0 self-start md:self-center">
              <div className="text-left md:text-right">
                <div className="text-xs text-slate-500">คะแนนสะสม</div>
                <div className="text-xl font-bold text-amber-600 tabular-nums flex items-center gap-1.5">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>{metrics.totalXp.toLocaleString()} XP</span>
                </div>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div className="text-left md:text-right">
                <div className="text-xs text-slate-500">ความพร้อมรวม</div>
                <div className="text-2xl font-bold text-[#1e5fa8] tabular-nums">
                  {metrics.overallPct}%
                </div>
              </div>
            </div>
          </div>

          {/* 3 Distinctly Colored Progress Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateTab('checklist')}
              className="text-left p-4 rounded-xl bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                  เตรียมเอกสาร
                </span>
                <span className="text-sm font-bold text-emerald-900 tabular-nums">
                  {metrics.docsPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-emerald-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{ width: `${metrics.docsPct}%` }}
                />
              </div>
              <p className="text-xs text-emerald-800/80 mt-2 tabular-nums">
                {metrics.totalRelevantDocs > 0
                  ? `พร้อมแล้ว ${metrics.checkedRelevantCount}/${metrics.totalRelevantDocs} รายการ`
                  : 'ยังไม่มีรายการเอกสาร'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('learn', 'media')}
              className="text-left p-4 rounded-xl bg-rose-50/70 hover:bg-rose-50 border border-rose-200 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-rose-800 flex items-center gap-1.5">
                  <PlayCircle className="w-4 h-4 text-rose-600" />
                  คลิปสั้นแนะนำ
                </span>
                <span className="text-sm font-bold text-rose-900 tabular-nums">
                  {metrics.videosPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-rose-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-600 rounded-full transition-all duration-300"
                  style={{ width: `${metrics.videosPct}%` }}
                />
              </div>
              <p className="text-xs text-rose-800/80 mt-2 tabular-nums">
                {metrics.totalVideos > 0
                  ? `ดูแล้ว ${metrics.watchedVideosCount}/${metrics.totalVideos} เรื่อง`
                  : 'ยังไม่มีคลิปวิดีโอ'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('learn', 'quest')}
              className="text-left p-4 rounded-xl bg-amber-50/75 hover:bg-amber-50 border border-amber-200 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  ภารกิจ & แบบทดสอบ
                </span>
                <span className="text-sm font-bold text-amber-950 tabular-nums">
                  {metrics.questsPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-amber-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${metrics.questsPct}%` }}
                />
              </div>
              <p className="text-xs text-amber-900/80 mt-2 tabular-nums">
                ผ่าน {metrics.completedStagesCount}/{metrics.totalStages} ด่าน + ทดสอบ
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* 2. ROSE-RED IMAGE ANNOUNCEMENT SECTION (Uploaded from Admin) */}
      {imageBanners.length > 0 && (
        <section
          aria-label="รูปภาพประกาศข่าวสาร"
          className="rounded-2xl bg-white border border-rose-200 overflow-hidden shadow-2xs"
        >
          <div className="px-5 py-3.5 bg-rose-700 text-white flex items-center justify-between gap-3">
            <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-rose-200" />
              <span>ประกาศภาพข่าวประชาสัมพันธ์ สบท.</span>
            </h2>
            <button
              type="button"
              onClick={onOpenAnnouncements}
              className="text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-0.5 whitespace-nowrap"
            >
              <span>ดูประกาศทั้งหมด</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div
            className={`p-4 sm:p-5 grid gap-4 ${
              imageBanners.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {imageBanners.map((banner) => (
              <article
                key={banner.id}
                className="rounded-2xl bg-rose-50/35 border border-rose-200/80 overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => setZoomedPoster(banner)}
                  className="relative group block w-full bg-slate-100 overflow-hidden text-left"
                >
                  <img
                    src={banner.imageDataUrl}
                    alt={banner.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[380px] object-contain bg-white mx-auto transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/75 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-xs">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>แตะเพื่อขยายรูป</span>
                  </span>
                </button>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        banner.priority === 'urgent'
                          ? 'text-rose-700'
                          : banner.priority === 'schedule'
                            ? 'text-[#194f82]'
                            : 'text-slate-600'
                      }`}
                    >
                      {banner.priority === 'urgent'
                        ? 'ประกาศด่วน'
                        : banner.priority === 'schedule'
                          ? 'กำหนดการ'
                          : 'ข่าวประชาสัมพันธ์'}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {new Date(banner.createdAt).toLocaleDateString('th-TH', {
                        day: 'numeric',
                        month: 'short',
                        year: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                    {banner.title}
                  </h3>
                  {banner.body && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {banner.body}
                    </p>
                  )}
                  {banner.linkUrl && (
                    <a
                      href={banner.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline pt-1"
                    >
                      <span>เปิดลิงก์แนบเพิ่มเติม</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Latest Text Announcement Strip */}
      {latestAnnouncement && (
        <button
          type="button"
          onClick={onOpenAnnouncements}
          className="w-full text-left rounded-2xl bg-rose-50 hover:bg-rose-100/70 border border-rose-200 p-4 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-rose-700">
                ประกาศล่าสุดจาก สบท.
              </div>
              <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                {latestAnnouncement.title}
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-rose-700 whitespace-nowrap shrink-0 flex items-center gap-0.5">
            อ่านทั้งหมด
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      )}

      {/* 3. OFFICIAL HR MASCOT STORYTELLING DIALOGUE BAR */}
      <section className="rounded-2xl bg-sky-50 border border-sky-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <div className="w-16 h-16 rounded-2xl bg-white border border-sky-200 p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
            <img
              src={HR_MASCOT_URL}
              alt="น้อง สบท. มาสคอตสำนักบริหารทรัพยากรบุคคล"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm font-bold text-[#164675]">น้อง SAO HR</span>
              <span className="text-xs text-sky-700">
                · มาสคอตสำนักบริหารทรัพยากรบุคคล สตง.
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
              {storyTip}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            metrics.totalRelevantDocs > 0 && metrics.docsPct < 100
              ? onNavigateTab('checklist')
              : onNavigateTab('learn', settings.enableMiniGames ? 'minigame' : 'quest')
          }
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1e5fa8] hover:bg-[#164675] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 self-start sm:self-center transition-colors"
        >
          {metrics.totalRelevantDocs > 0 && metrics.docsPct < 100
            ? 'ไปเช็กเอกสาร'
            : 'เริ่มเรียนรู้เลย'}
        </button>
      </section>

      {/* 4. QUICK ACTION ROW: AMBER MINI-GAME + INDIGO ADD-TO-HOME */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {settings.enableMiniGames && (
          <section className="rounded-2xl bg-white border border-amber-200 overflow-hidden flex flex-col justify-between shadow-2xs">
            <div className="px-4 py-2.5 bg-amber-500 text-slate-950 flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4" />
                <span>มินิเกมทบทวนความรู้</span>
              </span>
              <span className="tabular-nums">ผ่านแล้ว {metrics.completedMiniGamesCount}/2</span>
            </div>
            <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <PixelCharacter character="tonkla" size={46} label="น้องต้นกล้า" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    เกมคัดแยกแฟ้ม & เช็กชัวร์สิทธิ สตง.
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    เล่นสั้นๆ 2 นาที เข้าใจเอกสารและสิทธิประโยชน์พร้อมรับ XP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('learn', 'minigame')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                เล่นเลย
              </button>
            </div>
          </section>
        )}

        <section
          className={`rounded-2xl bg-white border border-indigo-200 overflow-hidden flex flex-col justify-between shadow-2xs ${
            !settings.enableMiniGames ? 'md:col-span-2' : ''
          }`}
        >
          <div className="px-4 py-2.5 bg-indigo-700 text-white flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-indigo-200" />
              <span>ใช้งานสะดวกบนมือถือ (iPhone & Android)</span>
            </span>
          </div>
          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
                <PixelCharacter character="praewa" size={46} label="น้องแพร" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  เพิ่ม SAO Friends ไว้ที่หน้าจอหลัก
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  ดูวิธีเพิ่มบุ๊คมาร์กทีละขั้นตอน เปิดใช้งานง่ายเหมือนแอปจริง
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenInstallGuide}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              ดูวิธีทำ
            </button>
          </div>
        </section>
      </div>

      {/* Assigned Unit Quick Access (only if user picked one) */}
      {assignedUnit && (
        <section className="rounded-2xl bg-white border border-indigo-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-2.5 bg-indigo-600 text-white text-xs font-bold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-200" />
            <span>สังกัด / หน่วยบรรจุที่คุณเลือกไว้</span>
          </div>
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">{assignedUnit.name}</h3>
              <p className="text-xs text-slate-600 mt-1">
                ผู้ประสานงาน: {assignedUnit.coordinatorName} · โทร. {assignedUnit.coordinatorPhone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenUnitDetail(assignedUnit)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-sm font-semibold whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>ดูข้อมูลที่พักและพิกัด</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* 5. EMERALD 3-CHAPTER TIMELINE */}
      <section className="rounded-2xl bg-white border border-emerald-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 bg-emerald-700 text-white flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold">
            เส้นทางเรื่องราว 3 บทของข้าราชการบรรจุใหม่ สตง.
          </h2>
          <span className="text-xs text-emerald-100">แตะเพื่อไปยังแต่ละขั้นตอน</span>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {timelinePhases.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.phase}
                className={`rounded-2xl bg-white border ${item.cardBorder} p-5 flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.completed ? 'bg-emerald-600 text-white' : item.iconBg
                      }`}
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <span className={`text-xs font-bold ${item.phaseColor}`}>
                      {item.phase}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 truncate">{item.statusText}</span>
                  <button
                    type="button"
                    onClick={item.onClick}
                    className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors ${item.btnStyle}`}
                  >
                    <span>{item.actionLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. TEAL CIVIL-SERVANT BENEFITS SECTION */}
      <section className="rounded-2xl bg-white border border-teal-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 bg-teal-700 text-white flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-teal-200 shrink-0" />
          <h2 className="text-sm sm:text-base font-bold">
            สรุปสิทธิประโยชน์สำหรับข้าราชการบรรจุใหม่ สตง.
          </h2>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200/70">
            <div className="font-bold text-teal-950 mb-1">ค่ารักษาพยาบาล</div>
            <p className="text-xs text-slate-700 leading-relaxed">
              สิทธิจ่ายตรงกรมบัญชีกลางครอบคลุมตนเอง คู่สมรส บิดามารดา และบุตร (ไม่เกิน 3 คน)
            </p>
          </div>
          <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/70">
            <div className="font-bold text-sky-950 mb-1">การออมเพื่อเกษียณ (กบข.)</div>
            <p className="text-xs text-slate-700 leading-relaxed">
              เป็นสมาชิก กบข. อัตโนมัติพร้อมเงินสมทบจากรัฐ และเลือกแผนการลงทุนหรือออมเพิ่มได้
            </p>
          </div>
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/70">
            <div className="font-bold text-indigo-950 mb-1">ที่พัก & วันลาพักผ่อน</div>
            <p className="text-xs text-slate-700 leading-relaxed">
              ขอเข้าพักบ้านพักราชการในหน่วยที่มีว่าง และรับสิทธิลาพักผ่อน 10 วันเมื่อครบ 6 เดือน
            </p>
          </div>
        </div>
      </section>

      {/* 7. WARM GOLD BADGES SHOWCASE */}
      <section className="rounded-2xl bg-white border border-amber-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 bg-amber-700 text-white flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-200" />
            <span>เหรียญตราพิกเซลแห่งความสำเร็จ</span>
          </h2>
          <span className="text-xs font-semibold text-amber-100 tabular-nums">
            สะสมแล้ว {metrics.unlockedBadgeIds.length} / {BADGE_DEFINITIONS.length} เหรียญ
          </span>
        </div>

        <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const isUnlocked = metrics.unlockedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  isUnlocked
                    ? 'bg-amber-50/80 border-amber-300'
                    : 'bg-slate-50/70 border-slate-200/70 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <PixelBadgeArt
                    badgeKey={badge.pixelArtKey}
                    unlocked={isUnlocked}
                    size={42}
                  />
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      isUnlocked ? 'text-amber-700' : 'text-slate-400'
                    }`}
                  >
                    +{badge.xpBonus} XP
                  </span>
                </div>
                <div
                  className={`text-xs font-bold leading-snug ${
                    isUnlocked ? 'text-slate-900' : 'text-slate-600'
                  }`}
                >
                  {badge.title}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                  {badge.criteria}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Poster Lightbox Modal */}
      {zoomedPoster && zoomedPoster.imageDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedPoster(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-rose-700 text-white flex items-center justify-between gap-3">
              <h3 className="text-sm sm:text-base font-bold truncate">
                {zoomedPoster.title}
              </h3>
              <button
                type="button"
                onClick={() => setZoomedPoster(null)}
                aria-label="ปิดภาพขยาย"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-white/85 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-slate-50 p-3 flex items-center justify-center">
              <img
                src={zoomedPoster.imageDataUrl}
                alt={zoomedPoster.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[72vh] object-contain rounded-lg"
              />
            </div>
            {zoomedPoster.body && (
              <div className="px-5 py-3.5 border-t border-slate-100 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {zoomedPoster.body}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
