import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import { ModuleDefinition, PosModuleId } from '../../data/moduleRegistry';

interface PlannedModuleViewProps {
  moduleDef: ModuleDefinition;
  onOpenModule: (id: PosModuleId) => void;
  onOpenLauncher: () => void;
}

export function PlannedModuleView({
  moduleDef,
  onOpenModule,
  onOpenLauncher,
}: PlannedModuleViewProps) {
  const Icon = moduleDef.icon;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-slate-400">
                MODULE #{String(moduleDef.order).padStart(2, '0')} · {moduleDef.group}
              </div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {moduleDef.title}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-xl">
                {moduleDef.description}
              </p>
            </div>
          </div>

          <span className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">
            READY TO BUILD NEXT
          </span>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            Planned 3–4 Sub-Module Desktop Architecture
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {moduleDef.plannedSubModules.map((sub, idx) => (
              <div
                key={sub.label}
                className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <span>{sub.label}</span>
                  <span className="font-mono text-[10px] text-slate-400">
                    Alt+{idx + 1}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {sub.caption}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            Ask to build <strong className="text-slate-800 dark:text-slate-200">{moduleDef.title}</strong> next and it will slot directly into this desktop shell with full dummy data.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLauncher}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              All 15 Modules
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('customers')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              Customers
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('suppliers')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90"
            >
              Suppliers
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
