import React, { useMemo } from 'react';
import { Check, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';
import type {
  StudySessionEntry,
  SyllabusData,
} from '../types/syllabus';
import type { PomodoroPhase, TimerMode } from '../hooks/useStudyTimer';
import { flattenSyllabus, formatDurationCompact } from '../utils/progress';

interface TimerViewProps {
  syllabus: SyllabusData;
  mode: TimerMode;
  phase: PomodoroPhase;
  isRunning: boolean;
  elapsedSec: number;
  displaySeconds: number;
  focusMin: number;
  breakMin: number;
  selectedSubjectId: string;
  selectedChapterId: string;
  studySessions: StudySessionEntry[];
  onSwitchMode: (mode: TimerMode) => void;
  onSwitchPhase: (phase: PomodoroPhase) => void;
  onUpdatePomodoroPreset: (focusMin: number, breakMin: number) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onFinishAndLog: () => void;
  onSetAssociation: (subjectId: string, chapterId: string, label: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

export const TimerView: React.FC<TimerViewProps> = ({
  syllabus,
  mode,
  phase,
  isRunning,
  elapsedSec,
  displaySeconds,
  focusMin,
  breakMin,
  selectedSubjectId,
  selectedChapterId,
  studySessions,
  onSwitchMode,
  onSwitchPhase,
  onUpdatePomodoroPreset,
  onStart,
  onPause,
  onReset,
  onFinishAndLog,
  onSetAssociation,
  onDeleteSession,
}) => {
  const allItems = useMemo(() => flattenSyllabus(syllabus), [syllabus]);

  const chapterOptions = useMemo(() => {
    if (!selectedSubjectId) return allItems;
    return allItems.filter((item) => item.subject.id === selectedSubjectId);
  }, [allItems, selectedSubjectId]);

  const handleSubjectChange = (subjectId: string) => {
    if (!subjectId) {
      onSetAssociation('', '', 'General Study');
      return;
    }
    const subj = syllabus.subjects.find((s) => s.id === subjectId);
    onSetAssociation(subjectId, '', subj ? subj.name : 'General Study');
  };

  const handleChapterChange = (chapterId: string) => {
    if (!chapterId) {
      const subj = syllabus.subjects.find((s) => s.id === selectedSubjectId);
      onSetAssociation(
        selectedSubjectId,
        '',
        subj ? subj.name : 'General Study'
      );
      return;
    }
    const match = allItems.find((item) => item.chapter.id === chapterId);
    if (match) {
      onSetAssociation(
        match.subject.id,
        match.chapter.id,
        `${match.subject.name} · ${match.chapter.titleBn || match.chapter.title}`
      );
    }
  };

  const totalMinutes = Math.round(
    studySessions.reduce((acc, s) => acc + s.durationSec, 0) / 60
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h1 className="font-bn-serif text-xl sm:text-2xl font-normal text-[var(--text-main)]">
            Optional Study Timer
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            কোনো অধ্যায় সিলেক্ট না করেই সাথে সাথে Start করুন, অথবা ঐচ্ছিকভাবে Subject/Chapter ট্যাগ করুন
          </p>
        </div>
        <span className="font-mono-num text-xs text-[var(--text-muted)] tabular-nums">
          Logged: {totalMinutes} mins ({studySessions.length} sessions)
        </span>
      </div>

      {/* Main Timer Ledger Card */}
      <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-8">
        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
            <button
              type="button"
              onClick={() => onSwitchMode('pomodoro')}
              className={`h-9 rounded-[4px] px-4 text-xs font-medium cursor-pointer transition-colors ${
                mode === 'pomodoro'
                  ? 'bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              Pomodoro
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('stopwatch')}
              className={`h-9 rounded-[4px] px-4 text-xs font-medium cursor-pointer transition-colors ${
                mode === 'stopwatch'
                  ? 'bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              Stopwatch
            </button>
          </div>

          {mode === 'pomodoro' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdatePomodoroPreset(25, 5)}
                className={`h-9 rounded-[6px] border px-3 font-mono-num text-xs cursor-pointer ${
                  focusMin === 25
                    ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-medium'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                }`}
              >
                25 / 5
              </button>
              <button
                type="button"
                onClick={() => onUpdatePomodoroPreset(50, 10)}
                className={`h-9 rounded-[6px] border px-3 font-mono-num text-xs cursor-pointer ${
                  focusMin === 50
                    ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-medium'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                }`}
              >
                50 / 10
              </button>
            </div>
          )}
        </div>

        {/* Phase Indicator for Pomodoro */}
        {mode === 'pomodoro' && (
          <div className="mt-6 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchPhase('focus')}
              className={`h-8 rounded-[5px] px-3 text-xs cursor-pointer ${
                phase === 'focus'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-main)] font-medium'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Focus ({focusMin}m)
            </button>
            <button
              type="button"
              onClick={() => onSwitchPhase('break')}
              className={`h-8 rounded-[5px] px-3 text-xs cursor-pointer ${
                phase === 'break'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-main)] font-medium'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Break ({breakMin}m)
            </button>
          </div>
        )}

        {/* Clock Display */}
        <div className="my-8 text-center">
          <div
            data-testid="timer-display"
            className="font-mono-num text-5xl sm:text-7xl font-light tracking-tight text-[var(--text-main)] tabular-nums"
          >
            {formatDurationCompact(displaySeconds)}
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isRunning ? (
            <button
              type="button"
              onClick={onStart}
              className="inline-flex h-11 min-w-[130px] items-center justify-center gap-2 rounded-[6px] bg-[var(--accent-solid)] px-6 text-sm font-medium text-[var(--accent-on-solid)] cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Play className="h-4 w-4" strokeWidth={1.25} />
              <span>Start</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex h-11 min-w-[130px] items-center justify-center gap-2 rounded-[6px] border border-[var(--accent-ink)] bg-[var(--accent-soft)] px-6 text-sm font-medium text-[var(--accent-ink)] cursor-pointer"
            >
              <Pause className="h-4 w-4" strokeWidth={1.25} />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            aria-label="Reset timer"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.25} />
            <span>Reset</span>
          </button>

          {elapsedSec >= 10 && (
            <button
              type="button"
              onClick={onFinishAndLog}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Check className="h-4 w-4 text-[var(--accent-ink)]" strokeWidth={1.25} />
              <span>Log Session</span>
            </button>
          )}
        </div>

        {/* Strictly Optional Subject / Chapter Association */}
        <div className="mt-8 border-t border-[var(--border-hairline)] pt-5">
          <p className="text-xs text-[var(--text-muted)] mb-2.5">
            Optional Tagging (প্রয়োজন না হলে General Study রাখুন)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="timer-subject"
                className="block text-[11px] text-[var(--text-muted)] mb-1"
              >
                Subject (Optional)
              </label>
              <select
                id="timer-subject"
                value={selectedSubjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="h-10 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-main)]"
              >
                <option value="">General Study (No Subject)</option>
                {syllabus.subjects.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.nameBn} ({subj.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="timer-chapter"
                className="block text-[11px] text-[var(--text-muted)] mb-1"
              >
                Chapter (Optional)
              </label>
              <select
                id="timer-chapter"
                value={selectedChapterId}
                onChange={(e) => handleChapterChange(e.target.value)}
                className="h-10 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-main)]"
              >
                <option value="">No specific chapter</option>
                {chapterOptions.map(({ paper, chapter }) => (
                  <option key={chapter.id} value={chapter.id}>
                    {paper.titleBn || paper.title} — {chapter.titleBn || chapter.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Study Session Log */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--text-main)]">
          Recent Study Sessions
        </h2>
        {studySessions.length === 0 ? (
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
            এখনো কোনো Study Session লগ করা হয়নি। Timer শুরু করে Log Session চাপলে এখানে সংরক্ষিত হবে।
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            {studySessions.slice(0, 20).map((sess) => {
              const dt = new Date(sess.endedAt);
              const dateStr = dt.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
              });
              const mins = Math.max(1, Math.round(sess.durationSec / 60));
              return (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-[var(--text-main)]">
                      {sess.label}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {sess.mode === 'pomodoro' ? 'Pomodoro' : 'Stopwatch'} ·{' '}
                      <span className="font-mono-num tabular-nums">
                        {mins} min ({formatDurationCompact(sess.durationSec)})
                      </span>{' '}
                      · {dateStr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(sess.id)}
                    aria-label={`Delete study session ${sess.label}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.25} />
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
