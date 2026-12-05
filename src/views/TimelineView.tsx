import React, { useMemo } from 'react';
import { CalendarCheck2, Clock, AlertCircle, BookOpen } from 'lucide-react';
import type {
  ChapterMetaEntry,
  ChapterProgressEntry,
  StudySessionEntry,
  SyllabusData,
  TopicProgressEntry,
} from '../types/syllabus';
import {
  computeProjectedFinish,
  flattenSyllabus,
  getChapterStatus,
} from '../utils/progress';

interface TimelineViewProps {
  syllabus: SyllabusData;
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
  chapterMeta: Record<string, ChapterMetaEntry>;
  studySessions: StudySessionEntry[];
  onGoToSyllabus: () => void;
}

function toDayKey(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  syllabus,
  chapterProgress,
  topicProgress,
  chapterMeta,
  studySessions,
  onGoToSyllabus,
}) => {
  const allItems = useMemo(() => flattenSyllabus(syllabus), [syllabus]);

  const completedEntries = useMemo(() => {
    const list: {
      id: string;
      title: string;
      subjectPaper: string;
      completedAt: number;
      completedDay: string;
      targetDate?: string;
      adherence: 'on_time' | 'late' | 'unscheduled';
    }[] = [];

    for (const { subject, paper, chapter } of allItems) {
      const st = getChapterStatus(chapter, chapterProgress, topicProgress);
      if (st.status === 'completed') {
        const ts = st.completedAt ?? Date.now();
        const completedDay = toDayKey(ts);
        const targetDate = chapterMeta[chapter.id]?.targetDate;
        let adherence: 'on_time' | 'late' | 'unscheduled' = 'unscheduled';
        if (targetDate) {
          adherence = completedDay <= targetDate ? 'on_time' : 'late';
        }
        list.push({
          id: chapter.id,
          title: chapter.titleBn || chapter.title,
          subjectPaper:
            paper.shortLabelBn ||
            (paper.isSinglePaper
              ? subject.nameBn || subject.name
              : `${subject.name} ${
                  paper.paperNumber === 1 ? '১ম পত্র' : '২য় পত্র'
                }`),
          completedAt: ts,
          completedDay,
          targetDate,
          adherence,
        });
      }
    }

    return list.sort((a, b) => b.completedAt - a.completedAt);
  }, [allItems, chapterProgress, topicProgress, chapterMeta]);

  const remainingChapters = Math.max(
    0,
    allItems.length - completedEntries.length
  );

  const projection = useMemo(
    () =>
      computeProjectedFinish(
        completedEntries.map((c) => c.completedAt),
        remainingChapters
      ),
    [completedEntries, remainingChapters]
  );

  // Build 12-week (84 days) activity consistency heatmap combining completed chapters + study sessions
  const heatmapDays = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of completedEntries) {
      counts[entry.completedDay] = (counts[entry.completedDay] ?? 0) + 2;
    }
    for (const t of Object.values(topicProgress)) {
      if (t?.completed && t.completedAt) {
        const k = toDayKey(t.completedAt);
        counts[k] = (counts[k] ?? 0) + 1;
      }
    }
    for (const s of studySessions) {
      const k = toDayKey(s.endedAt);
      counts[k] = (counts[k] ?? 0) + 1;
    }

    const days: { date: string; count: number }[] = [];
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = toDayKey(d.getTime());
      days.push({ date: key, count: counts[key] ?? 0 });
    }
    return days;
  }, [completedEntries, topicProgress, studySessions]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4">
        <h1 className="font-bn-serif text-xl sm:text-2xl font-normal text-[var(--text-main)]">
          Chapter Completion Timeline
        </h1>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          সম্পন্ন অধ্যায়ের সময়রেখা, Target বনাম Actual অবস্থা ও দৈনিক ধারাবাহিকতা
        </p>
      </div>

      {/* Pace & Projection Ledger Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Completed Chapters</p>
          <p className="mt-1 font-mono-num text-2xl font-light text-[var(--accent-ink)] tabular-nums">
            {completedEntries.length}
            <span className="text-sm text-[var(--text-muted)]">
              {' '}
              / {allItems.length}
            </span>
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Current Pace</p>
          <p className="mt-1 font-mono-num text-2xl font-light text-[var(--text-main)] tabular-nums">
            {projection.chaptersPerWeek}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            chapters / week
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Projected Finish</p>
          <p className="mt-1 font-mono-num text-xl font-light text-[var(--text-main)] tabular-nums">
            {remainingChapters === 0
              ? 'Completed'
              : projection.projectedDateStr ?? 'Start 1 chapter'}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {remainingChapters === 0
              ? 'All syllabus done'
              : `${remainingChapters} chapters left`}
          </p>
        </div>
      </div>

      {/* Daily Activity Heatmap (12 weeks) */}
      <section className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-medium text-[var(--text-main)]">
            12-Week Study Consistency
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            Topics, Chapters &amp; Study Sessions
          </span>
        </div>

        <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-21 md:grid-cols-28">
          {heatmapDays.map((day) => {
            let bgStyle: React.CSSProperties = {
              backgroundColor: 'var(--bg-elevated)',
            };
            if (day.count >= 4) {
              bgStyle = { backgroundColor: 'var(--accent-solid)' };
            } else if (day.count >= 1) {
              bgStyle = {
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-ink)',
              };
            }
            return (
              <div
                key={day.date}
                title={`${day.date}: ${day.count} activities`}
                style={bgStyle}
                className="aspect-square w-full rounded-[3px] border border-[var(--border-hairline)]"
              />
            );
          })}
        </div>
      </section>

      {/* Chronological Ledger */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--text-main)]">
          Completed Log
        </h2>

        {completedEntries.length === 0 ? (
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              এখনো কোনো অধ্যায় সম্পন্ন হয়নি।
            </p>
            <button
              type="button"
              onClick={onGoToSyllabus}
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--accent-solid)] px-4 text-xs font-medium text-[var(--accent-on-solid)] cursor-pointer"
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.25} />
              <span>Syllabus-এ যান</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            {completedEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm text-[var(--text-main)]">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {entry.subjectPaper} · Completed{' '}
                    <span className="font-mono-num tabular-nums">
                      {entry.completedDay}
                    </span>
                    {entry.targetDate && (
                      <>
                        {' '}
                        · Target{' '}
                        <span className="font-mono-num tabular-nums">
                          {entry.targetDate}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="shrink-0">
                  {entry.adherence === 'on_time' && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-success)]">
                      <CalendarCheck2 className="h-3.5 w-3.5" strokeWidth={1.25} />
                      <span>On Time</span>
                    </span>
                  )}
                  {entry.adherence === 'late' && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-warn)]">
                      <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.25} />
                      <span>Late</span>
                    </span>
                  )}
                  {entry.adherence === 'unscheduled' && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.25} />
                      <span>Completed</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
