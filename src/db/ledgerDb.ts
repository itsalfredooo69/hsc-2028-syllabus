import Dexie, { type Table } from 'dexie';
import type { ExamEntry, LedgerState } from '../types/syllabus';

export const LOCAL_MIRROR_KEY = 'hsc_ledger_mirror_v1';
const DB_RECORD_ID = 'primary_ledger';

interface LedgerRow {
  id: string;
  state: LedgerState;
}

class HscLedgerDatabase extends Dexie {
  ledger!: Table<LedgerRow, string>;

  constructor() {
    super('HscAcademicSyllabus2026DB');
    this.version(1).stores({
      ledger: 'id',
    });
  }
}

const db = new HscLedgerDatabase();

export function createDefaultExams(): ExamEntry[] {
  return [
    {
      id: 'college-test-exam',
      title: 'College Test Exam',
      date: '2027-10-15',
      boundPaperIds: ['physics-1st', 'chemistry-1st'],
      boundChapterIds: [],
      isDefault: true,
    },
    {
      id: 'hsc-2028-board-final',
      title: 'HSC 2028 Board Final',
      date: '2028-04-02',
      boundPaperIds: [],
      boundChapterIds: [],
      isDefault: true,
    },
  ];
}

export function createInitialLedgerState(): LedgerState {
  const exams = createDefaultExams();
  return {
    version: 1,
    updatedAt: Date.now(),
    chapterProgress: {},
    topicProgress: {},
    chapterMeta: {},
    exams,
    studySessions: [],
    settings: {
      theme: 'light',
      accentPreset: 'yellow',
      customHex: '#FFE100',
      fourthSubject: 'both',
      activeExamId: exams[1].id,
      pomodoroFocusMin: 25,
      pomodoroBreakMin: 5,
    },
  };
}

export function readLocalMirror(): LedgerState | null {
  try {
    const raw = localStorage.getItem(LOCAL_MIRROR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LedgerState;
    if (parsed && typeof parsed === 'object' && parsed.settings) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeLocalMirrorSync(state: LedgerState): void {
  try {
    localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota edge cases silently
  }
}

export async function requestPersistentStorage(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // Silent no-op when unsupported
  }
}

export async function loadInitialLedgerState(): Promise<LedgerState> {
  void requestPersistentStorage();

  const mirror = readLocalMirror();
  let dexieState: LedgerState | null = null;

  try {
    const row = await db.ledger.get(DB_RECORD_ID);
    if (row && row.state && row.state.settings) {
      dexieState = row.state;
    }
  } catch {
    // IndexedDB unavailable or blocked; fall back to mirror
  }

  let chosen: LedgerState;
  if (dexieState && mirror) {
    chosen =
      (dexieState.updatedAt ?? 0) >= (mirror.updatedAt ?? 0)
        ? dexieState
        : mirror;
  } else if (dexieState) {
    chosen = dexieState;
  } else if (mirror) {
    chosen = mirror;
  } else {
    chosen = createInitialLedgerState();
  }

  // Ensure both layers are synced on startup
  writeLocalMirrorSync(chosen);
  try {
    await db.ledger.put({ id: DB_RECORD_ID, state: chosen });
  } catch {
    // Mirror already written
  }

  return chosen;
}

export async function persistLedgerToDexie(state: LedgerState): Promise<void> {
  try {
    await db.ledger.put({ id: DB_RECORD_ID, state });
  } catch {
    // localStorage mirror keeps data safe
  }
}
