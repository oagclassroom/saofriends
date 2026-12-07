import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Download,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { PRE_POST_TEST_QUESTIONS, QUEST_STAGES } from '../../data/mockData';
import { computeMeanAndSd, exportAnalyticsToCsv } from '../../services/dataService';
import { AnalyticsRecord } from '../../types/sao';
import { BulkActionBar } from './BulkActionBar';

interface AdminAnalyticsTabProps {
  records: AnalyticsRecord[];
  onBulkDeleteAnalytics: (ids: string[]) => Promise<void> | void;
  onClearAllAnalytics: () => Promise<void> | void;
}

export const AdminAnalyticsTab: React.FC<AdminAnalyticsTabProps> = ({
  records,
  onBulkDeleteAnalytics,
  onClearAllAnalytics,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(records.map((r) => r.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [records]);

  const allSelected = records.length > 0 && selectedIds.length === records.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : records.map((r) => r.id));
  };
  const stats = useMemo(() => {
    const totalLearners = records.length;

    const preScores = records
      .map((r) => r.preTestScore)
      .filter((v): v is number => v !== null);
    const postScores = records
      .map((r) => r.postTestScore)
      .filter((v): v is number => v !== null);
    const gains = records
      .filter((r) => r.preTestScore !== null && r.postTestScore !== null)
      .map((r) => (r.postTestScore || 0) - (r.preTestScore || 0));
    const satRatings = records
      .map((r) => r.satisfactionRating)
      .filter((v): v is number => v !== null);

    const preStat = computeMeanAndSd(preScores);
    const postStat = computeMeanAndSd(postScores);
    const gainStat = computeMeanAndSd(gains);
    const satStat = computeMeanAndSd(satRatings);

    const maxQuestions = records[0]?.totalQuestions || PRE_POST_TEST_QUESTIONS.length;

    const computeGroup = (label: string, subset: AnalyticsRecord[]) => {
      const preSub = subset
        .map((r) => r.preTestScore)
        .filter((v): v is number => v !== null);
      const postSub = subset
        .map((r) => r.postTestScore)
        .filter((v): v is number => v !== null);
      const preG = computeMeanAndSd(preSub);
      const postG = computeMeanAndSd(postSub);
      return {
        label,
        count: subset.length,
        preAvg: preG.mean,
        preSd: preG.sd,
        postAvg: postG.mean,
        postSd: postG.sd,
        prePct: Math.round((preG.mean / maxQuestions) * 100),
        postPct: Math.round((postG.mean / maxQuestions) * 100),
      };
    };

    const comparisonGroups = [
      computeGroup('ภาพรวมทุกกลุ่ม', records),
      computeGroup(
        'ข้าราชการบรรจุใหม่',
        records.filter((r) => r.personnelType === 'civil_servant')
      ),
      computeGroup(
        'ลูกจ้างใหม่ สตง.',
        records.filter((r) => r.personnelType === 'employee')
      ),
    ];

    const stagePassRates = QUEST_STAGES.map((stage) => {
      const passed = records.filter((r) =>
        r.completedStageIds.includes(stage.id)
      ).length;
      const pct = totalLearners ? Math.round((passed / totalLearners) * 100) : 0;
      return {
        id: stage.id,
        stageNumber: stage.stageNumber,
        title: stage.title,
        passed,
        pct,
      };
    });

    const avgStagePassPct = stagePassRates.length
      ? Math.round(
          stagePassRates.reduce((s, item) => s + item.pct, 0) / stagePassRates.length
        )
      : 0;

    const starDistribution = [5, 4, 3, 2, 1].map((star) => {
      const count = satRatings.filter((v) => v === star).length;
      const pct = satRatings.length ? Math.round((count / satRatings.length) * 100) : 0;
      return { star, count, pct };
    });

    return {
      totalLearners,
      maxQuestions,
      preStat,
      postStat,
      gainStat,
      satStat,
      ratedCount: satRatings.length,
      avgStagePassPct,
      comparisonGroups,
      stagePassRates,
      starDistribution,
    };
  }, [records]);

  const handleExportCsv = () => {
    const csvContent = exportAnalyticsToCsv(records);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `sao-friends-learning-analytics-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & CSV Export Action */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            สถิติการเรียนรู้และข้อมูลวิชาการ (Research & Analytics)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            คำนวณค่าเฉลี่ย (Mean) และส่วนเบี่ยงเบนมาตรฐาน (S.D.) แบบไม่ระบุตัวตน พร้อมส่งออกไฟล์ CSV (UTF-8) สำหรับประกอบผลงานระดับชำนาญการพิเศษ
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV (UTF-8)</span>
        </button>
      </section>

      {/* 4-Column Academic KPI Strip (with Mean & S.D.) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>กลุ่มตัวอย่างผู้เรียน (N)</span>
            <Users className="w-4 h-4 text-[#2878c2]" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.totalLearners} <span className="text-sm font-normal text-slate-500">คน</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">ข้อมูลไม่ระบุตัวตน (PDPA-Safe)</div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ค่าเฉลี่ย Pre → Post (Mean ± S.D.)</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.preStat.mean.toFixed(2)} →{' '}
            <span className="text-[#2878c2]">{stats.postStat.mean.toFixed(2)}</span>
          </div>
          <div className="text-xs text-emerald-700 font-medium mt-1 tabular-nums">
            เพิ่มขึ้น +{stats.gainStat.mean.toFixed(2)} (S.D. {stats.gainStat.sd.toFixed(2)})
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>อัตราผ่านภารกิจ {QUEST_STAGES.length} ด่านเฉลี่ย</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.avgStagePassPct}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            เฉลี่ยรวมทั้ง {QUEST_STAGES.length} ด่านปฐมนิเทศ
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ความพึงพอใจเฉลี่ย (เต็ม 5.00)</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.satStat.mean.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            S.D. = {stats.satStat.sd.toFixed(2)} (n = {stats.ratedCount})
          </div>
        </div>
      </section>

      {/* Visual Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#2878c2]" />
                <span>กราฟเปรียบเทียบคะแนนเฉลี่ย Pre-test vs Post-test</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                คะแนนเต็ม {stats.maxQuestions} คะแนน พร้อมค่าเบี่ยงเบนมาตรฐาน (S.D.) รายกลุ่ม
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs shrink-0">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-xs bg-slate-300" />
                Pre-test
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                <span className="w-3 h-3 rounded-xs bg-[#2878c2]" />
                Post-test
              </span>
            </div>
          </div>

          <div className="space-y-5">
            {stats.comparisonGroups.map((group) => (
              <div key={group.label} className="space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-800">
                    {group.label}{' '}
                    <span className="text-xs text-slate-400 font-normal tabular-nums">
                      (n={group.count})
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                    +{(group.postAvg - group.preAvg).toFixed(2)} คะแนน
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="w-16 text-xs text-slate-500 shrink-0">Pre-test</span>
                  <div className="flex-1 h-4 bg-slate-100 rounded-md overflow-hidden">
                    <div
                      className="h-full bg-slate-400 rounded-md transition-all duration-300"
                      style={{ width: `${group.prePct}%` }}
                    />
                  </div>
                  <span className="w-28 text-right text-xs font-mono text-slate-600 tabular-nums shrink-0">
                    {group.preAvg.toFixed(2)} (±{group.preSd.toFixed(2)})
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="w-16 text-xs font-medium text-[#194f82] shrink-0">
                    Post-test
                  </span>
                  <div className="flex-1 h-4 bg-[#eff6fc] rounded-md overflow-hidden">
                    <div
                      className="h-full bg-[#2878c2] rounded-md transition-all duration-300"
                      style={{ width: `${group.postPct}%` }}
                    />
                  </div>
                  <span className="w-28 text-right text-xs font-mono font-semibold text-[#194f82] tabular-nums shrink-0">
                    {group.postAvg.toFixed(2)} (±{group.postSd.toFixed(2)})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-6">
          <div className="space-y-3.5">
            <h3 className="text-base font-semibold text-slate-900">
              อัตราการผ่านภารกิจรายด่าน
            </h3>
            {stats.stagePassRates.map((stage) => (
              <div key={stage.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 truncate">
                    บทที่ {stage.stageNumber}: {stage.title}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                    {stage.passed}/{stats.totalLearners} ({stage.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-300"
                    style={{ width: `${stage.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-slate-100 space-y-2.5">
            <h4 className="text-sm font-semibold text-slate-900">
              การกระจายคะแนนความพึงพอใจ (1–5 ดาว)
            </h4>
            {stats.starDistribution.map((row) => (
              <div key={row.star} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-medium text-slate-700 tabular-nums shrink-0">
                  {row.star} ดาว
                </span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2878c2] rounded-full"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-14 text-right font-mono text-slate-500 tabular-nums shrink-0">
                  {row.count} ({row.pct}%)
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Anonymized Data Table Preview */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            ข้อมูลสถิติรายบุคคล (ไม่ระบุตัวตน · {records.length} รายการ)
          </h3>
          <span className="text-xs text-slate-500">พร้อมส่งออกไฟล์ CSV</span>
        </div>

        <BulkActionBar
          entityLabel="ข้อมูลสถิติ"
          totalCount={records.length}
          selectedCount={selectedIds.length}
          allSelected={allSelected}
          onToggleSelectAll={toggleSelectAll}
          onClearSelection={() => setSelectedIds([])}
          onConfirmDeleteSelected={() => onBulkDeleteAnalytics(selectedIds)}
          onConfirmClearAll={onClearAllAnalytics}
        />

        <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    disabled={records.length === 0}
                    aria-label="เลือกข้อมูลสถิติทั้งหมด"
                    className="w-4 h-4 rounded accent-[#2878c2] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">รหัสอ้างอิง (Anonymous)</th>
                <th className="py-3 px-4">ประเภทบุคลากร</th>
                <th className="py-3 px-4 text-right">Pre-test</th>
                <th className="py-3 px-4 text-right">Post-test</th>
                <th className="py-3 px-4 text-right">ผ่านด่าน</th>
                <th className="py-3 px-4 text-right">เอกสาร</th>
                <th className="py-3 px-4 text-right">ความพึงพอใจ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 px-4 text-center text-sm text-slate-500">
                    ยังไม่มีข้อมูลสถิติการเรียนรู้ เมื่อผู้บรรจุใหม่เริ่มทำแบบทดสอบหรือภารกิจ ข้อมูลแบบไม่ระบุตัวตนจะบันทึกที่นี่อัตโนมัติ
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const checked = selectedIds.includes(r.id);
                  return (
                    <tr
                      key={r.id}
                      className={checked ? 'bg-[#eff6fc]/45' : 'hover:bg-slate-50/60'}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(r.id)}
                          aria-label={`เลือกสถิติ ${r.anonymousId}`}
                          className="w-4 h-4 rounded accent-[#2878c2] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-800">
                        {r.anonymousId}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {r.personnelType === 'civil_servant'
                          ? 'ข้าราชการบรรจุใหม่'
                          : 'ลูกจ้างใหม่'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {r.preTestScore !== null ? `${r.preTestScore}/${r.totalQuestions}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#194f82]">
                        {r.postTestScore !== null ? `${r.postTestScore}/${r.totalQuestions}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {r.completedStageIds.length}/{QUEST_STAGES.length}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {r.docsCompletionPct}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-700 font-semibold">
                        {r.satisfactionRating !== null ? `${r.satisfactionRating} ★` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
