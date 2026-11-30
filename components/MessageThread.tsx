'use client';

import { useEffect, useRef } from 'react';
import type { ChatMessage } from '@/lib/types';
import { MessageBubble } from './MessageBubble';
import { QuestionCards } from './QuestionCards';

interface MessageThreadProps {
  messages: ChatMessage[];
  streamingId: string | null;
  onQuestionClick: (question: string) => void;
}

export function MessageThread({ messages, streamingId, onQuestionClick }: MessageThreadProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  // Follow new text as it streams in, unless the reader has scrolled up.
  useEffect(() => {
    const el = containerRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const last = messages[messages.length - 1];
  return (
    <div
      ref={containerRef}
      onScroll={(e) => {
        const el = e.currentTarget;
        stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      className="flex-1 overflow-y-auto bg-background px-4 py-6 md:px-8"
    >
      <div className="mx-auto max-w-3xl">
        {messages.map((message) => (
          <div key={message.id}>
            <MessageBubble message={message} isStreaming={message.id === streamingId} />
            {message === last && message.role === 'assistant' && message.followUps && message.followUps.length > 0 && (
              <QuestionCards questions={message.followUps} onQuestionClick={onQuestionClick} disabled={streamingId !== null} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
