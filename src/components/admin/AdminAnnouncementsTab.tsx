import React, { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Edit3,
  Megaphone,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AnnouncementItem, AnnouncementPriority } from '../../types/sao';

interface AdminAnnouncementsTabProps {
  announcements: AnnouncementItem[];
  onSaveAnnouncement: (item: AnnouncementItem, triggerPush: boolean) => void;
  onResendPush: (item: AnnouncementItem) => void;
  onDeleteAnnouncement: (id: string) => void;
}

const PRIORITY_LABELS: Record<AnnouncementPriority, { label: string; style: string }> = {
  urgent: { label: 'ประกาศด่วน', style: 'bg-rose-50 text-rose-800 border-rose-200' },
  schedule: { label: 'กำหนดการ', style: 'bg-[#eff6fc] text-[#194f82] border-[#2878c2]/30' },
  general: { label: 'ข่าวทั่วไป', style: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const AdminAnnouncementsTab: React.FC<AdminAnnouncementsTabProps> = ({
  announcements,
  onSaveAnnouncement,
  onResendPush,
  onDeleteAnnouncement,
}) => {
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AnnouncementItem | null>(null);
  const [pushFeedback, setPushFeedback] = useState<string>('');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('urgent');
  const [notifyMobile, setNotifyMobile] = useState(true);
  const [linkUrl, setLinkUrl] = useState('');

  const openCreate = () => {
    setEditing(null);
    setIsCreating(true);
    setTitle('');
    setBody('');
    setPriority('urgent');
    setNotifyMobile(true);
    setLinkUrl('');
  };

  const openEdit = (item: AnnouncementItem) => {
    setEditing(item);
    setIsCreating(false);
    setTitle(item.title);
    setBody(item.body);
    setPriority(item.priority);
    setNotifyMobile(item.notifyMobile);
    setLinkUrl(item.linkUrl || '');
  };

  const closeModal = () => {
    setIsCreating(false);
    setEditing(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    const item: AnnouncementItem = {
      id: editing ? editing.id : `ann-${Date.now()}`,
      title: title.trim(),
      body: body.trim(),
      priority,
      notifyMobile,
      linkUrl: linkUrl.trim() || undefined,
      createdAt: editing ? editing.createdAt : new Date().toISOString(),
    };

    onSaveAnnouncement(item, notifyMobile);
    closeModal();

    if (notifyMobile) {
      setPushFeedback(`ส่งการแจ้งเตือนไปยังมือถือสำหรับ "${item.title}" เรียบร้อยแล้ว`);
      setTimeout(() => setPushFeedback(''), 4000);
    }
  };

  const handleResend = (item: AnnouncementItem) => {
    onResendPush(item);
    setPushFeedback(`ส่งสัญญาณแจ้งเตือนซ้ำสำหรับ "${item.title}" ไปยังหน้าผู้ใช้งานแล้ว`);
    setTimeout(() => setPushFeedback(''), 4000);
  };

  return (
    <div className="space-y-5">
      {/* Header Action Card */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            ข่าวประกาศและการแจ้งเตือนบนมือถือ (Push Notification)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            เพิ่มข่าวประชาสัมพันธ์ กำหนดการรายงานตัว และเลือกส่งการแจ้งเตือนแบบ Real-time ไปยังหน้าจอมือถือผู้บรรจุใหม่ได้ทันที
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มข่าวประกาศใหม่</span>
        </button>
      </section>

      {pushFeedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{pushFeedback}</span>
        </div>
      )}

      {/* Announcements List */}
      <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
        {announcements.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <Megaphone className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            ยังไม่มีข่าวประกาศในระบบ
          </div>
        ) : (
          announcements.map((item) => {
            const meta = PRIORITY_LABELS[item.priority];
            return (
              <article
                key={item.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border font-semibold ${meta.style}`}
                    >
                      {meta.label}
                    </span>
                    {item.notifyMobile && (
                      <span className="inline-flex items-center gap-1 text-[#194f82] font-medium">
                        <BellRing className="w-3.5 h-3.5 text-[#2878c2]" />
                        เปิดแจ้งเตือนบนมือถือ
                      </span>
                    )}
                    <span className="text-slate-400 tabular-nums">
                      · {new Date(item.createdAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.body}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResend(item)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#eff6fc] hover:bg-[#dbeafa] text-[#194f82] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ส่งแจ้งเตือนทันที</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(item)}
                    aria-label="ลบข่าวประกาศ"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add / Edit Announcement Modal */}
      {(isCreating || editing) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'แก้ไขข่าวประกาศ' : 'สร้างข่าวประกาศใหม่'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  หัวข้อประกาศ
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น แจ้งเปลี่ยนห้องรายงานตัวเป็นชั้น 4 อาคารใหม่"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ระดับความสำคัญ
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="urgent">ประกาศด่วน</option>
                  <option value="schedule">กำหนดการ</option>
                  <option value="general">ข่าวทั่วไป</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  รายละเอียดประกาศ
                </label>
                <textarea
                  rows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="พิมพ์รายละเอียดข่าวประกาศด้วยภาษาที่ชัดเจนและเข้าใจง่าย..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ลิงก์แนบเพิ่มเติม (ไม่บังคับ — เช่น Google Drive หรือประกาศ สตง.)
                </label>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              {/* Mobile Push Notification Toggle */}
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#eff6fc] border border-[#2878c2]/25 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyMobile}
                  onChange={(e) => setNotifyMobile(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#2878c2]"
                />
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold text-[#164675]">
                    ส่งการแจ้งเตือนไปยังมือถือผู้ใช้งานทันทีเมื่อบันทึก
                  </div>
                  <div className="text-slate-600">
                    ระบบจะเด้งแถบแจ้งเตือนพร้อมเสียงเตือนเบาๆ และส่ง Web Notification ไปยังอุปกรณ์ที่เปิดรับแจ้งเตือนไว้
                  </div>
                </div>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white font-semibold"
                >
                  {notifyMobile ? 'บันทึกและส่งแจ้งเตือน' : 'บันทึกประกาศ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">ยืนยันการลบข่าวประกาศ?</h3>
            <p className="text-sm text-slate-600">
              ต้องการลบประกาศ <strong>{pendingDelete.title}</strong> ออกจากระบบใช่หรือไม่
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAnnouncement(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                ลบประกาศ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
