import {useEffect, useRef, useState, type FormEvent} from 'react';
import {Hash, Search, Send, X} from 'lucide-react';
import type {ChatMessage, ChatRoom} from '../types';

interface ChatViewProps {
  room: ChatRoom | null;
  messages: ChatMessage[];
  currentUserId: string;
  loading: boolean;
  error: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSendMessage: (body: string) => Promise<void>;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
}

function formatDateHeading(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Today';
  return date.toLocaleDateString([], {month: 'short', day: 'numeric', year: 'numeric'});
}

export function ChatView({
  room,
  messages,
  currentUserId,
  loading,
  error,
  searchQuery,
  onSearchChange,
  onSendMessage,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const prevLengthRef = useRef(0);

  useEffect(() => {
    if (messages.length > prevLengthRef.current) {
      endRef.current?.scrollIntoView({behavior: 'smooth'});
    }
    prevLengthRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    prevLengthRef.current = 0;
  }, [room?.id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !room || sending) return;

    setSendError(null);
    setSending(true);
    try {
      await onSendMessage(trimmed);
      setDraft('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-slate-950">
      <header className="h-16 px-6 flex items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="min-w-0 flex items-baseline gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <Hash className="w-4 h-4 text-slate-400 dark:text-slate-500" aria-hidden="true" />
            <h1 className="text-base font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
              {room ? room.name : 'Select a room'}
            </h1>
          </div>
          {room && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span aria-hidden="true">·</span>
              <span className="truncate">{room.description}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                {messages.length} {messages.length === 1 ? 'message' : 'messages'}
              </span>
            </div>
          )}
        </div>

        <div className="relative w-56 sm:w-64 shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search messages"
            aria-label="Search messages in current room"
            maxLength={120}
            className="w-full pl-9 pr-8 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto">
          {error && (
            <div role="alert" className="mb-6 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-5" aria-busy="true" aria-label="Loading messages">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex items-start gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 space-y-2 pt-0.5">
                    <div className="h-3.5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                {searchQuery ? 'No matching messages' : 'No messages yet'}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {searchQuery
                  ? 'Try a different keyword or clear the search filter.'
                  : 'Start the conversation by sending the first message below.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {messages.map((message, index) => {
                const isOwn = message.authorId === currentUserId;
                const currentDay = formatDateHeading(message.createdAt);
                const prevDay = index > 0 ? formatDateHeading(messages[index - 1].createdAt) : null;
                const showDate = currentDay && currentDay !== prevDay;

                return (
                  <div key={message.id} className="py-4 first:pt-0">
                    {showDate && (
                      <div className="mb-4 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>{currentDay}</span>
                        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                      </div>
                    )}
                    <article className="flex items-start gap-3.5">
                      <div
                        className={`w-9 h-9 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                          isOwn
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                        aria-hidden="true"
                      >
                        {message.authorInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-1">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {message.authorName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {message.authorTitle}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
                            ·
                          </span>
                          <time
                            dateTime={message.createdAt}
                            className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500"
                          >
                            {formatTimestamp(message.createdAt)}
                          </time>
                        </div>
                        <p className="text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words max-w-[70ch]">
                          {message.body}
                        </p>
                      </div>
                    </article>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      <footer className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-2">
          {sendError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {sendError}
            </p>
          )}
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label htmlFor="message-input" className="sr-only">
                Message
              </label>
              <textarea
                id="message-input"
                rows={2}
                maxLength={2000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (draft.trim() && !sending) {
                      e.currentTarget.form?.requestSubmit();
                    }
                  }
                }}
                placeholder={room ? `Message ${room.name}...` : 'Select a room to send a message'}
                disabled={!room || sending}
                className="w-full resize-none px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!room || !draft.trim() || sending}
              className="inline-flex items-center gap-2 px-4 py-2.5 h-[42px] text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{sending ? 'Sending...' : 'Send'}</span>
            </button>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Press Enter to send, Shift+Enter for a new line.</span>
            <span className="font-mono tabular-nums">{draft.length} / 2000</span>
          </div>
        </form>
      </footer>
    </div>
  );
}
