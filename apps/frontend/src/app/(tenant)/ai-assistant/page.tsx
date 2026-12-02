'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Sparkles,
  Send,
  Zap,
  TrendingUp,
  Mail,
  FileText,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

interface IMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  suggestions?: string[];
}

export default function AIAssistantPage() {
  const { user, activeTenant } = useAuthStore();
  const [messages, setMessages] = useState<IMessage[]>([
    {
      id: 'm1',
      sender: 'assistant',
      text: `Hello ${user?.firstName || 'Sarah'}! I'm your BusinessOS CRM Intelligence Copilot. I'm connected to your live pipeline, lead scoring models, and tenant database for ${activeTenant?.name || 'Apex Real Estate Partners'}.\n\nHow can I accelerate your revenue operations today?`,
      time: '10:00 AM',
      suggestions: [
        'Forecast Q3 revenue based on active deals',
        'Draft a follow-up email to Marcus Vance',
        'Identify deals at risk of stalling',
        'Summarize this week’s sales velocity',
      ],
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSendMessage = (textToSend?: string) => {
    const q = textToSend || inputQuery;
    if (!q.trim()) return;

    const userMsg: IMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: q,
      time: 'Just now',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsTyping(true);

    // Dynamic mock intelligence reply
    setTimeout(() => {
      let reply = '';
      if (q.toLowerCase().includes('forecast') || q.toLowerCase().includes('q3')) {
        reply = `📊 **Q3 2026 Pipeline Forecast Analysis:**\n- **Total Active Pipeline:** $1,770,000 across 84 open opportunities.\n- **Weighted Risk-Adjusted Close:** $1,142,000 (Confidence factor: 68.4%).\n- **Highest Probability Closes:**\n  1. *CareWell Polyclinic Wing B* ($240,000, 85% probability) - Expected June 30.\n  2. *Eco-Park Suites 12A* ($180,000, 70% probability) - Expected July 01.\n\nRecommendation: Prioritize hospital legal counsel review to guarantee closing before the end of Q2.`;
      } else if (q.toLowerCase().includes('email') || q.toLowerCase().includes('marcus')) {
        reply = `✉️ **Draft Follow-up Email for Marcus Vance (CFO, Vance Refrigeration):**\n\n**Subject:** Follow-up: Logistics Hub 4 Warehouse Specifications & Revised Lease Terms\n\nHi Marcus,\n\nFollowing our discussion regarding the 4,500 sq ft commercial cold-storage space at Logistics Hub 4, our architectural team has verified the electrical substation feed and dock height clearance specifications.\n\nI’ve attached the revised lease terms incorporating the requested 5-year renewal option. Would 2:00 PM this Thursday work for a brief 10-minute walkthrough call?\n\nBest regards,\n${user?.firstName || 'Sarah Connor'}\n${activeTenant?.name || 'Apex Real Estate Partners'}`;
      } else if (q.toLowerCase().includes('risk') || q.toLowerCase().includes('stall')) {
        reply = `⚠️ **2 Deals Identified with Risk Indicators:**\n1. *Global Retail Hubs Flagship Warehouse ($310,000):* Last client contact was 8 days ago. RFP competitor bidding window closes in 5 days.\n2. *Downtown Retail Showcase ($45,000):* Stuck in Discovery stage for 21 days with no scheduled site visits.\n\nRecommended Action: Dispatched automated engagement prompts to Rep David Kim.`;
      } else {
        reply = `I have analyzed your workspace records for "${q}". Our conversion velocity is pacing 14% higher than Q1 benchmarks, with an average deal size of $28,500. All compliance checks for active commercial leases are currently up to date.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: reply,
          time: 'Just now',
        },
      ]);
      setIsTyping(false);
    }, 600);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto flex flex-col h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-indigo-400 text-white flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-ink-primary">BusinessOS AI Intelligence Copilot</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                GPT-4o Enterprise Ready
              </span>
            </div>
            <p className="text-xs text-ink-secondary">
              Real-time context-aware assistant for pipeline analytics, communication drafting, and deal forecasting.
            </p>
          </div>
        </div>

        <button
          onClick={() => setMessages(messages.slice(0, 1))}
          className="p-2 text-ink-muted hover:text-ink-primary rounded-lg border border-line hover:bg-surface-subtle transition"
          title="Reset Conversation"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Chat Messages Body */}
      <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-surface-card border border-line rounded-2xl shadow-card">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'assistant' && (
              <div className="w-7 h-7 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 text-xs font-bold shadow-xs">
                AI
              </div>
            )}

            <div
              className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-primary text-white font-medium shadow-xs'
                  : 'bg-surface-subtle border border-line text-ink-primary'
              }`}
            >
              <div className="whitespace-pre-line">{msg.text}</div>

              {msg.suggestions && (
                <div className="mt-4 pt-3 border-t border-line space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted block">
                    Recommended Actions
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.suggestions.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSendMessage(s)}
                        className="px-2.5 py-1 rounded-lg bg-surface-card border border-line hover:border-primary text-ink-secondary hover:text-primary transition font-medium text-[11px]"
                      >
                        {s} →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <span
                className={`text-[10px] mt-2 block text-right ${
                  msg.sender === 'user' ? 'text-white/70' : 'text-ink-muted'
                }`}
              >
                {msg.time}
              </span>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-ink-muted pl-10">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span>Analyzing pipeline data and drafting response...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <div className="bg-surface-card border border-line rounded-2xl p-3 shadow-card shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Ask AI Copilot to analyze deals, draft messages, or forecast numbers..."
            className="flex-1 px-4 py-2.5 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-surface-card"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isTyping}
            className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-40 transition flex items-center gap-1.5"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
