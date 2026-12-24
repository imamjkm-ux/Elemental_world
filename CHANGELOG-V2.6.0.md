# CHANGELOG V2.6.0 — Restrukturisasi File

Tidak ada fitur, logika game, atau versi game yang diubah.

## Perubahan konfigurasi (kedua paket)
- Runtime Cloud Functions **Node 20 → Node 22**. Google mematikan Node 20 pada 30 Oktober 2026, sehingga deploy dengan konfigurasi lama ditolak. Versi `firebase-admin` dan `firebase-functions` tidak diubah. Node 22 sendiri didukung sampai 30 April 2027 (deprecated) dan 31 Oktober 2027 (dimatikan).

## Paket FLAT
- 21 file diganti nama (folder digabung ke nama file dengan `_`).
- Baru: `backend_deploy.sh`, membuat folder deploy sementara secara otomatis.
- Cache `account24.js` di `index.html` dinaikkan ke `?v=261`.

## Paket GITHUB
- Struktur folder asli dipertahankan. Hanya `backend/functions/package.json` (Node 22) yang diubah, ditambah dua dokumen.

## Jumlah file
| Paket | Sebelum | Sesudah |
|---|---|---|
| FLAT | 88 | 91 (88 + skrip deploy + 2 dokumen) |
| GITHUB | 88 | 90 (88 + 2 dokumen) |

## Daftar rename (FLAT)
| Nama lama | Nama baru |
|---|---|
| `backend/SETUP.md` | `backend_SETUP.md` |
| `backend/firebase.json` | `backend_firebase.json` |
| `backend/firestore.rules` | `backend_firestore.rules` |
| `backend/functions/index.js` | `backend_functions_index.js` |
| `backend/functions/lib/achievements.js` | `backend_functions_lib_achievements.js` |
| `backend/functions/lib/handlers.js` | `backend_functions_lib_handlers.js` |
| `backend/functions/package.json` | `backend_functions_package.json` |
| `backend/test/fakedb.js` | `backend_test_fakedb.js` |
| `backend/test/handlers.test.js` | `backend_test_handlers.test.js` |
| `backend/test/owner.test.js` | `backend_test_owner.test.js` |
| `tests/account24_mock.js` | `tests_account24_mock.js` |
| `tests/audit/a_near.js` | `tests_audit_a_near.js` |
| `tests/audit/a_scan.js` | `tests_audit_a_scan.js` |
| `tests/audit/harness.js` | `tests_audit_harness.js` |
| `tests/audit/t_acc26.js` | `tests_audit_t_acc26.js` |
| `tests/audit/t_col26.js` | `tests_audit_t_col26.js` |
| `tests/fakedb.js` | `tests_fakedb.js` |
| `tests/lib/achievements.js` | `tests_lib_achievements.js` |
| `tests/lib/handlers.js` | `tests_lib_handlers.js` |
| `tests/server_sim.js` | `tests_server_sim.js` |
| `tests/t_acc.js` | `tests_t_acc.js` |

## Referensi yang diperbaiki (FLAT)
| File | Lama | Baru |
|---|---|---|
| `account24.js` | `'tests/account24_mock.js'` | `'tests_account24_mock.js'` |
| `account24.js` | `lihat backend/)` | `lihat file backend_*)` |
| `index.html` | `account24.js?v=240` | `account24.js?v=261` |
| `firebase-config.js` | `backend/SETUP.md` | `backend_SETUP.md` |
| `achievements24.js` | `functions/lib/achievements.js` | `backend_functions_lib_achievements.js` |
| `backend_functions_index.js` | `require('./lib/handlers')` | `require('./backend_functions_lib_handlers')` |
| `backend_functions_index.js` | `lihat ../SETUP.md` | `lihat backend_SETUP.md` |
| `backend_functions_lib_handlers.js` | `require('./achievements')` | `require('./backend_functions_lib_achievements')` |
| `tests_lib_handlers.js` | `require('./achievements')` | `require('./tests_lib_achievements')` |
| `backend_test_handlers.test.js` | `require('../functions/lib/handlers')` | `require('./backend_functions_lib_handlers')` |
| `backend_test_handlers.test.js` | `require('./fakedb')` | `require('./backend_test_fakedb')` |
| `backend_test_owner.test.js` | `require('../functions/lib/handlers')` | `require('./backend_functions_lib_handlers')` |
| `backend_test_owner.test.js` | `require('./fakedb')` | `require('./backend_test_fakedb')` |
| `backend_test_handlers.test.js` | `node test/handlers.test.js` | `node backend_test_handlers.test.js` |
| `tests_server_sim.js` | `require('./fakedb')` | `require('./tests_fakedb')` |
| `tests_server_sim.js` | `require('./lib/handlers')` | `require('./tests_lib_handlers')` |
| `tests_t_acc.js` | `require('./harness')` | `require('./tests_audit_harness')` |
| `tests_t_acc.js` | `launch('v24'` | `launch(__dirname` |
| `tests_audit_a_near.js` | `require('./harness')` | `require('./tests_audit_harness')` |
| `tests_audit_a_near.js` | `launch('v26'` | `launch(__dirname` |
| `tests_audit_a_scan.js` | `require('./harness')` | `require('./tests_audit_harness')` |
| `tests_audit_a_scan.js` | `launch('v26'` | `launch(__dirname` |
| `tests_audit_t_acc26.js` | `require('./harness')` | `require('./tests_audit_harness')` |
| `tests_audit_t_acc26.js` | `launch('v26'` | `launch(__dirname` |
| `tests_audit_t_col26.js` | `require('./harness')` | `require('./tests_audit_harness')` |
| `tests_audit_t_col26.js` | `launch('v26'` | `launch(__dirname` |
| `tests_audit_t_acc26.js` | `require('./v26/tests/server_sim')` | `require('./tests_server_sim')` |
| `backend_functions_package.json` | `"main": "index.js"` | `"main": "backend_functions_index.js"` |
| `backend_functions_package.json` | `"node": "20"` | `"node": "22"` |
| `backend_firebase.json` | `"firestore.rules"` | `"backend_firestore.rules"` |
| `backend_firebase.json` | `"source": "functions"` | `"source": "_deploy_functions"` |
| `backend_SETUP.md` | `perintah folder backend/ (langkah 5 & secret)` | `backend_deploy.sh` |

`CHANGELOG.md`, `TESTS.md`, dan `TESTS_V1.2.3.md` adalah catatan riwayat, jadi path lama di dalamnya sengaja dibiarkan.

## Hasil pengujian
| Uji | Hasil |
|---|---|
| Sintaks semua `.js`, `.json`, `.sh` | Lulus |
| `require` relatif dan file yang dirujuk `index.html` | Tidak ada yang hilang |
| `backend_test_handlers.test.js`, `backend_test_owner.test.js` | Lulus (Firestore palsu) |
| Browser Chromium, server lokal dengan subpath seperti GitHub Pages, asli vs FLAT: buka game, daftar, verifikasi, JKM ID, Cloud Save, login di sesi baru, reset progress | Lulus, hasil sama, tanpa 404 atau error halaman (akun memakai backend simulasi) |
| `tests_audit_t_col26.js` | Lulus |
| `tests_audit_t_acc26.js` (owner, admin, profil, achievement) | Lulus setelah penyesuaian lingkungan uji: path Chromium, batas waktu, abaikan error font tanpa internet. Penyesuaian ini tidak masuk ZIP |
| `backend_deploy.sh` (`firebase` tiruan, `npm install` asli) | Lulus sampai perintah deploy |
| Firebase Functions Emulator | 13 fungsi termuat; `claimPlayerId` tanpa login ditolak dengan benar |

## Belum diuji
- Deploy ke project Firebase asli, Auth/Firestore/Rules asli, email verifikasi, login Google.
- Langkah di Google Cloud Shell dan upload dari HP.
- GitHub Pages asli.
- `tests_audit_a_near.js` dan `a_scan.js` (alat diagnosa, hanya diperbaiki path-nya).

## Catatan lama (sudah ada sebelum restrukturisasi)
- `tests_t_acc.js` memakai `JKM.MockDB` yang tidak ada lagi di mock, jadi tes ini usang dan tidak dijalankan.
- `tests_audit_harness.js` masih menunjuk lokasi Playwright dan Chrome di komputer pengembang lama.
- `achievements` dan `handlers` punya salinan ganda untuk tes. Semuanya dipertahankan.
