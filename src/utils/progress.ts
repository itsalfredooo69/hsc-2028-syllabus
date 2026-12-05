import type {
  BackupFilePayload,
  Chapter,
  ChapterProgressEntry,
  ExamEntry,
  FourthSubjectChoice,
  LedgerState,
  Paper,
  Subject,
  SyllabusData,
  TopicProgressEntry,
} from '../types/syllabus';

export interface ChapterComputedStatus {
  status: 'completed' | 'partial' | 'idle';
  completedTopics: number;
  totalTopics: number;
  pct: number;
  completedAt?: number;
}

export interface FlattenedChapter {
  subject: Subject;
  paper: Paper;
  chapter: Chapter;
}

export interface ProgressMetrics {
  totalChapters: number;
  completedChapters: number;
  partialChapters: number;
  totalTopics: number;
  completedTopics: number;
  chapterPct: number;
  topicPct: number;
}

export interface ExamCountdownResult {
  days: number;
  hours: number;
  mins: number;
  isPast: boolean;
  totalChapters: number;
  completedChapters: number;
  remainingChapters: number;
  pct: number;
  chaptersPerDayNeeded: number;
}

export function isSubjectIncludedByFourthChoice(
  subjectId: string,
  fourthSubject: FourthSubjectChoice
): boolean {
  if (fourthSubject === 'both') return true;
  const norm = subjectId.toLowerCase();
  if (fourthSubject === 'biology') {
    // Biology is 4th subject -> Higher Math remains main, both active unless user marks Biology excluded?
    // Wait: in Bangladesh HSC Science, 4th subject (optional) is either Biology or Higher Math.
    // Users toggle which one is their 4th subject (or include both), and we allow filtering or showing a badge;
    // Wait: if someone wants to exclude the non-taken optional or keep both:
    // "Settings pill to mark Biology or Higher Math as 4th Subject (or include both)"
    // Both Biology and Higher Math are taken by most, or one is 4th subject! So neither is hidden by default,
    // wait - what if they only take Biology OR Higher Math? Let's keep both visible when 'both',
    // and mark the chosen one as "4th Subject" badge, without hiding subjects!
    return true;
  }
  if (fourthSubject === 'higher_math') {
    return true;
  }
  void norm;
  return true;
}

export function isSubjectFourthBadge(
  subjectId: string,
  fourthSubject: FourthSubjectChoice
): boolean {
  const norm = subjectId.toLowerCase().replace(/[\s_-]+/g, '');
  if (fourthSubject === 'biology') {
    return norm.includes('bio');
  }
  if (fourthSubject === 'higher_math') {
    return norm.includes('higher') || norm.includes('math');
  }
  return false;
}

export function flattenSyllabus(syllabus: SyllabusData): FlattenedChapter[] {
  const list: FlattenedChapter[] = [];
  for (const subject of syllabus.subjects ?? []) {
    for (const paper of subject.papers ?? []) {
      for (const chapter of paper.chapters ?? []) {
        list.push({ subject, paper, chapter });
      }
    }
  }
  return list;
}

export function getChapterStatus(
  chapter: Chapter,
  chapterProgress: Record<string, ChapterProgressEntry>,
  topicProgress: Record<string, TopicProgressEntry>
): ChapterComputedStatus {
  const totalTopics = chapter.topics.length;
  const chEntry = chapterProgress[chapter.id];

  if (totalTopics === 0) {
    const done = Boolean(chEntry?.completed);
    return {
      status: done ? 'completed' : 'idle',
      completedTopics: 0,
      totalTopics: 0,
      pct: done ? 100 : 0,
      completedAt: done ? chEntry?.completedAt : undefined,
    };
  }

  let completedTopics = 0;
  let latestTopicTs: number | undefined;
  for (const topic of chapter.topics) {
    const t = topicProgress[topic.id];
    if (t?.completed) {
      completedTopics += 1;
      if (t.completedAt && (!latestTopicTs || t.completedAt > latestTopicTs)) {
        latestTopicTs = t.completedAt;
      }
    }
  }

  if (completedTopics === totalTopics) {
    return {
      status: 'completed',
      completedTopics,
      totalTopics,
      pct: 100,
      completedAt: chEntry?.completedAt ?? latestTopicTs,
    };
  }

  if (completedTopics > 0) {
    return {
      status: 'partial',
      completedTopics,
      totalTopics,
      pct: Math.round((completedTopics / totalTopics) * 100),
      completedAt: undefined,
    };
  }

  // Fallback: if chapterProgress was marked true explicitly while topics weren't populated yet
  if (chEntry?.completed) {
    return {
      status: 'completed',
      completedTopics: totalTopics,
      totalTopics,
      pct: 100,
      completedAt: chEntry.completedAt,
    };
  }

  return {
    status: 'idle',
    completedTopics: 0,
    totalTopics,
    pct: 0,
  };
}

export function toggleWholeChapterState(
  chapter: Chapter,
  chapterProgress: Record<string, ChapterProgressEntry>,
  topicProgress: Record<string, TopicProgressEntry>,
  nowMs: number = Date.now()
): {
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
} {
  const current = getChapterStatus(chapter, chapterProgress, topicProgress);
  const nextCompleted = current.status !== 'completed';

  const nextChapterProgress = { ...chapterProgress };
  const nextTopicProgress = { ...topicProgress };

  if (nextCompleted) {
    nextChapterProgress[chapter.id] = {
      completed: true,
      completedAt: nowMs,
    };
    for (const topic of chapter.topics) {
      const prev = nextTopicProgress[topic.id] ?? { completed: false };
      nextTopicProgress[topic.id] = {
        ...prev,
        completed: true,
        completedAt: prev.completed && prev.completedAt ? prev.completedAt : nowMs,
      };
    }
  } else {
    nextChapterProgress[chapter.id] = {
      completed: false,
      completedAt: undefined,
    };
    for (const topic of chapter.topics) {
      const prev = nextTopicProgress[topic.id];
      if (prev) {
        nextTopicProgress[topic.id] = {
          ...prev,
          completed: false,
          completedAt: undefined,
        };
      }
    }
  }

  return {
    chapterProgress: nextChapterProgress,
    topicProgress: nextTopicProgress,
  };
}

export function toggleSingleTopicState(
  chapter: Chapter,
  topicId: string,
  chapterProgress: Record<string, ChapterProgressEntry>,
  topicProgress: Record<string, TopicProgressEntry>,
  nowMs: number = Date.now()
): {
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
} {
  const nextChapterProgress = { ...chapterProgress };
  const nextTopicProgress = { ...topicProgress };

  const prevTopic = nextTopicProgress[topicId] ?? { completed: false };
  const nextTopicCompleted = !prevTopic.completed;

  nextTopicProgress[topicId] = {
    ...prevTopic,
    completed: nextTopicCompleted,
    completedAt: nextTopicCompleted ? nowMs : undefined,
  };

  // Re-evaluate whole chapter completion
  let completedCount = 0;
  for (const t of chapter.topics) {
    if (nextTopicProgress[t.id]?.completed) {
      completedCount += 1;
    }
  }

  if (chapter.topics.length > 0 && completedCount === chapter.topics.length) {
    nextChapterProgress[chapter.id] = {
      completed: true,
      completedAt: nextChapterProgress[chapter.id]?.completedAt ?? nowMs,
    };
  } else {
    nextChapterProgress[chapter.id] = {
      completed: false,
      completedAt: undefined,
    };
  }

  return {
    chapterProgress: nextChapterProgress,
    topicProgress: nextTopicProgress,
  };
}

export function getExamScopedItems(
  exam: ExamEntry | undefined,
  allItems: FlattenedChapter[]
): FlattenedChapter[] {
  if (!exam) return allItems;
  const hasBindings =
    exam.boundPaperIds.length > 0 || exam.boundChapterIds.length > 0;
  if (!hasBindings) return allItems;

  const paperSet = new Set(exam.boundPaperIds);
  const chapterSet = new Set(exam.boundChapterIds);
  return allItems.filter(
    (item) => paperSet.has(item.paper.id) || chapterSet.has(item.chapter.id)
  );
}

export function computeProgressMetrics(
  items: FlattenedChapter[],
  chapterProgress: Record<string, ChapterProgressEntry>,
  topicProgress: Record<string, TopicProgressEntry>
): ProgressMetrics {
  let totalChapters = items.length;
  let completedChapters = 0;
  let partialChapters = 0;
  let totalTopics = 0;
  let completedTopics = 0;

  for (const { chapter } of items) {
    const st = getChapterStatus(chapter, chapterProgress, topicProgress);
    if (st.status === 'completed') completedChapters += 1;
    else if (st.status === 'partial') partialChapters += 1;
    totalTopics += st.totalTopics;
    completedTopics += st.completedTopics;
  }

  return {
    totalChapters,
    completedChapters,
    partialChapters,
    totalTopics,
    completedTopics,
    chapterPct:
      totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0,
    topicPct:
      totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
  };
}

export function computeExamCountdown(
  exam: ExamEntry | undefined,
  scopedItems: FlattenedChapter[],
  chapterProgress: Record<string, ChapterProgressEntry>,
  topicProgress: Record<string, TopicProgressEntry>,
  nowMs: number = Date.now()
): ExamCountdownResult {
  const metrics = computeProgressMetrics(
    scopedItems,
    chapterProgress,
    topicProgress
  );
  const remainingChapters = Math.max(
    0,
    metrics.totalChapters - metrics.completedChapters
  );

  if (!exam || !exam.date) {
    return {
      days: 0,
      hours: 0,
      mins: 0,
      isPast: false,
      totalChapters: metrics.totalChapters,
      completedChapters: metrics.completedChapters,
      remainingChapters,
      pct: metrics.chapterPct,
      chaptersPerDayNeeded: 0,
    };
  }

  // Target end of exam day start (09:00 AM Bangladesh Time or local midnight)
  const [y, m, d] = exam.date.split('-').map((n) => parseInt(n, 10));
  const targetMs = new Date(y, (m || 1) - 1, d || 1, 9, 0, 0).getTime();
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      mins: 0,
      isPast: true,
      totalChapters: metrics.totalChapters,
      completedChapters: metrics.completedChapters,
      remainingChapters,
      pct: metrics.chapterPct,
      chaptersPerDayNeeded: remainingChapters,
    };
  }

  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  const effectiveDays = Math.max(1, diffMs / (1000 * 60 * 60 * 24));
  const chaptersPerDayNeeded = Number(
    (remainingChapters / effectiveDays).toFixed(2)
  );

  return {
    days,
    hours,
    mins,
    isPast: false,
    totalChapters: metrics.totalChapters,
    completedChapters: metrics.completedChapters,
    remainingChapters,
    pct: metrics.chapterPct,
    chaptersPerDayNeeded,
  };
}

export function computeProjectedFinish(
  completedTimestamps: number[],
  remainingChapters: number,
  nowMs: number = Date.now()
): { chaptersPerWeek: number; projectedDateStr: string | null } {
  if (remainingChapters === 0) {
    return { chaptersPerWeek: 0, projectedDateStr: null };
  }
  if (completedTimestamps.length === 0) {
    return { chaptersPerWeek: 0, projectedDateStr: null };
  }

  const sorted = [...completedTimestamps].sort((a, b) => a - b);
  const firstTs = sorted[0];
  const windowMs = Math.max(7 * 86400000, nowMs - firstTs);
  const windowWeeks = windowMs / (7 * 86400000);
  const chaptersPerWeek = Number((sorted.length / windowWeeks).toFixed(1));
  const chaptersPerDay = sorted.length / Math.max(1, windowMs / 86400000);

  if (chaptersPerDay <= 0) {
    return { chaptersPerWeek, projectedDateStr: null };
  }

  const daysNeeded = Math.ceil(remainingChapters / chaptersPerDay);
  const projectedMs = nowMs + daysNeeded * 86400000;
  const dt = new Date(projectedMs);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return {
    chaptersPerWeek,
    projectedDateStr: `${yyyy}-${mm}-${dd}`,
  };
}

export function buildBackupPayload(
  state: LedgerState,
  nowMs: number = Date.now()
): BackupFilePayload {
  return {
    ...state,
    exportedAt: nowMs,
    app: 'hsc-academic-syllabus-2026-2027',
  };
}

export interface ParsedBackupPreview {
  valid: boolean;
  error?: string;
  payload?: LedgerState;
  summary?: {
    completedChapters: number;
    completedTopics: number;
    notesCount: number;
    examsCount: number;
    sessionsCount: number;
    exportedAt?: number;
  };
}

export function parseAndValidateBackup(rawText: string): ParsedBackupPreview {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'Invalid JSON syntax. Please check your backup text or file.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Backup payload must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const hasCoreKeys =
    'chapterProgress' in obj ||
    'topicProgress' in obj ||
    'exams' in obj ||
    'settings' in obj;

  if (!hasCoreKeys) {
    return {
      valid: false,
      error: 'This JSON does not look like an HSC Syllabus Backup file.',
    };
  }

  const chapterProgress =
    obj.chapterProgress && typeof obj.chapterProgress === 'object'
      ? (obj.chapterProgress as Record<string, ChapterProgressEntry>)
      : {};
  const topicProgress =
    obj.topicProgress && typeof obj.topicProgress === 'object'
      ? (obj.topicProgress as Record<string, TopicProgressEntry>)
      : {};
  const chapterMeta =
    obj.chapterMeta && typeof obj.chapterMeta === 'object'
      ? (obj.chapterMeta as LedgerState['chapterMeta'])
      : {};
  const exams = Array.isArray(obj.exams) ? (obj.exams as ExamEntry[]) : [];
  const studySessions = Array.isArray(obj.studySessions)
    ? (obj.studySessions as LedgerState['studySessions'])
    : [];

  const defaultSettings: LedgerState['settings'] = {
    theme: 'light',
    accentPreset: 'yellow',
    customHex: '#FFE100',
    fourthSubject: 'both',
    activeExamId: exams[0]?.id ?? 'hsc-2028-final',
    pomodoroFocusMin: 25,
    pomodoroBreakMin: 5,
  };

  const incomingSettings =
    obj.settings && typeof obj.settings === 'object'
      ? { ...defaultSettings, ...(obj.settings as Partial<LedgerState['settings']>) }
      : defaultSettings;

  const payload: LedgerState = {
    version: typeof obj.version === 'number' ? obj.version : 1,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    chapterProgress,
    topicProgress,
    chapterMeta,
    exams,
    studySessions,
    settings: incomingSettings,
  };

  const completedChapters = Object.values(chapterProgress).filter(
    (c) => c?.completed
  ).length;
  const completedTopics = Object.values(topicProgress).filter(
    (t) => t?.completed
  ).length;
  const notesCount = Object.values(chapterMeta).filter(
    (m) => m?.note && m.note.trim().length > 0
  ).length;

  return {
    valid: true,
    payload,
    summary: {
      completedChapters,
      completedTopics,
      notesCount,
      examsCount: exams.length,
      sessionsCount: studySessions.length,
      exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : undefined,
    },
  };
}

export function mergeLedgerStates(
  current: LedgerState,
  incoming: LedgerState
): LedgerState {
  const mergedChapterProgress = { ...current.chapterProgress };
  for (const [k, v] of Object.entries(incoming.chapterProgress)) {
    if (!mergedChapterProgress[k]?.completed && v?.completed) {
      mergedChapterProgress[k] = v;
    }
  }

  const mergedTopicProgress = { ...current.topicProgress };
  for (const [k, v] of Object.entries(incoming.topicProgress)) {
    const prev = mergedTopicProgress[k];
    if (!prev) {
      mergedTopicProgress[k] = v;
    } else {
      mergedTopicProgress[k] = {
        completed: Boolean(prev.completed || v.completed),
        completedAt: prev.completedAt ?? v.completedAt,
        theory: Boolean(prev.theory || v.theory),
        cq: Boolean(prev.cq || v.cq),
        mcq: Boolean(prev.mcq || v.mcq),
        revision: Boolean(prev.revision || v.revision),
      };
    }
  }

  const mergedMeta = { ...current.chapterMeta };
  for (const [k, v] of Object.entries(incoming.chapterMeta)) {
    const prev = mergedMeta[k] ?? {};
    mergedMeta[k] = {
      targetDate: prev.targetDate || v.targetDate,
      difficulty: prev.difficulty || v.difficulty,
      note: prev.note?.trim() ? prev.note : v.note,
    };
  }

  const examById = new Map<string, ExamEntry>();
  for (const ex of current.exams) examById.set(ex.id, ex);
  for (const ex of incoming.exams) {
    if (!examById.has(ex.id)) examById.set(ex.id, ex);
  }

  const sessionById = new Map(current.studySessions.map((s) => [s.id, s]));
  for (const s of incoming.studySessions) {
    if (!sessionById.has(s.id)) sessionById.set(s.id, s);
  }

  return {
    version: current.version,
    updatedAt: Date.now(),
    chapterProgress: mergedChapterProgress,
    topicProgress: mergedTopicProgress,
    chapterMeta: mergedMeta,
    exams: Array.from(examById.values()),
    studySessions: Array.from(sessionById.values()).sort(
      (a, b) => b.startedAt - a.startedAt
    ),
    settings: current.settings,
  };
}

export function formatDurationCompact(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
      2,
      '0'
    )}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
