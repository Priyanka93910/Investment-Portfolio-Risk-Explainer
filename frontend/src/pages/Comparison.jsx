import React from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, BarChart3, HelpCircle, ShieldAlert } from 'lucide-react';

export default function Comparison() {
  const { activePortfolioDetails } = usePortfolio();

  if (!activePortfolioDetails) {
    return (
      <div className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
        <TrendingUp size={54} color="var(--text-muted)" style={{ strokeWidth: 1.2, marginBottom: '16px' }} />
        <h3>Active Portfolio Required</h3>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', textAlign: 'center', marginTop: '8px', fontSize: '0.9rem' }}>
          Please go to the Dashboard, create or open a portfolio, and set up your allocations before visualizing performance benchmarks.
        </p>
      </div>
    );
  }

  const { portfolio, metrics, performanceSimulation } = activePortfolioDetails;

  // Formatting helper for dollar amounts
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  };

  // Compare active portfolio features vs benchmarks
  const benchmarkMeta = [
    {
      name: portfolio.portfolio_name,
      type: 'Custom User Portfolio',
      riskScore: metrics.riskScore,
      equityPercent: Math.round(metrics.assetClassConcentration['stock'] || 0),
      bondPercent: Math.round(metrics.assetClassConcentration['bond'] || 0),
      volatility: metrics.riskLevel
    },
    {
      name: 'S&P 500 Index',
      type: 'Broad Market Equity (US)',
      riskScore: 80,
      equityPercent: 100,
      bondPercent: 0,
      volatility: 'High'
    },
    {
      name: 'Nifty 50 Index',
      type: 'Broad Market Equity (India)',
      riskScore: 85,
      equityPercent: 100,
      bondPercent: 0,
      volatility: 'High'
    },
    {
      name: 'Balanced 60/40',
      type: 'Balanced Buffer Benchmark',
      riskScore: 48,
      equityPercent: 60,
      bondPercent: 40,
      volatility: 'Medium'
    }
  ];

  return (
    <div className="main-content">
      {/* Top Header */}
      <div className="top-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <TrendingUp size={26} color="var(--color-primary)" />
            BENCHMARK & SCENARIO COMPARISONS
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            Compare your customized asset allocation returns and volatility metrics against leading global index benchmarks
          </p>
        </div>
      </div>

      {/* Growth Chart Panel */}
      <div className="panel" style={{ marginBottom: '32px' }}>
        <h3>SIMULATED 5-YEAR HISTORICAL GROWTH (STARTING AT $10,000)</h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '24px', marginTop: '4px' }}>
          Simulates and plots the growth of a $10,000 initial investment (2021-2026) based on actual historical index performances adjusted for your calculated risk ratio.
        </p>

        <div style={{ height: '360px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={performanceSimulation}
              margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="year" stroke="var(--text-muted)" fontSize={11} />
              <YAxis tickFormatter={formatCurrency} stroke="var(--text-muted)" fontSize={11} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              
              <Line 
                type="monotone" 
                dataKey="My Portfolio" 
                stroke="var(--color-primary)" 
                strokeWidth={3} 
                activeDot={{ r: 8 }} 
              />
              <Line 
                type="monotone" 
                dataKey="S&P 500" 
                stroke="#3b82f6" 
                strokeDasharray="5 5" 
                strokeWidth={1.5}
              />
              <Line 
                type="monotone" 
                dataKey="Nifty 50" 
                stroke="#f59e0b" 
                strokeDasharray="5 5" 
                strokeWidth={1.5}
              />
              <Line 
                type="monotone" 
                dataKey="Balanced 60/40" 
                stroke="#10b981" 
                strokeDasharray="5 5" 
                strokeWidth={1.5}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Comparison Grid Panel */}
      <div className="panel">
        <h3>BENCHMARK STRUCTURE ANALYSIS</h3>
        <div style={{ marginTop: '24px' }} className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Benchmark Name</th>
                <th>Focus & Type</th>
                <th>Simulated Risk Score</th>
                <th>Equity Allocation</th>
                <th>Bond Allocation</th>
                <th>Historical Volatility</th>
              </tr>
            </thead>
            <tbody>
              {benchmarkMeta.map((bm, i) => (
                <tr key={bm.name} style={{ backgroundColor: i === 0 ? 'var(--color-primary-glow)' : 'transparent' }}>
                  <td>
                    <strong style={{ color: i === 0 ? 'var(--color-primary)' : 'inherit' }}>
                      {bm.name} {i === 0 && ' (Active)'}
                    </strong>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{bm.type}</td>
                  <td>
                    <span style={{ fontWeight: '700', color: bm.riskScore > 65 ? 'var(--color-high)' : bm.riskScore > 35 ? 'var(--color-moderate)' : 'var(--color-low)' }}>
                      {bm.riskScore}%
                    </span>
                  </td>
                  <td>{bm.equityPercent}%</td>
                  <td>{bm.bondPercent}%</td>
                  <td>
                    <span 
                      className={`gauge-label`}
                      style={{ 
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        color: bm.volatility === 'High' ? 'var(--color-high)' : bm.volatility === 'Medium' ? 'var(--color-moderate)' : 'var(--color-low)',
                        backgroundColor: bm.volatility === 'High' ? 'rgba(239, 68, 68, 0.1)' : bm.volatility === 'Medium' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        padding: '3px 8px',
                        borderRadius: '10px'
                      }}
                    >
                      {bm.volatility}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
