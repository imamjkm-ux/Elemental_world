# TESTS V1.2.0 (Playwright + Chrome SwiftShader, headless, simulasi dilangkahi manual)

Lulus (0 error halaman): t_live (sim sehari, 20 NPC, tidak keluar pulau/tidak di dalam collider/tidak menumpuk, jadwal, reaksi, dialog, heal, forge, arena), t_pick & t_pk3 (geometri bar elemen di 844x390, 390x780, 640x320; fusion muncul setelah digabung), t_boss3, t_skills, t_teleport, t_settings, t_min, t_var, t_arena.
Performa headless: Living.update ≈ 0.1 ms/frame.

**TIDAK teruji**: perangkat Android nyata (FPS/sentuhan), audio via telinga, keseimbangan gameplay, tampilan close-up semua pose NPC (hanya Gorm dicek visual).
Batasan: buff pandai besi sementara & tidak disimpan; NPC hanya di 4 pulau; hari-malam hanya jam + tint biru (bukan perubahan langit).
