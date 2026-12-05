import React from 'react';
import { BookOpen, CalendarClock, LayoutDashboard, Timer } from 'lucide-react';
import type { ActiveTab } from './TopBar';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const TABS: {
  id: ActiveTab;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'syllabus', label: 'Syllabus', Icon: BookOpen },
  { id: 'timeline', label: 'Timeline', Icon: CalendarClock },
  { id: 'timer', label: 'Timer', Icon: Timer },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-card)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid h-14 grid-cols-4 items-center">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                isActive
                  ? 'text-[var(--text-main)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-4 right-4 h-[2px] bg-[var(--accent-solid)]"
                />
              )}
              <Icon
                className={`h-[19px] w-[19px] ${
                  isActive ? 'text-[var(--accent-ink)]' : 'text-[var(--text-muted)]'
                }`}
                strokeWidth={1.25}
              />
              <span className="text-[11px] font-medium leading-none tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
