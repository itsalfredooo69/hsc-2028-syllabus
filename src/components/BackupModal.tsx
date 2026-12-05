import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { LedgerState } from '../types/syllabus';
import {
  buildBackupPayload,
  parseAndValidateBackup,
} from '../utils/progress';

interface BackupModalProps {
  open: boolean;
  state: LedgerState;
  lastSavedAt: number;
  onClose: () => void;
  onImport: (incoming: LedgerState, mode: 'replace' | 'merge') => void;
  onResetProgress: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  state,
  lastSavedAt,
  onClose,
  onImport,
  onResetProgress,
}) => {
  const [copied, setCopied] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsedPreview = useMemo(() => {
    if (!pasteText.trim()) return null;
    return parseAndValidateBackup(pasteText);
  }, [pasteText]);

  if (!open) return null;

  const savedTimeLabel = new Date(lastSavedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleDownloadBackup = () => {
    const payload = buildBackupPayload(state);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const day = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `hsc-syllabus-backup-${day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    const payload = buildBackupPayload(state);
    const json = JSON.stringify(payload, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setPasteText(json);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPasteText(reader.result);
        setImportNotice('');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = (mode: 'replace' | 'merge') => {
    if (!parsedPreview?.valid || !parsedPreview.payload) return;
    onImport(parsedPreview.payload, mode);
    setPasteText('');
    setImportNotice(
      mode === 'replace'
        ? 'Backup restored (Replace All).'
        : 'Backup merged safely with current progress.'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-[12px] sm:rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
          <div>
            <h2
              id="backup-modal-title"
              className="text-base font-medium text-[var(--text-main)]"
            >
              Data &amp; Backup
            </h2>
            <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)] tabular-nums">
              Auto-cached locally · Last saved {savedTimeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Backup Modal"
            className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.25} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* Export Everything */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-medium text-[var(--text-main)]">
              Export All Data
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              সব অধ্যায়/টপিক স্ট্যাটাস, নোট, টার্গেট ডেট, পরীক্ষা, টাইমার লগ ও থিম সেটিংস একটি JSON ফাইলে সংরক্ষণ করুন।
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--accent-solid)] px-4 text-xs font-medium text-[var(--accent-on-solid)] cursor-pointer"
              >
                <Download className="h-4 w-4" strokeWidth={1.25} />
                <span>Export All Data (.json)</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyJson()}
                className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[var(--status-success)]" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.25} />
                )}
                <span>{copied ? 'Copied!' : 'Copy Full Backup JSON'}</span>
              </button>
            </div>
          </section>

          {/* Import Backup */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[var(--text-main)]">
                Import Backup
              </h3>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.25} />
                <span>Upload .json File</span>
              </button>
            </div>

            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                setImportNotice('');
              }}
              placeholder="অথবা এখানে Backup JSON পেস্ট করুন..."
              aria-label="Paste backup JSON"
              className="w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-mono-num text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
            />

            {importNotice && (
              <p className="rounded-[6px] border border-[var(--status-success)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--status-success)]">
                {importNotice}
              </p>
            )}

            {parsedPreview && !parsedPreview.valid && (
              <p className="rounded-[6px] border border-[var(--status-danger)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--status-danger)]">
                {parsedPreview.error}
              </p>
            )}

            {parsedPreview?.valid && parsedPreview.summary && (
              <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-3">
                <div className="text-xs text-[var(--text-main)]">
                  Backup Preview:{' '}
                  <span className="font-mono-num tabular-nums">
                    {parsedPreview.summary.completedChapters} chapters ·{' '}
                    {parsedPreview.summary.completedTopics} topics ·{' '}
                    {parsedPreview.summary.notesCount} notes ·{' '}
                    {parsedPreview.summary.examsCount} exams ·{' '}
                    {parsedPreview.summary.sessionsCount} sessions
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmImport('replace')}
                    className="h-9 rounded-[6px] bg-[var(--accent-solid)] px-4 text-xs font-medium text-[var(--accent-on-solid)] cursor-pointer"
                  >
                    Replace All
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmImport('merge')}
                    className="h-9 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    Safe Merge
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Reset Progress (Double Confirmation) */}
          <section className="border-t border-[var(--border-hairline)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-medium text-[var(--text-main)]">
                  Reset Progress
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  শুধু সম্পন্ন অধ্যায়, নোট ও স্টাডি সেশন মুছে ফেলবে (থিম ও পরীক্ষা থাকবে)
                </p>
              </div>

              {!confirmResetStep ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--status-danger)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.25} />
                  <span>Reset Progress</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmResetStep(false)}
                    className="h-9 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-main)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmResetStep(false);
                      setImportNotice('All syllabus progress reset.');
                    }}
                    className="h-9 rounded-[6px] border border-[var(--status-danger)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--status-danger)] cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
