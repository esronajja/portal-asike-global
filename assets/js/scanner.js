/* =========================================================================
 * ASIKE-OS v5.5 — Program Pemindai QR Verifikasi Dokumen (Kamera + Galeri)
 * Mendukung Pemindaian Kamera Langsung, Upload Foto/Screenshot PDF & Cek Manual
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  let stream = null;
  let rafId = null;
  let scanning = false;

  function setStatus(text, isErr) {
    const el = document.getElementById('scanStatusMsg');
    if (!el) return;
    el.textContent = text;
    el.style.color = isErr ? '#b91c1c' : '#065f46';
  }

  function handleDecodedText(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt) return false;

    // 1. Check legacy short path URL: https://asikeglobal.my.id/V/TOKEN
    const mPath = txt.match(/\/v\/([A-Za-z0-9]{10,35})\/?$/i);
    if (mPath && mPath[1]) {
      closeScanner();
      global.AsikeVerify.verifyFromCompactToken(mPath[1]);
      return true;
    }

    // 2. Check v5.5 ultra-short root URL (https://asikeglobal.my.id/<12CHAR>) & query URL (?q= / ?v=)
    try {
      const u = new URL(txt);
      const mRoot12 = (u.pathname || '').match(/^\/(?:portal-asike-global\/)?([A-Za-z0-9]{12})\/?$/i);
      if (mRoot12 && mRoot12[1]) {
        closeScanner();
        global.AsikeVerify.verifyFromCompactToken(mRoot12[1]);
        return true;
      }
      const q = u.searchParams.get('q');
      if (q) {
        closeScanner();
        global.AsikeVerify.verifyFromCompactToken(q, u.searchParams.get('p') || '');
        return true;
      }
      const v = u.searchParams.get('v');
      if (v) {
        closeScanner();
        global.AsikeVerify.openVerifyOverlay({
          code: v,
          docKey: u.searchParams.get('d') || 'CREW_LIST',
          tsCompact: u.searchParams.get('t') || '',
          signerCode: u.searchParams.get('s') || '2O',
          place: u.searchParams.get('p') || 'Di Kapal',
          sig: u.searchParams.get('k') || ''
        });
        return true;
      }
    } catch (e) {}

    // 3. Direct AG-... code
    if (/^AG-/i.test(txt) || /^[A-Za-z0-9]{12}$/.test(txt) || /^[A-Za-z0-9]{16}$/.test(txt)) {
      closeScanner();
      const inp = document.getElementById('scanManualCode');
      if (inp) inp.value = txt;
      global.AsikeVerify.runManualCodeCheck('scanManualCode');
      return true;
    }

    setStatus('QR terbaca, tetapi bukan dokumen resmi MV. ASIKE GLOBAL: ' + txt.slice(0, 60), true);
    return false;
  }

  function stopCamera() {
    scanning = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
      stream = null;
    }
    const vid = document.getElementById('scanVideo');
    if (vid) {
      vid.srcObject = null;
      vid.style.display = 'none';
    }
    const startBtn = document.getElementById('scanStartCamBtn');
    const stopBtn = document.getElementById('scanStopCamBtn');
    if (startBtn) startBtn.style.display = 'inline-flex';
    if (stopBtn) stopBtn.style.display = 'none';
  }

  function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('Kamera langsung tidak tersedia pada browser ini. Gunakan tombol "Pilih Foto / Screenshot QR" di bawah.', true);
      return;
    }
    if (!('BarcodeDetector' in global)) {
      setStatus('Browser ini belum mendukung BarcodeDetector otomatis. Gunakan Chrome Android terbaru atau menu Cek Kode Manual.', true);
      return;
    }

    stopCamera();
    setStatus('Membuka kamera belakang...', false);

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    }).then(function (mediaStream) {
      stream = mediaStream;
      const vid = document.getElementById('scanVideo');
      const startBtn = document.getElementById('scanStartCamBtn');
      const stopBtn = document.getElementById('scanStopCamBtn');
      if (startBtn) startBtn.style.display = 'none';
      if (stopBtn) stopBtn.style.display = 'inline-flex';
      if (!vid) return;
      vid.srcObject = stream;
      vid.style.display = 'block';
      vid.play();

      const detector = new global.BarcodeDetector({ formats: ['qr_code'] });
      scanning = true;
      setStatus('Arahkan kamera ke kotak QR dokumen MV. ASIKE GLOBAL...', false);

      function tick() {
        if (!scanning) return;
        if (vid.readyState >= 2) {
          detector.detect(vid).then(function (codes) {
            if (codes && codes.length > 0 && codes[0].rawValue) {
              if (handleDecodedText(codes[0].rawValue)) return;
            }
            if (scanning) rafId = requestAnimationFrame(tick);
          }).catch(function () {
            if (scanning) rafId = requestAnimationFrame(tick);
          });
        } else {
          rafId = requestAnimationFrame(tick);
        }
      }
      rafId = requestAnimationFrame(tick);
    }).catch(function () {
      setStatus('Izin kamera ditolak atau memerlukan HTTPS. Gunakan "Pilih Foto / Screenshot QR" atau Cek Kode Manual.', true);
    });
  }

  function scanImageFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!('BarcodeDetector' in global)) {
      setStatus('Browser Anda belum mendukung pemindaian gambar otomatis. Buka lewat Google Chrome Android atau cek kode manual.', true);
      event.target.value = '';
      return;
    }

    setStatus('Memindai kode QR dari gambar...', false);
    const detector = new global.BarcodeDetector({ formats: ['qr_code'] });
    const img = new Image();
    const objUrl = URL.createObjectURL(file);

    img.onload = function () {
      // Try direct detection first, then high-contrast sharpened canvas pass
      detector.detect(img).then(function (codes) {
        if (codes && codes.length > 0 && codes[0].rawValue) {
          URL.revokeObjectURL(objUrl);
          handleDecodedText(codes[0].rawValue);
          return;
        }
        // Pass 2: Upscale + monochrome contrast boost on canvas
        const cv = document.createElement('canvas');
        const scale = Math.min(2, Math.max(1, 1400 / Math.max(img.width, img.height)));
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        const ctx = cv.getContext('2d');
        ctx.filter = 'contrast(180%) grayscale(100%)';
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        return detector.detect(cv).then(function (codes2) {
          URL.revokeObjectURL(objUrl);
          if (codes2 && codes2.length > 0 && codes2[0].rawValue) {
            handleDecodedText(codes2[0].rawValue);
          } else {
            setStatus('QR tidak terdeteksi di gambar. Pastikan foto QR fokus/tidak buram, atau perbesar dulu sebelum tangkapan layar.', true);
          }
        });
      }).catch(function () {
        URL.revokeObjectURL(objUrl);
        setStatus('Gagal membaca gambar. Coba ambil foto lebih dekat ke kotak QR.', true);
      });
    };
    img.onerror = function () {
      URL.revokeObjectURL(objUrl);
      setStatus('Format gambar tidak dapat dibaca.', true);
    };
    img.src = objUrl;
    event.target.value = '';
  }

  function openScanner() {
    const modal = document.getElementById('qrScannerModal');
    if (!modal) return;
    setStatus('Pilih Kamera Langsung, Upload Foto/Screenshot QR, atau Cek Kode Manual.', false);
    modal.classList.add('show');
    document.body.classList.add('sidebar-open');
  }

  function closeScanner() {
    stopCamera();
    const modal = document.getElementById('qrScannerModal');
    if (modal) modal.classList.remove('show');
    document.body.classList.remove('sidebar-open');
  }

  global.AsikeScanner = {
    openScanner,
    closeScanner,
    startCamera,
    stopCamera,
    scanImageFile
  };
})(window);
