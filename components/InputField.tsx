'use client';

import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

interface InputFieldProps {
  onSubmit: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  placeholder?: string;
}

export function InputField({ onSubmit, onStop, isStreaming, placeholder = 'Message the agent…' }: InputFieldProps) {
  const [input, setInput] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || isStreaming) return;
    onSubmit(text);
    setInput('');
    if (ref.current) ref.current.style.height = 'auto';
  };

  // Enter sends, Shift+Enter adds a line (but not while an IME is composing).
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };

  return (
    <form onSubmit={send} className="border-t border-border bg-background p-4 md:p-6">
      <div className="mx-auto flex max-w-3xl items-end gap-3">
        <textarea
          ref={ref}
          rows={1}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Message"
          className="max-h-[200px] flex-1 resize-none rounded-xl border border-border bg-surface px-4 py-3 text-foreground focus:border-accent focus:outline-none"
        />
        {isStreaming ? (
          <button type="button" onClick={onStop} className="rounded-xl border border-border px-6 py-3 text-foreground hover:bg-surface-hover">
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-xl bg-accent px-6 py-3 text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        )}
      </div>
    </form>
  );
}
