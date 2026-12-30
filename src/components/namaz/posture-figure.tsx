import React from 'react';
import { View } from 'react-native';
import type { Posture } from '@/data/namaz';

type Limb = [x1: number, y1: number, x2: number, y2: number];

/** Drawn on a 100 x 100 grid, facing right, with the ground at y = 94. */
const FIGURES: Record<Posture, { head: [number, number]; limbs: Limb[] }> = {
  stand: {
    head: [50, 14],
    limbs: [[50, 24, 50, 58], [50, 58, 46, 92], [50, 58, 54, 92], [50, 30, 42, 44], [42, 44, 56, 47]],
  },
  takbir: {
    head: [50, 14],
    limbs: [[50, 24, 50, 58], [50, 58, 46, 92], [50, 58, 54, 92], [50, 30, 36, 34], [36, 34, 38, 14], [50, 30, 64, 34], [64, 34, 62, 14]],
  },
  ruku: {
    head: [80, 46],
    limbs: [[70, 46, 34, 48], [34, 48, 32, 92], [34, 48, 38, 92], [66, 47, 40, 72]],
  },
  sajdah: {
    head: [76, 84],
    limbs: [[68, 78, 36, 58], [36, 58, 44, 90], [44, 90, 16, 90], [66, 77, 60, 90], [60, 90, 82, 92]],
  },
  sit: {
    head: [44, 32],
    limbs: [[44, 42, 42, 78], [42, 80, 72, 82], [72, 88, 32, 90], [44, 48, 50, 66], [50, 66, 66, 76]],
  },
};

export function PostureFigure({ posture, color, size = 140 }: { posture: Posture; color: string; size?: number }) {
  const u = size / 100;
  const thick = 7 * u;
  const { head, limbs } = FIGURES[posture];
  return (
    <View style={{ width: size, height: size }} accessible={false}>
      <View
        style={{
          position: 'absolute',
          left: (head[0] - 9) * u,
          top: (head[1] - 9) * u,
          width: 18 * u,
          height: 18 * u,
          borderRadius: 9 * u,
          backgroundColor: color,
        }}
      />
      {limbs.map(([x1, y1, x2, y2], i) => {
        const length = Math.hypot(x2 - x1, y2 - y1) * u + thick;
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: ((x1 + x2) / 2) * u - length / 2,
              top: ((y1 + y2) / 2) * u - thick / 2,
              width: length,
              height: thick,
              borderRadius: thick / 2,
              backgroundColor: color,
              transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
            }}
          />
        );
      })}
      <View
        style={{ position: 'absolute', left: 0, right: 0, top: 96 * u, height: 2, backgroundColor: color + '40' }}
      />
    </View>
  );
}
