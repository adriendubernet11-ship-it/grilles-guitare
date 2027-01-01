// Application installable : synchronisation avec un fichier du Google Drive de l'utilisateur, par un script Google Apps Script.
// L'adresse du script et la clé restent dans cet appareil ; elles ne figurent jamais dans le code publié.
(function(){
const $=i=>document.getElementById(i),CLE='grilles-synchro',URLOK=/^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/;
let P=null,c={},occupe=false,encore=false,minu=0,dernier=0;
try{c=JSON.parse(localStorage.getItem(CLE)||'{}')}catch{}
c.bases=c.bases||{};c.supprs=c.supprs||{};c.depuis=c.depuis||0;
const garder=()=>{if(Y.gele)return;try{localStorage.setItem(CLE,JSON.stringify(c))}catch{}};
const heure=()=>new Date(dernier).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
async function appel(url,corps){
  // texte simple et sans en-tête particulier : Apps Script n'accepte pas les requêtes « preflight »
  const k=new AbortController(),t=setTimeout(()=>k.abort(),45000);
  try{const r=await fetch(url,{method:'POST',body:JSON.stringify(corps),signal:k.signal,redirect:'follow'});const x=await r.text();try{return JSON.parse(x)}catch{throw{lu:'Le script Google ne répond pas comme prévu. Vérifie qu’il est déployé avec l’accès « Tout le monde ».'}}}
  catch(e){throw e?.lu?e:{reseau:1}}finally{clearTimeout(t)}
}
const Y=window.Synchro={active:true,gele:false,
  brancher(p){P=p;
    $('dsync').addEventListener('click',clic);
    if(c.url)Y.lancer();else P.etat('Enregistré sur cet appareil');
    addEventListener('online',()=>Y.lancer(true));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)Y.lancer(true);else if(modifs().length)envoi()});
    setInterval(()=>{if(!document.hidden&&c.url)Y.lancer(true)},60000);
    lien();addEventListener('hashchange',lien);P.rafraichir();navigator.storage?.persist?.().catch?.(()=>{})},
  supprimer(t,id){if(c.bases[id]||c.url)c.supprs[id]=t;garder();Y.lancer()},
  // regroupe les modifications rapprochées avant l'envoi
  lancer(vite){if(!P||Y.gele)return;if(!c.url){P.etat('Enregistré sur cet appareil');return}clearTimeout(minu);if(!vite)P.etat('Enregistré ici, envoi…');minu=setTimeout(envoi,vite?50:2500)},
  panneau:bt=>`<h2>Synchronisation</h2><p>${c.url?(dernier?'Dernière synchronisation à '+heure()+'.':'Connectée à ton Google Drive.'):'Les grilles sont gardées sur cet appareil seulement.'}</p><div class="g" style="--n:${c.url?2:1}">${c.url?bt('synchroGo','','Synchroniser'):''}${bt('synchro','',c.url?'Réglages':'Connecter à Google Drive')}</div>`,
  ouvrir(){$('dst').textContent='Synchronisation';dessiner();$('dsync').showModal()}
};
function modifs(){
  const L=[];if(!P)return L;
  for(const id in P.sales)if(P.tous[id])L.push({t:'g',id,json:JSON.stringify(P.tous[id]),base:c.bases[id]||0});
  for(const id in P.salesL)if(P.listes[id])L.push({t:'l',id,json:JSON.stringify(P.listes[id]),base:c.bases[id]||0});
  for(const id in c.supprs)L.push({t:c.supprs[id],id,json:null,base:c.bases[id]||0});
  return L;
}
async function envoi(){
  if(!c.url||Y.gele)return;if(occupe){encore=true;return}
  if(navigator.onLine===false){P.etat('Hors connexion, gardé sur cet appareil');return}
  occupe=true;const L=modifs().slice(0,200),env=new Map(L.map(m=>[m.id,m]));let suite=false;
  try{
    const r=await appel(c.url,{cle:c.cle,lot:c.lot||'',depuis:c.depuis,modifs:L});
    if(!r.ok)throw{lu:r.erreur==='cle'?'La clé de synchronisation est refusée. Ouvre Page, Synchronisation, Réglages.':'Le script Google signale une erreur : '+String(r.erreur||'inconnue').slice(0,120)};
    if(c.lot&&c.lot!==r.lot){ // le fichier du Drive a été remplacé : tout renvoyer
      c.bases={};c.depuis=0;c.lot=r.lot;for(const id in P.tous)P.sales[id]=1;for(const id in P.listes)P.salesL[id]=1;garder();suite=true;
    }else{c.lot=r.lot;recevoir(r,env);suite=modifs().length>0&&L.length===200||r.refus.length>0}
    dernier=Date.now();garder();P.cache();P.etat(modifs().length?'Enregistré ici, envoi…':'Synchronisé à '+heure());if(modifs().length)suite=true;
  }catch(e){P.etat(e?.reseau?'Hors connexion, gardé sur cet appareil':'Synchronisation en échec');if(e?.lu)P.dire(e.lu);if(!e?.lu&&!e?.reseau)console.error(e)}
  occupe=false;if(encore||suite){encore=false;clearTimeout(minu);minu=setTimeout(envoi,1500)}
}
function recevoir(r,env){
  const refus=new Set(r.refus);let change=false,copies=0;
  for(const e of r.entrees){
    const m=env.get(e.id),sale=e.t==='l'?P.salesL:P.sales,ici=e.t==='l'?P.listes:P.tous,o=e.json==null?null:JSON.parse(e.json);
    if(m&&!refus.has(e.id)){ // notre version est enregistrée
      c.bases[e.id]=e.n;if(m.json===null){if(c.supprs[e.id])delete c.supprs[e.id]}else if(ici[e.id]&&JSON.stringify(ici[e.id])===m.json)delete sale[e.id];continue}
    if(m&&refus.has(e.id)){ // modifiée ailleurs entre-temps : on ne perd aucune des deux versions
      if(m.json===null)delete c.supprs[e.id];
      else if(e.t==='g'&&o&&P.canon(ici[e.id])!==P.canon(o)){P.bifurquer(e.id);copies++}
      delete sale[e.id];
    }else if(sale[e.id])continue; // modifiée ici pendant l'échange : réglé au prochain envoi
    if(c.supprs[e.id]&&!m)continue;
    c.bases[e.id]=e.n;if(JSON.stringify(ici[e.id]??null)!==JSON.stringify(o)){P.poser(e.t,e.id,o);change=true}
  }
  c.depuis=r.n;if(change||copies)P.rafraichir();
  if(copies)P.dire(copies>1?`${copies} grilles ont été modifiées sur deux appareils. Les deux versions sont gardées, avec la mention « autre version ».`:'Cette grille a été modifiée sur deux appareils. Les deux versions sont gardées, avec la mention « autre version ».');
}

// ---------- réglages et connexion du second appareil
const b64=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d64=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
let attente=null; // connexion proposée par un lien, à confirmer
function lien(){
  const m=/^#c=([\w-]+)$/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname);
  try{const o=JSON.parse(d64(m[1]));if(!URLOK.test(o.u)||typeof o.k!=='string')throw 0;attente=o;Y.ouvrir()}catch{P.dire('Ce lien de connexion n’est pas valable.')}
}
function dessiner(){
  const D=$('dsyncc');
  if(attente)D.innerHTML='<p>Un lien propose de synchroniser cet appareil avec un Google Drive. N’accepte que s’il vient de ton autre appareil.</p><div class="bas"><button data-s="accepter" class="fort">Connecter cet appareil</button><button data-s="refuser">Refuser</button></div>';
  else if(!c.url)D.innerHTML='<p>Colle l’adresse et la clé données par ton script Google (voir le guide d’installation). Tu peux aussi coller, dans la première case, le lien de connexion copié sur ton autre appareil.</p><label>Adresse du script, ou lien de connexion<input id="su" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"></label><label>Clé<input id="sk" autocomplete="off" autocapitalize="off" spellcheck="false"></label><p id="serr" role="alert" style="color:#ffb3b3"></p><div class="bas"><button data-s="connecter" class="fort">Connecter</button><button data-s="fermer">Fermer</button></div>';
  else{
    const u=location.origin+location.pathname+'#c='+b64(JSON.stringify({u:c.url,k:c.cle})),q=qrcode(0,'L');q.addData(u);q.make();
    D.innerHTML=`<p>Pour connecter la tablette, scanne ce code avec son appareil photo et ouvre le lien dans Chrome. Sur un iPad, copie plutôt le lien et colle-le dans l’application installée : Page, Connecter à Google Drive. Ce code donne accès à tes grilles : ne le partage pas.</p><div style="background:#fff;padding:14px;width:min(300px,100%);margin:12px auto;border-radius:6px">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div><div class="bas"><button data-s="copier">Copier le lien</button><button data-s="couper">${D.dataset.sur?'Confirmer ?':'Déconnecter cet appareil'}</button><button data-s="fermer" class="fort">Fermer</button></div>`;D.dataset.u=u}
}
async function brancherSur(url,cle){
  const r=await appel(url,{cle,lot:'',depuis:0,modifs:[],essai:1});if(!r.ok)throw{lu:r.erreur==='cle'?'Clé refusée. Recopie-la depuis le journal du script.':'Erreur du script : '+String(r.erreur).slice(0,120)};
  c={url,cle,lot:'',depuis:0,bases:{},supprs:{}};for(const id in P.tous)P.sales[id]=1;for(const id in P.listes)P.salesL[id]=1;garder();P.cache();Y.lancer(true);
}
async function clic(e){
  const s=e.target.closest('button')?.dataset.s,D=$('dsyncc');if(!s)return;const f=()=>$('dsync').close();if(s!=='couper')delete D.dataset.sur;
  if(s==='fermer')f();else if(s==='refuser'){attente=null;f()}
  else if(s==='accepter'){const o=attente;e.target.disabled=true;try{await brancherSur(o.u,o.k);attente=null;f();P.dire('Appareil connecté. Tes grilles arrivent.')}catch(x){e.target.disabled=false;P.dire(x.lu||'Pas de connexion à Google. Réessaie dans un instant.')}}
  else if(s==='connecter'){let u=$('su').value.trim(),k=$('sk').value.trim();const lc=/#c=([\w-]+)$/.exec(u);if(lc)try{const o=JSON.parse(d64(lc[1]));u=String(o.u);k=String(o.k)}catch{}const E=t=>$('serr').textContent=t;if(!URLOK.test(u))return E('L’adresse doit commencer par https://script.google.com/macros/s/ et finir par /exec.');if(!k)return E('La clé manque.');
    e.target.disabled=true;E('Connexion…');try{await brancherSur(u,k);dessiner();P.rafraichir()}catch(x){e.target.disabled=false;E(x.lu||'Pas de réponse. Vérifie la connexion et que le script est déployé avec l’accès « Tout le monde ».')}}
  else if(s==='copier'){try{await navigator.clipboard.writeText(D.dataset.u);e.target.textContent='Lien copié'}catch{P.dire('La copie n’a pas fonctionné.')}}
  else if(s==='couper'){if(!D.dataset.sur){D.dataset.sur=1;dessiner();return}delete D.dataset.sur;c={bases:{},supprs:{},depuis:0};garder();dernier=0;P.etat('Enregistré sur cet appareil');P.rafraichir();f()}
}

// ---------- une seule fenêtre à la fois : deux fenêtres écraseraient mutuellement leurs données
function bloquer(){Y.gele=true;const d=document.createElement('div');d.setAttribute('role','alertdialog');d.style.cssText='position:fixed;inset:0;z-index:99;background:#2b121b;color:#fff;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;font-size:18px';d.innerHTML='<p style="margin:0">Grilles est ouverte dans une autre fenêtre.</p><button style="background:#ffdc4a;color:#2b121b;font-weight:600">Utiliser celle-ci</button>';d.querySelector('button').onclick=()=>{sessionStorage.setItem('prendre','1');location.reload()};document.body.append(d)}
if(navigator.locks){const pr=sessionStorage.getItem('prendre');sessionStorage.removeItem('prendre');
  navigator.locks.request('grilles',pr?{steal:true}:{ifAvailable:true},v=>v?new Promise(()=>{}):bloquer()).catch(()=>bloquer())}

// ---------- installation et fonctionnement hors connexion
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('installer').hidden=false});
addEventListener('appinstalled',()=>{$('installer').hidden=true});
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
if(ios&&!navigator.standalone)$('installer').hidden=false; // Apple ne permet pas d'installation par bouton : on explique la marche à suivre
$('installer').onclick=async()=>{
  if(ios&&!inst){$('dsyncc').innerHTML='<p>Dans Safari :</p><ol style="margin:0;padding-left:1.4em;line-height:1.7"><li>Touche le bouton Partager (un carré avec une flèche vers le haut).</li><li>Choisis « Sur l’écran d’accueil », puis « Ajouter ».</li><li>Ouvre ensuite Grilles avec sa nouvelle icône.</li></ol><p>Installe avant de saisir des grilles : sur iPad, l’application ne voit pas celles créées dans Safari. Si tu en as déjà, transfère-les avec Page, Tout enregistrer, puis Importer.</p><div class="bas"><button data-s="fermer" class="fort">J’ai compris</button></div>';$('dst').textContent='Installer sur iPad';$('dsync').showModal();return}
  if(!inst)return;inst.prompt();await inst.userChoice;inst=null;$('installer').hidden=true};
})();
