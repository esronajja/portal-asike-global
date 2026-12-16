/* =========================================================================
 * ASIKE-OS Offline QR Code Generator (Pure JS, ISO/IEC 18004 Byte Mode, ECC L)
 * Zero External Dependency - Works 100% Offline, GitHub Pages & InfinityFree
 * Developed for MV. ASIKE GLOBAL by ESRON STEPANUS
 * ========================================================================= */
(function (global) {
  'use strict';

  // GF(256) log & antilog tables (primitive polynomial 0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return Array.from(res.slice(data.length));
  }

  // Version table for ECC Level L: [version, size, totalDataCW, ecPerBlock, blocks1, dataCW1, blocks2, dataCW2, alignCoords]
  const VERSIONS = [
    null,
    { v: 1,  sz: 21, cap: 19,  ec: 7,  b1: 1, d1: 19, b2: 0, d2: 0,  align: [] },
    { v: 2,  sz: 25, cap: 34,  ec: 10, b1: 1, d1: 34, b2: 0, d2: 0,  align: [6, 18] },
    { v: 3,  sz: 29, cap: 55,  ec: 15, b1: 1, d1: 55, b2: 0, d2: 0,  align: [6, 22] },
    { v: 4,  sz: 33, cap: 80,  ec: 20, b1: 1, d1: 80, b2: 0, d2: 0,  align: [6, 26] },
    { v: 5,  sz: 37, cap: 108, ec: 26, b1: 1, d1: 108,b2: 0, d2: 0,  align: [6, 30] },
    { v: 6,  sz: 41, cap: 136, ec: 18, b1: 2, d1: 68, b2: 0, d2: 0,  align: [6, 34] },
    { v: 7,  sz: 45, cap: 156, ec: 20, b1: 2, d1: 78, b2: 0, d2: 0,  align: [6, 22, 38] },
    { v: 8,  sz: 49, cap: 194, ec: 24, b1: 2, d1: 97, b2: 0, d2: 0,  align: [6, 24, 42] },
    { v: 9,  sz: 53, cap: 232, ec: 30, b1: 2, d1: 116,b2: 0, d2: 0,  align: [6, 26, 46] },
    { v: 10, sz: 57, cap: 274, ec: 18, b1: 2, d1: 68, b2: 2, d2: 69, align: [6, 28, 50] }
  ];

  // Version info bits for v7..v10 (18-bit Golay code)
  const VER_BITS = {
    7:  0x07c94,
    8:  0x085bc,
    9:  0x09a99,
    10: 0x0a4d3
  };

  // Format info for ECC Level L (01), Mask 0..7
  const FORMAT_L = [
    0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976
  ];

  function toUtf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function makeMatrix(text) {
    let bytes = toUtf8Bytes(String(text || 'MV. ASIKE GLOBAL'));
    // Truncate safely if > max v10 capacity (271 bytes)
    if (bytes.length > 270) bytes = bytes.slice(0, 270);

    let ver = null;
    for (let i = 1; i < VERSIONS.length; i++) {
      const lenBits = VERSIONS[i].v >= 10 ? 16 : 8;
      const neededBytes = Math.ceil((4 + lenBits + bytes.length * 8) / 8);
      if (neededBytes <= VERSIONS[i].cap) {
        ver = VERSIONS[i];
        break;
      }
    }
    if (!ver) ver = VERSIONS[10];

    // Encode bit stream (Mode 0100 = Byte)
    const bits = [];
    function pushBits(val, count) {
      for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver.v >= 10 ? 16 : 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const totalDataBits = ver.cap * 8;
    const term = Math.min(4, totalDataBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCW = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCW.push(b);
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (dataCW.length < ver.cap) {
      dataCW.push(pads[pIdx % 2]);
      pIdx++;
    }

    // Split into blocks & compute RS ECC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < ver.b1; b++) {
      const blk = dataCW.slice(offset, offset + ver.d1);
      offset += ver.d1;
      dataBlocks.push(blk);
      ecBlocks.push(rsCompute(blk, ver.ec));
    }
    for (let b = 0; b < ver.b2; b++) {
      const blk = dataCW.slice(offset, offset + ver.d2);
      offset += ver.d2;
      dataBlocks.push(blk);
      ecBlocks.push(rsCompute(blk, ver.ec));
    }

    // Interleave data and EC codewords
    const finalCW = [];
    const maxDataLen = Math.max(ver.d1, ver.d2);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) finalCW.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ver.ec; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        finalCW.push(ecBlocks[b][i]);
      }
    }

    const sz = ver.sz;
    const mat = Array.from({ length: sz }, () => new Int8Array(sz));
    const isFunc = Array.from({ length: sz }, () => new Uint8Array(sz));

    function setMod(r, c, val, fn) {
      if (r < 0 || c < 0 || r >= sz || c >= sz) return;
      mat[r][c] = val ? 1 : 0;
      if (fn) isFunc[r][c] = 1;
    }

    // Finder patterns + separators
    function drawFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= sz || cc >= sz) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setMod(rr, cc, inOuter && (border || inner), true);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, sz - 7);
    drawFinder(sz - 7, 0);

    // Alignment patterns
    const coords = ver.align;
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        const cr = coords[i], cc = coords[j];
        if (isFunc[cr][cc]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setMod(cr + dr, cc + dc, on, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < sz - 8; i++) {
      if (!isFunc[6][i]) setMod(6, i, i % 2 === 0, true);
      if (!isFunc[i][6]) setMod(i, 6, i % 2 === 0, true);
    }

    // Dark module & reserve format info areas
    setMod(sz - 8, 8, 1, true);
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) isFunc[8][i] = 1;
      if (!isFunc[i][8]) isFunc[i][8] = 1;
    }
    for (let i = sz - 8; i < sz; i++) {
      if (!isFunc[8][i]) isFunc[8][i] = 1;
      if (!isFunc[i][8]) isFunc[i][8] = 1;
    }

    // Version info areas for v >= 7
    if (ver.v >= 7) {
      const vb = VER_BITS[ver.v];
      for (let i = 0; i < 18; i++) {
        const bit = (vb >> i) & 1;
        const r = Math.floor(i / 3);
        const c = sz - 11 + (i % 3);
        setMod(r, c, bit, true);
        setMod(c, r, bit, true);
      }
    }

    // Place data bits (zigzag upwards/downwards)
    const allBits = [];
    for (let i = 0; i < finalCW.length; i++) {
      for (let b = 7; b >= 0; b--) allBits.push((finalCW[i] >> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let right = sz - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < sz; step++) {
        const r = upward ? sz - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (!isFunc[r][c]) {
            const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
            // Apply Mask 0: (r + c) % 2 === 0
            const masked = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
            mat[r][c] = masked;
          }
        }
      }
      upward = !upward;
    }

    // Write Format Info for ECC L, Mask 0
    const fmt = FORMAT_L[0];
    for (let i = 0; i <= 5; i++) setMod(8, i, (fmt >> (14 - i)) & 1, true);
    setMod(8, 7, (fmt >> 8) & 1, true);
    setMod(8, 8, (fmt >> 7) & 1, true);
    setMod(7, 8, (fmt >> 6) & 1, true);
    for (let i = 9; i < 15; i++) setMod(14 - i, 8, (fmt >> (14 - i)) & 1, true);

    for (let i = 0; i < 8; i++) setMod(8, sz - 1 - i, (fmt >> i) & 1, true);
    for (let i = 8; i < 15; i++) setMod(sz - 15 + i, 8, (fmt >> i) & 1, true);
    setMod(sz - 8, 8, 1, true);

    return mat;
  }

  function renderSVG(text, sizePx) {
    const mat = makeMatrix(text);
    const n = mat.length;
    const quiet = 3;
    const total = n + quiet * 2;
    const px = sizePx || 110;
    let paths = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) {
          paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths}" fill="#000000"/></svg>`;
  }

  global.AsikeQR = { makeMatrix, renderSVG };
})(window);
