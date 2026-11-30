'use client';

import type { ToolCall } from '@/lib/types';

function short(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > 140 ? `${text.slice(0, 139)}…` : text;
}

/** The tool calls the agent made for one answer: what it called, with what, and what came back. */
export function ToolCalls({ calls }: { calls: ToolCall[] }) {
  return (
    <div className="mb-2 space-y-1.5">
      {calls.map((call) => (
        <details key={call.id} className="group rounded-lg border border-border bg-background text-xs">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-muted hover:text-foreground">
            <span aria-hidden="true">{call.status === 'running' ? '⏳' : call.status === 'error' ? '⚠️' : '🔧'}</span>
            <span className="font-mono text-foreground">{call.name}</span>
            <span className="min-w-0 flex-1 truncate font-mono">{short(call.input)}</span>
            {call.output !== undefined && <span className="hidden truncate sm:inline">→ {short(call.output)}</span>}
            <span className="transition-transform group-open:rotate-90" aria-hidden="true">›</span>
          </summary>
          <div className="space-y-2 border-t border-border px-3 py-2 font-mono">
            <div>
              <p className="mb-1 font-sans text-muted">Input</p>
              <pre className="whitespace-pre-wrap break-all text-foreground">{JSON.stringify(call.input, null, 2)}</pre>
            </div>
            <div>
              <p className="mb-1 font-sans text-muted">{call.status === 'error' ? 'Error' : 'Result'}</p>
              <pre className={`whitespace-pre-wrap break-all ${call.status === 'error' ? 'text-error' : 'text-foreground'}`}>
                {call.output ?? 'Running…'}
              </pre>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
