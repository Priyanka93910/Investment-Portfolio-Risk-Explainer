const db = require('../config/db');
const riskEngine = require('../services/riskEngine');
const llmService = require('../services/llmService');

// Get all portfolios for the logged-in user
exports.getPortfolios = async (req, res) => {
  const userId = req.user.userId;

  try {
    const [portfolios] = await db.query(
      `SELECT p.*, r.risk_score, r.diversification_score 
       FROM portfolios p 
       LEFT JOIN risk_reports r ON p.id = r.portfolio_id 
       WHERE p.user_id = ? 
       ORDER BY p.created_at DESC`,
      [userId]
    );

    res.status(200).json(portfolios);
  } catch (error) {
    console.error('[Get Portfolios Error]:', error);
    res.status(500).json({ message: 'Failed to retrieve portfolios' });
  }
};

// Create a new portfolio
exports.createPortfolio = async (req, res) => {
  const userId = req.user.userId;
  const { portfolio_name, description } = req.body;

  if (!portfolio_name) {
    return res.status(400).json({ message: 'Portfolio name is required' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO portfolios (user_id, portfolio_name, description) VALUES (?, ?, ?)',
      [userId, portfolio_name, description || '']
    );

    const portfolioId = result.insertId;

    // Create an empty risk report entry
    await db.query(
      'INSERT INTO risk_reports (portfolio_id, risk_score, diversification_score, ai_summary, recommendations) VALUES (?, 0, 0, ?, ?)',
      [portfolioId, 'No assets added yet.', 'Add allocations to view recommendations.']
    );

    res.status(201).json({
      id: portfolioId,
      user_id: userId,
      portfolio_name,
      description
    });
  } catch (error) {
    console.error('[Create Portfolio Error]:', error);
    res.status(500).json({ message: 'Failed to create portfolio' });
  }
};

// Get a single portfolio by ID with assets and risk reports
exports.getPortfolioById = async (req, res) => {
  const userId = req.user.userId;
  const portfolioId = req.params.id;

  try {
    // 1. Get Portfolio
    const [portfolios] = await db.query(
      'SELECT * FROM portfolios WHERE id = ? AND user_id = ?',
      [portfolioId, userId]
    );

    if (portfolios.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found' });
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

    // 4. Get History
    const [history] = await db.query(
      'SELECT * FROM portfolio_history WHERE portfolio_id = ? ORDER BY snapshot_date DESC LIMIT 10',
      [portfolioId]
    );

    // 5. Get Live Math (in case anything unsynced or to display charts directly)
    const metrics = riskEngine.calculateMetrics(assets);
    const stressScenarios = riskEngine.analyzeScenarios(assets);
    const performanceSimulation = riskEngine.simulatePerformance(assets);

    res.status(200).json({
      portfolio,
      assets,
      report: reports[0] || null,
      history,
      metrics,
      stressScenarios,
      performanceSimulation
    });
  } catch (error) {
    console.error('[Get Portfolio Details Error]:', error);
    res.status(500).json({ message: 'Failed to retrieve portfolio details' });
  }
};

// Update portfolio name or description
exports.updatePortfolio = async (req, res) => {
  const userId = req.user.userId;
  const portfolioId = req.params.id;
  const { portfolio_name, description } = req.body;

  if (!portfolio_name) {
    return res.status(400).json({ message: 'Portfolio name is required' });
  }

  try {
    const [result] = await db.query(
      'UPDATE portfolios SET portfolio_name = ?, description = ? WHERE id = ? AND user_id = ?',
      [portfolio_name, description || '', portfolioId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Portfolio not found or unauthorized' });
    }

    res.status(200).json({ message: 'Portfolio updated successfully' });
  } catch (error) {
    console.error('[Update Portfolio Error]:', error);
    res.status(500).json({ message: 'Failed to update portfolio' });
  }
};

// Delete portfolio
exports.deletePortfolio = async (req, res) => {
  const userId = req.user.userId;
  const portfolioId = req.params.id;

  try {
    const [result] = await db.query(
      'DELETE FROM portfolios WHERE id = ? AND user_id = ?',
      [portfolioId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Portfolio not found or unauthorized' });
    }

    res.status(200).json({ message: 'Portfolio deleted successfully' });
  } catch (error) {
    console.error('[Delete Portfolio Error]:', error);
    res.status(500).json({ message: 'Failed to delete portfolio' });
  }
};

// Save ALL assets in a single batch transaction and recalculate risk
exports.saveAssets = async (req, res) => {
  const userId = req.user.userId;
  const { portfolioId, assets, llmConfig } = req.body;

  if (!portfolioId) {
    return res.status(400).json({ message: 'Portfolio ID is required' });
  }

  // Validate assets total allocation percent
  const totalPercent = assets.reduce((sum, a) => sum + parseFloat(a.allocation_percent || 0), 0);
  if (assets.length > 0 && Math.abs(totalPercent - 100) > 0.1) {
    return res.status(400).json({ 
      message: `Total asset allocation must equal exactly 100%. Current total is ${totalPercent.toFixed(1)}%.` 
    });
  }

  const connection = await db.getPool();
  const conn = await connection.getConnection();

  try {
    // 1. Verify portfolio ownership
    const [portfolios] = await conn.query(
      'SELECT * FROM portfolios WHERE id = ? AND user_id = ?',
      [portfolioId, userId]
    );

    if (portfolios.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Portfolio not found or unauthorized' });
    }

    const portfolio = portfolios[0];

    // Start Transaction
    await conn.beginTransaction();

    // 2. Delete existing assets
    await conn.query('DELETE FROM assets WHERE portfolio_id = ?', [portfolioId]);

    // 3. Insert new assets
    if (assets.length > 0) {
      const insertValues = assets.map(a => [
        portfolioId,
        a.asset_name,
        a.asset_type,
        a.sector || 'Other',
        a.country || 'US',
        parseFloat(a.allocation_percent)
      ]);

      await conn.query(
        'INSERT INTO assets (portfolio_id, asset_name, asset_type, sector, country, allocation_percent) VALUES ?',
        [insertValues]
      );
    }

    // 4. Calculate Risk & Diversification Metrics
    const metrics = riskEngine.calculateMetrics(assets);

    // 5. Generate AI Explanation Summary & Recommendations
    const aiExplanation = await llmService.generateExplanation(portfolio, assets, metrics, llmConfig);

    // Split AI response into summary and recommendations (or keep together, let's keep together or split if possible)
    // We will save the AI explanation directly as ai_summary, and extract the recommendations section if it's there
    let recommendations = 'Adjust asset allocations to smooth out risk sectors.';
    if (aiExplanation.includes('Recommendations')) {
      recommendations = aiExplanation.split('Recommendations')[1].replace(/^[#\-\*\d\.\s\:\r\n]+/g, '').trim();
    }

    // 6. Update Risk Report
    await conn.query(
      `INSERT INTO risk_reports (portfolio_id, risk_score, diversification_score, ai_summary, recommendations)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
         risk_score = VALUES(risk_score), 
         diversification_score = VALUES(diversification_score), 
         ai_summary = VALUES(ai_summary), 
         recommendations = VALUES(recommendations)`,
      [portfolioId, metrics.riskScore, metrics.diversificationScore, aiExplanation, recommendations]
    );

    // 7. Save to history
    const allocationJson = JSON.stringify(
      assets.map(a => ({ type: a.asset_type, percent: a.allocation_percent }))
    );

    await conn.query(
      `INSERT INTO portfolio_history (portfolio_id, risk_score, diversification_score, allocation_json)
       VALUES (?, ?, ?, ?)`,
      [portfolioId, metrics.riskScore, metrics.diversificationScore, allocationJson]
    );

    // Commit Transaction
    await conn.commit();
    conn.release();

    res.status(200).json({
      message: 'Allocations updated and risk analysis completed successfully',
      metrics,
      aiExplanation
    });

  } catch (error) {
    await conn.rollback();
    conn.release();
    console.error('[Save Assets Error]:', error);
    res.status(500).json({ message: 'Transaction failed during asset updates' });
  }
};
