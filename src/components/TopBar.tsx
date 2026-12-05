import React from 'react';
import { HardDrive, Palette } from 'lucide-react';

export type ActiveTab = 'overview' | 'syllabus' | 'timeline' | 'timer';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenBackup: () => void;
  onOpenAppearance: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'syllabus', label: 'Syllabus' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'timer', label: 'Timer' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenBackup,
  onOpenAppearance,
}) => {
  return (
    <header className="sticky top-0 z-30 h-12 md:h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Zone 1: Brand Lockup */}
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="text-left font-display text-lg sm:text-xl font-normal tracking-tight text-[var(--text-main)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          HSC Syllabus • ২০২৬–২৭
        </button>

        {/* Zone 2: Desktop Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 text-sm font-normal whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[var(--text-main)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-solid)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact Utility Triggers */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBackup}
            aria-label="Data and Backup"
            className="inline-flex h-9 sm:h-9 min-w-[40px] items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HardDrive className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.25} />
            <span className="hidden sm:inline">Data &amp; Backup</span>
          </button>

          <button
            type="button"
            onClick={onOpenAppearance}
            aria-label="Theme and Appearance"
            className="inline-flex h-9 min-w-[40px] items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[2px] border border-[var(--border-hairline)]"
              style={{ backgroundColor: 'var(--accent-solid)' }}
            />
            <Palette className="h-4 w-4 text-[var(--text-muted)] sm:hidden" strokeWidth={1.25} />
            <span className="hidden sm:inline">Theme</span>
          </button>
        </div>
      </div>
    </header>
  );
};
