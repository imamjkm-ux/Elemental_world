'use strict';
/* Cloud Functions (Firebase, generasi 2). Deploy: lihat backend_SETUP.md. File ini ada di ROOT (struktur flat); firebase.json memakai functions.source = ".".  Auth & email_verified diambil dari token Firebase Auth. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { defineSecret } = require('firebase-functions/params');
const crypto = require('crypto');
const { makeHandlers } = require('./server-handlers');
const SETUP_HASH = defineSecret('OWNER_SETUP_HASH');   // sha256 dari kode setup rahasia buatan Owner (lihat SETUP.md)
const OWNER_EMAIL = 'imamjkm@gmail.com';
admin.initializeApp();
const fs = admin.firestore();
const db = { doc: function (p) { return fs.doc(p); }, runTransaction: function (f) { return fs.runTransaction(f); } };
const mk = function () { return makeHandlers({ db: db, crypto: crypto, ownerEmail: OWNER_EMAIL, ownerSetupHash: SETUP_HASH.value() }); };
const H = makeHandlers({ db: db, crypto: crypto, ownerEmail: OWNER_EMAIL, ownerSetupHash: '' });
const wrap = function (name, secrets) { return onCall({ region: 'asia-southeast2', enforceAppCheck: false, secrets: secrets || [] }, async function (req) { try { const h = secrets ? mk() : H; return await h[name]({ uid: req.auth && req.auth.uid, token: req.auth && req.auth.token }, req.data || {}); } catch (e) { if (e && e.code && !(e instanceof HttpsError)) throw new HttpsError(e.code, e.message); throw e; } }); };
['bootstrapAccount', 'claimPlayerId', 'resetProgress', 'syncSummary', 'ownerStatus', 'ownerSetAdminPassword', 'ownerAdminLogin', 'ownerAdminLogout', 'adminCommand', 'updateProfile', 'getPublicProfile', 'startSession', 'heartbeat', 'endSession', 'saveCloud', 'getCloudSave'].forEach(function (n) { exports[n] = wrap(n); });
['initOwner', 'ownerResetAdminPassword'].forEach(function (n) { exports[n] = wrap(n, [SETUP_HASH]); });   // memakai secret kode setup
