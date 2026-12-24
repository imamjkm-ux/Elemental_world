#!/usr/bin/env bash
# Deploy Firebase dari struktur rata. Pakai:  bash backend_deploy.sh ID-PROJECT-FIREBASE
# Folder sementara _deploy_functions dibuat otomatis; tidak perlu diunggah ke GitHub.
set -euo pipefail
cd "$(dirname "$0")"
PROJECT="${1:?Tulis ID project. Contoh: bash backend_deploy.sh jkm-elemental-world}"
OUT=_deploy_functions
rm -rf "$OUT"
mkdir "$OUT"
cp backend_functions_package.json "$OUT/package.json"
cp backend_functions_index.js backend_functions_lib_handlers.js backend_functions_lib_achievements.js "$OUT/"
(cd "$OUT" && npm install)
firebase deploy --config backend_firebase.json --project "$PROJECT" --only firestore:rules,functions
