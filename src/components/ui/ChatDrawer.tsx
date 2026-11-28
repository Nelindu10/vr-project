import { Award, CheckCircle2, ClipboardCheck, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, EmployeeProfile, PlanEvaluationResult } from '../../types/office';

interface ChatDrawerProps {
  employee: EmployeeProfile | null;
  messages: ChatMessage[];
  isSending: boolean;
  errorMessage: string | null;
  planResult: PlanEvaluationResult | null;
  isEvaluatingPlan: boolean;
  planError: string | null;
  onClose: () => void;
  onSendMessage: (text: string) => void;
  onSubmitPlan: (planText: string) => void;
}

export function ChatDrawer({
  employee,
  messages,
  isSending,
  errorMessage,
  planResult,
  isEvaluatingPlan,
  planError,
  onClose,
  onSendMessage,
  onSubmitPlan,
}: ChatDrawerProps) {
  const [draft, setDraft] = useState('');
  const [planOpen, setPlanOpen] = useState(false);
  const [planText, setPlanText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, planResult]);

  useEffect(() => {
    if (employee) {
      setDraft('');
      if (employee.id !== 'sarah') {
        setPlanOpen(false);
      }
    }
  }, [employee?.id]);

  if (!employee) {
    return null;
  }

  const isSarah = employee.id === 'sarah';
  const showQuickPrompts = messages.length <= 2 && !isSending;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    onSendMessage(trimmed);
  };

  const handlePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = planText.trim();
    if (!trimmed || isEvaluatingPlan) return;
    onSubmitPlan(trimmed);
  };

  return (
    <aside
      aria-label={`Chat with ${employee.label}`}
      className="fixed top-0 right-0 z-30 h-full w-full sm:w-[430px] bg-white border-l border-slate-200 shadow-2xl flex flex-col"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0"
            style={{ backgroundColor: employee.accentHex }}
          >
            {employee.initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 truncate">{employee.name}</h2>
            <p className="text-xs text-slate-500 truncate">{employee.role}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat panel"
          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Chat Messages */}
      <div className="flex-1 overflow-y-auto chat-scroll px-5 py-4 space-y-3 bg-slate-50/70">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed select-text ${
                  isUser
                    ? 'bg-slate-900 text-white rounded-br-sm'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-xs'
                }`}
              >
                {msg.text}
              </div>
              <span className="mt-1 text-[11px] text-slate-400 px-1 tabular-nums">
                {isUser ? 'You' : employee.name} · {msg.timestamp}
              </span>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start">
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm text-slate-500 shadow-xs">
              {employee.name} is typing...
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {errorMessage}
          </div>
        )}

        {showQuickPrompts && (
          <div className="pt-2 space-y-1.5">
            <p className="text-[11px] font-medium text-slate-500">Suggested questions</p>
            <div className="flex flex-wrap gap-1.5">
              {employee.quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="text-left text-xs px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sarah's Submit Final Action Plan Section */}
      {isSarah && (
        <div className="border-t border-slate-200 bg-white px-5 py-3 shrink-0">
          {planResult?.passed ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm tabular-nums">
                <Award className="w-4 h-4 shrink-0" />
                <span>Task Completed! Score: {planResult.score}/100</span>
              </div>
              <p className="text-xs text-emerald-700 leading-relaxed select-text">
                {planResult.feedback}
              </p>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setPlanOpen((prev) => !prev)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-50 text-blue-900 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-blue-600" />
                  Submit Final Action Plan
                </span>
                <span className="text-blue-600">{planOpen ? 'Hide' : 'Open Form'}</span>
              </button>

              {planOpen && (
                <form onSubmit={handlePlanSubmit} className="mt-3 space-y-2.5">
                  <label
                    htmlFor="action-plan-input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Summarize the root causes and your recommended fixes:
                  </label>
                  <textarea
                    id="action-plan-input"
                    rows={3}
                    value={planText}
                    onChange={(e) => setPlanText(e.target.value)}
                    placeholder="Example: Optimize slow SQL queries/indexes on the users table and implement API response caching for login and checkout endpoints."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  />

                  {planResult && !planResult.passed && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 select-text">
                      <span className="font-semibold">Needs revision ({planResult.score}/100): </span>
                      {planResult.feedback}
                    </div>
                  )}

                  {planError && (
                    <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                      {planError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="submit"
                      disabled={isEvaluatingPlan || planText.trim().length < 10}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isEvaluatingPlan ? 'Evaluating...' : 'Submit Action Plan'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Message Input Composer */}
      <form
        onSubmit={handleSend}
        className="px-5 py-3.5 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${employee.name}...`}
          disabled={isSending}
          className="flex-1 h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={isSending || !draft.trim()}
          aria-label="Send message"
          className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </aside>
  );
}
