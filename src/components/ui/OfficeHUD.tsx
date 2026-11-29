import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  MessageSquare,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CHLOE_PROFILE, EMPLOYEE_LIST } from '../../data/employees';
import type {
  AmbientToastMessage,
  EmployeeId,
  EmployeeProfile,
  InternshipDay,
  NearbyTarget,
  PlanEvaluationResult,
  SubtitleMessage,
} from '../../types/office';

interface OfficeHUDProps {
  currentDay: InternshipDay;
  activeEmployeeId: EmployeeId | null;
  nearbyTarget: NearbyTarget | null;
  visitedEmployees: Record<EmployeeId, boolean>;
  clarifiedDay2Scope: boolean;
  day1PlanResult: PlanEvaluationResult | null;
  day2PlanResult: PlanEvaluationResult | null;
  ambientToast: AmbientToastMessage | null;
  subtitle: SubtitleMessage | null;
  voiceMuted: boolean;
  onSwitchDay: (day: InternshipDay) => void;
  onToggleVoiceMute: () => void;
  onSelectEmployee: (employee: EmployeeProfile) => void;
  onInteractNearby: () => void;
  onDismissToast: () => void;
}

export function OfficeHUD({
  currentDay,
  activeEmployeeId,
  nearbyTarget,
  visitedEmployees,
  clarifiedDay2Scope,
  day1PlanResult,
  day2PlanResult,
  ambientToast,
  subtitle,
  voiceMuted,
  onSwitchDay,
  onToggleVoiceMute,
  onSelectEmployee,
  onInteractNearby,
  onDismissToast,
}: OfficeHUDProps) {
  const isDay1Completed = Boolean(day1PlanResult?.passed);
  const isDay2Completed = Boolean(day2PlanResult?.passed);

  const currentObjective =
    currentDay === 1
      ? isDay1Completed
        ? `Objective Complete · Score: ${day1PlanResult?.score ?? 95}/100`
        : !visitedEmployees.sarah
          ? 'Objective: Talk to Sarah (Project Manager)'
          : !visitedEmployees.david
            ? 'Objective: Speak with David (Senior Systems Engineer)'
            : 'Objective: Submit action plan to Sarah'
      : isDay2Completed
        ? `Objective Complete · Score: ${day2PlanResult?.score ?? 96}/100`
        : !visitedEmployees.chloe
          ? 'Objective: Talk to Chloe (Product Owner)'
          : !clarifiedDay2Scope
            ? 'Objective: Clarify sprint scope & user stories'
            : 'Objective: Submit Sprint Backlog summary to Chloe';

  const activeDayResult = currentDay === 1 ? day1PlanResult : day2PlanResult;
  const isActiveDayCompleted = currentDay === 1 ? isDay1Completed : isDay2Completed;

  const nearbyLabel = nearbyTarget
    ? nearbyTarget.kind === 'employee'
      ? nearbyTarget.employee.label
      : `${nearbyTarget.npc.name} · ${nearbyTarget.npc.role}`
    : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top-Left: Day Switcher Pill + Objective Tracker HUD */}
      <div className="flex flex-col items-start gap-2.5 max-w-[340px]">
        {/* Small Day 1 / Day 2 Switcher Pill for Live Demos */}
        <div
          role="group"
          aria-label="Internship Day Switcher"
          className="pointer-events-auto inline-flex items-center gap-1 bg-slate-900/85 backdrop-blur-md border border-white/15 p-1 rounded-xl shadow-lg"
        >
          {([1, 2] as const).map((day) => {
            const active = currentDay === day;
            const done = day === 1 ? isDay1Completed : isDay2Completed;
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSwitchDay(day)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-500/25 text-white border border-cyan-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <span>Day {day}</span>
                {done && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Objective Tracker Card */}
        <div className="pointer-events-auto w-full bg-slate-900/85 backdrop-blur-md border border-white/15 text-white rounded-xl shadow-2xl px-4 py-3.5">
          <div className="text-[11px] font-medium text-slate-400 tracking-wide mb-1">
            {currentDay === 1
              ? 'Day 1 · Junior Business Analyst Intern'
              : 'Day 2 · Requirements & Sprint Prioritization'}
          </div>
          <h1 className="text-sm font-semibold text-white leading-snug mb-3">
            {currentObjective}
          </h1>

          {currentDay === 1 ? (
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                {visitedEmployees.sarah ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className={visitedEmployees.sarah ? 'text-slate-400 line-through' : 'font-medium'}>
                  Meet Sarah (Project Manager)
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                {visitedEmployees.david ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className={visitedEmployees.david ? 'text-slate-400 line-through' : 'font-medium'}>
                  Ask David for root causes
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                {isDay1Completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className={isDay1Completed ? 'text-slate-400 line-through' : 'font-medium'}>
                  Submit action plan to Sarah
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                {visitedEmployees.chloe ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className={visitedEmployees.chloe ? 'text-slate-400 line-through' : 'font-medium'}>
                  Talk to Chloe (Product Owner)
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                {clarifiedDay2Scope ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className={clarifiedDay2Scope ? 'text-slate-400 line-through' : 'font-medium'}>
                  Clarify sprint scope &amp; user stories
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                {isDay2Completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className={isDay2Completed ? 'text-slate-400 line-through' : 'font-medium'}>
                  Submit Sprint Backlog summary to Chloe
                </span>
              </div>
            </div>
          )}

          {isActiveDayCompleted && activeDayResult && (
            <div className="mt-3 pt-2.5 border-t border-white/10 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 tabular-nums">
                <Award className="w-4 h-4 shrink-0" />
                <span>Task Completed! Score: {activeDayResult.score}/100</span>
              </div>

              {currentDay === 1 && (
                <button
                  type="button"
                  onClick={() => onSwitchDay(2)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-[0_0_18px_rgba(16,185,129,0.5)] hover:shadow-[0_0_24px_rgba(16,185,129,0.75)] transition-all cursor-pointer"
                >
                  <span>Next Objective: Day 2</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          )}

          {/* Quick-access colleague buttons */}
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-2">
            {currentDay === 1 ? (
              EMPLOYEE_LIST.map((emp) => {
                const isOpen = activeEmployeeId === emp.id;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => onSelectEmployee(emp)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      isOpen
                        ? 'bg-cyan-500/25 text-white border-cyan-400/50'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <MessageSquare className="w-3 h-3 shrink-0" />
                    <span>{emp.name}</span>
                  </button>
                );
              })
            ) : (
              <button
                type="button"
                onClick={() => onSelectEmployee(CHLOE_PROFILE)}
                className={`w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  activeEmployeeId === 'chloe'
                    ? 'bg-amber-500/25 text-white border-amber-400/60'
                    : 'bg-amber-500/15 text-amber-100 border-amber-400/35 hover:bg-amber-500/25 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span>Talk to Chloe (Product Owner)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Area: Left Proximity Prompt + Right Ambient Toast & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          {nearbyLabel && !activeEmployeeId && (
            <button
              type="button"
              onClick={onInteractNearby}
              className="pointer-events-auto inline-flex items-center gap-2.5 self-start bg-slate-900/85 backdrop-blur-md border border-cyan-400/40 hover:border-cyan-300/70 text-white px-3.5 py-2 rounded-xl shadow-xl transition-colors cursor-pointer"
            >
              <kbd className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 font-mono text-xs font-bold">
                E
              </kbd>
              <div className="text-left min-w-0">
                <div className="text-xs font-semibold text-white leading-tight whitespace-nowrap">
                  Press [E] to Interact
                </div>
                <div className="text-[11px] text-cyan-200/90 leading-tight truncate max-w-[230px]">
                  {nearbyLabel}
                </div>
              </div>
            </button>
          )}
        </div>

        <div className="flex flex-col items-center lg:items-end gap-2.5">
          {ambientToast && (
            <div className="pointer-events-auto max-w-md bg-slate-900/90 backdrop-blur-md border border-white/15 text-white rounded-xl shadow-2xl px-4 py-3 flex items-start gap-3">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5"
                style={{ backgroundColor: ambientToast.accentHex }}
              >
                {ambientToast.npcName[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white">
                  {ambientToast.npcName} ·{' '}
                  <span className="font-normal text-slate-300">{ambientToast.npcRole}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed mt-0.5">
                  {ambientToast.text}
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Dismiss message"
                className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoiceMute}
              aria-label={voiceMuted ? 'Unmute voice greetings' : 'Mute voice greetings'}
              title={voiceMuted ? 'Unmute voice greetings' : 'Mute voice greetings'}
              className="pointer-events-auto h-9 px-3 rounded-xl bg-slate-900/85 backdrop-blur-md border border-white/15 hover:border-cyan-400/50 text-slate-200 hover:text-white inline-flex items-center gap-1.5 text-xs font-medium shadow-lg transition-colors cursor-pointer"
            >
              {voiceMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
              )}
              <span className="hidden sm:inline">{voiceMuted ? 'Voice Off' : 'Voice On'}</span>
            </button>

            <div className="bg-slate-900/85 backdrop-blur-md text-slate-100 px-4 py-2 rounded-xl shadow-lg border border-white/15 text-xs font-medium tracking-wide whitespace-nowrap">
              WASD / Arrows to Walk • Drag Mouse to Look • [E] or Click to Chat
            </div>
          </div>
        </div>
      </div>

      {/* Live English Subtitle Bar for Voice Greetings & Chloe Chat */}
      {subtitle && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-fit max-w-[min(92vw,680px)] px-4"
        >
          <div className="bg-slate-950/90 backdrop-blur-md border border-white/20 text-white rounded-xl shadow-2xl px-4 py-2.5 flex items-center gap-2.5">
            <Volume2
              className="w-4 h-4 shrink-0"
              style={{ color: subtitle.accentHex === '#1e293b' ? '#38bdf8' : subtitle.accentHex }}
            />
            <p className="text-sm leading-snug text-slate-100">
              <span
                className="font-bold mr-1.5"
                style={{
                  color:
                    subtitle.accentHex === '#1e293b' || subtitle.accentHex === '#0f172a'
                      ? '#38bdf8'
                      : '#7dd3fc',
                }}
              >
                {subtitle.speakerName}:
              </span>
              <span>{subtitle.text}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
