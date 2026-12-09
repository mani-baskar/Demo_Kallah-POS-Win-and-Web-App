import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Pin, PinOff, Search, X } from 'lucide-react';
import {
  KALLAH_MODULES,
  MODULE_GROUPS,
  ModuleGroupId,
  PosModuleId,
} from '../../data/moduleRegistry';

interface ModuleLauncherModalProps {
  open: boolean;
  activeModule: PosModuleId;
  pinnedModules: PosModuleId[];
  liveSummaryByModule: Partial<Record<PosModuleId, string>>;
  onClose: () => void;
  onOpenModule: (id: PosModuleId) => void;
  onTogglePin: (id: PosModuleId) => void;
}

export function ModuleLauncherModal({
  open,
  activeModule,
  pinnedModules,
  liveSummaryByModule,
  onClose,
  onOpenModule,
  onTogglePin,
}: ModuleLauncherModalProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'ALL' | ModuleGroupId>('ALL');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setGroupFilter('ALL');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KALLAH_MODULES.filter((m) => {
      if (groupFilter !== 'ALL' && m.group !== groupFilter) return false;
      if (!q) return true;
      return `${m.title} ${m.group} ${m.description} ${m.plannedSubModules.map((s) => s.label).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, groupFilter]);

  const builtCount = KALLAH_MODULES.filter((m) => m.isBuilt).length;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[6vh] bg-slate-950/50 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kallah POS Module Hub"
        className="w-full max-w-4xl max-h-[84vh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Search & Title Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              All Kallah POS Modules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {builtCount} of {KALLAH_MODULES.length} modules live · Pin your daily modules to the left Activity Rail
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-1 max-w-sm justify-end">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all 15+ modules..."
                autoFocus
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close module launcher"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Domain Filter Bar */}
        <div className="px-5 py-2.5 bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setGroupFilter('ALL')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                groupFilter === 'ALL'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              All Domains ({KALLAH_MODULES.length})
            </button>
            {MODULE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  groupFilter === g.id
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Shortcut: Ctrl+M
          </span>
        </div>

        {/* Grouped Module Directory Grid */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {MODULE_GROUPS.filter(
            (g) => groupFilter === 'ALL' || groupFilter === g.id,
          ).map((group) => {
            const mods = filteredModules.filter((m) => m.group === group.id);
            if (mods.length === 0) return null;
            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500 uppercase">
                    {group.label}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    {mods.filter((m) => m.isBuilt).length}/{mods.length} live
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {mods.map((mod) => {
                    const Icon = mod.icon;
                    const isPinned = pinnedModules.includes(mod.id);
                    const isCurrent = activeModule === mod.id;
                    const summary = liveSummaryByModule[mod.id];

                    return (
                      <div
                        key={mod.id}
                        className={`group relative rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-3 ${
                          isCurrent
                            ? 'bg-blue-50/70 dark:bg-blue-950/35 border-blue-300 dark:border-blue-800'
                            : mod.isBuilt
                              ? 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
                              : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenModule(mod.id);
                              onClose();
                            }}
                            className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                          >
                            <div
                              className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                                mod.isBuilt
                                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-display text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {mod.title}
                                </span>
                                <ArrowUpRight className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                              </div>
                              <div className="text-[11px] mt-0.5">
                                {mod.isBuilt ? (
                                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                    LIVE WORKSPACE
                                  </span>
                                ) : (
                                  <span className="text-slate-400 dark:text-slate-500">
                                    Queued · {mod.plannedSubModules.length} sub-modules
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onTogglePin(mod.id)}
                            title={isPinned ? 'Unpin from Activity Rail' : 'Pin to Activity Rail'}
                            className={`p-1.5 rounded-md transition-colors shrink-0 ${
                              isPinned
                                ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {isPinned ? (
                              <PinOff className="w-3.5 h-3.5" />
                            ) : (
                              <Pin className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onOpenModule(mod.id);
                            onClose();
                          }}
                          className="text-left space-y-1.5"
                        >
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                            {mod.description}
                          </p>
                          {summary && (
                            <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                              {summary}
                            </div>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {filteredModules.length === 0 && (
            <div className="py-12 text-center text-xs text-slate-500">
              No Kallah POS modules match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
