# V1.5.0 - hasil tes (SEMUA headless Chrome SwiftShader; Android nyata BELUM)
- Boot: ready, 0 error, 41 folk, 15 kelelawar (t_v15a).
- Teleport ke 12 area incl. 2 gua: tanpa warning (t_v15w).
- Gerbang: terkunci tanpa kunci, guard dorong balik, ambil kunci -> inventori, buka -> animasi, tersimpan & tetap terbuka setelah reload (t_v15f).
- Folk bukan Monsters.list; warga tidak menyerang; PIKLI berjalan & dialog 4 topik; pemburu melukai monster.
- Kelelawar: terealisasi, menyerang, bisa dibunuh.
- Render Distance 4 level + Reset Game + Yogi (t_v15c); skill Shadow/Light/Duality (t_v15g, t_v15sk).
- Regresi: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live OK; t_story utama 39/39, quest 68/70 (sama seperti V1.4.0).
- Leak: 6 siklus bolak-balik pulau, collider/geometri/tekstur/npc stabil.
- Perf headless (draw calls/tris, dibanding V1.4.0 ~48-715 / ~130-157k): V1.5.0 low 141-907 / 157-192k; ultra 244-1491 / 160-219k. Lebih berat dari V1.4.0, terutama Ultra.

# TESTS V1.4.0
Dijalankan (headless Chromium): t_v14a (semua skill dicast, tanpa error JS), t_v14g (ganti elemen berulang saat Smoke/Entity/Dash/Ult: material tubuh pulih), t_v14c (Yogi dialog/ikut/bertarung/mundur/revive/stay/guard, render distance 4 level + tersimpan, reset hapus save tetapi menjaga pengaturan), regresi t_pick/t_arena/t_teleport/t_skills/t_settings/t_min/t_var/t_live, t_story (39/39 utama, 68/70 misi).
TIDAK diuji: perangkat Android asli, audio, balans damage, tampilan visual detail semua skill (hanya sebagian screenshot dilihat), reload nyata untuk Render Distance/Reset (diuji lewat localStorage tanpa reload).
Tahap 2 (lingkungan) belum dikerjakan.

