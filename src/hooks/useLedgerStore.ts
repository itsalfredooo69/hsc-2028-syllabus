import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createInitialLedgerState,
  loadInitialLedgerState,
  persistLedgerToDexie,
  readLocalMirror,
  writeLocalMirrorSync,
} from '../db/ledgerDb';
import type {
  AppSettings,
  Chapter,
  ChapterMetaEntry,
  ExamEntry,
  LedgerState,
  StudySessionEntry,
  TopicTagKey,
} from '../types/syllabus';
import { applyThemeAndAccent } from '../utils/accent';
import {
  mergeLedgerStates,
  toggleSingleTopicState,
  toggleWholeChapterState,
} from '../utils/progress';

export function useLedgerStore() {
  const [state, setState] = useState<LedgerState>(() => {
    const mirror = readLocalMirror();
    return mirror ?? createInitialLedgerState();
  });
  const [hydrated, setHydrated] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number>(() => Date.now());
  const debounceRef = useRef<number | null>(null);

  // Hydrate from IndexedDB + mirror on mount
  useEffect(() => {
    let alive = true;
    loadInitialLedgerState().then((loaded) => {
      if (!alive) return;
      setState(loaded);
      setHydrated(true);
      setLastSavedAt(loaded.updatedAt || Date.now());
    });
    return () => {
      alive = false;
    };
  }, []);

  // Apply theme and accent CSS variables live without reload
  useEffect(() => {
    applyThemeAndAccent(
      state.settings.theme,
      state.settings.accentPreset,
      state.settings.customHex
    );
  }, [
    state.settings.theme,
    state.settings.accentPreset,
    state.settings.customHex,
  ]);

  // Dual-layer write: debounced 150ms localStorage mirror + Dexie IndexedDB
  const schedulePersist = useCallback((nextState: LedgerState) => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      writeLocalMirrorSync(nextState);
      void persistLedgerToDexie(nextState);
      setLastSavedAt(Date.now());
    }, 150);
  }, []);

  // Flush synchronously on pagehide/beforeunload so zero progress is ever lost
  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  useEffect(() => {
    const flush = () => {
      writeLocalMirrorSync(latestStateRef.current);
    };
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  const commit = useCallback(
    (updater: (prev: LedgerState) => LedgerState) => {
      setState((prev) => {
        const updated = updater(prev);
        const withTs: LedgerState = {
          ...updated,
          updatedAt: Date.now(),
        };
        schedulePersist(withTs);
        return withTs;
      });
    },
    [schedulePersist]
  );

  const toggleWholeChapter = useCallback(
    (chapter: Chapter) => {
      commit((prev) => {
        const res = toggleWholeChapterState(
          chapter,
          prev.chapterProgress,
          prev.topicProgress,
          Date.now()
        );
        return {
          ...prev,
          chapterProgress: res.chapterProgress,
          topicProgress: res.topicProgress,
        };
      });
    },
    [commit]
  );

  const toggleTopic = useCallback(
    (chapter: Chapter, topicId: string) => {
      commit((prev) => {
        const res = toggleSingleTopicState(
          chapter,
          topicId,
          prev.chapterProgress,
          prev.topicProgress,
          Date.now()
        );
        return {
          ...prev,
          chapterProgress: res.chapterProgress,
          topicProgress: res.topicProgress,
        };
      });
    },
    [commit]
  );

  const toggleTopicTag = useCallback(
    (topicId: string, tag: TopicTagKey) => {
      commit((prev) => {
        const current = prev.topicProgress[topicId] ?? { completed: false };
        return {
          ...prev,
          topicProgress: {
            ...prev.topicProgress,
            [topicId]: {
              ...current,
              [tag]: !current[tag],
            },
          },
        };
      });
    },
    [commit]
  );

  const updateChapterMeta = useCallback(
    (chapterId: string, patch: Partial<ChapterMetaEntry>) => {
      commit((prev) => {
        const current = prev.chapterMeta[chapterId] ?? {};
        return {
          ...prev,
          chapterMeta: {
            ...prev.chapterMeta,
            [chapterId]: {
              ...current,
              ...patch,
            },
          },
        };
      });
    },
    [commit]
  );

  const upsertExam = useCallback(
    (exam: ExamEntry) => {
      commit((prev) => {
        const exists = prev.exams.some((e) => e.id === exam.id);
        const exams = exists
          ? prev.exams.map((e) => (e.id === exam.id ? exam : e))
          : [...prev.exams, exam];
        return {
          ...prev,
          exams,
          settings: {
            ...prev.settings,
            activeExamId: exam.id,
          },
        };
      });
    },
    [commit]
  );

  const deleteExam = useCallback(
    (examId: string) => {
      commit((prev) => {
        const remaining = prev.exams.filter((e) => e.id !== examId);
        const nextActive =
          prev.settings.activeExamId === examId
            ? remaining[0]?.id ?? ''
            : prev.settings.activeExamId;
        return {
          ...prev,
          exams: remaining,
          settings: {
            ...prev.settings,
            activeExamId: nextActive,
          },
        };
      });
    },
    [commit]
  );

  const setActiveExam = useCallback(
    (examId: string) => {
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          activeExamId: examId,
        },
      }));
    },
    [commit]
  );

  const addStudySession = useCallback(
    (session: StudySessionEntry) => {
      commit((prev) => ({
        ...prev,
        studySessions: [session, ...prev.studySessions],
      }));
    },
    [commit]
  );

  const deleteStudySession = useCallback(
    (sessionId: string) => {
      commit((prev) => ({
        ...prev,
        studySessions: prev.studySessions.filter((s) => s.id !== sessionId),
      }));
    },
    [commit]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      }));
    },
    [commit]
  );

  const importState = useCallback(
    (incoming: LedgerState, mode: 'replace' | 'merge') => {
      commit((prev) => {
        if (mode === 'replace') {
          return {
            ...incoming,
            updatedAt: Date.now(),
          };
        }
        return mergeLedgerStates(prev, incoming);
      });
    },
    [commit]
  );

  const resetAllProgress = useCallback(() => {
    commit((prev) => {
      const fresh = createInitialLedgerState();
      return {
        ...fresh,
        exams: prev.exams,
        settings: prev.settings,
      };
    });
  }, [commit]);

  return {
    state,
    hydrated,
    lastSavedAt,
    toggleWholeChapter,
    toggleTopic,
    toggleTopicTag,
    updateChapterMeta,
    upsertExam,
    deleteExam,
    setActiveExam,
    addStudySession,
    deleteStudySession,
    updateSettings,
    importState,
    resetAllProgress,
  };
}
