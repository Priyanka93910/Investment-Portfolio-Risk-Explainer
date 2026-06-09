const express = require('express');
const router = express.Router();
const portfolioController = require('../controllers/portfolioController');
const riskController = require('../controllers/riskController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes here are protected by JWT authentication
router.use(authMiddleware);

// Portfolio CRUD endpoints
router.get('/', portfolioController.getPortfolios);
router.post('/', portfolioController.createPortfolio);
router.get('/:id', portfolioController.getPortfolioById);
router.put('/:id', portfolioController.updatePortfolio);
router.delete('/:id', portfolioController.deletePortfolio);

// Asset Allocation transaction endpoint
router.post('/assets/save', portfolioController.saveAssets);

// Analytical endpoints
router.post('/analyze/live', riskController.getLiveAnalysis);
router.post('/advisor/chat', riskController.chatWithAdvisor);

// PDF Generation endpoint (JWT token can be sent via query param if needed, but in React we fetch or authorize nicely)
router.get('/report/pdf/:portfolioId', riskController.downloadPdfReport);

module.exports = router;
