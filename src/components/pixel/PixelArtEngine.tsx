import React, { useEffect, useRef } from 'react';
import { BadgeDefinition } from '../../types/sao';

/**
 * Procedural Pixel Art Engine for SAO Friends
 * 100% mathematically computed pixel primitives, Bayer dithering, cel-shading,
 * and gentle 6fps idle animation on HTML5 Canvas (zero generated images).
 */

export type CharacterId = 'phum' | 'praewa' | 'tonkla';

interface PixelDrawHelpers {
  px: (x: number, y: number, color: string) => void;
  rect: (x: number, y: number, w: number, h: number, color: string) => void;
  ellipse: (cx: number, cy: number, rx: number, ry: number, color: string) => void;
  line: (x0: number, y0: number, x1: number, y1: number, color: string) => void;
}

function createHelpers(ctx: CanvasRenderingContext2D): PixelDrawHelpers {
  const px = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const ellipse = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  };
  const line = (x0: number, y0: number, x1: number, y1: number, color: string) => {
    let ax = Math.round(x0);
    let ay = Math.round(y0);
    const bx = Math.round(x1);
    const by = Math.round(y1);
    const dx = Math.abs(bx - ax);
    const dy = Math.abs(by - ay);
    const sx = ax < bx ? 1 : -1;
    const sy = ay < by ? 1 : -1;
    let err = dx - dy;
    ctx.fillStyle = color;
    while (true) {
      ctx.fillRect(ax, ay, 1, 1);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ax += sx;
      }
      if (e2 < dx) {
        err += dx;
        ay += sy;
      }
    }
  };
  return { px, rect, ellipse, line };
}

/**
 * Draws "พี่ภูมิ" — The Wise Owl Auditor (36x36 coordinate space)
 */
function drawPhumOwl(
  h: PixelDrawHelpers,
  ox: number,
  oy: number,
  frame: number
) {
  const bob = frame % 8 >= 4 ? 1 : 0;
  const blink = frame % 24 === 23;
  const y = oy + bob;

  // Ground shadow
  h.ellipse(ox + 18, oy + 34, 10, 2, 'rgba(15, 23, 42, 0.16)');

  // Little owl feet (warm amber)
  h.rect(ox + 13, oy + 32, 3, 2, '#d97706');
  h.rect(ox + 20, oy + 32, 3, 2, '#d97706');

  // Royal blue SAO tailored suit body
  h.ellipse(ox + 18, y + 25, 10, 8, '#194f82'); // outer dark shade
  h.ellipse(ox + 18, y + 24.5, 9, 7.5, '#2878c2'); // main SAO blue
  h.ellipse(ox + 16.5, y + 23.5, 5, 5, '#3b8dd9'); // subtle shoulder highlight

  // Crisp white shirt V-neck & golden necktie
  h.rect(ox + 15, y + 20, 6, 5, '#ffffff');
  h.rect(ox + 16, y + 25, 4, 4, '#f1f5f9');
  h.rect(ox + 17, y + 21, 2, 7, '#f59e0b'); // gold tie
  h.px(ox + 17, y + 21, '#fde68a'); // knot highlight
  h.px(ox + 18, y + 28, '#b45309'); // tie tip shade

  // Golden lapel pin (SAO emblem)
  h.rect(ox + 21, y + 22, 2, 2, '#fbbf24');
  h.px(ox + 21, y + 22, '#fef3c7');

  // Wings (left relaxed, right holding golden magnifying glass)
  h.ellipse(ox + 8.5, y + 24, 3, 5.5, '#1e5a94');
  h.ellipse(ox + 9, y + 23.5, 2, 4, '#2878c2');
  h.ellipse(ox + 27.5, y + 24, 3, 5, '#1e5a94');
  h.ellipse(ox + 27, y + 23.5, 2, 4, '#2878c2');

  // Owl head (warm honey-chestnut plumage with cream facial disc)
  h.ellipse(ox + 18, y + 12.5, 10.5, 8.8, '#6b4423'); // dark outline
  h.ellipse(ox + 18, y + 12.5, 9.6, 8, '#9a6539'); // main plumage
  h.ellipse(ox + 16.5, y + 9.5, 6.5, 4.5, '#b67d4c'); // sunlit crown highlight

  // Iconic Owl Ear Tufts
  h.rect(ox + 8, y + 4, 3, 4, '#6b4423');
  h.rect(ox + 9, y + 5, 2, 3, '#9a6539');
  h.px(ox + 9, y + 5, '#c99361');
  h.rect(ox + 25, y + 4, 3, 4, '#6b4423');
  h.rect(ox + 25, y + 5, 2, 3, '#9a6539');
  h.px(ox + 26, y + 5, '#c99361');

  // Soft cream heart-shaped owl face disc
  h.ellipse(ox + 14.5, y + 13.5, 4.8, 4.5, '#fef3e2');
  h.ellipse(ox + 21.5, y + 13.5, 4.8, 4.5, '#fef3e2');
  h.rect(ox + 14, y + 14, 8, 4, '#fef3e2');

  // Golden round spectacles frame
  h.ellipse(ox + 14, y + 13, 3.6, 3.4, '#d97706');
  h.ellipse(ox + 14, y + 13, 2.7, 2.5, '#fffdf7');
  h.ellipse(ox + 22, y + 13, 3.6, 3.4, '#d97706');
  h.ellipse(ox + 22, y + 13, 2.7, 2.5, '#fffdf7');
  h.rect(ox + 17, y + 12, 2, 1, '#d97706'); // glasses bridge

  // Expressive eyes
  if (blink) {
    h.rect(ox + 12, y + 13, 4, 1, '#1e293b');
    h.rect(ox + 20, y + 13, 4, 1, '#1e293b');
  } else {
    h.rect(ox + 13, y + 12, 2, 3, '#0f172a');
    h.px(ox + 13, y + 12, '#ffffff');
    h.rect(ox + 21, y + 12, 2, 3, '#0f172a');
    h.px(ox + 21, y + 12, '#ffffff');
  }

  // Cute golden beak
  h.rect(ox + 17, y + 15, 2, 2, '#f59e0b');
  h.px(ox + 17, y + 15, '#fde68a');
  h.px(ox + 18, y + 17, '#b45309');

  // Soft warm cheek blush
  h.rect(ox + 10, y + 15, 2, 1, '#fda4af');
  h.rect(ox + 24, y + 15, 2, 1, '#fda4af');

  // Golden Magnifying Glass held in right wing
  const mgY = y + (frame % 8 >= 4 ? -1 : 0);
  h.line(ox + 28, mgY + 25, ox + 31, mgY + 28, '#92400e'); // handle
  h.ellipse(ox + 30.5, mgY + 20.5, 4.2, 4.2, '#d97706'); // rim
  h.ellipse(ox + 30.5, mgY + 20.5, 3, 3, '#bae6fd'); // lens glass
  h.px(ox + 29, mgY + 19, '#ffffff'); // lens glint
  h.px(ox + 30, mgY + 18.5, '#e0f2fe');
}

/**
 * Draws "น้องแพร" — Friendly HR Buddy (36x36 coordinate space)
 */
function drawPraewaHr(
  h: PixelDrawHelpers,
  ox: number,
  oy: number,
  frame: number
) {
  const bob = frame % 8 >= 4 ? 1 : 0;
  const blink = (frame + 8) % 24 === 23;
  const y = oy + bob;

  // Ground shadow
  h.ellipse(ox + 18, oy + 34, 9, 2, 'rgba(15, 23, 42, 0.15)');

  // Shoes
  h.rect(ox + 13, oy + 32, 3, 2, '#1e293b');
  h.rect(ox + 20, oy + 32, 3, 2, '#1e293b');

  // Back hair bob (warm espresso-chestnut)
  h.ellipse(ox + 18, y + 13.5, 10, 9.5, '#3b2314');
  h.ellipse(ox + 18, y + 13, 9, 8.5, '#593622');

  // Smart navy-blue HR blazer & cream blouse
  h.ellipse(ox + 18, y + 25.5, 8.5, 7, '#164675');
  h.ellipse(ox + 18, y + 25, 7.5, 6.2, '#2878c2');
  h.rect(ox + 15, y + 20, 6, 7, '#fffbeb'); // cream blouse
  h.rect(ox + 16, y + 22, 4, 1, '#f59e0b'); // gold ribbon bow
  h.px(ox + 17.5, y + 23, '#d97706');

  // Neck & warm skin face
  h.rect(ox + 16, y + 18, 4, 3, '#f6c8a8');
  h.ellipse(ox + 18, y + 13.5, 7.2, 6.8, '#fbd8be');
  h.ellipse(ox + 17, y + 12, 5, 4.5, '#fde4d0');

  // Hair bangs + cute golden hairpin
  h.ellipse(ox + 18, y + 8, 8, 3.8, '#593622');
  h.rect(ox + 11, y + 8, 3, 5, '#593622');
  h.rect(ox + 22, y + 8, 3, 5, '#593622');
  h.rect(ox + 14, y + 6, 7, 2, '#784b31'); // hair shine
  h.rect(ox + 22, y + 9, 3, 1.5, '#fbbf24'); // golden clip

  // Eyes & warm smile
  if (blink) {
    h.rect(ox + 14, y + 13.5, 2.5, 1, '#1e293b');
    h.rect(ox + 20, y + 13.5, 2.5, 1, '#1e293b');
  } else {
    h.rect(ox + 14, y + 12.5, 2, 2.5, '#1e293b');
    h.px(ox + 14, y + 12.5, '#ffffff');
    h.rect(ox + 20, y + 12.5, 2, 2.5, '#1e293b');
    h.px(ox + 20, y + 12.5, '#ffffff');
  }
  h.rect(ox + 12, y + 15, 2, 1, '#fda4af');
  h.rect(ox + 22, y + 15, 2, 1, '#fda4af');
  h.rect(ox + 16.5, y + 16, 3, 1, '#be6a5a'); // smile

  // Clipboard held in right hand with emerald checkmark
  h.rect(ox + 24, y + 21, 7, 9, '#92400e'); // wooden board
  h.rect(ox + 25, y + 22, 5, 7, '#ffffff'); // paper
  h.rect(ox + 26, y + 20.5, 3, 1.5, '#cbd5e1'); // metal clip
  h.line(ox + 26, y + 25, ox + 27, y + 26, '#16a34a'); // green check
  h.line(ox + 27, y + 26, ox + 29, y + 23.5, '#16a34a');
}

/**
 * Draws "น้องต้นกล้า" — Newly Appointed SAO Officer with Sprout Emblem (36x36)
 */
function drawTonklaNewcomer(
  h: PixelDrawHelpers,
  ox: number,
  oy: number,
  frame: number
) {
  const bob = frame % 8 >= 4 ? 1 : 0;
  const blink = (frame + 16) % 24 === 23;
  const y = oy + bob;

  // Ground shadow
  h.ellipse(ox + 18, oy + 34, 9, 2, 'rgba(15, 23, 42, 0.15)');

  // Shoes & trousers
  h.rect(ox + 13, oy + 32, 3, 2, '#1e293b');
  h.rect(ox + 20, oy + 32, 3, 2, '#1e293b');
  h.rect(ox + 13, y + 28, 10, 4, '#1e293b');

  // Crisp white shirt & royal blue tie
  h.ellipse(ox + 18, y + 24.5, 8, 6.2, '#e2e8f0');
  h.ellipse(ox + 18, y + 24, 7.2, 5.5, '#ffffff');
  h.rect(ox + 17, y + 20, 2, 7, '#2878c2'); // blue tie
  h.px(ox + 17, y + 20, '#60a5fa');

  // Little glowing green sprout pin on chest
  h.px(ox + 21, y + 23, '#15803d');
  h.px(ox + 20, y + 22, '#22c55e');
  h.px(ox + 22, y + 22, '#4ade80');

  // Head & neat dark hair
  h.rect(ox + 16, y + 18, 4, 2.5, '#f6c8a8');
  h.ellipse(ox + 18, y + 13.5, 7.2, 6.8, '#fbd8be');
  h.ellipse(ox + 17, y + 12, 5, 4.5, '#fde4d0');

  // Neat short hair with fresh sprout ahoge
  h.ellipse(ox + 18, y + 8.5, 8.2, 4.5, '#1e293b');
  h.rect(ox + 11, y + 8, 2.5, 4, '#1e293b');
  h.rect(ox + 22.5, y + 8, 2.5, 4, '#1e293b');
  h.rect(ox + 14, y + 6.5, 6, 1.8, '#334155');
  // Sprout leaf on top of head (iconic signature!)
  h.px(ox + 18, y + 4, '#16a34a');
  h.rect(ox + 16, y + 2.5, 2, 1.5, '#22c55e');
  h.rect(ox + 19, y + 2.5, 2, 1.5, '#4ade80');

  // Eyes & enthusiastic smile
  if (blink) {
    h.rect(ox + 14, y + 13.5, 2.5, 1, '#0f172a');
    h.rect(ox + 20, y + 13.5, 2.5, 1, '#0f172a');
  } else {
    h.rect(ox + 14, y + 12.5, 2, 2.5, '#0f172a');
    h.px(ox + 14, y + 12.5, '#ffffff');
    h.rect(ox + 20, y + 12.5, 2, 2.5, '#0f172a');
    h.px(ox + 20, y + 12.5, '#ffffff');
  }
  h.rect(ox + 12, y + 15, 2, 1, '#fda4af');
  h.rect(ox + 22, y + 15, 2, 1, '#fda4af');
  h.rect(ox + 16, y + 16, 4, 1, '#be6a5a');

  // Blue onboarding folder in left hand
  h.rect(ox + 6, y + 22, 6, 7, '#194f82');
  h.rect(ox + 7, y + 23, 4, 5, '#3898ec');
  h.rect(ox + 8, y + 24, 2, 1, '#fef08a');
}

export const PixelCharacter: React.FC<{
  character: CharacterId;
  size?: number;
  className?: string;
  label?: string;
}> = ({ character, size = 72, className = '', label }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frame = 0;
    let rafId = 0;
    let lastTick = 0;

    const render = (time: number) => {
      if (!lastTick || time - lastTick >= 180) {
        lastTick = time;
        ctx.clearRect(0, 0, 36, 36);
        const helpers = createHelpers(ctx);
        if (character === 'phum') drawPhumOwl(helpers, 0, 0, frame);
        else if (character === 'praewa') drawPraewaHr(helpers, 0, 0, frame);
        else drawTonklaNewcomer(helpers, 0, 0, frame);
        if (!prefersReduced) frame++;
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(0);
    return () => cancelAnimationFrame(rafId);
  }, [character]);

  return (
    <canvas
      ref={canvasRef}
      width={36}
      height={36}
      aria-label={label || character}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
      }}
      className={`shrink-0 ${className}`}
    />
  );
};

/**
 * Wide 220x86 Procedural Pixel-Art Storytelling Hero Diorama
 * Morning sunrise over SAO Headquarters with animated clouds, swaying trees,
 * Thai flag, and our 3 original SAO Friends characters welcoming the newcomer!
 */
export const PixelHeroDiorama: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 220;
    const H = 86;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frame = 0;
    let rafId = 0;
    let lastTick = 0;

    const drawScene = (f: number) => {
      const h = createHelpers(ctx);

      // 1. Morning Sky Banded Gradient with Subtle Bayer Dithering
      const skyBands = [
        { y: 0, h: 14, c: '#2169ab' },
        { y: 14, h: 14, c: '#3584cc' },
        { y: 28, h: 13, c: '#6cb0e8' },
        { y: 41, h: 12, c: '#b8dcf7' },
        { y: 53, h: 11, c: '#fef3d6' },
      ];
      skyBands.forEach((b) => h.rect(0, b.y, W, b.h, b.c));

      // Bayer-style ordered pixel dither on band seams
      for (let x = 0; x < W; x += 2) {
        h.px(x, 14, '#2169ab');
        h.px(x + 1, 28, '#3584cc');
        h.px(x, 41, '#6cb0e8');
        h.px(x + 1, 53, '#b8dcf7');
      }

      // Warm morning sun + soft pixel halo
      h.ellipse(186, 20, 12, 12, 'rgba(254, 243, 199, 0.28)');
      h.ellipse(186, 20, 8, 8, '#fde68a');
      h.ellipse(186, 20, 5.5, 5.5, '#fffbeb');

      // Drifting Pixel Clouds
      const c1 = (18 + Math.floor(f * 0.4)) % (W + 40) - 20;
      const c2 = (128 + Math.floor(f * 0.25)) % (W + 40) - 20;
      [
        { x: c1, y: 14, s: 1 },
        { x: c2, y: 22, s: 0.85 },
      ].forEach((cl) => {
        h.ellipse(cl.x, cl.y, 12 * cl.s, 4 * cl.s, '#ffffff');
        h.ellipse(cl.x + 8 * cl.s, cl.y - 2, 8 * cl.s, 4.5 * cl.s, '#ffffff');
        h.ellipse(cl.x - 7 * cl.s, cl.y + 1, 7 * cl.s, 3 * cl.s, '#e2effc');
      });

      // Distant city silhouette
      h.rect(6, 42, 18, 22, '#9ec5e6');
      h.rect(28, 36, 14, 28, '#8ab7df');
      h.rect(170, 38, 16, 26, '#9ec5e6');
      h.rect(192, 44, 20, 20, '#8ab7df');

      // 2. Iconic Modern SAO Headquarters Building (center-left)
      const bx = 56;
      const by = 18;
      // Main tower structure
      h.rect(bx, by, 68, 46, '#164675');
      h.rect(bx + 2, by + 2, 64, 42, '#2878c2');
      // Architectural sunlit right facet
      h.rect(bx + 54, by + 2, 12, 42, '#1f63a3');
      // Roof crown & golden trim
      h.rect(bx - 2, by - 3, 72, 4, '#0f2f52');
      h.rect(bx + 4, by - 5, 60, 2, '#fbbf24'); // golden architectural accent
      h.rect(bx + 22, by - 8, 24, 3, '#194f82');

      // Glass window grid with subtle sunlit reflections
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 8; col++) {
          const wx = bx + 6 + col * 7;
          const wy = by + 6 + row * 6;
          const lit = (row + col) % 4 === 0;
          h.rect(wx, wy, 5, 4, lit ? '#fef3c7' : '#bae6fd');
          h.px(wx, wy, '#ffffff');
        }
      }

      // Entrance glass atrium
      h.rect(bx + 23, by + 35, 22, 11, '#0c2640');
      h.rect(bx + 25, by + 37, 8, 9, '#7dd3fc');
      h.rect(bx + 35, by + 37, 8, 9, '#7dd3fc');
      h.rect(bx + 21, by + 33, 26, 2, '#fbbf24'); // entrance canopy gold trim

      // Flagpole with waving Thai Tricolor pixel flag
      h.rect(134, 26, 1, 38, '#cbd5e1');
      h.px(134, 25, '#fbbf24');
      const wave = f % 4 >= 2 ? 1 : 0;
      const fx = 135;
      const fy = 27;
      h.rect(fx, fy, 11, 1, '#dc2626');
      h.rect(fx, fy + 1, 11, 1, '#ffffff');
      h.rect(fx, fy + 2 + (wave ? 0 : 0), 11, 2, '#1d4ed8');
      h.rect(fx, fy + 4, 11, 1, '#ffffff');
      h.rect(fx, fy + 5, 11, 1, '#dc2626');
      if (wave) {
        h.px(fx + 10, fy, '#b91c1c');
        h.px(fx + 10, fy + 2, '#1e3a8a');
      }

      // 3. Courtyard Ground, Lawn & Pathway
      h.rect(0, 62, W, 24, '#38995a'); // lawn base
      h.rect(0, 62, W, 3, '#4ade80'); // sunlit grass top edge
      // Warm paved stone plaza
      h.rect(0, 68, W, 18, '#e2e8f0');
      h.rect(0, 68, W, 2, '#f8fafc');
      for (let x = 0; x < W; x += 12) {
        h.rect(x, 73, 1, 13, '#cbd5e1');
        h.rect(x + 6, 79, 1, 7, '#cbd5e1');
      }

      // Lush Pixel Trees (left and right framing)
      const drawTree = (tx: number, ty: number) => {
        const sway = f % 10 >= 5 ? 1 : 0;
        h.rect(tx - 2, ty + 6, 4, 12, '#784b31');
        h.rect(tx - 1, ty + 6, 1, 12, '#9a6539');
        h.ellipse(tx + sway * 0.5, ty, 11, 9, '#15803d');
        h.ellipse(tx - 2 + sway * 0.5, ty - 2, 8, 6.5, '#22c55e');
        h.ellipse(tx - 4 + sway * 0.5, ty - 4, 4.5, 3.5, '#86efac');
      };
      drawTree(22, 48);
      drawTree(42, 52);
      drawTree(198, 49);

      // Cute pixel flower bushes along lawn
      [10, 34, 152, 180, 210].forEach((fxPos, idx) => {
        h.ellipse(fxPos, 64, 6, 3, '#16a34a');
        h.px(fxPos - 2, 63, idx % 2 === 0 ? '#fde047' : '#fda4af');
        h.px(fxPos + 2, 62, '#ffffff');
      });

      // 4. Our 3 Original SAO Friends Characters in the Courtyard!
      drawPraewaHr(h, 118, 46, f);
      drawPhumOwl(h, 148, 47, f);
      drawTonklaNewcomer(h, 74, 47, f + 2);

      // Subtle floating warm sunlight motes
      const sparkleY1 = 30 + Math.round(Math.sin(f * 0.5) * 3);
      const sparkleY2 = 42 + Math.round(Math.cos(f * 0.4) * 3);
      h.px(108, sparkleY1, '#fef08a');
      h.px(164, sparkleY2, '#ffffff');
      h.px(60, sparkleY2 - 4, '#fef08a');
    };

    const loop = (time: number) => {
      if (!lastTick || time - lastTick >= 220) {
        lastTick = time;
        ctx.clearRect(0, 0, W, H);
        drawScene(frame);
        if (!prefersReduced) frame++;
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    loop(0);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={220}
      height={86}
      aria-label="ภาพประกอบพิกเซลสำนักงานการตรวจเงินแผ่นดินพร้อมพี่ภูมิ น้องแพร และน้องต้นกล้า"
      style={{ imageRendering: 'pixelated' }}
      className={`w-full h-auto block ${className}`}
    />
  );
};

/**
 * 24x24 Procedural Pixel Medal / Achievement Badge
 */
export const PixelBadgeArt: React.FC<{
  badgeKey: BadgeDefinition['pixelArtKey'];
  unlocked: boolean;
  size?: number;
}> = ({ badgeKey, unlocked, size = 44 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 24, 24);
    const h = createHelpers(ctx);

    const outer = unlocked ? '#b45309' : '#94a3b8';
    const mid = unlocked ? '#f59e0b' : '#cbd5e1';
    const hi = unlocked ? '#fde68a' : '#e2e8f0';
    const inner = unlocked ? '#fffbeb' : '#f1f5f9';
    const accent = unlocked ? '#194f82' : '#64748b';

    // Ribbon tails at bottom
    h.rect(7, 18, 4, 5, unlocked ? '#2878c2' : '#94a3b8');
    h.rect(13, 18, 4, 5, unlocked ? '#194f82' : '#94a3b8');

    // Circular metallic medal body
    h.ellipse(12, 11, 9.2, 9.2, outer);
    h.ellipse(12, 11, 8, 8, mid);
    h.ellipse(10.5, 9.5, 5.5, 5.5, hi);
    h.ellipse(12, 11, 5.6, 5.6, inner);

    // Distinct central pixel icon per badge
    if (badgeKey === 'docs') {
      h.rect(9, 8, 6, 7, accent);
      h.rect(10, 9, 4, 5, '#ffffff');
      h.line(10, 11, 11, 12, unlocked ? '#16a34a' : '#64748b');
      h.line(11, 12, 13, 10, unlocked ? '#16a34a' : '#64748b');
    } else if (badgeKey === 'stage1') {
      // Sprout / First step
      h.rect(11, 11, 2, 4, unlocked ? '#15803d' : '#64748b');
      h.rect(9, 9, 2, 2, unlocked ? '#22c55e' : '#64748b');
      h.rect(13, 8, 2, 2, unlocked ? '#4ade80' : '#64748b');
    } else if (badgeKey === 'stage2') {
      // Monitor / Digital
      h.rect(8, 8, 8, 5, accent);
      h.rect(9, 9, 6, 3, unlocked ? '#7dd3fc' : '#cbd5e1');
      h.rect(11, 13, 2, 2, accent);
      h.rect(9, 15, 6, 1, accent);
    } else if (badgeKey === 'stage3') {
      // Shield / Welfare
      h.rect(9, 8, 6, 4, unlocked ? '#2878c2' : '#64748b');
      h.rect(10, 12, 4, 2, unlocked ? '#2878c2' : '#64748b');
      h.rect(11, 14, 2, 1, unlocked ? '#2878c2' : '#64748b');
      h.rect(11, 9, 2, 3, '#ffffff');
      h.rect(10, 10, 4, 1, '#ffffff');
    } else if (badgeKey === 'stage4') {
      // Golden Scales of Integrity
      h.rect(11, 7, 2, 8, accent);
      h.rect(8, 9, 8, 1, accent);
      h.rect(7, 11, 3, 2, unlocked ? '#d97706' : '#64748b');
      h.rect(14, 11, 3, 2, unlocked ? '#d97706' : '#64748b');
      h.rect(9, 15, 6, 1, accent);
    } else if (badgeKey === 'media') {
      // Play triangle
      h.rect(10, 8, 1, 6, accent);
      h.rect(11, 9, 1, 4, accent);
      h.rect(12, 10, 2, 2, accent);
    } else if (badgeKey === 'minigame') {
      // Gamepad / Star controller
      h.rect(8, 9, 8, 5, accent);
      h.px(10, 11, '#ffffff');
      h.px(13, 10, '#fde047');
      h.px(14, 12, '#4ade80');
    } else {
      // Graduate cap
      h.rect(8, 10, 8, 2, accent);
      h.rect(10, 8, 4, 2, accent);
      h.rect(10, 12, 4, 2, unlocked ? '#2878c2' : '#64748b');
      h.rect(15, 11, 1, 3, unlocked ? '#f59e0b' : '#64748b');
    }
  }, [badgeKey, unlocked]);

  return (
    <canvas
      ref={canvasRef}
      width={24}
      height={24}
      aria-hidden="true"
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className="shrink-0"
    />
  );
};

/**
 * 120x44 Procedural Pixel-Art Chapter Illustration for Quest Stages 1-4
 */
export const PixelChapterBanner: React.FC<{ stageNumber: number }> = ({ stageNumber }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 120, 44);
    const h = createHelpers(ctx);

    if (stageNumber === 1) {
      // Sunlit office desk, 180-day calendar & warm coffee
      h.rect(0, 0, 120, 30, '#dbeafa');
      h.rect(0, 30, 120, 14, '#cbd5e1');
      // Window with sunlight
      h.rect(8, 4, 26, 20, '#ffffff');
      h.rect(10, 6, 22, 16, '#93c5fd');
      h.rect(20, 6, 2, 16, '#ffffff');
      h.rect(10, 13, 22, 2, '#ffffff');
      // Wooden desk
      h.rect(14, 28, 92, 12, '#9a6539');
      h.rect(14, 28, 92, 2, '#c99361');
      // Calendar showing "180"
      h.rect(46, 12, 24, 18, '#ffffff');
      h.rect(46, 12, 24, 5, '#2878c2');
      h.rect(50, 20, 16, 2, '#94a3b8');
      h.rect(50, 24, 12, 2, '#f59e0b');
      // Steaming cup
      h.rect(82, 21, 8, 7, '#f8fafc');
      h.rect(90, 23, 2, 3, '#f8fafc');
      h.px(84, 18, '#ffffff');
      h.px(87, 17, '#ffffff');
      drawTonklaNewcomer(h, 82, 7, 0);
    } else if (stageNumber === 2) {
      // Modern Digital Workstation: DPIS 6 / e-Office / Padlock
      h.rect(0, 0, 120, 44, '#0f2440');
      h.rect(0, 32, 120, 12, '#1e3a5f');
      // Dual Monitors
      h.rect(14, 8, 36, 22, '#334155');
      h.rect(16, 10, 32, 17, '#194f82');
      h.rect(19, 13, 12, 3, '#38bdf8');
      h.rect(19, 18, 22, 2, '#e2e8f0');
      h.rect(19, 22, 16, 2, '#fbbf24');
      h.rect(29, 30, 6, 4, '#64748b');

      h.rect(56, 11, 28, 19, '#334155');
      h.rect(58, 13, 24, 14, '#0c4a6e');
      h.rect(66, 16, 8, 7, '#fbbf24'); // security lock
      h.rect(68, 14, 4, 2, '#fde68a');
      h.rect(67, 30, 6, 4, '#64748b');
      drawPraewaHr(h, 82, 7, 0);
    } else if (stageNumber === 3) {
      // Family home & medical/welfare shield
      h.rect(0, 0, 120, 32, '#e0f2fe');
      h.rect(0, 32, 120, 12, '#4ade80');
      // Cozy home
      h.rect(16, 18, 32, 18, '#fffbeb');
      h.line(13, 18, 32, 7, '#2878c2');
      h.line(51, 18, 32, 7, '#2878c2');
      for (let ry = 8; ry <= 18; ry++) {
        const span = Math.round(((ry - 7) / 11) * 19);
        h.rect(32 - span, ry, span * 2, 1, '#2878c2');
      }
      h.rect(28, 26, 8, 10, '#9a6539');
      h.rect(19, 22, 6, 6, '#bae6fd');
      // Welfare shield & gold coin
      h.ellipse(66, 20, 9, 9, '#fbbf24');
      h.ellipse(66, 20, 6.5, 6.5, '#fef3c7');
      h.rect(65, 16, 2, 8, '#16a34a');
      h.rect(62, 19, 8, 2, '#16a34a');
      drawPraewaHr(h, 82, 7, 4);
    } else {
      // Golden Scales of Integrity under royal starry sky
      h.rect(0, 0, 120, 44, '#0d2138');
      h.rect(0, 35, 120, 9, '#164675');
      // Twinkling stars
      [
        [14, 8],
        [32, 14],
        [54, 7],
        [76, 12],
        [106, 9],
      ].forEach(([sx, sy]) => h.px(sx, sy, '#fde68a'));
      // Golden Scales of Justice
      h.rect(38, 10, 3, 24, '#f59e0b');
      h.rect(24, 14, 31, 2, '#fbbf24');
      h.rect(20, 22, 11, 3, '#fde68a');
      h.rect(48, 22, 11, 3, '#fde68a');
      h.line(25, 16, 22, 22, '#cbd5e1');
      h.line(25, 16, 28, 22, '#cbd5e1');
      h.line(53, 16, 50, 22, '#cbd5e1');
      h.line(53, 16, 56, 22, '#cbd5e1');
      h.rect(32, 34, 15, 3, '#d97706');
      drawPhumOwl(h, 78, 7, 0);
    }
  }, [stageNumber]);

  return (
    <canvas
      ref={canvasRef}
      width={120}
      height={44}
      aria-hidden="true"
      style={{ imageRendering: 'pixelated' }}
      className="w-full h-auto rounded-xl block"
    />
  );
};

/**
 * Storytelling Dialogue Card featuring one of our procedural pixel characters
 */
export const StoryDialogueBar: React.FC<{
  character: CharacterId;
  speakerName: string;
  speakerRole: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ character, speakerName, speakerRole, message, actionLabel, onAction }) => {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex items-center gap-4">
      <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-[#eff6fc] border border-[#2878c2]/15 flex items-center justify-center shrink-0">
        <PixelCharacter character={character} size={60} label={speakerName} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-xs">
          <span className="font-semibold text-[#194f82]">{speakerName}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="text-slate-500">{speakerRole}</span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed mt-1">{message}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="hidden sm:inline-flex min-h-[42px] px-4 py-2 rounded-xl bg-[#eff6fc] hover:bg-[#dbeafa] text-[#194f82] text-xs font-semibold whitespace-nowrap shrink-0 items-center transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
