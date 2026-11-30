'use client';

import { useState } from 'react';
import { listModels, PROVIDER_IDS, PROVIDERS } from '@/lib/providers';
import type { ProviderId, Settings } from '@/lib/types';

// Rendered only while open, so each opening starts from the saved settings.
interface SettingsPanelProps {
  settings: Settings;
  onClose: () => void;
  onSave: (settings: Settings) => void;
}

type KeyCheck = { state: 'idle' | 'checking' | 'ok' | 'error'; message?: string };

const input =
  'w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground focus:border-accent focus:outline-none';

export function SettingsPanel({ settings, onClose, onSave }: SettingsPanelProps) {
  const [draft, setDraft] = useState(settings);
  const [models, setModels] = useState<Partial<Record<ProviderId, string[]>>>({});
  const [check, setCheck] = useState<KeyCheck>({ state: 'idle' });

  const provider = PROVIDERS[draft.provider];
  const key = draft.apiKeys[draft.provider];
  const model = draft.models[draft.provider];
  const options = Array.from(new Set([...(models[draft.provider] ?? provider.presetModels), model]));

  const update = (patch: Partial<Settings>) => setDraft((d) => ({ ...d, ...patch }));
  const setKey = (value: string) => {
    update({ apiKeys: { ...draft.apiKeys, [draft.provider]: value } });
    setCheck({ state: 'idle' });
  };
  const setModel = (value: string) => update({ models: { ...draft.models, [draft.provider]: value } });

  // Checking the key also fetches the models it can use, so the list matches the account.
  const checkKey = async () => {
    setCheck({ state: 'checking' });
    try {
      const found = await listModels(draft.provider, key.trim());
      if (found === null) {
        setCheck({ state: 'ok', message: "Saved. Bedrock keys are checked on your first message." });
        return;
      }
      setModels((m) => ({ ...m, [draft.provider]: found }));
      if (found.length && !found.includes(model)) {
        const preferred = provider.presetModels.find((p) => found.includes(p)) ?? found[0];
        setModel(preferred);
      }
      setCheck({ state: 'ok', message: `Key works. ${found.length} models available.` });
    } catch (e) {
      setCheck({ state: 'error', message: e instanceof Error ? e.message : 'Could not check the key.' });
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />
      <aside
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-background shadow-2xl"
        aria-label="Settings"
      >
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="text-lg text-foreground">Model & API key</h2>
          <button onClick={onClose} className="text-muted hover:text-foreground" aria-label="Close settings">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form
          className="flex-1 space-y-6 overflow-y-auto p-5"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ ...draft, apiKeys: { ...draft.apiKeys, [draft.provider]: key.trim() } });
          }}
        >
          <div>
            <p className="mb-2 text-sm text-foreground">Provider</p>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surface p-1" role="radiogroup">
              {PROVIDER_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={draft.provider === id}
                  onClick={() => {
                    update({ provider: id });
                    setCheck({ state: 'idle' });
                  }}
                  className={`rounded-md px-2 py-2 text-sm transition-colors ${
                    draft.provider === id ? 'bg-accent text-white' : 'text-muted hover:text-foreground'
                  }`}
                >
                  {PROVIDERS[id].label.replace('Amazon ', '')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <label htmlFor="api-key" className="text-sm text-foreground">
                {provider.keyLabel}
              </label>
              <a href={provider.keyUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">
                Get a key ↗
              </a>
            </div>
            <div className="flex gap-2">
              <input
                id="api-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder={provider.keyPlaceholder}
                className={input}
              />
              <button
                type="button"
                onClick={checkKey}
                disabled={!key.trim() || check.state === 'checking'}
                className="flex-shrink-0 rounded-lg border border-border px-3 text-sm text-foreground hover:bg-surface-hover disabled:opacity-40"
              >
                {check.state === 'checking' ? 'Checking…' : 'Check'}
              </button>
            </div>
            {check.message && (
              <p className={`mt-2 text-xs ${check.state === 'error' ? 'text-error' : 'text-emerald-400'}`}>{check.message}</p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Your key stays in this browser and is sent only to {provider.label}. This site has no server that
              sees it.
            </p>
            <label className="mt-3 flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={draft.rememberKeys}
                onChange={(e) => update({ rememberKeys: e.target.checked })}
                className="accent-accent"
              />
              Remember keys on this device
            </label>
            {!draft.rememberKeys && <p className="mt-1 text-xs text-muted">Otherwise they&rsquo;re cleared when you close the tab.</p>}
          </div>

          <div>
            <label htmlFor="model" className="mb-2 block text-sm text-foreground">
              Model
            </label>
            <select id="model" value={model} onChange={(e) => setModel(e.target.value)} className={input}>
              {options.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              aria-label="Or type a model ID"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="…or type any model ID"
              className={`${input} mt-2 font-mono text-xs`}
            />
          </div>

          {draft.provider === 'bedrock' && (
            <div>
              <label htmlFor="region" className="mb-2 block text-sm text-foreground">
                AWS region
              </label>
              <input id="region" value={draft.region} onChange={(e) => update({ region: e.target.value })} className={input} />
            </div>
          )}

          <label className="flex items-start gap-3 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              checked={draft.toolsEnabled}
              onChange={(e) => update({ toolsEnabled: e.target.checked })}
              className="mt-1 accent-accent"
            />
            <span>
              <span className="block text-sm text-foreground">Give the agent tools</span>
              <span className="block text-xs text-muted">
                A calculator and a clock. You&rsquo;ll see each tool call the agent makes in the chat.
              </span>
            </span>
          </label>

          <button type="submit" className="w-full rounded-lg bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-hover">
            Save
          </button>
        </form>
      </aside>
    </>
  );
}
