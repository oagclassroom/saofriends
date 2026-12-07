import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { PixelCharacter } from '../pixel/PixelArtEngine';

interface AddToHomeScreenModalProps {
  onClose: () => void;
}

export const AddToHomeScreenModal: React.FC<AddToHomeScreenModalProps> = ({ onClose }) => {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#eff6fc] flex items-center justify-center shrink-0">
              <PixelCharacter character="praewa" size={40} label="น้องแพร" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                วิธีเพิ่ม SAO Friends ไว้บนหน้าจอมือถือ
              </h2>
              <p className="text-xs text-slate-500">
                เปิดใช้งานง่ายเหมือนแอปพลิเคชัน ไม่ต้องค้นหาลิงก์ใหม่ทุกครั้ง
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setPlatform('ios')}
              className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                platform === 'ios'
                  ? 'bg-white text-[#194f82] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              iPhone / iPad (iOS)
            </button>
            <button
              type="button"
              onClick={() => setPlatform('android')}
              className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                platform === 'android'
                  ? 'bg-white text-[#194f82] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Android (Chrome)
            </button>
          </div>
        </div>

        {/* Visual Step-by-step Cards */}
        <div className="p-6 overflow-y-auto space-y-3.5 text-sm">
          {platform === 'ios' ? (
            <>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#2878c2] text-white font-bold flex items-center justify-center shrink-0">
                  1
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>เปิดลิงก์ในแอป Safari</span>
                    <ExternalLink className="w-4 h-4 text-[#2878c2]" />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    หากคุณเปิดผ่าน LINE OA ให้แตะปุ่ม <strong>มุมขวาล่าง</strong> แล้วเลือก{' '}
                    <strong>“เปิดในเบราว์เซอร์เริ่มต้น (Safari)”</strong> ก่อนครับ
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#2878c2] text-white font-bold flex items-center justify-center shrink-0">
                  2
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>แตะปุ่ม “แชร์ (Share)” ด้านล่างหน้าจอ</span>
                    <Share className="w-4 h-4 text-[#2878c2]" />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    มองหาไอคอนรูป <strong>สี่เหลี่ยมที่มีลูกศรชี้ขึ้น</strong> ตรงแถบด้านล่างของ Safari แล้วแตะ 1 ครั้ง
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#eff6fc] border border-[#2878c2]/25 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                  3
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>เลือก “เพิ่มไปยังหน้าจอโฮม”</span>
                    <PlusSquare className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    เลื่อนเมนูลงมาเล็กน้อย แตะ <strong>“เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)”</strong> จากนั้นกด <strong>“เพิ่ม (Add)”</strong> มุมขวาบน เป็นอันเรียบร้อย!
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#2878c2] text-white font-bold flex items-center justify-center shrink-0">
                  1
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>เปิดใน Google Chrome</span>
                    <ExternalLink className="w-4 h-4 text-[#2878c2]" />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    หากเปิดจาก LINE OA ให้แตะไอคอน <strong>จุด 3 จุด</strong> มุมขวาบน แล้วเลือก{' '}
                    <strong>“เปิดในเบราว์เซอร์อื่น (Chrome)”</strong>
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#2878c2] text-white font-bold flex items-center justify-center shrink-0">
                  2
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>แตะเมนูจุด 3 จุดของ Chrome</span>
                    <MoreVertical className="w-4 h-4 text-[#2878c2]" />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    แตะไอคอน <strong>จุด 3 จุดแนวตั้ง (⋮)</strong> ที่มุมขวาบนของแถบที่อยู่เว็บไซต์ใน Chrome
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#eff6fc] border border-[#2878c2]/25 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                  3
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>เลือก “เพิ่มลงในหน้าจอหลัก”</span>
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    แตะ <strong>“เพิ่มลงในหน้าจอหลัก (Add to Home screen)”</strong> หรือ <strong>“ติดตั้งแอป”</strong> แล้วกดยืนยัน ไอคอน SAO Friends จะปรากฏบนหน้าจอมือถือทันทีครับ
                  </p>
                </div>
              </div>
            </>
          )}

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              ข้อมูลเช็กลิสต์เอกสารและคะแนน XP ของคุณจะยังคงอยู่ครบถ้วนเมื่อเปิดจากไอคอนหน้าจอมือถือ
            </span>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold transition-colors"
          >
            เข้าใจแล้ว ปิดหน้าต่างนี้
          </button>
        </div>
      </div>
    </div>
  );
};
