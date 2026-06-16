// Client-computed league bands from season_points — presentational only, not
// transactional. Keeping this client-side (rather than syncing profiles.league
// from a server job) avoids a round trip and keeps tiers easy to rebalance.
// NOTE: exact thresholds are a placeholder pending product decision (see plan's
// open question on league/season design) — promotion/demotion/season-reset
// logic is not implemented yet, this only drives the Home screen progress bar.
export const LEAGUE_TIERS = [
  { name: 'Bronz IV', min: 0 },
  { name: 'Bronz III', min: 200 },
  { name: 'Bronz II', min: 400 },
  { name: 'Bronz I', min: 600 },
  { name: 'Gümüş IV', min: 900 },
  { name: 'Gümüş III', min: 1200 },
  { name: 'Gümüş II', min: 1500 },
  { name: 'Gümüş I', min: 1800 },
  { name: 'Altın IV', min: 2100 },
  { name: 'Altın III', min: 2350 },
  { name: 'Altın II', min: 2600 },
  { name: 'Altın I', min: 2900 },
  { name: 'Platin', min: 3200 },
  { name: 'Elmas', min: 3600 },
  { name: 'Usta', min: 4000 },
] as const;

export function getLeagueProgress(points: number) {
  let currentIndex = 0;
  for (let i = 0; i < LEAGUE_TIERS.length; i++) {
    if (points >= LEAGUE_TIERS[i].min) currentIndex = i;
  }
  const current = LEAGUE_TIERS[currentIndex];
  const next = LEAGUE_TIERS[currentIndex + 1] ?? null;

  return {
    league: current.name,
    pointsIntoLeague: next ? points - current.min : points - current.min,
    pointsForNextLeague: next ? next.min - current.min : null,
    nextLeagueName: next?.name ?? null,
  };
}
