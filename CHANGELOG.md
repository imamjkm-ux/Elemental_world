# JKM: Elemental World — V1.0.0 (Ultimate Fusion Expansion & Final Boss Overhaul)

Dibangun di atas V0.9.0 tanpa membangun ulang dan tanpa menghapus fitur lama (pulau, NPC, monster, arena, inventori, save, pengaturan, teleport).

## Fusion (15 kekuatan) — `fusion.js`, `fusionset.js`, `fusionset2.js`
- 15 Fusion: Plasma, Uap, Uap Beku, Magma, Bara, Kabut Beku, Badai, Lumpur, Topan Laut, Kristal, Badai Salju, Magnet, Stormspark, Debu, Aurora.
- Tiap Fusion punya 4 skill bernama sendiri (serangan dasar, Skill 1, Skill 2, Ultimate) = 60 skill, dengan visual, suara Web Audio, efek status dan fisika ringan sendiri (knockback, tarikan, angkat, tenggelam, pantulan proyektil, dinding, dsb).
- Status baru: slow, shock, vuln (rentan), blind (buta), lift (terangkat), sink (tenggelam), freeze/cangkang es, stun (dibatasi pada boss).
- Armor khusus per Fusion (`armor.js`): armor lama hilang, energi muncul, armor baru terbentuk + aura + suara; dibersihkan saat ganti elemen.
- Batas efek: throttle suara (maks 5/150 ms), batas decal, semua efek/proyektil/zona dibersihkan (`Fusion.clear`).

## Boss — `bosses.js`, `bosses2.js`
- Model lebih besar dan berbeda proporsi (Titan tinggi-ramping, Behemoth bungkuk-lengan besar, Tyrant kepala besar), mata menyala, aura.
- **3 fase**: Fase 1 Normal; **Fase 2 Enraged (HP ≤ 50%)**: lebih cepat (×1.25), damage +15%, jeda skill lebih pendek, skill baru, aura/mata berubah warna, boss sedikit membesar; **Fase 3 Final Rage (HP ≤ 20%)**: kecepatan ×1.5, damage +35%, skill pamungkas fase akhir, aura lebih besar. Transisi memunculkan raungan, gelombang, kilatan layar, banner dan toast.
- Skill baru per boss (jarak jauh Fase 1, spesial Fase 2, pamungkas Fase 3):
  - Verdant Colossus: Lempar Batu Akar / Akar Pengejar / Raungan Kiamat Rimba
  - Ancient Root Titan: Hujan Duri / Tanaman Penjaga / Hutan Murka
  - Abyssal Tide Serpent: Peluru Air / Gelombang Besar / Tsunami Abyss
  - Frostbound Behemoth: Hujan Es / Badai Salju / Zero Kelvin
  - Inferno Tyrant: Bola Lava / Retakan Lava / Letusan Gunung
  - Tempest Archon: Bola Petir / Tornado Archon / Badai Petir Besar
- Boss menghindar ke samping bila proyektil pemain mendekat (cooldown 4 dtk, 2,5 dtk di Fase 2+), tidak mengulang skill yang sama berturut-turut bila ada pilihan lain, serangan boss bisa meleset bila boss terkena status blind.
- **Animasi mati dramatis** (≈3,4 dtk): guncangan, kilatan, percikan, jatuh/tenggelam, ledakan akhir sesuai tema.
- **Respawn 300 detik**: boss hilang → hitung mundur → bangkit dengan HP penuh, fase 1, animasi bangkit unik per tema (akar/daun, kolom air, es, lava, petir), kebal selama animasi. Satu objek boss per pulau (tidak mungkin dobel), satu timer berbasis timestamp.
- Timestamp kekalahan disimpan di save (`bossDefeats`, ikut ekspor/impor) sehingga timer tetap akurat setelah pindah pulau, tutup game, atau muat ulang. Validasi: timestamp di masa depan (jam mundur) → timer mulai ulang dari sekarang; nilai rusak/NaN dibuang; data impor disanitasi.
- Mode debug (`index.html?debug=1`) menyediakan `JKM.Bosses.debugSkip(detik)` untuk mempercepat timer. Tanpa `?debug=1` nilai tetap 300 dtk dan fungsi itu ditolak.

## UI
- Bar HP boss: nama, gelar, HP sekarang/maks, penanda 50% dan 20%, label **FASE n · NAMA FASE**, warna/efek berbeda tiap fase, animasi saat ganti fase.
- Teks "X akan bangkit kembali dalam MM:SS" untuk boss pulau yang sedang dikunjungi (juga "sedang bangkit…").

## Perubahan inti kecil
- `rpg.js`: hook mati/bangkit boss, offset naik (`riseY`), kebal saat bangkit, multiplier damage/vuln, blind, kecepatan Fusion; payload save v3 + `bossDefeats`.
- `game.js`: boost kecepatan/lompat untuk Slipstream.
- `skills.js`: hook ke `J.Fusion`; `armor.js`: armor Fusion.
