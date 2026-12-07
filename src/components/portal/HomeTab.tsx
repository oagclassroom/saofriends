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
import { BADGE_DEFINITIONS } from '../../data/mockData';
import {
  AnnouncementItem,
  AppSettings,
  LearnSubTabId,
  MainTabId,
  UnitInfo,
  UserProfile,
} from '../../types/sao';
import {
  PixelBadgeArt,
  PixelCharacter,
  PixelHeroDiorama,
  StoryDialogueBar,
} from '../pixel/PixelArtEngine';

interface HomeTabProps {
  profile: UserProfile | null;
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
  profile,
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
  const isCivilServant = !profile || profile.personnelType === 'civil_servant';

  const latestAnnouncement = announcements[0];
  const imageBanners = announcements.filter(
    (item) => Boolean(item.imageDataUrl) && item.showImageOnHome !== false
  );

  // Dynamic storytelling tip based on user's actual progress
  const storyTip =
    metrics.totalRelevantDocs > 0 && metrics.docsPct < 100
      ? `ตอนนี้คุณเตรียมเอกสารไปแล้ว ${metrics.checkedRelevantCount}/${metrics.totalRelevantDocs} รายการครับ แนะนำเช็กเอกสารให้ครบก่อนวันรายงานตัว พร้อมเปิดดูตัวอย่าง PDF จาก Google Drive ได้เลย!`
      : metrics.completedStagesCount < metrics.totalStages
        ? `มาลุยภารกิจ ${metrics.totalStages} ด่านและมินิเกมสั้นๆ กับพี่ภูมิ เพื่อทำความเข้าใจชีวิตการทำงาน สิทธิสวัสดิการ และระบบดิจิทัลของ สตง. แบบสบายๆ กันครับ`
        : 'สุดยอดเลยครับ! คุณพร้อมเต็มร้อยสำหรับการเริ่มต้นบทบาทใหม่ในสำนักงานการตรวจเงินแผ่นดินแล้ว พี่ภูมิขอเป็นกำลังใจให้ตลอดช่วงทดลองปฏิบัติงานครับ';

  const timelinePhases = [
    {
      phase: 'บทที่ 1 · ก่อนวันรายงานตัว',
      title: 'เตรียมเอกสาร & เช็กที่พัก',
      description:
        'เช็กลิสต์เอกสารพร้อมพรีวิวตัวอย่างจาก Google Drive และดูสถานะบ้านพักของหน่วยบรรจุ',
      statusText:
        metrics.totalRelevantDocs > 0
          ? `เอกสารครบ ${metrics.checkedRelevantCount}/${metrics.totalRelevantDocs} รายการ`
          : 'รออัปเดตรายการเอกสารจาก สบท.',
      completed: metrics.totalRelevantDocs > 0 && metrics.docsPct === 100,
      actionLabel: 'ไปเตรียมเอกสาร',
      onClick: () => onNavigateTab('checklist'),
      icon: FileCheck2,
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
    },
    {
      phase: 'บทที่ 3 · ทดลองปฏิบัติงาน 6 เดือน',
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
    },
  ];

  return (
    <div className="space-y-6">
      {/* Storytelling Pixel-Art Hero Showcase */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="relative bg-[#dbeafa] border-b border-slate-200/80">
          <PixelHeroDiorama />
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="max-w-2xl">
              <div className="text-xs font-medium text-[#2878c2]">
                {isCivilServant ? 'ข้าราชการบรรจุใหม่ สตง.' : 'ลูกจ้างใหม่ สตง.'}
                {profile?.batchCode ? ` · ${profile.batchCode}` : ''}
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight mt-1 text-balance">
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
                <div className="text-2xl font-bold text-[#2878c2] tabular-nums">
                  {metrics.overallPct}%
                </div>
              </div>
            </div>
          </div>

          {/* 3-Part Progress Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateTab('checklist')}
              className="text-left p-4 rounded-xl bg-slate-50 hover:bg-[#eff6fc] border border-slate-200/70 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[#2878c2]" />
                  เตรียมเอกสาร
                </span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {metrics.docsPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2878c2] rounded-full transition-all duration-300"
                  style={{ width: `${metrics.docsPct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-2 tabular-nums">
                {metrics.totalRelevantDocs > 0
                  ? `พร้อมแล้ว ${metrics.checkedRelevantCount}/${metrics.totalRelevantDocs} รายการ`
                  : 'ยังไม่มีรายการเอกสาร'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('learn', 'media')}
              className="text-left p-4 rounded-xl bg-slate-50 hover:bg-[#eff6fc] border border-slate-200/70 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <PlayCircle className="w-4 h-4 text-[#2878c2]" />
                  คลิปสั้นแนะนำ
                </span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {metrics.videosPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2878c2] rounded-full transition-all duration-300"
                  style={{ width: `${metrics.videosPct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-2 tabular-nums">
                {metrics.totalVideos > 0
                  ? `ดูแล้ว ${metrics.watchedVideosCount}/${metrics.totalVideos} เรื่อง`
                  : 'ยังไม่มีคลิปวิดีโอ'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('learn', 'quest')}
              className="text-left p-4 rounded-xl bg-slate-50 hover:bg-[#eff6fc] border border-slate-200/70 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  ภารกิจ & แบบทดสอบ
                </span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {metrics.questsPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${metrics.questsPct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-2 tabular-nums">
                ผ่าน {metrics.completedStagesCount}/{metrics.totalStages} ด่าน + ทดสอบ
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* Home Image Announcement Posters (Uploaded from Admin) */}
      {imageBanners.length > 0 && (
        <section className="space-y-3" aria-label="รูปภาพประกาศข่าวสาร">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#2878c2]" />
              <span>ประกาศภาพข่าวประชาสัมพันธ์ สบท.</span>
            </h2>
            <button
              type="button"
              onClick={onOpenAnnouncements}
              className="text-xs font-semibold text-[#2878c2] hover:underline flex items-center gap-0.5"
            >
              <span>ดูประกาศทั้งหมด</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div
            className={`grid gap-4 ${
              imageBanners.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {imageBanners.map((banner) => (
              <article
                key={banner.id}
                className="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setZoomedPoster(banner)}
                  className="relative group block w-full bg-slate-100 overflow-hidden text-left"
                >
                  <img
                    src={banner.imageDataUrl}
                    alt={banner.title}
                    className="w-full max-h-[380px] object-contain bg-slate-50 mx-auto transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/75 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-xs">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>แตะเพื่อขยายรูป</span>
                  </span>
                </button>

                <div className="p-4 sm:p-5 space-y-1.5">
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
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2878c2] hover:underline pt-1"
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

      {/* Latest Text Announcement Highlight Strip */}
      {latestAnnouncement && (
        <button
          type="button"
          onClick={onOpenAnnouncements}
          className="w-full text-left rounded-2xl bg-[#eff6fc] hover:bg-[#e3effb] border border-[#2878c2]/25 p-4 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2878c2] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#194f82]">
                ประกาศล่าสุดจาก สบท.
              </div>
              <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                {latestAnnouncement.title}
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#2878c2] whitespace-nowrap shrink-0 flex items-center gap-0.5">
            อ่านทั้งหมด
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      )}

      {/* Storytelling Character Dialogue Card */}
      <StoryDialogueBar
        character="phum"
        speakerName="พี่ภูมิ (นกฮูกพี่เลี้ยงชาว สตง.)"
        speakerRole="เพื่อนคู่คิดบุคลากรบรรจุใหม่"
        message={storyTip}
        actionLabel={
          metrics.totalRelevantDocs > 0 && metrics.docsPct < 100
            ? 'ไปเช็กเอกสาร'
            : 'เล่นมินิเกม'
        }
        onAction={() =>
          metrics.totalRelevantDocs > 0 && metrics.docsPct < 100
            ? onNavigateTab('checklist')
            : onNavigateTab('learn', settings.enableMiniGames ? 'minigame' : 'quest')
        }
      />

      {/* Quick Action Row: Mini-Game Spotlight + Add-to-Home-Screen Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {settings.enableMiniGames && (
          <section className="rounded-2xl bg-white border border-slate-200 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
                <PixelCharacter character="tonkla" size={48} label="น้องต้นกล้า" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-amber-700">
                  มินิเกมทบทวนความรู้ · ผ่านแล้ว {metrics.completedMiniGamesCount}/2
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                  ลองเล่นเกมคัดแยกแฟ้ม & เช็กชัวร์สิทธิ สตง.
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  เล่นสั้นๆ 2 นาที เข้าใจเอกสารและสิทธิประโยชน์แบบสนุกและได้คะแนน XP
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('learn', 'minigame')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>เล่นเลย</span>
            </button>
          </section>
        )}

        <section
          className={`rounded-2xl bg-white border border-slate-200 p-5 flex items-center justify-between gap-4 ${
            !settings.enableMiniGames ? 'md:col-span-2' : ''
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#eff6fc] border border-[#2878c2]/15 flex items-center justify-center shrink-0">
              <PixelCharacter character="praewa" size={48} label="น้องแพร" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#2878c2]">
                ใช้งานสะดวกเหมือนแอปบนมือถือ
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                เพิ่ม SAO Friends ไว้ที่หน้าจอหลัก
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                ดูวิธีเพิ่มบุ๊คมาร์กทีละขั้นตอน ทั้ง iPhone และ Android
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenInstallGuide}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#eff6fc] hover:bg-[#dbeafa] text-[#194f82] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors"
          >
            <Smartphone className="w-4 h-4" />
            <span>ดูวิธีทำ</span>
          </button>
        </section>
      </div>

      {/* Assigned Unit Quick Access (only if user later selected one) */}
      {assignedUnit && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#eff6fc] text-[#2878c2] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">หน่วยบรรจุที่คุณเลือกไว้</div>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {assignedUnit.name}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                ผู้ประสานงาน: {assignedUnit.coordinatorName} · โทร. {assignedUnit.coordinatorPhone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenUnitDetail(assignedUnit)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#eff6fc] hover:bg-[#dbeafa] text-[#194f82] text-sm font-medium whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>ดูข้อมูลที่พักและพิกัด</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* 3-Chapter Storytelling Timeline */}
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-lg font-semibold text-slate-900">
            เส้นทางเรื่องราว 3 บทของชาว สตง. ใหม่
          </h2>
          <span className="text-xs text-slate-500">แตะเพื่อไปยังแต่ละขั้นตอน</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {timelinePhases.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.phase}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          item.completed
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#eff6fc] text-[#2878c2]'
                        }`}
                      >
                        {item.completed ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Icon className="w-5 h-5" />
                        )}
                      </div>
                      <span className="text-xs font-semibold text-[#2878c2]">
                        {item.phase}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mb-1.5">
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
                    className="min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold text-[#2878c2] hover:bg-[#eff6fc] whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors"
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

      {/* Tailored Personnel Benefits Strip */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <Shield className="w-5 h-5 text-[#2878c2]" />
          <h2 className="text-base font-semibold text-slate-900">
            สรุปสิทธิประโยชน์สำหรับ{' '}
            {isCivilServant ? 'ข้าราชการบรรจุใหม่ สตง.' : 'ลูกจ้างใหม่ สตง.'}
          </h2>
        </div>
        {isCivilServant ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">ค่ารักษาพยาบาล</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                สิทธิจ่ายตรงกรมบัญชีกลางครอบคลุมตนเอง คู่สมรส บิดามารดา และบุตร (ไม่เกิน 3 คน)
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">การออมเพื่อเกษียณ (กบข.)</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                เป็นสมาชิก กบข. อัตโนมัติพร้อมเงินสมทบจากรัฐ และเลือกแผนการลงทุนหรือออมเพิ่มได้
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">ที่พัก & วันลาพักผ่อน</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                ขอเข้าพักบ้านพักราชการในหน่วยที่มีว่าง และรับสิทธิลาพักผ่อน 10 วันเมื่อครบ 6 เดือน
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">สิทธิประกันสังคม</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                คุ้มครองกรณีเจ็บป่วย คลอดบุตร ทุพพลภาพ และชราภาพ เลือกสถานพยาบาลที่สะดวกได้ทันที
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">กองทุนสำรองเลี้ยงชีพ (PVD)</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                สมัครสมาชิกกองทุนสำรองเลี้ยงชีพลูกจ้าง สตง. พร้อมรับเงินสมทบจากสำนักงานตามเกณฑ์
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">วันลา & สวัสดิการหน่วย</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                ได้รับสิทธิลาป่วย ลากิจ และลาพักผ่อนตามระเบียบลูกจ้าง สตง. พร้อมประสานที่พักใกล้หน่วย
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Procedural Pixel Art Badges Showcase */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              เหรียญตราพิกเซลแห่งความสำเร็จ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              สะสมแล้ว {metrics.unlockedBadgeIds.length} จาก {BADGE_DEFINITIONS.length} เหรียญ
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const isUnlocked = metrics.unlockedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  isUnlocked
                    ? 'bg-amber-50/75 border-amber-200'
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
                    className={`text-xs font-semibold tabular-nums ${
                      isUnlocked ? 'text-amber-700' : 'text-slate-400'
                    }`}
                  >
                    +{badge.xpBonus} XP
                  </span>
                </div>
                <div
                  className={`text-xs font-semibold leading-snug ${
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
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {zoomedPoster.title}
              </h3>
              <button
                type="button"
                onClick={() => setZoomedPoster(null)}
                aria-label="ปิดภาพขยาย"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-slate-50 p-3 flex items-center justify-center">
              <img
                src={zoomedPoster.imageDataUrl}
                alt={zoomedPoster.title}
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
