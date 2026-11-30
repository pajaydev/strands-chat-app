import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { ChatMessage } from '@/lib/types';
import { ToolCalls } from './ToolCalls';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming: boolean;
}

export function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isAssistantMessageEmpty = !isUser && !message.content.trim();

  const formatTime = (timestamp: number) =>
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(timestamp));

  const renderLoadingMessage = () => { 
    return (
      <div className="flex items-center space-x-3">
        <div className="flex space-x-1">
          <div className="w-2 h-2 rounded-full animate-pulse bg-accent/60" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 rounded-full animate-pulse bg-accent/60" style={{ animationDelay: '200ms' }}></div>
          <div className="w-2 h-2 rounded-full animate-pulse bg-accent/60" style={{ animationDelay: '400ms' }}></div>
        </div>
        <span className="text-muted italic">{message.toolCalls?.length ? 'Using tools…' : 'Thinking…'}</span>
      </div>
    );
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
      <div className={`max-w-[85%] min-w-0 ${isUser ? 'ml-auto' : 'mr-auto'}`}>
        <div className="text-xs mb-2 text-muted">
          <span>{isUser ? 'You' : 'Agent'}</span>
          <span className="ml-2 opacity-60">{formatTime(message.createdAt)}</span>
        </div>
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && <ToolCalls calls={message.toolCalls} />}
        <div
          className={`rounded-2xl p-5 leading-relaxed text-foreground markdown-content
            ${isUser ? 'bg-accent whitespace-pre-wrap' : message.error ? 'bg-error-bg border border-error-border text-error' : 'bg-surface border border-border'}`}
        >
          {isUser ? (
            message.content
          ) : isStreaming && isAssistantMessageEmpty ? (
            renderLoadingMessage()
          ) : (
            <div className="relative">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  code: ({ className, children, ...props }) => {
                    const match = /language-(\w+)/.exec(className || '');
                    const isInline = !match;
                    
                    return isInline ? (
                      <code className="bg-background/50 px-1.5 py-0.5 rounded text-sm" {...props}>
                        {children}
                      </code>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                  pre: ({ children }) => (
                    <pre className="bg-background rounded-lg p-4 overflow-x-auto my-3">
                      {children}
                    </pre>
                  ),
                  p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                  ul: ({ children }) => <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>,
                  li: ({ children }) => <li className="ml-2">{children}</li>,
                  h1: ({ children }) => <h1 className="text-xl font-bold mb-3 mt-4 first:mt-0">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-lg font-bold mb-2 mt-3 first:mt-0">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-base font-bold mb-2 mt-3 first:mt-0">{children}</h3>,
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-accent pl-4 italic my-3 text-muted">
                      {children}
                    </blockquote>
                  ),
                  a: ({ children, href }) => (
                    <a href={href} className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  em: ({ children }) => <em className="italic">{children}</em>,
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
