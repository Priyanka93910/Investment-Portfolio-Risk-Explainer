/**
 * LLM Service
 * Communicates with Gemini, Grok, Ollama, or uses a high-fidelity local financial expert rule-based engine.
 */

// Helper to formulate a standardized structured prompt for the LLM
function generateAnalysisPrompt(portfolioName, assets, metrics) {
  const assetLines = assets.map(
    a => `- ${a.asset_name}: ${a.allocation_percent}% (${a.asset_type}, Sector: ${a.sector}, Country: ${a.country})`
  ).join('\n');

  const sectorConcentration = Object.entries(metrics.sectorConcentration)
    .map(([sector, pct]) => `- ${sector}: ${Math.round(pct)}%`)
    .join('\n');

  const countryConcentration = Object.entries(metrics.countryConcentration)
    .map(([country, pct]) => `- ${country}: ${Math.round(pct)}%`)
    .join('\n');

  const assetConcentration = Object.entries(metrics.assetClassConcentration)
    .map(([cls, pct]) => `- ${cls}: ${Math.round(pct)}%`)
    .join('\n');

  const warningsList = metrics.warnings.map(w => `- WARNING: ${w}`).join('\n');

  return `
You are an expert Chief Investment Officer and Financial Risk Advisor. Analyze this investment portfolio and generate a comprehensive risk report in markdown format.

### PORTFOLIO META:
- Portfolio Name: ${portfolioName}
- Calculated Risk Score: ${metrics.riskScore} / 100 (${metrics.riskLevel})
- Calculated Diversification Score: ${metrics.diversificationScore} / 100 (${metrics.diversificationLevel})

### ASSET DETAILS:
${assetLines}

### CONCENTRATIONS:
Asset Classes:
${assetConcentration}

Sectors:
${sectorConcentration}

Countries:
${countryConcentration}

${warningsList ? `### CALCULATOR ALERTS:\n${warningsList}` : ''}

### GENERATION REQUIREMENTS:
Create a beautifully structured financial assessment with the following sections (use clear H4 markdown headers):

1. #### Executive Risk Summary
Summarize the portfolio's risk profile in a clear, easy-to-understand tone for a retail investor. Discuss whether this allocation is aggressive, balanced, or conservative, and what that means for growth potential vs. volatility.

2. #### Diversification Analysis
Evaluate how well the user has spread their money across asset classes, sectors, and geographies. Highlight specific strengths or weaknesses in the current layout.

3. #### Key Concerns
Call out 2-3 specific risks (e.g., sector concentration, lack of hedging/inflation protection, currency/geographic risk, extreme single-asset risk). Explain exactly *why* these are dangerous in simple language.

4. #### Actionable Recommendations
Provide 3-4 specific, actionable adjustments the investor can make to optimize their risk-return ratio (e.g., reallocating x% from stocks to bonds, adding global exposure, reducing single stock concentration). Give direct, clear percentages or directions.

Ensure the language is encouraging, professional, and accessible. Do not include generic placeholders. Use markdown formatting to highlight critical points.
`;
}

// Highly polished, local financial expert engine that generates deep, contextual feedback
function generateLocalExpertAnalysis(portfolioName, assets, metrics) {
  const { riskScore, riskLevel, diversificationScore, diversificationLevel, sectorConcentration, countryConcentration, assetClassConcentration, warnings } = metrics;

  // Identify dominant sector and asset
  let maxSectorName = 'Other';
  let maxSectorPct = 0;
  Object.entries(sectorConcentration).forEach(([k, v]) => {
    if (v > maxSectorPct) {
      maxSectorPct = v;
      maxSectorName = k;
    }
  });

  let maxAssetName = 'None';
  let maxAssetPct = 0;
  assets.forEach(a => {
    const pct = parseFloat(a.allocation_percent || 0);
    if (pct > maxAssetPct) {
      maxAssetPct = pct;
      maxAssetName = a.asset_name;
    }
  });

  const stockPct = Math.round(assetClassConcentration['stock'] || 0);
  const cryptoPct = Math.round(assetClassConcentration['crypto'] || 0);
  const bondPct = Math.round(assetClassConcentration['bond'] || 0);
  const goldPct = Math.round(assetClassConcentration['gold'] || 0);
  const cashPct = Math.round(assetClassConcentration['cash'] || 0);
  const etfPct = Math.round(assetClassConcentration['etf'] || assetClassConcentration['mutual_fund'] || 0);

  // Generate Executive Summary
  let summary = `Your portfolio, **${portfolioName}**, has a **Risk Score of ${riskScore}/100** which falls into the **${riskLevel}** category. `;
  if (riskScore > 75) {
    summary += `This represents an aggressive, growth-oriented posture. While you have substantial upside potential during equity bull runs or crypto rallies, your portfolio is highly vulnerable to market corrections and elevated volatility. A single sharp downturn could lead to double-digit short-term losses.`;
  } else if (riskScore > 50) {
    summary += `This represents a moderately aggressive configuration. You are positioned to capture healthy market gains but maintain meaningful exposure to risk assets. This layout is standard for long-term builders, though it lacks robust cushion against severe economic recessions.`;
  } else if (riskScore > 30) {
    summary += `This represents a balanced, moderate profile. Your mix balances asset appreciation with capital preservation. This structure is excellent for investors seeking steady compounding returns with tolerable, smoothed-out volatility.`;
  } else {
    summary += `This is a highly conservative, preservation-focused portfolio. You have prioritized safety and liquidity over aggressive compound growth. Your downside is extremely limited, but your assets face long-term purchasing power erosion from inflation.`;
  }

  // Generate Diversification analysis
  let divAnalysis = `Your **Diversification Score is ${diversificationScore}/100**, signifying a **${diversificationLevel}** distribution. `;
  if (diversificationScore > 75) {
    divAnalysis += `You have done an exceptional job spreading risk across multiple asset classes, industry sectors, and geographical markets. This multi-pillar strategy reduces your reliance on any single market node and creates a smoother investment journey.`;
  } else if (diversificationScore > 40) {
    divAnalysis += `You have established a baseline level of asset dispersion, but there are clear concentration choke-points. While you aren't completely exposed to one asset, your capital remains concentrated in specific categories, which dilutes the defensive benefits of true diversification.`;
  } else {
    divAnalysis += `Your allocation suffers from severe clustering. True diversification protects you when one market crashes, but your heavy tilt means a downturn in a single sector or country will severely drag down your entire portfolio value.`;
  }

  // Generate Key Concerns
  const concerns = [];
  if (maxSectorPct > 45) {
    concerns.push(`**Extreme Sector Concentration in ${maxSectorName}:** Spending ${Math.round(maxSectorPct)}% of your capital in a single sector makes you extremely exposed to industry-specific shocks. A regulatory crackdown, tech correction, or cyclical downturn in ${maxSectorName} will hit you disproportionately hard.`);
  }
  if (maxAssetPct > 25) {
    concerns.push(`**Elevated Single-Asset Risk in "${maxAssetName}":** Allocating ${Math.round(maxAssetPct)}% to a single company or asset compromises structural security. Even world-class assets can experience unique scandals, product failures, or severe valuation contractions.`);
  }
  if (cryptoPct > 15) {
    concerns.push(`**Speculative Crypto Volatility:** Your ${cryptoPct}% exposure to crypto assets introduces aggressive fluctuations. Cryptocurrencies lack traditional cash-flow support and are subject to massive liquidity-driven swings.`);
  }
  if (bondPct + cashPct + goldPct < 15 && riskScore > 50) {
    concerns.push(`**Lack of Defensive/Hedging Cushions:** With less than 15% combined in bonds, cash, and gold, you have almost no "shock absorbers". During recessions or severe stock market crashes, safe-haven assets provide liquidity and emotional grounding, both of which are currently thin here.`);
  }
  if (stockPct > 70 && bondPct < 10) {
    concerns.push(`**Equity Over-Dominance:** Being ${stockPct}% in stocks means you are riding the equity wave entirely. This lack of capital-stable buffers makes market correction periods highly stressful.`);
  }
  if (concerns.length === 0) {
    concerns.push(`**Macro-Inflation Risk:** While well-balanced, your portfolio carries standard systemic risks. Watch out for creeping inflation if cash and low-yield fixed bonds are not offset by productive, inflation-beating equity or real-estate growth nodes.`);
    concerns.push(`**Rebalancing Inertia:** Dynamic market movements can skew your targeted ratios. Without periodic rebalancing, your winning assets can slowly inflate your risk parameters beyond your comfort zone.`);
  }

  // Generate Recommendations
  const recs = [];
  if (maxSectorPct > 40) {
    recs.push(`**Trim ${maxSectorName}:** Reallocate 10% to 15% of your ${maxSectorName} holdings into underrepresented sectors like Healthcare, Consumer Staples, or Utilities to build a recession-resistant core.`);
  }
  if (maxAssetPct > 20) {
    recs.push(`**Mitigate "${maxAssetName}" Exposure:** Consider scaling back your position in ${maxAssetName} to below 15% of the total portfolio, dispersing the proceeds into a broad-market index fund or ETF to achieve instant, passive diversification.`);
  }
  if (bondPct < 15 && riskScore > 40) {
    recs.push(`**Increase High-Quality Bond Allocation:** Add 10% in short-to-medium-term government bonds or high-grade corporate debt. This adds reliable cash flows and cushions portfolio drawdown by providing stable collateral during sell-offs.`);
  }
  if (goldPct < 5 && (inflationPct = (assetClassConcentration['cash'] || 0)) > 15) {
    recs.push(`**Integrate a Gold Hedge:** Allocate 5% to physical gold or a low-cost gold ETF. Gold has historical negative correlation to equities during inflation spikes and acts as a long-term purchasing power protector.`);
  }
  if (countryConcentration['US'] > 80 && (countryConcentration['India'] || 0) < 10) {
    recs.push(`**Expand International Exposure:** Your geographic concentration is heavily US-centric. Add 10% to 15% in international ETFs, specifically emerging markets (like India/ASEAN) or European indices, to capture diverse GDP growth engines.`);
  }
  if (recs.length < 3) {
    recs.push(`**Establish a Rebalancing Schedule:** Rebalance your portfolio semi-annually to bring assets back in line with your target allocation, locking in profits from high-flying assets and buying undervalued laggards.`);
    recs.push(`**Consider Broad-Market ETFs:** Utilize low-cost S&P 500 or Nifty 50 Index funds as your primary equity foundation instead of trying to pick individual stocks, which drastically lowers single-company risks.`);
  }

  // Combine into markdown sections
  return `
#### Executive Risk Summary
${summary}

#### Diversification Analysis
${divAnalysis}

#### Key Concerns
${concerns.map(c => `- ${c}`).join('\n\n')}

#### Actionable Recommendations
${recs.map((r, i) => `${i + 1}. **${r.split(':')[0]}:**${r.split(':')[1] || r}`).join('\n\n')}
`;
}

/**
 * Generates human-readable risk explanation using selected LLM API or fallback expert engine.
 * @param {Object} portfolio - The portfolio object
 * @param {Array} assets - The allocations array
 * @param {Object} metrics - Computed risk and diversification metrics
 * @param {Object} config - Config details containing provider, apiKey, or baseUrls
 */
exports.generateExplanation = async (portfolio, assets, metrics, config = {}) => {
  const provider = (config.provider || 'fallback').toLowerCase();
  const apiKey = config.apiKey || '';
  const ollamaModel = config.model || 'llama3';
  const ollamaUrl = config.baseUrl || 'http://localhost:11434';

  const prompt = generateAnalysisPrompt(portfolio.portfolio_name, assets, metrics);

  if (provider === 'gemini' && apiKey) {
    try {
      console.log('[LLM Service] Calling Google Gemini API...');
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 2000
            }
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error (Status ${response.status}): ${errorText}`);
      }

      const resData = await response.json();
      const textResult = resData.candidates?.[0]?.content?.parts?.[0]?.text;
      if (textResult) {
        return textResult;
      }
      throw new Error('Empty response from Gemini candidate payload');
    } catch (err) {
      console.error('[LLM Service] Gemini failed, falling back to Local Expert. Error:', err.message);
    }
  }

  if (provider === 'grok' && apiKey) {
    try {
      console.log('[LLM Service] Calling Grok API...');
      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'grok-1.5',
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: 0.3
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Grok API error (Status ${response.status}): ${errorText}`);
      }

      const resData = await response.json();
      const textResult = resData.choices?.[0]?.message?.content;
      if (textResult) {
        return textResult;
      }
      throw new Error('Empty response from Grok payload');
    } catch (err) {
      console.error('[LLM Service] Grok failed, falling back to Local Expert. Error:', err.message);
    }
  }

  if (provider === 'ollama') {
    try {
      console.log(`[LLM Service] Calling local Ollama service (${ollamaUrl}) with ${ollamaModel}...`);
      const response = await fetch(`${ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: ollamaModel,
          prompt: prompt,
          stream: false,
          options: {
            temperature: 0.3
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama service returned status ${response.status}`);
      }

      const resData = await response.json();
      if (resData.response) {
        return resData.response;
      }
      throw new Error('Empty response from Ollama generate endpoint');
    } catch (err) {
      console.error('[LLM Service] Ollama failed, falling back to Local Expert. Error:', err.message);
    }
  }

  // FALLBACK GENERATOR: Expert financial parser
  console.log('[LLM Service] Utilizing Local Expert Financial Fallback Engine');
  return generateLocalExpertAnalysis(portfolio.portfolio_name, assets, metrics);
};

/**
 * Handles conversational queries for the Advisor Chatbot.
 */
exports.handleAdvisorChat = async (history, message, assets, metrics, config = {}) => {
  const provider = (config.provider || 'fallback').toLowerCase();
  const apiKey = config.apiKey || '';
  const ollamaModel = config.model || 'llama3';
  const ollamaUrl = config.baseUrl || 'http://localhost:11434';

  const assetDetails = assets.map(a => `${a.asset_name}: ${a.allocation_percent}% (${a.asset_type})`).join(', ');

  const systemInstructions = `
You are the "AI Investment Advisor" for this portfolio management platform.
The user is asking a question about their current portfolio.
Portfolio risk score: ${metrics.riskScore} / 100 (${metrics.riskLevel}).
Diversification score: ${metrics.diversificationScore} / 100 (${metrics.diversificationLevel}).
Asset classes and allocations: ${assetDetails}.
Warnings detected: ${metrics.warnings.join('; ') || 'None'}.

Rules for response:
1. Provide a professional, warm, and expert-grade financial explanation.
2. Keep the answer structured and easy to read. Use bullet points or bold text where appropriate.
3. Keep the response relatively concise (2-3 short paragraphs maximum).
4. Always prioritize user safety. Advocate for diversification and long-term discipline. Never promise quick riches or claim 100% certainty.
5. If the user asks about specific assets or suggestions, provide clear options, never dry commands.
`;

  const chatPrompt = `
System Context:
${systemInstructions}

Chat History:
${history.map(h => `${h.role === 'user' ? 'Investor' : 'Advisor'}: ${h.content}`).join('\n')}

New Investor Message: ${message}

Provide your expert response as the Advisor:
`;

  if (provider === 'gemini' && apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: chatPrompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 1000 }
          })
        }
      );

      if (response.ok) {
        const resData = await response.json();
        const textResult = resData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResult) return textResult;
      }
    } catch (err) {
      console.error('[LLM Service] Gemini chat failed:', err.message);
    }
  }

  if (provider === 'ollama') {
    try {
      const response = await fetch(`${ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: ollamaModel,
          prompt: chatPrompt,
          stream: false,
          options: { temperature: 0.4 }
        })
      });

      if (response.ok) {
        const resData = await response.json();
        if (resData.response) return resData.response;
      }
    } catch (err) {
      console.error('[LLM Service] Ollama chat failed:', err.message);
    }
  }

  // Fallback Rule-based Chat Answers
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes('why') && (lowerMsg.includes('risk') || lowerMsg.includes('volatile'))) {
    return `Your portfolio risk is rated as **${metrics.riskLevel}** (Score: ${metrics.riskScore}/100) primarily due to your current asset weights. 

Your portfolio carries **${Math.round(metrics.assetClassConcentration['stock'] || 0)}% in Stocks** and **${Math.round(metrics.assetClassConcentration['crypto'] || 0)}% in Crypto**. High concentration in these risk assets drives market-linked volatility. Additionally, having sparse defensive cushions (like bonds, gold, or cash) means there are no assets to offset equity drop phases.

To lower risk, you can gradually trim your highest-allocated assets and reallocate those funds to fixed-income bonds or a diversified broad-market index ETF.`;
  }

  if (lowerMsg.includes('reduce') || lowerMsg.includes('lower') || lowerMsg.includes('hedge')) {
    return `To reduce overall volatility and hedge your investments, I recommend two primary actions:

1. **Increase Fixed-Income Exposure:** Gradually reallocate 10% to 15% of your equity or crypto positions into high-quality corporate or government bonds. This acts as a portfolio "shock absorber" during stock market drawdowns.
2. **Add Gold/Commodity Buffers:** Adding a 5% allocation in Gold (via an ETF or physically) provides a solid hedge against inflation and currency debasement.
3. **Broaden Sector Spread:** If you have over 40% in a single sector (such as Technology), consider rebalancing some profits into defensive sectors like Consumer Staples, Utilities, or Healthcare.`;
  }

  if (lowerMsg.includes('bond') || lowerMsg.includes('bonds')) {
    return `Investing more in bonds is a very sound approach if your objective is capital preservation, income generation, or risk reduction. 

Currently, your bond allocation is **${Math.round(metrics.assetClassConcentration['bond'] || 0)}%**. In a healthy balanced portfolio, bonds typically make up between 15% and 40% depending on your age and investment timeline. Bonds pay regular interest, preserve principal, and historically exhibit low or negative correlations to stock market contractions.

Adding 10-15% in high-grade bonds would instantly lower your Risk Score, raise your Diversification Score, and cushion your portfolio during sudden market downturns.`;
  }

  return `Thank you for your question! Based on your current portfolio (**${metrics.riskLevel} Risk**, **${metrics.diversificationLevel}** diversification), the best approach is to maintain a disciplined asset allocation.

If you have questions about reducing volatility, expanding sector coverage, or introducing hedges (like bonds or gold), feel free to ask. I am here to help you design a resilient financial plan!`;
};
