# TESTS — V1.0.0

Semua tes dijalankan di **Chrome headless (WebGL software/SwiftShader)** dengan Playwright, simulasi digerakkan langkah-demi-langkah (0,05 dtk). FPS di lingkungan ini (≈20) **tidak mewakili HP Android**.

## Lulus (benar-benar dijalankan)
| Tes | Hasil |
|---|---|
| `node --check` semua file JS | OK |
| 15 Fusion × (dasar, S1, S2, Ult) = 60 cast (`t_fusion.js`) | semua cast=true, cooldown terpasang, cast ulang saat cooldown ditolak, damage > 0, status terobservasi (shock/slow/blind/vuln/lift/sink/freeze/stun), dash bergerak 8–14 unit, ganti armor benar; akhir tes: efek/partikel/proyektil/zona/decal = 0; 0 error |
| 6 boss (`t_boss2.js`, `?debug=1`) | Fase 1→2 di ≤50% (speed ×1.25) → 3 di ≤20% (×1.5), label bar & kelas fase berubah; tiap skill (3 lama/baru per tahap) dijalankan satu per satu: semua menimbulkan damage tanpa error; efek bersih kembali setelahnya |
| Mati + respawn 6 boss | mati → animasi → hilang; payload save berisi timestamp; teks "bangkit dalam 05:00"; skip 120 dtk → belum hidup (sisa 180); pindah pulau; skip → hidup di 0; HP penuh, fase 1, kebal saat bangkit, `count=1` boss per pulau, timestamp dihapus, setelah animasi normal kembali |
| Normal mode (`t_boss3.js`) | `debugSkip` ditolak (false), timer 300,0 dtk; setelah **reload halaman** boss tetap mati/tersembunyi dengan sisa ≈295 dtk; timestamp masa depan → 300; NaN → dibuang; timestamp > 300 dtk lalu → boss hidup HP penuh |
| Regresi V0.9.0 (`t_skills.js`, `t_teleport.js`, `t_settings.js`) | lulus, 0 error (6 elemen × 4 skill, teleport 6 pulau, pengaturan/ekspor/impor save) |
| Layout bar boss | screenshot portrait 390×844 dan landscape 844×390: bar, fase, banner, teks respawn terbaca |
| Screenshot model 6 boss | terlihat besar dan berbeda bentuk/warna |

## Belum / tidak bisa diuji (jujur)
- **Perangkat Android asli**: sentuhan, performa/FPS nyata, panas, memori — belum diuji.
- **Suara**: hanya diverifikasi tidak error dan terpicu (throttle); kualitas/keseimbangan suara **tidak didengar**.
- **Kenyamanan keseimbangan** (damage boss, tingkat kesulitan) belum diuji oleh pemain nyata.
- Respawn 300 dtk nyata (5 menit jam dinding) tidak ditunggu penuh: dipercepat dengan debug (`debugSkip`) dan dicek logika timestamp; pembacaan nilai normal 300,0 dan sisa ≈295 dtk setelah reload dibuktikan.
- Jam perangkat dimajukan manual tidak dapat dideteksi (hanya jam mundur/nilai rusak yang divalidasi).
- Tidak semua animasi dilihat satu-per-satu pada screenshot (hanya sampel Fusion dan boss).
