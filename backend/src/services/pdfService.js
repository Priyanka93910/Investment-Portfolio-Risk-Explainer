const PDFDocument = require('pdfkit');

/**
 * Generates a styled, professional PDF risk report for a portfolio.
 * @param {Object} portfolio - Portfolio model
 * @param {Array} assets - Asset allocation array
 * @param {Object} metrics - Calculated risk/diversification metrics
 * @param {String} aiSummary - AI summary / recommendations text
 * @returns {PDFDocument} - PDFkit stream
 */
exports.generateReport = (portfolio, assets, metrics, aiSummary) => {
  const doc = new PDFDocument({
    margin: 50,
    size: 'A4',
    bufferPages: true
  });

  // Color palette
  const colors = {
    primary: '#1e3a8a', // Deep Blue
    secondary: '#0f172a', // Dark Slate
    text: '#334155', // Charcoal text
    lightBg: '#f8fafc', // Very Light Blue/Grey
    accent: '#3b82f6', // Light Blue
    border: '#cbd5e1', // Grey border
    danger: '#ef4444', // Red
    warning: '#f59e0b', // Amber
    success: '#10b981' // Green
  };

  // Helper: Draw header banner
  function drawHeader() {
    doc.rect(0, 0, 595, 110).fill(colors.primary);
    doc.fillColor('#ffffff');
    doc.fontSize(22).font('Helvetica-Bold').text('PORTFOLIO RISK & DIVERSIFICATION REPORT', 50, 30);
    doc.fontSize(10).font('Helvetica').text('Investment Portfolio Risk Explainer (IPRE) • Powered by Gemini AI', 50, 65);
    doc.moveDown();
  }

  // Draw Header
  drawHeader();

  // Portfolio Overview Card
  doc.fillColor(colors.secondary);
  doc.fontSize(16).font('Helvetica-Bold').text(portfolio.portfolio_name.toUpperCase(), 50, 130);
  
  // Snapshot Details Box
  const creationDate = new Date(portfolio.created_at || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  doc.rect(50, 160, 495, 60).fill(colors.lightBg);
  doc.fillColor(colors.secondary);
  doc.fontSize(10).font('Helvetica-Bold').text('REPORT DETAILS', 65, 172);
  doc.font('Helvetica');
  doc.text(`Generated On: ${new Date().toLocaleDateString()}`, 65, 192);
  doc.text(`Created Date: ${creationDate}`, 240, 192);
  doc.text(`Unique Assets: ${assets.length}`, 420, 192);

  // Risk & Diversification Gauges
  doc.fillColor(colors.secondary);
  doc.fontSize(14).font('Helvetica-Bold').text('KEY PERFORMANCE METRICS', 50, 240);
  doc.rect(50, 255, 495, 2).fill(colors.accent);

  // Risk Score Box
  doc.rect(50, 270, 235, 80).fill(colors.lightBg);
  doc.fillColor(colors.secondary).fontSize(11).font('Helvetica-Bold').text('PORTFOLIO RISK SCORE', 65, 282);
  
  let riskColor = colors.success;
  if (metrics.riskScore > 75) riskColor = colors.danger;
  else if (metrics.riskScore > 40) riskColor = colors.warning;

  doc.fillColor(riskColor).fontSize(28).font('Helvetica-Bold').text(`${metrics.riskScore}`, 65, 300);
  doc.fontSize(12).font('Helvetica-Bold').text(`[ ${metrics.riskLevel} ]`, 130, 312);

  // Diversification Score Box
  doc.rect(310, 270, 235, 80).fill(colors.lightBg);
  doc.fillColor(colors.secondary).fontSize(11).font('Helvetica-Bold').text('DIVERSIFICATION SCORE', 325, 282);
  
  let divColor = colors.danger;
  if (metrics.diversificationScore > 75) divColor = colors.success;
  else if (metrics.diversificationScore > 40) divColor = colors.warning;

  doc.fillColor(divColor).fontSize(28).font('Helvetica-Bold').text(`${metrics.diversificationScore}`, 325, 300);
  doc.fontSize(11).font('Helvetica-Bold').text(`[ ${metrics.diversificationLevel} ]`, 390, 312);

  // Allocation breakdown table
  doc.fillColor(colors.secondary);
  doc.fontSize(14).font('Helvetica-Bold').text('PORTFOLIO ASSETS & ALLOCATIONS', 50, 370);
  doc.rect(50, 385, 495, 2).fill(colors.accent);

  // Table Headers
  let tableTop = 400;
  doc.fillColor(colors.secondary).fontSize(9).font('Helvetica-Bold');
  doc.text('ASSET NAME', 55, tableTop);
  doc.text('ASSET TYPE', 200, tableTop);
  doc.text('SECTOR', 310, tableTop);
  doc.text('COUNTRY', 420, tableTop);
  doc.text('ALLOCATION', 490, tableTop, { width: 50, align: 'right' });

  doc.rect(50, tableTop + 12, 495, 1).fill(colors.border);

  let currentY = tableTop + 20;
  doc.font('Helvetica').fontSize(9);

  assets.forEach((asset) => {
    // Check page boundaries
    if (currentY > 750) {
      doc.addPage();
      drawHeader();
      currentY = 140;
      doc.font('Helvetica').fontSize(9);
    }

    doc.fillColor(colors.secondary).text(asset.asset_name, 55, currentY, { width: 140 });
    doc.fillColor(colors.text).text(asset.asset_type, 200, currentY);
    doc.text(asset.sector, 310, currentY);
    doc.text(asset.country, 420, currentY);
    doc.text(`${asset.allocation_percent}%`, 490, currentY, { width: 50, align: 'right' });

    currentY += 18;
  });

  doc.rect(50, currentY + 2, 495, 1).fill(colors.border);

  // New Page for AI Insights
  doc.addPage();
  drawHeader();

  // Warnings / Calculator Alerts (if any)
  let insightsY = 130;
  if (metrics.warnings && metrics.warnings.length > 0) {
    doc.fillColor(colors.danger).fontSize(12).font('Helvetica-Bold').text('PORTFOLIO ALERTS & CONCERNS', 50, insightsY);
    doc.rect(50, insightsY + 15, 495, 1.5).fill(colors.danger);
    
    let warningY = insightsY + 25;
    doc.fontSize(9).font('Helvetica').fillColor(colors.secondary);
    
    metrics.warnings.forEach(warning => {
      doc.text(`• ${warning}`, 60, warningY, { width: 475 });
      warningY += 15;
    });

    insightsY = warningY + 15;
  }

  // AI Summary / Recommendations
  doc.fillColor(colors.secondary).fontSize(14).font('Helvetica-Bold').text('EXECUTIVE RISK ANALYSIS & INSIGHTS', 50, insightsY);
  doc.rect(50, insightsY + 15, 495, 2).fill(colors.accent);

  doc.fillColor(colors.text).fontSize(10).font('Helvetica');
  
  // Format the aiSummary slightly: clean out extra hash marks and render paragraphs nicely
  const summaryParagraphs = aiSummary
    .split('\n')
    .filter(p => p.trim() !== '')
    .map(p => p.replace(/^[#\-\*\d\.\s]+/g, '').trim());

  let summaryY = insightsY + 28;
  
  summaryParagraphs.forEach(para => {
    // Check boundary
    if (summaryY > 740) {
      doc.addPage();
      drawHeader();
      summaryY = 140;
    }

    doc.font('Helvetica-Bold').fontSize(11).fillColor(colors.secondary);
    
    // Check if it's a section header (e.g. starts with standard parts)
    const lowerPara = para.toLowerCase();
    if (lowerPara.includes('summary') || lowerPara.includes('analysis') || lowerPara.includes('concerns') || lowerPara.includes('recommendations')) {
      doc.text(para.toUpperCase(), 50, summaryY);
      doc.rect(50, summaryY + 14, 495, 0.5).fill(colors.border);
      summaryY += 22;
    } else {
      doc.font('Helvetica').fontSize(10).fillColor(colors.text);
      doc.text(para, 50, summaryY, { width: 495, align: 'justify', lineGap: 3 });
      // Calculate paragraphs height roughly
      const lines = Math.ceil(para.length / 85);
      summaryY += (lines * 14) + 12;
    }
  });

  // Footer on all pages
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fontSize(8).fillColor('#64748b');
    doc.text(`Page ${i + 1} of ${pages.count}`, 50, 800, { align: 'center', width: 495 });
    doc.text('DISCLAIMER: This analysis is for educational and illustrative purposes only. Not financial, tax, or investment advice.', 50, 812, { align: 'center', width: 495 });
  }

  doc.end();
  return doc;
};
