/* =========================================================================
 * ASIKE-OS v5.5 — Ultra-Scan Offline QR Code Engine
 * ISO/IEC 18004 Auto Alphanumeric Mode (0010) / Byte Mode (0100)
 * ECC Level M (15% Recovery) | Auto Best-Mask (0..7) | Zero-Seam High-DPI PNG & SVG
 * Ultra-Short 38-char URLs pack into QR Version 2 (25x25 EXTRA-LARGE sharp blocks!)
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const ALNUM_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  const ALNUM_MAP = {};
  for (let i = 0; i < ALNUM_CHARS.length; i++) ALNUM_MAP[ALNUM_CHARS[i]] = i;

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

  function rsCompute(data, ecLen) {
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
    const res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < poly.length; j++) {
          res[i + j] ^= gfMul(poly[j], coef);
        }
      }
    }
    return Array.from(res.slice(data.length));
  }

  // ISO/IEC 18004 Version Table for ECC Level M (Versions 1..10)
  const VERSIONS_M = [
    null,
    { v: 1,  sz: 21, cap: 16,  ec: 10, b1: 1, d1: 16, b2: 0, d2: 0,  align: [] },
    { v: 2,  sz: 25, cap: 28,  ec: 16, b1: 1, d1: 28, b2: 0, d2: 0,  align: [6, 18] },
    { v: 3,  sz: 29, cap: 44,  ec: 26, b1: 1, d1: 44, b2: 0, d2: 0,  align: [6, 22] },
    { v: 4,  sz: 33, cap: 64,  ec: 18, b1: 2, d1: 32, b2: 0, d2: 0,  align: [6, 26] },
    { v: 5,  sz: 37, cap: 86,  ec: 24, b1: 2, d1: 43, b2: 0, d2: 0,  align: [6, 30] },
    { v: 6,  sz: 41, cap: 108, ec: 16, b1: 4, d1: 27, b2: 0, d2: 0,  align: [6, 34] },
    { v: 7,  sz: 45, cap: 124, ec: 18, b1: 4, d1: 31, b2: 0, d2: 0,  align: [6, 22, 38] },
    { v: 8,  sz: 49, cap: 154, ec: 22, b1: 2, d1: 38, b2: 2, d2: 39, align: [6, 24, 42] },
    { v: 9,  sz: 53, cap: 182, ec: 22, b1: 3, d1: 36, b2: 2, d2: 37, align: [6, 26, 46] },
    { v: 10, sz: 57, cap: 216, ec: 26, b1: 4, d1: 43, b2: 1, d2: 44, align: [6, 28, 50] }
  ];

  const VER_BITS = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };
  const FORMAT_M = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];

  const MASK_FNS = [
    (r, c) => (r + c) % 2 === 0,
    (r, c) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  function isPureAlnum(str) {
    for (let i = 0; i < str.length; i++) {
      if (ALNUM_MAP[str[i]] === undefined) return false;
    }
    return str.length > 0;
  }

  function toUtf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function penaltyScore(mat, sz) {
    let score = 0;
    let dark = 0;
    for (let r = 0; r < sz; r++) {
      let run = 1;
      dark += mat[r][0];
      for (let c = 1; c < sz; c++) {
        dark += mat[r][c];
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let c = 0; c < sz; c++) {
      let run = 1;
      for (let r = 1; r < sz; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let r = 0; r < sz - 1; r++) {
      for (let c = 0; c < sz - 1; c++) {
        const s = mat[r][c] + mat[r][c + 1] + mat[r + 1][c] + mat[r + 1][c + 1];
        if (s === 0 || s === 4) score += 3;
      }
    }
    const pct = (dark * 100) / (sz * sz);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function makeMatrix(rawText) {
    const text = String(rawText || 'HTTPS://ASIKEGLOBAL.MY.ID/');
    const useAlnum = isPureAlnum(text);
    const bytes = useAlnum ? null : toUtf8Bytes(text).slice(0, 212);

    let ver = VERSIONS_M[10];
    for (let i = 1; i < VERSIONS_M.length; i++) {
      const vc = VERSIONS_M[i];
      let neededBits;
      if (useAlnum) {
        const ccBits = vc.v >= 10 ? 11 : 9;
        neededBits = 4 + ccBits + Math.floor(text.length / 2) * 11 + (text.length % 2) * 6;
      } else {
        const ccBits = vc.v >= 10 ? 16 : 8;
        neededBits = 4 + ccBits + bytes.length * 8;
      }
      if (neededBits <= vc.cap * 8) {
        ver = vc;
        break;
      }
    }

    const bits = [];
    function pushBits(val, count) {
      for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }

    if (useAlnum) {
      pushBits(0b0010, 4); // Alphanumeric Mode (31% smaller QR!)
      pushBits(text.length, ver.v >= 10 ? 11 : 9);
      let i = 0;
      while (i + 1 < text.length) {
        pushBits(ALNUM_MAP[text[i]] * 45 + ALNUM_MAP[text[i + 1]], 11);
        i += 2;
      }
      if (i < text.length) {
        pushBits(ALNUM_MAP[text[i]], 6);
      }
    } else {
      pushBits(0b0100, 4); // Byte Mode
      pushBits(bytes.length, ver.v >= 10 ? 16 : 8);
      for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    }

    const term = Math.min(4, ver.cap * 8 - bits.length);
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

    const finalCW = [];
    const maxD = Math.max(ver.d1, ver.d2);
    for (let i = 0; i < maxD; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) finalCW.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ver.ec; i++) {
      for (let b = 0; b < ecBlocks.length; b++) finalCW.push(ecBlocks[b][i]);
    }

    const sz = ver.sz;
    const base = Array.from({ length: sz }, () => new Uint8Array(sz));
    const isFunc = Array.from({ length: sz }, () => new Uint8Array(sz));

    function setMod(m, r, c, val, fn) {
      if (r < 0 || c < 0 || r >= sz || c >= sz) return;
      m[r][c] = val ? 1 : 0;
      if (fn) isFunc[r][c] = 1;
    }

    function drawFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= sz || cc >= sz) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setMod(base, rr, cc, inOuter && (border || inner), true);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, sz - 7);
    drawFinder(sz - 7, 0);

    const coords = ver.align;
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        const cr = coords[i], cc = coords[j];
        if (isFunc[cr][cc]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setMod(base, cr + dr, cc + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1, true);
          }
        }
      }
    }

    for (let i = 8; i < sz - 8; i++) {
      if (!isFunc[6][i]) setMod(base, 6, i, i % 2 === 0, true);
      if (!isFunc[i][6]) setMod(base, i, 6, i % 2 === 0, true);
    }

    setMod(base, sz - 8, 8, 1, true);
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) isFunc[8][i] = 1;
      if (!isFunc[i][8]) isFunc[i][8] = 1;
    }
    for (let i = sz - 8; i < sz; i++) {
      if (!isFunc[8][i]) isFunc[8][i] = 1;
      if (!isFunc[i][8]) isFunc[i][8] = 1;
    }

    if (ver.v >= 7) {
      const vb = VER_BITS[ver.v];
      for (let i = 0; i < 18; i++) {
        const bit = (vb >> i) & 1;
        const r = Math.floor(i / 3);
        const c = sz - 11 + (i % 3);
        setMod(base, r, c, bit, true);
        setMod(base, c, r, bit, true);
      }
    }

    const allBits = [];
    for (let i = 0; i < finalCW.length; i++) {
      for (let b = 7; b >= 0; b--) allBits.push((finalCW[i] >> b) & 1);
    }

    let bestMat = null;
    let bestScore = Infinity;

    for (let mIdx = 0; mIdx < 8; mIdx++) {
      const mat = Array.from({ length: sz }, (_, r) => new Uint8Array(base[r]));
      const maskFn = MASK_FNS[mIdx];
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
              mat[r][c] = maskFn(r, c) ? (bit ^ 1) : bit;
            }
          }
        }
        upward = !upward;
      }

      const fmt = FORMAT_M[mIdx];
      for (let i = 0; i <= 5; i++) setMod(mat, 8, i, (fmt >> (14 - i)) & 1, false);
      setMod(mat, 8, 7, (fmt >> 8) & 1, false);
      setMod(mat, 8, 8, (fmt >> 7) & 1, false);
      setMod(mat, 7, 8, (fmt >> 6) & 1, false);
      for (let i = 9; i < 15; i++) setMod(mat, 14 - i, 8, (fmt >> (14 - i)) & 1, false);
      for (let i = 0; i < 8; i++) setMod(mat, 8, sz - 1 - i, (fmt >> i) & 1, false);
      for (let i = 8; i < 15; i++) setMod(mat, sz - 15 + i, 8, (fmt >> i) & 1, false);
      setMod(mat, sz - 8, 8, 1, false);

      const sc = penaltyScore(mat, sz);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = mat;
      }
    }

    return bestMat;
  }

  // Zero-seam High-DPI PNG DataURL renderer (pixel-perfect solid squares, never cracks in Android Chrome PDF!)
  function renderDataURL(text, scalePerMod) {
    try {
      const mat = makeMatrix(text);
      const n = mat.length;
      const quiet = 4;
      const total = n + quiet * 2;
      const sc = scalePerMod || 12; // 37 * 12 = 444x444 px crisp PNG!
      const cv = document.createElement('canvas');
      cv.width = total * sc;
      cv.height = total * sc;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#000000';
      for (let r = 0; r < n; r++) {
        let c = 0;
        while (c < n) {
          if (mat[r][c]) {
            let run = 1;
            while (c + run < n && mat[r][c + run]) run++;
            ctx.fillRect((c + quiet) * sc, (r + quiet) * sc, run * sc, sc);
            c += run;
          } else {
            c++;
          }
        }
      }
      return cv.toDataURL('image/png');
    } catch (e) {
      return '';
    }
  }

  // Seamless Run-Length SVG renderer (merged horizontal bars + slight vertical overlap to prevent hairline seams)
  function renderSVG(text, sizePx) {
    const mat = makeMatrix(text);
    const n = mat.length;
    const quiet = 4;
    const total = n + quiet * 2;
    const px = sizePx || 120;
    let rects = '';
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        if (mat[r][c]) {
          let run = 1;
          while (c + run < n && mat[r][c + run]) run++;
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="${run}" height="1.03"/>`;
          c += run;
        } else {
          c++;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#000000">${rects}</g></svg>`;
  }

  // Render crisp <img> PNG if canvas is available, else fallback to seamless SVG
  function renderImageHTML(text, sizePx, altText) {
    const px = sizePx || 104;
    const url = renderDataURL(text, 12);
    if (url) {
      return `<img class="qr-hd-img" src="${url}" width="${px}" height="${px}" alt="${altText || 'QR Verifikasi MV. ASIKE GLOBAL'}" />`;
    }
    return renderSVG(text, px);
  }

  global.AsikeQR = { makeMatrix, renderDataURL, renderSVG, renderImageHTML };
})(window);
