import React, { useEffect, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileText,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { parseGoogleDriveLink } from '../../services/dataService';
import { DocumentItem, PersonnelType } from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminDocumentsTabProps {
  documents: DocumentItem[];
  onSaveDocument: (doc: DocumentItem) => void;
  onDeleteDocument: (docId: string) => void;
  onBulkDeleteDocuments: (ids: string[]) => Promise<void> | void;
  onClearAllDocuments: () => Promise<void> | void;
}

export const AdminDocumentsTab: React.FC<AdminDocumentsTabProps> = ({
  documents,
  onSaveDocument,
  onDeleteDocument,
  onBulkDeleteDocuments,
  onClearAllDocuments,
}) => {
  const [editing, setEditing] = useState<DocumentItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DocumentItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(documents.map((d) => d.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [documents]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentItem['category']>('รายงานตัว');
  const [copiesRequired, setCopiesRequired] = useState('1 ชุด');
  const [applicableTo, setApplicableTo] = useState<'all' | PersonnelType>('all');
  const [summary, setSummary] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [sampleNote, setSampleNote] = useState('');
  const [commonMistake, setCommonMistake] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [driveLabel, setDriveLabel] = useState('');

  const openCreate = () => {
    setEditing(null);
    setIsCreating(true);
    setTitle('');
    setCategory('รายงานตัว');
    setCopiesRequired('1 ชุด');
    setApplicableTo('all');
    setSummary('');
    setStepsText('');
    setSampleNote('');
    setCommonMistake('');
    setDriveUrl('');
    setDriveLabel('');
  };

  const openEdit = (doc: DocumentItem) => {
    setEditing(doc);
    setIsCreating(false);
    setTitle(doc.title);
    setCategory(doc.category);
    setCopiesRequired(doc.copiesRequired);
    setApplicableTo(doc.applicableTo);
    setSummary(doc.summary);
    setStepsText(doc.preparationSteps.join('\n'));
    setSampleNote(doc.sampleNote);
    setCommonMistake(doc.commonMistake);
    setDriveUrl(doc.driveUrl || '');
    setDriveLabel(doc.driveLabel || '');
  };

  const closeModal = () => {
    setEditing(null);
    setIsCreating(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const steps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const nextDoc: DocumentItem = {
      id: editing ? editing.id : `doc-${Date.now()}`,
      title: title.trim(),
      category,
      copiesRequired: copiesRequired.trim() || '1 ชุด',
      applicableTo,
      summary: summary.trim(),
      preparationSteps: steps.length > 0 ? steps : ['จัดเตรียมเอกสารฉบับจริงพร้อมสำเนาให้ครบถ้วน'],
      sampleNote: sampleNote.trim() || 'เซ็นรับรองสำเนาถูกต้องด้วยปากกาสีน้ำเงิน',
      commonMistake: commonMistake.trim() || 'ตรวจสอบความชัดเจนของเอกสารก่อนยื่น',
      driveUrl: driveUrl.trim() || undefined,
      driveLabel: driveLabel.trim() || undefined,
    };

    onSaveDocument(nextDoc);
    closeModal();
  };

  const parsedDraftDrive = parseGoogleDriveLink(driveUrl);
  const previewDriveInfo = previewDoc ? parseGoogleDriveLink(previewDoc.driveUrl) : null;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            จัดการรายการเอกสารรายงานตัว & แนบลิงก์ Google Drive
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            เพิ่ม/แก้ไขรายการเช็กลิสต์เอกสาร และวางลิงก์แชร์ Google Drive เพื่อให้ผู้บรรจุใหม่เปิดพรีวิวและดาวน์โหลดแบบฟอร์มได้ทันที
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มรายการเอกสาร</span>
        </button>
      </section>

      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            รายการเอกสารทั้งหมด ({documents.length} รายการ)
          </h3>
        </div>

        <BulkActionBar
          entityLabel="เอกสาร"
          totalCount={documents.length}
          selectedCount={selectedIds.length}
          allSelected={documents.length > 0 && selectedIds.length === documents.length}
          onToggleSelectAll={() =>
            setSelectedIds((prev) =>
              prev.length === documents.length ? [] : documents.map((d) => d.id)
            )
          }
          onClearSelection={() => setSelectedIds([])}
          onConfirmDeleteSelected={() => onBulkDeleteDocuments(selectedIds)}
          onConfirmClearAll={() => onClearAllDocuments()}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-4 pr-1 w-10">
                  <span className="sr-only">เลือก</span>
                </th>
                <th className="py-3 px-4">ชื่อรายการเอกสาร</th>
                <th className="py-3 px-4 w-32">หมวดหมู่</th>
                <th className="py-3 px-4 w-56">ไฟล์แนบ Google Drive</th>
                <th className="py-3 px-4 text-right w-36">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-sm text-slate-500">
                    ยังไม่มีรายการเอกสารในระบบ กดปุ่ม “เพิ่มรายการเอกสาร” ด้านบนเพื่อเริ่มต้น
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const drive = parseGoogleDriveLink(doc.driveUrl);
                  const isSelected = selectedIds.includes(doc.id);
                  return (
                    <tr
                      key={doc.id}
                      className={isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50/60'}
                    >
                      <td className="py-3.5 pl-4 pr-1 w-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(doc.id)
                                ? prev.filter((id) => id !== doc.id)
                                : [...prev, doc.id]
                            )
                          }
                          aria-label={`เลือกเอกสาร ${doc.title}`}
                          className="w-4 h-4 rounded accent-emerald-700 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{doc.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {doc.copiesRequired} ·{' '}
                          {doc.applicableTo === 'all'
                            ? 'ทุกประเภทบุคลากร'
                            : doc.applicableTo === 'civil_servant'
                              ? 'เฉพาะข้าราชการ'
                              : 'เฉพาะลูกจ้าง'}
                        </div>
                      </td>

                    <td className="py-3.5 px-4 text-xs font-medium text-[#194f82]">
                      {doc.category}
                    </td>

                    <td className="py-3.5 px-4">
                      {drive ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#eff6fc] hover:bg-[#dbeafa] text-[#194f82] text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>พรีวิว</span>
                          </button>
                          <a
                            href={drive.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-600" />
                            <span>โหลด</span>
                          </a>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">ยังไม่ได้แนบลิงก์</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(doc)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(doc)}
                          aria-label="ลบเอกสาร"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Document Modal */}
      {(isCreating || editing) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#2878c2]" />
                <span>{editing ? 'แก้ไขรายการเอกสาร' : 'เพิ่มรายการเอกสารใหม่'}</span>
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
                  ชื่อรายการเอกสาร
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น แบบฟอร์มประวัติบุคคล (ก.พ.7)"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    หมวดหมู่
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as DocumentItem['category'])
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="รายงานตัว">รายงานตัว</option>
                    <option value="ตรวจประวัติ">ตรวจประวัติ</option>
                    <option value="สิทธิสวัสดิการ">สิทธิสวัสดิการ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    จำนวนชุดที่ต้องใช้
                  </label>
                  <input
                    type="text"
                    value={copiesRequired}
                    onChange={(e) => setCopiesRequired(e.target.value)}
                    placeholder="เช่น 2 ชุด (พร้อมฉบับจริง)"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    กลุ่มบุคลากร
                  </label>
                  <select
                    value={applicableTo}
                    onChange={(e) =>
                      setApplicableTo(e.target.value as 'all' | PersonnelType)
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="all">ทุกประเภท</option>
                    <option value="civil_servant">เฉพาะข้าราชการ</option>
                    <option value="employee">เฉพาะลูกจ้าง</option>
                  </select>
                </div>
              </div>

              {/* Google Drive Link Section */}
              <div className="rounded-xl bg-[#eff6fc] border border-[#2878c2]/25 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#164675]">
                  <Link2 className="w-4 h-4 text-[#2878c2]" />
                  <span>แนบลิงก์ Google Drive (ระบบสร้างปุ่มพรีวิว + ดาวน์โหลดให้อัตโนมัติ)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="url"
                      value={driveUrl}
                      onChange={(e) => setDriveUrl(e.target.value)}
                      placeholder="วางลิงก์แชร์ Google Drive เช่น https://drive.google.com/file/d/xxxx/view?usp=sharing"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={driveLabel}
                      onChange={(e) => setDriveLabel(e.target.value)}
                      placeholder="ชื่อปุ่มเอกสาร เช่น แบบฟอร์มใบรับรองแพทย์ สตง. (PDF)"
                      className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                </div>
                {parsedDraftDrive && (
                  <p className="text-[11px] text-emerald-800 font-medium">
                    {parsedDraftDrive.isGoogleDrive
                      ? 'ตรวจพบลิงก์ Google Drive ถูกต้อง — พร้อมสร้างโหมดพรีวิวและดาวน์โหลดอัตโนมัติ (อย่าลืมตั้งสิทธิ์ไฟล์ใน Drive เป็น “ทุกคนที่มีลิงก์สามารถดูได้”)'
                      : 'ตรวจพบลิงก์ไฟล์ภายนอก — พร้อมแสดงปุ่มพรีวิวและดาวน์โหลด'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  คำอธิบายสั้นๆ
                </label>
                <input
                  type="text"
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ขั้นตอนการเตรียมเอกสาร (แยกบรรทัดละ 1 ข้อ)
                </label>
                <textarea
                  rows={3}
                  value={stepsText}
                  onChange={(e) => setStepsText(e.target.value)}
                  placeholder={'ถ่ายสำเนาหน้าบัตรประชาชนให้ชัดเจน\nเซ็นรับรองสำเนาถูกต้องด้วยปากกาน้ำเงิน'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    คำแนะนำเพิ่มเติม
                  </label>
                  <input
                    type="text"
                    value={sampleNote}
                    onChange={(e) => setSampleNote(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ข้อผิดพลาดที่พบบ่อย
                  </label>
                  <input
                    type="text"
                    value={commonMistake}
                    onChange={(e) => setCommonMistake(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white font-semibold"
                >
                  บันทึกรายการเอกสาร
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal inside Admin */}
      {previewDoc && previewDriveInfo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-4xl h-[86vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#2878c2]">ทดสอบพรีวิวเอกสารแนบ</div>
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {previewDoc.driveLabel || previewDoc.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDriveInfo.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#2878c2] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ทดสอบดาวน์โหลด</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              title="พรีวิวเอกสาร"
              src={previewDriveInfo.previewUrl}
              className="flex-1 w-full border-0 bg-slate-50"
            />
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
            <h3 className="text-base font-semibold text-slate-900">ยืนยันการลบรายการเอกสาร?</h3>
            <p className="text-sm text-slate-600">
              ต้องการลบ <strong>{pendingDelete.title}</strong> ออกจากเช็กลิสต์ใช่หรือไม่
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
                  onDeleteDocument(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
