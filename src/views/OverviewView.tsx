import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import type {
  Chapter,
  ChapterProgressEntry,
  ExamEntry,
  FourthSubjectChoice,
  StudySessionEntry,
  SyllabusData,
  TopicProgressEntry,
} from '../types/syllabus';
import {
  computeExamCountdown,
  computeProgressMetrics,
  flattenSyllabus,
  getChapterStatus,
  getExamScopedItems,
  isSubjectFourthBadge,
} from '../utils/progress';

interface OverviewViewProps {
  syllabus: SyllabusData;
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
  exams: ExamEntry[];
  activeExamId: string;
  fourthSubject: FourthSubjectChoice;
  studySessions: StudySessionEntry[];
  onSelectExam: (examId: string) => void;
  onOpenExamModal: (exam?: ExamEntry) => void;
  onToggleWholeChapter: (chapter: Chapter) => void;
  onNavigateToPaper: (subjectId: string, paperId: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  syllabus,
  chapterProgress,
  topicProgress,
  exams,
  activeExamId,
  fourthSubject,
  studySessions,
  onSelectExam,
  onOpenExamModal,
  onToggleWholeChapter,
  onNavigateToPaper,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const allItems = flattenSyllabus(syllabus);
  const overallMetrics = computeProgressMetrics(
    allItems,
    chapterProgress,
    topicProgress
  );

  const activeExam =
    exams.find((e) => e.id === activeExamId) ?? exams[0] ?? undefined;
  const scopedItems = getExamScopedItems(activeExam, allItems);
  const countdown = computeExamCountdown(
    activeExam,
    scopedItems,
    chapterProgress,
    topicProgress,
    nowMs
  );

  const nextChapters = allItems
    .filter(
      (item) =>
        getChapterStatus(item.chapter, chapterProgress, topicProgress)
          .status !== 'completed'
    )
    .slice(0, 4);

  const totalStudyMinutes = Math.round(
    studySessions.reduce((acc, s) => acc + s.durationSec, 0) / 60
  );

  return (
    <div className="space-y-8">
      {/* Editorial Hero Header */}
      <section className="border-b border-[var(--border-hairline)] pb-6 pt-2">
        <p className="text-xs text-[var(--text-muted)] tracking-wide">
          Bangladesh NCTB · Academic Ledger
        </p>
        <h1 className="mt-2 font-bn-serif text-2xl sm:text-4xl font-normal leading-tight text-[var(--text-main)] text-balance">
          উচ্চমাধ্যমিক একাডেমিক সিলেবাস ২০২৬–২০২৭
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
          Science Stream • HSC 2028 Batch — অধ্যায় ও টপিকভিত্তিক পূর্ণাঙ্গ পাঠ্যসূচি, Exam Countdown ও Study Ledger
        </p>
      </section>

      {/* Active Exam Countdown & Scope Ledger */}
      <section aria-labelledby="exam-countdown-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {exams.map((exam) => {
              const isSelected = activeExam?.id === exam.id;
              return (
                <button
                  key={exam.id}
                  type="button"
                  onClick={() => onSelectExam(exam.id)}
                  className={`h-9 rounded-[6px] border px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {exam.title}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onOpenExamModal()}
              className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.25} />
              <span>New Exam</span>
            </button>
          </div>

          {activeExam && (
            <button
              type="button"
              onClick={() => onOpenExamModal(activeExam)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.25} />
              <span>Edit Exam Scope</span>
            </button>
          )}
        </div>

        {/* Countdown Swiss Ledger Card */}
        <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <h2 id="exam-countdown-heading" className="font-medium text-[var(--text-main)]">
                  Exam Countdown
                </h2>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num tabular-nums">
                  {activeExam?.date || 'No date set'}
                </span>
              </div>

              {countdown.isPast ? (
                <p className="font-display text-3xl sm:text-4xl font-light text-[var(--text-main)]">
                  Exam date reached
                </p>
              ) : (
                <div className="flex items-baseline gap-3 sm:gap-5">
                  <div>
                    <span className="font-mono-num text-3xl sm:text-4xl font-light text-[var(--text-main)] tabular-nums">
                      {String(countdown.days).padStart(2, '0')}
                    </span>
                    <span className="ml-1.5 text-xs text-[var(--text-muted)]">
                      দিন বাকি
                    </span>
                  </div>
                  <span className="text-[var(--border-hairline)]">:</span>
                  <div>
                    <span className="font-mono-num text-2xl sm:text-3xl font-light text-[var(--text-main)] tabular-nums">
                      {String(countdown.hours).padStart(2, '0')}
                    </span>
                    <span className="ml-1 text-xs text-[var(--text-muted)]">
                      hrs
                    </span>
                  </div>
                  <span className="text-[var(--border-hairline)]">:</span>
                  <div>
                    <span className="font-mono-num text-2xl sm:text-3xl font-light text-[var(--text-main)] tabular-nums">
                      {String(countdown.mins).padStart(2, '0')}
                    </span>
                    <span className="ml-1 text-xs text-[var(--text-muted)]">
                      mins
                    </span>
                  </div>
                </div>
              )}

              <p className="text-xs text-[var(--text-muted)]">
                {activeExam &&
                (activeExam.boundPaperIds.length > 0 ||
                  activeExam.boundChapterIds.length > 0)
                  ? `Scoped to ${countdown.totalChapters} bound chapters for ${activeExam.title}`
                  : `Full Science syllabus scope (${countdown.totalChapters} chapters)`}
              </p>
            </div>

            {/* Scoped Progress + Pace */}
            <div className="lg:col-span-6 grid grid-cols-3 gap-3 sm:gap-4 border-t border-[var(--border-hairline)] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <div>
                <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">Exam Scope</p>
                <p className="mt-1 font-mono-num text-xl sm:text-2xl font-light text-[var(--accent-ink)] tabular-nums">
                  {countdown.pct}%
                </p>
                <p className="mt-0.5 font-mono-num text-[11px] sm:text-xs text-[var(--text-muted)] tabular-nums">
                  {countdown.completedChapters}/{countdown.totalChapters} ch
                </p>
              </div>

              <div>
                <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">Pace Needed</p>
                <p className="mt-1 font-mono-num text-xl sm:text-2xl font-light text-[var(--text-main)] tabular-nums">
                  {countdown.chaptersPerDayNeeded}
                </p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-muted)]">
                  ch / day
                </p>
              </div>

              <div>
                <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">Study Logged</p>
                <p className="mt-1 font-mono-num text-xl sm:text-2xl font-light text-[var(--text-main)] tabular-nums">
                  {totalStudyMinutes}
                </p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-muted)]">
                  total mins
                </p>
              </div>
            </div>
          </div>

          {/* Hairline Progress Bar */}
          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-elevated)]">
            <div
              className="h-full bg-[var(--accent-solid)] transition-all duration-300"
              style={{ width: `${countdown.pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Overall Syllabus + Subject/Paper Matrix */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-[var(--text-main)]">
            Subject &amp; Paper Ledger
          </h2>
          <p className="font-mono-num text-xs text-[var(--text-muted)] tabular-nums">
            Overall: {overallMetrics.completedChapters}/{overallMetrics.totalChapters} chapters ({overallMetrics.chapterPct}%) · {overallMetrics.completedTopics}/{overallMetrics.totalTopics} topics
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {syllabus.subjects.map((subject) => {
            const isFourth = isSubjectFourthBadge(subject.id, fourthSubject);
            return subject.papers.map((paper) => {
              const paperItems = paper.chapters.map((chapter) => ({
                subject,
                paper,
                chapter,
              }));
              const pm = computeProgressMetrics(
                paperItems,
                chapterProgress,
                topicProgress
              );

              return (
                <div
                  key={paper.id}
                  className="flex flex-col justify-between rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 sm:p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[var(--text-muted)]">
                          Code {paper.code || subject.code}
                          {isFourth ? ' · 4th Subject' : ''}
                        </p>
                        <h3 className="mt-0.5 text-base font-normal text-[var(--text-main)]">
                          {paper.titleBn || paper.title}
                        </h3>
                        {paper.titleBn && (
                          <p className="text-xs text-[var(--text-muted)]">
                            {paper.title}
                          </p>
                        )}
                      </div>

                      <span className="font-mono-num text-xl font-light text-[var(--accent-ink)] tabular-nums">
                        {pm.chapterPct}%
                      </span>
                    </div>

                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-elevated)]">
                      <div
                        className="h-full bg-[var(--accent-solid)] transition-all duration-300"
                        style={{ width: `${pm.chapterPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-hairline)]">
                    <span className="font-mono-num text-xs text-[var(--text-muted)] tabular-nums">
                      {pm.completedChapters}/{pm.totalChapters} অধ্যায় · {pm.completedTopics}/{pm.totalTopics} topics
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateToPaper(subject.id, paper.id)}
                      className="inline-flex h-9 items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <span>Open Syllabus</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.25} />
                    </button>
                  </div>
                </div>
              );
            });
          })}
        </div>
      </section>

      {/* Quick Next Chapters (1-tap completion right from Overview) */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-[var(--text-main)]">
            Up Next · Quick Check-off
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            বাম পাশের ঘরে ট্যাপ করে সরাসরি অধ্যায় সম্পন্ন করুন
          </span>
        </div>

        {nextChapters.length === 0 ? (
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 text-sm text-[var(--text-muted)]">
            অভিনন্দন! সব অধ্যায় সম্পন্ন হয়েছে। আপনি Timeline থেকে অগ্রগতি দেখতে পারেন।
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            {nextChapters.map(({ subject, paper, chapter }) => {
              const st = getChapterStatus(
                chapter,
                chapterProgress,
                topicProgress
              );
              const isPartial = st.status === 'partial';
              const display = chapter.titleBn || chapter.title;
              return (
                <div
                  key={chapter.id}
                  className="flex items-center justify-between gap-3 px-2 py-2 sm:px-4"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleWholeChapter(chapter)}
                      aria-label={`Mark ${display} completed`}
                      className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[6px] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    >
                      <span
                        className={`flex h-[20px] w-[20px] items-center justify-center rounded-[5px] border ${
                          isPartial
                            ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        {isPartial ? (
                          <Minus className="h-3 w-3" strokeWidth={1.75} />
                        ) : (
                          <Check className="h-3 w-3 opacity-0" strokeWidth={1.75} />
                        )}
                      </span>
                    </button>

                    <div className="min-w-0">
                      <p className="truncate text-sm text-[var(--text-main)]">
                        <span className="font-mono-num text-xs text-[var(--text-muted)] mr-1.5">
                          {String(chapter.number).padStart(2, '0')}
                        </span>{' '}
                        {display}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {paper.shortLabelBn ||
                          (paper.isSinglePaper
                            ? subject.nameBn || subject.name
                            : `${subject.name} ${
                                paper.paperNumber === 1 ? '১ম পত্র' : '২য় পত্র'
                              }`)}{' '}
                        ·{' '}
                        <span className="font-mono-num tabular-nums">
                          {st.completedTopics}/{st.totalTopics} topics
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateToPaper(subject.id, paper.id)}
                    className="h-9 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Topics
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
