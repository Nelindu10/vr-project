import type { ColliderBox } from '../types/office';

export const ROOM_BOUNDS = {
  minX: -7.45,
  maxX: 7.45,
  minZ: -6.45,
  maxZ: 6.45,
};

export const PLAYER_RADIUS = 0.42;

export const OFFICE_COLLIDERS: ColliderBox[] = [
  // Glass conference room front partition (x: -8 to -2.2, z = -1.3)
  { minX: -8.0, maxX: -2.1, minZ: -1.42, maxZ: -1.18 },
  // Glass conference room right partition top segment (doorway open at z: -3.8 to -1.3)
  { minX: -2.32, maxX: -2.08, minZ: -7.0, maxZ: -3.85 },
  // Executive conference table & 6 chairs inside glass meeting room (open walkways all around + wide doorway)
  { minX: -5.85, maxX: -3.52, minZ: -5.55, maxZ: -2.75 },
  // Presenting manager Marcus standing near widescreen display
  { minX: -6.95, maxX: -6.40, minZ: -4.55, maxZ: -3.95 },

  // North-Right PM Pod (Sarah + Collaborator hot-desk)
  { minX: 3.65, maxX: 5.95, minZ: -4.65, maxZ: -1.85 },
  // Sarah avatar body
  { minX: 3.05, maxX: 3.65, minZ: -1.95, maxZ: -1.35 },

  // West Back-to-Back Engineering & QA Pod (David + Priya)
  { minX: -6.05, maxX: -3.75, minZ: 1.92, maxZ: 4.82 },
  // David avatar body
  { minX: -3.75, maxX: -3.15, minZ: 1.75, maxZ: 2.35 },

  // East Back-to-Back Design & Analytics Pod (Alex + Maya)
  { minX: 3.55, maxX: 5.85, minZ: 1.92, maxZ: 4.82 },

  // Coffee / Espresso + Water Cooler Bar Counter (north-center-right)
  { minX: -0.25, maxX: 2.55, minZ: -7.0, maxZ: -5.85 },

  // Reception Credenza along East Feature Wall
  { minX: 7.15, maxX: 8.0, minZ: -1.05, maxZ: 1.25 },

  // Architectural Bookshelf along West Wall (front-left behind David)
  { minX: -8.0, maxX: -7.15, minZ: 3.65, maxZ: 5.55 },

  // Corner planters
  { minX: 6.45, maxX: 7.55, minZ: -6.65, maxZ: -5.65 },
  { minX: -7.55, maxX: -6.45, minZ: 5.65, maxZ: 6.65 },
  { minX: 6.45, maxX: 7.55, minZ: 5.65, maxZ: 6.65 },
];

export function resolvePlayerMovement(
  x: number,
  z: number,
  radius = PLAYER_RADIUS,
): { x: number; z: number } {
  let nextX = Math.min(ROOM_BOUNDS.maxX - radius, Math.max(ROOM_BOUNDS.minX + radius, x));
  let nextZ = Math.min(ROOM_BOUNDS.maxZ - radius, Math.max(ROOM_BOUNDS.minZ + radius, z));

  for (let pass = 0; pass < 2; pass++) {
    for (const box of OFFICE_COLLIDERS) {
      const closestX = Math.max(box.minX, Math.min(nextX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nextZ, box.maxZ));

      const dx = nextX - closestX;
      const dz = nextZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          nextX += (dx / dist) * push;
          nextZ += (dz / dist) * push;
        } else {
          const leftPen = nextX - box.minX;
          const rightPen = box.maxX - nextX;
          const topPen = nextZ - box.minZ;
          const bottomPen = box.maxZ - nextZ;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) nextX = box.minX - radius;
          else if (minPen === rightPen) nextX = box.maxX + radius;
          else if (minPen === topPen) nextZ = box.minZ - radius;
          else nextZ = box.maxZ + radius;
        }
      }
    }

    nextX = Math.min(ROOM_BOUNDS.maxX - radius, Math.max(ROOM_BOUNDS.minX + radius, nextX));
    nextZ = Math.min(ROOM_BOUNDS.maxZ - radius, Math.max(ROOM_BOUNDS.minZ + radius, nextZ));
  }

  return { x: nextX, z: nextZ };
}
