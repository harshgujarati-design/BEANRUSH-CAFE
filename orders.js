import {FIREBASE} from './firebase-config.js';
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const cloud=!!(FIREBASE&&FIREBASE.apiKey&&!/^PASTE/.test(FIREBASE.apiKey));
const sorted=a=>a.slice().sort((x,y)=>(y.n||0)-(x.n||0));
let impl;
if(!cloud){
  // Demo mode: orders live in this browser only. Admin password is set here.
  const KEY='beanrush_orders',PASS='beanrush123';
  const jget=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
  const jset=a=>{try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(e){return false}};
  const authed=()=>{try{return sessionStorage.getItem('br_admin')==='1'}catch(e){return false}};
  const subs=new Set(),runs=new Set();
  const ping=()=>runs.forEach(f=>f());
  impl={
    async add(o){const a=jget();o.n=a.reduce((m,x)=>Math.max(m,x.n||0),1000)+1;o.id='BR-'+o.n;a.push(o);const ok=jset(a);ping();return ok?o:null},
    async get(id){return jget().find(x=>x.id===id)||null},
    watchOne(id,cb){const run=()=>cb(jget().find(x=>x.id===id)||null);runs.add(run);run();const t=setInterval(run,2000);return()=>{runs.delete(run);clearInterval(t)}},
    watch(cb){const run=()=>cb(sorted(jget()));runs.add(run);run();const t=setInterval(run,3000);return()=>{runs.delete(run);clearInterval(t)}},
    async setStatus(id,s){const a=jget();const o=a.find(x=>x.id===id);if(o){o.status=s;jset(a)}ping()},
    async remove(id){jset(jget().filter(x=>x.id!==id));ping()},
    async clear(){jset([]);ping()},
    async login(u,p){if(p!==PASS)throw new Error('bad password');try{sessionStorage.setItem('br_admin','1')}catch(e){}subs.forEach(f=>f(true))},
    async logout(){try{sessionStorage.removeItem('br_admin')}catch(e){}subs.forEach(f=>f(false))},
    onAuth(cb){subs.add(cb);cb(authed())}
  };
}else{
  // Cloud mode: Firebase Firestore + Authentication. Orders are shared across all devices.
  const B='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,F,U]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-firestore.js'),import(B+'firebase-auth.js')]);
  const app=A.initializeApp(FIREBASE),db=F.getFirestore(app),auth=U.getAuth(app);
  const col=F.collection(db,'orders'),ref=id=>F.doc(db,'orders',id);
  const AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const rid=()=>{let s='BR-';crypto.getRandomValues(new Uint8Array(6)).forEach(x=>{s+=AL[x%AL.length]});return s};
  impl={
    async add(o){for(let i=0;i<4;i++){const id=rid();const d={...o,id,n:Date.now()};try{await F.setDoc(ref(id),d);return d}catch(e){console.error(e)}}return null},
    async get(id){try{const s=await F.getDoc(ref(id));return s.exists()?s.data():null}catch(e){return null}},
    watchOne(id,cb){return F.onSnapshot(ref(id),s=>cb(s.exists()?s.data():null),()=>cb(null))},
    watch(cb){return F.onSnapshot(col,s=>cb(sorted(s.docs.map(d=>d.data()))),e=>console.error(e))},
    async setStatus(id,st){await F.updateDoc(ref(id),{status:st})},
    async remove(id){await F.deleteDoc(ref(id))},
    async clear(){const s=await F.getDocs(col);await Promise.all(s.docs.map(d=>F.deleteDoc(d.ref)))},
    login(u,p){return U.signInWithEmailAndPassword(auth,u,p)},
    logout(){return U.signOut(auth)},
    onAuth(cb){return U.onAuthStateChanged(auth,u=>cb(!!u))}
  };
}
export const BR=impl;
