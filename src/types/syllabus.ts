export interface Topic {
  id: string;
  title: string;
  titleBn?: string;
  weight?: 'high' | 'medium' | 'low';
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  titleBn?: string;
  recommendedClass?: string;
  estimatedHours?: number;
  topics: Topic[];
}

export interface PaperMarks {
  cq: number;
  mcq: number;
  practical: number;
  total: number;
}

export interface Paper {
  id: string;
  subjectId: string;
  paperNumber: 1 | 2;
  isSinglePaper?: boolean;
  title: string;
  titleBn?: string;
  shortLabelBn?: string;
  code?: string;
  stream?: string;
  marks?: PaperMarks;
  chapters: Chapter[];
}

export interface Subject {
  id: string;
  name: string;
  nameBn: string;
  code: string;
  stream?: string;
  papers: Paper[];
}

export interface SyllabusData {
  batch: string;
  stream: string;
  academicYear: string;
  subjects: Subject[];
}

export type ThemeSurface = 'light' | 'dark' | 'oled';

export type AccentPresetId =
  | 'yellow'
  | 'crimson'
  | 'cobalt'
  | 'emerald'
  | 'violet'
  | 'tangerine'
  | 'monochrome'
  | 'custom';

export type FourthSubjectChoice = 'both' | 'biology' | 'higher_math';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type TopicTagKey = 'theory' | 'cq' | 'mcq' | 'revision';

export interface TopicProgressEntry {
  completed: boolean;
  completedAt?: number;
  theory?: boolean;
  cq?: boolean;
  mcq?: boolean;
  revision?: boolean;
}

export interface ChapterProgressEntry {
  completed: boolean;
  completedAt?: number;
}

export interface ChapterMetaEntry {
  targetDate?: string;
  difficulty?: DifficultyLevel;
  note?: string;
}

export interface ExamEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  boundPaperIds: string[];
  boundChapterIds: string[];
  isDefault?: boolean;
}

export interface StudySessionEntry {
  id: string;
  mode: 'pomodoro' | 'stopwatch';
  durationSec: number;
  startedAt: number;
  endedAt: number;
  subjectId?: string;
  paperId?: string;
  chapterId?: string;
  label: string;
}

export interface AppSettings {
  theme: ThemeSurface;
  accentPreset: AccentPresetId;
  customHex: string;
  fourthSubject: FourthSubjectChoice;
  activeExamId: string;
  pomodoroFocusMin: number;
  pomodoroBreakMin: number;
}

export interface LedgerState {
  version: number;
  updatedAt: number;
  chapterProgress: Record<string, ChapterProgressEntry>;
  topicProgress: Record<string, TopicProgressEntry>;
  chapterMeta: Record<string, ChapterMetaEntry>;
  exams: ExamEntry[];
  studySessions: StudySessionEntry[];
  settings: AppSettings;
}

export interface BackupFilePayload extends LedgerState {
  exportedAt: number;
  app: 'hsc-academic-syllabus-2026-2027';
}
