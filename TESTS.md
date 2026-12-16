# Tes V1.2.3 (Playwright + Chrome SwiftShader headless, 48 pemeriksaan otomatis, semua lulus)

| Tes | Hasil |
|---|---|
| Radius pulau tujuan membesar | LULUS |
| 5 pulau: tiba di titik aman, jarak boss ≥ 159 m, tidak ada monster/minion di zona aman, ≥ 5 monster biasa, tanah layak injak | LULUS |
| Monster di dalam zona aman tidak agro; di luar zona aman tetap agro; boss tetap di arena dan agro saat didekati | LULUS |
| 5 fusion → 3 aktif + 2 di tas; tab FUSION hanya 3; fusion di tas tidak bisa dipakai | LULUS |
| Menu Tas Fusion via klik DOM: pilih slot, pilih pengganti, GANTI; info nama/rarity/deskripsi | LULUS |
| 40 tukar acak: tak ada fusion hilang/duplikat | LULUS |
| Simpan → muat ulang: slot aktif & tas identik; save lama (tanpa fusionActive) terbaca | LULUS |
| Ultimate = tepat 80% MAX MANA di 14 elemen; ditolak di 799/1000; sisa mana bukan dasar; tampil di tombol | LULUS |
| Teleport ke 6 pulau, pulau awal tidak berubah, Arena start/stop + Ult 80% di Arena, save v3, Monsters.update 0,29 ms | LULUS |

**Tidak diuji:** perangkat Android/FPS nyata, audio, permainan manual penuh, playthrough Story 39 misi (bot lama tidak ada di ZIP), keseimbangan jangka panjang (Ult 80% membuat Ult ~1x per pengisian mana).

---
# Tes V1.2.1 (Story) — headless Chrome (SwiftShader), disimulasikan manual

| Tes | Hasil |
|---|---|
| Playthrough bot: prolog→Bab 1–8→ending, 39/39 misi utama, lalu semua misi tambahan/jelajah/tempur/pasca (68/68 non-ulang) | LULUS, 0 error |
| Simpan → muat ulang: bab, elemen, quest aktif, cutscene tercatat pulih | LULUS |
| Gating: Shadow/Light/Duality ditolak di game baru | LULUS |
| Cast basic/s1/s2/ult tiap elemen baru | LULUS |
| Skip/Esc cutscene: kontrol tidak terkunci, kamera dikembalikan | LULUS |
| Veyrath: fase 1→2→3, cutscene Duality di tengah, pemain Lv25 menang ~96 dtk (simulasi, pakai ramuan 5x) | LULUS |
| Regresi: t_pick, t_pk3, t_arena, t_boss3, t_skills, t_teleport, t_settings, t_min, t_var, t_live | LULUS (t_live tumpukNPC bervariasi 0–2 antar-jalan, juga di V1.2.0) |

**Tidak diuji:** perangkat Android/FPS nyata, audio cutscene (didengar), keseimbangan sebenarnya (bot memakai teleport & damage langsung), pengalaman main manual penuh, tampilan potret semua UI baru.

---
# TESTS V1.2.0 (Playwright + Chrome SwiftShader, headless, simulasi dilangkahi manual)

Lulus (0 error halaman): t_live (sim sehari, 20 NPC, tidak keluar pulau/tidak di dalam collider/tidak menumpuk, jadwal, reaksi, dialog, heal, forge, arena), t_pick & t_pk3 (geometri bar elemen di 844x390, 390x780, 640x320; fusion muncul setelah digabung), t_boss3, t_skills, t_teleport, t_settings, t_min, t_var, t_arena.
Performa headless: Living.update ≈ 0.1 ms/frame.

**TIDAK teruji**: perangkat Android nyata (FPS/sentuhan), audio via telinga, keseimbangan gameplay, tampilan close-up semua pose NPC (hanya Gorm dicek visual).
Batasan: buff pandai besi sementara & tidak disimpan; NPC hanya di 4 pulau; hari-malam hanya jam + tint biru (bukan perubahan langit).
