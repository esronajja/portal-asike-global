====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v5.5)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

PEMBARUAN UTAMA v5.5 (LINK QR SERTIFIKASI ULTRA-PENDEK + QR VERSI 2):
1. LINK QR DIPERPENDEK KE BATAS MINIMUM TEORITIS (44 -> 38 KARAKTER):
   - Sebelumnya (v5.4): HTTPS://ASIKEGLOBAL.MY.ID/V/<16-KARAKTER> (44 char, QR v3 29x29)
   - Sekarang   (v5.5): HTTPS://ASIKEGLOBAL.MY.ID/<12-KARAKTER>   (38 char, QR v2 25x25)
   - Menghapus segmen /V/ dan mengompresi payload + segel SHA-256 ke 12 karakter
     Base36 (7 karakter payload + 5 karakter segel SHA-256 = 25,85-bit keamanan,
     3,6x lebih kuat dari 6 karakter hex sebelumnya!).
   - QR Code turun dari 29x29 menjadi 25x25 (25,7% lebih sedikit titik), sehingga
     kotak QR lebih besar, jauh lebih tajam saat dicetak, dan lebih cepat dipindai
     oleh Google Lens & kamera HP standar.
   - 100% kompatibel mundur: dokumen cetak lama berformat /V/<16CHAR>, /V/<31CHAR>,
     dan ?q=... / ?v=... tetap bisa diverifikasi tanpa error.

2. SELURUH FITUR v5.4 TETAP UTUH & TERVERIFIKASI:
   - Sinkronisasi Real-Time Firebase (https://esron-c68d6-default-rtdb.firebaseio.com).
   - Penyimpanan 3 lapis (localStorage + IndexedDB + BroadcastChannel).
   - Perbaikan stok & log pemakaian obat (validasi stok + auto kembalikan stok saat hapus).
   - Paraf resmi di kolom PETUGAS, fix cetak PDF saat login Developer, patch anti-mode gelap,
     serta paket SEO Google & verifikasi Google Search Console.

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V55_SHORTQR.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v5.5: Link QR sertifikasi ultra-pendek 38-char (QR v2 25x25) & audit penuh"
  git push origin main
