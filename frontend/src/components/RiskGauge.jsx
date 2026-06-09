import React, { useEffect, useState } from 'react';

/**
 * Premium SVG-based semicircular Gauge Component
 * @param {Number} value - Score value from 0 to 100
 * @param {String} label - Title or designation label
 * @param {Boolean} invertColors - If true, high score is green, low score is red (e.g. for Diversification)
 */
export default function RiskGauge({ value = 0, label = '', invertColors = false }) {
  const [offset, setOffset] = useState(220); // 220 is full stroke-dashoffset (empty)
  
  const score = Math.round(value);

  useEffect(() => {
    // Math to compute stroke-dashoffset:
    // Semicircle arc length = PI * R. R = 35 (approx arc radius).
    // Let's use standard dasharray of 220.
    // 0 score = 220 offset, 100 score = 0 offset.
    const calculatedOffset = 220 - (score / 100) * 220;
    
    // Smooth transition
    const timer = setTimeout(() => {
      setOffset(calculatedOffset);
    }, 150);
    
    return () => clearTimeout(timer);
  }, [score]);

  // Determine indicator color based on score thresholds
  let indicatorColor = '#10b981'; // Green
  let textLabel = 'Low';

  if (!invertColors) {
    // Standard: High score = High risk (Red)
    if (score > 75) {
      indicatorColor = '#ef4444'; // Red
      textLabel = 'Very High';
    } else if (score > 60) {
      indicatorColor = '#f59e0b'; // Amber
      textLabel = 'High';
    } else if (score > 40) {
      indicatorColor = '#f59e0b'; // Light Amber
      textLabel = 'Medium';
    } else if (score > 20) {
      indicatorColor = '#3b82f6'; // Blue
      textLabel = 'Moderate';
    } else {
      indicatorColor = '#10b981'; // Green
      textLabel = 'Low';
    }
  } else {
    // Inverted: High score = Good diversification (Green), Low score = Poor (Red)
    if (score > 75) {
      indicatorColor = '#10b981'; // Green
      textLabel = 'Strong';
    } else if (score > 40) {
      indicatorColor = '#3b82f6'; // Blue
      textLabel = 'Moderate';
    } else {
      indicatorColor = '#ef4444'; // Red
      textLabel = 'Poor';
    }
  }

  return (
    <div className="gauge-container">
      <svg viewBox="0 0 160 90" className="gauge-svg">
        {/* Background Grey Arc */}
        <path 
          className="gauge-bg"
          d="M 15 80 A 65 65 0 0 1 145 80" 
        />
        {/* Colored Progress Arc */}
        <path 
          className="gauge-fill"
          d="M 15 80 A 65 65 0 0 1 145 80" 
          style={{ 
            stroke: indicatorColor,
            strokeDashoffset: offset
          }}
        />
      </svg>
      <div className="gauge-value-text" style={{ color: indicatorColor }}>
        {score}%
      </div>
      <div 
        className="gauge-label" 
        style={{ 
          color: indicatorColor, 
          backgroundColor: `${indicatorColor}15`,
          border: `1px solid ${indicatorColor}30`
        }}
      >
        {label ? `${label}: ` : ''} {textLabel}
      </div>
    </div>
  );
}
