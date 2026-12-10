import {
  Moon,
  Pencil,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { BRANCH_INFO } from '../../data/mockCustomers';
import { PosModuleId, getModuleById } from '../../data/moduleRegistry';
import {
  USER_ROLE_PROFILES,
  UserRoleId,
  getRoleProfile,
} from '../../types/rbac';
import { ActiveSubModuleItem } from './DesktopSidebarRail';

interface MobileDrawerProps {
  open: boolean;
  activeModule: PosModuleId;
  subModules: ActiveSubModuleItem[];
  activeSubModuleId: string;
  userRole: UserRoleId;
  allowedModulesCount: number;
  canCustomizeRail: boolean;
  canManageRbac: boolean;
  isDark: boolean;
  onClose: () => void;
  onSelectSubModule: (id: string) => void;
  onSelectUserRole: (role: UserRoleId) => void;
  onOpenCustomizeRail: () => void;
  onOpenRbacControl: () => void;
  onToggleDark: () => void;
  onResetDemo: () => void;
}

export function MobileDrawer({
  open,
  activeModule,
  subModules,
  activeSubModuleId,
  userRole,
  allowedModulesCount,
  canCustomizeRail,
  canManageRbac,
  isDark,
  onClose,
  onSelectSubModule,
  onSelectUserRole,
  onOpenCustomizeRail,
  onOpenRbacControl,
  onToggleDark,
  onResetDemo,
}: MobileDrawerProps) {
  if (!open) return null;

  const currentModule = getModuleById(activeModule);
  const CurrentIcon = currentModule.icon;
  const activeProfile = getRoleProfile(userRole);

  return (
    <div
      className="absolute inset-0 z-50 flex bg-slate-950/55 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        aria-label="Navigation drawer"
        className="w-[292px] max-w-[84%] h-full bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-hidden"
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto">
          {/* Drawer Header */}
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-lg bg-blue-600 text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                K
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  Kallah POS
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {BRANCH_INFO.branchName}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Current Module Workspaces */}
          <div className="p-3 space-y-1.5 border-b border-slate-200 dark:border-slate-800">
            <div className="px-2 py-1 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <CurrentIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="truncate">{currentModule.title} Workspaces</span>
            </div>
            {subModules.map((item) => {
              const Icon = item.icon;
              const isActive = activeSubModuleId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSubModule(item.id);
                    onClose();
                  }}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs truncate">{item.label}</span>
                      <span className="block text-[10px] text-slate-400 truncate">
                        {item.caption}
                      </span>
                    </span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[11px] font-mono tabular-nums shrink-0 ${
                        item.isAlert
                          ? 'text-amber-700 dark:text-amber-400 font-semibold'
                          : 'text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 4-User Role & Controlling System Switcher */}
          <div className="p-3 space-y-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Active User Role
              </span>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {allowedModulesCount} modules
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {USER_ROLE_PROFILES.map((prof) => {
                const selected = prof.id === userRole;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => onSelectUserRole(prof.id)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 text-blue-900 dark:text-blue-100'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{prof.label}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {prof.userName}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="px-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {activeProfile.userName} ({activeProfile.empCode}) · {activeProfile.scopeSummary}
            </p>
          </div>

          {/* Contextual Controls (Strictly Hidden If Not Permitted!) */}
          {(canManageRbac || canCustomizeRail) && (
            <div className="p-3 space-y-1.5">
              {canManageRbac && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenRbacControl();
                    onClose();
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 flex items-center gap-2.5 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  Manage 4-User Access Control
                </button>
              )}
              {canCustomizeRail && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCustomizeRail();
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                >
                  <Pencil className="w-4 h-4 shrink-0" />
                  Customize Quick Access
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer Utilities */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2 bg-slate-50/70 dark:bg-slate-900/40">
          <button
            type="button"
            onClick={onToggleDark}
            className="min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {isDark ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </aside>
    </div>
  );
}
