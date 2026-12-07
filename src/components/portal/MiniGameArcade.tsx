import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Gamepad2,
  RotateCcw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import { MINIGAME_DOC_CARDS, MINIGAME_WORKLIFE_CARDS } from '../../data/mockData';
import { PixelCharacter, StoryDialogueBar } from '../pixel/PixelArtEngine';

interface MiniGameArcadeProps {
  completedMiniGameIds: string[];
  onCompleteMiniGame: (gameId: string) => void;
}

type ActiveGameId = 'doc-sorter' | 'worklife-rules' | null;

export const MiniGameArcade: React.FC<MiniGameArcadeProps> = ({
  completedMiniGameIds,
  onCompleteMiniGame,
}) => {
  const [activeGame, setActiveGame] = useState<ActiveGameId>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    ruleRef?: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  const startGame = (gameId: ActiveGameId) => {
    setActiveGame(gameId);
    setCardIndex(0);
    setScore(0);
    setStreak(0);
    setFeedback(null);
    setFinished(false);
  };

  const totalCards =
    activeGame === 'doc-sorter'
      ? MINIGAME_DOC_CARDS.length
      : activeGame === 'worklife-rules'
        ? MINIGAME_WORKLIFE_CARDS.length
        : 0;

  const handleAnswerDoc = (choiceValid: boolean) => {
    if (feedback) return;
    const card = MINIGAME_DOC_CARDS[cardIndex];
    const correct = choiceValid === card.isValid;
    const nextScore = correct ? score + 1 : score;
    setScore(nextScore);
    setStreak(correct ? streak + 1 : 0);
    setFeedback({
      isCorrect: correct,
      message: card.explanation,
    });
  };

  const handleAnswerWorkRule = (choiceAllowed: boolean) => {
    if (feedback) return;
    const card = MINIGAME_WORKLIFE_CARDS[cardIndex];
    const correct = choiceAllowed === card.isAllowed;
    const nextScore = correct ? score + 1 : score;
    setScore(nextScore);
    setStreak(correct ? streak + 1 : 0);
    setFeedback({
      isCorrect: correct,
      message: card.explanation,
      ruleRef: card.ruleRef,
    });
  };

  const handleNextCard = () => {
    if (cardIndex + 1 >= totalCards) {
      setFinished(true);
      if (activeGame && score >= Math.ceil(totalCards * 0.6)) {
        onCompleteMiniGame(activeGame);
      }
    } else {
      setCardIndex((prev) => prev + 1);
      setFeedback(null);
    }
  };

  if (!activeGame) {
    const docDone = completedMiniGameIds.includes('doc-sorter');
    const worklifeDone = completedMiniGameIds.includes('worklife-rules');

    return (
      <div className="space-y-5">
        <StoryDialogueBar
          character="phum"
          speakerName="พี่ภูมิ (นกฮูกพี่เลี้ยงชาว สตง.)"
          speakerRole="ผู้ช่วยทบทวนความรู้"
          message="พักจากการอ่านระเบียบยาวๆ มาลองเล่นมินิเกมสั้นๆ กันครับ ไม่ยากไม่ง่ายเกินไป เล่นจบ 2 เกมรับโบนัส +150 XP พร้อมเหรียญตราเซียนมินิเกม สตง.!"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Game 1 */}
          <article className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#2878c2]">
                  มินิเกมที่ 1 · {MINIGAME_DOC_CARDS.length} ข้อ · +75 XP
                </span>
                {docDone ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    ผ่านแล้ว
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">ใช้เวลา 2 นาที</span>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-[#eff6fc] flex items-center justify-center shrink-0">
                  <PixelCharacter character="praewa" size={48} label="น้องแพร" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    คัดแยกแฟ้มวันรายงานตัว
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    ช่วยน้องแพรตรวจสอบเอกสาร {MINIGAME_DOC_CARDS.length} ชิ้น ว่าชิ้นไหน “ผ่านเกณฑ์” หรือ “ยังไม่ถูกต้อง”
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startGame('doc-sorter')}
              className={`min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                docDone
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  : 'bg-[#2878c2] hover:bg-[#1f63a3] text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>{docDone ? 'เล่นทบทวนอีกครั้ง' : 'เริ่มคัดแยกเอกสาร'}</span>
            </button>
          </article>

          {/* Game 2 */}
          <article className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-700">
                  มินิเกมที่ 2 · {MINIGAME_WORKLIFE_CARDS.length} สถานการณ์ · +75 XP
                </span>
                {worklifeDone ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    ผ่านแล้ว
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">ใช้เวลา 2 นาที</span>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center shrink-0">
                  <PixelCharacter character="phum" size={48} label="พี่ภูมิ" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    เช็กชัวร์สิทธิและระเบียบ สตง.
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    ทบทวน {MINIGAME_WORKLIFE_CARDS.length} สถานการณ์ใกล้ตัว เรื่องการลา สวัสดิการ ค่าเช่าบ้าน และระบบสารสนเทศ
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startGame('worklife-rules')}
              className={`min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                worklifeDone
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  : 'bg-[#2878c2] hover:bg-[#1f63a3] text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{worklifeDone ? 'เล่นทบทวนอีกครั้ง' : 'เริ่มทดสอบสิทธิและระเบียบ'}</span>
            </button>
          </article>
        </div>
      </div>
    );
  }

  // Finished Summary View
  if (finished) {
    const passed = score >= Math.ceil(totalCards * 0.6);
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 text-center space-y-5">
        <div className="w-20 h-20 rounded-3xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <PixelCharacter character={passed ? 'phum' : 'tonkla'} size={64} />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#2878c2]">
            {activeGame === 'doc-sorter'
              ? 'มินิเกม: คัดแยกแฟ้มวันรายงานตัว'
              : 'มินิเกม: เช็กชัวร์สิทธิและระเบียบ สตง.'}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            {passed ? 'ยอดเยี่ยมมาก! ผ่านด่านเรียบร้อย' : 'เกือบผ่านแล้ว ลองอีกครั้งนะครับ'}
          </h3>
          <p className="text-sm text-slate-600 tabular-nums">
            คุณตอบถูก <strong className="text-[#2878c2]">{score}</strong> จาก {totalCards} ข้อ (
            {Math.round((score / totalCards) * 100)}%)
          </p>
        </div>

        {passed && (
          <div className="max-w-md mx-auto rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-center gap-2 text-sm text-amber-900 font-medium">
            <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
            <span>บันทึกคะแนน +75 XP เรียบร้อยแล้ว</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => startGame(activeGame)}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>เล่นอีกครั้ง</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGame(null)}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold"
          >
            กลับไปหน้าเลือกมินิเกม
          </button>
        </div>
      </div>
    );
  }

  // Active Gameplay View
  const progressPct = Math.round(((cardIndex + (feedback ? 1 : 0)) / totalCards) * 100);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#2878c2]">
            {activeGame === 'doc-sorter'
              ? 'คัดแยกแฟ้มวันรายงานตัว'
              : 'เช็กชัวร์สิทธิและระเบียบ สตง.'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            ข้อที่ {cardIndex + 1} / {totalCards} · คะแนน {score} · ต่อเนื่อง {streak}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveGame(null)}
          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          ออกจากเกม
        </button>
      </div>

      <div className="h-1.5 w-full bg-slate-100">
        <div
          className="h-full bg-[#2878c2] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-5 sm:p-7 space-y-5">
        {activeGame === 'doc-sorter' ? (
          <>
            <div className="rounded-2xl bg-[#eff6fc] border border-[#2878c2]/20 p-5 sm:p-6 space-y-2">
              <div className="text-xs font-medium text-[#194f82]">
                เอกสารบนโต๊ะตรวจรับ สบท.
              </div>
              <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                {MINIGAME_DOC_CARDS[cardIndex].title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {MINIGAME_DOC_CARDS[cardIndex].detail}
              </p>
            </div>

            {!feedback ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleAnswerDoc(true)}
                  className="min-h-[54px] px-4 py-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <ThumbsUp className="w-5 h-5 text-emerald-600" />
                  <span>เอกสารถูกต้อง ใช้ได้</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerDoc(false)}
                  className="min-h-[54px] px-4 py-3 rounded-xl border-2 border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <ThumbsDown className="w-5 h-5 text-rose-600" />
                  <span>ยังไม่ถูกต้อง / ต้องแก้ไข</span>
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 sm:p-6 space-y-2">
              <div className="text-xs font-medium text-amber-800">
                สถานการณ์สิทธิและระเบียบการปฏิบัติงาน สตง.
              </div>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                {MINIGAME_WORKLIFE_CARDS[cardIndex].situation}
              </p>
            </div>

            {!feedback ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleAnswerWorkRule(true)}
                  className="min-h-[54px] px-4 py-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>ทำได้ / ถูกระเบียบ สตง.</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerWorkRule(false)}
                  className="min-h-[54px] px-4 py-3 rounded-xl border-2 border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <XCircle className="w-5 h-5 text-rose-600" />
                  <span>ยังทำไม่ได้ / ไม่ถูกระเบียบ</span>
                </button>
              </div>
            ) : null}
          </>
        )}

        {feedback && (
          <div
            className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
              feedback.isCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-start gap-3">
              {feedback.isCorrect ? (
                <Award className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <div className="font-semibold">
                  {feedback.isCorrect ? 'ตอบถูกต้องครับ!' : 'เกือบถูกแล้ว มาดูเหตุผลกันครับ'}
                </div>
                <p className="leading-relaxed">{feedback.message}</p>
                {feedback.ruleRef && (
                  <p className="text-xs opacity-80 pt-0.5">อ้างอิง: {feedback.ruleRef}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextCard}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2878c2] hover:bg-[#1f63a3] text-white text-sm font-semibold transition-colors"
              >
                {cardIndex + 1 >= totalCards ? 'ดูผลคะแนนสรุป' : 'ข้อถัดไป'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
