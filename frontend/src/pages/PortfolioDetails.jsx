import React, { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { portfolioService } from '../services/api';
import RiskGauge from '../components/RiskGauge';
import { 
  Plus, 
  Trash2, 
  RefreshCw, 
  Download, 
  AlertTriangle, 
  Briefcase, 
  Sparkles,
  ArrowLeft,
  Activity,
  History,
  TrendingDown
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

export default function PortfolioDetails({ portfolioId, onBack }) {
  const { 
    activePortfolioDetails, 
    fetchPortfolioDetails, 
    saveAllocations, 
    loading, 
    actionLoading 
  } = usePortfolio();

  const [allocations, setAllocations] = useState([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Initial load
  useEffect(() => {
    if (portfolioId) {
      fetchPortfolioDetails(portfolioId)
        .then(details => {
          if (details && details.assets) {
            setAllocations(details.assets);
          }
        })
        .catch(err => {
          setErrorMsg('Failed to load portfolio details');
        });
    }
  }, [portfolioId]);

  // Sync state if backend updates
  useEffect(() => {
    if (activePortfolioDetails && activePortfolioDetails.assets) {
      setAllocations(activePortfolioDetails.assets);
    }
  }, [activePortfolioDetails]);

  if (loading && !activePortfolioDetails) {
    return (
      <div className="main-content" style={{ textAlign: 'center', padding: '100px' }}>
        <h2>Loading Portfolio Allocations...</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Analyzing risk metrics and stress indices...</p>
      </div>
    );
  }

  if (!activePortfolioDetails) {
    return (
      <div className="main-content">
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <div style={{ textAlign: 'center', padding: '60px' }}>
          <h3>Portfolio not found</h3>
        </div>
      </div>
    );
  }

  const { portfolio, report, metrics, stressScenarios, history } = activePortfolioDetails;

  // Form handlers
  const handleAddRow = () => {
    setAllocations(prev => [
      ...prev,
      {
        id: 'new_' + Date.now(),
        asset_name: '',
        asset_type: 'Stock',
        sector: 'Technology',
        country: 'US',
        allocation_percent: 10
      }
    ]);
  };

  const handleRemoveRow = (index) => {
    setAllocations(prev => prev.filter((_, i) => i !== index));
  };

  const handleRowChange = (index, field, value) => {
    setAllocations(prev => prev.map((item, i) => {
      if (i === index) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  // Live sum
  const allocationSum = allocations.reduce((sum, item) => sum + parseFloat(item.allocation_percent || 0), 0);
  const isSumValid = Math.abs(allocationSum - 100) < 0.1;

  const handleSaveAllocations = async () => {
    setSuccessMsg('');
    setErrorMsg('');

    if (allocations.length === 0) {
      setErrorMsg('Please add at least one asset allocation before analyzing.');
      return;
    }

    if (!isSumValid) {
      setErrorMsg(`Allocations sum must be exactly 100%. Current sum: ${allocationSum.toFixed(1)}%`);
      return;
    }

    // Validate asset names
    const hasEmptyName = allocations.some(a => !a.asset_name || !a.asset_name.trim());
    if (hasEmptyName) {
      setErrorMsg('All allocations must have a valid asset name.');
      return;
    }

    try {
      const cleanAllocations = allocations.map(a => ({
        asset_name: a.asset_name.trim(),
        asset_type: a.asset_type,
        sector: a.sector,
        country: a.country,
        allocation_percent: parseFloat(a.allocation_percent)
      }));

      await saveAllocations(portfolio.id, cleanAllocations);
      setSuccessMsg('Portfolio allocations saved and AI risk report recompiled successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Transaction failed. Please review values.');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      await portfolioService.downloadPdf(portfolio.id, portfolio.portfolio_name);
    } catch (err) {
      alert('Failed to generate PDF. Make sure allocations are analyzed.');
    }
  };

  // Recharts Formatters
  const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6'];
  
  const getChartData = (concentrationObj) => {
    return Object.entries(concentrationObj || {}).map(([name, value]) => ({
      name,
      value: Math.round(value * 10) / 10
    })).sort((a, b) => b.value - a.value);
  };

  const sectorChartData = getChartData(metrics.sectorConcentration);
  const classChartData = getChartData(metrics.assetClassConcentration);

  // Format AI report lines to exclude raw headings
  const renderAiSummary = () => {
    if (!report || !report.ai_summary) {
      return <p style={{ color: 'var(--text-muted)' }}>No AI report generated yet. Fill allocations and run risk calculations.</p>;
    }

    const lines = report.ai_summary.split('\n');
    return (
      <div className="markdown-content">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;

          // Catch markdown headers
          if (trimmed.startsWith('####') || trimmed.startsWith('###')) {
            const headingText = trimmed.replace(/^[#\s]+/g, '');
            return <h4 key={idx}>{headingText}</h4>;
          }

          if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
            // Check bold text in list items
            const itemText = trimmed.replace(/^[\-\*\s]+/g, '');
            const parts = itemText.split('**');
            return (
              <li key={idx} style={{ marginLeft: '12px', listStyleType: 'disc', marginBottom: '8px' }}>
                {parts.map((p, pidx) => pidx % 2 === 1 ? <strong key={pidx}>{p}</strong> : p)}
              </li>
            );
          }

          if (trimmed.match(/^\d+\./)) {
            // Numbered list
            const itemText = trimmed.replace(/^\d+[\.\s]+/g, '');
            const parts = itemText.split('**');
            return (
              <li key={idx} style={{ marginLeft: '12px', listStyleType: 'decimal', marginBottom: '8px' }}>
                {parts.map((p, pidx) => pidx % 2 === 1 ? <strong key={pidx}>{p}</strong> : p)}
              </li>
            );
          }

          // Paragraph
          const boldParts = trimmed.split('**');
          return (
            <p key={idx}>
              {boldParts.map((p, pidx) => pidx % 2 === 1 ? <strong key={pidx}>{p}</strong> : p)}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="main-content">
      {/* Header navigations */}
      <div style={{ marginBottom: '20px' }}>
        <span 
          onClick={onBack} 
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500' }}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </span>
      </div>

      <div className="top-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Briefcase size={28} color="var(--color-primary)" />
            {portfolio.portfolio_name.toUpperCase()}
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            {portfolio.description || 'Define asset ratios below to calculate risk volatility indices'}
          </p>
        </div>
        <div className="header-actions">
          <button 
            className="btn btn-secondary" 
            onClick={handleDownloadPdf}
            disabled={allocations.length === 0}
          >
            <Download size={16} />
            Download PDF Report
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleSaveAllocations}
            disabled={actionLoading}
          >
            {actionLoading ? <RefreshCw className="animate-spin" size={16} /> : <RefreshCw size={16} />}
            Analyze & Recalculate
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="warning-box" style={{ borderColor: 'var(--color-low)', borderLeftColor: 'var(--color-low)', backgroundColor: 'rgba(16, 185, 129, 0.04)', marginBottom: '24px' }}>
          <div className="warning-box-text" style={{ color: 'var(--color-low)', fontWeight: '600' }}>
            {successMsg}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="warning-box" style={{ marginBottom: '24px' }}>
          <div className="warning-box-text" style={{ color: 'var(--color-high)', fontWeight: '600' }}>
            {errorMsg}
          </div>
        </div>
      )}

      {/* KPI Scores panel */}
      {allocations.length > 0 && metrics.riskScore > 0 && (
        <div className="grid-3" style={{ marginBottom: '32px' }}>
          <div className="panel panel-glass" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <RiskGauge value={metrics.riskScore} label="Risk Rating" />
          </div>

          <div className="panel panel-glass" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <RiskGauge value={metrics.diversificationScore} label="Diversification" invertColors={true} />
          </div>

          <div className="panel panel-glass" style={{ padding: '20px 24px' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>
              <Activity size={16} color="var(--color-primary)" />
              CALCULATOR WARNINGS ({metrics.warnings.length})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '180px', overflowY: 'auto' }}>
              {metrics.warnings.length === 0 ? (
                <p style={{ color: 'var(--color-low)', fontSize: '0.88rem', fontWeight: '500' }}>
                  ✓ Portfolio matches standard diversification thresholds perfectly! No overexposures found.
                </p>
              ) : (
                metrics.warnings.map((warn, i) => (
                  <div key={i} style={{ display: 'flex', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                    <AlertTriangle size={14} color="var(--color-moderate)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{warn}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Allocation rows builder */}
      <div className="panel" style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>ASSET ALLOCATION BUILDER</h3>
          <button className="btn btn-secondary btn-sm" onClick={handleAddRow}>
            <Plus size={14} /> Add Asset
          </button>
        </div>

        {allocations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            <p>No assets added to this portfolio. Click "Add Asset" to start adding allocations!</p>
          </div>
        ) : (
          <div>
            <div className="allocation-form-row" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px', fontWeight: '600', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span>ASSET NAME</span>
              <span>ASSET TYPE</span>
              <span>SECTOR</span>
              <span>COUNTRY</span>
              <span style={{ textAlign: 'right' }}>ALLOCATION %</span>
              <span></span>
            </div>

            {allocations.map((item, idx) => (
              <div key={item.id || idx} className="allocation-form-row">
                <input
                  type="text"
                  className="input-control"
                  placeholder="e.g. Apple, Bitcoin, US 10Y Bond"
                  value={item.asset_name}
                  onChange={(e) => handleRowChange(idx, 'asset_name', e.target.value)}
                />
                
                <select
                  className="input-control"
                  value={item.asset_type}
                  onChange={(e) => handleRowChange(idx, 'asset_type', e.target.value)}
                >
                  <option value="Stock">Stock</option>
                  <option value="Bond">Bond</option>
                  <option value="ETF">ETF</option>
                  <option value="Mutual Fund">Mutual Fund</option>
                  <option value="Crypto">Crypto</option>
                  <option value="Gold">Gold</option>
                  <option value="Cash">Cash</option>
                </select>

                <select
                  className="input-control"
                  value={item.sector}
                  onChange={(e) => handleRowChange(idx, 'sector', e.target.value)}
                >
                  <option value="Technology">Technology</option>
                  <option value="Finance">Finance</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Energy">Energy</option>
                  <option value="Consumer">Consumer</option>
                  <option value="Other">Other (Fixed/Hedging)</option>
                </select>

                <select
                  className="input-control"
                  value={item.country}
                  onChange={(e) => handleRowChange(idx, 'country', e.target.value)}
                >
                  <option value="US">US</option>
                  <option value="India">India</option>
                  <option value="Europe">Europe</option>
                  <option value="Japan">Japan</option>
                  <option value="Global">Global / Other</option>
                </select>

                <input
                  type="number"
                  className="input-control"
                  style={{ textAlign: 'right' }}
                  min="1"
                  max="100"
                  value={item.allocation_percent}
                  onChange={(e) => handleRowChange(idx, 'allocation_percent', parseFloat(e.target.value) || 0)}
                />

                <button 
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '10px', color: 'var(--color-high)' }}
                  onClick={() => handleRemoveRow(idx)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            {/* Total Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>
                  Total Allocations: <span style={{ color: isSumValid ? 'var(--color-low)' : 'var(--color-high)' }}>{allocationSum.toFixed(1)}%</span>
                </span>
                {!isSumValid && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-high)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <AlertTriangle size={12} /> Allocations must sum to exactly 100% (currently off by {(100 - allocationSum).toFixed(1)}%)
                  </span>
                )}
              </div>
              <button 
                className="btn btn-primary" 
                onClick={handleSaveAllocations}
                disabled={actionLoading}
              >
                Recalculate & Recompile AI
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Analytics Visualization and Stress Scenarios row */}
      {allocations.length > 0 && metrics.riskScore > 0 && (
        <div className="grid-2-1" style={{ marginBottom: '32px' }}>
          {/* Charts panel */}
          <div className="panel">
            <h3>PORTFOLIO CONCENTRATIONS</h3>
            <div className="grid-2" style={{ marginTop: '24px', marginBottom: 0 }}>
              <div>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '12px', textAlign: 'center' }}>
                  Asset Class Spread
                </h4>
                <div style={{ height: '200px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={classChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {classChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${value}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', justifyContent: 'center', marginTop: '12px' }}>
                  {classChartData.map((entry, index) => (
                    <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span style={{ color: 'var(--text-secondary)' }}>{entry.name}: <strong>{entry.value}%</strong></span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '12px', textAlign: 'center' }}>
                  Sectors Concentration
                </h4>
                <div style={{ height: '200px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sectorChartData} layout="vertical" margin={{ left: -10, right: 10 }}>
                      <XAxis type="number" unit="%" fontSize={10} stroke="var(--text-muted)" />
                      <YAxis dataKey="name" type="category" fontSize={10} width={75} stroke="var(--text-muted)" />
                      <Tooltip formatter={(value) => `${value}%`} />
                      <Bar dataKey="value" fill="var(--color-primary)" radius={[0, 4, 4, 0]}>
                        {sectorChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Stress Scenarios panel */}
          <div className="panel" style={{ display: 'flex', flexType: 'column' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <TrendingDown size={20} color="var(--color-high)" />
              STRESS SCENARIOS
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, justifyContent: 'center' }}>
              {stressScenarios.map((scen, idx) => (
                <div key={idx} className={`scenario-card severity-${scen.severity}`} style={{ marginBottom: 0 }}>
                  <div style={{ maxWidth: '75%' }}>
                    <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{scen.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.3 }}>{scen.description}</div>
                  </div>
                  <div className={`scenario-impact ${scen.impactPercent < 0 ? 'text-danger' : 'text-success'}`}>
                    {scen.impactPercent > 0 ? '+' : ''}{scen.impactPercent}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Risk Report explanation compiled panel */}
      {allocations.length > 0 && metrics.riskScore > 0 && (
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} color="var(--color-primary)" />
              AI PORTFOLIO RISK ADVISORY REPORT
            </h3>
            <button className="btn btn-secondary btn-sm" onClick={handleDownloadPdf}>
              <Download size={14} /> PDF Report
            </button>
          </div>

          <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '24px 30px', backgroundColor: 'var(--bg-glass)' }}>
            {renderAiSummary()}
          </div>
        </div>
      )}
    </div>
  );
}
