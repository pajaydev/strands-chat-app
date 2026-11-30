# Strands Chat

A browser playground for the [Strands Agents](https://strandsagents.com) TypeScript SDK. Bring your own Anthropic, OpenAI or Amazon Bedrock key, chat with an agent, and watch it call tools.

**Try it: [strands-chat-app.vercel.app](https://strands-chat-app.vercel.app)**

![Adding an Anthropic key, then the agent calling a calculator tool, streaming its answer, suggesting follow-ups, and saving the chat to history](docs/demo.gif)

## What you can do

- **Pick a provider and model:** Anthropic, OpenAI or Bedrock. Check your key, and pick from the models it can use, or type any model ID.
- **Watch tool calls:** the agent has a calculator and a clock. Each call shows what the agent sent and what came back.
- **Keep your chats:** conversations are saved in your browser, and reopening one continues with its context.
- **Follow-up questions:** every answer suggests what to ask next.

## Your key stays in your browser

There's no backend. The agent runs in your browser, and requests go straight from your browser to the provider you chose. Keys are kept in this tab only, unless you tick **Remember keys on this device**. Chat history is in `localStorage` and never includes keys.

For Bedrock, use a [Bedrock API key](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html), preferably a short-term one, not your AWS access keys.

## Run it locally

Needs Node.js 22 or later.

```bash
git clone https://github.com/pajaydev/strands-chat-app.git
cd strands-chat-app
npm install
npm run dev
```

Open http://localhost:3000.

## How it works

| File | What it does |
|---|---|
| `lib/agent.ts` | Builds a Strands `Agent` for each turn from the saved history, and streams text and tool calls |
| `lib/providers.ts` | Creates the Anthropic, OpenAI or Bedrock model, and lists the models a key can use |
| `lib/tools.ts` | The demo tools, defined with `tool()` and a Zod schema |
| `lib/conversations.ts`, `lib/settings.ts` | Chat history and settings in browser storage |
| `app/page.tsx` | The chat UI |

Add your own tool in `lib/tools.ts` and add it to `DEMO_TOOLS`.
