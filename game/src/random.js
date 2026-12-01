// A tiny seeded random source (mulberry32) so a game started with ?seed=N plays
// the same weather, weeds and prices every time, and screenshots are repeatable.
export function createRandom(seed) {
  let value = seed >>> 0;
  return {
    next() {
      value = (value + 0x6d2b79f5) >>> 0;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(max) {
      return Math.floor(this.next() * max);
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    chance(p) {
      return this.next() < p;
    },
  };
}

/** Pick one of the weighted weather entries in config.js. */
export function pickWeighted(random, entries) {
  let roll = random.next();
  for (const entry of entries) {
    if (roll < entry.chance) return entry;
    roll -= entry.chance;
  }
  return entries[entries.length - 1];
}
