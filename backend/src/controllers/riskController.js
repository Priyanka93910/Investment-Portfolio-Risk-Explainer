const db = require('../config/db');
const riskEngine = require('../services/riskEngine');
const llmService = require('../services/llmService');
const pdfService = require('../services/pdfService');

// Get real-time analysis details
exports.getLiveAnalysis = async (req, res) => {
  const userId = req.user.userId;
  const { portfolioId } = req.body;

  if (!portfolioId) {
    return res.status(400).json({ message: 'Portfolio ID is required' });
  }

  try {
    const [portfolios] = await db.query(
      'SELECT * FROM portfolios WHERE id = ? AND user_id = ?',
      [portfolioId, userId]
    );

    if (portfolios.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found or unauthorized' });
    }

    const [assets] = await db.query(
      'SELECT * FROM assets WHERE portfolio_id = ?',
      [portfolioId]
    );

    const metrics = riskEngine.calculateMetrics(assets);
    const stressScenarios = riskEngine.analyzeScenarios(assets);
    const performanceSimulation = riskEngine.simulatePerformance(assets);

    res.status(200).json({
      metrics,
      stressScenarios,
      performanceSimulation
    });
  } catch (error) {
    console.error('[Live Analysis Error]:', error);
    res.status(500).json({ message: 'Failed to compute live analysis' });
  }
};

// Conversational AI chat with advisor
exports.chatWithAdvisor = async (req, res) => {
  const userId = req.user.userId;
  const { portfolioId, message, history, llmConfig } = req.body;

  if (!portfolioId || !message) {
    return res.status(400).json({ message: 'Portfolio ID and message are required' });
  }

  try {
    const [portfolios] = await db.query(
      'SELECT * FROM portfolios WHERE id = ? AND user_id = ?',
      [portfolioId, userId]
    );

    if (portfolios.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found or unauthorized' });
    }

    const [assets] = await db.query(
      'SELECT * FROM assets WHERE portfolio_id = ?',
      [portfolioId]
    );

    const metrics = riskEngine.calculateMetrics(assets);

    // Call conversational helper in LLM service
    const reply = await llmService.handleAdvisorChat(
      history || [],
      message,
      assets,
      metrics,
      llmConfig || {}
    );

    res.status(200).json({ reply });
  } catch (error) {
    console.error('[Advisor Chat Error]:', error);
    res.status(500).json({ message: 'Failed to obtain AI response' });
  }
};

// Generate and stream PDF Report
exports.downloadPdfReport = async (req, res) => {
  const userId = req.user.userId;
  const portfolioId = req.params.portfolioId;

  try {
    // 1. Get Portfolio & check ownership
    const [portfolios] = await db.query(
      'SELECT * FROM portfolios WHERE id = ? AND user_id = ?',
      [portfolioId, userId]
    );

    if (portfolios.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found or unauthorized' });
    }

    const portfolio = portfolios[0];

    // 2. Get Assets
    const [assets] = await db.query(
      'SELECT * FROM assets WHERE portfolio_id = ? ORDER BY allocation_percent DESC',
      [portfolioId]
    );

    // 3. Get Risk Report
    const [reports] = await db.query(
      'SELECT * FROM risk_reports WHERE portfolio_id = ?',
      [portfolioId]
    );

    if (reports.length === 0) {
      return res.status(400).json({ message: 'No risk report found. Please update asset allocations first.' });
    }

    const report = reports[0];
    const metrics = riskEngine.calculateMetrics(assets);

    // 4. Generate report
    const doc = pdfService.generateReport(portfolio, assets, metrics, report.ai_summary);

    // 5. Stream response
    const filename = `Risk_Report_${portfolio.portfolio_name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);
  } catch (error) {
    console.error('[PDF Report Generation Error]:', error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to generate PDF report' });
    }
  }
};
