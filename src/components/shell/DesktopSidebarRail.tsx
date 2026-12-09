import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  LayoutGrid,
  Moon,
  RotateCcw,
  Search,
  Shield,
  Sun,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import {
  KALLAH_MODULES,
  MODULE_GROUPS,
  PosModuleId,
  getModuleById,
} from '../../data/moduleRegistry';
import { BRANCH_INFO } from '../../data/mockCustomers';

export interface ActiveSubModuleItem {
  id: string;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutGrid;
  badge?: string | null;
  isAlert?: boolean;
}

interface DesktopSidebarRailProps {
  activeModule: PosModuleId;
  pinnedModules: PosModuleId[];
  sidebarCollapsed: boolean;
  subModules: ActiveSubModuleItem[];
  activeSubModuleId: string;
  moduleAlertDots: Partial<Record<PosModuleId, boolean>>;
  role: ActorRole;
  isDark: boolean;
  onSelectModule: (id: PosModuleId) => void;
  onSelectSubModule: (id: string) => void;
  onOpenLauncher: () => void;
  onToggleRole: (role: ActorRole) => void;
  onToggleDark: () => void;
  onResetDemo: () => void;
}

export function DesktopSidebarRail({
  activeModule,
  pinnedModules,
  sidebarCollapsed,
  subModules,
  activeSubModuleId,
  moduleAlertDots,
  role,
  isDark,
  onSelectModule,
  onSelectSubModule,
  onOpenLauncher,
  onToggleRole,
  onToggleDark,
  onResetDemo,
}: DesktopSidebarRailProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentModule = getModuleById(activeModule);
  const CurrentIcon = currentModule.icon;

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!switcherOpen) return;
    const onDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwitcherOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [switcherOpen]);

  const filteredSwitcherModules = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    return KALLAH_MODULES.filter(
      (m) =>
        !q ||
        `${m.title} ${m.group} ${m.description}`.toLowerCase().includes(q),
    );
  }, [switcherQuery]);

  // Always show pinned modules in the slim Activity Rail, plus activeModule if unpinned
  const railModules = useMemo(() => {
    const ids = [...pinnedModules];
    if (!ids.includes(activeModule)) ids.push(activeModule);
    return ids.map(getModuleById);
  }, [pinnedModules, activeModule]);

  return (
    <div className="flex shrink-0 h-full">
      {/* LAYER 1: Slim 56px Windows Activity Rail (Scales cleanly to 15-30+ modules) */}
      <aside
        aria-label="Pinned POS modules"
        className="w-[56px] shrink-0 bg-[#0F172A] dark:bg-[#070B14] border-r border-slate-800 flex flex-col items-center justify-between py-2.5 select-none"
      >
        <div className="flex flex-col items-center gap-2 w-full">
          {/* Brand Monogram */}
          <button
            type="button"
            onClick={onOpenLauncher}
            title="Kallah POS · Open All 15 Modules (Ctrl+M)"
            className="h-9 w-9 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm flex items-center justify-center transition-colors shadow-xs"
          >
            K
          </button>

          {/* All 15+ Modules Hub Button */}
          <button
            type="button"
            onClick={onOpenLauncher}
            title="All Modules Hub (Ctrl+M)"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/90 transition-colors"
          >
            <LayoutGrid className="w-[18px] h-[18px]" />
          </button>

          <div className="w-6 h-px bg-slate-800 my-0.5" />

          {/* Pinned Modules Strip */}
          <div className="flex flex-col items-center gap-1.5 w-full px-1.5 overflow-y-auto max-h-[calc(100vh-230px)]">
            {railModules.map((mod) => {
              const Icon = mod.icon;
              const isActive = mod.id === activeModule;
              const hasAlert = Boolean(moduleAlertDots[mod.id]);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectModule(mod.id)}
                  title={`${mod.title}${mod.isBuilt ? '' : ' (Planned)'}`}
                  className={`relative w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-blue-600/20 text-blue-400'
                      : mod.isBuilt
                        ? 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r bg-blue-500" />
                  )}
                  <Icon className="w-[18px] h-[18px]" />
                  {hasAlert && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Rail Utilities */}
        <div className="flex flex-col items-center gap-1.5 w-full pt-2 border-t border-slate-800/90">
          <button
            type="button"
            onClick={onToggleDark}
            title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            title="Reset Demo Data Snapshot"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* LAYER 2: Collapsible Contextual Module Sub-Navigation Sidebar */}
      {!sidebarCollapsed && (
        <aside className="w-[232px] shrink-0 bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex flex-col min-h-0">
            {/* Searchable 15-Module Switcher Trigger */}
            <div ref={dropdownRef} className="relative p-3 border-b border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen((v) => !v);
                  setSwitcherQuery('');
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors text-left"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="h-7 w-7 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <CurrentIcon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {currentModule.title}
                    </span>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 truncate">
                      {currentModule.group}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Grouped 15+ Module Dropdown Popover */}
              {switcherOpen && (
                <div className="absolute left-3 right-3 top-[calc(100%-4px)] z-40 mt-1 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
                  <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={switcherQuery}
                        onChange={(e) => setSwitcherQuery(e.target.value)}
                        placeholder="Switch module (15+)..."
                        autoFocus
                        className="w-full pl-8 pr-2.5 py-1.5 rounded-md text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="max-h-[340px] overflow-y-auto p-1.5 space-y-2">
                    {MODULE_GROUPS.map((grp) => {
                      const items = filteredSwitcherModules.filter(
                        (m) => m.group === grp.id,
                      );
                      if (items.length === 0) return null;
                      return (
                        <div key={grp.id}>
                          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            {grp.label}
                          </div>
                          {items.map((mod) => {
                            const MIcon = mod.icon;
                            const isCur = mod.id === activeModule;
                            return (
                              <button
                                key={mod.id}
                                type="button"
                                onClick={() => {
                                  onSelectModule(mod.id);
                                  setSwitcherOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs transition-colors ${
                                  isCur
                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <MIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                  <span className="truncate">{mod.title}</span>
                                </span>
                                <span
                                  className={`text-[10px] font-mono shrink-0 ${
                                    mod.isBuilt
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {mod.isBuilt ? 'LIVE' : 'NEXT'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                    <button
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false);
                        onOpenLauncher();
                      }}
                      className="w-full py-1.5 rounded-md text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                    >
                      Open Full 15-Module Hub (Ctrl+M)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Active Module's 3-4 Consolidated Sub-Modules */}
            <nav aria-label={`${currentModule.title} sub-modules`} className="px-2.5 py-3 space-y-1 overflow-y-auto">
              <div className="px-2.5 pb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                <span>Workspaces</span>
                <span className="font-mono">Alt+1–{subModules.length}</span>
              </div>
              {subModules.map((item) => {
                const Icon = item.icon;
                const isActive = activeSubModuleId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSubModule(item.id)}
                    className={`w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-start gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isActive
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="min-w-0">
                        <span
                          className={`block text-xs truncate ${
                            isActive ? 'font-semibold' : 'font-medium'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="block text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                          {item.caption}
                        </span>
                      </span>
                    </span>
                    {item.badge && (
                      <span
                        className={`text-[11px] font-mono tabular-nums shrink-0 mt-0.5 ${
                          item.isAlert
                            ? 'text-amber-700 dark:text-amber-400 font-semibold'
                            : isActive
                              ? 'text-blue-700 dark:text-blue-300'
                              : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer: Branch Info + Role Policy Switch */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-900/40">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 font-medium">
                  <Shield className="w-3 h-3" />
                  Role Policy
                </span>
                <span className="font-mono">{role === 'SUPERVISOR' ? 'Full' : 'Counter'}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => onToggleRole('SUPERVISOR')}
                  className={`py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                    role === 'SUPERVISOR'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Supervisor
                </button>
                <button
                  type="button"
                  onClick={() => onToggleRole('CASHIER')}
                  className={`py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                    role === 'CASHIER'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Cashier
                </button>
              </div>
            </div>

            <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
              <span className="truncate">{BRANCH_INFO.branchName}</span>
              <span className="font-mono shrink-0">{BRANCH_INFO.branchCode}</span>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
