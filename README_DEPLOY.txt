====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v5.1)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

PEMBARUAN UTAMA v5.1:
1. KODE SHORT URL DIPERSINGKAT HAMPIR 50% (HANYA 16 KARAKTER!):
   - Tautan QR kini super pendek: HTTPS://ASIKEGLOBAL.MY.ID/V/<16-KARAKTER>
     (Total 44 karakter murni Alphanumeric -> QR Versi 3 ECC-M super tajam).
   - Kode tampil tetap disensor aman (AG-26**-8K**-**7F) dan tetap
     terverifikasi kriptografi SHA-256 + kompatibel dengan QR lama.

2. SERTIFIKAT KEASLIAN BERBLANGKO RESMI + TANDA TANGAN ESRON STEPANUS:
   - Bingkai blangko ganda Navy & Emas dengan sudut ornamen, watermark halus,
     logo MSA, segel roset verifikasi, tanda tangan & stempel asli Second Officer
     ESRON STEPANUS, serta tombol "Cetak / Simpan Sertifikat (PDF)".

3. FITUR TAMBAHAN OPERASIONAL PERWIRA:
   - Kalkulator Navigasi Cepat (ETA & Squat / UKC Kapal) di Dashboard.
   - Ekspor 1-Klik ke Excel / CSV untuk Crew List, Dokumen Crew, dan 24 Obat.
   - Dukungan PWA (`manifest.json`) agar website bisa di-install ke layar utama HP.

4. PAIRING CODE BOT WHATSAPP (8 DIGIT — TERMUX & WEB DASHBOARD):
   - Menu 06 // Bot WhatsApp kini dilengkapi Panel Pairing Code 8 Digit.
   - File `wa-bot/bot.js` mendukung login Pairing Code (tanpa perlu scan QR di 2 HP)
     dan HTTP API Bridge (Port 3000 + CORS) untuk koneksi ke website / Pinggy.

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V51_AUTHENTIC.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v5.1: Short token 16-char, Sertifikat Blangko + TTD Esron, NavCalc, CSV & Pairing Code Bot WA"
  git push origin main

CARA JALANKAN PAIRING CODE BOT WA DI TERMUX:
  mkdir -p ~/wa-bot && cd ~/wa-bot
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V51_AUTHENTIC.zip "wa-bot/*"
  mv wa-bot/* . && rm -rf wa-bot
  pkg install -y nodejs && npm install
  WA_PHONE=628xxxxxxxxxx node bot.js
