import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, Send, Plus, Copy, Check, Search, Trash2 } from 'lucide-react';
import { makeSafeId, sanitizeText } from '../lib/validation';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ConversationThread {
  id: string;
  title: string;
  messages: ChatMessage[];
}

const STORAGE_KEY = 'mkg_ai_conversations';

const SUGGESTED_PROMPTS = [
  'Explain how to identify a spear-phishing email targeting finance teams.',
  'How do SPF, DKIM, and DMARC work together to stop domain spoofing?',
  'What HTTP security headers should every modern web application enforce?',
  'Create a 30-day cybersecurity hardening checklist for a growing business.',
];

export const AiAssistantPage: React.FC = () => {
  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [activeThreadId, setActiveThreadId] = useState<string>(() => makeSafeId('conv'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, 25)));
    } catch {
      // Non-fatal storage fallback
    }
  }, [threads]);

  const persistThread = (threadId: string, updatedMessages: ChatMessage[]) => {
    if (updatedMessages.length === 0) return;
    const title = sanitizeText(updatedMessages[0].content, 80) || 'MKG Cyber AI Chat';
    setThreads((prev) => {
      const exists = prev.some((t) => t.id === threadId);
      if (exists) {
        return prev.map((t) => (t.id === threadId ? { ...t, title, messages: updatedMessages.slice(-40) } : t));
      }
      return [{ id: threadId, title, messages: updatedMessages.slice(-40) }, ...prev];
    });
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;

    setErrorMsg('');
    const nextUserMsg: ChatMessage = { role: 'user', content: text };
    const optimisticMessages = [...messages, nextUserMsg];
    setMessages(optimisticMessages);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-6),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to reach MKG Cyber AI.');
      }
      const finalMessages: ChatMessage[] = [
        ...optimisticMessages,
        { role: 'assistant', content: String(data.reply || '') },
      ];
      setMessages(finalMessages);
      persistThread(activeThreadId, finalMessages);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setActiveThreadId(makeSafeId('conv'));
    setMessages([]);
    setErrorMsg('');
  };

  const deleteThread = (threadId: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (activeThreadId === threadId) startNewChat();
  };

  const filteredThreads = threads.filter((t) =>
    t.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[72vh]">
        {/* Sidebar: History & Search */}
        <aside className="lg:col-span-3 mkg-surface rounded-2xl p-4 flex flex-col gap-4">
          <button
            type="button"
            onClick={startNewChat}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Conversation
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#070B14] border border-white/10 text-xs text-white placeholder:text-slate-500"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5">
            {filteredThreads.length === 0 ? (
              <p className="text-xs text-slate-500 p-2 leading-relaxed">
                Start a conversation to save and search your MKG Cyber AI history locally in your browser.
              </p>
            ) : (
              filteredThreads.map((t) => (
                <div
                  key={t.id}
                  className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer ${
                    activeThreadId === t.id ? 'bg-[#1677FF]/20 text-[#00D4FF]' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveThreadId(t.id);
                      setMessages(t.messages);
                    }}
                    className="truncate text-left flex-1"
                  >
                    {t.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteThread(t.id)}
                    aria-label="Delete conversation"
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="lg:col-span-9 mkg-surface rounded-2xl flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#1677FF]/15 border border-[#1677FF]/40 flex items-center justify-center">
                <Bot className="w-5 h-5 text-[#00D4FF]" />
              </div>
              <div>
                <h1 className="font-display text-base font-bold">MKG CYBER AI</h1>
                <p className="text-xs text-slate-400">
                  Defensive Cybersecurity Assistant · Megha Kumari Gupta Cyber Security
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 p-6 overflow-y-auto space-y-6 max-h-[56vh]">
            {messages.length === 0 ? (
              <div className="space-y-6 py-6">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="font-display text-2xl font-bold">How can MKG Cyber AI help protect your work today?</h2>
                  <p className="text-sm text-slate-300">
                    Ask about phishing indicators, security alerts, defensive web hardening, or CVE remediation steps.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="text-left p-4 rounded-xl bg-[#070B14] border border-white/10 hover:border-[#00D4FF]/50 text-xs sm:text-sm text-slate-200 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-2xl px-5 py-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#1677FF] text-white'
                        : 'bg-[#070B14] border border-white/10 text-slate-200'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <div className="prose prose-invert prose-sm max-w-none space-y-2">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(msg.content);
                        setCopiedIdx(idx);
                        setTimeout(() => setCopiedIdx(null), 1500);
                      }}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                    >
                      {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-[#00D4FF]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedIdx === idx ? 'Copied' : 'Copy response'}
                    </button>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div className="p-4 rounded-xl bg-[#070B14] border border-white/10 text-xs text-[#00D4FF] max-w-xs">
                Analyzing defensive context...
              </div>
            )}
            {errorMsg && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-white/10 bg-[#070B14]/60 flex gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask MKG Cyber AI a defensive cybersecurity question..."
              className="flex-1 px-4 py-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-50 text-sm font-semibold text-white"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
