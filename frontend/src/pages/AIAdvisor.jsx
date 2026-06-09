import React, { useState, useRef, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { portfolioService } from '../services/api';
import { MessageSquare, Send, Bot, ShieldAlert, Sparkles, RefreshCw } from 'lucide-react';

export default function AIAdvisor() {
  const { activePortfolioDetails, llmConfig } = usePortfolio();
  
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      content: "Hello! I am your personal AI Investment Advisor. Ask me anything about your active portfolio's risk, sector exposures, or how you can optimize your asset allocations."
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!activePortfolioDetails) {
    return (
      <div className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
        <Bot size={54} color="var(--text-muted)" style={{ strokeWidth: 1.2, marginBottom: '16px' }} />
        <h3>Active Portfolio Required</h3>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', textAlign: 'center', marginTop: '8px', fontSize: '0.9rem' }}>
          Please go to the Dashboard, create or open a portfolio, and set up your allocations before consulting the AI Advisor.
        </p>
      </div>
    );
  }

  const { portfolio, metrics } = activePortfolioDetails;

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text || !text.trim()) return;

    // Add user bubble
    const userMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setChatLoading(true);

    try {
      // Map history format: { role: 'user' | 'assistant', content: string }
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content
      }));

      const res = await portfolioService.chatWithAdvisor(
        portfolio.id,
        text,
        history,
        llmConfig
      );

      setMessages(prev => [...prev, { role: 'ai', content: res.reply }]);
    } catch (err) {
      setMessages(prev => [
        ...prev, 
        { role: 'ai', content: "I'm sorry, I encountered an issue analyzing your request. Please check your AI API key parameters or try again later." }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const chips = [
    "Why is my portfolio risky?",
    "How can I reduce overall volatility?",
    "Should I invest more in bonds?"
  ];

  return (
    <div className="main-content">
      {/* Top Header */}
      <div className="top-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={26} color="var(--color-primary)" />
            AI PORTFOLIO CHAT ADVISOR
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            Consult with your personal CIO regarding asset rebalancing, hedging, and volatility mitigation
          </p>
        </div>
      </div>

      <div className="grid-1-2" style={{ alignItems: 'start' }}>
        {/* Info panel */}
        <div className="panel">
          <h3>PORTFOLIO CONTEXT</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '20px' }}>
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CONSULTING ON:</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--color-primary)' }}>{portfolio.portfolio_name}</div>
            </div>
            
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>RISK LEVEL:</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '700', color: metrics.riskScore > 60 ? 'var(--color-high)' : 'var(--color-low)' }}>
                {metrics.riskScore}% ({metrics.riskLevel})
              </div>
            </div>

            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>DIVERSIFICATION SCORE:</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '700', color: metrics.diversificationScore > 50 ? 'var(--color-low)' : 'var(--color-high)' }}>
                {metrics.diversificationScore}% ({metrics.diversificationLevel})
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>SUGGESTED DISCUSSIONS:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {chips.map(chip => (
                  <button 
                    key={chip} 
                    className="btn btn-secondary btn-sm" 
                    style={{ justifyContent: 'flex-start', textAlign: 'left', fontSize: '0.8rem' }}
                    onClick={() => handleSendMessage(chip)}
                    disabled={chatLoading}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Chat box panel */}
        <div className="panel chat-container">
          <div className="chat-history">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-bubble ${msg.role}`}>
                {msg.content}
              </div>
            ))}
            
            {chatLoading && (
              <div className="chat-bubble ai" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                <RefreshCw size={14} className="animate-spin" />
                <span>AI Advisor is compiling recommendations...</span>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          <form 
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <input
              type="text"
              className="input-control"
              placeholder="Ask a question (e.g. How will a market crash affect me?)..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={chatLoading}
            />
            <button type="submit" className="btn btn-primary" disabled={chatLoading} style={{ padding: '0 20px' }}>
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
