====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v4.8)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

SOLUSI TOTAL QR CODE SUPER MUDAH DI-SCAN (v4.8):
1. SHORT URL ALPHANUMERIC OTOMATIS DI DOMAIN ANDA SENDIRI (TANPA WEBSITE KEDUA!):
   - Tautan QR dipersingkat menjadi tepat 59 karakter murni huruf kapital/angka:
     HTTPS://ASIKEGLOBAL.MY.ID/V/<TOKEN_SHA256>
   - Otomatis menggunakan ISO/IEC 18004 ALPHANUMERIC MODE (QR Versi 3: 29x29 kotak
     besar & renggang dengan koreksi kesalahan ECC-M 15%).
   - File `404.html` (GitHub Pages) & `.htaccess` (InfinityFree) otomatis meneruskan
     short URL `/V/...` langsung ke Sertifikat Keaslian Profesional dalam <10 ms.
2. RENDER PNG HD 444x444px + UKURAN CETAK BESAR (100px / ~27mm):
   - Bebas garis retak sub-pixel di Chrome Android & printer A4/HVS.
   - Kode unik tetap tersensor aman (contoh: AG-26**-4Y**-**RC-**47).
3. PROGRAM PEMINDAI QR LANGSUNG DI DALAM WEBSITE (TOMBOL "📷 Scan QR"):
   - Bisa scan langsung lewat Kamera HP, Upload Foto/Screenshot PDF, atau Cek Manual.

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V48_ULTRASCAN.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v4.8: Short URL /V/ QR Versi 3 Alphanumeric, 404 router, PNG HD & Scanner QR"
  git push origin main
