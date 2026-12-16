import React from 'react';
import { Menu } from 'lucide-react';

interface HeaderBarProps {
  onOpenMobileSidebar: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({ onOpenMobileSidebar }) => {
  return (
    <div className="no-print lg:hidden px-4 pt-4">
      <button
        onClick={onOpenMobileSidebar}
        className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        title="Abrir menu lateral"
      >
        <Menu className="w-4 h-4 text-blue-600 dark:text-amber-300" />
        <span>Menu</span>
      </button>
    </div>
  );
};
