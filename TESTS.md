# TESTS — V1.1.0

Lingkungan: Chrome headless + SwiftShader (WebGL software, ~20 FPS), simulasi langkah manual, viewport 844×390. Skrip: harness Playwright.

## LULUS (dijalankan)
| Area | Hasil |
|---|---|
| Sintaks semua JS (`node --check`) | OK |
| Regresi V1.0: boss (fase, kematian, respawn 300 s, offline), teleport 6 pulau, skill 6 elemen, simpan/ekspor/impor | Hijau, 0 error |
| Kamera: FP (model tersembunyi, kamera di mata), toggle 👁, jarak 5/8.5/14, pitch atas/bawah tidak menembus tanah | OK |
| Crosshair tampil di tengah, ukuran dapat diubah, `useCamAim` aktif | OK |
| Mana Fusion: ditolak bila mana rendah (elemen tidak berubah), diterima dengan mana → 1, mana tidak negatif | OK |
| Slider volume master terhubung ke audio | OK (nilai), **kerasnya suara belum didengar** |
| Serpent: kepala di depan badan | OK (posisi numerik + screenshot) |
| Minion: 36 spawn, semua skill memberi damage, AI chase/return, mati→respawn | OK |
| Fusion: 15 Fusion × skill (damage, cooldown, efek dibersihkan), varian ult Magma/Stormspark/Badai, recast Volt Dash/Cloudburst Leap, Rime Domain slow (min 0,42 lalu pulih), refleksi Aurora, jejak S1 menurunkan cooldown | OK, 0 error JS |
| Arena: 4 tipe × (Normal, Sangat Sulit) – countdown, AI memakai basic/S1/S2/Ult, pindah elemen & Fusion (mana turun), menang, kalah, keluar memulihkan posisi/HP/MP/elemen, tanpa sisa musuh | OK |
| NPC: 6 NPC, jalan-jalan, dialog typewriter, Lewati/Lanjut, info Boss/Fusion, Lyra membuka menu Arena lalu masuk Arena | OK |
| Tampilan: screenshot arena, FP, crosshair, hasil kemenangan, NPC | OK secara visual (layout 844×390) |

## BELUM / TIDAK BISA DIUJI
- **Perangkat Android nyata** (FPS, RAM, panas, sentuhan multi-jari): tidak diuji. FPS headless ≈20 tidak mewakili HP.
- **Kualitas suara/volume dengan telinga**: tidak diuji.
- Keseimbangan kesulitan Arena/boss oleh pemain manusia: hanya diukur dengan pemain pasif (DPS lawan), bukan pertandingan nyata.
- Layar sangat kecil (<360 px) dan orientasi portrait: hanya dicek sebagian.
- Tidak ada tes beban lama (>10 menit).
