'use client';

interface EmptyStateProps {
  keyReady: boolean;
  providerLabel: string;
  onOpenSettings: () => void;
  onPrompt: (prompt: string) => void;
}

export const STARTER_PROMPTS = [
  "What's an 18% tip on $86.40, split between 3 people?",
  'What time is it in Tokyo and in London right now?',
  'Explain AI agents vs. chatbots in three bullet points.',
  'Write a haiku about Rust and Python.',
];

export function EmptyState({ keyReady, providerLabel, onOpenSettings, onPrompt }: EmptyStateProps) {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col justify-center py-10">
      <h2 className="text-2xl font-medium text-foreground">Try Strands Agents in your browser</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Chat with an agent built on the{' '}
        <a href="https://strandsagents.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          Strands Agents SDK
        </a>
        . Bring your own Anthropic, OpenAI or Bedrock key; it stays in your browser. The agent can use tools, and every
        answer comes with follow-up questions.
      </p>

      {!keyReady && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-border bg-warning-bg p-4">
          <div>
            <p className="text-sm text-foreground">Add an API key to start</p>
            <p className="text-xs text-muted">Pick a provider and paste a key. Takes 30 seconds.</p>
          </div>
          <button
            onClick={onOpenSettings}
            className="flex-shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Add key
          </button>
        </div>
      )}

      <p className="mb-2 mt-8 text-xs text-muted">{keyReady ? `Ask ${providerLabel} something` : 'Then try one of these'}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => onPrompt(prompt)}
            className="rounded-xl border border-border bg-surface p-4 text-left text-sm text-foreground transition-colors hover:border-accent hover:bg-surface-hover"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
