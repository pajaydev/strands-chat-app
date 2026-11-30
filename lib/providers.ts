import { AnthropicModel } from '@strands-agents/sdk/models/anthropic';
import { BedrockModel } from '@strands-agents/sdk/models/bedrock';
import { OpenAIModel } from '@strands-agents/sdk/models/openai';
import type { ProviderId, Settings } from './types';

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  keyLabel: string;
  keyPlaceholder: string;
  keyUrl: string;
  /** Shown before (or instead of) the account's own model list. */
  presetModels: string[];
}

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic',
    keyLabel: 'Anthropic API key',
    keyPlaceholder: 'sk-ant-…',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    presetModels: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    keyLabel: 'OpenAI API key',
    keyPlaceholder: 'sk-…',
    keyUrl: 'https://platform.openai.com/api-keys',
    presetModels: ['gpt-5.4'],
  },
  bedrock: {
    id: 'bedrock',
    label: 'Amazon Bedrock',
    keyLabel: 'Bedrock API key',
    keyPlaceholder: 'ABSK…',
    keyUrl: 'https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html',
    presetModels: ['global.anthropic.claude-sonnet-4-6', 'us.amazon.nova-pro-v1:0'],
  },
};

export const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];
export const DEFAULT_REGION = 'us-west-2';

/**
 * The Strands model for the current settings. It runs in the browser: requests go from here
 * straight to the provider, so the key never reaches any server of ours.
 */
export function createModel(settings: Settings) {
  const apiKey = settings.apiKeys[settings.provider];
  const modelId = settings.models[settings.provider];
  switch (settings.provider) {
    case 'anthropic':
      return new AnthropicModel({ modelId, apiKey, clientConfig: { dangerouslyAllowBrowser: true } });
    case 'openai':
      return new OpenAIModel({ modelId, apiKey, clientConfig: { dangerouslyAllowBrowser: true } });
    case 'bedrock':
      return new BedrockModel({
        modelId,
        apiKey,
        region: settings.region || DEFAULT_REGION,
        // Strands signs the request with SigV4 first and then swaps in the API key as a Bearer token.
        // A browser has no AWS credentials to sign with, so give the signer placeholders; the header
        // it produces is replaced by the API key before the request is sent.
        clientConfig: { credentials: { accessKeyId: 'unused', secretAccessKey: 'unused' } },
      });
  }
}

/**
 * The chat models this key can use, which also checks the key works. Bedrock keys can't list
 * models, so Bedrock returns null and the presets (or a typed model ID) are used.
 */
export async function listModels(provider: ProviderId, apiKey: string): Promise<string[] | null> {
  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/models?limit=100', {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
    });
    if (!res.ok) throw new Error(await describeError(res));
    const body: { data: { id: string }[] } = await res.json();
    return body.data.map((m) => m.id);
  }
  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(await describeError(res));
    const body: { data: { id: string; created: number }[] } = await res.json();
    const notChat = /audio|realtime|transcribe|tts|image|search|embedding|moderation|dall-e|whisper/;
    return body.data
      .filter((m) => /^(gpt-|o\d|chatgpt-)/.test(m.id) && !notChat.test(m.id))
      .sort((a, b) => b.created - a.created)
      .map((m) => m.id);
  }
  return null;
}

async function describeError(res: Response): Promise<string> {
  if (res.status === 401 || res.status === 403) return 'That key was rejected. Check it and try again.';
  try {
    const body = await res.json();
    return body?.error?.message || `Request failed (HTTP ${res.status}).`;
  } catch {
    return `Request failed (HTTP ${res.status}).`;
  }
}
