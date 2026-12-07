import React from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  ExternalLink,
  Megaphone,
  X,
} from 'lucide-react';
import { AnnouncementItem, AnnouncementPriority } from '../../types/sao';

interface NotificationsDrawerProps {
  announcements: AnnouncementItem[];
  readIds: string[];
  mobileNotifEnabled: boolean;
  browserPermission: NotificationPermission | 'unsupported';
  onToggleMobileNotif: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

const PRIORITY_META: Record<
  AnnouncementPriority,
  { label: string; style: string }
> = {
  urgent: {
    label: 'ประกาศด่วน',
    style: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  schedule: {
    label: 'กำหนดการ',
    style: 'bg-[#eff6fc] text-[#194f82] border-[#2878c2]/30',
  },
  general: {
    label: 'ข่าวทั่วไป',
    style: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  announcements,
  readIds,
  mobileNotifEnabled,
  browserPermission,
  onToggleMobileNotif,
  onMarkRead,
  onMarkAllRead,
  onClose,
}) => {
  const unreadCount = announcements.filter((a) => !readIds.includes(a.id)).length;

  const formatThaiDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#eff6fc] text-[#2878c2] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                ข่าวประกาศและการแจ้งเตือน สบท.
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {unreadCount > 0 ? `ยังไม่ได้อ่าน ${unreadCount} รายการ` : 'อ่านครบทุกรายการแล้ว'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดกล่องข่าวประกาศ"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Push Notification Toggle Card */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            {mobileNotifEnabled ? (
              <BellRing className="w-5 h-5 text-[#2878c2] shrink-0 mt-0.5" />
            ) : (
              <BellOff className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-slate-900">
                รับแจ้งเตือนบนมือถือเมื่อ สบท. ลงประกาศใหม่
              </div>
              <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                {browserPermission === 'denied'
                  ? 'เบราว์เซอร์ปิดกั้นแจ้งเตือนไว้ (จะแสดงแถบแจ้งเตือนภายในแอปแทน)'
                  : mobileNotifEnabled
                    ? 'เปิดใช้งานแล้ว จะมีเสียงและแถบเด้งเตือนทันทีที่มีประกาศด่วน'
                    : 'เปิดไว้เพื่อไม่พลาดกำหนดการรายงานตัวและเอกสารสำคัญ'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMobileNotif}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              mobileNotifEnabled
                ? 'bg-[#2878c2] text-white hover:bg-[#1f63a3]'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {mobileNotifEnabled ? 'เปิดอยู่' : 'เปิดแจ้งเตือน'}
          </button>
        </div>

        {/* Announcements List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {announcements.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              ยังไม่มีข่าวประกาศในขณะนี้
            </div>
          ) : (
            announcements.map((item) => {
              const isRead = readIds.includes(item.id);
              const meta = PRIORITY_META[item.priority];
              return (
                <article
                  key={item.id}
                  onClick={() => onMarkRead(item.id)}
                  className={`p-5 cursor-pointer transition-colors ${
                    isRead ? 'bg-white' : 'bg-[#eff6fc]/45 hover:bg-[#eff6fc]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${meta.style}`}
                      >
                        {meta.label}
                      </span>
                      {!isRead && (
                        <span className="text-[11px] font-semibold text-[#2878c2]">
                          ใหม่
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatThaiDateTime(item.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  {item.imageDataUrl && (
                    <div className="mt-2.5 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                      <img
                        src={item.imageDataUrl}
                        alt={item.title}
                        className="w-full max-h-56 object-contain"
                      />
                    </div>
                  )}
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.body}
                  </p>

                  {item.linkUrl && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2878c2] hover:underline mt-2.5"
                    >
                      <span>เปิดดูเอกสาร/ลิงก์แนบ</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        {unreadCount > 0 && (
          <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-[#194f82] hover:bg-[#eff6fc] inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              <span>ทำเครื่องหมายว่าอ่านแล้วทั้งหมด</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
