// Authentic 32-bit pixel-art sprite generator rendered onto crisp offscreen canvases
// Produces cached pixelated data URLs for all 12 crops (across 4 growth stages) and 4 growth tonics

const spriteCache = new Map<string, string>();

interface PixelPainter {
  w: number;
  h: number;
  px: (x: number, y: number, color: string) => void;
  rect: (x: number, y: number, w: number, h: number, color: string) => void;
  ellipse: (cx: number, cy: number, rx: number, ry: number, color: string) => void;
  line: (x0: number, y0: number, x1: number, y1: number, color: string) => void;
  outline: (outlineColor: string) => void;
  toDataURL: () => string;
}

function createPainter(w: number, h: number): PixelPainter {
  const grid: (string | null)[][] = Array.from({ length: h }, () =>
    Array.from({ length: w }, () => null)
  );

  const px = (x: number, y: number, color: string) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
      grid[iy][ix] = color;
    }
  };

  const rect = (x: number, y: number, rw: number, rh: number, color: string) => {
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        px(x + dx, y + dy, color);
      }
    }
  };

  const ellipse = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) {
          px(x, y, color);
        }
      }
    }
  };

  const line = (x0: number, y0: number, x1: number, y1: number, color: string) => {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      px(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  };

  // Classic 32-bit dark-tinted outline pass (non-intrusive 4-neighbor contour)
  const outline = (outlineColor: string) => {
    const toOutline: [number, number][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y][x] !== null) continue;
        const hasNeighbor =
          (y > 0 && grid[y - 1][x] !== null) ||
          (y < h - 1 && grid[y + 1][x] !== null) ||
          (x > 0 && grid[y][x - 1] !== null) ||
          (x < w - 1 && grid[y][x + 1] !== null);
        if (hasNeighbor) toOutline.push([x, y]);
      }
    }
    for (const [x, y] of toOutline) {
      grid[y][x] = outlineColor;
    }
  };

  const toDataURL = () => {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    return canvas.toDataURL('image/png');
  };

  return { w, h, px, rect, ellipse, line, outline, toDataURL };
}

function drawGroundShadow(p: PixelPainter, cx: number, cy: number, rx: number, ry: number) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1.0) {
        // Subtle 32-bit checkerboard dither at shadow edge
        if (nx * nx + ny * ny > 0.72 && (x + y) % 2 === 0) continue;
        p.px(x, y, 'rgba(32, 18, 12, 0.36)');
      }
    }
  }
}

function drawSeedStage(p: PixelPainter) {
  drawGroundShadow(p, 16, 26, 9, 3.4);
  // Freshly mounded dark soil bed with crisp golden seeds and tiny wooden seed marker
  p.ellipse(16, 24, 8, 3.4, '#59331d');
  p.ellipse(16, 23, 6.5, 2.4, '#8a5534');
  // Little wooden garden stake so freshly planted beds stand out immediately
  p.rect(20, 14, 2, 10, '#a66e40');
  p.rect(17, 11, 8, 5, '#f5e4bc');
  p.rect(18, 12, 6, 3, '#fff7de');
  p.rect(19, 13, 4, 1, '#5d9c44');
  // Bright plump seeds with specular highlights
  p.rect(10, 21, 3, 2, '#f5d27a');
  p.px(10, 21, '#fff6cc');
  p.rect(14, 22, 3, 2, '#e8bc5c');
  p.px(14, 22, '#fff6cc');
  p.rect(17, 20, 3, 2, '#f5d27a');
  p.px(17, 20, '#fff6cc');
  p.outline('#24160e');
}

function drawSproutStage(p: PixelPainter) {
  drawGroundShadow(p, 16, 26, 7, 2.8);
  // Stem + two crisp 32-bit shaded cotyledon leaves
  p.line(16, 25, 16, 17, '#346c31');
  p.px(15, 21, '#4d9442');
  // Left leaf
  p.ellipse(12, 16, 4.2, 2.4, '#4c9942');
  p.ellipse(11, 15, 2.8, 1.4, '#88d65f');
  p.px(10, 15, '#c2f08a');
  // Right leaf
  p.ellipse(20, 15, 4.2, 2.4, '#3e843a');
  p.ellipse(20, 14, 2.6, 1.3, '#72c453');
  p.px(21, 14, '#b2e87a');
  p.outline('#1f2a1d');
}

function drawWitheredStage(p: PixelPainter) {
  drawGroundShadow(p, 16, 26, 9.5, 3.2);
  // Dry dusty soil mound & fallen brittle twigs
  p.ellipse(16, 25, 8.5, 2.8, '#543c2c');
  p.ellipse(16, 24, 6.8, 1.9, '#735742');
  p.line(8, 25, 12, 24, '#8f7254');
  p.line(20, 24, 24, 26, '#8f7254');

  // Bent, drooping main withered stalk
  p.line(16, 24, 15, 18, '#6e5038');
  p.line(15, 18, 18, 13, '#5c412d');
  p.line(18, 13, 22, 15, '#5c412d');
  p.line(22, 15, 23, 19, '#4a3322');

  // Secondary drooping dry stem leaning left
  p.line(15, 22, 11, 16, '#6e5038');
  p.line(11, 16, 8, 19, '#543b28');
  p.line(8, 19, 7, 22, '#4a3322');

  // Shriveled, curled brown & ochre dead leaves
  p.ellipse(22, 20, 3.4, 2.1, '#856542');
  p.ellipse(22, 19, 2.1, 1.1, '#a6845c');
  p.px(21, 19, '#c4a47a');

  p.ellipse(8, 21, 3.2, 1.9, '#785a3a');
  p.ellipse(8, 20, 1.9, 1.0, '#9c7b54');

  p.ellipse(14, 14, 2.8, 1.7, '#7a5c3c');
  p.px(13, 13, '#ad8c63');

  // Fallen crispy dried leaves on soil
  p.rect(12, 24, 3, 2, '#9c7a52');
  p.rect(18, 25, 3, 2, '#856440');
  p.px(19, 25, '#b59369');

  p.outline('#261812');
}

function drawLeafCluster(
  p: PixelPainter,
  cx: number,
  cy: number,
  r: number,
  dark = '#275933',
  mid = '#458e44',
  light = '#7cc957',
  hi = '#b6eb7c'
) {
  p.ellipse(cx, cy + 1, r, r * 0.78, dark);
  p.ellipse(cx, cy, r * 0.9, r * 0.68, mid);
  p.ellipse(cx - r * 0.25, cy - r * 0.22, r * 0.55, r * 0.42, light);
  p.px(cx - r * 0.35, cy - r * 0.3, hi);
}

const LARGE_CROP_IDS = new Set([
  'pumpkin', 'watermelon', 'appletree', 'citrustree', 'cherrytree',
  'cantaloupe', 'honeydew', 'peachtree', 'peartree', 'lemontree',
  'avocadotree', 'mangotree', 'coconuttree', 'coffeetree', 'cacaotree',
]);

const WIDE_CROP_IDS = new Set([
  'greenbean', 'corn', 'sunflower', 'grapevine', 'vanilla', 'pineapple',
  'cucumber', 'zucchini', 'peas', 'asparagus', 'celery', 'rhubarb',
  'blackberry', 'raspberry', 'kiwi', 'dragonfruit',
]);

function drawPlantMature(seedId: string, stage: 'growing' | 'mature'): string {
  const isLarge = LARGE_CROP_IDS.has(seedId);
  const isWide = WIDE_CROP_IDS.has(seedId);

  const w = isLarge ? 48 : isWide ? 44 : 32;
  const h = isLarge ? 48 : isWide ? 40 : 32;
  const p = createPainter(w, h);
  const cx = Math.floor(w / 2);
  const by = h - 6;

  if (stage === 'growing') {
    // Lush mid-growth bushy foliage with budding color tips
    drawGroundShadow(p, cx, by, isLarge ? 16 : isWide ? 14 : 9, isLarge ? 6 : 4);
    drawLeafCluster(p, cx - 5, by - 6, isLarge ? 8 : 5);
    drawLeafCluster(p, cx + 5, by - 5, isLarge ? 8 : 5);
    drawLeafCluster(p, cx, by - 10, isLarge ? 9 : 6);
    if (isWide) {
      // Wooden stakes appearing for trellis crops
      p.rect(cx - 10, by - 18, 2, 16, '#8b5e38');
      p.rect(cx + 8, by - 18, 2, 16, '#6e4526');
      p.line(cx - 10, by - 14, cx + 9, by - 14, '#a67449');
    }
    // Small colorful bud hints
    const budColors: Record<string, string> = {
      radish: '#e65b67',
      carrot: '#f08c32',
      strawberry: '#f45c6c',
      tomato: '#ed473b',
      lavender: '#9f8fe0',
      saffron: '#e8b63a',
      blueberry: '#5b82f2',
      potato: '#d4ab6a',
      onion: '#d99e52',
      garlic: '#ede5d5',
      chili: '#f03e2e',
      broccoli: '#4ec25e',
      eggplant: '#8a4fb5',
      ginger: '#e0b05e',
      mint: '#66e6a8',
      tulip: '#ff70a6',
      rose: '#e62e4d',
      greenbean: '#82d665',
      corn: '#f2c849',
      sunflower: '#ffcf38',
      grapevine: '#8d64b8',
      vanilla: '#f7efd6',
      pineapple: '#f5b82e',
      cucumber: '#58c967',
      zucchini: '#3fa357',
      peas: '#7be06c',
      asparagus: '#6cc45c',
      celery: '#9ee070',
      rhubarb: '#de4967',
      blackberry: '#5d4799',
      raspberry: '#f2467c',
      kiwi: '#9ec44d',
      dragonfruit: '#ff4294',
      pumpkin: '#f08632',
      watermelon: '#4ea864',
      appletree: '#e3423b',
      citrustree: '#f5b32e',
      cherrytree: '#ff8fb8',
      cantaloupe: '#ebb063',
      honeydew: '#aef086',
      peachtree: '#ffa878',
      peartree: '#c9de54',
      lemontree: '#ffe442',
      avocadotree: '#6ca84d',
      mangotree: '#ffa036',
      coconuttree: '#ad7a4b',
      coffeetree: '#d94538',
      cacaotree: '#d4862e',
    };
    const bud = budColors[seedId] || '#f2c849';
    p.rect(cx - 2, by - 12, 2, 2, bud);
    p.rect(cx + 3, by - 9, 2, 2, bud);
    p.outline('#1e241b');
    return p.toDataURL();
  }

  // MATURE 32-BIT PIXEL ART SPRITES
  switch (seedId) {
    case 'radish': {
      drawGroundShadow(p, 16, 26, 8, 3.2);
      // Leafy crown
      drawLeafCluster(p, 11, 11, 4.2);
      drawLeafCluster(p, 21, 11, 4.2);
      drawLeafCluster(p, 16, 9, 4.8);
      // Plump ruby bulb with 4-shade ramp + white tip
      p.ellipse(16, 19, 6.2, 6.2, '#7d1b2c');
      p.ellipse(15.5, 18.5, 5.4, 5.4, '#c42e43');
      p.ellipse(14.5, 17, 3.6, 3.8, '#e85865');
      p.px(13, 15, '#ffadb0');
      p.px(14, 15, '#ffadb0');
      // Cream tapered root bottom
      p.ellipse(16, 23.5, 3.8, 2.3, '#f2e4d3');
      p.rect(15, 25, 2, 2, '#d9c2aa');
      p.outline('#2a161a');
      break;
    }

    case 'carrot': {
      drawGroundShadow(p, 16, 27, 7.5, 3);
      // Feathery fronds
      p.line(16, 13, 10, 6, '#39803a');
      p.line(16, 13, 16, 4, '#54ad49');
      p.line(16, 13, 22, 6, '#39803a');
      drawLeafCluster(p, 11, 8, 3.5);
      drawLeafCluster(p, 21, 8, 3.5);
      drawLeafCluster(p, 16, 7, 4);
      // Orange taproot
      for (let i = 0; i < 13; i++) {
        const halfW = Math.max(1, Math.round(5.2 - i * 0.36));
        const y = 13 + i;
        p.rect(16 - halfW, y, halfW * 2, 1, '#c95516');
        p.rect(16 - halfW, y, Math.max(1, Math.floor(halfW * 1.35)), 1, '#ee7d24');
        if (halfW >= 3) p.px(16 - halfW + 1, y, '#ffb04f');
        if (i % 3 === 1 && halfW >= 2) p.rect(15, y, 3, 1, '#9e3c0e');
      }
      p.outline('#2c1912');
      break;
    }

    case 'strawberry': {
      drawGroundShadow(p, 16, 26, 9, 3.5);
      // Lush bush behind
      drawLeafCluster(p, 10, 16, 5);
      drawLeafCluster(p, 22, 16, 5);
      drawLeafCluster(p, 16, 13, 6);
      // Three ripe glossy berries
      const berries = [
        [11, 21],
        [21, 21],
        [16, 19],
      ];
      for (const [bx, byp] of berries) {
        p.ellipse(bx, byp, 3.8, 4.2, '#8c192b');
        p.ellipse(bx - 0.5, byp - 0.5, 3, 3.4, '#db3248');
        p.px(bx - 1, byp - 2, '#ff8f99');
        p.px(bx - 1, byp, '#ffe794');
        p.px(bx + 1, byp + 1, '#ffe794');
        p.px(bx, byp + 2, '#ffe794');
        // Little green cap
        p.rect(bx - 2, byp - 4, 5, 1, '#4ea346');
      }
      // Tiny white meadow blossom
      p.rect(15, 11, 3, 3, '#fffdf4');
      p.px(16, 12, '#f5c238');
      p.outline('#24181a');
      break;
    }

    case 'lavender': {
      drawGroundShadow(p, 16, 27, 8, 3);
      // Sage foliage base
      drawLeafCluster(p, 12, 22, 4.5, '#30574a', '#4d826c', '#77b093', '#a6d9bd');
      drawLeafCluster(p, 20, 22, 4.5, '#30574a', '#4d826c', '#77b093', '#a6d9bd');
      // 5 tall aromatic spikes
      const spikes = [
        [9, 10],
        [13, 7],
        [16, 5],
        [20, 7],
        [23, 11],
      ];
      for (const [sx, sy] of spikes) {
        p.line(sx, 23, sx, sy + 2, '#4c7c60');
        for (let k = 0; k < 9; k += 2) {
          p.rect(sx - 1, sy + k, 3, 2, '#5a4696');
          p.px(sx - 1, sy + k, '#9e8be0');
          p.px(sx, sy + k, '#c8b8ff');
        }
      }
      p.outline('#221c33');
      break;
    }

    case 'saffron': {
      drawGroundShadow(p, 16, 26, 8, 3);
      p.line(16, 25, 16, 17, '#3b7c3e');
      p.line(16, 23, 9, 18, '#55a34e');
      p.line(16, 23, 23, 18, '#55a34e');
      // Purple crocus chalice
      p.ellipse(11, 14, 4, 5.5, '#6d449e');
      p.ellipse(21, 14, 4, 5.5, '#6d449e');
      p.ellipse(16, 13, 4.5, 6.2, '#8e5ec4');
      p.ellipse(15, 11, 2.8, 4, '#be96eb');
      // Glowing crimson-gold saffron threads
      p.line(16, 14, 12, 7, '#de3e1f');
      p.line(16, 14, 16, 5, '#eb4c23');
      p.line(16, 14, 20, 7, '#de3e1f');
      p.rect(11, 6, 2, 2, '#ffd347');
      p.rect(15, 4, 2, 2, '#ffe478');
      p.rect(19, 6, 2, 2, '#ffd347');
      p.outline('#24172e');
      break;
    }

    case 'greenbean': {
      drawGroundShadow(p, cx, by, 15, 5);
      // Isometric angled timber trellis
      p.rect(9, 10, 3, 24, '#6e4526');
      p.rect(10, 10, 1, 24, '#a67449');
      p.rect(32, 10, 3, 24, '#5e391e');
      p.rect(33, 10, 1, 24, '#94643c');
      p.rect(8, 12, 28, 2, '#a67449');
      p.rect(8, 21, 28, 2, '#8b5e38');
      // Climbing vine canopies
      drawLeafCluster(p, 13, 13, 5.5);
      drawLeafCluster(p, 22, 11, 6.2);
      drawLeafCluster(p, 31, 13, 5.5);
      drawLeafCluster(p, 17, 20, 5);
      drawLeafCluster(p, 27, 20, 5);
      // Crisp hanging bean pods
      for (const bx of [12, 18, 24, 30]) {
        p.rect(bx, 18, 2, 9, '#39803b');
        p.rect(bx, 18, 1, 8, '#7fd660');
        p.px(bx, 19, '#c7f598');
      }
      p.outline('#1c261a');
      break;
    }

    case 'corn': {
      drawGroundShadow(p, cx, by, 15, 5);
      const stalks = [12, 22, 32];
      for (const sx of stalks) {
        // Tall green stalk + waving leaves
        p.rect(sx - 1, 8, 3, 25, '#3b7d39');
        p.rect(sx - 1, 8, 1, 25, '#66b550');
        p.line(sx, 22, sx - 6, 17, '#4fa145');
        p.line(sx, 24, sx + 6, 18, '#387a37');
        // Golden tassel crown
        p.rect(sx - 2, 5, 5, 3, '#d99826');
        p.px(sx, 4, '#ffe173');
        // Plump golden corn ear with pixel kernels
        p.ellipse(sx + 2, 18, 3.2, 5.5, '#d68c15');
        p.ellipse(sx + 1.5, 17.5, 2.4, 4.6, '#f5c231');
        p.px(sx + 1, 15, '#fff099');
        p.px(sx + 1, 18, '#fff099');
        p.px(sx + 2, 20, '#b56e0c');
      }
      p.outline('#222618');
      break;
    }

    case 'grapevine': {
      drawGroundShadow(p, cx, by, 16, 5);
      // Vineyard arbor posts & overhead beam
      p.rect(8, 11, 3, 23, '#6b4226');
      p.rect(33, 11, 3, 23, '#57341d');
      p.rect(6, 10, 32, 3, '#96633c');
      // Lush canopy on top
      drawLeafCluster(p, 12, 10, 6);
      drawLeafCluster(p, 22, 8, 7);
      drawLeafCluster(p, 32, 10, 6);
      // Heavy shaded grape clusters hanging below
      const clusters = [13, 22, 31];
      for (const gx of clusters) {
        const dots = [
          [gx - 2, 16],
          [gx + 1, 16],
          [gx - 1, 19],
          [gx + 2, 19],
          [gx, 22],
          [gx, 25],
        ];
        for (const [dx, dy] of dots) {
          p.ellipse(dx, dy, 2.3, 2.3, '#4c266b');
          p.ellipse(dx - 0.5, dy - 0.5, 1.5, 1.5, '#7e48a8');
          p.px(dx - 1, dy - 1, '#cfa6f2');
        }
      }
      p.outline('#201829');
      break;
    }

    case 'vanilla': {
      drawGroundShadow(p, cx, by, 15, 5);
      p.rect(9, 10, 3, 24, '#6e472b');
      p.rect(32, 10, 3, 24, '#593720');
      p.rect(8, 11, 28, 2, '#996a44');
      drawLeafCluster(p, 13, 12, 5.5);
      drawLeafCluster(p, 31, 12, 5.5);
      drawLeafCluster(p, 22, 11, 6);
      // Dark aromatic vanilla pods
      for (const vx of [13, 18, 26, 31]) {
        p.rect(vx, 17, 2, 11, '#3b2416');
        p.rect(vx, 17, 1, 10, '#69442d');
      }
      // Creamy star-shaped vanilla orchids
      for (const ox of [15, 22, 29]) {
        p.rect(ox - 2, 12, 5, 1, '#fff8e0');
        p.rect(ox, 10, 1, 5, '#fff8e0');
        p.rect(ox - 1, 11, 3, 3, '#f5e4b3');
        p.px(ox, 12, '#e8a82e');
      }
      p.outline('#241a14');
      break;
    }

    case 'pumpkin': {
      drawGroundShadow(p, 24, 39, 19, 6.5);
      // Sprawling vine leaves across the 2x2 bed
      drawLeafCluster(p, 10, 29, 7);
      drawLeafCluster(p, 38, 29, 7);
      drawLeafCluster(p, 24, 20, 8);
      drawLeafCluster(p, 15, 22, 6);
      drawLeafCluster(p, 33, 22, 6);
      // Back secondary pumpkin
      p.ellipse(32, 27, 7, 6, '#b84912');
      p.ellipse(31.5, 26, 5.5, 5, '#e86f1e');
      p.ellipse(31, 25, 3, 4, '#ffa13d');
      p.rect(31, 19, 2, 3, '#4c7a34');
      // Hero prize pumpkin front-left
      p.ellipse(21, 32, 11.5, 9.2, '#a33c0d');
      p.ellipse(21, 31, 10.5, 8.2, '#db6018');
      p.ellipse(16, 31, 4.5, 7.6, '#eb7721');
      p.ellipse(26, 31, 4.5, 7.6, '#c74f12');
      p.ellipse(21, 31, 5, 8.2, '#f58c2a');
      p.ellipse(20, 28, 3, 4.5, '#ffc15e');
      // Curled woody stem
      p.rect(20, 20, 3, 4, '#3d6b2d');
      p.rect(22, 18, 3, 2, '#5a9142');
      p.outline('#291710');
      break;
    }

    case 'watermelon': {
      drawGroundShadow(p, 24, 39, 19, 6.5);
      drawLeafCluster(p, 11, 28, 7);
      drawLeafCluster(p, 37, 28, 7);
      drawLeafCluster(p, 24, 21, 8);
      // Back melon
      p.ellipse(31, 26, 7.5, 6, '#1a5233');
      p.ellipse(30.5, 25, 6.5, 5, '#2f854d');
      p.line(28, 21, 27, 30, '#16452a');
      p.line(33, 21, 34, 30, '#16452a');
      // Hero striped watermelon
      p.ellipse(20, 32, 11.5, 8.5, '#17472b');
      p.ellipse(20, 31, 10.5, 7.5, '#2d824b');
      p.ellipse(18, 28, 7, 4.2, '#57b56a');
      // Dark iconic stripes
      p.line(14, 24, 13, 38, '#17472b');
      p.line(20, 23, 20, 39, '#17472b');
      p.line(26, 24, 27, 38, '#17472b');
      // Crisp specular glint
      p.rect(15, 26, 3, 2, '#a7e8a7');
      // Little cut ruby slice peeking beside it for unmistakable charm!
      p.ellipse(35, 35, 5.5, 3.5, '#2b7a46');
      p.ellipse(35, 34, 4.5, 2.5, '#e83f52');
      p.px(34, 34, '#241515');
      p.px(36, 34, '#241515');
      p.outline('#17241a');
      break;
    }

    case 'tomato': {
      drawGroundShadow(p, 16, 27, 9, 3.2);
      // Leafy tomato bush
      drawLeafCluster(p, 11, 14, 5.2);
      drawLeafCluster(p, 21, 14, 5.2);
      drawLeafCluster(p, 16, 11, 5.8);
      // Plump glossy vine-ripened tomatoes
      const tomatoes = [
        [12, 20, 4.4],
        [20, 21, 4.2],
        [16, 15, 4.0],
      ];
      for (const [tx, ty, r] of tomatoes) {
        p.ellipse(tx, ty, r, r * 0.9, '#8c1717');
        p.ellipse(tx - 0.3, ty - 0.3, r * 0.85, r * 0.78, '#de3126');
        p.ellipse(tx - 1, ty - 1, r * 0.45, r * 0.4, '#ff6854');
        p.px(tx - 1.5, ty - 1.5, '#ffd4c7');
        // Little green calyx star
        p.rect(tx - 1, ty - r, 3, 2, '#3d8a34');
      }
      p.outline('#291313');
      break;
    }

    case 'blueberry': {
      drawGroundShadow(p, 16, 27, 9.5, 3.4);
      drawLeafCluster(p, 10, 17, 5.5, '#194a2b', '#2e7342', '#4ea15c', '#82d180');
      drawLeafCluster(p, 22, 17, 5.5, '#194a2b', '#2e7342', '#4ea15c', '#82d180');
      drawLeafCluster(p, 16, 13, 6.5, '#1c5230', '#36854c', '#5cb86a', '#96e094');
      // Clusters of plump indigo blueberries
      const berries = [
        [11, 18], [14, 21], [19, 19], [22, 16], [16, 15], [13, 13], [19, 13], [17, 22],
      ];
      for (const [bx, by2] of berries) {
        p.ellipse(bx, by2, 2.3, 2.3, '#1e2c6b');
        p.ellipse(bx - 0.3, by2 - 0.3, 1.7, 1.7, '#3f62cc');
        p.px(bx - 1, by2 - 1, '#a6c4ff');
      }
      p.outline('#161b33');
      break;
    }

    case 'sunflower': {
      drawGroundShadow(p, cx, by, 15, 5);
      // Tall twin sunflower stalks & big leaves
      for (const sx of [13, 29]) {
        p.rect(sx - 1, 15, 3, 19, '#2e6e2c');
        p.rect(sx, 15, 1, 18, '#5ab046');
        drawLeafCluster(p, sx - 5, 25, 4.2);
        drawLeafCluster(p, sx + 5, 22, 4.2);
        // Bright golden petals
        p.ellipse(sx, 13, 8.2, 8.2, '#cc770a');
        p.ellipse(sx, 12.5, 7.6, 7.6, '#f5b81d');
        p.ellipse(sx, 12, 6.4, 6.4, '#ffe14d');
        // Dark roasted seed center
        p.ellipse(sx, 12.5, 4.2, 4.2, '#42220f');
        p.ellipse(sx - 0.4, 12, 3.2, 3.2, '#693a1b');
        p.px(sx - 1, 11, '#a86938');
        p.px(sx + 1, 13, '#a86938');
      }
      p.outline('#26180c');
      break;
    }

    case 'pineapple': {
      drawGroundShadow(p, cx, by, 15, 5);
      drawLeafCluster(p, 10, 29, 5.5, '#194d2c', '#2d7a40', '#4ca858', '#7ed47b');
      drawLeafCluster(p, 34, 29, 5.5, '#194d2c', '#2d7a40', '#4ca858', '#7ed47b');
      // Twin golden tropical pineapples across 1x2 bed
      for (const px2 of [14, 29]) {
        // Spiky green crown
        p.line(px2, 16, px2 - 5, 8, '#2b7a3d');
        p.line(px2, 16, px2 + 5, 8, '#2b7a3d');
        p.line(px2, 16, px2, 5, '#4eb857');
        p.line(px2 - 1, 15, px2 - 3, 7, '#6bd46c');
        p.line(px2 + 1, 15, px2 + 3, 7, '#4eb857');
        // Textured golden pineapple body
        p.ellipse(px2, 25, 6.4, 8.2, '#99580c');
        p.ellipse(px2 - 0.3, 24.5, 5.5, 7.4, '#de9318');
        p.ellipse(px2 - 1.2, 23, 3.2, 5.5, '#ffc83d');
        // Crosshatch diamond eyes
        for (const dy of [-4, 0, 4]) {
          p.px(px2 - 2, 25 + dy, '#8c4908');
          p.px(px2 + 2, 25 + dy, '#8c4908');
          p.px(px2, 23 + dy, '#fff099');
        }
      }
      p.outline('#261a0c');
      break;
    }

    case 'appletree': {
      drawGroundShadow(p, 24, 41, 16, 5.5);
      // Sturdy oak-brown trunk
      p.rect(21, 27, 6, 14, '#59331d');
      p.rect(22, 27, 3, 13, '#824e2f');
      p.rect(22, 28, 1, 11, '#a66841');
      p.rect(19, 39, 10, 2, '#59331d');
      // Rich emerald orchard canopy
      drawLeafCluster(p, 15, 22, 10, '#194726', '#2b7038', '#4da34b', '#80d466');
      drawLeafCluster(p, 33, 22, 10, '#194726', '#276633', '#449442', '#74c75c');
      drawLeafCluster(p, 24, 15, 12, '#1d522c', '#358240', '#60bd55', '#9ee675');
      // Crisp crimson apples
      const apples = [
        [15, 20], [24, 13], [32, 19], [20, 24], [29, 25], [17, 13], [30, 13],
      ];
      for (const [fx, fy] of apples) {
        p.ellipse(fx, fy, 2.9, 2.8, '#871616');
        p.ellipse(fx - 0.4, fy - 0.4, 2.2, 2.2, '#db2c2c');
        p.px(fx - 1, fy - 1, '#ffb3a6');
      }
      p.outline('#1a1f18');
      break;
    }

    case 'cherrytree': {
      drawGroundShadow(p, 24, 41, 16, 5.5);
      // Dark cherry-bark trunk
      p.rect(21, 27, 6, 14, '#4d2626');
      p.rect(22, 27, 3, 13, '#733b3b');
      p.rect(22, 28, 1, 11, '#945252');
      p.rect(19, 39, 10, 2, '#4d2626');
      // Blossoming sakura-pink & lush canopy
      drawLeafCluster(p, 15, 22, 10, '#963b64', '#cf6592', '#f598bd', '#ffd1e3');
      drawLeafCluster(p, 33, 22, 10, '#8c355c', '#c45b88', '#eb8db2', '#ffc7dd');
      drawLeafCluster(p, 24, 15, 12, '#a3406d', '#db709c', '#ffa6c9', '#ffe0ec');
      // Hanging ruby twin cherries
      const cherries = [
        [15, 22], [24, 16], [32, 21], [20, 25], [29, 26], [18, 13],
      ];
      for (const [fx, fy] of cherries) {
        p.line(fx, fy - 3, fx - 1, fy, '#2d6e32');
        p.line(fx, fy - 3, fx + 2, fy, '#2d6e32');
        p.ellipse(fx - 1, fy + 1, 2, 2, '#9c1032');
        p.ellipse(fx + 2, fy + 1, 2, 2, '#c91844');
        p.px(fx - 1, fy, '#ff8ca8');
        p.px(fx + 2, fy, '#ff8ca8');
      }
      p.outline('#29141d');
      break;
    }

    case 'potato': {
      drawGroundShadow(p, 16, 27, 9, 3.2);
      drawLeafCluster(p, 12, 12, 4.5);
      drawLeafCluster(p, 20, 12, 4.5);
      drawLeafCluster(p, 16, 10, 5);
      // Golden brown potato cluster
      p.ellipse(12, 21, 5.2, 3.8, '#875e33');
      p.ellipse(11.6, 20.5, 4.4, 3.1, '#c49358');
      p.px(10, 19, '#e6c08a');
      p.px(13, 21, '#6e4923');
      p.ellipse(20, 22, 5.4, 4.0, '#7d562d');
      p.ellipse(19.5, 21.4, 4.6, 3.3, '#ba884e');
      p.px(18, 20, '#e3ba82');
      p.px(21, 22, '#63411e');
      p.ellipse(16, 18, 4.8, 3.5, '#996d3d');
      p.ellipse(15.6, 17.5, 4.0, 2.8, '#d4a66a');
      p.px(14, 16, '#f2d3a0');
      p.outline('#291d12');
      break;
    }

    case 'onion': {
      drawGroundShadow(p, 16, 27, 8, 3);
      // Tall green onion shoots
      p.line(16, 14, 12, 4, '#2d7a36');
      p.line(16, 14, 16, 3, '#52b34c');
      p.line(16, 14, 20, 5, '#3b913f');
      // Golden layered bulb
      p.ellipse(16, 20, 7.2, 6.5, '#8c531c');
      p.ellipse(15.6, 19.6, 6.4, 5.8, '#c98536');
      p.ellipse(14.8, 18.8, 4.4, 4.6, '#e8ae58');
      p.line(16, 14, 16, 26, '#a66524');
      p.px(13, 17, '#ffdf9e');
      p.rect(14, 26, 4, 1, '#e8d8bd');
      p.outline('#2b1b0e');
      break;
    }

    case 'garlic': {
      drawGroundShadow(p, 16, 27, 8.2, 3);
      p.line(16, 13, 13, 4, '#35853d');
      p.line(16, 13, 16, 3, '#5cc258');
      p.line(16, 13, 19, 5, '#35853d');
      // Segmented creamy white garlic cloves
      p.ellipse(12.5, 20.5, 4.2, 5.2, '#b8ae9e');
      p.ellipse(19.5, 20.5, 4.2, 5.2, '#b8ae9e');
      p.ellipse(16, 20, 4.6, 5.8, '#d6cebe');
      p.ellipse(12.2, 19.8, 3.2, 4.2, '#ebe4d8');
      p.ellipse(19.2, 19.8, 3.2, 4.2, '#e3dacb');
      p.ellipse(15.6, 19.2, 3.6, 4.8, '#fffaf0');
      p.px(15, 16, '#ffffff');
      p.outline('#29241e');
      break;
    }

    case 'chili': {
      drawGroundShadow(p, 16, 27, 8.5, 3.2);
      drawLeafCluster(p, 11, 13, 5);
      drawLeafCluster(p, 21, 13, 5);
      drawLeafCluster(p, 16, 10, 5.5);
      // Curved bright scarlet chili peppers
      for (const [qx, qy, dir] of [[11, 18, -1], [21, 18, 1], [16, 19, 1]]) {
        p.line(qx, qy - 2, qx + dir * 2, qy + 5, '#8c1414');
        p.line(qx, qy - 1, qx + dir * 2, qy + 4, '#e02820');
        p.line(qx - 1, qy, qx + dir, qy + 4, '#ff5940');
        p.px(qx, qy, '#ffb8a3');
        p.rect(qx - 1, qy - 3, 2, 2, '#3a8732');
      }
      p.outline('#2b1111');
      break;
    }

    case 'broccoli': {
      drawGroundShadow(p, 16, 27, 8.5, 3);
      // Thick pale-green stalk
      p.rect(13, 18, 6, 8, '#4e9143');
      p.rect(14, 18, 3, 8, '#78c25f');
      p.rect(14, 19, 1, 6, '#a6e386');
      // Dense bumpy emerald floret crown
      drawLeafCluster(p, 10, 14, 5.4, '#184d26', '#267837', '#3ea64b', '#7be077');
      drawLeafCluster(p, 22, 14, 5.4, '#184d26', '#267837', '#3ea64b', '#7be077');
      drawLeafCluster(p, 16, 10, 6.4, '#1a542a', '#2e873e', '#4ebd59', '#91eb88');
      drawLeafCluster(p, 16, 15, 5.2, '#184d26', '#297d39', '#45b052', '#82e37d');
      p.outline('#142617');
      break;
    }

    case 'eggplant': {
      drawGroundShadow(p, 16, 27, 9, 3.2);
      drawLeafCluster(p, 11, 12, 4.8);
      drawLeafCluster(p, 21, 12, 4.8);
      drawLeafCluster(p, 16, 10, 5);
      // Twin glossy deep-violet eggplants
      for (const [ex, ey] of [[12, 20], [20, 21]]) {
        p.ellipse(ex, ey, 4.4, 5.8, '#381554');
        p.ellipse(ex - 0.3, ey - 0.3, 3.7, 5.0, '#62288a');
        p.ellipse(ex - 1.2, ey - 1.4, 1.5, 2.8, '#a464cc');
        p.px(ex - 1.5, ey - 2.2, '#e8c4ff');
        p.ellipse(ex, ey - 5, 3.2, 1.8, '#3d8739');
      }
      p.outline('#1f0e2b');
      break;
    }

    case 'ginger': {
      drawGroundShadow(p, 16, 27, 9.5, 3.2);
      // Narrow aromatic blades
      p.line(14, 16, 10, 5, '#3b8c3e');
      p.line(16, 16, 16, 4, '#5cc258');
      p.line(18, 16, 22, 6, '#3b8c3e');
      // Knotted golden-tan rhizome
      p.ellipse(11, 22, 4.2, 3.4, '#8c612a');
      p.ellipse(16, 20, 5.2, 3.8, '#a67432');
      p.ellipse(21, 22, 4.0, 3.2, '#8c612a');
      p.ellipse(11, 21.3, 3.4, 2.6, '#d4a150');
      p.ellipse(15.6, 19.4, 4.4, 3.0, '#e6b865');
      p.ellipse(20.6, 21.3, 3.2, 2.4, '#d4a150');
      p.px(14, 18, '#fff0ba');
      p.outline('#2b1e0f');
      break;
    }

    case 'mint': {
      drawGroundShadow(p, 16, 27, 9.5, 3.4);
      // Lush bright mint-emerald herb tufts
      drawLeafCluster(p, 10, 19, 5.6, '#185c42', '#269467', '#48cc8e', '#9ef7c8');
      drawLeafCluster(p, 22, 19, 5.6, '#185c42', '#269467', '#48cc8e', '#9ef7c8');
      drawLeafCluster(p, 16, 14, 6.4, '#1b6649', '#2ea875', '#5ae0a0', '#b8ffd9');
      drawLeafCluster(p, 16, 9, 4.6, '#217856', '#3ac288', '#74f0b4', '#d6ffea');
      p.px(13, 12, '#ffffff');
      p.px(20, 17, '#ffffff');
      p.outline('#11291f');
      break;
    }

    case 'tulip': {
      drawGroundShadow(p, 16, 27, 8, 3);
      // Slender arching leaves & stems
      p.line(12, 26, 8, 16, '#2e7a36');
      p.line(20, 26, 24, 16, '#2e7a36');
      p.rect(11, 14, 2, 12, '#3d9942');
      p.rect(19, 13, 2, 13, '#3d9942');
      // Twin cup-shaped festival tulips (magenta & sunny coral)
      for (const [fx, fy, dark, mid, hi] of [
        [12, 11, '#9c1c54', '#e34283', '#ff9ec4'] as const,
        [20, 10, '#bd3434', '#f25c4b', '#ffb59e'] as const,
      ]) {
        p.ellipse(fx, fy + 1, 4.4, 4.8, dark);
        p.ellipse(fx, fy + 0.5, 3.6, 4.0, mid);
        p.rect(fx - 3, fy - 4, 2, 3, mid);
        p.rect(fx + 1, fy - 4, 2, 3, mid);
        p.px(fx - 1, fy - 1, hi);
      }
      p.outline('#29131d');
      break;
    }

    case 'rose': {
      drawGroundShadow(p, 16, 27, 9, 3.2);
      drawLeafCluster(p, 10, 20, 4.5, '#194a27', '#2b7338', '#459e48', '#75cc6c');
      drawLeafCluster(p, 22, 20, 4.5, '#194a27', '#2b7338', '#459e48', '#75cc6c');
      p.rect(15, 14, 2, 12, '#2d6e32');
      // Three lush crimson roses with swirling petal highlights
      for (const [rx, ry, r] of [[11, 14, 4.2], [21, 15, 4.2], [16, 10, 5.2]]) {
        p.ellipse(rx, ry, r, r * 0.9, '#6e0c1e');
        p.ellipse(rx, ry - 0.3, r * 0.85, r * 0.78, '#bd1736');
        p.ellipse(rx - 0.4, ry - 0.6, r * 0.55, r * 0.5, '#eb3b5a');
        p.px(rx - 1, ry - 1, '#ff9eb0');
        p.px(rx + 1, ry, '#8a0f26');
      }
      p.outline('#260c12');
      break;
    }

    case 'cucumber': {
      drawGroundShadow(p, cx, by, 15, 5);
      p.rect(9, 10, 3, 24, '#7d502d');
      p.rect(32, 10, 3, 24, '#663f22');
      p.rect(8, 12, 28, 2, '#a67449');
      drawLeafCluster(p, 13, 14, 5.5);
      drawLeafCluster(p, 22, 12, 6);
      drawLeafCluster(p, 31, 14, 5.5);
      // Hanging crisp green cucumbers
      for (const [kx, ky] of [[12, 23], [19, 24], [26, 23], [32, 24]]) {
        p.ellipse(kx, ky, 2.5, 6.2, '#1d5c2b');
        p.ellipse(kx - 0.4, ky - 0.3, 1.8, 5.4, '#3fa34d');
        p.px(kx - 1, ky - 2, '#99eb8d');
      }
      p.px(16, 14, '#ffe14d');
      p.px(29, 13, '#ffe14d');
      p.outline('#172418');
      break;
    }

    case 'zucchini': {
      drawGroundShadow(p, cx, by, 16, 5);
      drawLeafCluster(p, 11, 22, 6.5);
      drawLeafCluster(p, 22, 18, 7);
      drawLeafCluster(p, 33, 22, 6.5);
      // Plump dark-green twin zucchinis
      for (const [zx, zy] of [[15, 28], [29, 28]]) {
        p.ellipse(zx, zy, 8.2, 4.2, '#164525');
        p.ellipse(zx, zy - 0.5, 7.4, 3.4, '#29753c');
        p.ellipse(zx - 1.5, zy - 1.2, 4.8, 1.8, '#54ad5f');
        p.rect(zx + 7, zy - 1, 2, 2, '#7da842');
      }
      // Sunny squash blossoms
      p.ellipse(22, 15, 3, 2.5, '#ffbe26');
      p.px(22, 15, '#fff099');
      p.outline('#162417');
      break;
    }

    case 'peas': {
      drawGroundShadow(p, cx, by, 15, 5);
      p.rect(9, 10, 3, 24, '#8a5b36');
      p.rect(32, 10, 3, 24, '#704728');
      p.rect(8, 11, 28, 2, '#b07d4f');
      p.rect(8, 21, 28, 2, '#996a41');
      drawLeafCluster(p, 14, 14, 5.5);
      drawLeafCluster(p, 22, 12, 6);
      drawLeafCluster(p, 30, 14, 5.5);
      // Bright emerald curved pea pods + white blooms
      for (const [px2, py2] of [[13, 22], [18, 25], [25, 22], [30, 25]]) {
        p.ellipse(px2, py2, 2.2, 5.5, '#2b7a34');
        p.ellipse(px2 - 0.3, py2, 1.5, 4.8, '#6ad158');
        p.px(px2, py2 - 2, '#b8ff9e');
        p.px(px2, py2 + 1, '#b8ff9e');
      }
      p.rect(15, 11, 2, 2, '#ffffff');
      p.rect(28, 12, 2, 2, '#ffffff');
      p.outline('#182618');
      break;
    }

    case 'asparagus': {
      drawGroundShadow(p, cx, by, 15, 4.8);
      // Neat twin clusters of upright asparagus spears
      for (const sx of [10, 14, 18, 25, 29, 33]) {
        const h2 = 17 + (sx % 3) * 2;
        const top = by - h2;
        p.rect(sx - 1, top, 3, h2, '#2d6e32');
        p.rect(sx, top + 1, 1, h2 - 1, '#68bf58');
        // Pointed purplish-green spear tips
        p.rect(sx - 1, top - 2, 3, 3, '#584270');
        p.px(sx, top - 2, '#9be07b');
      }
      p.outline('#172418');
      break;
    }

    case 'celery': {
      drawGroundShadow(p, cx, by, 15, 4.8);
      // Twin crisp pale-green celery bunches
      for (const bx2 of [14, 30]) {
        p.rect(bx2 - 5, 18, 10, 15, '#549c42');
        p.rect(bx2 - 4, 18, 2, 14, '#88d463');
        p.rect(bx2 - 1, 17, 2, 15, '#a4e87b');
        p.rect(bx2 + 2, 18, 2, 14, '#7ac458');
        drawLeafCluster(p, bx2 - 4, 14, 4.5, '#2b6e30', '#48a346', '#7bd463', '#b8f598');
        drawLeafCluster(p, bx2 + 4, 14, 4.5, '#2b6e30', '#48a346', '#7bd463', '#b8f598');
        drawLeafCluster(p, bx2, 11, 5, '#2b6e30', '#52b34c', '#8ae36f', '#c7ffaa');
      }
      p.outline('#182917');
      break;
    }

    case 'rhubarb': {
      drawGroundShadow(p, cx, by, 15, 5);
      // Bold ruby-red stalks topped by huge emerald leaves
      for (const rx2 of [14, 30]) {
        p.rect(rx2 - 4, 18, 3, 15, '#8c1c36');
        p.rect(rx2 - 3, 18, 1, 14, '#e04867');
        p.rect(rx2, 17, 3, 16, '#a62442');
        p.rect(rx2 + 1, 17, 1, 15, '#ff738f');
        p.rect(rx2 + 3, 19, 2, 14, '#8c1c36');
        drawLeafCluster(p, rx2 - 4, 14, 5.5);
        drawLeafCluster(p, rx2 + 4, 14, 5.5);
        drawLeafCluster(p, rx2, 11, 6);
      }
      p.outline('#261218');
      break;
    }

    case 'blackberry': {
      drawGroundShadow(p, cx, by, 15, 5);
      p.rect(9, 11, 3, 23, '#6e472b');
      p.rect(32, 11, 3, 23, '#593720');
      p.rect(8, 13, 28, 2, '#996a44');
      drawLeafCluster(p, 13, 15, 6);
      drawLeafCluster(p, 22, 13, 6.5);
      drawLeafCluster(p, 31, 15, 6);
      // Clusters of glossy dark-indigo blackberries
      for (const [bx2, by2] of [[12, 22], [17, 19], [22, 23], [27, 19], [32, 22], [15, 27], [28, 27]]) {
        p.ellipse(bx2, by2, 3, 3.4, '#1c1433');
        p.ellipse(bx2 - 0.4, by2 - 0.4, 2.2, 2.5, '#3b2b6e');
        p.px(bx2 - 1, by2 - 1, '#9e8ce0');
      }
      p.outline('#161224');
      break;
    }

    case 'raspberry': {
      drawGroundShadow(p, cx, by, 15, 5);
      p.rect(9, 11, 3, 23, '#7d5232');
      p.rect(32, 11, 3, 23, '#633f24');
      p.rect(8, 13, 28, 2, '#a67449');
      drawLeafCluster(p, 13, 15, 6);
      drawLeafCluster(p, 22, 13, 6.5);
      drawLeafCluster(p, 31, 15, 6);
      // Bright ruby-pink raspberry clusters
      for (const [bx2, by2] of [[12, 22], [17, 18], [22, 23], [27, 18], [32, 22], [16, 27], [28, 27]]) {
        p.ellipse(bx2, by2, 3, 3.2, '#8c163d');
        p.ellipse(bx2 - 0.4, by2 - 0.4, 2.2, 2.4, '#e0346b');
        p.px(bx2 - 1, by2 - 1, '#ff9ec2');
      }
      p.outline('#29121a');
      break;
    }

    case 'kiwi': {
      drawGroundShadow(p, cx, by, 15, 5);
      p.rect(9, 10, 3, 24, '#6e472b');
      p.rect(32, 10, 3, 24, '#593720');
      p.rect(8, 11, 28, 2, '#996a44');
      drawLeafCluster(p, 13, 13, 6);
      drawLeafCluster(p, 22, 11, 6.5);
      drawLeafCluster(p, 31, 13, 6);
      // Fuzzy brown kiwis + vibrant sliced green kiwi
      for (const [kx, ky] of [[13, 21], [20, 23], [28, 21]]) {
        p.ellipse(kx, ky, 3.6, 4.4, '#664622');
        p.ellipse(kx - 0.4, ky - 0.4, 2.8, 3.6, '#9c713c');
        p.px(kx - 1, ky - 1, '#c99f67');
      }
      // Sliced emerald kiwi accent on right
      p.ellipse(32, 26, 4.2, 4.2, '#7d5629');
      p.ellipse(32, 26, 3.4, 3.4, '#7ac938');
      p.ellipse(32, 26, 1.4, 1.4, '#e8f7b0');
      p.px(30, 25, '#241a10');
      p.px(34, 27, '#241a10');
      p.outline('#241a10');
      break;
    }

    case 'dragonfruit': {
      drawGroundShadow(p, cx, by, 15, 5);
      // Twin climbing cactus pillars
      for (const dx of [14, 30]) {
        p.rect(dx - 3, 11, 6, 23, '#256e35');
        p.rect(dx - 2, 11, 3, 22, '#48ad50');
        p.rect(dx - 6, 18, 12, 3, '#338a3e');
      }
      // Radiant magenta scaled dragon fruits with lime tips
      for (const [fx, fy] of [[10, 17], [18, 23], [26, 22], [34, 17]]) {
        p.ellipse(fx, fy, 4.0, 5.0, '#96124d');
        p.ellipse(fx - 0.3, fy - 0.3, 3.3, 4.2, '#eb2d80');
        p.px(fx - 1, fy - 2, '#ff99c7');
        // Lime scale tips
        p.px(fx - 3, fy - 1, '#8ef056');
        p.px(fx + 3, fy - 1, '#8ef056');
        p.px(fx, fy - 5, '#8ef056');
      }
      p.outline('#26101c');
      break;
    }

    case 'cantaloupe': {
      drawGroundShadow(p, 24, 39, 19, 6.5);
      drawLeafCluster(p, 11, 28, 7);
      drawLeafCluster(p, 37, 28, 7);
      drawLeafCluster(p, 24, 21, 8);
      // Back cantaloupe
      p.ellipse(31, 26, 7.2, 6.2, '#997343');
      p.ellipse(30.5, 25.5, 6.2, 5.2, '#c9a36b');
      // Hero netted cantaloupe
      p.ellipse(20, 31, 10.8, 8.6, '#8f6939');
      p.ellipse(19.5, 30.2, 9.8, 7.6, '#cca66c');
      p.ellipse(18, 28, 6.2, 4.5, '#e8c98e');
      p.line(14, 25, 25, 36, '#a67f49');
      p.line(25, 25, 14, 36, '#a67f49');
      // Juicy orange slice peeking beside it
      p.ellipse(35, 35, 5.5, 3.5, '#a8834d');
      p.ellipse(35, 34, 4.5, 2.5, '#f5922f');
      p.outline('#261c11');
      break;
    }

    case 'honeydew': {
      drawGroundShadow(p, 24, 39, 19, 6.5);
      drawLeafCluster(p, 11, 28, 7);
      drawLeafCluster(p, 37, 28, 7);
      drawLeafCluster(p, 24, 21, 8);
      // Back smooth pale-jade honeydew
      p.ellipse(31, 26, 7.2, 6.2, '#6ca352');
      p.ellipse(30.5, 25.5, 6.2, 5.2, '#a8de7c');
      // Hero honeydew melon
      p.ellipse(20, 31, 10.8, 8.6, '#62994a');
      p.ellipse(19.5, 30.2, 9.8, 7.6, '#a8e37b');
      p.ellipse(17.8, 27.8, 6.2, 4.5, '#d6ffa8');
      p.rect(15, 26, 3, 2, '#f2ffe0');
      // Pale jade slice
      p.ellipse(35, 35, 5.5, 3.5, '#598f43');
      p.ellipse(35, 34, 4.5, 2.5, '#b8f285');
      p.outline('#182615');
      break;
    }

    case 'peachtree':
    case 'peartree':
    case 'lemontree':
    case 'avocadotree':
    case 'mangotree':
    case 'coffeetree': {
      const treeSpecs: Record<
        string,
        {
          canopy: [string, string, string, string];
          fruitDark: string;
          fruitMid: string;
          fruitHi: string;
          rx: number;
          ry: number;
        }
      > = {
        peachtree: {
          canopy: ['#1c4f2b', '#338040', '#5eb856', '#9ae678'],
          fruitDark: '#c94c38',
          fruitMid: '#ff8e66',
          fruitHi: '#ffe0b3',
          rx: 2.9,
          ry: 2.8,
        },
        peartree: {
          canopy: ['#1d4f28', '#36803b', '#62b84f', '#9ee673'],
          fruitDark: '#7a8f1b',
          fruitMid: '#bdd43b',
          fruitHi: '#f0ff8f',
          rx: 2.4,
          ry: 3.3,
        },
        lemontree: {
          canopy: ['#174729', '#29733b', '#4ba84f', '#82db6e'],
          fruitDark: '#b8940b',
          fruitMid: '#f7d626',
          fruitHi: '#fff7a8',
          rx: 3.1,
          ry: 2.3,
        },
        avocadotree: {
          canopy: ['#143b22', '#236131', '#3d8f44', '#6bc263'],
          fruitDark: '#1b3d1e',
          fruitMid: '#3a6e34',
          fruitHi: '#85bf62',
          rx: 2.5,
          ry: 3.4,
        },
        mangotree: {
          canopy: ['#174a29', '#2b783c', '#52b04d', '#8ae06c'],
          fruitDark: '#bd3d17',
          fruitMid: '#f58b24',
          fruitHi: '#ffe36b',
          rx: 2.8,
          ry: 3.4,
        },
        coffeetree: {
          canopy: ['#123820', '#1f5e30', '#368a42', '#64ba61'],
          fruitDark: '#6e1018',
          fruitMid: '#c92634',
          fruitHi: '#ff8c8c',
          rx: 2.1,
          ry: 2.1,
        },
      };
      const spec = treeSpecs[seedId];
      drawGroundShadow(p, 24, 41, 16, 5.5);
      p.rect(21, 27, 6, 14, '#5c3821');
      p.rect(22, 27, 3, 13, '#825233');
      p.rect(22, 28, 1, 11, '#a66e46');
      p.rect(19, 39, 10, 2, '#5c3821');
      drawLeafCluster(p, 15, 22, 10, ...spec.canopy);
      drawLeafCluster(p, 33, 22, 10, ...spec.canopy);
      drawLeafCluster(p, 24, 15, 12, ...spec.canopy);
      const pts = [
        [15, 20], [24, 13], [32, 19], [20, 24], [29, 25], [17, 13], [30, 14],
      ];
      for (const [fx, fy] of pts) {
        p.ellipse(fx, fy, spec.rx, spec.ry, spec.fruitDark);
        p.ellipse(fx - 0.4, fy - 0.4, spec.rx * 0.78, spec.ry * 0.78, spec.fruitMid);
        p.px(fx - 1, fy - 1, spec.fruitHi);
      }
      p.outline('#182419');
      break;
    }

    case 'coconuttree': {
      drawGroundShadow(p, 24, 42, 15, 5);
      // Curved ringed palm trunk
      for (let i = 0; i < 22; i++) {
        const tx = Math.round(23 + Math.sin(i * 0.14) * 3);
        const ty = 40 - i;
        p.rect(tx - 2, ty, 5, 1, i % 3 === 0 ? '#6e4726' : '#9c6b3e');
        p.px(tx - 1, ty, '#c99762');
      }
      // Sweeping arching tropical palm fronds
      const fronds = [
        [24, 17, 7, 12], [24, 17, 6, 20], [24, 17, 12, 7],
        [24, 17, 41, 12], [24, 17, 42, 20], [24, 17, 36, 7], [24, 17, 24, 5],
      ];
      for (const [x1, y1, x2, y2] of fronds) {
        p.line(x1, y1, x2, y2, '#246b30');
        p.line(x1, y1 - 1, x2, y2 - 1, '#52b54c');
        p.line(x1, y1 + 1, x2, y2 + 1, '#368a3d');
      }
      // Clustered brown coconuts under the crown
      for (const [cx2, cy2] of [[21, 20], [27, 20], [24, 22]]) {
        p.ellipse(cx2, cy2, 3.2, 3.0, '#4d2e17');
        p.ellipse(cx2 - 0.4, cy2 - 0.4, 2.4, 2.2, '#82522d');
        p.px(cx2 - 1, cy2 - 1, '#b88254');
      }
      p.outline('#1b2416');
      break;
    }

    case 'cacaotree': {
      drawGroundShadow(p, 24, 41, 17, 5.5);
      // Grand tropical cacao trunk
      p.rect(20, 24, 8, 17, '#4f2c1a');
      p.rect(21, 24, 4, 16, '#78462a');
      p.rect(22, 25, 2, 14, '#9c603c');
      p.rect(18, 39, 12, 2, '#4f2c1a');
      // Rich rainforest canopy with golden sunlit highlights
      drawLeafCluster(p, 14, 20, 10.5, '#143d22', '#266e35', '#4ca64a', '#96e371');
      drawLeafCluster(p, 34, 20, 10.5, '#143d22', '#236631', '#459944', '#8ad667');
      drawLeafCluster(p, 24, 13, 12.5, '#184727', '#2f823d', '#5ec255', '#b5f587');
      // Iconic golden-bronze & burgundy cacao pods hanging from boughs & trunk
      const pods: [number, number, string, string, string][] = [
        [15, 22, '#7d2814', '#d9781e', '#ffe073'],
        [33, 21, '#6e1d26', '#bd4032', '#ffad85'],
        [20, 30, '#85490c', '#eb9e24', '#fff099'],
        [28, 29, '#7d2814', '#d9781e', '#ffe073'],
        [24, 15, '#85490c', '#f5b82e', '#ffffb8'],
      ];
      for (const [px2, py2, dk, md, hi] of pods) {
        p.ellipse(px2, py2, 2.6, 4.2, dk);
        p.ellipse(px2 - 0.3, py2 - 0.3, 1.9, 3.4, md);
        p.px(px2 - 1, py2 - 1, hi);
      }
      p.outline('#1c1914');
      break;
    }

    case 'citrustree':
    default: {
      drawGroundShadow(p, 24, 41, 16, 5.5);
      // Textured woody trunk + roots
      p.rect(21, 27, 6, 14, '#5c3821');
      p.rect(22, 27, 3, 13, '#825233');
      p.rect(22, 28, 1, 11, '#a66e46');
      p.rect(19, 39, 10, 2, '#5c3821');
      // Multi-layered lush 32-bit canopy
      drawLeafCluster(p, 15, 22, 10, '#1c4a2b', '#2f7339', '#56ab48', '#8cd962');
      drawLeafCluster(p, 33, 22, 10, '#1c4a2b', '#2b6935', '#4c9e44', '#82cf5d');
      drawLeafCluster(p, 24, 15, 12, '#1f522e', '#3a853f', '#6ac252', '#a8eb75');
      // Radiant golden citrus fruits nestled in leaves
      const fruits = [
        [15, 20],
        [24, 13],
        [32, 19],
        [21, 24],
        [29, 25],
        [17, 13],
      ];
      for (const [fx, fy] of fruits) {
        p.ellipse(fx, fy, 2.8, 2.8, '#c7680c');
        p.ellipse(fx - 0.4, fy - 0.4, 2.2, 2.2, '#f7a61c');
        p.px(fx - 1, fy - 1, '#ffe885');
      }
      p.outline('#182419');
      break;
    }
  }

  return p.toDataURL();
}

export function getPlantSpriteUrl(
  seedId: string,
  stage: 'seed' | 'sprout' | 'growing' | 'mature' | 'withered'
): string {
  const key = `plant:${seedId}:${stage}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  let url = '';
  if (stage === 'seed') {
    const p = createPainter(32, 32);
    drawSeedStage(p);
    url = p.toDataURL();
  } else if (stage === 'sprout') {
    const p = createPainter(32, 32);
    drawSproutStage(p);
    url = p.toDataURL();
  } else if (stage === 'withered') {
    const p = createPainter(32, 32);
    drawWitheredStage(p);
    url = p.toDataURL();
  } else {
    url = drawPlantMature(seedId, stage);
  }

  if (url) spriteCache.set(key, url);
  return url;
}

export function getChemicalSpriteUrl(chemicalId: string): string {
  const key = `chem:${chemicalId}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const palettes: Record<string, { dark: string; mid: string; hi: string; bubble: string }> = {
    rootboost: { dark: '#1e6640', mid: '#3bb56d', hi: '#8ef0ab', bubble: '#d6ffe0' },
    heliogrow: { dark: '#a85a0e', mid: '#f09e24', hi: '#ffe170', bubble: '#fff8c4' },
    chronobloom: { dark: '#185c6b', mid: '#32a8bd', hi: '#8ef0ff', bubble: '#dbfbff' },
    cloudmist: { dark: '#274d85', mid: '#4e89d6', hi: '#9cd0ff', bubble: '#e0f2ff' },
    sunburst: { dark: '#b8460b', mid: '#f58c1d', hi: '#ffe45e', bubble: '#fff9cc' },
    starlight: { dark: '#3e2282', mid: '#7d4ce0', hi: '#cca3ff', bubble: '#f4e6ff' },
    harvestrain: { dark: '#9e5d06', mid: '#e8a81c', hi: '#fff085', bubble: '#ffffdb' },
  };
  const pal = palettes[chemicalId] || palettes.rootboost;

  const p = createPainter(28, 28);
  drawGroundShadow(p, 14, 24, 7, 2.2);
  // Cork stopper
  p.rect(11, 3, 6, 3, '#8a5933');
  p.rect(12, 3, 3, 2, '#c48d5a');
  // Glass flask neck & flared body
  p.rect(11, 6, 6, 4, '#d9e6ea');
  p.rect(12, 6, 2, 4, '#ffffff');
  p.ellipse(14, 17, 8, 7, '#b8cbd4');
  p.ellipse(14, 16.5, 7, 6, '#e6f2f5');
  // Glowing alchemical liquid
  p.ellipse(14, 18.5, 6.2, 4.4, pal.dark);
  p.ellipse(14, 17.5, 5.6, 3.6, pal.mid);
  p.rect(10, 15, 8, 2, pal.hi);
  // Sparkle bubbles & glass shine
  p.px(11, 18, pal.bubble);
  p.px(16, 19, pal.bubble);
  p.px(14, 13, pal.bubble);
  p.rect(9, 13, 2, 4, '#ffffff');
  p.outline('#231d21');

  const url = p.toDataURL();
  if (url) spriteCache.set(key, url);
  return url;
}

export function getFeedSpriteUrl(feedId: string): string {
  const key = `feed:${feedId}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const palettes: Record<
    string,
    {
      sack: string;
      sackShadow: string;
      sackHi: string;
      fillDark: string;
      fillMid: string;
      fillHi: string;
      ribbon: string;
      isTrough: boolean;
    }
  > = {
    clover_pellets: {
      sack: '#c9a675',
      sackShadow: '#9e7a4c',
      sackHi: '#e3c798',
      fillDark: '#266931',
      fillMid: '#43a04b',
      fillHi: '#8ee37d',
      ribbon: '#3b8c42',
      isTrough: false,
    },
    sweet_oats: {
      sack: '#d4b27d',
      sackShadow: '#a6824e',
      sackHi: '#edd3a4',
      fillDark: '#9e6314',
      fillMid: '#de9a2e',
      fillHi: '#ffe082',
      ribbon: '#c96f18',
      isTrough: false,
    },
    meadow_hay_bale: {
      sack: '#8f5932',
      sackShadow: '#61381c',
      sackHi: '#b87c4b',
      fillDark: '#a67b14',
      fillMid: '#dfb335',
      fillHi: '#fff08c',
      ribbon: '#734423',
      isTrough: true,
    },
    honey_grain: {
      sack: '#d9ae6c',
      sackShadow: '#ab7f3f',
      sackHi: '#f5d499',
      fillDark: '#b85c0b',
      fillMid: '#f29e1d',
      fillHi: '#ffea75',
      ribbon: '#e07a14',
      isTrough: false,
    },
    orchard_feast: {
      sack: '#7d4b2a',
      sackShadow: '#543018',
      sackHi: '#a66b41',
      fillDark: '#8f241e',
      fillMid: '#d64538',
      fillHi: '#ff967d',
      ribbon: '#3c8f43',
      isTrough: true,
    },
    golden_alfalfa: {
      sack: '#915726',
      sackShadow: '#613614',
      sackHi: '#bd7c3e',
      fillDark: '#a37108',
      fillMid: '#edb921',
      fillHi: '#fff7a8',
      ribbon: '#fff280',
      isTrough: true,
    },
  };

  const pal = palettes[feedId] || palettes.clover_pellets;
  const p = createPainter(28, 28);

  if (pal.isTrough) {
    // Barn-wide overflowing wooden feed trough
    drawGroundShadow(p, 14, 24, 10, 2.4);
    // Piled hay / orchard feast / golden alfalfa mound
    p.ellipse(14, 13, 9, 5, pal.fillDark);
    p.ellipse(14, 11.5, 8.2, 4.4, pal.fillMid);
    p.ellipse(13, 10, 5.5, 2.5, pal.fillHi);
    p.px(8, 12, pal.fillHi);
    p.px(19, 11, pal.fillHi);
    p.px(15, 8, '#ffffff');
    // Trough wooden front & side legs
    p.rect(5, 14, 18, 7, pal.sack);
    p.rect(5, 19, 18, 2, pal.sackShadow);
    p.rect(6, 15, 16, 1, pal.sackHi);
    p.rect(6, 21, 3, 3, pal.sackShadow);
    p.rect(19, 21, 3, 3, pal.sackShadow);
    // Iron/accent straps on trough
    p.rect(9, 14, 2, 7, pal.ribbon);
    p.rect(17, 14, 2, 7, pal.ribbon);
    p.outline('#231d21');
  } else {
    // Single-animal burlap feed sack with overflowing grain/pellets
    drawGroundShadow(p, 14, 24, 7.5, 2.2);
    // Overflowing pellets/oats/grain at sack mouth
    p.ellipse(14, 8, 5.5, 3.2, pal.fillDark);
    p.ellipse(14, 7.2, 4.8, 2.6, pal.fillMid);
    p.rect(11, 6, 5, 2, pal.fillHi);
    // Burlap sack body
    p.rect(8, 9, 12, 3, pal.sackHi);
    p.ellipse(14, 17, 7.2, 6.8, pal.sack);
    p.ellipse(15.5, 18.5, 5.5, 5, pal.sackShadow);
    p.ellipse(12.5, 16, 4.2, 4.6, pal.sack);
    p.rect(9, 13, 2, 5, pal.sackHi);
    // Tied rope ribbon around neck
    p.rect(8, 11, 12, 2, pal.ribbon);
    // Front emblem dot showing feed color
    p.ellipse(14, 18, 3, 2.5, pal.fillMid);
    p.px(13, 17, pal.fillHi);
    p.outline('#231d21');
  }

  const url = p.toDataURL();
  if (url) spriteCache.set(key, url);
  return url;
}

export function getBarnSpriteUrl(barnId: string): string {
  const key = `barn:${barnId}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const p = createPainter(48, 48);

  switch (barnId) {
    case 'small_coop': {
      drawGroundShadow(p, 24, 41, 17, 4.5);
      // Warm golden hay bale beside coop
      p.rect(34, 34, 8, 6, '#c79328');
      p.rect(35, 34, 6, 3, '#f0c64d');
      p.line(35, 37, 41, 37, '#8f6214');
      // Timber stilts & base
      p.rect(11, 35, 3, 6, '#5c381c');
      p.rect(30, 35, 3, 6, '#5c381c');
      p.rect(9, 23, 26, 14, '#b8763e');
      p.rect(10, 24, 24, 12, '#d49456');
      // Horizontal plank lines
      for (let y = 26; y <= 34; y += 3) {
        p.line(10, y, 33, y, '#9c602e');
      }
      // Cozy arched coop door + wooden ramp
      p.rect(18, 28, 7, 8, '#402412');
      p.rect(19, 29, 5, 6, '#26140a');
      p.line(18, 36, 13, 41, '#c48649');
      p.line(19, 36, 14, 41, '#e3aa6b');
      p.line(20, 36, 15, 41, '#a86d37');
      // Window with warm glow
      p.rect(27, 27, 4, 4, '#ffe58a');
      p.rect(27, 27, 4, 1, '#fff8cc');
      // Slanted rustic shingled roof (red-terracotta trim)
      for (let i = 0; i < 11; i++) {
        const rx = 7 + i;
        const rw = 30 - i * 2;
        if (rw > 0) {
          p.rect(rx, 23 - i, rw, 2, i % 2 === 0 ? '#a84228' : '#c95638');
        }
      }
      p.rect(20, 12, 4, 2, '#e37754');
      p.outline('#24150c');
      break;
    }

    case 'timber_barn': {
      drawGroundShadow(p, 24, 42, 19, 4.8);
      // Stone foundation
      p.rect(7, 38, 34, 4, '#6e6a63');
      p.rect(8, 38, 32, 2, '#969188');
      // Classic red timber barn body
      p.rect(8, 20, 32, 18, '#a62d24');
      p.rect(9, 21, 30, 16, '#c73a2e');
      for (let x = 12; x <= 36; x += 4) {
        p.line(x, 21, x, 37, '#8f241c');
      }
      // Crisp white corner trim
      p.rect(8, 20, 2, 18, '#f5ecd7');
      p.rect(38, 20, 2, 18, '#e3d5b8');
      // Double barn doors with white X bracing
      p.rect(17, 26, 14, 12, '#7d1e17');
      p.rect(18, 27, 12, 11, '#992820');
      p.rect(17, 26, 14, 1, '#fff6e0');
      p.rect(23, 26, 2, 12, '#fff6e0');
      p.line(18, 27, 23, 37, '#f5ecd7');
      p.line(23, 27, 18, 37, '#f5ecd7');
      p.line(25, 27, 30, 37, '#f5ecd7');
      p.line(30, 27, 25, 37, '#f5ecd7');
      // Hayloft window
      p.rect(21, 15, 6, 5, '#3b2416');
      p.rect(22, 16, 4, 3, '#e8b648');
      p.rect(21, 14, 6, 1, '#fff6e0');
      // Steep gable roof
      for (let i = 0; i < 12; i++) {
        p.rect(5 + i, 20 - i, 38 - i * 2, 2, i % 2 === 0 ? '#5c3c28' : '#734d34');
      }
      p.rect(21, 8, 6, 2, '#966948');
      p.outline('#24140d');
      break;
    }

    case 'pasture_barn': {
      drawGroundShadow(p, 24, 42, 21, 5);
      // Stone base + side pasture fence
      p.rect(5, 38, 38, 4, '#6b675f');
      p.rect(6, 38, 36, 2, '#969186');
      // Main wide crimson dairy barn
      p.rect(6, 20, 36, 18, '#8f221b');
      p.rect(7, 21, 34, 16, '#b52f26');
      for (let x = 10; x <= 38; x += 4) {
        p.line(x, 21, x, 37, '#7d1c16');
      }
      // White vertical trim & side windows
      p.rect(6, 20, 2, 18, '#fff7e6');
      p.rect(40, 20, 2, 18, '#e8dac0');
      p.rect(10, 26, 4, 5, '#3b2314');
      p.rect(11, 27, 2, 3, '#ffe48c');
      p.rect(34, 26, 4, 5, '#3b2314');
      p.rect(35, 27, 2, 3, '#ffe48c');
      // Grand sliding center double doors
      p.rect(16, 25, 16, 13, '#6e1914');
      p.rect(17, 26, 14, 12, '#8c221b');
      p.rect(15, 24, 18, 2, '#fff7e6');
      p.rect(23, 26, 2, 12, '#fff7e6');
      p.line(17, 26, 23, 37, '#f7edd5');
      p.line(23, 26, 17, 37, '#f7edd5');
      p.line(25, 26, 31, 37, '#f7edd5');
      p.line(31, 26, 25, 37, '#f7edd5');
      // Gambrel (classic Dutch dairy) roof
      p.rect(4, 18, 40, 3, '#47362b');
      p.rect(6, 15, 36, 3, '#5c4738');
      p.rect(10, 12, 28, 3, '#47362b');
      p.rect(15, 10, 18, 2, '#6e5543');
      // White gable hayloft face + cupola
      p.rect(16, 14, 16, 7, '#b52f26');
      p.rect(20, 15, 8, 5, '#331d12');
      p.rect(21, 16, 6, 3, '#f2c14e');
      p.rect(21, 5, 6, 5, '#fff7e6');
      p.rect(22, 6, 4, 3, '#5c4738');
      p.rect(20, 4, 8, 2, '#7d1c16');
      p.px(24, 2, '#ffd447');
      p.px(24, 3, '#ffd447');
      p.outline('#21130c');
      break;
    }

    case 'grand_barn':
    default: {
      drawGroundShadow(p, 24, 42, 22, 5.2);
      // Cut-stone royal foundation
      p.rect(3, 38, 42, 4, '#5c5852');
      p.rect(4, 38, 40, 2, '#8f8a80');
      // Twin side wings
      p.rect(4, 24, 10, 14, '#6e1b2d');
      p.rect(5, 25, 8, 12, '#8c243b');
      p.rect(34, 24, 10, 14, '#6e1b2d');
      p.rect(35, 25, 8, 12, '#8c243b');
      // Side wing roofs
      p.rect(3, 21, 11, 3, '#3c4959');
      p.rect(5, 19, 9, 2, '#54667a');
      p.rect(34, 21, 11, 3, '#3c4959');
      p.rect(34, 19, 9, 2, '#54667a');
      // Side wing arched windows
      p.rect(7, 28, 4, 5, '#ffe885');
      p.rect(37, 28, 4, 5, '#ffe885');
      // Towering central heritage hall
      p.rect(13, 18, 22, 20, '#7d1c32');
      p.rect(14, 19, 20, 18, '#a32642');
      // Gold & cream architectural columns
      p.rect(13, 18, 2, 20, '#fff4d6');
      p.rect(33, 18, 2, 20, '#ebdab2');
      // Grand arched central doorway with gilded trim
      p.rect(18, 25, 12, 13, '#521120');
      p.rect(19, 26, 10, 12, '#69172a');
      p.rect(17, 24, 14, 2, '#f5c23b');
      p.rect(23, 26, 2, 12, '#fff4d6');
      p.line(19, 27, 23, 37, '#f5c23b');
      p.line(23, 27, 19, 37, '#f5c23b');
      p.line(25, 27, 29, 37, '#f5c23b');
      p.line(29, 27, 25, 37, '#f5c23b');
      // Upper rose loft window
      p.ellipse(24, 20, 3, 2.5, '#f5c23b');
      p.ellipse(24, 20, 2, 1.5, '#fff4b8');
      // Slate-blue grand gambrel roof
      p.rect(11, 15, 26, 3, '#2f3a47');
      p.rect(13, 12, 22, 3, '#445466');
      p.rect(17, 10, 14, 2, '#5c7087');
      // Golden clocktower cupola & weathervane
      p.rect(20, 5, 8, 5, '#fff4d6');
      p.rect(21, 6, 6, 3, '#3c4959');
      p.rect(23, 7, 2, 2, '#ffd954');
      p.rect(19, 4, 10, 2, '#d99e1e');
      p.rect(22, 2, 4, 2, '#ffe066');
      p.px(24, 1, '#fff6b8');
      p.outline('#1f1116');
      break;
    }
  }

  const url = p.toDataURL();
  if (url) spriteCache.set(key, url);
  return url;
}

const LARGE_ANIMAL_IDS = new Set([
  'cow',
  'alpaca',
  'donkey',
  'horse',
  'buffalo',
  'highlandbull',
]);

export function getAnimalSpriteUrl(
  animalId: string,
  stage: 'baby' | 'growing' | 'mature'
): string {
  const key = `animal:${animalId}:${stage}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const isLarge = LARGE_ANIMAL_IDS.has(animalId);
  const w = isLarge ? 40 : 32;
  const h = isLarge ? 40 : 32;
  const p = createPainter(w, h);
  const cx = Math.floor(w / 2);
  const by = h - 5;

  // Scale factors for baby vs growing vs mature
  const scale = stage === 'baby' ? 0.68 : stage === 'growing' ? 0.85 : 1.0;
  const sx = (dx: number) => cx + dx * scale;
  const sy = (dy: number) => by - dy * scale;
  const sr = (r: number) => Math.max(1.2, r * scale);

  // Subtle cozy straw nest under baby animals
  if (stage === 'baby') {
    p.ellipse(cx, by + 1, isLarge ? 10 : 8, 2.8, '#b88628');
    p.ellipse(cx, by, isLarge ? 8 : 6.5, 2, '#e8bc4a');
  } else {
    drawGroundShadow(p, cx, by + 1, (isLarge ? 13 : 9) * scale, 3.2 * scale);
  }

  switch (animalId) {
    case 'chicken': {
      if (stage === 'baby') {
        // Fluffy golden chick
        p.line(cx - 2, by - 1, cx - 2, by + 1, '#d97818');
        p.line(cx + 2, by - 1, cx + 2, by + 1, '#d97818');
        p.ellipse(cx, by - 5, 5, 4.5, '#e8ae20');
        p.ellipse(cx, by - 6, 4.2, 3.6, '#ffd64d');
        p.ellipse(cx - 1, by - 7, 2.2, 1.8, '#fff29e');
        p.px(cx + 2, by - 7, '#1c1510');
        p.rect(cx + 4, by - 6, 2, 1, '#e8681a');
      } else {
        // Legs
        p.line(sx(-2.5), sy(0), sx(-2.5), sy(4), '#d97818');
        p.line(sx(2.5), sy(0), sx(2.5), sy(4), '#d97818');
        // Tail feathers
        p.ellipse(sx(-7), sy(10), sr(3.5), sr(4.5), '#d4c3a3');
        p.ellipse(sx(-8), sy(12), sr(2.5), sr(3.5), '#fff7e6');
        // Plump body + wing
        p.ellipse(sx(-0.5), sy(8), sr(7.2), sr(5.5), '#d9cbb2');
        p.ellipse(sx(-0.5), sy(9), sr(6.4), sr(4.6), '#fff7e6');
        p.ellipse(sx(-1), sy(8.5), sr(4.2), sr(2.8), '#e6d6bc');
        // Head + red comb & wattle
        p.ellipse(sx(5), sy(14), sr(4.0), sr(3.8), '#fff7e6');
        p.rect(Math.round(sx(3)), Math.round(sy(19)), Math.max(2, Math.round(4 * scale)), Math.max(2, Math.round(3 * scale)), '#d62828');
        p.px(sx(6.5), sy(14.5), '#1c1510');
        p.rect(Math.round(sx(8.2)), Math.round(sy(14)), 3, 2, '#f09418');
        if (stage === 'mature') {
          p.rect(Math.round(sx(6.5)), Math.round(sy(11.5)), 2, 2, '#d62828');
        }
      }
      p.outline('#261910');
      break;
    }

    case 'duck': {
      p.line(sx(-2.5), sy(0), sx(-2.5), sy(3), '#e06d14');
      p.line(sx(2.5), sy(0), sx(2.5), sy(3), '#e06d14');
      const bodyDark = stage === 'baby' ? '#d49d20' : '#7a5a3a';
      const bodyLight = stage === 'baby' ? '#f7d14d' : '#a8845c';
      const headColor = stage === 'baby' ? '#ffe066' : '#1f7a4d';
      const headHi = stage === 'baby' ? '#fff3a8' : '#35b372';
      p.ellipse(sx(-1), sy(7), sr(7.5), sr(4.8), bodyDark);
      p.ellipse(sx(-0.5), sy(8), sr(6.4), sr(3.8), bodyLight);
      if (stage !== 'baby') {
        p.ellipse(sx(-2), sy(7.5), sr(4.2), sr(2.4), '#4d7aa8');
        // White collar ring
        p.rect(Math.round(sx(3)), Math.round(sy(11)), Math.max(2, Math.round(4 * scale)), 2, '#fff8eb');
      }
      p.ellipse(sx(5), sy(14), sr(4.2), sr(3.8), headColor);
      p.ellipse(sx(4.5), sy(15), sr(2.4), sr(2.0), headHi);
      p.px(sx(6.5), sy(14.5), '#181410');
      p.rect(Math.round(sx(8)), Math.round(sy(13.5)), Math.max(3, Math.round(4 * scale)), 2, '#f2871b');
      p.outline('#1c1b14');
      break;
    }

    case 'rabbit': {
      // Fluffy round angora bunny
      p.ellipse(sx(-7), sy(6), sr(2.8), sr(2.8), '#fff8f2');
      p.ellipse(sx(-1), sy(7), sr(7.0), sr(5.5), '#d4c8c0');
      p.ellipse(sx(-1), sy(8), sr(6.2), sr(4.8), '#faf2eb');
      p.ellipse(sx(5), sy(12), sr(4.4), sr(4.2), '#faf2eb');
      // Long ears with pink inner lining
      p.ellipse(sx(3), sy(19), sr(1.8), sr(5.2), '#f2e6dc');
      p.ellipse(sx(3), sy(18.5), sr(0.9), sr(3.4), '#f2a2b5');
      p.ellipse(sx(6.5), sy(18.5), sr(1.8), sr(4.8), '#faf2eb');
      p.ellipse(sx(6.5), sy(18), sr(0.9), sr(3.1), '#f2a2b5');
      // Feet, eye, pink nose
      p.ellipse(sx(-4), sy(2.2), sr(3.0), sr(1.6), '#e3d6cc');
      p.ellipse(sx(4), sy(2.2), sr(2.8), sr(1.6), '#f2e6dc');
      p.px(sx(6.8), sy(13), '#241518');
      p.px(sx(8.8), sy(11.5), '#e87690');
      p.outline('#291c1e');
      break;
    }

    case 'goat': {
      // Legs & dark hooves
      for (const lx of [-5, -2.5, 3, 5.5]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(6)), 2, Math.max(3, Math.round(6 * scale)), '#a89379');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 2, 2, '#3d3026');
      }
      // Tail + lean alpine body
      p.rect(Math.round(sx(-8.5)), Math.round(sy(12)), 2, 3, '#e8dcc8');
      p.ellipse(sx(-0.5), sy(9.5), sr(7.5), sr(4.8), '#b59d82');
      p.ellipse(sx(-0.5), sy(10.5), sr(6.5), sr(3.8), '#ede2cf');
      p.ellipse(sx(-2), sy(10), sr(3.5), sr(2.5), '#8c7258');
      // Neck & head
      p.ellipse(sx(6), sy(14.5), sr(4.2), sr(3.6), '#ede2cf');
      p.ellipse(sx(8.5), sy(13.5), sr(2.4), sr(2.0), '#d6c4aa');
      // Beard & horns (horns grow as it matures)
      if (stage !== 'baby') {
        p.line(sx(5), sy(17.5), sx(2.5), sy(22), '#695645');
        p.line(sx(7), sy(17.5), sx(5.5), sy(21.5), '#826b56');
        p.rect(Math.round(sx(7.5)), Math.round(sy(11)), 2, Math.max(2, Math.round(3 * scale)), '#d6c4aa');
      }
      p.px(sx(7.2), sy(15), '#1c1510');
      p.outline('#241a12');
      break;
    }

    case 'sheep': {
      // Dark legs
      for (const lx of [-5, -2.5, 2.5, 5]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(5)), 2, Math.max(3, Math.round(5 * scale)), '#3b3532');
      }
      // Fluffy cloud wool clusters
      p.ellipse(sx(-4), sy(10), sr(5.0), sr(4.6), '#d6cec2');
      p.ellipse(sx(2), sy(10), sr(5.2), sr(4.8), '#ded6ca');
      p.ellipse(sx(-1), sy(13), sr(5.5), sr(4.5), '#f7f2e8');
      p.ellipse(sx(-4), sy(11.5), sr(4.0), sr(3.6), '#fffdf7');
      p.ellipse(sx(2), sy(12), sr(4.2), sr(3.6), '#fffdf7');
      // Dark face + cute floppy ears + wool crown
      p.ellipse(sx(7.5), sy(11.5), sr(3.8), sr(3.4), '#3d3633');
      p.ellipse(sx(5.5), sy(13), sr(2.2), sr(1.3), '#524945');
      p.ellipse(sx(6.8), sy(14.5), sr(2.6), sr(1.8), '#fffdf7');
      p.px(sx(8.8), sy(12), '#ffffff');
      p.px(sx(9.2), sy(12), '#171311');
      p.outline('#211c1a');
      break;
    }

    case 'pig': {
      // Curly tail
      p.px(sx(-9), sy(10), '#d66b7d');
      p.px(sx(-10), sy(11), '#f294a4');
      // Sturdy trotters
      for (const lx of [-5.5, -2.5, 2.5, 5.5]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(5)), 2, Math.max(3, Math.round(5 * scale)), '#e08294');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 2, 2, '#4a3538');
      }
      // Plump rosy body + Berkshire dark saddle spot
      p.ellipse(sx(-0.5), sy(9.5), sr(8.2), sr(5.8), '#d97588');
      p.ellipse(sx(-0.5), sy(10.5), sr(7.2), sr(4.8), '#f7a6b4');
      p.ellipse(sx(-2.5), sy(11), sr(3.5), sr(2.8), '#594247');
      // Head, floppy ears, oval snout
      p.ellipse(sx(6.8), sy(11.5), sr(4.4), sr(4.0), '#f7a6b4');
      p.ellipse(sx(5.5), sy(15.5), sr(2.0), sr(1.8), '#d97588');
      p.ellipse(sx(10.5), sy(10.5), sr(2.4), sr(2.0), '#ffbdc8');
      p.px(sx(10), sy(10.5), '#7a3342');
      p.px(sx(11.2), sy(10.5), '#7a3342');
      p.px(sx(7.8), sy(12.5), '#1c1214');
      p.outline('#2b181d');
      break;
    }

    case 'cow': {
      // Sturdy legs & hooves
      for (const lx of [-8, -4.5, 3.5, 7]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(7)), 3, Math.max(4, Math.round(7 * scale)), '#e8e2d5');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 3, 2, '#332d29');
      }
      // Tail + pink udder
      p.line(sx(-11), sy(13), sx(-13), sy(8), '#d9d2c5');
      p.px(sx(-13), sy(7), '#2e2b29');
      if (stage === 'mature') {
        p.ellipse(sx(-3), sy(6.2), sr(3.4), sr(2.2), '#f5a9b8');
      }
      // Large dairy cow torso (white with iconic Holstein black spots)
      p.ellipse(sx(-1), sy(12.5), sr(10.5), sr(6.8), '#ded7c8');
      p.ellipse(sx(-1), sy(13.5), sr(9.6), sr(5.8), '#fcfaf2');
      p.ellipse(sx(-5), sy(14.5), sr(4.2), sr(3.2), '#2b2b30');
      p.ellipse(sx(2), sy(11.5), sr(3.6), sr(2.6), '#2b2b30');
      // Head + pink muzzle + horns + brass cowbell
      p.ellipse(sx(9.5), sy(16.5), sr(5.2), sr(4.6), '#fcfaf2');
      p.ellipse(sx(8.2), sy(18), sr(2.8), sr(2.4), '#2b2b30');
      p.ellipse(sx(12.8), sy(14.8), sr(3.2), sr(2.6), '#f5b0bd');
      p.px(sx(12.2), sy(14.8), '#8a4654');
      p.px(sx(13.8), sy(14.8), '#8a4654');
      p.px(sx(10.5), sy(17.5), '#171412');
      if (stage !== 'baby') {
        p.rect(Math.round(sx(7)), Math.round(sy(21.5)), 2, 3, '#d6c39c');
        p.rect(Math.round(sx(10.5)), Math.round(sy(21.5)), 2, 3, '#d6c39c');
      }
      if (stage === 'mature') {
        // Golden meadow cowbell
        p.rect(Math.round(sx(7)), Math.round(sy(11.5)), 3, 3, '#f2bd2e');
        p.px(sx(8), sy(12.5), '#fff2a6');
      }
      p.outline('#1f1a18');
      break;
    }

    case 'alpaca': {
      // Slender golden legs
      for (const lx of [-6.5, -3.5, 2.5, 5.5]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(7)), 2, Math.max(4, Math.round(7 * scale)), '#b58438');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 2, 2, '#4a3518');
      }
      // Plush golden fleece body
      p.ellipse(sx(-1.5), sy(12), sr(9.0), sr(5.8), '#c79238');
      p.ellipse(sx(-1.5), sy(13), sr(8.2), sr(5.0), '#f0c467');
      p.ellipse(sx(-3.5), sy(14), sr(4.5), sr(3.2), '#ffe39e');
      // Tall graceful fluffy neck
      p.ellipse(sx(6.5), sy(18.5), sr(3.6), sr(6.8), '#e6b450');
      p.ellipse(sx(6.2), sy(19), sr(2.6), sr(5.8), '#fad67d');
      // Cute head + tall perky ears
      p.ellipse(sx(8.5), sy(24.5), sr(4.2), sr(3.4), '#fad67d');
      p.ellipse(sx(11.2), sy(23.8), sr(2.2), sr(1.8), '#fff2cc');
      p.ellipse(sx(6.5), sy(29), sr(1.5), sr(3.2), '#d9a443');
      p.ellipse(sx(9.2), sy(29), sr(1.5), sr(3.2), '#f0c467');
      p.px(sx(9.8), sy(25), '#1c1510');
      p.outline('#291c0f');
      break;
    }

    case 'donkey': {
      // Sturdy grey legs
      for (const lx of [-7.5, -4, 3.5, 7]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(7.5)), 3, Math.max(4, Math.round(7.5 * scale)), '#636873');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 3, 2, '#282a30');
      }
      // Tail + sturdy pack donkey torso
      p.line(sx(-10.5), sy(13), sx(-13), sy(7), '#525761');
      p.ellipse(sx(-1), sy(12.5), sr(9.8), sr(5.8), '#666b78');
      p.ellipse(sx(-1), sy(13.5), sr(8.8), sr(4.8), '#8a91a1');
      p.ellipse(sx(-1), sy(10), sr(6.2), sr(2.5), '#b8bec9');
      // Neck, dark mane, head, pale muzzle, long ears
      p.ellipse(sx(7), sy(17), sr(4.0), sr(5.2), '#7c8291');
      p.line(sx(4.5), sy(17), sx(6.5), sy(22.5), '#2f323b');
      p.ellipse(sx(10), sy(21), sr(4.6), sr(3.4), '#8a91a1');
      p.ellipse(sx(13.2), sy(19.8), sr(2.4), sr(2.0), '#d9dde6');
      p.ellipse(sx(7.2), sy(26.5), sr(1.6), sr(4.5), '#666b78');
      p.ellipse(sx(9.8), sy(26.2), sr(1.6), sr(4.2), '#8a91a1');
      p.px(sx(10.8), sy(21.5), '#17181c');
      p.outline('#1c1e24');
      break;
    }

    case 'horse': {
      // Majestic tall chestnut Shire horse with feathered white hooves
      for (const lx of [-8, -4.5, 4, 7.5]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(9)), 3, Math.max(5, Math.round(9 * scale)), '#733519');
        p.rect(Math.round(sx(lx)), Math.round(sy(3)), 3, 3, '#f2eadc');
        p.rect(Math.round(sx(lx)), Math.round(sy(1)), 3, 2, '#2b1d16');
      }
      // Flowing dark tail
      p.ellipse(sx(-12), sy(13), sr(3.0), sr(6.5), '#2e1810');
      p.ellipse(sx(-11.5), sy(14), sr(2.0), sr(5.0), '#4a2619');
      // Powerful muscular torso
      p.ellipse(sx(-1), sy(14.5), sr(10.5), sr(6.2), '#7d391b');
      p.ellipse(sx(-1), sy(15.5), sr(9.5), sr(5.2), '#a85028');
      p.ellipse(sx(-2), sy(16.5), sr(6.0), sr(3.2), '#c96c3a');
      // Arched neck & flowing mane
      p.ellipse(sx(7.5), sy(20), sr(4.2), sr(6.5), '#9c4722');
      p.ellipse(sx(5), sy(21), sr(2.6), sr(6.0), '#2e1810');
      // Noble head + white blaze + ears
      p.ellipse(sx(11), sy(24.5), sr(5.2), sr(3.6), '#a85028');
      p.line(sx(12), sy(26), sx(14.8), sy(23), '#fff7eb');
      p.ellipse(sx(8.5), sy(28.5), sr(1.5), sr(2.8), '#7d391b');
      p.ellipse(sx(10.8), sy(28.5), sr(1.5), sr(2.8), '#a85028');
      p.px(sx(11.2), sy(25.2), '#17110d');
      p.outline('#21130c');
      break;
    }

    case 'buffalo': {
      // Heavy sturdy legs
      for (const lx of [-8.5, -4.5, 4, 8]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(7.5)), 3, Math.max(4, Math.round(7.5 * scale)), '#2e3340');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 3, 2, '#171921');
      }
      // Massive broad water buffalo body & shoulder hump
      p.ellipse(sx(-1), sy(13.5), sr(11.5), sr(7.2), '#2b303d');
      p.ellipse(sx(1), sy(15.5), sr(9.5), sr(6.2), '#41495c');
      p.ellipse(sx(2), sy(17), sr(6.5), sr(4.0), '#59637a');
      // Heavy lowered head + sweeping crescent horns
      p.ellipse(sx(10.5), sy(15), sr(5.4), sr(4.8), '#353b4a');
      p.ellipse(sx(13.2), sy(13.5), sr(2.8), sr(2.4), '#515a6e');
      if (stage !== 'baby') {
        p.line(sx(8), sy(19), sx(4), sy(24), '#c4b89d');
        p.line(sx(4), sy(24), sx(7), sy(26.5), '#ede4cf');
        p.line(sx(11.5), sy(19), sx(15), sy(23.5), '#c4b89d');
        p.line(sx(15), sy(23.5), sx(12.5), sy(26), '#ede4cf');
      }
      p.px(sx(11.8), sy(16), '#f5e8c4');
      p.px(sx(12.2), sy(16), '#121318');
      p.outline('#161820');
      break;
    }

    case 'highlandbull':
    default: {
      // Champion shaggy Highland Bull with sweeping ivory horns & golden sash
      for (const lx of [-8.5, -4.5, 4, 8]) {
        p.rect(Math.round(sx(lx)), Math.round(sy(7.5)), 3, Math.max(4, Math.round(7.5 * scale)), '#703014');
        p.rect(Math.round(sx(lx)), Math.round(sy(1.5)), 3, 2, '#29150c');
      }
      // Shaggy russet-amber coat
      p.ellipse(sx(-1), sy(13.5), sr(11.5), sr(7.4), '#7a3314');
      p.ellipse(sx(-1), sy(15), sr(10.4), sr(6.2), '#b34f1e');
      p.ellipse(sx(0), sy(16.5), sr(8.2), sr(4.6), '#d97230');
      // Shaggy fringe tufts along belly
      for (let fx = -8; fx <= 6; fx += 3) {
        p.rect(Math.round(sx(fx)), Math.round(sy(8)), 2, 3, '#8f3d18');
      }
      // Champion golden ribbon on mature bull
      if (stage === 'mature') {
        p.rect(Math.round(sx(3)), Math.round(sy(18)), 3, 7, '#f5c23b');
        p.rect(Math.round(sx(4)), Math.round(sy(18)), 1, 7, '#fff29e');
      }
      // Big shaggy head + sweeping ivory horns + nose ring
      p.ellipse(sx(10), sy(16.5), sr(5.8), sr(5.2), '#9c4319');
      p.ellipse(sx(10), sy(18.5), sr(5.2), sr(3.2), '#d97230');
      p.ellipse(sx(12.8), sy(14), sr(2.8), sr(2.2), '#692b12');
      if (stage !== 'baby') {
        p.line(sx(7), sy(20.5), sx(2.5), sy(25.5), '#ebe2cc');
        p.line(sx(2.5), sy(25.5), sx(4), sy(28.5), '#fffaf0');
        p.line(sx(12.5), sy(20.5), sx(17), sy(25.5), '#ebe2cc');
        p.line(sx(17), sy(25.5), sx(15.5), sy(28.5), '#fffaf0');
      }
      if (stage === 'mature') {
        p.ellipse(sx(13.5), sy(12.2), 1.6, 1.6, '#ffd447');
      }
      p.px(sx(11.5), sy(16.5), '#1c110b');
      p.outline('#24120a');
      break;
    }
  }

  const url = p.toDataURL();
  if (url) spriteCache.set(key, url);
  return url;
}

export type MimiMood = 'wave' | 'happy' | 'cheer' | 'guide' | 'farm';

// Petite, warm-hearted farmer Mimi (full-body 40x40 32-bit pixel sprite)
// Shoulder-length silver-gray hair, cozy overalls & apron, tiny daisy hairpin, short stature
export function getMimiSpriteUrl(mood: MimiMood = 'wave'): string {
  const key = `mimi:full:${mood}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const p = createPainter(40, 40);

  // Soft meadow ground shadow beneath her little garden boots
  drawGroundShadow(p, 20, 36.5, 7.5, 2.1);

  // Back layer of shoulder-length gray hair (flows gracefully to her shoulders)
  p.ellipse(20, 15.2, 7.8, 5.2, '#8d95a6');
  p.ellipse(13.2, 20.0, 2.7, 5.2, '#8d95a6');
  p.ellipse(26.8, 20.0, 2.7, 5.2, '#8d95a6');
  p.ellipse(12.8, 24.0, 2.3, 1.6, '#a5adbd');
  p.ellipse(27.2, 24.0, 2.3, 1.6, '#a5adbd');

  // Short denim pant cuffs & sturdy little brown garden boots (petite proportions)
  p.rect(16, 31, 3, 3, '#3b5d8f');
  p.rect(21, 31, 3, 3, '#3b5d8f');
  p.px(17, 32, '#537bb5');
  p.px(22, 32, '#537bb5');
  // Left & right boots
  p.rect(15, 34, 4, 2, '#633a1f');
  p.rect(21, 34, 4, 2, '#633a1f');
  p.px(16, 34, '#8c5632');
  p.px(22, 34, '#8c5632');

  // Compact farmer torso: sage gingham shirt + cozy blue denim overalls + cream apron
  p.ellipse(20, 26.8, 6.2, 4.4, '#4e9b85');
  p.ellipse(20, 26.2, 5.4, 3.6, '#6cbfa7');
  // Denim overalls body & straps
  p.rect(16, 25, 8, 7, '#466ca3');
  p.rect(17, 26, 6, 5, '#5b84bf');
  p.rect(16, 23, 2, 3, '#466ca3');
  p.rect(22, 23, 2, 3, '#466ca3');
  // Brass overall buttons
  p.px(17, 25, '#f5cc53');
  p.px(22, 25, '#f5cc53');
  // Cream collar & gardening apron with pocket
  p.rect(18, 23, 4, 1, '#faf3e1');
  p.rect(16, 28, 8, 4, '#f7efe0');
  p.rect(16, 31, 8, 1, '#dfd1b4');
  p.rect(18, 29, 4, 2, '#ebe0c8');

  // Arms & cozy farmer props by mood
  if (mood === 'wave') {
    // Left arm gently at side
    p.rect(13, 25, 2, 4, '#56a68f');
    p.px(13, 29, '#f5cba3');
    p.px(14, 29, '#f5cba3');
    // Right arm raised waving warmly
    p.line(25, 25, 29, 20, '#56a68f');
    p.line(25, 26, 29, 21, '#71c4ac');
    p.ellipse(30, 18.8, 1.7, 1.7, '#f7cfa8');
    p.px(31, 18, '#fde1c2');
  } else if (mood === 'cheer') {
    // Both arms raised joyfully with golden sparkles
    p.line(15, 25, 11, 20, '#56a68f');
    p.line(15, 26, 11, 21, '#71c4ac');
    p.ellipse(10, 18.8, 1.7, 1.7, '#f7cfa8');
    p.line(25, 25, 29, 20, '#56a68f');
    p.line(25, 26, 29, 21, '#71c4ac');
    p.ellipse(30, 18.8, 1.7, 1.7, '#f7cfa8');
  } else if (mood === 'happy') {
    // Arms holding a little woven harvest basket with a fresh radish
    p.rect(13, 25, 3, 3, '#56a68f');
    p.rect(24, 25, 3, 3, '#56a68f');
    p.rect(15, 27, 10, 5, '#b3753b');
    p.rect(16, 28, 8, 3, '#d69754');
    p.px(17, 29, '#9e622d');
    p.px(20, 29, '#9e622d');
    p.px(22, 29, '#9e622d');
    // Plump red radish + green sprouts peeking over basket rim
    p.ellipse(20, 26.5, 2.3, 1.8, '#e04658');
    p.px(19, 26, '#ff8594');
    p.px(19, 24, '#4ea847');
    p.px(20, 24, '#6ec95b');
    p.px(21, 24, '#4ea847');
    p.px(15, 28, '#f7cfa8');
    p.px(24, 28, '#f7cfa8');
  } else if (mood === 'guide') {
    // Left arm cradling her open wooden-bound farm almanac
    p.rect(13, 25, 2, 4, '#56a68f');
    p.rect(9, 24, 6, 6, '#9e5d2c');
    p.rect(10, 25, 4, 4, '#fff7e0');
    p.px(11, 26, '#877964');
    p.px(12, 26, '#877964');
    p.px(11, 28, '#877964');
    p.px(13, 27, '#f7cfa8');
    // Right arm pointing helpfully
    p.line(25, 25, 28, 22, '#56a68f');
    p.ellipse(29, 21, 1.5, 1.5, '#f7cfa8');
  } else {
    // 'farm': holding a cute watering can by her side at the meadow gate
    p.rect(13, 25, 2, 4, '#56a68f');
    p.px(13, 29, '#f5cba3');
    p.rect(25, 25, 2, 4, '#56a68f');
    p.px(26, 29, '#f5cba3');
    // Little sky-teal watering can
    p.rect(27, 29, 5, 4, '#4993b0');
    p.rect(28, 30, 3, 2, '#73bfd9');
    p.line(32, 31, 35, 28, '#4993b0');
    p.px(35, 28, '#c9edf7');
    p.line(27, 28, 30, 28, '#38748c');
  }

  // Warm round face overlapping collar cleanly
  p.ellipse(20, 18.6, 5.0, 4.4, '#f7cfa8');
  p.ellipse(20, 17.8, 4.2, 3.2, '#fce0be');
  // Soft cheek shading & rosy blush
  p.px(16, 20, '#f2949a');
  p.px(17, 20, '#f6aeb3');
  p.px(24, 20, '#f2949a');
  p.px(23, 20, '#f6aeb3');

  // Front hair: shoulder-length silver-gray locks framing both sides of her face + bangs
  p.ellipse(20, 13.4, 6.8, 2.9, '#c3cad8');
  p.ellipse(19.5, 12.6, 5.2, 1.7, '#e1e6f0');
  p.px(18, 12, '#f5f8fc');
  p.px(21, 12, '#f5f8fc');
  // Side-swept bangs
  p.rect(15, 14, 4, 2, '#ced5e2');
  p.rect(21, 14, 4, 2, '#c3cad8');
  p.px(20, 14, '#e6ebf5');
  // Side locks flowing down to shoulders
  p.rect(13, 15, 2, 9, '#bcc4d4');
  p.rect(14, 16, 1, 7, '#dce2ed');
  p.rect(25, 15, 2, 9, '#bcc4d4');
  p.rect(25, 16, 1, 7, '#dce2ed');
  // Soft rounded shoulder-tip curls
  p.px(13, 24, '#ced5e2');
  p.px(14, 24, '#e1e6f0');
  p.px(26, 24, '#ced5e2');
  p.px(25, 24, '#e1e6f0');

  // Sweet little golden daisy hairpin tucked by her left temple
  p.px(14, 13, '#fffdf0');
  p.px(16, 13, '#fffdf0');
  p.px(15, 12, '#fffdf0');
  p.px(15, 14, '#fffdf0');
  p.px(15, 13, '#f7c431');

  // Kind eyes, tiny round gold glasses, silver brows, and warm smile
  p.px(17, 16, '#8f97a8');
  p.px(18, 16, '#8f97a8');
  p.px(22, 16, '#8f97a8');
  p.px(23, 16, '#8f97a8');

  if (mood === 'happy' || mood === 'cheer') {
    // Joyful crescent smile eyes
    p.px(17, 18, '#2b1c17');
    p.px(18, 17, '#2b1c17');
    p.px(22, 17, '#2b1c17');
    p.px(23, 18, '#2b1c17');
    // Subtle gold glasses rim below
    p.px(19, 18, '#cfa13c');
    p.px(20, 18, '#cfa13c');
    p.px(21, 18, '#cfa13c');
    // Big warm smile
    p.px(18, 20, '#b05146');
    p.px(19, 21, '#b05146');
    p.px(20, 21, '#b05146');
    p.px(21, 21, '#b05146');
    p.px(22, 20, '#b05146');
  } else {
    // Bright kind eyes behind dainty gold reading glasses
    p.px(17, 18, '#261812');
    p.px(23, 18, '#261812');
    p.px(16, 19, '#d4a640');
    p.px(17, 19, '#d4a640');
    p.px(18, 19, '#d4a640');
    p.px(19, 18, '#c79634');
    p.px(20, 18, '#c79634');
    p.px(21, 18, '#c79634');
    p.px(22, 19, '#d4a640');
    p.px(23, 19, '#d4a640');
    p.px(24, 19, '#d4a640');
    // Gentle welcoming smile
    p.px(19, 21, '#a64d44');
    p.px(20, 21, '#a64d44');
    p.px(21, 21, '#a64d44');
  }

  p.outline('#2b2019');

  // Floating golden sparkles for 'cheer' (added after outline so they glow crisply)
  if (mood === 'cheer') {
    for (const [sx, sy] of [
      [10, 10],
      [30, 10],
      [20, 5],
    ]) {
      p.px(sx, sy, '#fff8b8');
      p.px(sx - 1, sy, '#ffd54a');
      p.px(sx + 1, sy, '#ffd54a');
      p.px(sx, sy - 1, '#ffd54a');
      p.px(sx, sy + 1, '#ffd54a');
    }
  }

  const url = p.toDataURL();
  if (url) spriteCache.set(key, url);
  return url;
}

// Cozy close-up 36x36 portrait of Mimi for speech bubbles, banners, and shop tips
export function getMimiPortraitUrl(mood: MimiMood = 'happy'): string {
  const key = `mimi:portrait:${mood}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const p = createPainter(36, 36);

  // Back layer of lush shoulder-length silver-gray hair
  p.ellipse(18, 15.5, 11.2, 8.8, '#8d95a8');
  p.ellipse(8.8, 21.5, 3.8, 7.2, '#8d95a8');
  p.ellipse(27.2, 21.5, 3.8, 7.2, '#8d95a8');
  p.ellipse(8.5, 26.8, 3.6, 2.5, '#a7b0c2');
  p.ellipse(27.5, 26.8, 3.6, 2.5, '#a7b0c2');

  // Cozy shoulders: sage gingham blouse + denim overall straps + cream collar
  p.ellipse(18, 32.5, 11.5, 6.2, '#4d9b85');
  p.ellipse(18, 31.8, 10.2, 4.8, '#6ec2aa');
  p.rect(12, 27, 3, 9, '#466ca3');
  p.rect(21, 27, 3, 9, '#466ca3');
  p.rect(13, 28, 1, 7, '#648ec9');
  p.rect(22, 28, 1, 7, '#648ec9');
  p.rect(14, 30, 8, 6, '#466ca3');
  p.rect(15, 31, 6, 5, '#5d87c4');
  // Brass buttons & cream collar
  p.rect(13, 30, 2, 2, '#f5cc53');
  p.rect(21, 30, 2, 2, '#f5cc53');
  p.ellipse(18, 26.8, 4.0, 2.2, '#faf2de');

  // Warm neck & kind face
  p.rect(16, 23, 4, 4, '#ebb98f');
  p.ellipse(18, 17.5, 7.4, 6.7, '#f7cfa8');
  p.ellipse(18, 16.5, 6.4, 5.2, '#fde2c2');
  // Soft rosy cheeks
  p.ellipse(12.8, 19.6, 1.7, 1.1, '#f2979d');
  p.ellipse(23.2, 19.6, 1.7, 1.1, '#f2979d');

  // Front hair crown, soft side-parted bangs, and shoulder-length silver waves
  p.ellipse(18, 9.8, 9.8, 4.4, '#c4cbd9');
  p.ellipse(17.5, 8.8, 7.8, 2.6, '#e2e7f2');
  p.ellipse(16, 8.0, 4.0, 1.2, '#f5f8fd');
  // Side-swept bangs
  p.ellipse(13.5, 11.8, 4.2, 2.0, '#d2d8e6');
  p.ellipse(22.5, 12.0, 3.8, 1.8, '#c4cbd9');
  // Flowing shoulder-length side waves framing her cheeks
  p.rect(8, 12, 3, 15, '#b6bfd1');
  p.rect(9, 13, 2, 13, '#d7dde9');
  p.rect(10, 15, 1, 9, '#edf1f8');
  p.rect(25, 12, 3, 15, '#b6bfd1');
  p.rect(25, 13, 2, 13, '#d7dde9');
  p.rect(25, 15, 1, 9, '#edf1f8');
  // Soft curled shoulder tips
  p.ellipse(9.4, 26.8, 2.4, 1.7, '#cfd6e4');
  p.ellipse(26.6, 26.8, 2.4, 1.7, '#cfd6e4');
  p.px(9, 26, '#eef2f9');
  p.px(27, 26, '#eef2f9');

  // Charming daisy hairpin tucked on the left side
  p.px(11, 10, '#fffdf2');
  p.px(13, 10, '#fffdf2');
  p.px(12, 9, '#fffdf2');
  p.px(12, 11, '#fffdf2');
  p.px(12, 10, '#f7c531');

  // Silver eyebrows
  p.line(12, 14, 15, 14, '#8c94a6');
  p.line(21, 14, 24, 14, '#8c94a6');

  // Round gold reading glasses (delicate frames + soft lens shine)
  p.rect(12, 16, 4, 3, '#eef6fc');
  p.rect(20, 16, 4, 3, '#eef6fc');
  // Gold rims
  p.line(12, 15, 15, 15, '#cfa03a');
  p.line(12, 19, 15, 19, '#cfa03a');
  p.line(11, 16, 11, 18, '#cfa03a');
  p.line(16, 16, 16, 18, '#cfa03a');
  p.line(20, 15, 23, 15, '#cfa03a');
  p.line(20, 19, 23, 19, '#cfa03a');
  p.line(19, 16, 19, 18, '#cfa03a');
  p.line(24, 16, 24, 18, '#cfa03a');
  p.line(17, 17, 18, 17, '#c79532');

  // Eyes inside glasses
  if (mood === 'happy' || mood === 'cheer') {
    // Happy curved smiling eyes
    p.px(13, 17, '#291b16');
    p.px(14, 16, '#291b16');
    p.px(15, 17, '#291b16');
    p.px(21, 17, '#291b16');
    p.px(22, 16, '#291b16');
    p.px(23, 17, '#291b16');
  } else {
    // Kind bright eyes with warm catchlight
    p.rect(13, 16, 2, 2, '#281a14');
    p.rect(21, 16, 2, 2, '#281a14');
    p.px(13, 16, '#ffffff');
    p.px(21, 16, '#ffffff');
  }

  // Gentle little nose & warm smile
  p.px(18, 19, '#e0a47b');
  if (mood === 'cheer' || mood === 'happy') {
    p.px(15, 21, '#ad4e44');
    p.line(16, 22, 20, 22, '#ad4e44');
    p.px(21, 21, '#ad4e44');
    p.line(17, 21, 19, 21, '#fff5f0');
  } else {
    p.px(16, 21, '#a84e45');
    p.line(17, 22, 19, 22, '#a84e45');
    p.px(20, 21, '#a84e45');
  }

  // Little waving hand peeking up in corner for 'wave'
  if (mood === 'wave') {
    p.ellipse(31.5, 24.5, 2.5, 2.6, '#f7cfa8');
    p.px(32, 23, '#fde2c2');
    p.rect(30, 27, 3, 4, '#56a68f');
  }

  p.outline('#2b2019');

  // Joyful golden sparkles for 'cheer'
  if (mood === 'cheer') {
    for (const [sx, sy] of [
      [5, 7],
      [31, 8],
    ]) {
      p.px(sx, sy, '#fff8b8');
      p.px(sx - 1, sy, '#ffd54a');
      p.px(sx + 1, sy, '#ffd54a');
      p.px(sx, sy - 1, '#ffd54a');
      p.px(sx, sy + 1, '#ffd54a');
    }
  }

  const url = p.toDataURL();
  if (url) spriteCache.set(key, url);
  return url;
}


