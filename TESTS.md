# TESTS V1.3.0 (headless Chromium + Playwright; FPS headless tidak mewakili Android)

## LULUS (dijalankan)
- Boot bersih tanpa error JS; ketiga boss + 5 boss lain spawn; model/tekstur terpasang.
- Setiap skill di kit semua boss (Shadow, Light, Void, Bayangan Veyrath, Warden, Lostguard, Ancient, Veyrath) dipanggil paksa -> terpakai; transisi fase 2 & 3 benar; tanpa error. Objek sementara boss = 0 setelah boss dihapus.
- Skill pemain: semua slot Shadow/Light/Duality + mode Entity, Supernova, Divine, Eclipse dijalankan; tanpa error; cooldown benar; efek akhir bersih (objek/fx/proyektil = 0 setelah mode selesai).
- Angka: Entity ult ke boss = 3x700 + 6 dtk x 1000 = 7100 (terukur 7100); monster biasa tumbang. Divine Judgment: monster biasa dipanen, boss beku+buta lalu mati ~30 dtk. Devourer: monster biasa 1 hit. Light Spear: buta; Prism Dash: cd 7 dtk setelah 3x; Shield menyerap damage; Eclipse 40 dtk + cd 85 dtk.
- Portal: 3 identitas tampil (screenshot), teleport tepat 1x walau tombol ditekan 3x.
- Regresi: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live OK. Playthrough cerita penuh: 39/39 misi utama, 68/70 misi, ending, simpan/lanjut OK.

## TIDAK / BELUM DIUJI
- Perangkat Android asli (FPS, panas), suara dengan telinga (suara sintetis hanya diuji tidak error), keseimbangan (TTK boss) -> perlu uji main manual.
- `t_boss3.js` & `t_npc.js` lama tidak cocok dengan build Chunk/story (gagal juga di V1.2.2b).
- Tampilan tiap fase boss hanya dicek via screenshot sebagian.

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
