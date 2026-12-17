====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v5.2)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

PEMBARUAN UTAMA v5.2:
1. PARAF RESMI DI KOLOM PETUGAS (LOG PEMAKAIAN OBAT HARIAN):
   - Paraf asli Anda (assets/img/paraf-esron.png) telah dibersihkan
     background-nya (transparan) dan dipasang otomatis di kolom PETUGAS
     pada Log Pemakaian Obat Harian (baik tampilan layar maupun cetak A4).
   - Dapat diatur skala, diganti foto, atau digambar ulang di menu
     07 // Logo, TTD & Sistem (kartu 4. Paraf Petugas).

2. TERMASUK PAKET LENGKAP SEO GOOGLE & PATCH ANTI-MODE GELAP:
   - File robots.txt, sitemap.xml, .nojekyll, google2e25d733c94c0517.html,
     meta tag verifikasi Google Search Console, SEO AsikeGlobal, serta
     patch anti-mode gelap PDF (color-scheme: only light) sudah tertanam
     utuh sehingga tidak akan hilang saat ekstrak ZIP.

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V52_PARAF.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v5.2: Paraf petugas Log Pemakaian Obat, SEO AsikeGlobal & patch anti-mode gelap"
  git push origin main
