# JKM: Elemental World — Story Audit & Story Blueprint
**Rebirth of the Eternal Nexus** · Status: **DRAFT UNTUK PERSETUJUAN — belum ada kode cerita yang diubah untuk Part 2.**

> Tema: *"Some powers are not meant to be discovered. They are meant to be remembered."*

---

## BAGIAN A — STORY AUDIT (kondisi game saat ini, dibaca dari kode V2.1.0)

### A1. Struktur cerita yang ada
Cerita lama "The Lost Duality" = **8 bab, 67 quest** di `story_data.js` (+ realm di `story_world.js`, cutscene di `story_cut.js`, boss di `story_boss2/3.js`).

| Bab | Judul | Isi inti | Quest utama |
|---|---|---|---|
| 1 | The Strange Beginning | Eldric memanggil pemain, Perlindungan Tua, tutorial gerak/elemen, kristal retak, Simbol Kuno | c1_find … c1_symbol (9) |
| 2 | The Awakening | Bertemu Lyra, sejarah elemental, Ancient Elemental Shrine, kemampuan baru | c2_* (6) |
| 3 | The Broken Islands | Kaelen, warga terdampak, kerusakan energi, Pecahan Eternal Nexus | c3_* (4) |
| 4 | The Ancient Guardians | Reruntuhan, teka-teki simbol, 3 Shrine, Guardian Trial: Aethon, catatan dua penjaga | c4_* (6) |
| 5 | The Shattered Truth | Kisah Eldric, Veyrath & Nexus, Medan Great Eclipse, rahasia hilangnya dua penjaga, Gerbang Void | c5_* (7) |
| 6 | The Shadow Awakening | Moonless Sanctuary, Nocthar, Shadow Trial, Penjaga Kehampaan | c6_* (8) |
| 7 | The Light Awakening | Celestial Tower, Seraphiel, Ujian Cahaya, Sentinel Radian | c7_* (7) |
| 8 | The Final Eclipse | Pasukan Veyrath, aktifkan Eternal Nexus, Pertempuran Terakhir: Veyrath | c8_* (6) |
| – | Side / Pasca | 9 side/explore (Mira, Gorm, Elna, Dago, Kaelen…), pg_* pasca-tamat | 12 |

### A2. Karakter yang sudah ada
- **Eldric** — Pemandu Kuno, "penjaga ingatan Aetheria". Pemberi quest utama, hadir bab 1, 5, 8. *(V2.1.0: kini baru memanggil pemain setelah misi dasar selesai/level 10.)*
- **Lyra** — Cendekiawan Elemen (bab 2). **Kaelen** — Prajurit yang Jatuh (bab 3). **Pak Tarn** — petani terdampak.
- **Seraphiel** (Guardian Cahaya/Solara) dan **Nocthar** (Guardian Bayangan/Umbra) — ditemukan di bab 6–7, mengaku di akhir bab.
- **Veyrath** — makhluk kehampaan, antagonis; bos akhir (bab 8) + varian Apocalypse (V1.9).
- NPC dunia hidup (sistem `npcs2.js`): Tetua Arga, Mira, Bram, Dago, Orin, Elna, Tobi, Rik, Gorm, Nara, Brokk, Zeph, dll. **Misterius / "Sosok Berjubah" (`myst`)** — NPC pulau utama, kini punya dialog foreshadowing kegelapan (V2.1.0, tanpa nama).
- **Yogi** (pendamping jaga desa), **Zeus** (bos Pulau Langit).

### A3. Lokasi yang sudah ada di kode
Pulau Utama (desa), Pulau Hutan (-420,0), Pulau Karang (0,420) — **kini berisi Patung IMAM**, Pulau Salju (0,-420), Pulau Vulkanik (420,0), Pulau Langit (420,-420).
Realm cerita: **Moonless Sanctuary**, **Celestial Tower**, **Final Eclipse / Eclipse Duality**, serta Perlindungan Tua, Hutan Kecil Utara, Ancient Shrine ×3.
> Catatan jujur: nama **Hollowshade Island, Abyssal Archive, Celestia, Heart of Solara, Eclipse Realm** disebut di brief tetapi **belum ada dengan nama itu di kode**. Padanan terdekat: Moonless Sanctuary ≈ Hollowshade/Abyssal Archive; Celestial Tower ≈ Celestia/Heart of Solara; Final Eclipse ≈ Eclipse Realm. Saya usulkan *memakai nama brief sebagai nama baru/alias* di Blueprint (lihat C4) agar tidak ada realm ganda.

### A4. Boss yang sudah ada
Penjaga Ternoda (mini, bab 1), Guardian Kuno **Aethon** (bab 4), Pelayan Void / **Penjaga Gerbang Void** (bab 5), **Penjaga Kehampaan** (bab 6), **Sentinel Radian** (bab 7), Pasukan Veyrath, **VEYRATH** (bab 8), + boss dunia terbuka (Zeus, dll).

### A5. Lore yang sudah ada
Eternal Nexus = jantung elemen, dijaga Solara (cahaya) & Umbra (bayangan); Seraphiel & Nocthar bersumpah menjaga; Veyrath membisikkan kecurigaan → Gerhana Agung → Nexus hancur, pulau kehilangan energi; dua penjaga lenyap. Pemain tersambung dengan kekuatan itu → **Duality**. Elemen Light & Shadow didapat lewat bab 6–7; Duality di akhir.

### A6. Temuan audit (hal yang bentrok dengan arahan baru)
1. **Pemain langsung punya elemen** (Api dkk. sejak awal; ganti elemen diajarkan di c1_elem). Arahan baru: **tanpa elemen di awal**.
2. **Cerita dimulai instan** (dulu `auto` saat game mulai). *Sudah diperbaiki di V2.1.0 (gating Eldric).*
3. **Enam elemen dasar (Api, Air, Tanah, Angin, Petir, Es) tidak punya cerita** — hanya mekanik. Ini ruang kosong yang diisi rework.
4. **Eldric menjelaskan semua sejak bab 1** (sudah tahu Nexus, Veyrath). Perlu diredam: pemain harus menemukan kebenaran lewat bisikan + fragmen memori.
5. **Statue IMAM sudah ada sebagai dekor (V2.1.0)** — dapat langsung menjadi relik inti cerita; Emerald di tangan perlu dijadikan *Nexus Core di dada* (lihat C2).
6. Light/Shadow/Duality sudah ada → harus ditempatkan **setelah** enam elemen secara lore (mereka = kekuatan Guardian, bukan elemen dasar).

---

## BAGIAN B — PRINSIP RANCANGAN
- **Bertahap, tanpa buang apa pun:** 8 bab lama tidak dihapus; menjadi **ARC II "Guardian Truth"** setelah arc elemen.
- **Whisper = pemberi quest misterius** (tak terlihat NPC), makin sering menyebut *Nexus Core*.
- **Enam elemen = enam bab**, urutan terkunci prasyarat; tiap bab: Main, Sub, Eksplorasi, Puzzle, Boss, Memory Fragment, Cinematic, Element Awakening.
- **Memori dipulihkan, bukan "dipelajari"** — setiap elemen membuka 1 *Memory Fragment* unik.
- Semua cutscene **bisa di-skip**, progres **tersimpan setelah elemen didapat**, event whisper tidak diulang setelah reload (flag per-event).

---

## BAGIAN C — STORY BLUEPRINT

### C1. Cerita besar (spoiler, hanya untuk tim)
Ribuan tahun lalu **Eternal Nexus** menjaga keseimbangan elemen. Penjaganya: **Seraphiel** & **Nocthar**. **Veyrath** meracuni kepercayaan keduanya → **The Great Sundering** → dunia pecah jadi pulau; Guardian lenyap. **IMAM** adalah *identitas Eternal Nexus*; patung IMAM menyimpan **NEXUS CORE** (Zamrud). Pemain = **reinkarnasi Guardian**, lahir tanpa ingatan. Enam elemen = *enam ingatan* yang harus dibangunkan sebelum Nexus Core bisa dipahami. (Siapa yang terbangun di balik kegelapan besar — sosok yang di-foreshadow Misterius — **sengaja tidak dijawab** di arc ini.)

### C2. Rantai relik
Fragmen visi Bab 1 → Patung IMAM (Pulau Karang) → tiap elemen menyalakan 1 "retakan" di Nexus Core → setelah 6, Core bereaksi di patung (cutscene) → membuka Arc II.
*Usulan teknis:* pindahkan Emerald dari tangan ke **dada** patung (perubahan kecil di `world21.js`) setelah persetujuan.

### C3. Prolog & Bab 1 — "The Unknown Beginning"
**Prolog (sinematik, ~40 dtk, skip-able):** dunia modern Aetheria yang damai; peta pulau; tidak ada yang ingat perang lama.
- **M1 "A New Beginning"** — hidup biasa: bicara Tetua Arga/Mira (quest dasar yang sudah ada: Salam, Slime…). Pemain **tanpa elemen** (UI: "belum diperoleh"). Pertarungan pakai senjata biasa.
- **M2 "The First Whisper"** — reruntuhan kecil di luar desa. **Whisper #1 (First):** *"…Kau… akhirnya… datang."* Pemain berhenti, menoleh pelan, memegang kepala; angin/daun/kabut bereaksi, musik meredup.
- **M3 "The Forgotten Relic"** — eksplorasi + puzzle (tuas simbol) + monster penjaga; menyentuh artefak → **visi patung bersosok pahlawan dengan Zamrud di dadanya** (Memory kosong, tanpa nama).
- Dasar kode: memakai quest `c1_*`/`c2_*` lama dipindah ke Arc II; Eldric **tidak muncul** di Arc I (dia baru dipanggil di Arc II — selaras gating V2.1.0).

### C4. Enam Bab Elemen (urut)
| # | Elemen / Judul | Wilayah (ada di dunia) | Misteri & NPC pendukung (baru) | Dungeon / Puzzle | Boss (backstory) | Memory Fragment |
|---|---|---|---|---|---|---|
| 1 | **Api** — *The Ember of Forgotten Past* | Pulau Vulkanik | Pandai besi Brokk (ada) + Penambang Ilma | Kawah/terowongan lava; puzzle aliran lava & cermin panas | **Ignarok, Penjaga Tungku** — dulu Guardian pandai yang menjaga api Nexus, terbakar rasa bersalah | "Api pertama bukan senjata; ia penjaga perapian dunia." |
| 2 | **Air** — *The Abyssal Memory* | Laut Pulau Karang + reruntuhan bawah laut (renang V2.0 sudah ada) | Nelayan Nara (ada) + Selkie tua Maren | Reruntuhan tenggelam; puzzle pasang-surut & valve | **Thalassa, Ratu Dasar** — menenggelamkan ingatan agar tak ada yang mengulang perang | "Air menyimpan semua yang pernah dilupakan." |
| 3 | **Tanah** — *The Heart Beneath* | Pulau Hutan: hutan kuno, gua | Elna (ada), Rakyat Akar | Gua bawah tanah; puzzle batu & akar | **Gorrath, Jantung Hutan** — akar yang tumbuh dari tubuh Guardian | "Dunia berdiri karena ada yang mau jadi tanahnya." |
| 4 | **Angin** — *The Lost Kingdom Above* | Pulau Langit | Zeph (ada), pengamat Aeris | Kerajaan melayang; puzzle arus & platform | **Zephyros, Raja Tanpa Takhta** — kerajaan jatuh saat Sundering | "Langit terbelah lebih dulu — tak ada yang sempat berteriak." |
| 5 | **Petir** — *The Truth of Two Guardians* | Retakan di Pulau Utama / Perlindungan Tua + fragmen Seraphiel–Nocthar–Veyrath | Lyra (ada) | 3 ruang fragmen (visi), puzzle konduktor | **Gema Seraphiel & Nocthar** (duel bayangan masa lalu) | "Mereka tidak saling membenci. Mereka diadu." |
| 6 | **Es** — *The Last Memory* | Pulau Salju | Kaelen (ada, arc pasca) | Kuil beku; puzzle cermin es | **Glacivar, Penjaga Ingatan Terakhir** | **Pengungkapan terbesar:** pemain = reinkarnasi Guardian; IMAM = Eternal Nexus |

### C5. Sinematik "Memory Restoration" (template 11 langkah, tiap elemen unik)
1) Pemain menyentuh Inti elemen → 2) dunia meredup, suara tertahan → 3) elemen mengalir ke dada (partikel elemen) → 4) kamera close-up + DoF → 5) **Whisper (Memory)** → 6) visi masa lalu (potongan statis/siluet) → 7) Memory Fragment tampil (teks puitis) → 8) elemen "terbangun" (efek + SFX) → 9) kamera mundur, cahaya hangat → 10) subtitle penutup → 11) kembali ke gameplay; elemen aktif di UI dan **tersimpan**.
Setiap elemen punya palet warna, musik, dan kamera sendiri (placeholder audio diperbolehkan).

### C6. Sistem Whisper (sesuai addendum)
Varian: **First, Ancient, Guardian, Nexus, Memory**. Pemicu hanya event penting. Reaksi: pemain berhenti → menoleh pelan → pegang kepala/mundur/angkat tangan/menatap relik; lingkungan: angin, daun, partikel cahaya, kabut, volume ambien turun; kamera lambat + close-up lalu kembali; audio echo posisi (placeholder); subtitle dengan jeda dramatis; kontrol tidak terkunci lama; state animasi terpisah dari tempur; **flag per whisper di save**. Nada: tenang, berwibawa, bergema. Frekuensi menyebut *Nexus Core* naik tiap bab.

### C7. Integrasi cerita lama (Arc II — "Guardian Truth")
Setelah Es selesai & Core bereaksi: Eldric muncul (memanggil pemain — fitur V2.1.0 dipakai ulang), lalu bab 1–8 lama berjalan sebagai Arc II dengan sedikit penyesuaian dialog (pemain sudah punya 6 elemen; Light/Shadow/Duality tetap didapat di bab 6–7/8). Lokasi: Moonless Sanctuary = (alias) **Hollowshade/Abyssal Archive**; Celestial Tower = **Celestia / Heart of Solara**; Final Eclipse = **Eclipse Realm** — *hanya ganti label tampilan, bukan realm baru.* Misteri akhir (IMAM, Nexus Core, sosok kegelapan yang mengawasi) tetap terbuka.

### C8. Dependensi quest
`Prolog → M1 → M2 → M3 → [Api] → [Air] → [Tanah] → [Angin] → [Petir] → [Es] → Core Awakens → Arc II (bab 1…8 lama)`
Level saran: Api 3–6, Air 6–9, Tanah 9–12, Angin 12–15, Petir 15–18, Es 18–22 (selaras kurva EXP baru V2.1.0).
Quest side tidak mengunci bab; Sub/Eksplorasi/Puzzle memberi hadiah, hanya Main+Boss+Element Awakening yang mengunci.

### C9. Sistem pendukung yang akan dibuat (tahap Implementasi)
Quest tracker + marker (sudah ada, `tracker20.js`), banner quest-complete, **layar chapter-complete**, **Story Journal tanpa spoiler**, **Memory Archive**, progres koleksi 6 elemen, subtitle/skip cutscene, saving (key baru `jkm_story2`, kompatibel save lama), modular per-bab (`chapters/*.js`) dan pencegah quest ganda.

### C10. Risiko & pertanyaan untuk Anda
1. **Pemain tanpa elemen di awal** mengubah tutorial & Skill bar → save lama yang sudah punya elemen: usul **tetap dipertahankan** (migrasi: dianggap sudah menyelesaikan Arc I).
2. Penempatan Light/Shadow/Duality: tetap di Arc II (usulan) atau digeser?
3. Setuju memakai nama **Hollowshade / Abyssal Archive / Celestia / Heart of Solara / Eclipse Realm** sebagai *label tampilan* realm lama?
4. Jumlah dungeon baru (6) cukup besar → estimasi **beberapa rilis** (V2.2 Prolog+Bab1, V2.3 Api+Air, V2.4 Tanah+Angin, V2.5 Petir+Es, V2.6 Arc II integrasi).
5. Setujui pemindahan Emerald ke dada patung?

**Menunggu persetujuan Anda sebelum ada perubahan kode untuk Part 2.**
