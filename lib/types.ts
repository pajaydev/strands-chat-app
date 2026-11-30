import type { MessageData } from '@strands-agents/sdk';

export type ProviderId = 'anthropic' | 'openai' | 'bedrock';

export interface Settings {
  provider: ProviderId;
  /** API keys, per provider. Kept in this browser only; see lib/settings.ts. */
  apiKeys: Record<ProviderId, string>;
  /** Selected model ID, per provider. */
  models: Record<ProviderId, string>;
  /** AWS region, for Bedrock. */
  region: string;
  /** Give the agent the demo tools in lib/tools.ts. */
  toolsEnabled: boolean;
  /** Keep keys after the tab closes (localStorage instead of sessionStorage). */
  rememberKeys: boolean;
}

export interface ToolCall {
  id: string;
  name: string;
  input: unknown;
  output?: string;
  status: 'running' | 'success' | 'error';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  followUps?: string[];
  toolCalls?: ToolCall[];
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  provider: ProviderId;
  modelId: string;
  /** What the UI shows. */
  messages: ChatMessage[];
  /** The agent's own history (Strands MessageData), so a reopened chat keeps its context. */
  agentMessages: MessageData[];
}
