/* =========================================================================
 * ASIKE-OS v5.5 — Cryptographic Security Module (Pure JS FIPS 180-4 SHA-256)
 * - Zero Plaintext Password in Source Code (1000-round Salted SHA-256)
 * - Brute-Force Lockout Protection (5 attempts -> 60s lock)
 * - Tamper-Proof SHA-256 Document Integrity Signatures & Checksums
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const AUTH_SALT = 'ASIKE-MSAL-9108582-ESRON-AUTH-V46';
  const AUTH_ROUNDS = 1000;
  // Stretched SHA-256 digest of Officer PIN (no plaintext stored anywhere)
  const AUTH_TARGET_HASH = 'd9aafd7cfe0204e450a1b6c2e0bb3da587deccb4c18533dc71b1bfff3ed43d21';

  const DOC_PEPPER = 'MSAL-ASIKE-GLOBAL-IMO9108582-POOT-CRYPTO-SEAL-V46';
  const LOCK_STORAGE_KEY = 'asike_sec_lock_v46';
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_MS = 60 * 1000; // 60 seconds

  // Pure-JS FIPS 180-4 SHA-256 (works 100% offline, HTTP & HTTPS)
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if ((c & 0xfc00) === 0xd800 && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256(message) {
    const bytes = utf8Bytes(String(message == null ? '' : message));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);

    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    bytes.push(
      (hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff,
      (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff
    );

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < bytes.length; off += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] =
          ((bytes[off + i * 4] << 24) |
            (bytes[off + i * 4 + 1] << 16) |
            (bytes[off + i * 4 + 2] << 8) |
            bytes[off + i * 4 + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ ((~e) & g)) >>> 0;
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const t2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e;
        e = (d + t1) >>> 0;
        d = c; c = b; b = a;
        a = (t1 + t2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const hex = (n) => ('00000000' + (n >>> 0).toString(16)).slice(-8);
    return hex(h0) + hex(h1) + hex(h2) + hex(h3) + hex(h4) + hex(h5) + hex(h6) + hex(h7);
  }

  function safeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  function verifyOfficerPin(inputPin) {
    const clean = String(inputPin || '').trim();
    if (!clean) return false;
    let h = AUTH_SALT + ':' + clean;
    for (let i = 0; i < AUTH_ROUNDS; i++) {
      h = sha256(h);
    }
    return safeEqual(h, AUTH_TARGET_HASH);
  }

  // ---------- BRUTE-FORCE LOCKOUT TRACKER ----------
  function readLockState() {
    try {
      const raw = localStorage.getItem(LOCK_STORAGE_KEY);
      return raw ? JSON.parse(raw) : { fails: 0, until: 0 };
    } catch (e) {
      return { fails: 0, until: 0 };
    }
  }

  function writeLockState(st) {
    try {
      localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  function getLockoutRemainingSec() {
    const st = readLockState();
    const diff = st.until - Date.now();
    if (diff > 0) return Math.ceil(diff / 1000);
    if (st.until > 0) {
      writeLockState({ fails: 0, until: 0 });
    }
    return 0;
  }

  function recordFailedAttempt() {
    const st = readLockState();
    st.fails = (st.fails || 0) + 1;
    let locked = false;
    if (st.fails >= MAX_FAILED_ATTEMPTS) {
      st.until = Date.now() + LOCKOUT_MS;
      st.fails = 0;
      locked = true;
    }
    writeLockState(st);
    return {
      locked,
      remainingAttempts: locked ? 0 : (MAX_FAILED_ATTEMPTS - st.fails),
      lockSeconds: locked ? Math.ceil(LOCKOUT_MS / 1000) : 0
    };
  }

  function resetLockout() {
    writeLockState({ fails: 0, until: 0 });
  }

  // ---------- CRYPTOGRAPHIC DOCUMENT CODE & SIGNATURE ENGINE ----------
  function computeCodeChecksum(codeBase, docKey) {
    // codeBase = "AG-YYMM-XXXX-XXXX"
    const digest = sha256(`${DOC_PEPPER}|CHK|${codeBase}|${docKey}|9108582`).toUpperCase();
    return digest.slice(0, 4);
  }

  function signDocumentPayload(payload) {
    const canonical = [
      DOC_PEPPER,
      'SEAL',
      String(payload.code || '').toUpperCase(),
      String(payload.docKey || '').toUpperCase(),
      String(payload.tsCompact || ''),
      String(payload.signerCode || '').toUpperCase(),
      String(payload.place || '').trim().toUpperCase()
    ].join('|');
    return sha256(canonical).toUpperCase().slice(0, 12);
  }

  function verifyDocumentPayload(payload) {
    const code = String(payload.code || '').trim().toUpperCase();
    const docKey = String(payload.docKey || '').trim().toUpperCase();
    const sig = String(payload.sig || '').trim().toUpperCase();

    // New v4.6 secured format: AG-YYMM-XXXX-XXXX-CCCC (with embedded 4-char SHA-256 check-tag)
    const mNew = code.match(/^(AG-\d{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-F0-9]{4})$/);
    if (!mNew) {
      return {
        valid: false,
        level: 'INVALID_FORMAT',
        reason: 'Format kode verifikasi tidak sesuai dengan standar kriptografi MV. ASIKE GLOBAL.'
      };
    }

    const codeBase = mNew[1];
    const embeddedChk = mNew[2];
    const expectedChk = computeCodeChecksum(codeBase, docKey);

    if (!safeEqual(embeddedChk, expectedChk)) {
      return {
        valid: false,
        level: 'TAMPERED',
        reason: 'Checksum kriptografi kode dokumen tidak cocok. Dokumen terindikasi tidak sah atau telah diubah.'
      };
    }

    // If full QR cryptographic signature 'k' is present, verify every single parameter!
    if (sig) {
      const expectedSig = signDocumentPayload({
        code,
        docKey,
        tsCompact: payload.tsCompact || '',
        signerCode: payload.signerCode || '',
        place: payload.place || ''
      });
      const sigOk = (sig.length === 8)
        ? safeEqual(sig, expectedSig.slice(0, 8))
        : safeEqual(sig, expectedSig);
      if (!sigOk) {
        return {
          valid: false,
          level: 'TAMPERED',
          reason: 'Tanda tangan digital SHA-256 tidak cocok dengan data tautan QR (terdeteksi manipulasi URL/parameter).'
        };
      }
      return {
        valid: true,
        level: 'CRYPTO_VERIFIED',
        signature: sig,
        reason: 'Tanda tangan kriptografi SHA-256 dan kode unik terverifikasi 100% asli.'
      };
    }

    // Manual code entry verification (checksum verified against docKey)
    return {
      valid: true,
      level: 'CODE_CHECKSUM_ONLY',
      signature: embeddedChk,
      reason: 'Checksum internal kode unik dokumen terverifikasi valid.'
    };
  }

  function verifyManualCodeAcrossCatalog(rawCode, catalogKeys) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (/^[A-Z0-9]{12}$/.test(code)) {
      const s12 = verifyShort12(code);
      if (s12.valid) return { valid: true, isShort12: true, token12: code, shortData: s12 };
    }
    if (/^[A-Z0-9]{16}$/.test(code)) {
      const s16 = verifyShort16(code);
      if (s16.valid) return { valid: true, isShort16: true, token16: code, shortData: s16 };
    }
    const mNew = code.match(/^(AG-\d{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-F0-9]{4})$/);
    if (!mNew) return { valid: false, matchedDocKey: null };
    const codeBase = mNew[1];
    const embeddedChk = mNew[2];
    for (let i = 0; i < catalogKeys.length; i++) {
      const dk = catalogKeys[i];
      if (safeEqual(embeddedChk, computeCodeChecksum(codeBase, dk))) {
        return { valid: true, matchedDocKey: dk, code };
      }
    }
    return { valid: false, matchedDocKey: null };
  }


  // ---------- ULTRA-SHORT 16-CHAR TOKEN CRYPTOGRAPHIC SEAL (v4.9) ----------
  function signShort16(r4, docId, placeChar, time4) {
    const canonical = [
      DOC_PEPPER,
      'SHORT16',
      String(r4 || '').toUpperCase(),
      String(docId || '').toUpperCase(),
      String(placeChar || '').toUpperCase(),
      String(time4 || '').toUpperCase(),
      '9108582'
    ].join('|');
    return sha256(canonical).toUpperCase().slice(0, 6);
  }

  function verifyShort16(token16) {
    const t = String(token16 || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{16}$/.test(t)) {
      return { valid: false, level: 'INVALID_FORMAT', reason: 'Format token verifikasi pendek tidak valid.' };
    }
    const r4 = t.slice(0, 4);
    const docId = t.slice(4, 5);
    const placeChar = t.slice(5, 6);
    const time4 = t.slice(6, 10);
    const sig6 = t.slice(10, 16);
    const expected = signShort16(r4, docId, placeChar, time4);
    if (!safeEqual(sig6, expected)) {
      return {
        valid: false,
        level: 'TAMPERED',
        reason: 'Segel kriptografi SHA-256 tidak cocok. Tautan atau kode dokumen terindikasi tidak sah / telah diubah.'
      };
    }
    return {
      valid: true,
      level: 'CRYPTO_VERIFIED',
      signature: sig6,
      r4,
      docId,
      placeChar,
      time4,
      reason: 'Segel kriptografi SHA-256 (16-karakter) terverifikasi 100% asli.'
    };
  }


  // ---------- ULTRA-SHORT 12-CHAR TOKEN CRYPTOGRAPHIC SEAL (v5.5 — QR VERSION 2, 25x25) ----------
  // Payload: 7 Base36 chars packing (nonce:0..127, docIdx:0..15, placeIdx:0..15, timeSlot:0..2103839 [2-min slots 2026..2033])
  // Seal   : 5 Base36 chars SHA-256 (36^5 = 60,466,176 combinations = 25.85-bit security, 3.6x stronger than 6 hex chars!)
  // Total  : 12 chars -> HTTPS://ASIKEGLOBAL.MY.ID/<12CHAR> = 38 chars (exact QR Version 2 ECC-M limit!)
  const SHORT12_MAX_SLOTS = 2103840;
  const SHORT12_MOD_PAYLOAD = 68938629120; // 128 * 16 * 16 * 2103840 < 36^7 (78,364,164,096)
  const SHORT12_OFFSET = 31415926535;
  const SHORT12_MOD_SIG5 = 60466176;       // 36^5

  function signShort12(payload7) {
    const canonical = [
      DOC_PEPPER,
      'SHORT12',
      String(payload7 || '').toUpperCase(),
      '9108582'
    ].join('|');
    const hex8 = sha256(canonical).slice(0, 8);
    const num = parseInt(hex8, 16) >>> 0;
    const mod = num % SHORT12_MOD_SIG5;
    return mod.toString(36).toUpperCase().padStart(5, '0');
  }

  function encodeShort12(docIdx, placeIdx, timeSlot, nonce) {
    const d = Math.max(0, Math.min(15, Math.floor(Number(docIdx) || 0)));
    const p = Math.max(0, Math.min(15, Math.floor(Number(placeIdx) || 0)));
    const ts = Math.max(0, Math.min(SHORT12_MAX_SLOTS - 1, Math.floor(Number(timeSlot) || 0)));
    const nc = Math.max(0, Math.min(127, Math.floor(Number(nonce) || 0)));
    const raw = ((((nc * 16) + d) * 16 + p) * SHORT12_MAX_SLOTS) + ts;
    const scrambled = (raw + SHORT12_OFFSET) % SHORT12_MOD_PAYLOAD;
    const payload7 = scrambled.toString(36).toUpperCase().padStart(7, '0');
    const sig5 = signShort12(payload7);
    return { token12: payload7 + sig5, payload7, sig5 };
  }

  function verifyShort12(token12) {
    const t = String(token12 || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{12}$/.test(t)) {
      return { valid: false, level: 'INVALID_FORMAT', reason: 'Format token verifikasi pendek (12-karakter) tidak valid.' };
    }
    const payload7 = t.slice(0, 7);
    const sig5 = t.slice(7, 12);
    const expected = signShort12(payload7);
    if (!safeEqual(sig5, expected)) {
      return {
        valid: false,
        level: 'TAMPERED',
        reason: 'Segel kriptografi SHA-256 tidak cocok. Tautan atau kode dokumen terindikasi tidak sah / telah diubah.'
      };
    }
    const scrambled = parseInt(payload7, 36);
    if (isNaN(scrambled) || scrambled < 0 || scrambled >= SHORT12_MOD_PAYLOAD) {
      return { valid: false, level: 'INVALID_FORMAT', reason: 'Struktur token verifikasi berada di luar jangkauan valid.' };
    }
    const raw = (scrambled - SHORT12_OFFSET + SHORT12_MOD_PAYLOAD) % SHORT12_MOD_PAYLOAD;
    const timeSlot = raw % SHORT12_MAX_SLOTS;
    let rem = Math.floor(raw / SHORT12_MAX_SLOTS);
    const placeIdx = rem % 16;
    rem = Math.floor(rem / 16);
    const docIdx = rem % 16;
    const nonce = Math.floor(rem / 16);

    return {
      valid: true,
      level: 'CRYPTO_VERIFIED',
      signature: sig5,
      payload7,
      docIdx,
      placeIdx,
      timeSlot,
      nonce,
      reason: 'Segel kriptografi SHA-256 (12-karakter Base36) terverifikasi 100% asli.'
    };
  }

  global.AsikeSecurity = {
    sha256,
    verifyOfficerPin,
    getLockoutRemainingSec,
    recordFailedAttempt,
    resetLockout,
    computeCodeChecksum,
    signDocumentPayload,
    verifyDocumentPayload,
    verifyManualCodeAcrossCatalog,
    signShort12,
    encodeShort12,
    verifyShort12,
    signShort16,
    verifyShort16
  };
})(window);
