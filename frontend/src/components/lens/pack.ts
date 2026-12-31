// Where the dots go: one circle per group, sized by amount and packed in the lens, then a spiral of
// dots in each. Everything is in lens radii, from its centre, and gives the same result every time.
export interface Circle { x: number; y: number; r: number }

const GOLDEN = 2.39996; // the angle of a sunflower: points never line up
const STARTS = 40;
const SMALLEST = 0.03; // of the whole: below, a group takes the room of its label

// One pass: moves apart the circles that overlap. False when none did.
function separate(circles: Circle[], room: number): boolean {
  let moved = false;
  circles.forEach((a, i) => {
    for (const b of circles.slice(0, i)) {
      const dx = a.x - b.x, dy = a.y - b.y, distance = Math.hypot(dx, dy) || 0.01;
      const overlap = (a.r + b.r) * room - distance;
      if (overlap <= 0) continue;
      const x = (dx / distance) * overlap / 2, y = (dy / distance) * overlap / 2;
      a.x += x; a.y += y; b.x -= x; b.y -= y;
      moved = true;
    }
  });
  return moved;
}

// The smallest circle around them all: its centre walks towards the farthest one, by smaller steps.
function enclose(circles: Circle[]): Circle {
  const reach = (c: Circle, x: number, y: number) => Math.hypot(c.x - x, c.y - y) + c.r;
  let x = 0, y = 0;
  for (let k = 1; k <= 300; k++) {
    const far = circles.reduce((a, b) => (reach(b, x, y) > reach(a, x, y) ? b : a));
    x += (far.x - x) / (k + 1); y += (far.y - y) / (k + 1);
  }
  return { x, y, r: Math.max(...circles.map((c) => reach(c, x, y))) };
}

function packAll(sizes: number[]): Circle[] {
  const floor = SMALLEST * sizes.reduce((a, b) => a + b);
  let best: Circle[] = [], tightest = Infinity;
  for (let start = 0; start < STARTS; start++) {
    const circles = sizes.map((size, i) => ({
      x: Math.cos(i * (2.4 + start)) * Math.sqrt(i) * 9, y: Math.sin(i * (2.4 + start)) * Math.sqrt(i) * 9, r: Math.sqrt(Math.max(size, floor)),
    }));
    for (let round = 0; round < 350; round++) {
      for (const c of circles) { c.x *= 0.98; c.y *= 0.98; }
      separate(circles, 1.05);
    }
    const around = enclose(circles);
    if (around.r >= tightest) continue;
    tightest = around.r;
    const scale = 0.95 / around.r;
    best = circles.map((c) => ({ x: (c.x - around.x) * scale, y: (c.y - around.y) * scale, r: c.r * scale }));
  }
  for (let round = 0; round < 100 && separate(best, 1.001); round++); // what the pull to the centre left overlapping
  return best;
}

const packed = new Map<string, Circle[]>();

export function pack(sizes: number[]): Circle[] {
  const key = sizes.join();
  if (!packed.has(key)) {
    const some = sizes.filter((size) => size > 0);
    const circles = some.length ? packAll(some) : [];
    packed.set(key, sizes.map((size) => (size > 0 ? circles.shift()! : { x: 0, y: 0, r: 0 })));
  }
  return packed.get(key)!;
}

export const dotSize = (c: Circle, count: number) => Math.min((0.66 * c.r) / Math.sqrt(count), 0.12);

export function placeDot(c: Circle, index: number, count: number, r = dotSize(c, count)): Circle {
  if (count === 1) return { x: c.x, y: c.y - (c.r - r), r }; // above the amount, which would hide it
  const distance = (c.r - r) * Math.sqrt((index + 0.5) / count);
  return { x: c.x + distance * Math.cos(index * GOLDEN), y: c.y + distance * Math.sin(index * GOLDEN), r };
}
