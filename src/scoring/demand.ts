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
  currentStock?: number;           // Current inventory units
  averageDailySales?: number;      // Average units sold per day
  // PDP signals
  price?: number;
  reviewCount?: number;
  rating?: number;
  inStock?: boolean;
}

export interface DemandDriver {
  factor: string;
  impact: string;
  detected: boolean;
}

export interface DemandTimeline {
  next7Days: string;
  next30Days: string;
  peakWindow?: string;
}

export interface InventoryRecommendation {
  currentStock: number;
  recommendedSafetyStock: number;
  unitsNeeded: number;
  reorderPoint: number;
  leadTimeBuffer: number;
}

export interface DemandPredictionResult {
  demandPrediction: number;        // 0-100
  stockoutRisk: 'low' | 'medium' | 'high';
  predictedVelocity: string;       // e.g., "+45%"
  riskLevel: 'low' | 'medium' | 'high';
  reasoning: string;
  recommendation: string;
  inventoryRecommendation?: InventoryRecommendation;
  demandDrivers?: DemandDriver[];
  timeline?: DemandTimeline;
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
    seasonalFactor = 50,
    currentStock,
    averageDailySales,
    price,
    reviewCount,
    rating,
    inStock = true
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

  // PDP Signal Adjustments

  // Social proof: High reviews + rating = higher viral potential
  if (reviewCount !== undefined && reviewCount > 0) {
    if (reviewCount > 10000) {
      score *= 1.15;  // Massive social proof = higher demand volatility
    } else if (reviewCount > 1000) {
      score *= 1.10;  // Strong social proof
    } else if (reviewCount > 100) {
      score *= 1.05;  // Moderate social proof
    }
  }

  // Rating quality amplifier
  if (rating !== undefined && rating >= 4.5 && reviewCount && reviewCount > 100) {
    score *= 1.05;  // High-rated products with good volume = more shareable
  }

  // Price point influence
  if (price !== undefined) {
    if (price < 30) {
      score *= 1.1;  // Low price = impulse buying + viral sharing
    } else if (price > 500) {
      score *= 0.9;  // High price = more deliberate purchases, less volatile
    }
  }

  // Stock status (critical!)
  if (!inStock) {
    score *= 0.1;  // Out of stock = minimal demand risk (can't sell what you don't have)
  }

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

  // Generate demand drivers
  const demandDrivers = detectDemandDrivers({
    aiCiteLikelihood,
    category: normalizedCategory,
    seasonalFactor,
    multiplier,
    reviewCount,
    rating,
    price,
    inStock
  });

  // Generate timeline
  const timeline = generateTimeline(velocityIncrease, seasonalFactor);

  // Calculate inventory recommendation if stock data available
  let inventoryRecommendation: InventoryRecommendation | undefined;
  if (currentStock !== undefined && averageDailySales !== undefined && averageDailySales > 0) {
    inventoryRecommendation = calculateInventoryRecommendation(
      currentStock,
      averageDailySales,
      velocityIncrease,
      stockoutRisk
    );
  }

  return {
    demandPrediction: Math.round(score),
    stockoutRisk,
    predictedVelocity,
    riskLevel: stockoutRisk,
    reasoning,
    recommendation,
    inventoryRecommendation,
    demandDrivers,
    timeline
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
 * Calculate inventory recommendations based on demand prediction
 */
function calculateInventoryRecommendation(
  currentStock: number,
  averageDailySales: number,
  velocityIncrease: number,
  stockoutRisk: 'low' | 'medium' | 'high'
): InventoryRecommendation {
  // Calculate projected sales with velocity increase
  const projectedDailySales = averageDailySales * (1 + velocityIncrease / 100);

  // Lead time buffer based on risk
  const leadTimeBuffer = stockoutRisk === 'high' ? 21 : stockoutRisk === 'medium' ? 14 : 7;

  // Safety stock = (projected daily sales * lead time buffer) * 1.5
  const recommendedSafetyStock = Math.ceil(projectedDailySales * leadTimeBuffer * 1.5);

  // Units needed to reach safety stock
  const unitsNeeded = Math.max(0, recommendedSafetyStock - currentStock);

  // Reorder point = average usage during lead time + safety stock cushion
  const reorderPoint = Math.ceil(projectedDailySales * (leadTimeBuffer * 0.6));

  return {
    currentStock,
    recommendedSafetyStock,
    unitsNeeded,
    reorderPoint,
    leadTimeBuffer
  };
}

/**
 * Detect demand drivers based on various factors
 */
function detectDemandDrivers(params: {
  aiCiteLikelihood: number;
  category: string;
  seasonalFactor: number;
  multiplier: number;
  reviewCount?: number;
  rating?: number;
  price?: number;
  inStock?: boolean;
}): DemandDriver[] {
  const { aiCiteLikelihood, category, seasonalFactor, multiplier, reviewCount, rating, price, inStock } = params;
  const drivers: DemandDriver[] = [];

  // AI mention frequency
  if (aiCiteLikelihood >= 70) {
    drivers.push({
      factor: 'High AI mention frequency',
      impact: `+${Math.round(aiCiteLikelihood * 0.2)}%`,
      detected: true
    });
  } else if (aiCiteLikelihood >= 40) {
    drivers.push({
      factor: 'Moderate AI mention frequency',
      impact: `+${Math.round(aiCiteLikelihood * 0.15)}%`,
      detected: true
    });
  }

  // Trending category
  if (multiplier >= 1.2) {
    const categoryName = category.split('-').map(w =>
      w.charAt(0).toUpperCase() + w.slice(1)
    ).join(' ');
    drivers.push({
      factor: `Trending category: ${categoryName}`,
      impact: `+${Math.round((multiplier - 1) * 100)}%`,
      detected: true
    });
  }

  // Social proof driver
  if (reviewCount !== undefined && reviewCount > 0) {
    if (reviewCount > 10000) {
      drivers.push({
        factor: `Massive social proof: ${reviewCount.toLocaleString()} reviews`,
        impact: '+15%',
        detected: true
      });
    } else if (reviewCount > 1000) {
      drivers.push({
        factor: `Strong social proof: ${reviewCount.toLocaleString()} reviews`,
        impact: '+10%',
        detected: true
      });
    } else if (reviewCount > 100) {
      drivers.push({
        factor: `Moderate social proof: ${reviewCount} reviews`,
        impact: '+5%',
        detected: true
      });
    }
  }

  // High rating amplifier
  if (rating !== undefined && rating >= 4.5 && reviewCount && reviewCount > 100) {
    drivers.push({
      factor: `High rating: ${rating}/5.0 stars`,
      impact: '+5%',
      detected: true
    });
  }

  // Price point driver
  if (price !== undefined) {
    if (price < 30) {
      drivers.push({
        factor: `Low price point: $${price.toFixed(2)} (impulse buy)`,
        impact: '+10%',
        detected: true
      });
    } else if (price > 500) {
      drivers.push({
        factor: `High price point: $${price.toFixed(2)} (deliberate purchase)`,
        impact: '-10%',
        detected: true
      });
    }
  }

  // Stock status warning
  if (inStock === false) {
    drivers.push({
      factor: 'Product out of stock',
      impact: '-90%',
      detected: false  // Warning
    });
  }

  // Seasonal factor
  if (seasonalFactor >= 60) {
    drivers.push({
      factor: 'Seasonal factor: Holiday season',
      impact: `+${Math.round((seasonalFactor - 50) * 0.4)}%`,
      detected: true
    });
  } else if (seasonalFactor <= 40) {
    drivers.push({
      factor: 'Seasonal factor: Off-season',
      impact: `${Math.round((seasonalFactor - 50) * 0.4)}%`,
      detected: true
    });
  }

  // Competitor stockout detection (simulated for now)
  if (aiCiteLikelihood >= 75 && multiplier >= 1.2) {
    drivers.push({
      factor: 'Competitor stockout detected (potential spillover)',
      impact: '+25%',
      detected: false  // Warning indicator
    });
  }

  return drivers;
}

/**
 * Generate demand timeline predictions
 */
function generateTimeline(
  velocityIncrease: number,
  seasonalFactor: number
): DemandTimeline {
  // Short-term (7 days) - conservative estimate
  const next7Days = `+${Math.round(velocityIncrease * 0.3)}%`;

  // Medium-term (30 days) - full velocity estimate
  const next30Days = `+${velocityIncrease}%`;

  // Peak window during high seasonal periods
  let peakWindow: string | undefined;
  if (seasonalFactor >= 70) {
    peakWindow = 'Dec 15-25';
  } else if (seasonalFactor >= 60) {
    peakWindow = 'Next 2-3 weeks';
  }

  return {
    next7Days,
    next30Days,
    peakWindow
  };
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
