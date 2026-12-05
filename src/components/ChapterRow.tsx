import React from 'react';
import { Check, ChevronDown, ChevronRight, Minus } from 'lucide-react';
import type {
  Chapter,
  ChapterMetaEntry,
  ChapterProgressEntry,
  DifficultyLevel,
  Paper,
  Subject,
  TopicProgressEntry,
  TopicTagKey,
} from '../types/syllabus';
import { getChapterStatus } from '../utils/progress';

interface ChapterRowProps {
  subject: Subject;
  paper: Paper;
  chapter: Chapter;
  isExpanded: boolean;
  onToggleExpand: () => void;
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
  chapterMeta: ChapterMetaEntry | undefined;
  onToggleWholeChapter: (chapter: Chapter) => void;
  onToggleTopic: (chapter: Chapter, topicId: string) => void;
  onToggleTopicTag: (topicId: string, tag: TopicTagKey) => void;
  onUpdateMeta: (chapterId: string, patch: Partial<ChapterMetaEntry>) => void;
}

const DIFFICULTIES: { id: DifficultyLevel; label: string }[] = [
  { id: 'easy', label: 'সহজ' },
  { id: 'medium', label: 'মাঝারি' },
  { id: 'hard', label: 'কঠিন' },
];

const TOPIC_TAGS: { key: TopicTagKey; label: string }[] = [
  { key: 'theory', label: 'Theory' },
  { key: 'cq', label: 'CQ' },
  { key: 'mcq', label: 'MCQ' },
  { key: 'revision', label: 'Revision' },
];

export const ChapterRow: React.FC<ChapterRowProps> = React.memo(
  ({
    subject,
    paper,
    chapter,
    isExpanded,
    onToggleExpand,
    chapterProgress,
    topicProgress,
    chapterMeta,
    onToggleWholeChapter,
    onToggleTopic,
    onToggleTopicTag,
    onUpdateMeta,
  }) => {
    const computed = getChapterStatus(chapter, chapterProgress, topicProgress);
    const isCompleted = computed.status === 'completed';
    const isPartial = computed.status === 'partial';

    const difficultyLabel = chapterMeta?.difficulty
      ? DIFFICULTIES.find((d) => d.id === chapterMeta.difficulty)?.label
      : undefined;

    const chapterDisplayName = chapter.titleBn || chapter.title;
    const chapterSubName =
      chapter.titleBn && chapter.title !== chapter.titleBn ? chapter.title : '';

    return (
      <article className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] transition-colors">
        {/* Collapsed Header Row */}
        <div className="flex items-stretch gap-1 sm:gap-2 px-1.5 py-2 sm:px-3">
          {/* Prominent Left 44x44 Whole-Chapter Checkmark Button */}
          <button
            type="button"
            onClick={() => onToggleWholeChapter(chapter)}
            aria-label={
              isCompleted
                ? `Mark ${chapterDisplayName} incomplete`
                : `Mark ${chapterDisplayName} completed`
            }
            aria-pressed={isCompleted}
            className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[6px] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
          >
            <span
              className={`flex h-[22px] w-[22px] items-center justify-center rounded-[5px] border transition-colors ${
                isCompleted
                  ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                  : isPartial
                  ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-transparent'
              }`}
            >
              {isCompleted ? (
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : isPartial ? (
                <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : null}
            </span>
          </button>

          {/* Main Row Trigger to Expand/Collapse */}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            className="flex min-w-0 flex-1 items-center justify-between gap-3 py-1.5 pr-1 text-left cursor-pointer"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-xs text-[var(--text-muted)] shrink-0">
                  {String(chapter.number).padStart(2, '0')}
                </span>
                <h3
                  className={`truncate text-[15px] sm:text-base font-normal leading-snug ${
                    isCompleted
                      ? 'text-[var(--text-muted)] line-through decoration-[var(--border-hairline)]'
                      : 'text-[var(--text-main)]'
                  }`}
                >
                  {chapterDisplayName}
                </h3>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
                {chapterSubName && (
                  <>
                    <span className="truncate max-w-[210px] sm:max-w-none">
                      {chapterSubName}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  {paper.shortLabelBn ||
                    (paper.isSinglePaper
                      ? subject.nameBn || subject.name
                      : `${subject.name} ${
                          paper.paperNumber === 1 ? '১ম পত্র' : '২য় পত্র'
                        }`)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num tabular-nums">
                  {computed.totalTopics > 0
                    ? `${computed.completedTopics}/${computed.totalTopics} topics`
                    : isCompleted
                    ? 'Completed'
                    : 'Not started'}
                </span>
                {chapter.recommendedClass && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Class {chapter.recommendedClass}</span>
                  </>
                )}
                {typeof chapter.estimatedHours === 'number' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num tabular-nums">
                      ~{chapter.estimatedHours}h
                    </span>
                  </>
                )}
                {difficultyLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{difficultyLabel}</span>
                  </>
                )}
                {chapterMeta?.targetDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num tabular-nums">
                      Target {chapterMeta.targetDate}
                    </span>
                  </>
                )}
                {chapterMeta?.note && chapterMeta.note.trim().length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--accent-ink)]">Has note</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`font-mono-num text-xs tabular-nums ${
                  isCompleted
                    ? 'text-[var(--accent-ink)] font-medium'
                    : isPartial
                    ? 'text-[var(--accent-ink)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {computed.pct}%
              </span>
              <span className="flex h-[36px] w-[36px] items-center justify-center rounded-[6px] text-[var(--text-muted)]">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" strokeWidth={1.25} />
                ) : (
                  <ChevronRight className="h-4 w-4" strokeWidth={1.25} />
                )}
              </span>
            </div>
          </button>
        </div>

        {/* Lazy-Mounted Expanded Accordion Body */}
        {isExpanded && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-3 sm:px-5 sm:py-4 rounded-b-[8px]">
            {/* Chapter Meta Controls: Target Date, Difficulty, Note */}
            <div className="grid grid-cols-1 gap-3 pb-3.5 border-b border-[var(--border-hairline)] sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-3">
                <label
                  htmlFor={`target-${chapter.id}`}
                  className="block text-[11px] text-[var(--text-muted)] mb-1"
                >
                  Target Date
                </label>
                <input
                  id={`target-${chapter.id}`}
                  type="date"
                  value={chapterMeta?.targetDate ?? ''}
                  onChange={(e) =>
                    onUpdateMeta(chapter.id, { targetDate: e.target.value })
                  }
                  className="h-9 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 font-mono-num text-xs text-[var(--text-main)]"
                />
              </div>

              <div className="sm:col-span-4">
                <span className="block text-[11px] text-[var(--text-muted)] mb-1">
                  Difficulty (সহজ / মাঝারি / কঠিন)
                </span>
                <div
                  role="group"
                  aria-label="Chapter difficulty"
                  className="grid grid-cols-3 gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-0.5"
                >
                  {DIFFICULTIES.map((diff) => {
                    const active = chapterMeta?.difficulty === diff.id;
                    return (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() =>
                          onUpdateMeta(chapter.id, {
                            difficulty: active ? undefined : diff.id,
                          })
                        }
                        className={`h-8 rounded-[4px] text-xs cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent-solid)] text-[var(--accent-on-solid)] font-medium'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {diff.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor={`note-${chapter.id}`}
                  className="block text-[11px] text-[var(--text-muted)] mb-1"
                >
                  Chapter Note
                </label>
                <input
                  id={`note-${chapter.id}`}
                  type="text"
                  value={chapterMeta?.note ?? ''}
                  placeholder="Note লিখুন..."
                  onChange={(e) =>
                    onUpdateMeta(chapter.id, { note: e.target.value })
                  }
                  className="h-9 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            {/* Sub-topics List */}
            {chapter.topics.length === 0 ? (
              <p className="pt-3 text-xs text-[var(--text-muted)]">
                এই অধ্যায়ে আলাদা sub-topic নেই—বাম পাশের checkmark দিয়ে পুরো অধ্যায় সম্পন্ন করতে পারবেন।
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)] pt-1">
                {chapter.topics.map((topic, idx) => {
                  const tState = topicProgress[topic.id];
                  const tDone = Boolean(tState?.completed);
                  const topicTitle = topic.titleBn || topic.title;
                  const topicSub =
                    topic.titleBn && topic.title !== topic.titleBn
                      ? topic.title
                      : '';

                  return (
                    <li
                      key={topic.id}
                      className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleTopic(chapter, topic.id)}
                          aria-label={
                            tDone
                              ? `Unmark topic ${topicTitle}`
                              : `Complete topic ${topicTitle}`
                          }
                          aria-pressed={tDone}
                          className="flex h-[44px] w-[44px] -ml-2 shrink-0 items-center justify-center rounded-[6px] hover:bg-[var(--bg-elevated)] cursor-pointer"
                        >
                          <span
                            className={`flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border transition-colors ${
                              tDone
                                ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-card)]'
                            }`}
                          >
                            {tDone && (
                              <Check className="h-3 w-3" strokeWidth={1.75} />
                            )}
                          </span>
                        </button>

                        <div className="min-w-0 pt-2 sm:pt-1.5">
                          <p
                            className={`text-sm font-normal leading-snug ${
                              tDone
                                ? 'text-[var(--text-muted)] line-through decoration-[var(--border-hairline)]'
                                : 'text-[var(--text-main)]'
                            }`}
                          >
                            <span className="font-mono-num text-xs text-[var(--text-muted)] mr-1.5">
                              {chapter.number}.{idx + 1}
                            </span>
                            {topicTitle}
                          </p>
                          {topicSub && (
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">
                              {topicSub}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Optional HSC Tags: Theory, CQ, MCQ, Revision */}
                      <div className="flex flex-wrap items-center gap-1 pl-9 sm:pl-0 shrink-0">
                        {TOPIC_TAGS.map(({ key, label }) => {
                          const active = Boolean(tState?.[key]);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => onToggleTopicTag(topic.id, key)}
                              aria-label={`${label} for ${topicTitle}`}
                              aria-pressed={active}
                              className={`h-8 min-w-[44px] rounded-[5px] border px-2 text-[11px] font-medium cursor-pointer transition-colors ${
                                active
                                  ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </article>
    );
  }
);
