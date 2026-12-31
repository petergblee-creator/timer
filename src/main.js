import {initializeApp} from 'firebase/app';
import {initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut} from 'firebase/auth';
import {getFirestore, collection, doc, getDoc, getDocs, query, where, orderBy, writeBatch, setDoc, serverTimestamp, Timestamp, Bytes} from 'firebase/firestore/lite';
import {makeSync} from './core.js';
const app = initializeApp({apiKey: 'AIzaSyC2ohqgOSSxO7PL4xI6mlTwGCjmXxlxVeQ', authDomain: 'workout-log-f76d4.firebaseapp.com', projectId: 'workout-log-f76d4', messagingSenderId: '991118539859', appId: '1:991118539859:web:1ba16b7ea9942ae0915aa6'});
const db = getFirestore(app); let uid = null, S = null;
const C = n => collection(db, 'u', uid, n), id = k => encodeURIComponent(k).slice(0, 1400);
const be = {
  async pull(cur) { let from = cur ? new Timestamp(cur[0], cur[1]) : new Timestamp(0, 0); if (cur && Date.now() / 1000 - cur[0] < 120) from = new Timestamp(cur[0] - 3, 0);
    const q = await getDocs(query(C('s'), where('sv', '>', from), orderBy('sv'))); let last = cur || 0; const docs = [];
    q.forEach(z => { const x = z.data(); docs.push({p: x.p, v: x.v, d: x.d, a: x.a}); last = [x.sv.seconds, x.sv.nanoseconds]; }); return {docs, cur: last}; },
  async push(L) { const b = writeBatch(db); L.forEach(x => b.set(doc(C('s'), id(x.p)), Object.assign({sv: serverTimestamp()}, x))); await b.commit(); },
  async putPhoto(k, b) { await setDoc(doc(C('p'), id(k)), {b: Bytes.fromUint8Array(new Uint8Array(await b.arrayBuffer())), m: b.type || 'image/jpeg', sv: serverTimestamp()}); },
  async getPhoto(k) { const z = await getDoc(doc(C('p'), id(k))); if (!z.exists()) return null; const x = z.data(); return new Blob([x.b.toUint8Array()], {type: x.m}); }};
boot(be, async () => { const auth = initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver});
  return {login: () => { const g = new GoogleAuthProvider(); g.setCustomParameters({prompt: 'select_account'}); return signInWithPopup(auth, g); }, logout: () => signOut(auth), on: f => onAuthStateChanged(auth, u => { uid = u && u.uid; f(uid); })}; });
import {boot} from './ui.js';
