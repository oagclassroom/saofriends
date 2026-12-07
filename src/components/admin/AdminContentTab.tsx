import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Edit3,
  HelpCircle,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { parseVideoLink } from '../../services/dataService';
import {
  FaqItem,
  MicroLearningVideo,
  PersonnelType,
  SystemGuide,
} from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminContentTabProps {
  videos: MicroLearningVideo[];
  guides: SystemGuide[];
  faqs: FaqItem[];
  onSaveVideo: (v: MicroLearningVideo) => void;
  onDeleteVideo: (id: string) => void;
  onBulkDeleteVideos: (ids: string[]) => Promise<void> | void;
  onClearAllVideos: () => Promise<void> | void;
  onSaveGuide: (g: SystemGuide) => void;
  onDeleteGuide: (id: string) => void;
  onBulkDeleteGuides: (ids: string[]) => Promise<void> | void;
  onClearAllGuides: () => Promise<void> | void;
  onSaveFaq: (f: FaqItem) => void;
  onDeleteFaq: (id: string) => void;
  onBulkDeleteFaqs: (ids: string[]) => Promise<void> | void;
  onClearAllFaqs: () => Promise<void> | void;
}

type ContentSubTab = 'videos' | 'guides' | 'faqs';

export const AdminContentTab: React.FC<AdminContentTabProps> = ({
  videos,
  guides,
  faqs,
  onSaveVideo,
  onDeleteVideo,
  onBulkDeleteVideos,
  onClearAllVideos,
  onSaveGuide,
  onDeleteGuide,
  onBulkDeleteGuides,
  onClearAllGuides,
  onSaveFaq,
  onDeleteFaq,
  onBulkDeleteFaqs,
  onClearAllFaqs,
}) => {
  const [subTab, setSubTab] = useState<ContentSubTab>('videos');

  // Multi-select state for each sub-table
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [selectedGuideIds, setSelectedGuideIds] = useState<string[]>([]);
  const [selectedFaqIds, setSelectedFaqIds] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(videos.map((v) => v.id));
    setSelectedVideoIds((prev) => prev.filter((id) => valid.has(id)));
  }, [videos]);

  useEffect(() => {
    const valid = new Set(guides.map((g) => g.id));
    setSelectedGuideIds((prev) => prev.filter((id) => valid.has(id)));
  }, [guides]);

  useEffect(() => {
    const valid = new Set(faqs.map((f) => f.id));
    setSelectedFaqIds((prev) => prev.filter((id) => valid.has(id)));
  }, [faqs]);

  const toggleId = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    setter((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Video Modal State
  const [editingVideo, setEditingVideo] = useState<MicroLearningVideo | null>(null);
  const [creatingVideo, setCreatingVideo] = useState(false);
  const [vTitle, setVTitle] = useState('');
  const [vCategory, setVCategory] = useState('ปฐมนิเทศองค์กร');
  const [vDuration, setVDuration] = useState('04:00');
  const [vUrl, setVUrl] = useState('');
  const [vSummary, setVSummary] = useState('');
  const [vTakeaways, setVTakeaways] = useState('');
  const [vXp, setVXp] = useState(75);

  // Guide Modal State
  const [editingGuide, setEditingGuide] = useState<SystemGuide | null>(null);
  const [creatingGuide, setCreatingGuide] = useState(false);
  const [gName, setGName] = useState('');
  const [gTag, setGTag] = useState('');
  const [gOverview, setGOverview] = useState('');
  const [gLogin, setGLogin] = useState('');
  const [gSteps, setGSteps] = useState('');
  const [gTrouble, setGTrouble] = useState('');
  const [gContact, setGContact] = useState('');

  // FAQ Modal State
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [creatingFaq, setCreatingFaq] = useState(false);
  const [fCategory, setFCategory] = useState<FaqItem['category']>('รายงานตัว');
  const [fQuestion, setFQuestion] = useState('');
  const [fAnswer, setFAnswer] = useState('');
  const [fApplicable, setFApplicable] = useState<'all' | PersonnelType>('all');

  // Video Handlers
  const openCreateVideo = () => {
    setEditingVideo(null);
    setCreatingVideo(true);
    setVTitle('');
    setVCategory('ปฐมนิเทศองค์กร');
    setVDuration('04:30');
    setVUrl('');
    setVSummary('');
    setVTakeaways('');
    setVXp(75);
  };

  const openEditVideo = (v: MicroLearningVideo) => {
    setEditingVideo(v);
    setCreatingVideo(false);
    setVTitle(v.title);
    setVCategory(v.category);
    setVDuration(v.duration);
    setVUrl(v.videoUrl || v.youtubeId);
    setVSummary(v.summary);
    setVTakeaways(v.keyTakeaways.join('\n'));
    setVXp(v.xpReward);
  };

  const submitVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vTitle.trim() || !vUrl.trim()) return;
    const parsed = parseVideoLink(vUrl);
    onSaveVideo({
      id: editingVideo ? editingVideo.id : `vid-${Date.now()}`,
      title: vTitle.trim(),
      category: vCategory.trim() || 'สื่อการเรียนรู้',
      duration: vDuration.trim() || '04:00',
      youtubeId: parsed.youtubeId || '',
      videoUrl: vUrl.trim(),
      summary: vSummary.trim(),
      keyTakeaways: vTakeaways
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      xpReward: Number(vXp) || 75,
    });
    setEditingVideo(null);
    setCreatingVideo(false);
  };

  // Guide Handlers
  const openCreateGuide = () => {
    setEditingGuide(null);
    setCreatingGuide(true);
    setGName('');
    setGTag('ระบบดิจิทัล สตง.');
    setGOverview('');
    setGLogin('');
    setGSteps('');
    setGTrouble('');
    setGContact('');
  };

  const openEditGuide = (g: SystemGuide) => {
    setEditingGuide(g);
    setCreatingGuide(false);
    setGName(g.systemName);
    setGTag(g.shortTag);
    setGOverview(g.overview);
    setGLogin(g.loginFormat);
    setGSteps(g.steps.join('\n'));
    setGTrouble(g.troubleshooting);
    setGContact(g.supportContact);
  };

  const submitGuide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) return;
    onSaveGuide({
      id: editingGuide ? editingGuide.id : `guide-${Date.now()}`,
      systemName: gName.trim(),
      shortTag: gTag.trim() || 'คู่มือระบบ',
      overview: gOverview.trim(),
      loginFormat: gLogin.trim(),
      steps: gSteps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      troubleshooting: gTrouble.trim(),
      supportContact: gContact.trim(),
    });
    setEditingGuide(null);
    setCreatingGuide(false);
  };

  // FAQ Handlers
  const openCreateFaq = () => {
    setEditingFaq(null);
    setCreatingFaq(true);
    setFCategory('รายงานตัว');
    setFQuestion('');
    setFAnswer('');
    setFApplicable('all');
  };

  const openEditFaq = (f: FaqItem) => {
    setEditingFaq(f);
    setCreatingFaq(false);
    setFCategory(f.category);
    setFQuestion(f.question);
    setFAnswer(f.answer);
    setFApplicable(f.applicableTo);
  };

  const submitFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fQuestion.trim() || !fAnswer.trim()) return;
    onSaveFaq({
      id: editingFaq ? editingFaq.id : `faq-${Date.now()}`,
      category: fCategory,
      question: fQuestion.trim(),
      answer: fAnswer.trim(),
      applicableTo: fApplicable,
    });
    setEditingFaq(null);
    setCreatingFaq(false);
  };

  const previewParsedVideo = vUrl.trim() ? parseVideoLink(vUrl) : null;

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 grid grid-cols-3 gap-1">
        {(
          [
            { id: 'videos', label: `คลิปวิดีโอ (${videos.length})`, icon: PlayCircle },
            { id: 'guides', label: `คู่มือระบบ (${guides.length})`, icon: BookOpen },
            { id: 'faqs', label: `ถาม–ตอบ FAQ (${faqs.length})`, icon: HelpCircle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                active ? 'bg-[#2878c2] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* PANEL 1: VIDEOS CMS */}
      {subTab === 'videos' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                จัดการคลิปวิดีโอ Micro-learning
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                วางลิงก์ YouTube หรือ Google Drive Video พร้อมใส่คำอธิบายและประเด็นสำคัญได้อย่างง่าย
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateVideo}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคลิปวิดีโอใหม่</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <BulkActionBar
              entityLabel="คลิปวิดีโอ"
              totalCount={videos.length}
              selectedCount={selectedVideoIds.length}
              allSelected={videos.length > 0 && selectedVideoIds.length === videos.length}
              onToggleSelectAll={() =>
                setSelectedVideoIds(
                  selectedVideoIds.length === videos.length
                    ? []
                    : videos.map((v) => v.id)
                )
              }
              onClearSelection={() => setSelectedVideoIds([])}
              onConfirmDeleteSelected={() => onBulkDeleteVideos(selectedVideoIds)}
              onConfirmClearAll={onClearAllVideos}
            />

            {videos.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                ยังไม่มีคลิปวิดีโอในระบบ กดปุ่ม “เพิ่มคลิปวิดีโอใหม่” เพื่อเพิ่มสื่อการเรียนรู้
              </div>
            ) : (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                {videos.map((v) => {
                  const checked = selectedVideoIds.includes(v.id);
                  return (
                    <div
                      key={v.id}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                        checked
                          ? 'bg-[#eff6fc]/45 border-[#2878c2]/45'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleId(setSelectedVideoIds, v.id)}
                              aria-label={`เลือกวิดีโอ ${v.title}`}
                              className="w-4 h-4 rounded accent-[#2878c2] cursor-pointer"
                            />
                            <span className="font-semibold text-[#2878c2]">{v.category}</span>
                          </label>
                          <span className="font-mono tabular-nums">
                            {v.duration} · +{v.xpReward} XP
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 leading-snug">
                          {v.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {v.summary}
                        </p>
                        <div className="text-[11px] font-mono text-slate-400 truncate pt-1">
                          {v.videoUrl || `https://youtu.be/${v.youtubeId}`}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => openEditVideo(v)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVideo(v.id)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>ลบ</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PANEL 2: SYSTEM GUIDES CMS */}
      {subTab === 'guides' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                จัดการคู่มือระบบสารสนเทศ (DPIS 6 / e-Office / e-Leave)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                อัปเดตขั้นตอนการล็อกอินและเบอร์ติดต่อเจ้าหน้าที่ฝ่ายสารสนเทศให้เป็นปัจจุบัน
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateGuide}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคู่มือระบบ</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <BulkActionBar
              entityLabel="คู่มือระบบ"
              totalCount={guides.length}
              selectedCount={selectedGuideIds.length}
              allSelected={guides.length > 0 && selectedGuideIds.length === guides.length}
              onToggleSelectAll={() =>
                setSelectedGuideIds(
                  selectedGuideIds.length === guides.length
                    ? []
                    : guides.map((g) => g.id)
                )
              }
              onClearSelection={() => setSelectedGuideIds([])}
              onConfirmDeleteSelected={() => onBulkDeleteGuides(selectedGuideIds)}
              onConfirmClearAll={onClearAllGuides}
            />

            <div className="divide-y divide-slate-100">
              {guides.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  ยังไม่มีคู่มือระบบสารสนเทศ กดปุ่ม “เพิ่มคู่มือระบบ” เพื่อสร้างรายการใหม่
                </div>
              ) : (
                guides.map((g) => {
                  const checked = selectedGuideIds.includes(g.id);
                  return (
                    <div
                      key={g.id}
                      className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                        checked ? 'bg-[#eff6fc]/45' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(setSelectedGuideIds, g.id)}
                          aria-label={`เลือกคู่มือ ${g.systemName}`}
                          className="mt-1 w-4 h-4 rounded accent-[#2878c2] cursor-pointer shrink-0"
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="text-xs font-semibold text-[#2878c2]">{g.shortTag}</div>
                          <div className="text-sm sm:text-base font-semibold text-slate-900">
                            {g.systemName}
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2">{g.overview}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditGuide(g)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGuide(g.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* PANEL 3: FAQS CMS */}
      {subTab === 'faqs' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                จัดการคำถามที่พบบ่อย (FAQ)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                เพิ่มคำถาม–คำตอบที่ผู้บรรจุใหม่สอบถามบ่อย ลดภาระการตอบคำถามซ้ำซ้อนของ สบท.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateFaq}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคำถาม FAQ</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <BulkActionBar
              entityLabel="คำถาม FAQ"
              totalCount={faqs.length}
              selectedCount={selectedFaqIds.length}
              allSelected={faqs.length > 0 && selectedFaqIds.length === faqs.length}
              onToggleSelectAll={() =>
                setSelectedFaqIds(
                  selectedFaqIds.length === faqs.length ? [] : faqs.map((f) => f.id)
                )
              }
              onClearSelection={() => setSelectedFaqIds([])}
              onConfirmDeleteSelected={() => onBulkDeleteFaqs(selectedFaqIds)}
              onConfirmClearAll={onClearAllFaqs}
            />

            <div className="divide-y divide-slate-100">
              {faqs.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  ยังไม่มีคำถาม FAQ ในระบบ กดปุ่ม “เพิ่มคำถาม FAQ” เพื่อสร้างคำถามใหม่
                </div>
              ) : (
                faqs.map((f) => {
                  const checked = selectedFaqIds.includes(f.id);
                  return (
                    <div
                      key={f.id}
                      className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                        checked ? 'bg-[#eff6fc]/45' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(setSelectedFaqIds, f.id)}
                          aria-label={`เลือกคำถาม ${f.question}`}
                          className="mt-1 w-4 h-4 rounded accent-[#2878c2] cursor-pointer shrink-0"
                        />
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#2878c2]">{f.category}</div>
                          <div className="text-sm font-semibold text-slate-900">{f.question}</div>
                          <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditFaq(f)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFaq(f.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIDEO MODAL */}
      {(creatingVideo || editingVideo) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingVideo(false);
            setEditingVideo(null);
          }}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingVideo ? 'แก้ไขคลิปวิดีโอ' : 'เพิ่มคลิปวิดีโอใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreatingVideo(false);
                  setEditingVideo(null);
                }}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitVideo} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ชื่อเรื่องคลิปวิดีโอ
                </label>
                <input
                  type="text"
                  required
                  value={vTitle}
                  onChange={(e) => setVTitle(e.target.value)}
                  placeholder="เช่น แนะนำสวัสดิการข้าราชการ สตง. ภายใน 3 นาที"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ลิงก์วิดีโอ (วางลิงก์ YouTube หรือ Google Drive Video ได้เลย)
                </label>
                <input
                  type="text"
                  required
                  value={vUrl}
                  onChange={(e) => setVUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... หรือ https://drive.google.com/file/d/.../view"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
                {previewParsedVideo && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 aspect-video max-h-48 bg-slate-950">
                    <iframe
                      title="พรีวิววิดีโอ"
                      src={previewParsedVideo.embedUrl}
                      className="w-full h-full border-0"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">หมวดหมู่</label>
                  <input
                    type="text"
                    value={vCategory}
                    onChange={(e) => setVCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ความยาวคลิป</label>
                  <input
                    type="text"
                    value={vDuration}
                    onChange={(e) => setVDuration(e.target.value)}
                    placeholder="04:30"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">คะแนน XP</label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={vXp}
                    onChange={(e) => setVXp(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  คำอธิบายคลิปวิดีโอ
                </label>
                <textarea
                  rows={2}
                  required
                  value={vSummary}
                  onChange={(e) => setVSummary(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ประเด็นสำคัญที่ได้จากคลิป (แยกบรรทัดละ 1 ข้อ)
                </label>
                <textarea
                  rows={3}
                  value={vTakeaways}
                  onChange={(e) => setVTakeaways(e.target.value)}
                  placeholder={'สรุปขั้นตอนสำคัญข้อที่ 1\nสรุปขั้นตอนสำคัญข้อที่ 2'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingVideo(false);
                    setEditingVideo(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white font-semibold"
                >
                  บันทึกคลิปวิดีโอ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GUIDE MODAL */}
      {(creatingGuide || editingGuide) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingGuide(false);
            setEditingGuide(null);
          }}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingGuide ? 'แก้ไขคู่มือระบบ' : 'เพิ่มคู่มือระบบใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreatingGuide(false);
                  setEditingGuide(null);
                }}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitGuide} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อระบบ</label>
                  <input
                    type="text"
                    required
                    value={gName}
                    onChange={(e) => setGName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">ป้ายสั้นๆ</label>
                  <input
                    type="text"
                    value={gTag}
                    onChange={(e) => setGTag(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">คำอธิบายภาพรวม</label>
                <textarea
                  rows={2}
                  required
                  value={gOverview}
                  onChange={(e) => setGOverview(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">รูปแบบการเข้าสู่ระบบ</label>
                <input
                  type="text"
                  value={gLogin}
                  onChange={(e) => setGLogin(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ขั้นตอนการใช้งาน (บรรทัดละ 1 ขั้นตอน)
                </label>
                <textarea
                  rows={4}
                  value={gSteps}
                  onChange={(e) => setGSteps(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">แนวทางแก้ไขปัญหาเบื้องต้น</label>
                <input
                  type="text"
                  value={gTrouble}
                  onChange={(e) => setGTrouble(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ช่องทางติดต่อเจ้าหน้าที่</label>
                <input
                  type="text"
                  value={gContact}
                  onChange={(e) => setGContact(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingGuide(false);
                    setEditingGuide(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] text-white font-semibold"
                >
                  บันทึกคู่มือระบบ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FAQ MODAL */}
      {(creatingFaq || editingFaq) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingFaq(false);
            setEditingFaq(null);
          }}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingFaq ? 'แก้ไขคำถาม FAQ' : 'เพิ่มคำถาม FAQ ใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreatingFaq(false);
                  setEditingFaq(null);
                }}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitFaq} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">หมวดหมู่</label>
                  <select
                    value={fCategory}
                    onChange={(e) => setFCategory(e.target.value as FaqItem['category'])}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="รายงานตัว">รายงานตัว</option>
                    <option value="บ้านพักและสิทธิประโยชน์">บ้านพักและสิทธิประโยชน์</option>
                    <option value="ระบบสารสนเทศ">ระบบสารสนเทศ</option>
                    <option value="ทดลองปฏิบัติงาน">ทดลองปฏิบัติงาน</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">กลุ่มเป้าหมาย</label>
                  <select
                    value={fApplicable}
                    onChange={(e) => setFApplicable(e.target.value as 'all' | PersonnelType)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="all">ทุกประเภท</option>
                    <option value="civil_servant">เฉพาะข้าราชการ</option>
                    <option value="employee">เฉพาะลูกจ้าง</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">คำถาม</label>
                <input
                  type="text"
                  required
                  value={fQuestion}
                  onChange={(e) => setFQuestion(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">คำตอบ</label>
                <textarea
                  rows={4}
                  required
                  value={fAnswer}
                  onChange={(e) => setFAnswer(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingFaq(false);
                    setEditingFaq(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] text-white font-semibold"
                >
                  บันทึกคำถาม
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
