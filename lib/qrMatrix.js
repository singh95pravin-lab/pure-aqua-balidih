// Minimal spec-compliant QR Code Version 5-L (37x37, up to 106 UTF-8 bytes) generator for Canvas
// Zero external dependencies — works 100% offline in browser.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount) {
  let poly = [1];
  for (let i = 0; i < ecCount; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Version 5-L: size=37, 1 block, 108 data codewords, 26 EC codewords, alignment=[6,30]
const SIZE = 37;
const DATA_CW = 108;
const EC_CW = 26;

function encodeDataBytes(text) {
  const bytes = new TextEncoder().encode(text);
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(Math.min(bytes.length, 106), 8);
  for (let i = 0; i < Math.min(bytes.length, 106); i += 1) pushBits(bytes[i], 8);
  pushBits(0, Math.min(4, DATA_CW * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (codewords.length < DATA_CW) {
    codewords.push(pads[p % 2]);
    p += 1;
  }
  const ec = rsEncode(Uint8Array.from(codewords), EC_CW);
  return [...codewords, ...ec];
}

export function buildQrMatrix(text) {
  const codewords = encodeDataBytes(String(text || ""));
  const grid = Array.from({ length: SIZE }, () => new Int8Array(SIZE).fill(-1));
  const reserved = Array.from({ length: SIZE }, () => new Uint8Array(SIZE));

  const setFixed = (r, c, val) => {
    if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
      grid[r][c] = val;
      reserved[r][c] = 1;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE) continue;
        const inBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const isDark =
          !inBorder &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFixed(rr, cc, isDark ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, SIZE - 7);
  drawFinder(SIZE - 7, 0);

  // Alignment pattern at (30, 30) for Version 5
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const isDark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
      setFixed(30 + r, 30 + c, isDark ? 1 : 0);
    }
  }

  // Timing patterns
  for (let i = 8; i < SIZE - 8; i += 1) {
    setFixed(6, i, i % 2 === 0 ? 1 : 0);
    setFixed(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Dark module + reserve format info areas
  setFixed(SIZE - 8, 8, 1);
  for (let i = 0; i < 9; i += 1) {
    if (!reserved[8][i]) setFixed(8, i, 0);
    if (!reserved[i][8]) setFixed(i, 8, 0);
  }
  for (let i = 0; i < 8; i += 1) {
    if (!reserved[8][SIZE - 1 - i]) setFixed(8, SIZE - 1 - i, 0);
    if (!reserved[SIZE - 1 - i][8]) setFixed(SIZE - 1 - i, 8, 0);
  }

  // Place data + EC bits in zigzag
  const allBits = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b -= 1) allBits.push((cw >> b) & 1);
  }
  let bitIdx = 0;
  let up = true;
  for (let col = SIZE - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < SIZE; i += 1) {
      const r = up ? SIZE - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx] : 0;
          bitIdx += 1;
          // Mask pattern 0: (r + c) % 2 === 0
          const masked = ((r + c) % 2 === 0) ? bit ^ 1 : bit;
          grid[r][c] = masked;
        }
      }
    }
    up = !up;
  }

  // Format info for EC Level L (01) + Mask 0 (000) -> 15-bit BCH(15,5) masked with 0x5412 = 0b111011111000100 (0x77C4)
  const fmt = 0x77c4;
  for (let i = 0; i <= 5; i += 1) {
    const bit = (fmt >> (14 - i)) & 1;
    grid[8][i] = bit;
    grid[SIZE - 1 - i][8] = bit;
  }
  grid[8][7] = (fmt >> 8) & 1;
  grid[8][8] = (fmt >> 7) & 1;
  grid[7][8] = (fmt >> 6) & 1;
  for (let i = 0; i < 6; i += 1) {
    grid[5 - i][8] = (fmt >> (5 - i)) & 1;
  }
  for (let i = 0; i < 8; i += 1) {
    grid[8][SIZE - 8 + i] = (fmt >> (7 - i)) & 1;
  }

  return grid;
}

export function drawQrToCanvas(ctx, text, x, y, sizePx, darkColor = "#0f172a", lightColor = "#ffffff") {
  const matrix = buildQrMatrix(text);
  const n = matrix.length;
  const cell = Math.floor(sizePx / (n + 2));
  const total = cell * (n + 2);
  const ox = x + Math.floor((sizePx - total) / 2);
  const oy = y + Math.floor((sizePx - total) / 2);

  ctx.fillStyle = lightColor;
  ctx.fillRect(x, y, sizePx, sizePx);

  ctx.fillStyle = darkColor;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c] === 1) {
        ctx.fillRect(ox + (c + 1) * cell, oy + (r + 1) * cell, cell, cell);
      }
    }
  }
}
