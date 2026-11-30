import { Agent, type MessageData } from '@strands-agents/sdk';
import { createModel } from './providers';
import { DEMO_TOOLS } from './tools';
import type { Settings } from './types';

export const FOLLOW_UP_SEPARATOR = '---FOLLOW_UP_QUESTIONS---';

export const SYSTEM_PROMPT = `You are a helpful AI assistant running in a Strands Agents demo app.
Use your tools when they help: calculator for any arithmetic, current_time for dates and times.

After answering, suggest 4 follow-up questions the user might ask next.
Format your response as:
1. Your answer, in Markdown.
2. A line containing only ${FOLLOW_UP_SEPARATOR}
3. Exactly 4 follow-up questions, one per line, with no numbering.
Don't repeat the user's question, and avoid yes/no questions.`;

export interface TurnCallbacks {
  onText: (text: string) => void;
  onToolStart: (call: { id: string; name: string; input: unknown }) => void;
  onToolEnd: (result: { id: string; status: 'success' | 'error'; output: string }) => void;
}

export interface RunningTurn {
  /** Resolves with the agent's full history once the turn ends, ready to save and reuse. */
  done: Promise<MessageData[]>;
  cancel: () => void;
}

/**
 * Run one user turn. A fresh Agent is built from the saved history each time, so a conversation
 * keeps its context across turns, reloads and model switches.
 */
export function runTurn(settings: Settings, history: MessageData[], prompt: string, cb: TurnCallbacks): RunningTurn {
  const agent = new Agent({
    model: createModel(settings),
    systemPrompt: SYSTEM_PROMPT,
    tools: settings.toolsEnabled ? DEMO_TOOLS : [],
    messages: history,
    printer: false,
  });

  const done = (async () => {
    let sawToolSinceText = false;
    for await (const event of agent.stream(prompt)) {
      if (event.type === 'modelStreamUpdateEvent') {
        const e = event.event;
        if (e.type === 'modelContentBlockDeltaEvent' && e.delta.type === 'textDelta') {
          // Text after a tool call is a new paragraph, not a continuation of the last sentence.
          cb.onText(sawToolSinceText ? `\n\n${e.delta.text}` : e.delta.text);
          sawToolSinceText = false;
        }
      } else if (event.type === 'beforeToolCallEvent') {
        cb.onToolStart({ id: event.toolUse.toolUseId, name: event.toolUse.name, input: event.toolUse.input });
        sawToolSinceText = true;
      } else if (event.type === 'toolResultEvent') {
        const { toolUseId, status, content } = event.result;
        const output = content
          .map((c) => ('text' in c && typeof c.text === 'string' ? c.text : JSON.stringify('json' in c ? c.json : c)))
          .join('\n');
        cb.onToolEnd({ id: toolUseId, status, output });
      }
    }
    return agent.messages.map((m) => m.toJSON());
  })();

  return { done, cancel: () => agent.cancel() };
}

/** Split a reply into the answer and its follow-up questions. Works on partial (streaming) text too. */
export function splitFollowUps(text: string): { answer: string; followUps: string[] } {
  const [answer, rest = ''] = text.split(FOLLOW_UP_SEPARATOR);
  const followUps = rest
    .split('\n')
    .map((q) => q.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 4);
  return { answer: answer.trim(), followUps };
}
