import React from 'react';
import { Pause, Play, Square } from 'lucide-react';
import { formatDurationCompact } from '../utils/progress';

interface MiniTimerBarProps {
  visible: boolean;
  isRunning: boolean;
  displaySeconds: number;
  label: string;
  mode: 'pomodoro' | 'stopwatch';
  phase: 'focus' | 'break';
  onToggleRun: () => void;
  onStopAndSave: () => void;
  onOpenTimer: () => void;
}

export const MiniTimerBar: React.FC<MiniTimerBarProps> = ({
  visible,
  isRunning,
  displaySeconds,
  label,
  mode,
  phase,
  onToggleRun,
  onStopAndSave,
  onOpenTimer,
}) => {
  if (!visible) return null;

  return (
    <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <button
          type="button"
          onClick={onOpenTimer}
          className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
        >
          <span className="inline-flex h-6 items-center rounded-[4px] bg-[var(--accent-solid)] px-2 font-mono-num text-xs font-medium text-[var(--accent-on-solid)] tabular-nums">
            {formatDurationCompact(displaySeconds)}
          </span>
          <span className="truncate text-xs text-[var(--text-main)]">
            {mode === 'pomodoro'
              ? phase === 'focus'
                ? 'Pomodoro Focus'
                : 'Break'
              : 'Stopwatch'}{' '}
            · {label}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleRun}
            aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-main)] hover:bg-[var(--bg-canvas)] cursor-pointer"
          >
            {isRunning ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.25} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.25} />
            )}
          </button>
          <button
            type="button"
            onClick={onStopAndSave}
            aria-label="Stop and save study session"
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-canvas)] cursor-pointer"
          >
            <Square className="h-3 w-3" strokeWidth={1.25} />
            <span>Log</span>
          </button>
        </div>
      </div>
    </div>
  );
};
