import React, { useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import type { ExamEntry, SyllabusData } from '../types/syllabus';

interface ExamModalProps {
  open: boolean;
  editingExam?: ExamEntry;
  syllabus: SyllabusData;
  canDelete: boolean;
  onClose: () => void;
  onSave: (exam: ExamEntry) => void;
  onDelete: (examId: string) => void;
}

export const ExamModal: React.FC<ExamModalProps> = ({
  open,
  editingExam,
  syllabus,
  canDelete,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2027-10-15');
  const [boundPaperIds, setBoundPaperIds] = useState<string[]>([]);
  const [boundChapterIds, setBoundChapterIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingExam) {
      setTitle(editingExam.title);
      setDate(editingExam.date);
      setBoundPaperIds(editingExam.boundPaperIds);
      setBoundChapterIds(editingExam.boundChapterIds);
    } else {
      setTitle('');
      setDate('2027-06-15');
      setBoundPaperIds([]);
      setBoundChapterIds([]);
    }
  }, [open, editingExam]);

  if (!open) return null;

  const togglePaper = (paperId: string) => {
    setBoundPaperIds((prev) =>
      prev.includes(paperId)
        ? prev.filter((id) => id !== paperId)
        : [...prev, paperId]
    );
  };

  const toggleChapter = (chapterId: string) => {
    setBoundChapterIds((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Exam name is required.');
      return;
    }
    if (!date) {
      setError('Exam date is required.');
      return;
    }
    onSave({
      id: editingExam?.id ?? `exam-${Date.now()}`,
      title: cleanTitle,
      date,
      boundPaperIds,
      boundChapterIds,
      isDefault: editingExam?.isDefault,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-[12px] sm:rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
          <div>
            <h2
              id="exam-modal-title"
              className="text-base font-medium text-[var(--text-main)]"
            >
              {editingExam ? 'Edit Exam & Syllabus Scope' : 'Create New Exam'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              পরীক্ষার নাম, তারিখ ও নির্ধারিত সিলেবাস নির্বাচন করুন
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Exam Modal"
            className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.25} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {error && (
            <p className="rounded-[6px] border border-[var(--status-danger)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--status-danger)]">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label
                htmlFor="exam-title-input"
                className="block text-xs text-[var(--text-muted)] mb-1"
              >
                Exam Title
              </label>
              <input
                id="exam-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pre-Test Exam 2027"
                className="h-10 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="exam-date-input"
                className="block text-xs text-[var(--text-muted)] mb-1"
              >
                Exam Date
              </label>
              <input
                id="exam-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono-num text-xs text-[var(--text-main)]"
              />
            </div>
          </div>

          {/* Syllabus Scope Binding */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-main)]">
                Bind Papers or Specific Chapters
              </span>
              <button
                type="button"
                onClick={() => {
                  setBoundPaperIds([]);
                  setBoundChapterIds([]);
                }}
                className="text-xs text-[var(--accent-ink)] hover:underline cursor-pointer"
              >
                Use Full Syllabus (Clear Scope)
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              কোনো Paper বা অধ্যায় সিলেক্ট না করলে পুরো সিলেবাসকে এই পরীক্ষার সিলেবাস হিসেবে ধরা হবে।
            </p>

            <div className="space-y-3">
              {syllabus.subjects.map((subject) =>
                subject.papers.map((paper) => {
                  const paperChecked = boundPaperIds.includes(paper.id);
                  return (
                    <div
                      key={paper.id}
                      className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                    >
                      <button
                        type="button"
                        onClick={() => togglePaper(paper.id)}
                        className="flex w-full items-center gap-2.5 text-left cursor-pointer"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                            paperChecked
                              ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-card)]'
                          }`}
                        >
                          {paperChecked && (
                            <Check className="h-3 w-3" strokeWidth={1.75} />
                          )}
                        </span>
                        <span className="text-xs font-medium text-[var(--text-main)]">
                          {paper.titleBn || paper.title} (All {paper.chapters.length} chapters)
                        </span>
                      </button>

                      {!paperChecked && (
                        <div className="mt-2.5 grid grid-cols-1 gap-1.5 pl-6 sm:grid-cols-2">
                          {paper.chapters.map((ch) => {
                            const chChecked = boundChapterIds.includes(ch.id);
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => toggleChapter(ch.id)}
                                className="flex items-center gap-2 py-1 text-left cursor-pointer"
                              >
                                <span
                                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
                                    chChecked
                                      ? 'border-transparent bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                                      : 'border-[var(--border-hairline)] bg-[var(--bg-card)]'
                                  }`}
                                >
                                  {chChecked && (
                                    <Check className="h-2.5 w-2.5" strokeWidth={1.75} />
                                  )}
                                </span>
                                <span className="truncate text-xs text-[var(--text-muted)]">
                                  {ch.number}. {ch.titleBn || ch.title}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-5 py-3.5">
          <div>
            {editingExam && canDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingExam.id);
                  onClose();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] px-3 text-xs text-[var(--status-danger)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.25} />
                <span>Delete</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-[6px] bg-[var(--accent-solid)] px-5 text-xs font-medium text-[var(--accent-on-solid)] cursor-pointer"
            >
              Save Exam
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
