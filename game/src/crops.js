// Crop and season definitions for Sunpatch Garden.
// Every name, colour and number here is original to this game.

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8ff', ground: '#8fce62', days: 5 },
  { name: 'Summer', color: '#f2b705', sky: '#ffe9a8', ground: '#a8c94a', days: 5 },
  { name: 'Autumn', color: '#e07b39', sky: '#ffd9a0', ground: '#c98a4b', days: 5 },
  { name: 'Winter', color: '#7fb2e5', sky: '#dfeefc', ground: '#b9c4a8', days: 5 },
];

export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 20 days
export const GOAL_COINS = 300;

// growth: days of watering needed to reach harvest. price: seed cost. sell: coins per crop.
// favourite: the season where this crop sells for 50% more.
export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    seedCost: 3,
    sell: 8,
    growth: 2,
    favourite: 'Summer',
    leaf: '#3f9e3f',
    bloom: '#ffd23f',
    fruit: '#ff9f1c',
    blurb: 'Quick golden blooms. A friendly first crop.',
  },
  {
    id: 'cloudberry',
    name: 'Cloudberry',
    seedCost: 4,
    sell: 10,
    growth: 2,
    favourite: 'Spring',
    leaf: '#4d8f5a',
    bloom: '#ffffff',
    fruit: '#c77dff',
    blurb: 'Soft violet berries that love spring rain.',
  },
  {
    id: 'emberpepper',
    name: 'Ember Pepper',
    seedCost: 7,
    sell: 20,
    growth: 3,
    favourite: 'Summer',
    leaf: '#2f7d32',
    bloom: '#ff6b35',
    fruit: '#e63946',
    blurb: 'Hot little peppers, slow but worth it.',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 10,
    sell: 30,
    growth: 4,
    favourite: 'Autumn',
    leaf: '#2e7d32',
    bloom: '#f4f1de',
    fruit: '#90be6d',
    blurb: 'Big striped melons. The garden showpiece.',
  },
  {
    id: 'frostturnip',
    name: 'Frost Turnip',
    seedCost: 5,
    sell: 14,
    growth: 3,
    favourite: 'Winter',
    leaf: '#5a7d5a',
    bloom: '#e0fbfc',
    fruit: '#f8f9fa',
    blurb: 'Hardy roots that shrug off the cold.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  // day is 1-based across the whole year.
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], index, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

export function sellPrice(crop, seasonName) {
  return crop.favourite === seasonName ? Math.round(crop.sell * 1.5) : crop.sell;
}
