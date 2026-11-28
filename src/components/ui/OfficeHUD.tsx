import { Award, CheckCircle2, Circle, MessageSquare } from 'lucide-react';
import { EMPLOYEE_LIST } from '../../data/employees';
import type { EmployeeId, EmployeeProfile, PlanEvaluationResult } from '../../types/office';

interface OfficeHUDProps {
  activeEmployeeId: EmployeeId | null;
  visitedEmployees: Record<EmployeeId, boolean>;
  planResult: PlanEvaluationResult | null;
  onSelectEmployee: (employee: EmployeeProfile) => void;
}

export function OfficeHUD({
  activeEmployeeId,
  visitedEmployees,
  planResult,
  onSelectEmployee,
}: OfficeHUDProps) {
  const isCompleted = Boolean(planResult?.passed);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top-Left Compact Internship Brief */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto bg-white/95 border border-slate-200 rounded-xl shadow-sm px-4 py-3 max-w-[300px]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h1 className="text-sm font-bold text-slate-900 tracking-tight">
              Virtual Internship Office
            </h1>
          </div>
          <p className="text-xs text-slate-500 mb-2.5">
            Day 1 · Junior Business Analyst Intern
          </p>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              {visitedEmployees.sarah ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={visitedEmployees.sarah ? 'text-slate-500 line-through' : 'font-medium'}>
                Meet Sarah (Project Manager)
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              {visitedEmployees.david ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={visitedEmployees.david ? 'text-slate-500 line-through' : 'font-medium'}>
                Ask David for root causes
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              {isCompleted ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={isCompleted ? 'text-slate-500 line-through' : 'font-medium'}>
                Submit action plan to Sarah
              </span>
            </div>
          </div>

          {isCompleted && planResult && (
            <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center gap-2 text-xs font-semibold text-emerald-700 tabular-nums">
              <Award className="w-4 h-4 shrink-0" />
              <span>Task Completed! Score: {planResult.score}/100</span>
            </div>
          )}

          {/* Quick-access colleague buttons */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-2">
            {EMPLOYEE_LIST.map((emp) => {
              const isOpen = activeEmployeeId === emp.id;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => onSelectEmployee(emp)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    isOpen
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <MessageSquare className="w-3 h-3 shrink-0" />
                  <span>{emp.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom-Center Minimal Controls HUD */}
      <div className="flex justify-center">
        <div className="bg-slate-900/90 text-white px-4 py-2 rounded-lg shadow-md border border-slate-700/80 text-xs font-medium tracking-wide whitespace-nowrap">
          WASD / Arrows to Walk • Drag Mouse to Look • Click an Employee to Chat
        </div>
      </div>
    </div>
  );
}
