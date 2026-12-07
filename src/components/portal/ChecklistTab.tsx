import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Info,
  X,
} from 'lucide-react';
import { parseGoogleDriveLink } from '../../services/dataService';
import { DocumentItem, PersonnelType } from '../../types/sao';
import { StoryDialogueBar } from '../pixel/PixelArtEngine';

interface ChecklistTabProps {
  documents: DocumentItem[];
  personnelType: PersonnelType;
  checkedDocIds: string[];
  onToggleDoc: (docId: string) => void;
}

type CategoryFilter = 'ทั้งหมด' | 'รายงานตัว' | 'ตรวจประวัติ' | 'สิทธิสวัสดิการ';

export const ChecklistTab: React.FC<ChecklistTabProps> = ({
  documents,
  personnelType,
  checkedDocIds,
  onToggleDoc,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ทั้งหมด');
  const [activeDoc, setActiveDoc] = useState<DocumentItem | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  const relevantDocs = useMemo(
    () =>
      documents.filter(
        (doc) => doc.applicableTo === 'all' || doc.applicableTo === personnelType
      ),
    [documents, personnelType]
  );

  const filteredDocs = useMemo(
    () =>
      categoryFilter === 'ทั้งหมด'
        ? relevantDocs
        : relevantDocs.filter((doc) => doc.category === categoryFilter),
    [relevantDocs, categoryFilter]
  );

  const checkedCount = relevantDocs.filter((d) => checkedDocIds.includes(d.id)).length;
  const pct = relevantDocs.length ? Math.round((checkedCount / relevantDocs.length) * 100) : 0;

  const categories: CategoryFilter[] = [
    'ทั้งหมด',
    'รายงานตัว',
    'ตรวจประวัติ',
    'สิทธิสวัสดิการ',
  ];

  const previewDriveInfo = previewDoc ? parseGoogleDriveLink(previewDoc.driveUrl) : null;
  const activeDocDriveInfo = activeDoc ? parseGoogleDriveLink(activeDoc.driveUrl) : null;

  return (
    <div className="space-y-5">
      <StoryDialogueBar
        character="praewa"
        speakerName="น้องแพร (ผู้ช่วย สบท.)"
        speakerRole="ฝ่ายเตรียมเอกสารรายงานตัว"
        message="รายการไหนมีปุ่ม “พรีวิว / ดาวน์โหลด” สามารถกดเปิดดูตัวอย่างไฟล์จาก Google Drive หรือโหลดเก็บไว้ในเครื่องได้เลยนะคะ เตรียมครบแล้วติ๊กถูกไว้ได้เลยค่ะ"
      />

      {/* Header & Progress */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              เช็กลิสต์เอกสารรายงานตัวและตรวจประวัติ
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              แตะติ๊กถูกเมื่อจัดเตรียมเรียบร้อย ระบบบันทึกอัตโนมัติบนอุปกรณ์ของคุณ
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-xs text-slate-500">เตรียมครบแล้ว</div>
              <div className="text-lg font-bold text-[#2878c2] tabular-nums">
                {checkedCount}/{relevantDocs.length} รายการ ({pct}%)
              </div>
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden mt-4">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              pct === 100 ? 'bg-emerald-600' : 'bg-[#2878c2]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {pct === 100 && relevantDocs.length > 0 && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              เยี่ยมมาก! คุณเตรียมเอกสารครบถ้วน 100% และปลดล็อกเหรียญตรา{' '}
              <strong>พร้อมรายงานตัว 100%</strong> แล้ว
            </span>
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === cat
                ? 'bg-[#2878c2] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Checklist Rows */}
      <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
        {filteredDocs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-800">
              {relevantDocs.length === 0
                ? 'ยังไม่มีรายการเอกสารรายงานตัวในระบบ'
                : `ไม่พบรายการเอกสารในหมวด "${categoryFilter}"`}
            </p>
            <p className="text-xs text-slate-500">
              {relevantDocs.length === 0
                ? 'เมื่อเจ้าหน้าที่ สบท. เพิ่มรายการเอกสารและไฟล์แนบในระบบหลังบ้าน รายการจะแสดงที่นี่ทันที'
                : 'ลองเลือกหมวดหมู่อื่น หรือเลือก “ทั้งหมด” เพื่อดูรายการทั้งหมด'}
            </p>
          </div>
        ) : (
          filteredDocs.map((doc) => {
          const isChecked = checkedDocIds.includes(doc.id);
          const driveLink = parseGoogleDriveLink(doc.driveUrl);

          return (
            <div
              key={doc.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-3.5 transition-colors ${
                isChecked ? 'bg-slate-50/70' : 'bg-white hover:bg-slate-50/40'
              }`}
            >
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  aria-label={`ติ๊กเอกสาร ${doc.title}`}
                  onClick={() => onToggleDoc(doc.id)}
                  className="min-h-[44px] min-w-[44px] -m-1.5 flex items-center justify-center shrink-0"
                >
                  <span
                    className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${
                      isChecked
                        ? 'bg-[#2878c2] border-[#2878c2] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <Check className="w-4 h-4 stroke-[2.75]" />}
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-1">
                    <span className="font-medium text-[#2878c2]">{doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.copiesRequired}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleDoc(doc.id)}
                    className={`text-left text-sm sm:text-base font-medium leading-snug ${
                      isChecked ? 'text-slate-500 line-through' : 'text-slate-900'
                    }`}
                  >
                    {doc.title}
                  </button>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {doc.summary}
                  </p>

                  {/* Inline Google Drive Preview & Download Actions when attached */}
                  {driveLink && (
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#eff6fc] hover:bg-[#dbeafa] text-[#194f82] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#2878c2]" />
                        <span>พรีวิวไฟล์{doc.driveLabel ? ` · ${doc.driveLabel}` : ''}</span>
                      </button>

                      <a
                        href={driveLink.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ดาวน์โหลด</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveDoc(doc)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#eff6fc] hover:border-[#2878c2]/30 text-xs sm:text-sm font-medium text-[#194f82] whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 transition-colors self-start sm:self-center"
              >
                <Info className="w-4 h-4 text-[#2878c2]" />
                <span>วิธีเตรียม</span>
              </button>
            </div>
          );
          })
        )}
      </div>

      {/* Document Preparation Detail Modal */}
      {activeDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveDoc(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#2878c2]">
                  {activeDoc.category} · {activeDoc.copiesRequired}
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-slate-900 mt-1 leading-snug">
                  {activeDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="ปิดรายละเอียด"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              {activeDocDriveInfo && (
                <div className="rounded-xl bg-[#eff6fc] border border-[#2878c2]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#164675]">
                    <div className="font-semibold">มีไฟล์ตัวอย่าง/แบบฟอร์มแนบ</div>
                    <div className="mt-0.5">
                      {activeDoc.driveLabel || 'เอกสารแนบจาก Google Drive'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const doc = activeDoc;
                        setActiveDoc(null);
                        setPreviewDoc(doc);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#2878c2] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>พรีวิว</span>
                    </button>
                    <a
                      href={activeDocDriveInfo.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>ดาวน์โหลด</span>
                    </a>
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-semibold text-slate-900 flex items-center gap-2 mb-2.5">
                  <FileText className="w-4 h-4 text-[#2878c2]" />
                  <span>ขั้นตอนและตัวอย่างการจัดเตรียม</span>
                </h4>
                <ol className="space-y-2.5 text-slate-700 leading-relaxed list-decimal list-inside">
                  {activeDoc.preparationSteps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                <div className="text-xs font-semibold text-slate-900 mb-1">
                  คำแนะนำเพิ่มเติม
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {activeDoc.sampleNote}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-amber-900 mb-0.5">
                    ข้อผิดพลาดที่พบบ่อย (ควรระวัง)
                  </div>
                  <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
                    {activeDoc.commonMistake}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onToggleDoc(activeDoc.id);
                  setActiveDoc(null);
                }}
                className={`flex-1 min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                  checkedDocIds.includes(activeDoc.id)
                    ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                    : 'bg-[#2878c2] text-white hover:bg-[#1f63a3]'
                }`}
              >
                {checkedDocIds.includes(activeDoc.id)
                  ? 'ยกเลิกเครื่องหมายเตรียมแล้ว'
                  : 'ทำเครื่องหมายว่าเตรียมเรียบร้อย'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Embedded Google Drive / PDF Preview & Download Modal */}
      {previewDoc && previewDriveInfo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full sm:max-w-4xl h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#2878c2]">
                  พรีวิวเอกสารแนบ {previewDriveInfo.isGoogleDrive ? '(Google Drive)' : ''}
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                  {previewDoc.driveLabel || previewDoc.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDriveInfo.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>ดาวน์โหลดไฟล์</span>
                </a>
                <a
                  href={previewDriveInfo.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="เปิดในแท็บใหม่"
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="ปิดพรีวิว"
                  className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 relative">
              <iframe
                title={`พรีวิว ${previewDoc.title}`}
                src={previewDriveInfo.previewUrl}
                className="w-full h-full border-0 bg-white"
                allow="autoplay"
              />
            </div>

            <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
              <span>
                หากพรีวิวไม่แสดงบนมือถือบางรุ่น สามารถกดปุ่ม “ดาวน์โหลดไฟล์” หรือเปิดในแท็บใหม่ได้ทันที
              </span>
              <a
                href={previewDriveInfo.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2878c2] font-semibold hover:underline"
              >
                เปิดลิงก์ต้นฉบับ
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
