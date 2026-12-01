// Sprout & Season — configuration: the garden's layout, its six crops, the four
// seasons, the weather and the economy. Every number the rules use lives here,
// so balancing the game means editing this file and no other.
export const VIEW = { width: 1280, height: 720 };

export const TOP_BAR = { x: 0, y: 0, width: 1280, height: 56 };
export const CALENDAR = { x: 0, y: 56, width: 1280, height: 46 };
export const GARDEN = { x: 16, y: 114, width: 936, height: 528 };
export const PANEL = { x: 968, y: 114, width: 296, height: 528 };
export const TOOLBAR = { x: 0, y: 654, width: 1280, height: 66 };

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const BED_GAP = 16;
export const PLOT_GAP = 10;

export const DAYS_PER_SEASON = 5;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fc97e', bonus: ['carrot', 'strawberry'] },
  { id: 'summer', name: 'Summer', color: '#f2c14e', bonus: ['tomato', 'corn', 'strawberry'] },
  { id: 'autumn', name: 'Autumn', color: '#e07840', bonus: ['pumpkin', 'carrot'] },
  { id: 'winter', name: 'Winter', color: '#9fc6e8', bonus: [] },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 20
export const GOAL_COINS = 500;
export const START_COINS = 30;
export const CAN_CAPACITY = 8;
export const CAN_REFILL_COST = 0;

export const TOOLS = {
  plant: { id: 'plant', name: 'Plant', key: '1', hint: 'Click a bed to plant the selected seed' },
  water: { id: 'water', name: 'Water', key: '2', hint: 'Click a plot to water it — crops only grow on watered soil' },
  harvest: { id: 'harvest', name: 'Harvest', key: '3', hint: 'Click a ripe crop to gather it into your basket' },
  clear: { id: 'clear', name: 'Clear', key: '4', hint: 'Click a weed to pull it out, or a dead crop to clear it' },
};

// Crops: growDays is how many watered days to ripen; seasonBonus lists the
// seasons that pay double; stages are 0 seed, 1 sprout, 2 growing, 3 ripe.
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', growDays: 1, seedPrice: 2, sellPrice: 4, seasons: ['spring', 'summer', 'autumn', 'winter'], color: '#7dc383', fruit: '#a8e0a0' },
  { id: 'carrot', name: 'Carrot', growDays: 2, seedPrice: 3, sellPrice: 8, seasons: ['spring', 'autumn'], color: '#e8823a', fruit: '#f09a4d' },
  { id: 'strawberry', name: 'Strawberry', growDays: 3, seedPrice: 5, sellPrice: 14, seasons: ['spring', 'summer'], color: '#d94f5c', fruit: '#e85d6b' },
  { id: 'tomato', name: 'Tomato', growDays: 3, seedPrice: 6, sellPrice: 15, seasons: ['summer'], color: '#d23c2e', fruit: '#e84a3a' },
  { id: 'corn', name: 'Corn', growDays: 4, seedPrice: 7, sellPrice: 20, seasons: ['summer'], color: '#e9b949', fruit: '#f2c94c' },
  { id: 'pumpkin', name: 'Pumpkin', growDays: 5, seedPrice: 9, sellPrice: 28, seasons: ['autumn'], color: '#e07830', fruit: '#ef8a3c' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

export const WEATHER = [
  { id: 'sunny', name: 'Sunny', chance: 0.68 },
  { id: 'rain', name: 'Rain', chance: 0.2 },
  { id: 'cloudy', name: 'Cloudy', chance: 0.12 },
];

// A plot holds one crop: progress counts watered days; moisture 0 dry, 1 damp, 2 soaked.
export const MOISTURE_LABELS = ['dry', 'damp', 'soaked'];

export const PALETTE = {
  sky: '#bfe3ee',
  grass: '#79b264',
  grassDark: '#679f55',
  path: '#d9c08a',
  soil: '#8a5a3b',
  soilDark: '#6f452c',
  soilWet: '#5d3a24',
  bedWood: '#a9743f',
  cream: '#fff8e7',
  panel: '#fdf3d8',
  panelEdge: '#c9a86a',
  ink: '#3b2a1a',
  inkSoft: '#6b543a',
  accent: '#3e7a3a',
  gold: '#e9b44c',
  red: '#c0392b',
  water: '#4aa3df',
};
