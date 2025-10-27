/**
 * AI Demand Prediction Score
 *
 * Estimates inventory demand based on AI visibility patterns.
 * Uses simple heuristics (no ML required for MVP).
 */

export interface DemandPredictionInput {
  aiCiteLikelihood: number;        // 0-100 (from existing audit)
  category: string;                // e.g., "watches", "apparel"
  productAge?: number;             // days since product launched (optional)
  seasonalFactor?: number;         // 0-100 (optional)
}

export interface DemandPredictionResult {
  demandPrediction: number;        // 0-100
  stockoutRisk: 'low' | 'medium' | 'high';
  predictedVelocity: string;       // e.g., "+45%"
  riskLevel: 'low' | 'medium' | 'high';
  reasoning: string;
  recommendation: string;
}

/**
 * Category multipliers based on demand volatility
 * Higher = more volatile demand patterns
 */
const CATEGORY_MULTIPLIERS: Record<string, number> = {
  'electronics': 1.3,      // High demand spikes
  'toys': 1.4,             // Extreme spikes (viral products)
  'watches': 1.2,
  'beauty': 1.2,
  'apparel': 1.1,
  'jewelry': 1.2,
  'sporting-goods': 1.1,
  'outdoor-gear': 1.1,
  'home-goods': 0.9,       // More stable
  'furniture': 0.8,        // Very stable
  'automotive': 0.9,
  'general': 1.0,
  'default': 1.0
};

/**
 * Calculate demand prediction score
 */
export function calculateDemandPrediction(
  input: DemandPredictionInput
): DemandPredictionResult {
  const {
    aiCiteLikelihood,
    category,
    productAge = 365,
    seasonalFactor = 50
  } = input;

  // Base score = AI visibility (most important factor)
  // 60% weight on AI cite likelihood
  let score = aiCiteLikelihood * 0.6;

  // Category multiplier (some categories are more volatile)
  const normalizedCategory = category.toLowerCase().replace(/[^a-z-]/g, '-');
  const multiplier = CATEGORY_MULTIPLIERS[normalizedCategory] || CATEGORY_MULTIPLIERS['default'];
  score *= multiplier;

  // Newness factor (new products can spike faster)
  if (productAge < 30) {
    score *= 1.2;  // New product = higher volatility
  } else if (productAge > 365) {
    score *= 0.9;  // Mature product = more stable
  }

  // Seasonal adjustment (±15 points max)
  score += (seasonalFactor - 50) * 0.3;

  // Cap at 100, floor at 0
  score = Math.min(100, Math.max(0, score));

  // Determine risk level
  let stockoutRisk: 'low' | 'medium' | 'high';
  if (score >= 75) {
    stockoutRisk = 'high';
  } else if (score >= 50) {
    stockoutRisk = 'medium';
  } else {
    stockoutRisk = 'low';
  }

  // Calculate predicted velocity increase
  const velocityIncrease = Math.round((score / 100) * 80); // 0-80% range
  const predictedVelocity = velocityIncrease > 0
    ? `+${velocityIncrease}%`
    : 'stable';

  // Generate reasoning
  const reasoning = generateReasoning({
    aiCiteLikelihood,
    category: normalizedCategory,
    score,
    productAge,
    multiplier
  });

  // Generate recommendation
  const recommendation = generateRecommendation(stockoutRisk, score);

  return {
    demandPrediction: Math.round(score),
    stockoutRisk,
    predictedVelocity,
    riskLevel: stockoutRisk,
    reasoning,
    recommendation
  };
}

/**
 * Generate human-readable reasoning for the score
 */
function generateReasoning(params: {
  aiCiteLikelihood: number;
  category: string;
  score: number;
  productAge: number;
  multiplier: number;
}): string {
  const { aiCiteLikelihood, category, score, productAge, multiplier } = params;

  const factors: string[] = [];

  // AI visibility factor
  if (aiCiteLikelihood >= 80) {
    factors.push('High AI visibility');
  } else if (aiCiteLikelihood >= 60) {
    factors.push('Good AI visibility');
  } else if (aiCiteLikelihood >= 40) {
    factors.push('Moderate AI visibility');
  }

  // Category factor
  if (multiplier >= 1.3) {
    factors.push('volatile category');
  } else if (multiplier >= 1.1) {
    factors.push('trending category');
  } else if (multiplier <= 0.9) {
    factors.push('stable category');
  }

  // Product age factor
  if (productAge < 30) {
    factors.push('new product launch');
  } else if (productAge < 90) {
    factors.push('recent launch');
  }

  // Viral potential
  if (score >= 80) {
    factors.push('strong viral potential');
  } else if (score >= 75) {
    factors.push('potential viral effect');
  }

  return factors.length > 0
    ? factors.join(' + ')
    : 'Standard demand pattern';
}

/**
 * Generate actionable recommendation based on risk level
 */
function generateRecommendation(
  risk: 'low' | 'medium' | 'high',
  score: number
): string {
  if (risk === 'high') {
    if (score >= 85) {
      return 'High demand risk. Monitor inventory closely. Consider increasing stock levels by 40-60%.';
    }
    return 'Monitor inventory closely. Consider increasing stock levels by 30-50%.';
  } else if (risk === 'medium') {
    return 'Watch for demand changes. Keep safety stock available and monitor AI mentions.';
  } else {
    return 'Standard inventory management recommended. Low risk of sudden demand spike.';
  }
}

/**
 * Get risk emoji for display
 */
export function getRiskEmoji(risk: 'low' | 'medium' | 'high'): string {
  switch (risk) {
    case 'high': return '🔴';
    case 'medium': return '🟡';
    case 'low': return '🟢';
  }
}
