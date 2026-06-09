import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { 
  FolderPlus, 
  Trash2, 
  Eye, 
  FileText, 
  Award, 
  ShieldAlert, 
  Clock, 
  Plus, 
  Edit3,
  X
} from 'lucide-react';

export default function Dashboard({ onSelectPortfolio }) {
  const { portfolios, createPortfolio, deletePortfolio, updatePortfolio, loading } = usePortfolio();

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  // Field states
  const [portfolioName, setPortfolioName] = useState('');
  const [description, setDescription] = useState('');
  const [editId, setEditId] = useState(null);

  // Compute metrics summaries
  const totalPortfolios = portfolios.length;
  
  const portfoliosWithScores = portfolios.filter(p => p.risk_score !== null && p.risk_score > 0);
  
  const avgRisk = portfoliosWithScores.length > 0 
    ? Math.round(portfoliosWithScores.reduce((sum, p) => sum + p.risk_score, 0) / portfoliosWithScores.length)
    : 0;

  const avgDiv = portfoliosWithScores.length > 0
    ? Math.round(portfoliosWithScores.reduce((sum, p) => sum + p.diversification_score, 0) / portfoliosWithScores.length)
    : 0;

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!portfolioName.trim()) return;

    try {
      await createPortfolio(portfolioName, description);
      setPortfolioName('');
      setDescription('');
      setIsCreateOpen(false);
    } catch (err) {
      alert(err.message || 'Failed to create portfolio');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!portfolioName.trim()) return;

    try {
      await updatePortfolio(editId, portfolioName, description);
      setPortfolioName('');
      setDescription('');
      setIsEditOpen(false);
      setEditId(null);
    } catch (err) {
      alert(err.message || 'Failed to update portfolio');
    }
  };

  const openEditModal = (p) => {
    setEditId(p.id);
    setPortfolioName(p.portfolio_name);
    setDescription(p.description || '');
    setIsEditOpen(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete portfolio "${name}"? This action cannot be undone.`)) {
      try {
        await deletePortfolio(id);
      } catch (err) {
        alert(err.message || 'Failed to delete portfolio');
      }
    }
  };

  // Color functions for ratings
  const getRiskColor = (score) => {
    if (score === null || score === 0) return 'var(--text-muted)';
    if (score > 75) return 'var(--color-high)';
    if (score > 40) return 'var(--color-moderate)';
    return 'var(--color-low)';
  };

  const getDivColor = (score) => {
    if (score === null || score === 0) return 'var(--text-muted)';
    if (score > 75) return 'var(--color-low)';
    if (score > 40) return 'var(--color-accent)';
    return 'var(--color-high)';
  };

  return (
    <div className="main-content">
      {/* Top Header */}
      <div className="top-header">
        <div>
          <h1>INVESTMENT PORTFOLIO DASHBOARD</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            Monitor asset configurations, risk levels, and AI recommendations
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
          <Plus size={18} />
          Create Portfolio
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid-3">
        <div className="panel panel-glass kpi-card">
          <div className="kpi-icon">
            <FolderPlus size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-title">TOTAL PORTFOLIOS</span>
            <span className="kpi-value">{totalPortfolios}</span>
          </div>
        </div>

        <div className="panel panel-glass kpi-card">
          <div className="kpi-icon" style={{ color: getRiskColor(avgRisk), backgroundColor: `${getRiskColor(avgRisk)}15` }}>
            <ShieldAlert size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-title">AVERAGE RISK SCORE</span>
            <span className="kpi-value" style={{ color: getRiskColor(avgRisk) }}>
              {avgRisk > 0 ? `${avgRisk}%` : 'N/A'}
            </span>
          </div>
        </div>

        <div className="panel panel-glass kpi-card">
          <div className="kpi-icon" style={{ color: getDivColor(avgDiv), backgroundColor: `${getDivColor(avgDiv)}15` }}>
            <Award size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-title">AVG DIVERSIFICATION</span>
            <span className="kpi-value" style={{ color: getDivColor(avgDiv) }}>
              {avgDiv > 0 ? `${avgDiv}%` : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Portfolios Table Panel */}
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>MY PORTFOLIOS</h3>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            Loading investment portfolios...
          </div>
        ) : portfolios.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 40px', color: 'var(--text-secondary)' }}>
            <FolderPlus size={48} style={{ strokeWidth: 1, color: 'var(--text-muted)', marginBottom: '16px' }} />
            <h4 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>No portfolios found</h4>
            <p style={{ maxWidth: '400px', margin: '0 auto 20px', fontSize: '0.9rem' }}>
              Create an investment portfolio first, then define your allocations to run stress-tests and view AI reports.
            </p>
            <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
              <Plus size={16} />
              Create Portfolio
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Portfolio Name</th>
                  <th>Description</th>
                  <th>Risk Score</th>
                  <th>Diversification</th>
                  <th>Created Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {portfolios.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span 
                        onClick={() => onSelectPortfolio(p.id)}
                        style={{ fontWeight: '600', color: 'var(--color-primary)', cursor: 'pointer' }}
                      >
                        {p.portfolio_name}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.description || 'No description provided'}
                    </td>
                    <td>
                      {p.risk_score !== null && p.risk_score > 0 ? (
                        <span style={{ color: getRiskColor(p.risk_score), fontWeight: '700' }}>
                          {p.risk_score}%
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>0% (Empty)</span>
                      )}
                    </td>
                    <td>
                      {p.diversification_score !== null && p.diversification_score > 0 ? (
                        <span style={{ color: getDivColor(p.diversification_score), fontWeight: '700' }}>
                          {p.diversification_score}%
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>0% (Empty)</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={13} />
                        {new Date(p.created_at).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectPortfolio(p.id)}
                          title="Open portfolio allocations"
                        >
                          <Eye size={14} />
                          <span>View</span>
                        </button>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(p)}
                          title="Edit portfolio metadata"
                        >
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </button>
                        <button 
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(p.id, p.portfolio_name)}
                          title="Delete portfolio"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE MODAL */}
      {isCreateOpen && (
        <div className="modal-overlay">
          <div className="panel panel-glass modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3>CREATE NEW PORTFOLIO</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setIsCreateOpen(false)} style={{ padding: '6px' }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label>Portfolio Name</label>
                <input
                  type="text"
                  className="input-control"
                  placeholder="e.g. My Retirement Fund, Crypto Bets"
                  value={portfolioName}
                  onChange={(e) => setPortfolioName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="input-control"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  placeholder="Describe your long-term goals or strategy..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Portfolio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && (
        <div className="modal-overlay">
          <div className="panel panel-glass modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3>EDIT PORTFOLIO INFO</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setIsEditOpen(false)} style={{ padding: '6px' }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Portfolio Name</label>
                <input
                  type="text"
                  className="input-control"
                  value={portfolioName}
                  onChange={(e) => setPortfolioName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="input-control"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
