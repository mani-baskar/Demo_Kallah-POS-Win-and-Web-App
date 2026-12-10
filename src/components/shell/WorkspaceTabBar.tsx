import { Monitor, Plus, Smartphone, Tablet, X } from 'lucide-react';
import { PosModuleId, getModuleById } from '../../data/moduleRegistry';
import { BRANCH_INFO } from '../../data/mockCustomers';
import {
  DeviceViewportMode,
  EffectiveDeviceClass,
  UserRoleId,
  getRoleProfile,
} from '../../types/rbac';

interface WorkspaceTabBarProps {
  openTabs: PosModuleId[];
  allowedModuleIds: PosModuleId[];
  activeModule: PosModuleId;
  userRole: UserRoleId;
  deviceViewport: DeviceViewportMode;
  effectiveDevice: EffectiveDeviceClass;
  onSelectTab: (id: PosModuleId) => void;
  onCloseTab: (id: PosModuleId) => void;
  onOpenLauncher: () => void;
  onChangeDeviceViewport: (mode: DeviceViewportMode) => void;
}

export function WorkspaceTabBar({
  openTabs,
  allowedModuleIds,
  activeModule,
  userRole,
  deviceViewport,
  effectiveDevice,
  onSelectTab,
  onCloseTab,
  onOpenLauncher,
  onChangeDeviceViewport,
}: WorkspaceTabBarProps) {
  if (effectiveDevice === 'mobile') return null;

  const allowedSet = new Set(allowedModuleIds);
  const visibleTabs = openTabs.filter((id) => allowedSet.has(id));
  const profile = getRoleProfile(userRole);

  return (
    <div className="h-9 shrink-0 bg-slate-100 dark:bg-[#090E1A] border-b border-slate-200 dark:border-slate-800 px-2 flex items-end justify-between gap-3 select-none">
      {/* Open Multi-Module Workspace Tabs (strictly filtered to permitted modules) */}
      <div className="flex items-end gap-1 min-w-0 overflow-x-auto h-full pt-1">
        {visibleTabs.map((tabId) => {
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
                <span>{effectiveDevice === 'tablet' ? mod.shortTitle : mod.title}</span>
              </button>
              {visibleTabs.length > 1 && (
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
          title="Open another permitted module tab (Ctrl+M)"
          className="h-7 w-7 mb-0.5 rounded-md flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right Window Controls: Flutter 3-Device Viewport Switcher + Active Role Context */}
      <div className="flex items-center gap-3 pb-1 pr-1 shrink-0">
        <div
          role="group"
          aria-label="Preview responsive device layout"
          className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800/90"
        >
          <button
            type="button"
            onClick={() => onChangeDeviceViewport('auto')}
            title="Desktop Fullscreen (Auto Responsive)"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
              deviceViewport === 'auto' || deviceViewport === 'desktop'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Monitor className="w-3 h-3" />
            <span className="hidden xl:inline">Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDeviceViewport('tablet')}
            title="Tablet Layout Preview (Flutter NavigationRail)"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
              deviceViewport === 'tablet'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Tablet className="w-3 h-3" />
            <span className="hidden xl:inline">Tablet</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDeviceViewport('mobile')}
            title="Mobile Layout Preview (Flutter BottomBar + Drawer)"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
              deviceViewport === 'mobile'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            <span className="hidden xl:inline">Mobile</span>
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
          <span className="font-display font-semibold text-slate-700 dark:text-slate-300">
            {BRANCH_INFO.branchCode}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {profile.label}
          </span>
        </div>
      </div>
    </div>
  );
}

