import React, { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  Megaphone,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { compressImageToDataUrl } from '../../services/dataService';
import { AnnouncementItem, AnnouncementPriority } from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminAnnouncementsTabProps {
  announcements: AnnouncementItem[];
  onSaveAnnouncement: (item: AnnouncementItem, triggerPush: boolean) => Promise<void> | void;
  onResendPush: (item: AnnouncementItem) => Promise<void> | void;
  onDeleteAnnouncement: (id: string) => Promise<void> | void;
  onBulkDeleteAnnouncements: (ids: string[]) => Promise<void> | void;
  onClearAllAnnouncements: () => Promise<void> | void;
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
  onBulkDeleteAnnouncements,
  onClearAllAnnouncements,
}) => {
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AnnouncementItem | null>(null);
  const [pushFeedback, setPushFeedback] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const validIds = new Set(announcements.map((a) => a.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [announcements]);

  const allSelected =
    announcements.length > 0 && selectedIds.length === announcements.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : announcements.map((a) => a.id));
  };

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('urgent');
  const [notifyMobile, setNotifyMobile] = useState(true);
  const [showImageOnHome, setShowImageOnHome] = useState(true);
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageError, setImageError] = useState<string>('');
  const [processingImage, setProcessingImage] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openCreate = () => {
    setEditing(null);
    setIsCreating(true);
    setTitle('');
    setBody('');
    setPriority('urgent');
    setNotifyMobile(true);
    setShowImageOnHome(true);
    setImageDataUrl('');
    setImageError('');
    setLinkUrl('');
  };

  const openEdit = (item: AnnouncementItem) => {
    setEditing(item);
    setIsCreating(false);
    setTitle(item.title);
    setBody(item.body);
    setPriority(item.priority);
    setNotifyMobile(item.notifyMobile);
    setShowImageOnHome(item.showImageOnHome ?? true);
    setImageDataUrl(item.imageDataUrl || '');
    setImageError('');
    setLinkUrl(item.linkUrl || '');
  };

  const closeModal = () => {
    setIsCreating(false);
    setEditing(null);
    setImageError('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('กรุณาเลือกไฟล์รูปภาพเท่านั้น (JPG, PNG, WebP)');
      e.target.value = '';
      return;
    }

    setProcessingImage(true);
    setImageError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
      setShowImageOnHome(true);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้ กรุณาลองใหม่'
      );
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (!body.trim() && !imageDataUrl) {
      setImageError('กรุณากรอกรายละเอียดประกาศ หรืออัปโหลดรูปภาพประกาศอย่างน้อย 1 อย่าง');
      return;
    }

    setSaving(true);
    try {
      const item: AnnouncementItem = {
        id: editing ? editing.id : `ann-${Date.now()}`,
        title: title.trim(),
        body: body.trim(),
        priority,
        notifyMobile,
        showImageOnHome: imageDataUrl ? showImageOnHome : false,
        imageDataUrl: imageDataUrl || undefined,
        linkUrl: linkUrl.trim() || undefined,
        pushNonce: editing ? editing.pushNonce || 0 : 0,
        createdAt: editing ? editing.createdAt : new Date().toISOString(),
      };

      await onSaveAnnouncement(item, notifyMobile);
      closeModal();

      setPushFeedback(
        notifyMobile
          ? `บันทึกและส่งการแจ้งเตือนจริงไปยังมือถือสำหรับ "${item.title}" เรียบร้อยแล้ว`
          : `บันทึกประกาศ "${item.title}" ลงฐานข้อมูลเรียบร้อยแล้ว`
      );
      setTimeout(() => setPushFeedback(''), 4500);
    } finally {
      setSaving(false);
    }
  };

  const handleResend = async (item: AnnouncementItem) => {
    await onResendPush(item);
    setPushFeedback(`ส่งสัญญาณแจ้งเตือนซ้ำสำหรับ "${item.title}" ไปยังทุกอุปกรณ์ที่เปิดอยู่แล้ว`);
    setTimeout(() => setPushFeedback(''), 4500);
  };

  return (
    <div className="space-y-5">
      {/* Header Action Card */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            ข่าวประกาศ รูปภาพหน้าแรก และการแจ้งเตือนบนมือถือ
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            เพิ่มข่าวประชาสัมพันธ์ อัปโหลดรูปภาพโปสเตอร์ประกาศขึ้นหน้าแรก (/) และเลือกส่งการแจ้งเตือนแบบ Real-time ข้ามเครื่องไปยังมือถือผู้บรรจุใหม่ได้ทันที
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มข่าว / รูปประกาศใหม่</span>
        </button>
      </section>

      {pushFeedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{pushFeedback}</span>
        </div>
      )}

      {/* Announcements List */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <BulkActionBar
          entityLabel="ข่าวประกาศ"
          totalCount={announcements.length}
          selectedCount={selectedIds.length}
          allSelected={allSelected}
          onToggleSelectAll={toggleSelectAll}
          onClearSelection={() => setSelectedIds([])}
          onConfirmDeleteSelected={() => onBulkDeleteAnnouncements(selectedIds)}
          onConfirmClearAll={onClearAllAnnouncements}
        />

        <div className="divide-y divide-slate-100">
        {announcements.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 space-y-2">
            <Megaphone className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-medium text-slate-700">ยังไม่มีข่าวประกาศในระบบ</p>
            <p className="text-xs text-slate-500">
              กดปุ่ม “เพิ่มข่าว / รูปประกาศใหม่” ด้านบนเพื่อลงประกาศข้อความหรืออัปโหลดรูปภาพขึ้นหน้าแรก
            </p>
          </div>
        ) : (
          announcements.map((item) => {
            const meta = PRIORITY_LABELS[item.priority];
            const isSelected = selectedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className={`p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                  isSelected ? 'bg-[#eff6fc]/45' : 'hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(item.id)}
                    aria-label={`เลือกประกาศ ${item.title}`}
                    className="mt-1 w-4 h-4 rounded accent-[#2878c2] cursor-pointer shrink-0"
                  />
                  {item.imageDataUrl && (
                    <img
                      src={item.imageDataUrl}
                      alt={item.title}
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                    />
                  )}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border font-semibold ${meta.style}`}
                      >
                        {meta.label}
                      </span>
                      {item.imageDataUrl && item.showImageOnHome && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <ImageIcon className="w-3.5 h-3.5" />
                          แสดงรูปบนหน้าแรก
                        </span>
                      )}
                      {item.notifyMobile && (
                        <span className="inline-flex items-center gap-1 text-[#194f82] font-medium">
                          <BellRing className="w-3.5 h-3.5 text-[#2878c2]" />
                          แจ้งเตือนมือถือ
                        </span>
                      )}
                      <span className="text-slate-400 tabular-nums">
                        ·{' '}
                        {new Date(item.createdAt).toLocaleString('th-TH', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    {item.body && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.body}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleResend(item)}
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
            className="w-full max-w-xl max-h-[92vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'แก้ไขข่าวประกาศ' : 'สร้างข่าวประกาศใหม่ / อัปโหลดรูปประกาศ'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  หัวข้อประกาศ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น กำหนดการรายงานตัวและแต่งกาย รุ่นที่ 1/2569"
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

              {/* Image Upload Dropzone */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  รูปภาพประกาศสำหรับแสดงบนหน้าแรก (JPG, PNG, WebP — บีบอัดอัตโนมัติ)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />

                {imageDataUrl ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
                    <div className="relative rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center">
                      <img
                        src={imageDataUrl}
                        alt="ตัวอย่างรูปภาพประกาศ"
                        className="w-full max-h-64 object-contain"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 tabular-nums">
                        ขนาดพร้อมบันทึกประมาณ {Math.round((imageDataUrl.length * 0.75) / 1024)} KB
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium inline-flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>เปลี่ยนรูป</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageDataUrl('')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>ลบรูป</span>
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 pt-2 border-t border-slate-200 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={showImageOnHome}
                        onChange={(e) => setShowImageOnHome(e.target.checked)}
                        className="w-4 h-4 accent-[#2878c2]"
                      />
                      <span className="font-medium">
                        แสดงรูปภาพประกาศนี้บนหน้าแรก (/) เพื่อให้ผู้บรรจุใหม่มองเห็นทันที
                      </span>
                    </label>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={processingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-[#2878c2] hover:bg-[#eff6fc]/40 p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#eff6fc] text-[#2878c2] flex items-center justify-center">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-800">
                      {processingImage ? 'กำลังปรับขนาดรูปภาพ...' : 'คลิกเพื่ออัปโหลดรูปภาพประกาศ'}
                    </div>
                    <p className="text-xs text-slate-500">
                      รองรับไฟล์โปสเตอร์ อินโฟกราฟิก หรือภาพกำหนดการ (JPG / PNG / WebP)
                    </p>
                  </button>
                )}

                {imageError && <p className="text-xs text-rose-600 font-medium">{imageError}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  รายละเอียดประกาศ {imageDataUrl ? '(ไม่บังคับเมื่อแนบรูปภาพ)' : ''}
                </label>
                <textarea
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="พิมพ์รายละเอียดข่าวประกาศเพิ่มเติมด้วยภาษาที่ชัดเจนและเข้าใจง่าย..."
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
                    ส่งการแจ้งเตือนจริงไปยังมือถือผู้ใช้งานทันทีเมื่อบันทึก
                  </div>
                  <div className="text-slate-600">
                    ระบบจะส่งสัญญาณผ่าน Cloud ไปยังทุกอุปกรณ์ที่เปิดใช้งานอยู่ พร้อมเด้ง Web Notification และเสียงแจ้งเตือน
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
                  disabled={saving || processingImage}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] disabled:bg-slate-300 text-white font-semibold"
                >
                  {saving
                    ? 'กำลังบันทึก...'
                    : notifyMobile
                      ? 'บันทึกและส่งแจ้งเตือน'
                      : 'บันทึกประกาศ'}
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
                  void onDeleteAnnouncement(pendingDelete.id);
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
