import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LayoutGrid,
  Moon,
  Pencil,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {
  KALLAH_MODULES,
  MODULE_GROUPS,
  PosModuleId,
  getModuleById,
} from '../../data/moduleRegistry';
import { BRANCH_INFO } from '../../data/mockCustomers';
import {
  EffectiveDeviceClass,
  USER_ROLE_PROFILES,
  UserRoleId,
  getRoleProfile,
} from '../../types/rbac';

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
  allowedModuleIds: PosModuleId[];
  canCustomizeRail: boolean;
  canManageRbac: boolean;
  isEditingRail: boolean;
  effectiveDevice: EffectiveDeviceClass;
  sidebarCollapsed: boolean;
  subModules: ActiveSubModuleItem[];
  activeSubModuleId: string;
  moduleAlertDots: Partial<Record<PosModuleId, boolean>>;
  userRole: UserRoleId;
  isDark: boolean;
  onSelectModule: (id: PosModuleId) => void;
  onSelectSubModule: (id: string) => void;
  onOpenLauncher: () => void;
  onToggleRailEdit: () => void;
  onRemovePinned: (id: PosModuleId) => void;
  onReorderPinned: (fromIndex: number, toIndex: number) => void;
  onSelectUserRole: (role: UserRoleId) => void;
  onOpenRbacControl: () => void;
  onToggleDark: () => void;
  onResetDemo: () => void;
}

export function DesktopSidebarRail({
  activeModule,
  pinnedModules,
  allowedModuleIds,
  canCustomizeRail,
  canManageRbac,
  isEditingRail,
  effectiveDevice,
  sidebarCollapsed,
  subModules,
  activeSubModuleId,
  moduleAlertDots,
  userRole,
  isDark,
  onSelectModule,
  onSelectSubModule,
  onOpenLauncher,
  onToggleRailEdit,
  onRemovePinned,
  onReorderPinned,
  onSelectUserRole,
  onOpenRbacControl,
  onToggleDark,
  onResetDemo,
}: DesktopSidebarRailProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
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

  const allowedSet = useMemo(() => new Set(allowedModuleIds), [allowedModuleIds]);
  const activeProfile = getRoleProfile(userRole);

  const filteredSwitcherModules = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    return KALLAH_MODULES.filter(
      (m) =>
        allowedSet.has(m.id) &&
        (!q || `${m.title} ${m.group} ${m.description}`.toLowerCase().includes(q)),
    );
  }, [allowedSet, switcherQuery]);

  // Strict RBAC visibility: never render unauthorized modules on the Quick Access rail.
  const railModules = useMemo(() => {
    const ids = pinnedModules.filter((id) => allowedSet.has(id));
    if (!isEditingRail && allowedSet.has(activeModule) && !ids.includes(activeModule)) {
      ids.push(activeModule);
    }
    return ids.map(getModuleById);
  }, [pinnedModules, allowedSet, activeModule, isEditingRail]);

  // On Mobile (<768px), the left desktop rail is replaced by BottomNav + MobileDrawer.
  if (effectiveDevice === 'mobile') return null;

  return (
    <div className="flex shrink-0 h-full">
      {/* LAYER 1: Slim 56px Windows Activity Rail (Scales cleanly to 15-30+ modules) */}
      <aside
        aria-label="Pinned POS modules"
        className={`w-[56px] shrink-0 bg-[#0F172A] dark:bg-[#070B14] border-r flex flex-col items-center justify-between py-2.5 select-none transition-colors ${
          isEditingRail
            ? 'relative z-[60] border-blue-500/70 shadow-2xl'
            : 'border-slate-800'
        }`}
      >
        <div className="flex flex-col items-center gap-1.5 w-full">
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

          {/* Customize Quick Access Rail — strictly hidden if role lacks permission */}
          {canCustomizeRail && (
            <button
              type="button"
              onClick={onToggleRailEdit}
              aria-pressed={isEditingRail}
              title={
                isEditingRail
                  ? 'Done Customizing Quick Access'
                  : 'Edit Quick Access (Add, Remove & Reorder)'
              }
              className={`h-8 w-9 rounded-lg flex items-center justify-center transition-colors ${
                isEditingRail
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/90'
              }`}
            >
              {isEditingRail ? (
                <Check className="w-[16px] h-[16px]" />
              ) : (
                <Pencil className="w-[15px] h-[15px]" />
              )}
            </button>
          )}

          <div className="w-6 h-px bg-slate-800 my-0.5" />

          {/* Pinned Quick Access Strip */}
          <div className="flex flex-col items-center gap-1.5 w-full px-1.5 overflow-y-auto max-h-[calc(100vh-268px)] py-0.5">
            {isEditingRail && railModules.length === 0 && (
              <div
                title="Click modules in the panel on the right to add them to Quick Access"
                className="w-10 h-10 rounded-lg border border-dashed border-slate-700 text-slate-500 text-[10px] flex items-center justify-center text-center leading-tight px-1"
              >
                Empty
              </div>
            )}

            {railModules.map((mod, idx) => {
              const Icon = mod.icon;
              const isActive = mod.id === activeModule;
              const hasAlert = Boolean(moduleAlertDots[mod.id]);
              const isDragging = dragIndex === idx;
              const isDropTarget =
                isEditingRail && dragIndex !== null && dragOverIndex === idx && dragIndex !== idx;

              if (isEditingRail) {
                return (
                  <div
                    key={mod.id}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverIndex !== idx) setDragOverIndex(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === idx) setDragOverIndex(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from =
                        dragIndex !== null
                          ? dragIndex
                          : Number(e.dataTransfer.getData('text/plain'));
                      if (!Number.isNaN(from) && from !== idx) {
                        onReorderPinned(from, idx);
                      }
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' && idx > 0) {
                        e.preventDefault();
                        onReorderPinned(idx, idx - 1);
                      } else if (e.key === 'ArrowDown' && idx < railModules.length - 1) {
                        e.preventDefault();
                        onReorderPinned(idx, idx + 1);
                      } else if (e.key === 'Delete' || e.key === 'Backspace') {
                        e.preventDefault();
                        onRemovePinned(mod.id);
                      }
                    }}
                    tabIndex={0}
                    title={`${idx + 1}. ${mod.title} — Drag or use ↑/↓ to reorder, click × to remove`}
                    className={`relative w-10 h-10 rounded-lg border border-dashed flex items-center justify-center cursor-grab active:cursor-grabbing transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      isDragging
                        ? 'opacity-40 border-blue-400 bg-slate-800'
                        : isDropTarget
                          ? 'border-blue-400 bg-blue-950/60 text-blue-300 scale-105'
                          : 'border-slate-600/90 bg-slate-800/75 text-slate-200 hover:border-blue-400 hover:text-white'
                    }`}
                  >
                    {isDropTarget && (
                      <span className="absolute -top-1 left-1 right-1 h-0.5 rounded-full bg-blue-400" />
                    )}
                    <Icon className="w-[17px] h-[17px]" />
                    <span className="absolute bottom-0.5 left-1 text-[9px] font-mono tabular-nums text-slate-400 leading-none pointer-events-none">
                      {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemovePinned(mod.id);
                      }}
                      aria-label={`Remove ${mod.title} from Quick Access`}
                      title={`Remove ${mod.title}`}
                      className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-sm transition-colors"
                    >
                      <X className="w-2.5 h-2.5 stroke-[2.75]" />
                    </button>
                  </div>
                );
              }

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

      {/* LAYER 2: Collapsible Contextual Module Sub-Navigation Sidebar (Desktop only; Tablet uses Drawer + strip) */}
      {effectiveDevice === 'desktop' && !sidebarCollapsed && (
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

          {/* Sidebar Footer: Branch Info + 4-User Role Policy Switcher */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-900/40">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 font-medium">
                  <Shield className="w-3 h-3" />
                  Active User ({allowedModuleIds.length})
                </span>
                {canManageRbac ? (
                  <button
                    type="button"
                    onClick={onOpenRbacControl}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <SlidersHorizontal className="w-2.5 h-2.5" />
                    RBAC
                  </button>
                ) : (
                  <span className="font-mono text-[10px]">{activeProfile.empCode}</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
                {USER_ROLE_PROFILES.map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => onSelectUserRole(prof.id)}
                    title={`${prof.label} · ${prof.userName} (${prof.title})`}
                    className={`py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                      userRole === prof.id
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {prof.shortLabel}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {activeProfile.userName} · {activeProfile.title}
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
