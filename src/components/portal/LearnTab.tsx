import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Gamepad2,
  HelpCircle,
  Play,
  PlayCircle,
  RotateCcw,
  Search,
  Star,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { PRE_POST_TEST_QUESTIONS, QUEST_STAGES } from '../../data/mockData';
import { parseVideoLink } from '../../services/dataService';
import {
  FaqItem,
  LearnSubTabId,
  MicroLearningVideo,
  QuestStage,
  SystemGuide,
  UserLearningState,
} from '../../types/sao';
import {
  PixelChapterBanner,
  PixelCharacter,
  StoryDialogueBar,
} from '../pixel/PixelArtEngine';
import { MiniGameArcade } from './MiniGameArcade';

interface LearnTabProps {
  activeSubTab: LearnSubTabId;
  onChangeSubTab: (sub: LearnSubTabId) => void;
  enableMiniGames: boolean;
  videos: MicroLearningVideo[];
  systemGuides: SystemGuide[];
  faqs: FaqItem[];
  learning: UserLearningState;
  onCompleteStage: (stageId: string) => void;
  onCompleteMiniGame: (gameId: string) => void;
  onToggleVideo: (videoId: string) => void;
  onSavePreTest: (score: number, total: number) => void;
  onSavePostTest: (score: number, total: number) => void;
  onSaveSatisfaction: (rating: number, comment: string) => void;
}

export const LearnTab: React.FC<LearnTabProps> = ({
  activeSubTab,
  onChangeSubTab,
  enableMiniGames,
  videos,
  systemGuides,
  faqs,
  learning,
  onCompleteStage,
  onCompleteMiniGame,
  onToggleVideo,
  onSavePreTest,
  onSavePostTest,
  onSaveSatisfaction,
}) => {
  const [activeQuizMode, setActiveQuizMode] = useState<'pre' | 'post' | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [activeStage, setActiveStage] = useState<QuestStage | null>(null);
  const [stageStep, setStageStep] = useState<'summary' | 'scenario'>('summary');
  const [selectedScenarioOptionId, setSelectedScenarioOptionId] = useState<string | null>(null);

  const [activeVideo, setActiveVideo] = useState<MicroLearningVideo | null>(null);
  const [openGuideId, setOpenGuideId] = useState<string | null>(systemGuides[0]?.id || null);

  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);

  const [ratingDraft, setRatingDraft] = useState<number>(learning.satisfactionRating || 0);
  const [commentDraft, setCommentDraft] = useState<string>(learning.satisfactionComment || '');
  const [surveySavedToast, setSurveySavedToast] = useState(false);

  const openQuiz = (mode: 'pre' | 'post') => {
    setActiveQuizMode(mode);
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const handleSubmitQuiz = () => {
    const total = PRE_POST_TEST_QUESTIONS.length;
    const score = PRE_POST_TEST_QUESTIONS.reduce(
      (acc, q) => (quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    setQuizSubmitted(true);
    if (activeQuizMode === 'pre') {
      onSavePreTest(score, total);
    } else if (activeQuizMode === 'post') {
      onSavePostTest(score, total);
    }
  };

  const openStageQuest = (stage: QuestStage) => {
    setActiveStage(stage);
    setStageStep('summary');
    setSelectedScenarioOptionId(null);
  };

  const handleSelectScenarioOption = (stage: QuestStage, optionId: string) => {
    setSelectedScenarioOptionId(optionId);
    const chosen = stage.scenario.options.find((o) => o.id === optionId);
    if (chosen?.isCorrect) {
      onCompleteStage(stage.id);
    }
  };

  const handleSaveSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    if (ratingDraft < 1) return;
    onSaveSatisfaction(ratingDraft, commentDraft.trim());
    setSurveySavedToast(true);
    setTimeout(() => setSurveySavedToast(false), 3000);
  };

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return faqs.filter(
      (item) =>
        (item.applicableTo === 'all' || item.applicableTo === 'civil_servant') &&
        (!q ||
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q))
    );
  }, [faqs, faqQuery]);

  const scoreGain =
    learning.preTestScore !== null && learning.postTestScore !== null
      ? learning.postTestScore - learning.preTestScore
      : null;

  const subTabs = [
    {
      id: 'quest' as const,
      label: `ภารกิจ ${QUEST_STAGES.length} ด่าน`,
      icon: Award,
      activeCls: 'bg-violet-700 text-white shadow-2xs',
    },
    ...(enableMiniGames
      ? [
          {
            id: 'minigame' as const,
            label: 'มินิเกมทบทวน',
            icon: Gamepad2,
            activeCls: 'bg-amber-500 text-slate-950 shadow-2xs',
          },
        ]
      : []),
    {
      id: 'media' as const,
      label: 'คลิป & คู่มือ',
      icon: PlayCircle,
      activeCls: 'bg-rose-700 text-white shadow-2xs',
    },
    {
      id: 'faq' as const,
      label: 'ถาม–ตอบ',
      icon: HelpCircle,
      activeCls: 'bg-indigo-700 text-white shadow-2xs',
    },
  ];

  const activeVideoParsed = activeVideo
    ? parseVideoLink(activeVideo.videoUrl, activeVideo.youtubeId)
    : null;

  return (
    <div className="space-y-5">
      {/* AMBER / ORANGE-GOLD PAGE HEADER BANNER */}
      <section className="rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 px-5 sm:px-6 py-5 text-white shadow-2xs">
        <div className="text-xs font-semibold text-amber-100 flex items-center gap-1.5">
          <BookOpenCheck className="w-4 h-4" />
          <span>หมวดปฐมนิเทศและพัฒนาความพร้อมข้าราชการใหม่</span>
        </div>
        <h2 className="text-lg sm:text-xl font-bold mt-0.5">
          ศูนย์การเรียนรู้แบบโต้ตอบ มินิเกม และคู่มือ สตง.
        </h2>
        <p className="text-xs sm:text-sm text-amber-50 mt-1">
          เลือกทำแบบทดสอบ ภารกิจจำลองเหตุการณ์ มินิเกมทบทวน หรือดูคลิปและคำถามที่พบบ่อยได้จากแถบด้านล่าง
        </p>
      </section>

      {/* Color-Coded Sub-tabs Segmented Bar */}
      <div
        className={`bg-white border border-amber-200 rounded-2xl p-1.5 grid gap-1.5 shadow-2xs ${
          enableMiniGames ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
        }`}
      >
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id)}
              className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                active
                  ? tab.activeCls
                  : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: ONBOARDING QUEST */}
      {activeSubTab === 'quest' && (
        <div className="space-y-6">
          <StoryDialogueBar
            character="tonkla"
            speakerName="น้องต้นกล้า (ข้าราชการบรรจุใหม่)"
            speakerRole="เพื่อนร่วมรุ่น สตง."
            message={`เริ่มจากทำ Pre-test สั้นๆ ${PRE_POST_TEST_QUESTIONS.length} ข้อ แล้วค่อยไปลุยภารกิจจำลองเหตุการณ์ ${QUEST_STAGES.length} บทด้วยกันครับ เนื้อหาอ่านง่าย นำไปใช้ได้จริงตั้งแต่วันแรกที่เริ่มงานเลย!`}
          />

          {/* ROYAL BLUE Pre-test & Post-test Section */}
          <section className="rounded-2xl bg-white border border-[#2878c2]/25 overflow-hidden shadow-2xs">
            <div className="px-5 sm:px-6 py-4 bg-[#1e5fa8] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  แบบวัดความเข้าใจก่อน–หลังเรียนรู้ (Pre / Post-test)
                </h2>
                <p className="text-xs text-sky-100 mt-0.5">
                  ทำ Pre-test ก่อนเริ่มด่าน และทำ Post-test หลังเรียนรู้จบเพื่อเปรียบเทียบพัฒนาการของตนเอง
                </p>
              </div>
              {scoreGain !== null && (
                <div className="rounded-xl bg-white/15 border border-white/25 px-3.5 py-2 flex items-center gap-2 shrink-0">
                  <TrendingUp className="w-4 h-4 text-amber-300" />
                  <div className="text-xs text-white tabular-nums">
                    พัฒนาการ{' '}
                    <strong className="text-sm text-amber-200">
                      {scoreGain >= 0 ? `+${scoreGain}` : scoreGain} คะแนน
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-sky-700 font-semibold">
                    <span>ขั้นตอนที่ 1 · วัดพื้นฐาน</span>
                    <span>{PRE_POST_TEST_QUESTIONS.length} ข้อ · +80 XP</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">
                    แบบทดสอบก่อนเรียน (Pre-test)
                  </h3>
                  {learning.preTestScore !== null ? (
                    <p className="text-sm text-[#194f82] font-bold mt-1 tabular-nums">
                      คะแนนฐานของคุณ: {learning.preTestScore}/{learning.preTestTotal} คะแนน (
                      {Math.round((learning.preTestScore / learning.preTestTotal) * 100)}%)
                    </p>
                  ) : (
                    <p className="text-xs text-slate-600 mt-1">
                      ใช้เวลาเพียง 3 นาที ไม่กดดัน เพื่อดูความรู้เดิมก่อนเข้าสู่บทเรียน
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openQuiz('pre')}
                  className={`min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    learning.preTestScore !== null
                      ? 'bg-white border border-sky-300 text-sky-900 hover:bg-sky-50'
                      : 'bg-[#1e5fa8] text-white hover:bg-[#164675]'
                  }`}
                >
                  {learning.preTestScore !== null ? 'ทำ Pre-test ใหม่' : 'เริ่มทำ Pre-test'}
                </button>
              </div>

              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
                    <span>ขั้นตอนสุดท้าย · สรุปผล</span>
                    <span>{PRE_POST_TEST_QUESTIONS.length} ข้อ · +120 XP</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">
                    แบบทดสอบหลังเรียน (Post-test)
                  </h3>
                  {learning.postTestScore !== null ? (
                    <p className="text-sm text-emerald-800 font-bold mt-1 tabular-nums">
                      คะแนนหลังเรียน: {learning.postTestScore}/{learning.postTestTotal} คะแนน (
                      {Math.round((learning.postTestScore / learning.postTestTotal) * 100)}%)
                    </p>
                  ) : (
                    <p className="text-xs text-slate-600 mt-1">
                      เปรียบเทียบผลคะแนนก่อน–หลัง พร้อมเฉลยอ้างอิงระเบียบ สตง. ชัดเจนทุกข้อ
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openQuiz('post')}
                  className={`min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    learning.postTestScore !== null
                      ? 'bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-50'
                      : 'bg-emerald-700 text-white hover:bg-emerald-800'
                  }`}
                >
                  {learning.postTestScore !== null ? 'ทบทวน / ทำ Post-test ใหม่' : 'เริ่มทำ Post-test'}
                </button>
              </div>
            </div>
          </section>

          {/* VIOLET Interactive Story Quests Section */}
          <section className="rounded-2xl bg-white border border-violet-200 overflow-hidden shadow-2xs">
            <div className="px-5 sm:px-6 py-4 bg-violet-700 text-white flex items-center justify-between gap-3">
              <h3 className="text-base sm:text-lg font-bold">
                ด่านภารกิจปฐมนิเทศ {QUEST_STAGES.length} บท (Story Quests)
              </h3>
              <span className="text-xs font-semibold text-violet-100 tabular-nums">
                ผ่านแล้ว {learning.completedStageIds.length}/{QUEST_STAGES.length} บท
              </span>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {QUEST_STAGES.map((stage) => {
                const isCompleted = learning.completedStageIds.includes(stage.id);
                return (
                  <article
                    key={stage.id}
                    className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-colors ${
                      isCompleted
                        ? 'bg-amber-50/30 border-amber-300'
                        : 'bg-white border-violet-200 hover:border-violet-400'
                    }`}
                  >
                    <div className="p-3 pb-0">
                      <PixelChapterBanner stageNumber={stage.stageNumber} />
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold text-violet-700">
                            บทที่ {stage.stageNumber} · +{stage.xpReward} XP
                          </span>
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                              <Award className="w-4 h-4 text-amber-500" />
                              <span>{stage.badgeTitle}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">ยังไม่ผ่าน</span>
                          )}
                        </div>

                        <h4 className="text-base font-bold text-slate-900 leading-snug">
                          {stage.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                          {stage.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openStageQuest(stage)}
                        className={`min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                          isCompleted
                            ? 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                            : 'bg-violet-700 hover:bg-violet-800 text-white'
                        }`}
                      >
                        <span>{isCompleted ? 'ทบทวนบทเรียน & สถานการณ์' : 'เข้าสู่บทเรียนนี้'}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* TEAL Satisfaction Evaluation Section */}
          <section className="rounded-2xl bg-white border border-teal-200 overflow-hidden shadow-2xs">
            <div className="px-5 sm:px-6 py-4 bg-teal-700 text-white">
              <h3 className="text-base sm:text-lg font-bold">
                แบบประเมินความพึงพอใจสื่อปฐมนิเทศ SAO Friends
              </h3>
              <p className="text-xs text-teal-100 mt-0.5">
                บันทึกแบบไม่ระบุตัวตน เพื่อพัฒนางานปฐมนิเทศของ สบท. สตง. พร้อมรับโบนัส +50 XP
              </p>
            </div>

            <form onSubmit={handleSaveSurvey} className="p-5 sm:p-6 space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  ระดับความพึงพอใจโดยรวม (1–5 ดาว)
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= ratingDraft;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingDraft(star)}
                        aria-label={`ให้คะแนน ${star} ดาว`}
                        className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border border-teal-200 hover:border-amber-400 bg-teal-50/40 transition-colors"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            active
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                  {ratingDraft > 0 && (
                    <span className="text-sm font-bold text-amber-700 ml-2 tabular-nums">
                      {ratingDraft}/5 ดาว
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="surveyComment"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)
                </label>
                <textarea
                  id="surveyComment"
                  rows={2}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="เช่น ชอบภาพประกอบ มินิเกม หรืออยากให้เพิ่มคู่มือเรื่องใดเพิ่มเติม..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-teal-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={ratingDraft < 1}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
                >
                  {learning.satisfactionRating ? 'อัปเดตผลประเมิน' : 'ส่งแบบประเมินความพึงพอใจ'}
                </button>
                {surveySavedToast && (
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    บันทึกผลประเมินเรียบร้อยแล้ว ขอบคุณสำหรับความคิดเห็นครับ
                  </span>
                )}
              </div>
            </form>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: MINI-GAME ARCADE */}
      {activeSubTab === 'minigame' && enableMiniGames && (
        <MiniGameArcade
          completedMiniGameIds={learning.completedMiniGameIds}
          onCompleteMiniGame={onCompleteMiniGame}
        />
      )}

      {/* SUB-TAB 3: MEDIA (ROSE) & SYSTEM GUIDES (TEAL) */}
      {activeSubTab === 'media' && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-white border border-rose-200 overflow-hidden shadow-2xs">
            <div className="px-5 sm:px-6 py-4 bg-rose-700 text-white flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  คลิปวิดีโอ Micro-learning ปฐมนิเทศ สตง.
                </h2>
                <p className="text-xs text-rose-100 mt-0.5">
                  สรุปเรื่องสำคัญสั้นกระชับ ดูจบแล้วกด “ทำเครื่องหมายว่าดูแล้ว” เพื่อเก็บ XP
                </p>
              </div>
              <span className="text-xs font-bold text-rose-100 tabular-nums whitespace-nowrap">
                {videos.filter((v) => learning.watchedVideoIds.includes(v.id)).length}/{videos.length} เรื่อง
              </span>
            </div>

            <div className="p-5">
              {videos.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  ยังไม่มีคลิปวิดีโอในระบบ
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {videos.map((video) => {
                    const watched = learning.watchedVideoIds.includes(video.id);
                    return (
                      <article
                        key={video.id}
                        className="rounded-2xl bg-white border border-rose-200 overflow-hidden flex flex-col justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveVideo(video)}
                          className="relative w-full aspect-video bg-gradient-to-br from-rose-700 to-rose-900 text-white p-5 flex flex-col justify-between text-left group overflow-hidden"
                        >
                          <div className="flex items-center justify-between text-xs text-white/85 z-10">
                            <span>{video.category}</span>
                            <span className="font-mono tabular-nums">{video.duration}</span>
                          </div>

                          <div className="flex items-center gap-3 z-10 my-auto">
                            <div className="w-12 h-12 rounded-full bg-white text-rose-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-md">
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            </div>
                            <h3 className="text-sm sm:text-base font-bold leading-snug text-white">
                              {video.title}
                            </h3>
                          </div>

                          <div className="flex items-center justify-between text-xs text-white/85 z-10">
                            <span>คลิกเพื่อเปิดรับชมวิดีโอ</span>
                            <span>+{video.xpReward} XP</span>
                          </div>
                        </button>

                        <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {video.summary}
                          </p>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setActiveVideo(video)}
                              className="min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors"
                            >
                              เปิดดูวิดีโอ & สรุป
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleVideo(video.id)}
                              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                watched
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              <span>{watched ? 'ดูแล้ว' : 'ทำเครื่องหมายว่าดูแล้ว'}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* TEAL System Setup Guides Accordion */}
          <section className="rounded-2xl bg-white border border-teal-200 overflow-hidden shadow-2xs">
            <div className="px-5 sm:px-6 py-4 bg-teal-700 text-white">
              <h2 className="text-base sm:text-lg font-bold">
                คู่มือตั้งค่าและใช้งานระบบสารสนเทศ สตง.
              </h2>
              <p className="text-xs text-teal-100 mt-0.5">
                DPIS 6 · SAO e-Office · ระบบลาออนไลน์ (e-Leave)
              </p>
            </div>

            <div className="divide-y divide-teal-100">
              {systemGuides.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  ยังไม่มีคู่มือการใช้งานระบบสารสนเทศในระบบ
                </div>
              ) : (
                systemGuides.map((guide) => {
                  const isOpen = openGuideId === guide.id;
                  return (
                    <div key={guide.id}>
                      <button
                        type="button"
                        onClick={() => setOpenGuideId(isOpen ? null : guide.id)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[60px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-teal-50/40 transition-colors"
                      >
                        <div>
                          <div className="text-xs font-bold text-teal-700">
                            {guide.shortTag}
                          </div>
                          <div className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                            {guide.systemName}
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-teal-500 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-teal-700' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-1 space-y-4 text-sm">
                          <p className="text-slate-600 leading-relaxed">{guide.overview}</p>

                          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3.5 text-xs sm:text-sm text-teal-950">
                            <strong>รูปแบบการเข้าสู่ระบบ:</strong> {guide.loginFormat}
                          </div>

                          <div>
                            <div className="text-xs font-bold text-slate-900 mb-2">
                              ขั้นตอนเริ่มต้นใช้งาน
                            </div>
                            <ol className="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal list-inside leading-relaxed">
                              {guide.steps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>

                          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1">
                            <div>
                              <strong className="text-slate-800">กรณีพบปัญหา:</strong>{' '}
                              {guide.troubleshooting}
                            </div>
                            <div>
                              <strong className="text-slate-800">ช่องทางติดต่อช่วยเหลือ:</strong>{' '}
                              {guide.supportContact}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: INDIGO FAQ */}
      {activeSubTab === 'faq' && (
        <section className="space-y-4">
          <div className="rounded-2xl bg-white border border-indigo-200 overflow-hidden shadow-2xs">
            <div className="px-5 sm:px-6 py-4 bg-indigo-700 text-white">
              <h2 className="text-base sm:text-lg font-bold">
                คำถามที่พบบ่อย (FAQ)
              </h2>
              <p className="text-xs text-indigo-100 mt-0.5">
                รวมคำตอบสั้นกระชับเข้าใจง่าย เรื่องวันรายงานตัว เงินเดือน บ้านพัก สิทธิสวัสดิการ และระบบไอที
              </p>
            </div>
            <div className="p-5">
              <div className="relative">
                <Search className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="พิมพ์คำค้นหา เช่น แต่งกาย, ค่าเช่าบ้าน, เงินเดือน, DPIS, ลากิจ..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-indigo-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-indigo-200 divide-y divide-indigo-100 overflow-hidden shadow-2xs">
            {filteredFaqs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {faqs.length === 0
                  ? 'ยังไม่มีรายการคำถามที่พบบ่อยในระบบ'
                  : `ไม่พบคำถามที่ตรงกับคำค้นหา "${faqQuery}"`}
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full min-h-[60px] px-5 py-4 text-left flex items-start justify-between gap-4 hover:bg-indigo-50/40 transition-colors"
                    >
                      <div>
                        <div className="text-xs font-bold text-indigo-700">{faq.category}</div>
                        <div className="text-sm sm:text-base font-semibold text-slate-900 mt-1 leading-snug">
                          {faq.question}
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-indigo-400 shrink-0 mt-1 transition-transform ${
                          isOpen ? 'rotate-180 text-indigo-700' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-sm text-slate-700 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* MODAL: STAGE QUEST */}
      {activeStage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveStage(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-violet-700 text-white flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-violet-200">
                  บทที่ {activeStage.stageNumber} ·{' '}
                  {stageStep === 'summary'
                    ? 'สรุปความรู้สั้นเข้าใจง่าย'
                    : 'สถานการณ์จำลอง (Scenario Mini-Quest)'}
                </div>
                <h3 className="text-base sm:text-lg font-bold mt-0.5">
                  {activeStage.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStage(null)}
                aria-label="ปิดภารกิจ"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-white/85 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {stageStep === 'summary' ? (
                <>
                  <div className="rounded-xl bg-violet-50 border border-violet-200 p-4 flex items-center gap-3.5">
                    <PixelCharacter
                      character={
                        activeStage.stageNumber === 2 || activeStage.stageNumber === 3
                          ? 'praewa'
                          : 'phum'
                      }
                      size={52}
                    />
                    <p className="text-xs sm:text-sm text-violet-950 leading-relaxed">
                      {activeStage.storyIntro}
                    </p>
                  </div>

                  {activeStage.summaryCards.map((card, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5"
                    >
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-violet-700 shrink-0" />
                        <span>{card.heading}</span>
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc list-inside">
                        {card.points.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-violet-50 border border-violet-200 p-4 space-y-2">
                    <div className="text-xs font-bold text-violet-800">
                      สถานการณ์จำลอง
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {activeStage.scenario.context}
                    </p>
                    <p className="text-sm font-bold text-slate-900 pt-1">
                      {activeStage.scenario.question}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {activeStage.scenario.options.map((opt) => {
                      const isChosen = selectedScenarioOptionId === opt.id;
                      let stateStyle =
                        'border-slate-200 bg-white hover:border-violet-400 text-slate-800';
                      if (isChosen && opt.isCorrect) {
                        stateStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                      } else if (isChosen && !opt.isCorrect) {
                        stateStyle = 'border-rose-400 bg-rose-50 text-rose-950';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectScenarioOption(activeStage, opt.id)}
                          className={`w-full text-left p-4 rounded-xl border transition-all text-sm leading-relaxed ${stateStyle}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 shrink-0">
                              {isChosen && opt.isCorrect && (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              )}
                              {isChosen && !opt.isCorrect && (
                                <XCircle className="w-5 h-5 text-rose-600" />
                              )}
                              {!isChosen && (
                                <span className="block w-5 h-5 rounded-full border-2 border-slate-300" />
                              )}
                            </div>
                            <span>{opt.label}</span>
                          </div>

                          {isChosen && (
                            <div className="mt-3 pt-3 border-t border-black/10 text-xs sm:text-sm space-y-1.5">
                              <p className="font-medium">{opt.feedback}</p>
                              <p className="text-xs opacity-85">
                                <strong>อ้างอิงระเบียบ:</strong> {activeStage.scenario.referenceRule}
                              </p>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedScenarioOptionId &&
                    activeStage.scenario.options.find(
                      (o) => o.id === selectedScenarioOptionId
                    )?.isCorrect && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 text-amber-950">
                        <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                          <Award className="w-5 h-5" />
                        </div>
                        <div className="text-xs sm:text-sm">
                          <div className="font-bold">
                            ผ่านภารกิจบทที่ {activeStage.stageNumber} สำเร็จ! (+{activeStage.xpReward} XP)
                          </div>
                          <div>ปลดล็อกเหรียญตรา “{activeStage.badgeTitle}” เรียบร้อยแล้วครับ</div>
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              {stageStep === 'summary' ? (
                <button
                  type="button"
                  onClick={() => setStageStep('scenario')}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold transition-colors"
                >
                  ไปทำสถานการณ์จำลอง (Mini-Quest)
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setStageStep('summary')}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    กลับไปอ่านสรุป
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStage(null)}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold"
                  >
                    เสร็จสิ้น
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PRE-TEST / POST-TEST */}
      {activeQuizMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#1e5fa8] text-white flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-sky-200">
                  {activeQuizMode === 'pre'
                    ? 'Pre-test · แบบทดสอบก่อนเรียน'
                    : 'Post-test · แบบทดสอบหลังเรียน'}
                </div>
                <h3 className="text-base sm:text-lg font-bold mt-0.5">
                  วัดความรู้พื้นฐานการปฏิบัติราชการ สตง. ({PRE_POST_TEST_QUESTIONS.length} ข้อ)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuizMode(null)}
                aria-label="ปิดแบบทดสอบ"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-white/85 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {quizSubmitted && (
                <div className="rounded-2xl bg-[#eff6fc] border border-[#2878c2]/25 p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold text-[#164675] flex items-center gap-2">
                      <ClipboardList className="w-5 h-5 text-[#2878c2]" />
                      <span>
                        ผลการทดสอบ {activeQuizMode === 'pre' ? 'Pre-test' : 'Post-test'}
                      </span>
                    </div>
                    <span className="text-xl font-bold text-[#2878c2] tabular-nums">
                      {PRE_POST_TEST_QUESTIONS.reduce(
                        (s, q) => (quizAnswers[q.id] === q.correctIndex ? s + 1 : s),
                        0
                      )}
                      /{PRE_POST_TEST_QUESTIONS.length} คะแนน
                    </span>
                  </div>
                  {activeQuizMode === 'post' && learning.preTestScore !== null && (
                    <p className="text-xs sm:text-sm text-slate-700 tabular-nums">
                      เทียบกับคะแนน Pre-test ({learning.preTestScore}/{learning.preTestTotal} คะแนน):{' '}
                      <strong className="text-emerald-700">
                        พัฒนาขึ้น{' '}
                        {(() => {
                          const diff =
                            PRE_POST_TEST_QUESTIONS.reduce(
                              (s, q) => (quizAnswers[q.id] === q.correctIndex ? s + 1 : s),
                              0
                            ) - learning.preTestScore;
                          return diff >= 0 ? `+${diff}` : `${diff}`;
                        })()}{' '}
                        คะแนน
                      </strong>
                    </p>
                  )}
                </div>
              )}

              {PRE_POST_TEST_QUESTIONS.map((q, qIdx) => {
                const chosenIdx = quizAnswers[q.id];
                return (
                  <div
                    key={q.id}
                    className="space-y-3 pb-5 border-b border-slate-100 last:border-b-0"
                  >
                    <div className="text-xs font-semibold text-[#1e5fa8]">
                      ข้อที่ {qIdx + 1} · {q.domain}
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                      {q.question}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosenIdx === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let style =
                          'border-slate-200 bg-white text-slate-800 hover:border-[#2878c2]/40';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                          } else if (isSelected && !isCorrect) {
                            style = 'border-rose-400 bg-rose-50 text-rose-950';
                          }
                        } else if (isSelected) {
                          style = 'border-[#2878c2] bg-[#eff6fc] text-[#164675] font-semibold';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed">
                        <strong className="text-slate-900">เฉลย:</strong> {q.explanation}{' '}
                        <span className="text-slate-500">({q.referenceRule})</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              {!quizSubmitted ? (
                <>
                  <span className="text-xs text-slate-500 tabular-nums">
                    ตอบแล้ว {Object.keys(quizAnswers).length}/{PRE_POST_TEST_QUESTIONS.length} ข้อ
                  </span>
                  <button
                    type="button"
                    disabled={
                      Object.keys(quizAnswers).length < PRE_POST_TEST_QUESTIONS.length
                    }
                    onClick={handleSubmitQuiz}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#1e5fa8] hover:bg-[#164675] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
                  >
                    ส่งคำตอบและดูผลคะแนน
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizAnswers({});
                      setQuizSubmitted(false);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>ทำแบบทดสอบอีกครั้ง</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveQuizMode(null)}
                    className="min-h-[44px] px-6 py-2 rounded-xl bg-[#1e5fa8] hover:bg-[#164675] text-white text-sm font-semibold"
                  >
                    ปิดหน้าต่าง
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MICRO-LEARNING VIDEO PLAYER */}
      {activeVideo && activeVideoParsed && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-rose-700 text-white flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-rose-100">
                  {activeVideo.category} · {activeVideo.duration}
                </div>
                <h3 className="text-base sm:text-lg font-bold mt-0.5">
                  {activeVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="ปิดวิดีโอ"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-white/85 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto">
              <div className="aspect-video w-full bg-slate-950">
                <iframe
                  title={activeVideo.title}
                  src={activeVideoParsed.embedUrl}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="p-6 space-y-4 text-sm">
                <p className="text-slate-700 leading-relaxed">{activeVideo.summary}</p>
                {activeVideo.keyTakeaways.length > 0 && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-4">
                    <div className="text-xs font-bold text-rose-950 mb-2">
                      ประเด็นสำคัญที่ได้จากคลิปนี้
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc list-inside">
                      {activeVideo.keyTakeaways.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onToggleVideo(activeVideo.id);
                  setActiveVideo(null);
                }}
                className={`flex-1 min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                  learning.watchedVideoIds.includes(activeVideo.id)
                    ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                    : 'bg-rose-700 text-white hover:bg-rose-800'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {learning.watchedVideoIds.includes(activeVideo.id)
                    ? 'ดูเรียบร้อยแล้ว (คลิกเพื่อยกเลิก)'
                    : `ทำเครื่องหมายว่าดูแล้ว (+${activeVideo.xpReward} XP)`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
