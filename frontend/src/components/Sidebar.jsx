import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePortfolio } from '../context/PortfolioContext';
import { 
  Briefcase, 
  PieChart, 
  MessageSquare, 
  TrendingUp, 
  Settings, 
  LogOut, 
  Sun, 
  Moon, 
  ShieldAlert,
  Sliders
} from 'lucide-react';

export default function Sidebar({ currentPage, setCurrentPage, onOpenSettings }) {
  const { user, logout } = useAuth();
  const { activePortfolioDetails } = usePortfolio();
  
  // Theme state
  const [theme, setTheme] = useState(() => {
    const saved = document.documentElement.getAttribute('data-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  });

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    setTheme(nextTheme);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: PieChart },
    ...(activePortfolioDetails ? [
      { id: 'portfolio-details', label: activePortfolioDetails.portfolio.portfolio_name, icon: Briefcase }
    ] : []),
    { id: 'comparison', label: 'Scenario Benchmarks', icon: TrendingUp },
    { id: 'chat-advisor', label: 'AI Risk Advisor', icon: MessageSquare }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <ShieldAlert size={26} color="#6366f1" />
        <span className="sidebar-logo-text">Risk Explainer</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`sidebar-link ${currentPage === item.id ? 'active' : ''}`}
              onClick={() => setCurrentPage(item.id)}
            >
              <Icon size={18} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {/* Theme and AI Settings */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="btn btn-secondary btn-sm" 
            style={{ flex: 1 }} 
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span style={{ marginLeft: '4px' }}>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          
          <button 
            className="btn btn-secondary btn-sm" 
            style={{ flex: 1 }} 
            onClick={onOpenSettings}
            title="Configure LLM API Provider Settings"
          >
            <Sliders size={15} />
            <span style={{ marginLeft: '4px' }}>AI Config</span>
          </button>
        </div>

        {/* User profile */}
        {user && (
          <div className="user-profile-badge">
            <div className="user-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="user-details">
              <span className="user-name">{user.name}</span>
              <span className="user-email">{user.email}</span>
            </div>
          </div>
        )}

        <button className="btn btn-danger btn-sm" onClick={logout} style={{ width: '100%' }}>
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
