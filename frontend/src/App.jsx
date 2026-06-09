import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import Sidebar from './components/Sidebar';
import LlmSettingsModal from './components/LlmSettingsModal';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PortfolioDetails from './pages/PortfolioDetails';
import AIAdvisor from './pages/AIAdvisor';
import Comparison from './pages/Comparison';

function MainLayout() {
  const { user } = useAuth();
  const { fetchPortfolioDetails } = usePortfolio();

  const [currentPage, setCurrentPage] = useState('dashboard');
  const [activeId, setActiveId] = useState(null);
  const [isAuthLogin, setIsAuthLogin] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // If not logged in, render auth pages
  if (!user) {
    return isAuthLogin ? (
      <Login onToggleAuth={() => setIsAuthLogin(false)} />
    ) : (
      <Register onToggleAuth={() => setIsAuthLogin(true)} />
    );
  }

  // Route selector
  const handleSelectPortfolio = async (id) => {
    setActiveId(id);
    await fetchPortfolioDetails(id);
    setCurrentPage('portfolio-details');
  };

  const renderActivePage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onSelectPortfolio={handleSelectPortfolio} />;
      case 'portfolio-details':
        return (
          <PortfolioDetails 
            portfolioId={activeId} 
            onBack={() => setCurrentPage('dashboard')} 
          />
        );
      case 'chat-advisor':
        return <AIAdvisor />;
      case 'comparison':
        return <Comparison />;
      default:
        return <Dashboard onSelectPortfolio={handleSelectPortfolio} />;
    }
  };

  return (
    <div className="app-container">
      {/* Dynamic Navigation Sidebar */}
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage} 
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Content Router */}
      <main style={{ flex: 1, minHeight: '100vh' }}>
        {renderActivePage()}
      </main>

      {/* Global AI Config Modal */}
      <LlmSettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortfolioProvider>
        <MainLayout />
      </PortfolioProvider>
    </AuthProvider>
  );
}
