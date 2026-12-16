/* =========================================================================
 * ASIKE-OS v4.3 — Maritime GPS & Geolocation Module
 * Supports Browser Permission Request, Live Watch, Maritime DMS Conversion,
 * Nearest Indonesian Port Detection & Haversine Distance to Padang (NM)
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  let watchId = null;

  // Indonesian Major Maritime Ports (Offline Database)
  const PORTS = [
    { name: 'Teluk Bayur (Padang)',       lat: -1.0005, lon: 100.3705 },
    { name: 'Krueng Geukueh (Lhokseumawe)', lat: 5.2428, lon: 97.0439 },
    { name: 'Belawan (Medan)',            lat: 3.7885, lon: 98.6852 },
    { name: 'Dumai',                      lat: 1.6860, lon: 101.4510 },
    { name: 'Sibolga',                    lat: 1.7375, lon: 98.7795 },
    { name: 'Bengkulu (Pulau Baai)',      lat: -3.9030, lon: 102.3015 },
    { name: 'Sabang',                     lat: 5.8890, lon: 95.3180 },
    { name: 'Palembang (Boom Baru)',      lat: -2.9788, lon: 104.7777 },
    { name: 'Panjang (Bandar Lampung)',   lat: -5.4712, lon: 105.3195 },
    { name: 'Tanjung Priok (Jakarta)',    lat: -6.1030, lon: 106.8850 },
    { name: 'Batam (Batu Ampar)',         lat: 1.1630, lon: 104.0020 },
    { name: 'Tanjung Perak (Surabaya)',   lat: -7.2020, lon: 112.7330 },
    { name: 'Makassar',                   lat: -5.1260, lon: 119.4060 }
  ];

  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function haversineNM(lat1, lon1, lat2, lon2) {
    const R = 3440.065; // Earth radius in Nautical Miles
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  function toMaritimeDMS(val, isLat) {
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = ((abs - deg) * 60).toFixed(2);
    const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
    const padDeg = String(deg).padStart(isLat ? 2 : 3, '0');
    const padMin = String(min).padStart(5, '0');
    return `${padDeg}° ${padMin}' ${dir}`;
  }

  function findNearestPort(lat, lon) {
    let best = PORTS[0];
    let bestDist = Infinity;
    for (let i = 0; i < PORTS.length; i++) {
      const d = haversineNM(lat, lon, PORTS[i].lat, PORTS[i].lon);
      if (d < bestDist) {
        bestDist = d;
        best = PORTS[i];
      }
    }
    const padangDist = haversineNM(lat, lon, PORTS[0].lat, PORTS[0].lon);
    return {
      nearestName: best.name,
      nearestDistNm: Number(bestDist.toFixed(1)),
      distToPadangNm: Number(padangDist.toFixed(1))
    };
  }

  function getGeoState() {
    const s = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
    if (!s) return null;
    if (!s.location) {
      s.location = {
        status: 'IDLE',
        lat: null,
        lon: null,
        accuracy: null,
        speedKnots: null,
        heading: null,
        dmsLat: '',
        dmsLon: '',
        nearestPort: '',
        nearestDistNm: null,
        distToPadangNm: null,
        updatedAt: '',
        includeOnPrint: true,
        source: 'GPS'
      };
    }
    return s.location;
  }

  function applyCoordinates(lat, lon, accuracy, speedMs, heading, source) {
    const loc = getGeoState();
    if (!loc) return;
    const info = findNearestPort(lat, lon);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;

    loc.status = 'GRANTED';
    loc.lat = Number(lat.toFixed(6));
    loc.lon = Number(lon.toFixed(6));
    loc.accuracy = accuracy != null ? Math.round(accuracy) : null;
    loc.speedKnots = (speedMs != null && !isNaN(speedMs) && speedMs >= 0) ? Number((speedMs * 1.94384).toFixed(1)) : null;
    loc.heading = (heading != null && !isNaN(heading)) ? Math.round(heading) : null;
    loc.dmsLat = toMaritimeDMS(lat, true);
    loc.dmsLon = toMaritimeDMS(lon, false);
    loc.nearestPort = info.nearestName;
    loc.nearestDistNm = info.nearestDistNm;
    loc.distToPadangNm = info.distToPadangNm;
    loc.updatedAt = stamp;
    loc.source = source || 'GPS';

    global.AsikeApp.saveState();
    global.AsikeApp.renderLetterheadsAndSignatures();
    renderUI();
    if (global.AsikeWABot) global.AsikeWABot.refresh();
  }

  function handleGeoError(err) {
    const loc = getGeoState();
    let msg = 'Gagal mengambil lokasi GPS.';
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      msg = 'Akses GPS memerlukan koneksi HTTPS. Pastikan Anda membuka https://asikeglobal.my.id atau gunakan Input Manual.';
      if (loc) loc.status = 'HTTPS_REQUIRED';
    } else if (err && err.code === 1) {
      msg = 'Izin lokasi ditolak di browser. Ketuk ikon gembok di sebelah alamat situs lalu pilih Izin -> Lokasi -> Izinkan.';
      if (loc) loc.status = 'DENIED';
    } else if (err && err.code === 2) {
      msg = 'Sinyal GPS belum tersedia. Pastikan GPS/Lokasi di HP aktif lalu coba lagi di area terbuka.';
      if (loc) loc.status = 'UNAVAILABLE';
    } else if (err && err.code === 3) {
      msg = 'Waktu pencarian GPS habis (timeout). Coba tekan tombol Izinkan Lokasi sekali lagi.';
      if (loc) loc.status = 'TIMEOUT';
    }
    if (global.AsikeApp) {
      global.AsikeApp.showToast('📍 ' + msg, true);
      global.AsikeApp.saveState(true);
    }
    renderUI();
  }

  function requestLocation(silent) {
    if (!navigator.geolocation) {
      if (global.AsikeApp) global.AsikeApp.showToast('Browser Anda tidak mendukung fitur GPS Geolocation.', true);
      return;
    }
    const loc = getGeoState();
    if (loc) loc.status = 'REQUESTING';
    renderUI();

    navigator.geolocation.getCurrentPosition(
      function (pos) {
        const c = pos.coords;
        applyCoordinates(c.latitude, c.longitude, c.accuracy, c.speed, c.heading, 'GPS');
        if (!silent && global.AsikeApp) {
          global.AsikeApp.showToast(`📍 Lokasi GPS terkunci: ${toMaritimeDMS(c.latitude, true)} / ${toMaritimeDMS(c.longitude, false)}`);
        }
      },
      handleGeoError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 15000 }
    );
  }

  function toggleLiveWatch() {
    if (!navigator.geolocation) {
      if (global.AsikeApp) global.AsikeApp.showToast('Browser tidak mendukung pelacakan GPS.', true);
      return;
    }
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
      if (global.AsikeApp) global.AsikeApp.showToast('📍 Pemantauan GPS Live dihentikan.');
      renderUI();
      return;
    }
    const loc = getGeoState();
    if (loc) loc.status = 'REQUESTING';
    renderUI();
    watchId = navigator.geolocation.watchPosition(
      function (pos) {
        const c = pos.coords;
        applyCoordinates(c.latitude, c.longitude, c.accuracy, c.speed, c.heading, 'GPS LIVE');
      },
      function (err) {
        if (watchId !== null) {
          navigator.geolocation.clearWatch(watchId);
          watchId = null;
        }
        handleGeoError(err);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }
    );
    if (global.AsikeApp) global.AsikeApp.showToast('📡 Pemantauan GPS Live diaktifkan...');
    renderUI();
  }

  function saveManualLocation() {
    if (!global.AsikeApp.isUnlocked()) {
      global.AsikeApp.showToast('Buka Mode Edit (PIN 301298) terlebih dahulu untuk input lokasi manual.', true);
      return;
    }
    const latEl = document.getElementById('manualLatInput');
    const lonEl = document.getElementById('manualLonInput');
    const lat = parseFloat(latEl ? latEl.value : '');
    const lon = parseFloat(lonEl ? lonEl.value : '');
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      global.AsikeApp.showToast('Koordinat tidak valid. Contoh Padang: -1.0005 dan 100.3705', true);
      return;
    }
    applyCoordinates(lat, lon, null, null, null, 'MANUAL');
    global.AsikeApp.showToast('📍 Koordinat manual berhasil disimpan & tersinkronisasi!');
  }

  function toggleIncludeOnPrint(checked) {
    if (!global.AsikeApp.isUnlocked()) return;
    const loc = getGeoState();
    if (!loc) return;
    loc.includeOnPrint = !!checked;
    global.AsikeApp.saveState();
    global.AsikeApp.renderLetterheadsAndSignatures();
  }

  function openGoogleMaps() {
    const loc = getGeoState();
    if (!loc || loc.lat == null || loc.lon == null) {
      global.AsikeApp.showToast('Aktifkan izin lokasi terlebih dahulu untuk melihat peta.', true);
      return;
    }
    window.open(`https://www.google.com/maps?q=${loc.lat},${loc.lon}`, '_blank');
  }

  function getFormattedPositionSummary() {
    const loc = getGeoState();
    if (!loc || loc.lat == null || loc.lon == null) {
      return 'Belum diaktifkan (Ketuk tombol Izinkan Lokasi)';
    }
    return `${loc.dmsLat} / ${loc.dmsLon} (${loc.nearestPort} ~${loc.nearestDistNm} NM)`;
  }

  function renderUI() {
    const loc = getGeoState();
    if (!loc) return;

    // Topbar GPS button
    const topBtn = document.getElementById('gpsTopBtn');
    if (topBtn) {
      if (loc.status === 'REQUESTING') {
        topBtn.className = 'btn btn-amber';
        topBtn.textContent = '📡 Mencari GPS...';
      } else if (loc.lat != null && loc.lon != null) {
        topBtn.className = 'btn btn-emerald';
        topBtn.textContent = watchId !== null ? '📡 GPS LIVE AKTIF' : '📍 GPS AKTIF';
      } else if (loc.status === 'DENIED' || loc.status === 'HTTPS_REQUIRED') {
        topBtn.className = 'btn btn-danger';
        topBtn.textContent = '📍 Izin Lokasi';
      } else {
        topBtn.className = 'btn btn-cyan';
        topBtn.textContent = '📍 Izinkan Lokasi';
      }
    }

    // Dashboard GPS panel
    const statusBadge = document.getElementById('gpsStatusBadge');
    if (statusBadge) {
      if (loc.lat != null && loc.lon != null) {
        statusBadge.className = 'pill pill-ok';
        statusBadge.textContent = watchId !== null ? 'LIVE TRACKING' : `${loc.source} TERKUNCI`;
      } else if (loc.status === 'REQUESTING') {
        statusBadge.className = 'pill pill-info';
        statusBadge.textContent = 'MENCARI SINYAL...';
      } else if (loc.status === 'DENIED' || loc.status === 'HTTPS_REQUIRED') {
        statusBadge.className = 'pill pill-danger';
        statusBadge.textContent = 'IZIN DIPERLUKAN';
      } else {
        statusBadge.className = 'pill pill-warn';
        statusBadge.textContent = 'BELUM AKTIF';
      }
    }

    const liveBtn = document.getElementById('gpsLiveToggleBtn');
    if (liveBtn) {
      liveBtn.textContent = watchId !== null ? '⏹ Hentikan Live GPS' : '📡 Pantau Live GPS';
      liveBtn.className = watchId !== null ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-violet';
    }

    const dmsEl = document.getElementById('gpsDmsDisplay');
    const decEl = document.getElementById('gpsDecDisplay');
    const portEl = document.getElementById('gpsPortDisplay');
    const metaEl = document.getElementById('gpsMetaDisplay');

    if (loc.lat != null && loc.lon != null) {
      if (dmsEl) dmsEl.textContent = `${loc.dmsLat}  /  ${loc.dmsLon}`;
      if (decEl) decEl.textContent = `Lat: ${loc.lat} | Lon: ${loc.lon}` + (loc.accuracy != null ? ` (±${loc.accuracy} m)` : '');
      if (portEl) portEl.textContent = `Dekat: ${loc.nearestPort} (${loc.nearestDistNm} NM) | Sisa ke Teluk Bayur: ${loc.distToPadangNm} NM`;
      const sog = loc.speedKnots != null ? `${loc.speedKnots} Knots` : '—';
      const cog = loc.heading != null ? `${loc.heading}°` : '—';
      if (metaEl) metaEl.textContent = `SOG: ${sog} | COG: ${cog} | Update: ${loc.updatedAt}`;
    } else {
      if (dmsEl) dmsEl.textContent = 'Menunggu Izin Akses Lokasi GPS...';
      if (decEl) decEl.textContent = 'Tekan tombol "📍 Izinkan Akses Lokasi" agar sistem membaca koordinat kapal otomatis.';
      if (portEl) portEl.textContent = 'Deteksi pelabuhan terdekat & sisa jarak ke Teluk Bayur (NM) aktif otomatis.';
      if (metaEl) metaEl.textContent = window.isSecureContext ? 'Status Koneksi: Aman (HTTPS) — Siap akses GPS.' : 'Catatan: Buka via HTTPS (https://asikeglobal.my.id) agar izin GPS aktif di Chrome.';
    }

    // System tab controls
    const chk = document.getElementById('sysIncludeGpsPrint');
    if (chk) {
      chk.checked = loc.includeOnPrint !== false;
      chk.disabled = !global.AsikeApp.isUnlocked();
    }
    const latIn = document.getElementById('manualLatInput');
    const lonIn = document.getElementById('manualLonInput');
    if (latIn && document.activeElement !== latIn && loc.lat != null) latIn.value = loc.lat;
    if (lonIn && document.activeElement !== lonIn && loc.lon != null) lonIn.value = loc.lon;
  }

  function init() {
    renderUI();
    // Auto-refresh quietly if user already granted permission previously
    if (navigator.permissions && navigator.permissions.query) {
      try {
        navigator.permissions.query({ name: 'geolocation' }).then(function (res) {
          if (res.state === 'granted') {
            requestLocation(true);
          }
          res.onchange = function () {
            if (res.state === 'granted') requestLocation(true);
            else renderUI();
          };
        }).catch(function () {});
      } catch (e) {}
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(init, 120);
  });

  global.AsikeGeo = {
    requestLocation,
    toggleLiveWatch,
    saveManualLocation,
    toggleIncludeOnPrint,
    openGoogleMaps,
    getGeoState,
    getFormattedPositionSummary,
    renderUI
  };
})(window);
