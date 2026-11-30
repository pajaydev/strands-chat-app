import { DEFAULT_REGION, PROVIDERS } from './providers';
import type { ProviderId, Settings } from './types';

// Keys are stored apart from the other settings: in sessionStorage (cleared when the tab closes)
// unless the user ticks "remember", then in localStorage. Nothing is ever sent to a server of ours.
const SETTINGS_KEY = 'strands-chat:settings';
const KEYS_KEY = 'strands-chat:keys';

const NO_KEYS: Record<ProviderId, string> = { anthropic: '', openai: '', bedrock: '' };

export const DEFAULT_SETTINGS: Settings = {
  provider: 'anthropic',
  apiKeys: NO_KEYS,
  models: {
    anthropic: PROVIDERS.anthropic.presetModels[0],
    openai: PROVIDERS.openai.presetModels[0],
    bedrock: PROVIDERS.bedrock.presetModels[0],
  },
  region: DEFAULT_REGION,
  toolsEnabled: true,
  rememberKeys: false,
};

function read<T>(storage: Storage, key: string): Partial<T> {
  try {
    return JSON.parse(storage.getItem(key) || '{}');
  } catch {
    return {};
  }
}

export function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  const saved = read<Settings>(localStorage, SETTINGS_KEY);
  const keys = { ...read<typeof NO_KEYS>(localStorage, KEYS_KEY), ...read<typeof NO_KEYS>(sessionStorage, KEYS_KEY) };
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    models: { ...DEFAULT_SETTINGS.models, ...saved.models },
    apiKeys: { ...NO_KEYS, ...keys },
  };
}

export function saveSettings(settings: Settings): void {
  const { apiKeys, ...rest } = settings;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(rest));
  sessionStorage.setItem(KEYS_KEY, JSON.stringify(apiKeys));
  if (settings.rememberKeys) localStorage.setItem(KEYS_KEY, JSON.stringify(apiKeys));
  else localStorage.removeItem(KEYS_KEY);
}

export function hasKey(settings: Settings): boolean {
  return settings.apiKeys[settings.provider].trim().length > 0;
}
