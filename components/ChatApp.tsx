'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { InputField } from '@/components/InputField';
import { MessageThread } from '@/components/MessageThread';
import { SettingsPanel } from '@/components/SettingsPanel';
import { Sidebar } from '@/components/Sidebar';
import { runTurn, splitFollowUps, type RunningTurn } from '@/lib/agent';
import { loadConversations, saveConversations, titleFrom } from '@/lib/conversations';
import { PROVIDERS } from '@/lib/providers';
import { hasKey, loadSettings, saveSettings } from '@/lib/settings';
import type { ChatMessage, Conversation, Settings } from '@/lib/types';

function friendlyError(error: unknown, providerLabel: string): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/401|403|invalid.*(key|token)|authentication|unauthori[sz]ed|incorrect api key/i.test(message)) {
    return `${providerLabel} rejected the API key. Open settings to check it.`;
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return `Couldn't reach ${providerLabel}. Check your connection, then try again.`;
  }
  if (/model/i.test(message) && /not.*(found|exist|available|access)/i.test(message)) {
    return `This key can't use that model. Pick another one in settings.\n\n${message}`;
  }
  return message;
}

// Rendered only in the browser (see app/page.tsx), so saved settings and chats load on the first render.
export default function ChatApp() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const turn = useRef<RunningTurn | null>(null);

  // Save history whenever it changes, except mid-stream (that would write on every token).
  useEffect(() => {
    if (!streamingId) saveConversations(conversations);
  }, [conversations, streamingId]);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const currentSettings = settings;
  const keyReady = hasKey(settings);
  const providerLabel = PROVIDERS[settings.provider].label;

  const updateConversation = useCallback((id: string, change: (c: Conversation) => Conversation) => {
    setConversations((list) => list.map((c) => (c.id === id ? change(c) : c)));
  }, []);

  const updateMessage = useCallback(
    (conversationId: string, messageId: string, change: (m: ChatMessage) => ChatMessage) => {
      updateConversation(conversationId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === messageId ? change(m) : m)),
      }));
    },
    [updateConversation],
  );

  const send = (text: string, settings = currentSettings) => {
    if (streamingId) return;
    if (!hasKey(settings)) {
      setPendingPrompt(text); // sent automatically once a key is saved
      setSettingsOpen(true);
      return;
    }

    const now = Date.now();
    let conversation = active;
    if (!conversation) {
      conversation = {
        id: crypto.randomUUID(),
        title: titleFrom(text),
        createdAt: now,
        updatedAt: now,
        provider: settings.provider,
        modelId: settings.models[settings.provider],
        messages: [],
        agentMessages: [],
      };
      const created = conversation;
      setConversations((list) => [created, ...list]);
      setActiveId(created.id);
    }

    const conversationId = conversation.id;
    const history = conversation.agentMessages;
    const user: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: text, createdAt: now };
    const reply: ChatMessage = { id: crypto.randomUUID(), role: 'assistant', content: '', createdAt: now, toolCalls: [] };
    updateConversation(conversationId, (c) => ({
      ...c,
      updatedAt: now,
      provider: settings.provider,
      modelId: settings.models[settings.provider],
      messages: [...c.messages, user, reply],
    }));
    setStreamingId(reply.id);

    let raw = '';
    const running = runTurn(settings, history, text, {
      onText: (delta) => {
        raw += delta;
        const { answer } = splitFollowUps(raw);
        updateMessage(conversationId, reply.id, (m) => ({ ...m, content: answer }));
      },
      onToolStart: (call) =>
        updateMessage(conversationId, reply.id, (m) => ({
          ...m,
          toolCalls: [...(m.toolCalls ?? []), { ...call, status: 'running' }],
        })),
      onToolEnd: ({ id, status, output }) =>
        updateMessage(conversationId, reply.id, (m) => ({
          ...m,
          toolCalls: (m.toolCalls ?? []).map((t) => (t.id === id ? { ...t, status, output } : t)),
        })),
    });
    turn.current = running;

    running.done
      .then((agentMessages) => {
        const { answer, followUps } = splitFollowUps(raw);
        updateConversation(conversationId, (c) => ({
          ...c,
          agentMessages,
          updatedAt: Date.now(),
          messages: c.messages.map((m) =>
            m.id === reply.id ? { ...m, content: answer || '_Stopped._', followUps } : m,
          ),
        }));
      })
      .catch((error) => {
        console.error(error);
        updateMessage(conversationId, reply.id, (m) => ({
          ...m,
          content: friendlyError(error, PROVIDERS[settings.provider].label),
          error: true,
        }));
      })
      .finally(() => {
        turn.current = null;
        setStreamingId(null);
      });
  };

  const saveAndClose = (next: Settings) => {
    saveSettings(next);
    setSettings(next);
    setSettingsOpen(false);
    // Send the message the visitor typed before they had a key.
    if (pendingPrompt && hasKey(next)) {
      setPendingPrompt(null);
      send(pendingPrompt, next);
    }
  };

  const newChat = () => {
    setActiveId(null);
    setSidebarOpen(false);
  };

  const deleteChat = (id: string) => {
    if (id === activeId && streamingId) turn.current?.cancel();
    setConversations((list) => list.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
  };

  const sidebar = (
    <Sidebar
      conversations={conversations}
      activeId={activeId}
      settings={settings}
      keyReady={keyReady}
      onNewChat={newChat}
      onSelect={(id) => {
        if (!streamingId) setActiveId(id);
        setSidebarOpen(false);
      }}
      onDelete={deleteChat}
      onOpenSettings={() => {
        setSettingsOpen(true);
        setSidebarOpen(false);
      }}
    />
  );

  return (
    <div className="flex h-dvh bg-background">
      <div className="hidden w-64 flex-shrink-0 border-r border-border md:block">{sidebar}</div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 border-r border-border">{sidebar}</div>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3">
          <button onClick={() => setSidebarOpen(true)} className="text-muted hover:text-foreground md:hidden" aria-label="Open chat history">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <p className="min-w-0 flex-1 truncate text-sm text-foreground">{active?.title ?? 'New chat'}</p>
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex-shrink-0 truncate rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-foreground"
          >
            {providerLabel} · {settings.models[settings.provider]}
          </button>
        </header>

        {!active ? (
          <div className="flex-1 overflow-y-auto px-4 md:px-8">
            <EmptyState
              keyReady={keyReady}
              providerLabel={providerLabel}
              onOpenSettings={() => setSettingsOpen(true)}
              onPrompt={send}
            />
          </div>
        ) : (
          <MessageThread messages={active?.messages ?? []} streamingId={streamingId} onQuestionClick={send} />
        )}

        <InputField onSubmit={send} onStop={() => turn.current?.cancel()} isStreaming={streamingId !== null} />
      </main>

      {settingsOpen && (
        <SettingsPanel settings={settings} onClose={() => setSettingsOpen(false)} onSave={saveAndClose} />
      )}
    </div>
  );
}
