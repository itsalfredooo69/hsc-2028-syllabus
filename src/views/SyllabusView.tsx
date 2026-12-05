import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ChapterRow } from '../components/ChapterRow';
import type {
  Chapter,
  ChapterMetaEntry,
  ChapterProgressEntry,
  DifficultyLevel,
  SyllabusData,
  TopicProgressEntry,
  TopicTagKey,
} from '../types/syllabus';
import {
  computeProgressMetrics,
  flattenSyllabus,
  getChapterStatus,
} from '../utils/progress';

interface SyllabusViewProps {
  syllabus: SyllabusData;
  selectedPaperId: string;
  onSelectPaperId: (paperId: string) => void;
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
  chapterMeta: Record<string, ChapterMetaEntry>;
  onToggleWholeChapter: (chapter: Chapter) => void;
  onToggleTopic: (chapter: Chapter, topicId: string) => void;
  onToggleTopicTag: (topicId: string, tag: TopicTagKey) => void;
  onUpdateMeta: (chapterId: string, patch: Partial<ChapterMetaEntry>) => void;
}

type StatusFilter = 'all' | 'remaining' | 'completed';

export const SyllabusView: React.FC<SyllabusViewProps> = ({
  syllabus,
  selectedPaperId,
  onSelectPaperId,
  chapterProgress,
  topicProgress,
  chapterMeta,
  onToggleWholeChapter,
  onToggleTopic,
  onToggleTopicTag,
  onUpdateMeta,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<
    'all' | DifficultyLevel
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const allItems = useMemo(() => flattenSyllabus(syllabus), [syllabus]);

  const paperOptions = useMemo(() => {
    const opts: { id: string; label: string }[] = [
      { id: 'all', label: 'সব অধ্যায়' },
    ];
    for (const s of syllabus.subjects) {
      for (const p of s.papers) {
        opts.push({
          id: p.id,
          label:
            p.shortLabelBn ||
            p.titleBn ||
            `${s.nameBn} ${p.paperNumber === 1 ? '১ম পত্র' : '২য় পত্র'}`,
        });
      }
    }
    return opts;
  }, [syllabus]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter(({ subject, paper, chapter }) => {
      if (selectedPaperId !== 'all' && paper.id !== selectedPaperId) {
        return false;
      }

      const st = getChapterStatus(chapter, chapterProgress, topicProgress);
      if (statusFilter === 'completed' && st.status !== 'completed') {
        return false;
      }
      if (statusFilter === 'remaining' && st.status === 'completed') {
        return false;
      }

      if (difficultyFilter !== 'all') {
        if (chapterMeta[chapter.id]?.difficulty !== difficultyFilter) {
          return false;
        }
      }

      if (q.length > 0) {
        const hay = [
          subject.name,
          subject.nameBn,
          paper.title,
          paper.titleBn ?? '',
          chapter.title,
          chapter.titleBn ?? '',
          ...chapter.topics.flatMap((t) => [t.title, t.titleBn ?? '']),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    allItems,
    selectedPaperId,
    statusFilter,
    difficultyFilter,
    searchQuery,
    chapterProgress,
    topicProgress,
    chapterMeta,
  ]);

  const metrics = useMemo(
    () => computeProgressMetrics(filteredItems, chapterProgress, topicProgress),
    [filteredItems, chapterProgress, topicProgress]
  );

  const toggleExpand = (chapterId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h1 className="font-bn-serif text-xl sm:text-2xl font-normal text-[var(--text-main)]">
            অধ্যায় ও টপিকভিত্তিক পাঠ্যসূচি
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            বাম পাশের checkmark দিয়ে পুরো অধ্যায় অথবা ভেতরে গিয়ে প্রতিটি sub-topic আলাদাভাবে সম্পন্ন করুন
          </p>
        </div>

        <span className="font-mono-num text-xs text-[var(--text-muted)] tabular-nums">
          {metrics.completedChapters}/{metrics.totalChapters} chapters ({metrics.chapterPct}%)
        </span>
      </div>

      {/* Paper Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter by paper"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {paperOptions.map((opt) => {
          const active = selectedPaperId === opt.id;
          return (
            <button
              key={opt.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => onSelectPaperId(opt.id)}
              className={`h-9 rounded-[6px] border px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Search + Status + Difficulty Bar */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={1.25}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অধ্যায় বা টপিক খুঁজুন..."
            aria-label="Search chapters or topics"
            className="h-10 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] pl-9 pr-8 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.25} />
            </button>
          )}
        </div>

        <div className="sm:col-span-4 grid grid-cols-3 gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-0.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'remaining', label: 'Remaining' },
              { id: 'completed', label: 'Done' },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`h-9 rounded-[4px] text-xs font-medium cursor-pointer transition-colors ${
                statusFilter === st.id
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-main)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="sm:col-span-3">
          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) =>
              setDifficultyFilter(e.target.value as 'all' | DifficultyLevel)
            }
            className="h-10 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 text-xs text-[var(--text-main)]"
          >
            <option value="all">Difficulty: All</option>
            <option value="easy">সহজ (Easy)</option>
            <option value="medium">মাঝারি (Medium)</option>
            <option value="hard">কঠিন (Hard)</option>
          </select>
        </div>
      </div>

      {/* Chapter Accordion List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            এই ফিল্টারে কোনো অধ্যায় পাওয়া যায়নি।
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectPaperId('all');
              setStatusFilter('all');
              setDifficultyFilter('all');
              setSearchQuery('');
            }}
            className="mt-3 h-9 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredItems.map(({ subject, paper, chapter }) => (
            <ChapterRow
              key={chapter.id}
              subject={subject}
              paper={paper}
              chapter={chapter}
              isExpanded={Boolean(expandedIds[chapter.id])}
              onToggleExpand={() => toggleExpand(chapter.id)}
              chapterProgress={chapterProgress}
              topicProgress={topicProgress}
              chapterMeta={chapterMeta[chapter.id]}
              onToggleWholeChapter={onToggleWholeChapter}
              onToggleTopic={onToggleTopic}
              onToggleTopicTag={onToggleTopicTag}
              onUpdateMeta={onUpdateMeta}
            />
          ))}
        </div>
      )}
    </div>
  );
};
