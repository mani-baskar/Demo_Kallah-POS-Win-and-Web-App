import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  KALLAH_MODULES,
  MODULE_GROUPS,
  ModuleGroupId,
  PosModuleId,
  getModuleById,
} from '../../data/moduleRegistry';
import { EffectiveDeviceClass } from '../../types/rbac';

interface ModuleLauncherModalProps {
  open: boolean;
  isEditingRail: boolean;
  effectiveDevice: EffectiveDeviceClass;
  activeModule: PosModuleId;
  pinnedModules: PosModuleId[];
  allowedModuleIds: PosModuleId[];
  canCustomizeRail: boolean;
  liveSummaryByModule: Partial<Record<PosModuleId, string>>;
  onClose: () => void;
  onOpenModule: (id: PosModuleId) => void;
  onTogglePin: (id: PosModuleId) => void;
  onReorderPinned: (fromIndex: number, toIndex: number) => void;
  onResetPinned: () => void;
  onToggleEditMode: () => void;
}

export function ModuleLauncherModal({
  open,
  isEditingRail,
  effectiveDevice,
  activeModule,
  pinnedModules,
  allowedModuleIds,
  canCustomizeRail,
  liveSummaryByModule,
  onClose,
  onOpenModule,
  onTogglePin,
  onReorderPinned,
  onResetPinned,
  onToggleEditMode,
}: ModuleLauncherModalProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'ALL' | ModuleGroupId>('ALL');
  const [chipDragIdx, setChipDragIdx] = useState<number | null>(null);
  const [chipOverIdx, setChipOverIdx] = useState<number | null>(null);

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

  const allowedSet = useMemo(() => new Set(allowedModuleIds), [allowedModuleIds]);
  const visiblePinnedModules = useMemo(
    () => pinnedModules.filter((id) => allowedSet.has(id)),
    [allowedSet, pinnedModules],
  );
  const permittedModules = useMemo(
    () => KALLAH_MODULES.filter((m) => allowedSet.has(m.id)),
    [allowedSet],
  );

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return permittedModules.filter((m) => {
      if (groupFilter !== 'ALL' && m.group !== groupFilter) return false;
      if (!q) return true;
      return `${m.title} ${m.group} ${m.description} ${m.plannedSubModules.map((s) => s.label).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [permittedModules, query, groupFilter]);

  const effectiveEditMode = isEditingRail && canCustomizeRail;
  const isMobile = effectiveDevice === 'mobile';

  if (!open) return null;

  return (
    <div
      className={`absolute top-0 right-0 bottom-0 z-50 flex bg-slate-950/50 backdrop-blur-[2px] ${
        isMobile
          ? 'left-0 items-end justify-center p-0'
          : effectiveEditMode
            ? 'left-[56px] items-start justify-center pt-[4vh] p-4'
            : 'left-0 items-start justify-center pt-[4vh] p-4'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={effectiveEditMode ? 'Customize Quick Access' : 'Kallah POS Modules'}
        className={`w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden ${
          isMobile
            ? 'max-h-[88%] rounded-t-2xl'
            : 'max-w-4xl max-h-[88%] rounded-xl'
        }`}
      >
        {isMobile && (
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
        )}
        {/* Top Search & Title Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {effectiveEditMode ? 'Customize Quick Access' : 'Available Modules'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {effectiveEditMode
                ? `${visiblePinnedModules.length} pinned · Tap any module below to add/remove · Drag or nudge to reorder`
                : `${permittedModules.length} permitted modules for your role`}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-md justify-end">
            <div className="relative flex-1 min-w-[130px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search modules..."
                autoFocus={!isMobile}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>

            {effectiveEditMode ? (
              <>
                <button
                  type="button"
                  onClick={onResetPinned}
                  title="Restore default Quick Access modules"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap shrink-0 transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  Done
                </button>
              </>
            ) : (
              <>
                {canCustomizeRail && (
                  <button
                    type="button"
                    onClick={onToggleEditMode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close module launcher"
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live Synced Quick Access Reorder Bar (shown in Edit Mode) */}
        {effectiveEditMode && (
          <div className="px-4 sm:px-5 py-3 bg-blue-50/60 dark:bg-blue-950/25 border-b border-blue-200/70 dark:border-blue-900/60 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                Quick Access Order ({visiblePinnedModules.length})
              </span>
              {!isMobile && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Drag items here or on the left rail · Use arrows to nudge position
                </span>
              )}
            </div>

            {visiblePinnedModules.length === 0 ? (
              <div className="py-2.5 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                No modules pinned to Quick Access yet. Tap any module card below to add it.
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {visiblePinnedModules.map((id, idx) => {
                  const mod = getModuleById(id);
                  const MIcon = mod.icon;
                  const actualIdx = pinnedModules.indexOf(id);
                  const isDragging = chipDragIdx === idx;
                  const isOver = chipDragIdx !== null && chipOverIdx === idx && chipDragIdx !== idx;
                  return (
                    <div
                      key={id}
                      draggable
                      onDragStart={(e) => {
                        setChipDragIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(idx));
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (chipOverIdx !== idx) setChipOverIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (chipOverIdx === idx) setChipOverIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const from =
                          chipDragIdx !== null
                            ? chipDragIdx
                            : Number(e.dataTransfer.getData('text/plain'));
                        if (!Number.isNaN(from) && from !== idx) {
                          const fromId = visiblePinnedModules[from];
                          const fromActual = pinnedModules.indexOf(fromId);
                          if (fromActual !== -1 && actualIdx !== -1) {
                            onReorderPinned(fromActual, actualIdx);
                          }
                        }
                        setChipDragIdx(null);
                        setChipOverIdx(null);
                      }}
                      onDragEnd={() => {
                        setChipDragIdx(null);
                        setChipOverIdx(null);
                      }}
                      className={`inline-flex items-center gap-1 pl-1.5 pr-1 py-1 rounded-lg border text-xs bg-white dark:bg-[#0F172A] cursor-grab active:cursor-grabbing transition-all select-none ${
                        isDragging
                          ? 'opacity-40 border-blue-400'
                          : isOver
                            ? 'border-blue-600 ring-1 ring-blue-500/50'
                            : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600'
                      }`}
                    >
                      <GripVertical className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="font-mono text-[10px] tabular-nums text-slate-400 mr-0.5">
                        {idx + 1}.
                      </span>
                      <MIcon className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span className="font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        {mod.shortTitle}
                      </span>
                      <div className="flex items-center ml-0.5 border-l border-slate-200 dark:border-slate-700 pl-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const prevId = visiblePinnedModules[idx - 1];
                            const prevActual = pinnedModules.indexOf(prevId);
                            if (actualIdx !== -1 && prevActual !== -1) {
                              onReorderPinned(actualIdx, prevActual);
                            }
                          }}
                          title="Move earlier"
                          aria-label={`Move ${mod.title} up`}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-25 disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === visiblePinnedModules.length - 1}
                          onClick={() => {
                            const nextId = visiblePinnedModules[idx + 1];
                            const nextActual = pinnedModules.indexOf(nextId);
                            if (actualIdx !== -1 && nextActual !== -1) {
                              onReorderPinned(actualIdx, nextActual);
                            }
                          }}
                          title="Move later"
                          aria-label={`Move ${mod.title} down`}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-25 disabled:cursor-not-allowed"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePin(id)}
                          title={`Remove ${mod.title} from Quick Access`}
                          aria-label={`Remove ${mod.title}`}
                          className="p-0.5 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Domain Filter Bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setGroupFilter('ALL')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                groupFilter === 'ALL'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              All ({permittedModules.length})
            </button>
            {MODULE_GROUPS.filter((g) =>
              permittedModules.some((m) => m.group === g.id),
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  groupFilter === g.id
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          {!isMobile && (
            <span className="text-[11px] font-mono text-slate-400 shrink-0">
              {effectiveEditMode ? 'Esc to finish' : 'Shortcut: Ctrl+M'}
            </span>
          )}
        </div>

        {/* Grouped Module Directory Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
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
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {mods.filter((m) => visiblePinnedModules.includes(m.id)).length}/{mods.length} pinned
                  </span>
                </div>

                <div
                  className={`grid gap-3 ${
                    isMobile
                      ? 'grid-cols-1'
                      : effectiveDevice === 'tablet'
                        ? 'grid-cols-2'
                        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {mods.map((mod) => {
                    const Icon = mod.icon;
                    const pinnedIdx = visiblePinnedModules.indexOf(mod.id);
                    const isPinned = pinnedIdx !== -1;
                    const isCurrent = activeModule === mod.id;
                    const summary = liveSummaryByModule[mod.id];

                    if (effectiveEditMode) {
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => onTogglePin(mod.id)}
                          className={`group relative rounded-xl border p-3.5 text-left transition-colors flex flex-col justify-between gap-2.5 ${
                            isPinned
                              ? 'bg-blue-50/75 dark:bg-blue-950/35 border-blue-400 dark:border-blue-700 hover:border-rose-400 dark:hover:border-rose-700'
                              : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 w-full">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div
                                className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isPinned
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-display text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {mod.title}
                                </div>
                                <div className="text-[11px] mt-0.5">
                                  {isPinned ? (
                                    <span className="font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                                      In Quick Access · Slot #{pinnedIdx + 1}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500 dark:text-slate-400">
                                      Not in Quick Access
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold shrink-0 transition-colors ${
                                isPinned
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 group-hover:bg-rose-600 group-hover:text-white'
                                  : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 group-hover:bg-blue-600 group-hover:text-white'
                              }`}
                            >
                              {isPinned ? (
                                <>
                                  <X className="w-3 h-3" />
                                  Remove
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" />
                                  Add
                                </>
                              )}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                            {mod.description}
                          </p>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={mod.id}
                        className={`group relative rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-2.5 ${
                          isCurrent
                            ? 'bg-blue-50/70 dark:bg-blue-950/35 border-blue-300 dark:border-blue-800'
                            : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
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
                            <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-display text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {mod.title}
                                </span>
                                <ArrowUpRight className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                              </div>
                              <div className="text-[11px] mt-0.5 text-emerald-700 dark:text-emerald-400 font-medium">
                                Ready · {mod.plannedSubModules.length} views
                              </div>
                            </div>
                          </button>

                          {canCustomizeRail && (
                            <button
                              type="button"
                              onClick={() => onTogglePin(mod.id)}
                              title={isPinned ? 'Remove from Quick Access' : 'Add to Quick Access'}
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
                          )}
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
                            <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800 truncate">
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
              No permitted modules match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

