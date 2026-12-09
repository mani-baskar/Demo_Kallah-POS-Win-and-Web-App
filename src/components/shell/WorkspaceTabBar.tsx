import { Plus, X } from 'lucide-react';
import { PosModuleId, getModuleById } from '../../data/moduleRegistry';
import { BRANCH_INFO } from '../../data/mockCustomers';
import { ActorRole } from '../../types/customers';

interface WorkspaceTabBarProps {
  openTabs: PosModuleId[];
  activeModule: PosModuleId;
  role: ActorRole;
  onSelectTab: (id: PosModuleId) => void;
  onCloseTab: (id: PosModuleId) => void;
  onOpenLauncher: () => void;
}

export function WorkspaceTabBar({
  openTabs,
  activeModule,
  role,
  onSelectTab,
  onCloseTab,
  onOpenLauncher,
}: WorkspaceTabBarProps) {
  return (
    <div className="h-9 shrink-0 bg-slate-100 dark:bg-[#090E1A] border-b border-slate-200 dark:border-slate-800 px-2 flex items-end justify-between gap-4 select-none">
      {/* Open Multi-Module Workspace Tabs (Windows Fluent / VS Code style) */}
      <div className="flex items-end gap-1 min-w-0 overflow-x-auto h-full pt-1">
        {openTabs.map((tabId) => {
          const mod = getModuleById(tabId);
          const Icon = mod.icon;
          const isActive = tabId === activeModule;
          return (
            <div
              key={tabId}
              className={`group flex items-center gap-1.5 h-8 px-3 rounded-t-lg text-xs transition-colors shrink-0 border-x border-t ${
                isActive
                  ? 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-semibold -mb-px'
                  : 'bg-transparent border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTab(tabId)}
                className="flex items-center gap-1.5 whitespace-nowrap"
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-blue-700 dark:text-blue-400' : 'opacity-70'
                  }`}
                />
                <span>{mod.title}</span>
              </button>
              {openTabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tabId);
                  }}
                  aria-label={`Close ${mod.title} tab`}
                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 opacity-60 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onOpenLauncher}
          title="Open another module tab (Ctrl+M)"
          className="h-7 w-7 mb-0.5 rounded-md flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Compact Desktop Window Context */}
      <div className="hidden lg:flex items-center gap-2.5 pb-2 pr-2 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
        <span className="font-display font-semibold text-slate-700 dark:text-slate-300">
          Kallah POS
        </span>
        <span className="text-slate-300 dark:text-slate-700">·</span>
        <span>{BRANCH_INFO.branchName}</span>
        <span className="text-slate-300 dark:text-slate-700">·</span>
        <span className="font-mono text-slate-600 dark:text-slate-300">
          {role === 'SUPERVISOR' ? 'Supervisor' : 'Cashier'}
        </span>
      </div>
    </div>
  );
}
