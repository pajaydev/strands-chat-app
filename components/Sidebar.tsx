'use client';

import { dateGroup } from '@/lib/conversations';
import { PROVIDERS } from '@/lib/providers';
import type { Conversation, Settings } from '@/lib/types';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  settings: Settings;
  keyReady: boolean;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenSettings: () => void;
}

const REPO_URL = 'https://github.com/pajaydev/strands-chat-app';

export function Sidebar({
  conversations,
  activeId,
  settings,
  keyReady,
  onNewChat,
  onSelect,
  onDelete,
  onOpenSettings,
}: SidebarProps) {
  const groups: [string, Conversation[]][] = [];
  for (const c of conversations) {
    const label = dateGroup(c.updatedAt);
    const group = groups.find(([l]) => l === label);
    if (group) group[1].push(c);
    else groups.push([label, [c]]);
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="p-4">
        <h1 className="text-base font-semibold text-foreground">Strands Chat</h1>
        <p className="mt-0.5 text-xs text-muted">A playground for Strands Agents</p>
      </div>

      <div className="px-3">
        <button
          onClick={onNewChat}
          className="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground transition-colors hover:bg-surface-hover"
        >
          <span className="text-lg leading-none">+</span> New chat
        </button>
      </div>

      <nav className="mt-4 flex-1 overflow-y-auto px-3" aria-label="Chat history">
        {conversations.length === 0 && (
          <p className="px-2 text-xs text-muted">Your chats will appear here. They stay in this browser.</p>
        )}
        {groups.map(([label, items]) => (
          <div key={label} className="mb-4">
            <p className="mb-1 px-2 text-xs text-muted">{label}</p>
            {items.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center rounded-lg ${c.id === activeId ? 'bg-surface-hover' : 'hover:bg-surface'}`}
              >
                <button
                  onClick={() => onSelect(c.id)}
                  className="min-w-0 flex-1 truncate px-2 py-2 text-left text-sm text-foreground"
                  title={c.title}
                >
                  {c.title}
                </button>
                <button
                  onClick={() => onDelete(c.id)}
                  className="mr-1 rounded p-1 text-muted opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 focus:opacity-100"
                  aria-label={`Delete "${c.title}"`}
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-border p-3">
        <button
          onClick={onOpenSettings}
          className="flex w-full items-center justify-between rounded-lg bg-surface px-3 py-2 text-left text-sm transition-colors hover:bg-surface-hover"
        >
          <span className="min-w-0">
            <span className="block text-foreground">{PROVIDERS[settings.provider].label}</span>
            <span className="block truncate text-xs text-muted">{settings.models[settings.provider]}</span>
          </span>
          <span
            className={`ml-2 h-2 w-2 flex-shrink-0 rounded-full ${keyReady ? 'bg-emerald-500' : 'bg-warning'}`}
            title={keyReady ? 'API key set' : 'No API key yet'}
          />
        </button>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="block px-1 text-xs text-muted hover:text-foreground"
        >
          Source on GitHub ↗
        </a>
      </div>
    </div>
  );
}
