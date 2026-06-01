/**
 * Placement Point mapping for Free Fire tournaments
 */
export const PLACEMENT_POINTS = {
  1: 12,
  2: 9,
  3: 8,
  4: 7,
  5: 6,
  6: 5,
  7: 4,
  8: 3,
  9: 2,
  10: 1,
};

/**
 * Calculate placement points based on placement position
 * @param {number} placement - Team placement (1-based)
 * @returns {number} Points earned from placement
 */
export function getPlacementPoints(placement) {
  if (placement < 1) return 0;
  return PLACEMENT_POINTS[placement] || 0;
}

/**
 * Calculate total points from placement and kills
 * @param {number} placement - Team placement
 * @param {number} kills - Number of kills
 * @returns {{ placementPoints: number, killPoints: number, totalPoints: number }}
 */
export function calculatePoints(placement, kills) {
  const placementPoints = getPlacementPoints(placement);
  const killPoints = kills; // 1 kill = 1 point
  const totalPoints = placementPoints + killPoints;

  return {
    placementPoints,
    killPoints,
    totalPoints,
  };
}
