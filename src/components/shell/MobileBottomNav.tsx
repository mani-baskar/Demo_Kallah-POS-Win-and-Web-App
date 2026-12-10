import { LayoutGrid } from 'lucide-react';
import { PosModuleId, getModuleById } from '../../data/moduleRegistry';

interface MobileBottomNavProps {
  activeModule: PosModuleId;
  pinnedModules: PosModuleId[];
  allowedModuleIds: PosModuleId[];
  moduleAlertDots: Partial<Record<PosModuleId, boolean>>;
  onSelectModule: (id: PosModuleId) => void;
  onOpenLauncher: () => void;
}

export function MobileBottomNav({
  activeModule,
  pinnedModules,
  allowedModuleIds,
  moduleAlertDots,
  onSelectModule,
  onOpenLauncher,
}: MobileBottomNavProps) {
  // Pick up to 4 permitted Quick Access modules in the user's exact customized order.
  const allowedSet = new Set(allowedModuleIds);
  const quickSlots: PosModuleId[] = [];
  for (const id of pinnedModules) {
    if (allowedSet.has(id) && quickSlots.length < 4) {
      quickSlots.push(id);
    }
  }
  for (const id of allowedModuleIds) {
    if (!quickSlots.includes(id) && quickSlots.length < 4) {
      quickSlots.push(id);
    }
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="h-16 shrink-0 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-1 grid grid-cols-5 items-center select-none z-30"
    >
      {quickSlots.map((id) => {
        const mod = getModuleById(id);
        const Icon = mod.icon;
        const isActive = activeModule === id;
        const hasAlert = Boolean(moduleAlertDots[id]);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectModule(id)}
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors ${
              isActive
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span
              className={`relative h-7 w-11 rounded-full flex items-center justify-center transition-colors ${
                isActive ? 'bg-blue-50 dark:bg-blue-950/70' : ''
              }`}
            >
              <Icon className="w-[19px] h-[19px]" />
              {hasAlert && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-2 h-1.5 w-1.5 rounded-full bg-amber-500"
                />
              )}
            </span>
            <span className="text-[10px] font-medium leading-none truncate max-w-full">
              {mod.shortTitle}
            </span>
          </button>
        );
      })}

      {/* 5th Slot: All Permitted Modules & Quick Access Customizer */}
      <button
        type="button"
        onClick={onOpenLauncher}
        className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
      >
        <span className="h-7 w-11 rounded-full flex items-center justify-center">
          <LayoutGrid className="w-[19px] h-[19px]" />
        </span>
        <span className="text-[10px] font-medium leading-none truncate max-w-full">
          All ({allowedModuleIds.length})
        </span>
      </button>
    </nav>
  );
}
