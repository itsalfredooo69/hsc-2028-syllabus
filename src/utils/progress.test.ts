import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getChapterStatus,
  toggleWholeChapterState,
  toggleSingleTopicState,
  computeExamCountdown,
  parseAndValidateBackup,
  mergeLedgerStates,
  flattenSyllabus,
} from './progress';
import { computeAccentTokens, contrastRatio } from './accent';
import { normalizeSyllabusData } from './normalizeSyllabus';
import rawFullSyllabus from '../data/hscSyllabus.json';
import type { Chapter, ExamEntry, LedgerState } from '../types/syllabus';

const sampleChapter: Chapter = {
  id: 'phy-1-ch-1',
  number: 1,
  title: 'Physical World and Measurement',
  topics: [
    { id: 't1', title: 'Scope of Physics' },
    { id: 't2', title: 'SI Units' },
    { id: 't3', title: 'Errors' },
  ],
};

test('1-tap whole-chapter completion marks all sub-topics and records timestamp', () => {
  const res1 = toggleWholeChapterState(sampleChapter, {}, {}, 1700000000000);
  const st1 = getChapterStatus(sampleChapter, res1.chapterProgress, res1.topicProgress);
  assert.equal(st1.status, 'completed');
  assert.equal(st1.completedTopics, 3);
  assert.equal(st1.pct, 100);
  assert.equal(st1.completedAt, 1700000000000);

  // Toggling again resets chapter & topics
  const res2 = toggleWholeChapterState(
    sampleChapter,
    res1.chapterProgress,
    res1.topicProgress,
    1700000005000
  );
  const st2 = getChapterStatus(sampleChapter, res2.chapterProgress, res2.topicProgress);
  assert.equal(st2.status, 'idle');
  assert.equal(st2.completedTopics, 0);
  assert.equal(st2.pct, 0);
});

test('partial sub-topic completion transitions cleanly and completes whole chapter on final topic', () => {
  const step1 = toggleSingleTopicState(sampleChapter, 't1', {}, {}, 1000);
  const st1 = getChapterStatus(sampleChapter, step1.chapterProgress, step1.topicProgress);
  assert.equal(st1.status, 'partial');
  assert.equal(st1.completedTopics, 1);
  assert.equal(st1.pct, 33);

  // Clicking whole-chapter checkmark from partial state completes remaining topics
  const finishAll = toggleWholeChapterState(
    sampleChapter,
    step1.chapterProgress,
    step1.topicProgress,
    2000
  );
  const stAll = getChapterStatus(
    sampleChapter,
    finishAll.chapterProgress,
    finishAll.topicProgress
  );
  assert.equal(stAll.status, 'completed');
  assert.equal(stAll.completedTopics, 3);

  // Unchecking one topic returns to partial
  const uncheckOne = toggleSingleTopicState(
    sampleChapter,
    't2',
    finishAll.chapterProgress,
    finishAll.topicProgress,
    3000
  );
  const stPartial = getChapterStatus(
    sampleChapter,
    uncheckOne.chapterProgress,
    uncheckOne.topicProgress
  );
  assert.equal(stPartial.status, 'partial');
  assert.equal(stPartial.completedTopics, 2);
});

test('0-topic chapter relies on explicit chapterProgress state', () => {
  const emptyTopicsChapter: Chapter = {
    id: 'ch-empty',
    number: 9,
    title: 'Zero Topic Chapter',
    topics: [],
  };
  const step1 = toggleWholeChapterState(emptyTopicsChapter, {}, {}, 5000);
  const st = getChapterStatus(
    emptyTopicsChapter,
    step1.chapterProgress,
    step1.topicProgress
  );
  assert.equal(st.status, 'completed');
  assert.equal(st.pct, 100);
});

test('exam countdown and pace calculation works accurately', () => {
  const now = new Date(2027, 0, 1, 9, 0, 0).getTime();
  const exam: ExamEntry = {
    id: 'test-exam',
    title: 'College Test',
    date: '2027-01-11',
    boundPaperIds: [],
    boundChapterIds: [],
  };
  const items = [
    {
      subject: { id: 'p', name: 'Physics', nameBn: 'প', code: '174', papers: [] },
      paper: {
        id: 'p1',
        subjectId: 'p',
        paperNumber: 1 as const,
        title: '1st',
        chapters: [],
      },
      chapter: sampleChapter,
    },
  ];
  const res = computeExamCountdown(exam, items, {}, {}, now);
  assert.equal(res.days, 10);
  assert.equal(res.remainingChapters, 1);
  assert.equal(res.chaptersPerDayNeeded, 0.1);
});

test('accent color contrast computes legible ink on light & dark surfaces', () => {
  const lightYellow = computeAccentTokens('yellow', '#FFE100', 'light');
  assert.equal(lightYellow.solid, '#FFE100');
  assert.equal(lightYellow.onSolid, '#11110F');
  assert.ok(contrastRatio(lightYellow.ink, '#FFFFFF') >= 4.5);

  const customDark = computeAccentTokens('custom', '#1E3A8A', 'dark');
  assert.ok(contrastRatio(customDark.ink, '#191916') >= 4.5);
});

test('backup validation and merge preserves progress cleanly', () => {
  const invalid = parseAndValidateBackup('not-json');
  assert.equal(invalid.valid, false);

  const baseState: LedgerState = {
    version: 1,
    updatedAt: 100,
    chapterProgress: { c1: { completed: true, completedAt: 100 } },
    topicProgress: {},
    chapterMeta: { c1: { note: 'Keep me' } },
    exams: [{ id: 'e1', title: 'Board', date: '2028-04-02', boundPaperIds: [], boundChapterIds: [] }],
    studySessions: [],
    settings: {
      theme: 'light',
      accentPreset: 'yellow',
      customHex: '#FFE100',
      fourthSubject: 'both',
      activeExamId: 'e1',
      pomodoroFocusMin: 25,
      pomodoroBreakMin: 5,
    },
  };

  const incomingJson = JSON.stringify({
    ...baseState,
    chapterProgress: { c2: { completed: true, completedAt: 200 } },
    chapterMeta: { c2: { difficulty: 'hard' } },
  });

  const parsed = parseAndValidateBackup(incomingJson);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.summary?.completedChapters, 1);

  const merged = mergeLedgerStates(baseState, parsed.payload!);
  assert.equal(merged.chapterProgress.c1.completed, true);
  assert.equal(merged.chapterProgress.c2.completed, true);
  assert.equal(merged.chapterMeta.c1.note, 'Keep me');
  assert.equal(merged.chapterMeta.c2.difficulty, 'hard');
});

test('normalizeSyllabusData adapts full NCTB hscSyllabus.json cleanly', () => {
  const normalized = normalizeSyllabusData(rawFullSyllabus);
  assert.equal(normalized.subjects.length, 7);
  const all = flattenSyllabus(normalized);
  assert.ok(all.length > 100);
  const ict = normalized.subjects.find((s) => s.id === 'ict');
  assert.ok(ict);
  assert.equal(ict.papers.length, 1);
  assert.equal(ict.papers[0].isSinglePaper, true);
});
