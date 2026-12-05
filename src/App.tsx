import { useState } from 'react';
import rawSyllabus from './data/hscSyllabus.json';
import type { ExamEntry, SyllabusData } from './types/syllabus';
import { normalizeSyllabusData } from './utils/normalizeSyllabus';
import { useLedgerStore } from './hooks/useLedgerStore';
import { useStudyTimer } from './hooks/useStudyTimer';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { TopBar, type ActiveTab } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { MiniTimerBar } from './components/MiniTimerBar';
import { OverviewView } from './views/OverviewView';
import { SyllabusView } from './views/SyllabusView';
import { TimelineView } from './views/TimelineView';
import { TimerView } from './views/TimerView';
import { AppearanceModal } from './components/AppearanceModal';
import { BackupModal } from './components/BackupModal';
import { ExamModal } from './components/ExamModal';

const syllabus: SyllabusData = normalizeSyllabusData(rawSyllabus);

export default function App() {
  const {
    state,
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
  } = useLedgerStore();

  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [selectedPaperId, setSelectedPaperId] = useState<string>('all');
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamEntry | undefined>(
    undefined
  );

  const timer = useStudyTimer({
    focusMinutes: state.settings.pomodoroFocusMin,
    breakMinutes: state.settings.pomodoroBreakMin,
    onSaveSession: addStudySession,
  });

  const handleNavigateToPaper = (_subjectId: string, paperId: string) => {
    setSelectedPaperId(paperId);
    setActiveTab('syllabus');
  };

  const handleOpenExamModal = (exam?: ExamEntry) => {
    setEditingExam(exam);
    setExamModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenBackup={() => setBackupOpen(true)}
        onOpenAppearance={() => setAppearanceOpen(true)}
      />

      <MiniTimerBar
        visible={activeTab !== 'timer' && (timer.isRunning || timer.elapsedSec > 0)}
        isRunning={timer.isRunning}
        displaySeconds={timer.displaySeconds}
        label={timer.selectedLabel}
        mode={timer.mode}
        phase={timer.phase}
        onToggleRun={timer.isRunning ? timer.pause : timer.start}
        onStopAndSave={timer.finishAndLog}
        onOpenTimer={() => setActiveTab('timer')}
      />

      {!isOnline && (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-1.5 text-center text-xs text-[var(--text-muted)]">
          Offline Mode — Local cache active
        </div>
      )}

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-12">
        {activeTab === 'overview' && (
          <OverviewView
            syllabus={syllabus}
            chapterProgress={state.chapterProgress}
            topicProgress={state.topicProgress}
            exams={state.exams}
            activeExamId={state.settings.activeExamId}
            fourthSubject={state.settings.fourthSubject}
            studySessions={state.studySessions}
            onSelectExam={setActiveExam}
            onOpenExamModal={handleOpenExamModal}
            onToggleWholeChapter={toggleWholeChapter}
            onNavigateToPaper={handleNavigateToPaper}
          />
        )}

        {activeTab === 'syllabus' && (
          <SyllabusView
            syllabus={syllabus}
            selectedPaperId={selectedPaperId}
            onSelectPaperId={setSelectedPaperId}
            chapterProgress={state.chapterProgress}
            topicProgress={state.topicProgress}
            chapterMeta={state.chapterMeta}
            onToggleWholeChapter={toggleWholeChapter}
            onToggleTopic={toggleTopic}
            onToggleTopicTag={toggleTopicTag}
            onUpdateMeta={updateChapterMeta}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineView
            syllabus={syllabus}
            chapterProgress={state.chapterProgress}
            topicProgress={state.topicProgress}
            chapterMeta={state.chapterMeta}
            studySessions={state.studySessions}
            onGoToSyllabus={() => setActiveTab('syllabus')}
          />
        )}

        {activeTab === 'timer' && (
          <TimerView
            syllabus={syllabus}
            mode={timer.mode}
            phase={timer.phase}
            isRunning={timer.isRunning}
            elapsedSec={timer.elapsedSec}
            displaySeconds={timer.displaySeconds}
            focusMin={state.settings.pomodoroFocusMin}
            breakMin={state.settings.pomodoroBreakMin}
            selectedSubjectId={timer.selectedSubjectId}
            selectedChapterId={timer.selectedChapterId}
            studySessions={state.studySessions}
            onSwitchMode={timer.switchMode}
            onSwitchPhase={timer.switchPhase}
            onUpdatePomodoroPreset={(focusMin, breakMin) => {
              timer.reset();
              updateSettings({
                pomodoroFocusMin: focusMin,
                pomodoroBreakMin: breakMin,
              });
            }}
            onStart={timer.start}
            onPause={timer.pause}
            onReset={timer.reset}
            onFinishAndLog={timer.finishAndLog}
            onSetAssociation={timer.setAssociation}
            onDeleteSession={deleteStudySession}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <AppearanceModal
        open={appearanceOpen}
        settings={state.settings}
        onClose={() => setAppearanceOpen(false)}
        onUpdateSettings={updateSettings}
      />

      <BackupModal
        open={backupOpen}
        state={state}
        lastSavedAt={lastSavedAt}
        onClose={() => setBackupOpen(false)}
        onImport={importState}
        onResetProgress={resetAllProgress}
      />

      <ExamModal
        open={examModalOpen}
        editingExam={editingExam}
        syllabus={syllabus}
        canDelete={state.exams.length > 1}
        onClose={() => setExamModalOpen(false)}
        onSave={upsertExam}
        onDelete={deleteExam}
      />
    </div>
  );
}
