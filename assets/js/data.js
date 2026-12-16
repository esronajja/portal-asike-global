/* =========================================================================
 * ASIKE-OS v4.4 Default Maritime Dataset — MV. ASIKE GLOBAL
 * PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
 * Auto-persisted to localStorage with JSON Backup & Restore
 * ========================================================================= */
window.ASIKE_DEFAULT_DATA = {
  meta: {
    version: "5.0.0",
    vesselName: "MV. ASIKE GLOBAL",
    company: "PT. MANDIRI SEJAHTERA ABADI LINE",
    companyAddress: "JAKARTA — INDONESIA",
    flag: "INDONESIA",
    portOfRegistry: "JAKARTA",
    imo: "9108582",
    mmsi: "525005105",
    callSign: "POOT",
    vesselType: "GENERAL CARGO",
    gt: "5,284.00",
    nt: "1,771.00",
    dwt: "6,174.23 K/T",
    loa: "98.66 M",
    breadth: "18.00 M",
    depth: "11.40 / 7.00 M",
    docNumber: "MSAL-847291.1226.000493",
    routeFrom: "LHOKSEUMAWE (KRUENG GEUKUEH)",
    routeTo: "PADANG (TELUK BAYUR)",
    distanceNm: 648.27,
    cargo: "PUPUK (FERTILIZER) IN BULK / BAG",
    cargoQty: "5,500 MT",
    departureDate: "16 Desember 2026",
    etaDate: "19 Desember 2026",
    masterName: "WENSESLAUS S. ONTHONI",
    chiefOfficerName: "SUGIANTO",
    secondOfficerName: "ESRON STEPANUS",
    medicineLocation: "KAMAR MUALIM 2 (SHIP HOSPITAL LOCKER)",
    customDateOverride: "",
    docPlaceMode: "auto",
    docPlaceManual: "Teluk Bayur, Padang",
    waBotUrl: "http://localhost:3000",
    waBotPhone: "",
    noticeText: "PERHATIAN: Apabila terdapat kesalahan penulisan data atau masa berlaku sertifikat/dokumen awak kapal yang mendekati kadaluarsa (< 90 hari), harap segera melaporkan kepada Mualim II (Second Officer) untuk proses pembaharuan (renewal) melalui kantor PT. Mandiri Sejahtera Abadi Line."
  },

  signatures: {
    master: "",
    secondOfficer: "",
    logo: "",
    masterScale: 100,
    secondScale: 100,
    autoRemoveWhiteBg: true
  },

  location: {
    status: "IDLE",
    lat: null,
    lon: null,
    accuracy: null,
    speedKnots: null,
    heading: null,
    dmsLat: "",
    dmsLon: "",
    cityLabel: "",
    nearestPort: "",
    nearestDistNm: null,
    distToPadangNm: null,
    updatedAt: "",
    includeOnPrint: true,
    source: "GPS",
    lastError: ""
  },

  clearanceChecklist: [
    { id: "cl1",  code: "DOC-01", name: "Surat Persetujuan Berlayar (SPB) Asal — Lhokseumawe", status: "READY", pic: "Mualim II", notes: "Asli & Copy tersimpan di Anjungan" },
    { id: "cl2",  code: "DOC-02", name: "Crew List MV. ASIKE GLOBAL (21 Awak Kapal)", status: "READY", pic: "Mualim II", notes: "Terintegrasi Kop Surat Resmi & TTD Stempel" },
    { id: "cl3",  code: "DOC-03", name: "Maritime Declaration of Health (MDH)", status: "READY", pic: "Mualim II", notes: "Seluruh 21 Kru Sehat — Bebas Wabah" },
    { id: "cl4",  code: "DOC-04", name: "Buku Kesehatan Kapal (Port Health Book)", status: "READY", pic: "Mualim II", notes: "Masa berlaku aktif KKP" },
    { id: "cl5",  code: "DOC-05", name: "Manifest Muatan & Bill of Lading (Pupuk)", status: "READY", pic: "Mualim I", notes: "Rute Krueng Geukueh → Teluk Bayur" },
    { id: "cl6",  code: "DOC-06", name: "Ship Particulars & Master Sailing Declaration", status: "READY", pic: "Nakhoda", notes: "IMO 9108582 / Call Sign POOT / BKI / Hanshin LH41L" },
    { id: "cl7",  code: "DOC-07", name: "Vaccination List (21 Awak Kapal)", status: "READY", pic: "Mualim II", notes: "Sinkron otomatis dengan Crew List" },
    { id: "cl8",  code: "DOC-08", name: "General Nil List (Stowaways, Narcotics, Arms)", status: "READY", pic: "Nakhoda", notes: "Status: NIL" },
    { id: "cl9",  code: "DOC-09", name: "Voyage Memo (Riwayat Pelabuhan Terakhir)", status: "READY", pic: "Mualim II", notes: "Padang – Belawan – Lhokseumawe – Padang" },
    { id: "cl10", code: "DOC-10", name: "Daftar Inventaris Obat-Obatan & P3K Kapal (24 Item)", status: "READY", pic: "Mualim II", notes: "Stok terverifikasi di Kamar Mualim 2" },
    { id: "cl11", code: "DOC-11", name: "Passage Plan Krueng Geukueh – Teluk Bayur (648.27 NM)", status: "READY", pic: "Mualim II", notes: "22 Waypoints (GEUKUE – BAYUR3)" },
    { id: "cl12", code: "DOC-12", name: "Laporan Bunker, Air Tawar & Limbah (Garbage Log)", status: "VERIFIKASI", pic: "KKM / Mualim I", notes: "Update harian sebelum tiba Teluk Bayur" }
  ],

  shipParticulars: {
    vesselName: "MV. ASIKE GLOBAL",
    exName: "-",
    ownerOperator: "PT. MANDIRI SEJAHTERA ABADI LINE",
    ownerAddress: "JAKARTA — INDONESIA",
    flag: "INDONESIA",
    portOfRegistry: "JAKARTA",
    imo: "9108582",
    mmsi: "525005105",
    callSign: "POOT",
    vesselType: "GENERAL CARGO SHIP",
    classification: "BIRO KLASIFIKASI INDONESIA (BKI)",
    builder: "HIGAKI ZOSEN SHIPBUILDING CO., LTD., JAPAN",
    yearBuilt: "1995",
    loa: "98.66 METERS",
    lbp: "91.50 METERS",
    breadth: "18.00 METERS",
    depth: "11.40 / 7.00 METERS",
    summerDraft: "6.654 METERS",
    gt: "5,284.00 TONS",
    nt: "1,771.00 TONS",
    dwt: "6,174.23 K/T",
    mainEngine: "HANSHIN LH41L (MCO 3,300 PS / NCO 2,805 PS)",
    serviceSpeed: "8.0 — 9.5 KNOTS",
    holdsHatches: "2 HOLDS / 2 HATCHES (TWEEN DECK / GENERAL CARGO)",
    cargoGear: "DERRICK / SHIP CRANE",
    crewComplement: "21 PERSONS (INDONESIAN CREW)"
  },

  masterSailingDeclaration: {
    regulationRef: "Pasal 138 Undang-Undang Republik Indonesia No. 17 Tahun 2008 tentang Pelayaran",
    portDeparture: "KRUENG GEUKUEH — LHOKSEUMAWE",
    portDestination: "TELUK BAYUR — PADANG",
    cargoOnboard: "PUPUK (FERTILIZER) — 5,500 MT",
    draftFwd: "6.10 M",
    draftAft: "6.45 M",
    draftMean: "6.28 M",
    totalCrew: "21 ORANG (LENGKAP & BERSERTIFIKAT)",
    items: [
      { no: 1, statement: "Kapal dalam keadaan laik laut (seaworthy), lambung, geladak, dan palka dalam kondisi kedap air serta tertutup rapat.", status: "SESUAI / YA" },
      { no: 2, statement: "Muatan telah dimuat, diatur, dan diikat (lashing/trimming) sesuai dengan Cargo Manifest, Stowage Plan, dan batas garis muat (Load Line).", status: "SESUAI / YA" },
      { no: 3, statement: "Stabilitas kapal telah dihitung dan memenuhi kriteria stabilitas aman untuk seluruh pelayaran menuju Pelabuhan Teluk Bayur — Padang.", status: "SESUAI / YA" },
      { no: 4, statement: "Seluruh 21 awak kapal lengkap sesuai Safe Manning Certificate, memiliki Buku Pelaut dan sertifikat kompetensi (CoC/CoE/BST) yang masih berlaku.", status: "SESUAI / YA" },
      { no: 5, statement: "Mesin induk (Hanshin LH41L), mesin bantu, kemudi, dan sistem permesinan telah diuji coba serta berfungsi dengan baik.", status: "SESUAI / YA" },
      { no: 6, statement: "Peralatan navigasi (Peta Laut Pushidrosal, Radar, GPS, AIS, GMDSS/VHF) dan Passage Plan telah diperiksa dan siap digunakan.", status: "SESUAI / YA" },
      { no: 7, statement: "Alat-alat keselamatan jiwa (Lifeboat, Liferaft, Lifejacket), pemadam kebakaran (FFA), dan perlengkapan medis/obat-obatan lengkap dan siap pakai.", status: "SESUAI / YA" },
      { no: 8, statement: "Persediaan bahan bakar (bunker), minyak pelumas, air tawar, dan perbekalan cukup untuk pelayaran beserta cadangan keamanan.", status: "SESUAI / YA" }
    ],
    closingNote: "Demikian Surat Pernyataan Nakhoda (Master Sailing Declaration) ini dibuat dengan sebenarnya sebagai pertanggungjawaban kelaiklautan kapal untuk penerbitan Surat Persetujuan Berlayar (SPB) dan proses clearance pelabuhan."
  },

  voyageMemo: [
    { no: 1, port: "PADANG (TELUK BAYUR)", arrival: "2026-11-26", departure: "2026-12-01", cargo: "SEMEN (CEMENT)", status: "DISCHARGE / LOAD" },
    { no: 2, port: "BELAWAN (MEDAN)", arrival: "2026-12-04", departure: "2026-12-09", cargo: "SEMEN → KOSONG (BALLAST)", status: "DISCHARGE" },
    { no: 3, port: "LHOKSEUMAWE (KRUENG GEUKUEH)", arrival: "2026-12-10", departure: "2026-12-16", cargo: "PUPUK (FERTILIZER)", status: "LOADING" },
    { no: 4, port: "PADANG (TELUK BAYUR)", arrival: "2026-12-19", departure: "TBA", cargo: "PUPUK (FERTILIZER)", status: "INBOUND / CLEARANCE" }
  ],

  nilList: [
    { no: 1, item: "STOWAWAYS (PENUMPANG GELAP)", declaration: "NIL", remarks: "Pemeriksaan palka & akomodasi nihil" },
    { no: 2, item: "PASSENGERS (PENUMPANG UMUM)", declaration: "NIL", remarks: "Hanya 21 awak kapal resmi di Crew List" },
    { no: 3, item: "ARMS & AMMUNITION (SENJATA & AMUNISI)", declaration: "NIL", remarks: "Tidak ada senjata api di atas kapal" },
    { no: 4, item: "NARCOTICS & ILLEGAL DRUGS (NARKOTIKA)", declaration: "NIL", remarks: "Hanya obat medis standar di Kamar Mualim 2" },
    { no: 5, item: "LIVE ANIMALS / PETS (HEWAN HIDUP)", declaration: "NIL", remarks: "Nihil di atas kapal" },
    { no: 6, item: "CONTRABAND / PROHIBITED GOODS (BARANG TERLARANG)", declaration: "NIL", remarks: "Sesuai manifest muatan resmi" },
    { no: 7, item: "INFECTIOUS DISEASE / SICK CREW (PENYAKIT MENULAR)", declaration: "NIL", remarks: "Seluruh 21 kru dalam kondisi sehat" }
  ],

  mdh: {
    portArrival: "TELUK BAYUR — PADANG",
    lastPort: "KRUENG GEUKUEH — LHOKSEUMAWE",
    derattingCertNo: "KKP-JKT-2026-08421",
    derattingIssued: "2026-08-14",
    derattingExpiry: "2027-02-14",
    q1_death: "NO",
    q2_infectious: "NO",
    q3_sick: "NO",
    q4_medicalConsult: "NO",
    q5_sanitary: "NO",
    q6_stowaways: "NO",
    q7_sickAnimals: "NO"
  },

  // COMPLETE 21 CREW ROSTER — MV. ASIKE GLOBAL (Updated Dec 2026)
  crew: [
    { id: 1,  name: "WENSESLAUS S. ONTHONI",   rank: "NAKHODA (MASTER)",        nat: "INDONESIA", dob: "1974-09-28", pob: "MANADO",     seamanBook: "F 343337",  signOn: "2026-06-12", phone: "6281200000001", vaccineStatus: "COMPLETE", cocNo: "6200503511N20223", cocType: "ANT-II",       sbExp: "2028-09-15", cocExp: "2028-11-20", coeExp: "2028-11-20", bstExp: "2028-05-10", affExp: "2028-05-10", scrbExp: "2028-05-10", ratingCert: "SSO / GMDSS", mcuExp: "2027-06-12" },
    { id: 2,  name: "SUGIANTO",                rank: "MUALIM I (CHIEF OFF.)",   nat: "INDONESIA", dob: "1982-04-14", pob: "SEMARANG",   seamanBook: "H 013082",  signOn: "2026-11-20", phone: "6281200000002", vaccineStatus: "COMPLETE", cocNo: "6201009073N20225", cocType: "ANT-II",       sbExp: "2028-03-22", cocExp: "2029-01-18", coeExp: "2029-01-18", bstExp: "2027-10-15", affExp: "2027-10-15", scrbExp: "2027-10-15", ratingCert: "GMDSS / MFA", mcuExp: "2027-11-18" },
    { id: 3,  name: "ESRON STEPANUS",          rank: "MUALIM II (2ND OFF.)",    nat: "INDONESIA", dob: "1998-12-30", pob: "JAKARTA",    seamanBook: "G 107053",  signOn: "2026-07-05", phone: "6281200000003", vaccineStatus: "COMPLETE", cocNo: "6212009920N32424", cocType: "ANT-III",      sbExp: "2029-04-20", cocExp: "2029-08-30", coeExp: "2029-08-30", bstExp: "2029-06-15", affExp: "2029-06-15", scrbExp: "2029-06-15", ratingCert: "GMDSS / SSO / MC", mcuExp: "2027-07-01" },
    { id: 4,  name: "SANDIKA ARIAN SAPUTRA",   rank: "MUALIM III (3RD OFF.)",   nat: "INDONESIA", dob: "1999-05-19", pob: "PADANG",     seamanBook: "G 138521",  signOn: "2026-12-01", phone: "6281200000004", vaccineStatus: "COMPLETE", cocNo: "6212204418N32425", cocType: "ANT-III",      sbExp: "2028-10-10", cocExp: "2029-02-14", coeExp: "2027-02-10", bstExp: "2028-08-20", affExp: "2028-08-20", scrbExp: "2028-08-20", ratingCert: "GMDSS / SAT", mcuExp: "2027-11-25" },
    { id: 5,  name: "SUGIONO",                 rank: "KKM (CHIEF ENGINEER)",    nat: "INDONESIA", dob: "1976-08-11", pob: "SURABAYA",   seamanBook: "I 050012",  signOn: "2026-05-15", phone: "6281200000005", vaccineStatus: "COMPLETE", cocNo: "6200197297T20226", cocType: "ATT-II",       sbExp: "2028-07-30", cocExp: "2029-06-12", coeExp: "2029-06-12", bstExp: "2028-02-18", affExp: "2028-02-18", scrbExp: "2028-02-18", ratingCert: "ERM / MFA",   mcuExp: "2027-05-10" },
    { id: 6,  name: "PINAL",                   rank: "MASINIS I (2ND ENG.)",    nat: "INDONESIA", dob: "1986-11-04", pob: "MAKASSAR",   seamanBook: "J 074766",  signOn: "2026-08-10", phone: "6281200000006", vaccineStatus: "COMPLETE", cocNo: "6211728194T30624", cocType: "ATT-III",      sbExp: "2028-12-05", cocExp: "2029-06-24", coeExp: "2029-06-24", bstExp: "2028-04-11", affExp: "2028-04-11", scrbExp: "2028-04-11", ratingCert: "ERM / SAT",   mcuExp: "2027-08-05" },
    { id: 7,  name: "FEBRYAN LOGO",            rank: "MASINIS III (4TH ENG.)",  nat: "INDONESIA", dob: "1995-02-17", pob: "KUPANG",     seamanBook: "I 048620",  signOn: "2026-09-01", phone: "6281200000007", vaccineStatus: "COMPLETE", cocNo: "6212143745T32425", cocType: "ATT-III",      sbExp: "2028-06-19", cocExp: "2029-09-10", coeExp: "2029-09-10", bstExp: "2028-09-01", affExp: "2028-09-01", scrbExp: "2028-09-01", ratingCert: "SAT / SDSD",  mcuExp: "2027-08-28" },
    { id: 8,  name: "WARENS TARONTONG",        rank: "BOSUN (SERANG)",          nat: "INDONESIA", dob: "1984-07-23", pob: "BITUNG",     seamanBook: "L 110329",  signOn: "2026-07-18", phone: "6281200000008", vaccineStatus: "COMPLETE", cocNo: "RATING-DECK-881",  cocType: "ABLE DECK",    sbExp: "2029-01-14", cocExp: "2029-01-14", coeExp: "N/A",        bstExp: "2028-03-19", affExp: "2028-03-19", scrbExp: "2028-03-19", ratingCert: "ABLE / RATING", mcuExp: "2027-07-15" },
    { id: 9,  name: "HERDY BAGAS DWIPRAJAYA",  rank: "JURU MUDI (AB)",          nat: "INDONESIA", dob: "1997-03-12", pob: "CIREBON",    seamanBook: "F 047534",  signOn: "2026-08-02", phone: "6281200000009", vaccineStatus: "COMPLETE", cocNo: "RATING-DECK-412",  cocType: "ABLE DECK",    sbExp: "2029-12-01", cocExp: "2028-10-05", coeExp: "N/A",        bstExp: "2027-02-20", affExp: "2028-01-12", scrbExp: "2028-01-12", ratingCert: "ABLE / RATING", mcuExp: "2027-07-30" },
    { id: 10, name: "MARIANTO RENDI",          rank: "JURU MUDI (AB)",          nat: "INDONESIA", dob: "1996-10-08", pob: "PALEMBANG",  seamanBook: "L 074105",  signOn: "2026-08-14", phone: "6281200000010", vaccineStatus: "COMPLETE", cocNo: "RATING-DECK-509",  cocType: "RATINGS DECK", sbExp: "2028-11-11", cocExp: "2028-11-11", coeExp: "N/A",        bstExp: "2028-06-22", affExp: "2028-06-22", scrbExp: "N/A",        ratingCert: "RATINGS DECK", mcuExp: "2027-08-10" },
    { id: 11, name: "FREDY",                   rank: "JURU MUDI (AB)",          nat: "INDONESIA", dob: "1994-01-25", pob: "MEDAN",      seamanBook: "L 074100",  signOn: "2026-09-05", phone: "6281200000011", vaccineStatus: "COMPLETE", cocNo: "RATING-DECK-504",  cocType: "RATINGS DECK", sbExp: "2028-10-28", cocExp: "2028-10-28", coeExp: "N/A",        bstExp: "2027-03-05", affExp: "2028-05-14", scrbExp: "N/A",        ratingCert: "RATINGS DECK", mcuExp: "2027-09-01" },
    { id: 12, name: "NUR KHAJIB",              rank: "MANDOR MESIN (FITTER)",   nat: "INDONESIA", dob: "1983-06-15", pob: "TEGAL",      seamanBook: "I 090680",  signOn: "2026-06-20", phone: "6281200000012", vaccineStatus: "COMPLETE", cocNo: "RATING-ENG-221",   cocType: "RATINGS ENG.", sbExp: "2028-08-19", cocExp: "2028-08-19", coeExp: "N/A",        bstExp: "2028-04-02", affExp: "2028-04-02", scrbExp: "N/A",        ratingCert: "RATINGS ENG.", mcuExp: "2027-06-18" },
    { id: 13, name: "SULTAN ADITYA GUNTUR",    rank: "JURU MINYAK (OILER)",     nat: "INDONESIA", dob: "1998-05-03", pob: "LAMPUNG",    seamanBook: "L 084942",  signOn: "2026-09-12", phone: "6281200000013", vaccineStatus: "COMPLETE", cocNo: "RATING-ENG-318",   cocType: "RATINGS ENG.", sbExp: "2029-02-09", cocExp: "2029-02-09", coeExp: "N/A",        bstExp: "2028-07-11", affExp: "2028-07-11", scrbExp: "N/A",        ratingCert: "RATINGS ENG.", mcuExp: "2027-09-08" },
    { id: 14, name: "ADI YUSUF",               rank: "JURU MINYAK (OILER)",     nat: "INDONESIA", dob: "1995-11-29", pob: "BANTEN",     seamanBook: "J 0275259", signOn: "2026-07-25", phone: "6281200000014", vaccineStatus: "COMPLETE", cocNo: "RATING-ENG-319",   cocType: "RATINGS ENG.", sbExp: "2028-09-21", cocExp: "2028-09-21", coeExp: "N/A",        bstExp: "2028-03-30", affExp: "2028-03-30", scrbExp: "N/A",        ratingCert: "RATINGS ENG.", mcuExp: "2027-07-20" },
    { id: 15, name: "RIFAL",                   rank: "JURU MINYAK (OLIMAN)",    nat: "INDONESIA", dob: "1999-08-16", pob: "MAKASSAR",   seamanBook: "M 097395",  signOn: "2026-11-28", phone: "6281200000015", vaccineStatus: "COMPLETE", cocNo: "RATING-ENG-405",   cocType: "RATINGS ENG.", sbExp: "2029-11-15", cocExp: "2029-11-15", coeExp: "N/A",        bstExp: "2029-08-12", affExp: "2029-08-12", scrbExp: "N/A",        ratingCert: "RATINGS ENG.", mcuExp: "2027-11-20" },
    { id: 16, name: "LANDI ADI WIBAWA",        rank: "JURU MASAK (CHIEF COOK)", nat: "INDONESIA", dob: "1991-12-09", pob: "SOLO",       seamanBook: "G 044815",  signOn: "2026-06-30", phone: "6281200000016", vaccineStatus: "COMPLETE", cocNo: "SHIP-COOK-112",    cocType: "SHIP COOK",    sbExp: "2028-05-14", cocExp: "2028-05-14", coeExp: "N/A",        bstExp: "2027-12-01", affExp: "N/A",        scrbExp: "N/A",        ratingCert: "RATINGS / COOK", mcuExp: "2027-06-25" },
    { id: 17, name: "RAMADHAN VIGO SAPUTRA",   rank: "CADET DECK",              nat: "INDONESIA", dob: "2004-10-18", pob: "PADANG",     seamanBook: "M 060493",  signOn: "2026-10-05", phone: "6281200000017", vaccineStatus: "COMPLETE", cocNo: "BST-CADET-01",     cocType: "BST / CADET",  sbExp: "2029-07-10", cocExp: "N/A",        coeExp: "N/A",        bstExp: "2029-07-10", affExp: "N/A",        scrbExp: "N/A",        ratingCert: "BST / SAT",   mcuExp: "2027-10-01" },
    { id: 18, name: "MUHAMMAD CAHYA SAPUTRA",  rank: "CADET DECK",              nat: "INDONESIA", dob: "2004-06-22", pob: "PEKANBARU",  seamanBook: "M 060492",  signOn: "2026-10-05", phone: "6281200000018", vaccineStatus: "COMPLETE", cocNo: "BST-CADET-02",     cocType: "BST / CADET",  sbExp: "2029-07-10", cocExp: "N/A",        coeExp: "N/A",        bstExp: "2029-07-10", affExp: "N/A",        scrbExp: "N/A",        ratingCert: "BST / SAT",   mcuExp: "2027-10-01" },
    { id: 19, name: "MARIO MARSELINO PORODISA",rank: "CADET DECK",              nat: "INDONESIA", dob: "2004-03-11", pob: "MANADO",     seamanBook: "M 060494",  signOn: "2026-10-05", phone: "6281200000019", vaccineStatus: "COMPLETE", cocNo: "BST-CADET-03",     cocType: "BST / CADET",  sbExp: "2029-07-12", cocExp: "N/A",        coeExp: "N/A",        bstExp: "2029-07-12", affExp: "N/A",        scrbExp: "N/A",        ratingCert: "BST / SAT",   mcuExp: "2027-10-01" },
    { id: 20, name: "THANASIUS A. GINTING",    rank: "CADET ENGINEER",          nat: "INDONESIA", dob: "2003-11-27", pob: "MEDAN",      seamanBook: "M 060495",  signOn: "2026-10-05", phone: "6281200000020", vaccineStatus: "COMPLETE", cocNo: "BST-CADET-04",     cocType: "BST / CADET",  sbExp: "2029-07-12", cocExp: "N/A",        coeExp: "N/A",        bstExp: "2029-07-12", affExp: "N/A",        scrbExp: "N/A",        ratingCert: "BST / SAT",   mcuExp: "2027-10-01" },
    { id: 21, name: "ABI PRAYUDA",             rank: "CADET ENGINEER",          nat: "INDONESIA", dob: "2004-01-14", pob: "PALEMBANG",  seamanBook: "M 060496",  signOn: "2026-10-05", phone: "6281200000021", vaccineStatus: "COMPLETE", cocNo: "BST-CADET-05",     cocType: "BST / CADET",  sbExp: "2029-07-12", cocExp: "N/A",        coeExp: "N/A",        bstExp: "2029-07-12", affExp: "N/A",        scrbExp: "N/A",        ratingCert: "BST / SAT",   mcuExp: "2027-10-01" }
  ],

  // COMPLETE 24 MEDICINE INVENTORY ITEMS — KAMAR MUALIM 2
  medicines: [
    { id: 1,  name: "PARATUSIN",              category: "Flu & Demam",      form: "Tablet / Strip", stock: 12, minStock: 4, unit: "Strip", exp: "2028-06-30", notes: "Meringankan gejala flu & demam" },
    { id: 2,  name: "POLYSILANE",             category: "Lambung / Maag",   form: "Tablet / Strip", stock: 10, minStock: 3, unit: "Strip", exp: "2028-04-30", notes: "Asam lambung & perut kembung" },
    { id: 3,  name: "MYLANTA",                category: "Lambung / Maag",   form: "Sirup / Botol",  stock: 4,  minStock: 2, unit: "Botol", exp: "2027-11-30", notes: "Antasida cair cepat meredakan maag" },
    { id: 4,  name: "PROMAG",                 category: "Lambung / Maag",   form: "Tablet / Blister",stock: 15, minStock: 4, unit: "Blister",exp: "2028-09-30", notes: "Obat sakit maag ringan" },
    { id: 5,  name: "NEO RHEUMACYL",          category: "Nyeri & Pegal",    form: "Tablet / Strip", stock: 14, minStock: 4, unit: "Strip", exp: "2028-05-31", notes: "Nyeri otot, sendi & pegal linu" },
    { id: 6,  name: "CATAFLAM 50 MG",         category: "Anti Inflamasi",   form: "Tablet / Strip", stock: 6,  minStock: 2, unit: "Strip", exp: "2027-12-31", notes: "Pereda nyeri sedang-berat & sakit gigi" },
    { id: 7,  name: "PARACETAMOL 500 MG",     category: "Demam & Nyeri",    form: "Tablet / Strip", stock: 20, minStock: 5, unit: "Strip", exp: "2029-02-28", notes: "Penurun panas & pusing" },
    { id: 8,  name: "ENTROSTOP (DEWASA)",     category: "Antidiare",        form: "Tablet / Strip", stock: 10, minStock: 3, unit: "Strip", exp: "2028-07-31", notes: "Batch A — Mengatasi diare" },
    { id: 9,  name: "ENTROSTOP (CADANGAN)",   category: "Antidiare",        form: "Tablet / Strip", stock: 8,  minStock: 3, unit: "Strip", exp: "2029-01-31", notes: "Batch B — Stok cadangan pelayaran" },
    { id: 10, name: "DIATABS",                category: "Antidiare",        form: "Tablet / Strip", stock: 10, minStock: 3, unit: "Strip", exp: "2028-08-31", notes: "Pengobatan simtomatik diare" },
    { id: 11, name: "LODIA 2 MG",             category: "Antidiare",        form: "Tablet / Strip", stock: 5,  minStock: 2, unit: "Strip", exp: "2027-10-31", notes: "Diare akut (sesuai dosis)" },
    { id: 12, name: "AMOXICILLIN 500 MG",     category: "Antibiotik",       form: "Kaplet / Strip", stock: 8,  minStock: 3, unit: "Strip", exp: "2028-03-31", notes: "Antibiotik infeksi bakteri" },
    { id: 13, name: "CEFIXIME 200 MG",        category: "Antibiotik",       form: "Kapsul / Strip", stock: 4,  minStock: 2, unit: "Strip", exp: "2027-09-30", notes: "Antibiotik spektrum luas" },
    { id: 14, name: "HOLISTICARE ESTER C",    category: "Suplemen / Vit",   form: "Tablet / Botol", stock: 6,  minStock: 2, unit: "Botol", exp: "2028-11-30", notes: "Daya tahan tubuh awak kapal" },
    { id: 15, name: "OBH COMBI BATUK",        category: "Obat Batuk",       form: "Sirup / Botol",  stock: 5,  minStock: 2, unit: "Botol", exp: "2028-01-31", notes: "Batuk berdahak & flu" },
    { id: 16, name: "ANTIMO (MABUK LAUT)",    category: "Anti Mual",        form: "Tablet / Strip", stock: 10, minStock: 3, unit: "Strip", exp: "2028-10-31", notes: "Mabuk laut & pusing gelombang" },
    { id: 17, name: "CTM / CETIRIZINE",       category: "Anti Alergi",      form: "Tablet / Strip", stock: 8,  minStock: 2, unit: "Strip", exp: "2028-06-30", notes: "Gatal & alergi kulit/cuaca" },
    { id: 18, name: "SALEP 88 / KALPANAX",    category: "Obat Luar",        form: "Salep / Pot",    stock: 6,  minStock: 2, unit: "Pot",   exp: "2028-12-31", notes: "Infeksi jamur kulit & gatal" },
    { id: 19, name: "BETADINE ANTISEPTIK",    category: "Antiseptik / P3K", form: "Cairan / Botol", stock: 5,  minStock: 2, unit: "Botol", exp: "2029-05-31", notes: "Desinfektan luka luar" },
    { id: 20, name: "ALKOHOL 70%",            category: "Antiseptik / P3K", form: "Cairan / Botol", stock: 4,  minStock: 2, unit: "Botol", exp: "2029-08-31", notes: "Sterilisasi alat & pembersih luka" },
    { id: 21, name: "RIVANOL 100 ML",         category: "Antiseptik / P3K", form: "Cairan / Botol", stock: 4,  minStock: 2, unit: "Botol", exp: "2028-09-30", notes: "Kompres & pembersih luka" },
    { id: 22, name: "KAPAS PEMBALUT",         category: "Peralatan P3K",    form: "Pack / Roll",    stock: 6,  minStock: 2, unit: "Pack",  exp: "2030-01-31", notes: "Pembersih luka & bantalan perban" },
    { id: 23, name: "KASA STERIL",            category: "Peralatan P3K",    form: "Box / Kotak",    stock: 8,  minStock: 3, unit: "Box",   exp: "2030-03-31", notes: "Penutup luka steril" },
    { id: 24, name: "KASA PEMBALUT",          category: "Peralatan P3K",    form: "Roll / Gulung",  stock: 10, minStock: 3, unit: "Roll",  exp: "2030-06-30", notes: "Perban gulung pengikat luka" }
  ],

  medicineLogs: [
    { id: "ml1", date: "2026-12-15 20:15", crewName: "HERDY BAGAS DWIPRAJAYA", medName: "NEO RHEUMACYL", qty: 1, unit: "Strip", complaint: "Pegal otot setelah muat pupuk", officer: "ESRON STEPANUS" },
    { id: "ml2", date: "2026-12-16 08:30", crewName: "RIFAL", medName: "PARATUSIN", qty: 1, unit: "Strip", complaint: "Gejala flu ringan", officer: "ESRON STEPANUS" }
  ],

  waContacts: [
    { id: "c1", label: "Nakhoda — Capt. Wenseslaus S. Onthoni", phone: "6281200000001", role: "MASTER" },
    { id: "c2", label: "Chief Officer — Sugianto", phone: "6281200000002", role: "C/O" },
    { id: "c3", label: "Agen Padang (Teluk Bayur)", phone: "6281300000099", role: "AGENT" },
    { id: "c4", label: "Kantor Pusat — PT. MSAL Jakarta", phone: "6281100000088", role: "OFFICE" }
  ],

  verifyHistory: [],

  securityLogs: [
    { time: "2026-12-16 20:16:00", event: "SYSTEM_BOOT", status: "OK", detail: "ASIKE-OS v5.0 initialized — Keamanan SHA-256 & Verifikasi Kriptografi aktif — Sistem Verifikasi QR & Read-Only Mode aktif" }
  ]
};
