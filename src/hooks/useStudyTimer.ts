import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudySessionEntry } from '../types/syllabus';

export type TimerMode = 'pomodoro' | 'stopwatch';
export type PomodoroPhase = 'focus' | 'break';

interface UseStudyTimerOptions {
  focusMinutes: number;
  breakMinutes: number;
  onSaveSession: (session: StudySessionEntry) => void;
}

export function useStudyTimer({
  focusMinutes,
  breakMinutes,
  onSaveSession,
}: UseStudyTimerOptions) {
  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [selectedLabel, setSelectedLabel] = useState<string>('General Study');

  const runStartMsRef = useRef<number | null>(null);
  const accumulatedSecRef = useRef<number>(0);
  const sessionStartedAtRef = useRef<number | null>(null);

  const targetSec =
    mode === 'pomodoro'
      ? (phase === 'focus' ? focusMinutes : breakMinutes) * 60
      : 0;

  // Update tick while running
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      if (runStartMsRef.current === null) return;
      const delta = Math.floor((Date.now() - runStartMsRef.current) / 1000);
      const total = accumulatedSecRef.current + Math.max(0, delta);
      setElapsedSec(total);

      if (mode === 'pomodoro' && total >= targetSec && targetSec > 0) {
        // Complete Pomodoro phase
        setIsRunning(false);
        runStartMsRef.current = null;
        accumulatedSecRef.current = targetSec;
        setElapsedSec(targetSec);

        if (phase === 'focus') {
          const endedAt = Date.now();
          onSaveSession({
            id: `sess-${endedAt}`,
            mode: 'pomodoro',
            durationSec: targetSec,
            startedAt: sessionStartedAtRef.current ?? endedAt - targetSec * 1000,
            endedAt,
            subjectId: selectedSubjectId || undefined,
            chapterId: selectedChapterId || undefined,
            label: selectedLabel || 'General Study',
          });
          sessionStartedAtRef.current = null;
          accumulatedSecRef.current = 0;
          setElapsedSec(0);
          setPhase('break');
        } else {
          accumulatedSecRef.current = 0;
          setElapsedSec(0);
          setPhase('focus');
        }
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [
    isRunning,
    mode,
    phase,
    targetSec,
    onSaveSession,
    selectedSubjectId,
    selectedChapterId,
    selectedLabel,
  ]);

  const start = useCallback(() => {
    if (isRunning) return;
    if (sessionStartedAtRef.current === null) {
      sessionStartedAtRef.current = Date.now();
    }
    runStartMsRef.current = Date.now();
    setIsRunning(true);
  }, [isRunning]);

  const pause = useCallback(() => {
    if (!isRunning) return;
    if (runStartMsRef.current !== null) {
      const delta = Math.floor((Date.now() - runStartMsRef.current) / 1000);
      accumulatedSecRef.current += Math.max(0, delta);
      setElapsedSec(accumulatedSecRef.current);
    }
    runStartMsRef.current = null;
    setIsRunning(false);
  }, [isRunning]);

  const reset = useCallback(() => {
    setIsRunning(false);
    runStartMsRef.current = null;
    accumulatedSecRef.current = 0;
    sessionStartedAtRef.current = null;
    setElapsedSec(0);
  }, []);

  const switchMode = useCallback((nextMode: TimerMode) => {
    setIsRunning(false);
    runStartMsRef.current = null;
    accumulatedSecRef.current = 0;
    sessionStartedAtRef.current = null;
    setElapsedSec(0);
    setPhase('focus');
    setMode(nextMode);
  }, []);

  const switchPhase = useCallback((nextPhase: PomodoroPhase) => {
    setIsRunning(false);
    runStartMsRef.current = null;
    accumulatedSecRef.current = 0;
    sessionStartedAtRef.current = null;
    setElapsedSec(0);
    setPhase(nextPhase);
  }, []);

  const finishAndLog = useCallback(() => {
    let total = accumulatedSecRef.current;
    if (isRunning && runStartMsRef.current !== null) {
      total += Math.floor((Date.now() - runStartMsRef.current) / 1000);
    }
    if (total < 10) {
      reset();
      return false;
    }
    const endedAt = Date.now();
    onSaveSession({
      id: `sess-${endedAt}`,
      mode,
      durationSec: total,
      startedAt: sessionStartedAtRef.current ?? endedAt - total * 1000,
      endedAt,
      subjectId: selectedSubjectId || undefined,
      chapterId: selectedChapterId || undefined,
      label: selectedLabel || 'General Study',
    });
    reset();
    return true;
  }, [
    isRunning,
    mode,
    onSaveSession,
    reset,
    selectedChapterId,
    selectedLabel,
    selectedSubjectId,
  ]);

  const setAssociation = useCallback(
    (subjectId: string, chapterId: string, label: string) => {
      setSelectedSubjectId(subjectId);
      setSelectedChapterId(chapterId);
      setSelectedLabel(label || 'General Study');
    },
    []
  );

  const displaySeconds =
    mode === 'pomodoro' ? Math.max(0, targetSec - elapsedSec) : elapsedSec;

  return {
    mode,
    phase,
    isRunning,
    elapsedSec,
    displaySeconds,
    targetSec,
    selectedSubjectId,
    selectedChapterId,
    selectedLabel,
    start,
    pause,
    reset,
    switchMode,
    switchPhase,
    finishAndLog,
    setAssociation,
  };
}
