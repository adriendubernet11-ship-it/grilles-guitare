// Moteur de dessin commun : la même description de page produit le SVG à l'écran et le PDF vectoriel.
// Toutes les coordonnées sont en millimètres sur une page A4 (210 × 297).
(function(){
const W=POLICES.w,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const larg=(s,t,b)=>{let l=0;for(const c of String(s))l+=(W[b?'bold':'reg'][c]??.5);return l*t};
const net=s=>String(s??'').replace(/♭/g,'b').replace(/♯/g,'#').replace(/[’‘]/g,"'").replace(/[^\n\x20-\xffŒœ–—…€]/g,'');

function stylo(emit){ // fonctions communes aux deux sorties
  const p=emit;
  p.fit=(s,x,y,t,max,o={})=>{s=net(s);const l=larg(s,t,o.b);if(l>max)t*=max/l;p.text(s,x,y,t,o);return t};
  return p;
}
function versSVG(){
  const o=[];const n=v=>+v.toFixed(3);
  return stylo({o,
    rect:(x,y,w,h,f,s,l)=>o.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${l}"`:''}/>`),
    line:(a,b,c,d,l=.25,k='#111',dash)=>o.push(`<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="${k}" stroke-width="${l}" stroke-linecap="round" fill="none"${dash?` stroke-dasharray="${dash}"`:''}/>`),
    poly:(q,f,s,l)=>o.push(`<path d="M${q.map(a=>n(a[0])+' '+n(a[1])).join('L')}${f?'Z':''}" fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"`:''}/>`),
    ell:(x,y,a,b,f,s,l)=>o.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${l}"`:''}/>`),
    text:(s,x,y,t,q={})=>o.push(`<text x="${n(x)}" y="${n(y)}" font-size="${n(t)}" font-weight="${q.b?600:500}" text-anchor="${q.a||'start'}" fill="${q.k||'#111'}">${esc(net(s))}</text>`)
  });
}
function versPDF(d){
  const st=(f,s,l)=>{if(f)d.setFillColor(f);if(s){d.setDrawColor(s);d.setLineWidth(l)}return f&&s?'FD':f?'F':'S'};
  d.setLineCap('round');d.setLineJoin('round');
  return stylo({
    rect:(x,y,w,h,f,s,l)=>d.rect(x,y,w,h,st(f,s,l)),
    line:(a,b,c,e,l=.25,k='#111111',dash)=>{st(0,k==='#111'?'#111111':k,l);if(dash)d.setLineDashPattern(dash.split(' ').map(Number),0);d.line(a,b,c,e);if(dash)d.setLineDashPattern([],0)},
    poly:(q,f,s,l)=>{const m=st(f,s,l);if(q.length<2)return;d.lines(q.slice(1).map((a,i)=>[a[0]-q[i][0],a[1]-q[i][1]]),q[0][0],q[0][1],[1,1],m,!!f)},
    ell:(x,y,a,b,f,s,l)=>d.ellipse(x,y,a,b,st(f,s,l)),
    text:(s,x,y,t,q={})=>{d.setFont('Barlow',q.b?'bold':'normal');d.setFontSize(t/.352778);d.setTextColor(q.k||'#111111');d.text(net(s),x,y,{align:{middle:'center',end:'right'}[q.a]||'left'})}
  });
}

// ---------- accords
const SUF=/^(maj|min|dim|aug|sus|add|alt|no|m|M|[0-9]|b|#|\+|-|\(|\)|°|ø)*$/;
function lire(t){
  const m=/^([A-Ga-g])([#b]?)([^/]*)(?:\/([A-Ga-g])([#b]?))?$/.exec(net(t));
  return m&&SUF.test(m[3])?{r:m[1].toUpperCase(),a:m[2],s:m[3],b:(m[4]||'').toUpperCase(),ba:m[5]||''}:null;
}
const propre=t=>{const a=lire(t);return a?a.r+a.a+a.s+(a.b?'/'+a.b+a.ba:''):t};
function alt(p,q,x,y,s){ // bémol et dièse tracés ; y = ligne de base, s = hauteur
  const l=s*.09;
  if(q==='b')p.poly([[x,y-s],[x,y],[x+s*.22,y-s*.16],[x+s*.33,y-s*.34],[x+s*.27,y-s*.47],[x+s*.13,y-s*.47],[x,y-s*.36]],0,'#111',l);
  else{p.line(x+s*.13,y-s*.9,x+s*.13,y,l);p.line(x+s*.31,y-s*.98,x+s*.31,y-s*.08,l);p.line(x,y-s*.54,x+s*.44,y-s*.68,l*1.7);p.line(x,y-s*.24,x+s*.44,y-s*.38,l*1.7)}
}
const lA=(q,s)=>q==='b'?s*.42:s*.52;
function soupir(p,x,y,s){p.poly([[x-s*.12,y-s*.5],[x+s*.14,y-s*.18],[x-s*.08,y+s*.05],[x+s*.16,y+s*.3],[x-s*.08,y+s*.22],[x-s*.1,y+s*.38],[x+s*.04,y+s*.52]],0,'#111',s*.11)}
function pct(p,x,y,s,w=1){p.line(x-s*.42*w,y+s*.38,x+s*.42*w,y-s*.38,s*.09);p.ell(x-s*.3*w,y-s*.2,s*.085,s*.085,'#111');p.ell(x+s*.3*w,y+s*.2,s*.085,s*.085,'#111')}
function accord(p,t,cx,cy,T,max,pile){
  if(!t||t==='-')return;
  if(t==='%')return pct(p,cx,cy,T*.8);
  if(t==='.')return soupir(p,cx,cy,T*.8);
  if(t==='_'){const u=T*.3;p.line(cx-u*1.3,cy-u*.5,cx+u*1.3,cy-u*.5,.25);p.rect(cx-u*.7,cy-u*.5,u*1.4,u*.8,'#111');return}
  if(t==='x'||t==='X'){const u=T*.3;for(let i=-2;i<=2;i++){const k=u-Math.abs(i)*u*.25;p.line(cx-k+i*u*.45,cy+k,cx+k+i*u*.45,cy-k,.22);p.line(cx-k+i*u*.45,cy-k,cx+k+i*u*.45,cy+k,.22)}return}
  const a=lire(t);
  if(!a){const s=T*.46;p.fit(t,cx,cy+s*.35,s,max,{a:'middle',b:1});return}
  if(pile&&!a.b&&a.s.length>2){accord(p,a.r+a.a,cx,cy-T*.34,T*.95,max);p.fit(a.s,cx,cy+T*.68,T*.72,max,{a:'middle',b:1});return}
  const plan=T=>{const q=[];let x=0;const tx=(s,t,dy)=>{q.push(['t',s,x,dy,t]);x+=larg(s,t,1)},ac=(s,h,dy)=>{q.push(['a',s,x+h*.06,dy,h]);x+=lA(s,h)+h*.06};
    tx(a.r,T,0);if(a.a)ac(a.a,T*.46,-T*.3);
    let s=a.s,m=/^(m(?!aj)|min|-)/.exec(s);if(m){tx('m',T*.62,0);s=s.slice(m[0].length)}
    for(const z of s.match(/[#b]|[^#b]+/g)||[])/[#b]/.test(z)?ac(z,T*.38,-T*.14):tx(z,T*.52,-T*.14);
    if(a.b){tx('/',T*.7,0);tx(a.b,T*.7,0);if(a.ba)ac(a.ba,T*.36,-T*.2)}
    return[q,x]};
  let[q,l]=plan(T);if(l>max){T*=max/l;[q,l]=plan(T)}
  const x0=cx-l/2,y0=cy+T*.35;
  for(const[k,s,x,dy,h]of q)k==='t'?p.text(s,x0+x,y0+dy,h,{b:1}):alt(p,s,x0+x,y0+dy,h);
}

// ---------- rythme
const RY={o:1.7,b:1.35,B:1.7,n:1.35,N:1.7,q:1.8,c:3.3,t:4.5,d:5,s:1.2,D:1.35,U:1.35,X:1.4,G:1.35,H:1.35,p:.01};
function rythme(p,str,cx,cy,max,h){
  const J=[...str].filter(c=>RY[c]);if(!J.length)return;
  let u=h/3.1,L=J.reduce((a,c)=>a+RY[c],0);if(L*u>max)u=max/L;
  let x=cx-L*u/2;const bas=cy+u*1.3,ht=cy-u*1.4,f=u*.13;
  const tete=(x,plein=1)=>p.ell(x,bas,u*.42,u*.31,plein?'#111':'#fff','#111',f),hampe=x=>p.line(x+u*.38,bas,x+u*.38,ht,f);
  const bande=(a,b,y)=>p.poly([[a+u*.32,y],[b+u*.44,y],[b+u*.44,y+u*.42],[a+u*.32,y+u*.42]],'#111');
  let P=[[cx,cy]];const pt=(x,y)=>p.ell(x,y,u*.3,u*.3,'#111');
  for(const c of J){const w=RY[c]*u,m=x+u*.55;
    if(c==='p'){for(const[a,b]of P)pt(a,b);continue} // piqué : un point sous la note ou la flèche qui précède
    P='ctd'.includes(c)?Array.from({length:{c:2,t:3,d:4}[c]},(_,i)=>[m+i*u*(c==='d'?1.05:1.2),bas+u*.85]):[['bBnNq'.includes(c)?m:x+w/2,c==='o'?cy+u*1.05:'DUXGH'.includes(c)?cy+u*2:bas+u*.85]];
    if(c==='o')p.ell(x+w/2,cy,u*.62,u*.42,'#fff','#111',f*1.6);
    else if('bBnN'.includes(c)){tete(m,'nN'.includes(c));hampe(m);if('BN'.includes(c))p.ell(m+u*.72,bas,u*.13,u*.13,'#111')}
    else if(c==='q'){tete(m);hampe(m);p.poly([[m+u*.38,ht],[m+u*.95,ht+u*.75],[m+u*.8,ht+u*1.4]],0,'#111',f*1.5)}
    else if('ctd'.includes(c)){const k={c:2,t:3,d:4}[c],e=u*(c==='d'?1.05:1.2);for(let i=0;i<k;i++){tete(m+i*e);hampe(m+i*e)}bande(m,m+(k-1)*e,ht);if(c==='d')bande(m,m+(k-1)*e,ht+u*.7)}
    else if(c==='s')soupir(p,x+w/2,cy,u*2.2);
    else{const X=x+w/2,up='UH'.includes(c),a=up?cy-u*1.45:cy+u*1.45,b=up?cy+u*1.45:cy-u*1.45,s=up?1:-1,g='GH'.includes(c);
      p.line(X,b,X,a,f*1.3,'#111',g?`${(u*.3).toFixed(2)} ${(u*.45).toFixed(2)}`:0);p.poly([[X-u*.36,a+s*u*.55],[X,a],[X+u*.36,a+s*u*.55]],0,'#111',f*1.3);
      if(c==='X'){p.line(X-u*.35,cy-u*.7,X+u*.35,cy,f*1.3);p.line(X-u*.35,cy,X+u*.35,cy-u*.7,f*1.3)}}
    x+=w}
}

// position de la première et de la dernière tête de note, par rapport au centre du rythme
function tetes(str,max,h){str=(str||'').replace(/p/g,'');
  const J=[...str||''].filter(c=>RY[c]);if(!J.length||!/[obBnNqctd]/.test(J[0])||!/[obBnNqctd]/.test(J[J.length-1]))return null;
  let u=h/3.1;const L=J.reduce((a,c)=>a+RY[c],0);if(L*u>max)u=max/L;
  const f=J[0],l=J[J.length-1],g=-L*u/2,d=L*u/2-RY[l]*u,dans=(c,fin)=>c==='o'?RY.o*u/2:u*.55+(fin?{c:1.2,t:2.4,d:3.15}[c]||0:0)*u;
  return{a:g+dans(f,0),b:d+dans(l,1),bas:l==='o'?u*.42:u*1.62,basA:f==='o'?u*.42:u*1.62,u};
}
// liaison : croissant effilé de A à B ; s=1 vers le bas, s=-1 vers le haut ; t0..t1 pour n'en tracer qu'une moitié
function liaison(p,xa,xb,y,s,t0=0,t1=1,fmax=2.6){
  const f=Math.min(fmax,Math.max(1.1,(xb-xa)*.14)),N=18,q=e=>Array.from({length:N+1},(_,i)=>{const t=t0+(t1-t0)*i/N,k=4*t*(1-t);return[xa+(xb-xa)*t,y+s*(f*Math.pow(k,.8)+e*k)]});
  p.poly([...q(.18),...q(-.18).reverse()],'#111','#111',.14);
}
// ---------- partages de la mesure : traits, puis emplacements [cx, cy, largeur max, taille]
const D=[0,1,1,0],X=[0,0,1,1];
const DIV={
 '1':{n:1,l:[],s:[[.5,.5,.88,1]]},
 '2':{n:2,l:[D],s:[[.27,.32,.5,.74],[.73,.7,.5,.74]]},
 '3a':{n:3,l:[D,[0,0,.5,.5]],s:[[.15,.5,.27,.5],[.5,.2,.5,.5],[.73,.7,.5,.74]]},
 '3b':{n:3,l:[D,[.5,.5,1,1]],s:[[.27,.32,.5,.74],[.85,.5,.27,.5],[.5,.82,.5,.5]]},
 '3g':{n:3,l:[[0,1,.5,.5],[.5,.5,1,1],[.5,.5,.5,1]],s:[[.5,.25,.86,.8],[.64,.83,.24,.4],[.37,.83,.22,.4]]},
 '4x':{n:4,l:[D,X],s:[[.15,.5,.27,.5],[.5,.19,.5,.5],[.85,.5,.27,.5],[.5,.82,.5,.5]]},
 '4f':{n:4,l:[D,[0,0,.5,.5],[.5,0,.5,.5]],s:[[.14,.52,.26,.5],[.37,.17,.22,.4],[.64,.17,.24,.4],[.73,.7,.5,.74]]},
 '4g':{n:4,l:[D,[.5,.5,1,1],[.5,.5,.5,1]],s:[[.27,.32,.5,.74],[.86,.48,.26,.5],[.64,.83,.24,.4],[.37,.83,.22,.4]]},
 '4c':{n:4,l:[],s:[[.27,.27,.44,.6],[.73,.27,.44,.6],[.27,.75,.44,.6],[.73,.75,.44,.6]]},
 '5x':{n:5,l:[D,X,[.5,0,.5,.5]],s:[[.14,.52,.26,.5],[.37,.17,.22,.4],[.64,.17,.24,.4],[.85,.5,.27,.5],[.5,.82,.5,.5]]}
};
// place du rythme propre à chaque accord (mesures en 3, 4 ou 5) : [cx, cy, largeur max, hauteur], puis décalage et largeur de l'accord
const GH=[.63,.14,.34,.2],BD=[.38,.87,.32,.2],GA=[.1,.74,.18,.19,0,-.05],DR=[.9,.74,.18,.19,0,-.05],HA=[.7,.11,.2,.17,-.07,0,.3],BA=[.7,.89,.2,.17,-.07,0,.3],H1=[.455,.35,.08,.15],H2=[.545,.35,.08,.15];
const RP={'3a':[GA,HA,BD],'3b':[GH,DR,BA],'3g':[[.77,.24,.4,.24,-.2,0,.5],[.545,.65,.08,.15],[.455,.65,.08,.15]],'4x':[GA,HA,DR,BA],'4f':[GA,H1,H2,BD],'4g':[GH,DR,[.545,.65,.08,.15],[.455,.65,.08,.15]],'4c':[[.27,.47,.4,.13,0,-.05],[.73,.47,.4,.13,0,-.05],[.27,.94,.4,.12,0,-.05],[.73,.94,.4,.12,0,-.05]],'5x':[GA,H1,H2,DR,BA]};
// une note comme « x4 » s'écrit d'office en grand
const tailleNote=t=>/^\s*[x×]\s*\d+\s*$/i.test(t)?3:1;
const COUL={jaune:'#fff07a',bleu:'#b5d3ff',rouge:'#f6b9b9',vert:'#bfe5a3',orange:'#ffd08a',violet:'#d3c6f7',rose:'#f8bfe2',gris:'#dcdcdc'};

// hauteur prise par une portée et place des six lignes : une portée avec rythme est plus haute
const gabarit=t=>t.r&&Object.keys(t.r).length?(t.bas?[23.5,3]:[23.5,7.6]):[19,3];
function geo(s){
  const x0=23,cw=21.25,y0=27,n=s.rows.length,tb=s.tabs.map(gabarit),ht=tb.reduce((a,q)=>a+q[0],0),nt=tb.length,nn=s.notes?net(s.notes).split('\n').slice(0,5).length:0;
  const reste=289-y0-ht-(s.diag?31:0)-(nn?nn*4+3:0),rh=Math.min(22,reste/n),yt=y0+n*rh+6,yd=yt+ht-(nt?1:3);let b=yt;const tabs=tb.map(([h,o])=>{const q={haut:b,h,y:b+o};b+=h;return q});
  return{x0,cw,y0,rh,n,tabs,yt,yd,yn:yd+(s.diag?31:0)+4,nn,W:8*cw,X:x0+8*cw};
}
const boiteHors=(g,s,i)=>s.rows[i].c[7].rc?{x:g.X+3.8,w:11.7}:{x:g.X,w:14.5};
// portée : l = nombre de positions (croches), b = positions des barres de mesure
const longueur=t=>t.l||32,traits=t=>t.b||[8,16,24];
// rythme sous une portée. t.r : {position: valeur}, avec « ~ » à la fin pour une liaison vers la valeur suivante
// o ronde, b blanche, B blanche pointée, n noire, N noire pointée, q croche, d double, t triolet de croches, s soupir, h demi-soupir
const DUREE=[[8,'o'],[6,'B'],[4,'b'],[3,'N'],[2,'n'],[1,'q']];
const debutMesure=(t,c)=>{const b=traits(t);if(b.length&&c<b[0])return t.k?b[0]-8:0;return Math.max(0,...b.filter(x=>x<=c))};
function rythmeTab(p,t,x0,W,y){ // au-dessus de la portée, ou au-dessous si t.bas
  const R=t.r||{},l=longueur(t),X=c=>x0+(c+.5)*W/l,k=t.bas?1:-1,a0=t.bas?y+13.5:y-1.5,a=a0,z=a+k*3.7,cs=Object.keys(R).map(Number).filter(c=>c<l).sort((m,n)=>m-n);
  const grave=c=>Math.max(-1,...Object.keys(t.v||{}).filter(q=>+q.split('_')[0]===c).map(q=>+q.split('_')[1])); // corde la plus basse jouée à cette position
  const G=[];for(const c of cs){const v=R[c][0],g=G[G.length-1],m=debutMesure(t,c),n=g&&g.c.length;
    const suite=g&&'qdt'.includes(v)&&g.v===v&&g.c[n-1]===c-1&&g.m===m&&(v==='q'?(c-m>>1)===(g.c[0]-m>>1):v==='d'?n<4:n<3);
    suite?g.c.push(c):G.push({v,m,c:[c]})}
  for(const{v,c}of G){const x1=X(c[0]),mi=a+k*1.9;
    if(v==='s'){soupir(p,x1,mi,3);continue}
    if(v==='h'){p.ell(x1-.45,mi-1,.34,.34,'#111');p.poly([[x1-.45,mi-.7],[x1+.65,mi-1.1],[x1-.1,mi+1.3]],0,'#111',.26);continue}
    if(v==='o'){p.ell(x1,a+k*(t.bas&&t.p?.[c[0]]?1.9:1.1),1.2,.8,'#fff','#111',.35);continue}
    for(const q of c){const x=X(q);
      const a=a0+(t.bas&&t.p?.[q]&&!(grave(q)<5&&grave(q)>=0)?1.5:0);
      if(v==='b'||v==='B'){p.ell(x,a+k*.7,.95,.68,'#fff','#111',.3);p.line(x-k*.92,a+k*.8,x-k*.92,z,.3)}else p.line(x,a,x,z,.35);
      if(v==='B'||v==='N')p.ell(x+(v==='B'?1.6:.95),a+k*.9,.28,.28,'#111')}
    if('qdt'.includes(v)){const n=X(c[c.length-1]);
      for(const h of v==='d'?[0,1.05]:[0]){const e=z-k*h;c.length>1?p.rect(x1-.17,Math.min(e,e-k*.6),n-x1+.34,.6,'#111'):p.poly([[x1,e],[x1+.95,e-k*.75],[x1+.85,e-k*1.5]],0,'#111',.3)}
      if(v==='t')p.text('3',(x1+n)/2,t.bas?z+2:z-.5,2.3,{a:'middle',b:1})}
  }
  cs.forEach((c,i)=>{if(R[c][1]==='~'){const n=cs[i+1];liaison(p,X(c)+.4,n==null?x0+W+2:X(n)-.4,z+k*.3,k,0,n==null?.5:1,1.1)}});
}
// déduit le rythme de l'écart entre les notes, mesure par mesure
function rythmeAuto(t){
  const l=longueur(t),b=[...traits(t),l],N=[...new Set(Object.entries(t.v||{}).filter(([,v])=>/[\dx]/i.test(v)).map(([k])=>+k.split('_')[0]))].sort((x,y)=>x-y),r={};
  N.forEach((c,i)=>{const f=Math.min(b.find(x=>x>c)??l,N[i+1]??l);let d=f-c,x=c;while(d>0){const[n,v]=DUREE.find(q=>q[0]<=d);d-=n;r[x]=v+(d>0?'~':'');x+=n}});
  return r;
}
const boiteDiag=(g,i)=>({x:g.x0+4+i*29,y:g.yd+7,w:15,h:20});

// signes de renvoi dessinés sur le côté : [forme, 0 = au début de la mesure, 1 = à la fin]
const COTE={segno:['segno',0],coda:['coda',0],segnofin:['segno',1],codafin:['coda',1]};
function renvoi(p,k,x,y,s){ // s = demi-hauteur
  if(k==='coda'){p.ell(x,y,s*.55,s*.72,0,'#111',s*.13);p.line(x-s*.95,y,x+s*.95,y,s*.09);p.line(x,y-s*1.05,x,y+s*1.05,s*.09);return}
  const P=[[.42,-.62],[.3,-.88],[0,-.98],[-.34,-.86],[-.46,-.56],[-.28,-.24],[.28,.24],[.46,.56],[.34,.86],[0,.98],[-.3,.88],[-.42,.62]],q=[];
  for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],c=P[i+1],d=P[i+2]||c;for(let j=0;j<6;j++){const t=j/6,f=n=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t);q.push([x+f(0)*s,y+f(1)*s])}}
  q.push([x+P[11][0]*s,y+P[11][1]*s]);p.poly(q,0,'#111',s*.2);
  p.line(x-s*.62,y+s,x+s*.62,y-s,s*.12);p.ell(x-s*.62,y+s*.12,s*.12,s*.12,'#111');p.ell(x+s*.62,y-s*.12,s*.12,s*.12,'#111');
}
const piqueSeul=c=>(c.r||[])[0]==='p'&&(c.d||'1')==='1'; // point sans rythme écrit : il va sous l'accord
const enHaut=c=>!!(c.t&&(c.cr||c._sp)&&!(c.r||[])[0]); // le texte monte quand le bas de la case est pris
function aire(c,x,y,w,h){ // zone de la mesure laissée à l'accord une fois les bandeaux posés
  const d=DIV[c.d||'1'],r=c.r||[],two=c.d==='2',haut=(r[0]&&!piqueSeul(c)||c.e||enHaut(c))?.27*h:0,mil=two&&r[1]?.25*h:0,bas=(c.t&&!enHaut(c)||c.nav&&!COTE[c.nav]||c._sp||c.cr)?.2*h:0,cote=COTE[c.nav];
  if(cote&&!cote[1]&&!c._marge){const e=w*(c.ro?.38:.22);x+=e;w-=e}else if(c._fi)w*=.79;
  return{d,haut,mil,bas,x,y:y+haut,w:c.p?w*.72:w,h:h-haut-bas-mil,H:h-haut-bas};
}
function mesure(p,c,x,y,w,h){
  const A=aire(c,x,y,w,h),r=c.r||[],T=Math.min(h*.5,w*.42);
  if(c.s==='%')pct(p,A.x+A.w/2,A.y+A.H/2,Math.min(T,A.H*.7));
  else{
    for(const[a,b,e,f]of A.d.l)p.line(A.x+a*A.w,A.y+b*A.H,A.x+e*A.w,A.y+f*A.H,.25);
    const rp=RP[c.d];A.d.s.forEach(([a,b,m,k],i)=>{const q=rp&&c.rs?.[i]&&rp[i];if(q){rythme(p,c.rs[i],A.x+q[0]*A.w,A.y+q[1]*A.h,q[2]*A.w,q[3]*A.h);a+=q[4]||0;b+=q[5]||0;m=q[6]||m}accord(p,(c.c||[])[i],A.x+(a+(i&&A.mil?.05:0))*A.w,A.y+(b+(i&&A.mil?.1:0))*A.h,Math.min(T,A.h*.75)*(A.mil?.64:k),(A.mil?.42:m)*A.w)});
  }
  if(c.p){const X=x+w*.7;p.poly([[x+w,A.y],[X,A.y+A.H/2],[x+w,A.y+A.H]],0,'#111',.25);accord(p,c.p,x+w*.87,A.y+A.H/2,T*.52,w*.2,1)}
  const dx=c.e?w*.24:0;
  if(piqueSeul(c))p.ell(A.x+A.w/2,Math.min(A.y+A.h/2+Math.min(T,A.h*.75)*.35+1.5,A.y+A.h-.6),.6,.6,'#111');
  else if(r[0])rythme(p,r[0],x+dx+(c.d==='2'?.62*w-dx:w-dx)/2,y+.15*h,(c.d==='2'?.6*w:.92*w)-dx,h*.22);
  if(A.mil&&r[1])rythme(p,r[1],x+.68*w,y+h-A.bas-.14*h,.58*w,h*.2);
  if(c.e){const k=h*.2,l=Math.max(k,larg(net(c.e),k*.85,1)+1);p.line(x,y+k*1.1,x+l,y+k*1.1,.25);p.line(x+l,y,x+l,y+k*1.1,.25);p.text(c.e,x+l/2,y+k*.88,k*.9,{a:'middle',b:1})}
  const yb=y+h-h*.05,tb=Math.min(3.2,h*.17);
  const th=enHaut(c),mot=c.nav&&!COTE[c.nav];
  if(c.t)th?p.fit(c.t,x+dx+(w-dx)/2,y+h*.05+tb*.8,tb,w-dx-1.4,{a:'middle',b:1}):p.fit(c.t,x+.7,yb,tb,mot||c.cr?w*.45:w-1.4);
  if(mot)p.fit(c.nav,x+w-.8,yb,tb,c.t&&!th||c.cr?w*.45:w-1.5,{a:'end',b:1});
  const q=COTE[c.nav];
  if(q&&!q[1]&&!c._marge)renvoi(p,q[0],x+w*(c.ro?.11:.125),A.y+A.H*.5,h*.21);else if(q&&c._fi)renvoi(p,q[0],x+w*.88,A.y+A.H*.5,h*.19);
  if(c.cr){ // montée ou descente en puissance
    const a=[x+w*(c.t&&!th?.52:.1),y+h*(c.cr>0?.95:.82)],b=[x+w*(mot?.5:.9),y+h*(c.cr>0?.82:.95)],n=Math.atan2(b[1]-a[1],b[0]-a[0]),l=Math.min(2.2,h*.11);
    p.line(a[0],a[1],b[0],b[1],.35);p.poly([-1,0,1].map(e=>e?[b[0]-l*Math.cos(n+e*.5),b[1]-l*Math.sin(n+e*.5)]:b),0,'#111',.35)}
}
function reprise(p,x,y,h,s,n){ // s=1 ouvrante, s=-1 fermante ; x = bord de la mesure
  p.line(x,y+.3,x,y+h-.3,.9);p.line(x+s*1.1,y,x+s*1.1,y+h,.25);
  p.ell(x+s*2.1,y+h*.4,.45,.45,'#111');p.ell(x+s*2.1,y+h*.6,.45,.45,'#111');
}

function page(p,s,ecran,jeu){ // jeu : portées et diagrammes vides non tracés, sans rien déplacer
  const g=geo(s),{x0,cw,y0,rh,W}=g;
  // en-tête
  p.rect(x0,8,W,14,0,'#111',.5);
  const inf=[s.key&&'Tonalité : '+s.key,s.time].filter(Boolean).join('   '),inf2=[s.capo&&'Capo '+s.capo,s.tempo&&s.tempo+' bpm'].filter(Boolean).join('   ');
  p.fit(s.title||(ecran?'Titre du morceau':''),x0+W/2,17.6,8,W-92,{a:'middle',b:1,k:s.title?'#111111':'#aaaaaa'});
  p.fit(s.author||(ecran?'Auteur, compositeur':''),x0+W-2.5,16.6,4.6,38,{a:'end',k:s.author?'#111111':'#aaaaaa'});
  if(inf)p.fit(inf,x0+2.5,inf2?14:16.6,4.4,40);if(inf2)p.fit(inf2,x0+2.5,19.4,4,40);
  // surlignage, sous tout le reste
  const boite=(i,j)=>{if(j<8)return[x0+j*cw,y0+i*rh,cw,rh];const h=boiteHors(g,s,i);return[h.x,y0+i*rh,h.w,rh]};
  s.rows.forEach((L,i)=>{L.c.forEach((c,j)=>{if(COUL[c.k])p.rect(...boite(i,j),COUL[c.k])});if(L.x&&COUL[L.x.k])p.rect(...boite(i,8),COUL[L.x.k])});
  // grille
  s.rows.forEach((L,i)=>{const y=y0+i*rh;
    let saut=-1;const cs=[...L.c,...(L.x?[L.x]:[])].map(c=>({...c}));
    cs.forEach((c,j)=>{if(c.sp)for(let k=j;k<Math.min(8,j+c.sp.n);k++)if(cs[k])cs[k]._sp=1});
    cs.forEach((c,j)=>{if(!j&&c.ro&&COTE[c.nav]?.[1]===0)c._marge=1; // le signe précède la barre de reprise : il va dans la marge
      if(COTE[c.nav]?.[1]&&!(j===7&&!L.x))c._fi=1});
    p.line(x0,y,x0,y+rh,.5);
    cs.forEach((c,j)=>{const[x,,w,h]=boite(i,j);
      if(c.s==='%%'&&j<7){saut=j+1;pct(p,x+w,y+h/2,Math.min(h*.6,9),2)}
      else if(j!==saut)mesure(p,c,x,y,w,h);
      if(j<8){if(!(c.s==='%%'&&j<7))p.line(x+w,y,x+w,y+rh,j===3||j===7?.5:.25)}
      else p.rect(x,y,w,h,0,'#111',.35);
      if(c.sp){const n=Math.min(c.sp.n,8-j),a=x+.8,b=x+n*cw-.8,q=y+rh-rh*.09,t=Math.min(3.2,rh*.17),l=Math.min(larg(net(c.sp.t),t,1),b-a-6),m=(a+b)/2;
        p.rect(m-l/2-.4,q-t*.45,l+.8,t*.85,COUL[c.k]||'#fff');p.fit(c.sp.t,m,q+t*.33,t,b-a-6,{a:'middle',b:1});
        for(const[e,f,v]of[[a,m-l/2-.8,1],[b,m+l/2+.8,-1]]){p.line(e,q,f,q,.25);p.poly([[e+v*1.1,q-.8],[e,q],[e+v*1.1,q+.8]],0,'#111',.25)}}
      if(c._marge)renvoi(p,COTE[c.nav][0],x0-(L.pre?12.5:7),y+rh*(L.n?.66:.5),Math.min(3.6,rh*.2));
      if(c.ro)j?reprise(p,x+(COTE[c.nav]?.[1]===0?w*.265:.4),y,rh,1):reprise(p,x-3.1,y,rh,1);
      if(COTE[c.nav]?.[1]&&!c._fi)renvoi(p,COTE[c.nav][0],x+w+(c.rc?c.rn?12.5:7:3.4),y+rh*.5,Math.min(3.4,rh*.21));
      if(c.rc){const ext=j>=7;ext?reprise(p,x+w+3.1,y,rh,-1):reprise(p,x+w-.4,y,rh,-1);
        if(c.rn){const t='×'+c.rn;ext?p.text(t,x+w+4.2,y+rh*.5+1.6,4.6,{b:1}):p.text(t,x+w-3.2,y+rh*.2+.6,3.6,{a:'end',b:1})}}
    });
    L.c.forEach((c,j)=>{if(!c.li)return;
      const pos=(c,x,w)=>{const dx=c.e?w*.24:0,t=(c.d||'1')==='1'&&c.s!=='%%'&&tetes((c.r||[])[0],.92*w-dx,rh*.22);return t&&{a:x+(w+dx)/2+t.a,b:x+(w+dx)/2+t.b,bas:t.bas,basA:t.basA,u:t.u}};
      const trace=(A,B,xa,wa,xb,wb,yy,t0,t1)=>{const m=pos(A,xa,wa),n=pos(B,xb,wb);
        if(m&&n)liaison(p,m.b+m.u*.35,n.a-n.u*.35,yy+.15*rh+Math.max(m.bas,n.basA)+.35,1,t0,t1);
        else liaison(p,xa+wa*.72,xb+wb*.28,yy+rh*.3,-1,t0,t1)};
      const x=x0+j*cw;
      if(j<7)trace(c,L.c[j+1],x,cw,x+cw,cw,y);
      else if(L.x){const[bx,,bw]=boite(i,8);trace(c,L.x,x,cw,bx,bw,y)}
      else if(s.rows[i+1]){const S1=s.rows[i+1].c[0];trace(c,S1,x,cw,x+cw,cw,y,0,.5);trace(c,S1,x0-cw,cw,x0,cw,y+rh,.5,1)}
    });
    p.line(x0,y,x0+W,y,i?.25:.5);if(i===g.n-1)p.line(x0,y+rh,x0+W,y+rh,.5);
    if(L.pre){const X=x0-(L.c[0].ro?3.7:0);p.poly([[X,y],[X-6.5,y+rh/2],[X,y+rh]],0,'#111',.25);accord(p,L.pre,X-2.7,y+rh/2,Math.min(4,rh*.3),4.4)}
    const lib=net(L.n||''),mx=L.pre?9:L.c[0].ro?15.5:18;let yl=y+Math.min(rh*.36,6);
    if(L.pre)yl=y+3.4;
    if(lib){p.fit(lib,3.5,yl,4,mx,{b:1});yl+=.8}else yl-=2.6
    const mg=L.c[0].ro&&COTE[L.c[0].nav]?.[1]===0?Math.min(mx,L.pre?4:8.5):mx; // la note laisse la place au signe
    if(L.m){const t=[2.8,4,5.6][(L.ms||tailleNote(L.m))-1],i=t*1.07;yl+=t*.93;
      for(const z of couper(net(L.m),t,mg).slice(0,Math.max(1,Math.floor((y+rh-yl)/i)+1))){p.fit(z,3.5,yl,t,mg,{b:t>3});yl+=i}}
  });
  // tablatures
  s.tabs.forEach((t,i)=>{const y=g.tabs[i].y;if(jeu&&!t.n&&!Object.keys(t.v||{}).length&&!Object.keys(t.r||{}).length)return;
    if(t.n)couper(net(t.n),3.2,17).slice(0,3).forEach((z,k)=>p.text(z,3.5,y+4+k*3.6,3.2,{b:1}));
    for(let k=0;k<6;k++)p.line(x0,y+k*2.5,x0+W,y+k*2.5,.18);
    rythmeTab(p,t,x0,W,y);const lt=longueur(t);for(const k of[0,...traits(t),lt])p.line(x0+k*W/lt,y,x0+k*W/lt,y+12.5,.35);
    for(const[k,v]of Object.entries(t.v||{})){const[c,q]=k.split('_').map(Number),X=x0+(c+.5)*W/lt,Y=y+q*2.5,l=larg(net(v),3,1);p.rect(X-l/2-.2,Y-1.1,l+.4,2.2,'#fff');p.text(v,X,Y+1.05,3,{a:'middle',b:1})}
    for(const c of Object.keys(t.p||{}))if(+c<lt){const q=Object.keys(t.v||{}).filter(q=>+q.split('_')[0]===+c).map(q=>+q.split('_')[1]),Y=y+(q.length?Math.max(...q):5)*2.5+1.78;p.ell(x0+(+c+.5)*W/lt,Y,.56,.56,'#111')} // piqué, sous le chiffre
  });
  // diagrammes
  if(s.diag)for(let i=0;i<6;i++){const a=s.dg[i]||{},b=boiteDiag(g,i);if(jeu&&!a.n&&!Object.keys(a.v||{}).length)continue;
    if(a.n)accord(p,a.n,b.x+b.w/2,b.y-4.6,4.6,20);
    for(let k=0;k<6;k++)p.line(b.x+k*3,b.y,b.x+k*3,b.y+b.h,.18);
    for(let k=0;k<=5;k++)p.line(b.x,b.y+k*4,b.x+b.w,b.y+k*4,k||+a.b>1?.18:.8);
    if(+a.b>1)p.text(a.b,b.x-1.4,b.y+3,3.2,{a:'end',b:1});
    for(const[k,v]of Object.entries(a.t||{})){const X=b.x+k*3,Y=b.y-1.4;v==='x'?(p.line(X-.7,Y-.7,X+.7,Y+.7,.25),p.line(X-.7,Y+.7,X+.7,Y-.7,.25)):p.ell(X,Y,.75,.75,0,'#111',.22)}
    for(const[k,v]of Object.entries(a.v||{})){const[c,f]=k.split('_').map(Number),X=b.x+c*3,Y=b.y+f*4+2;p.ell(X,Y,1.35,1.35,'#111');if(v>1)p.text(v-1,X,Y+.85,2.4,{a:'middle',b:1,k:'#ffffff'})}
  }
  if(g.nn)net(s.notes).split('\n').slice(0,5).forEach((z,k)=>p.fit(z,x0,g.yn+k*4,3.5,W));
  for(const t of s.ink||[]){const q=[];for(let i=0;i<t.p.length;i+=2)q.push([t.p[i],t.p[i+1]]);if(q.length===1)q.push([q[0][0]+.1,q[0][1]]);p.poly(lisser(q),0,t.c,t.w)}
  return g;
}
// adoucit un tracé au stylet : points régulièrement espacés, moyenne glissante, extrémités conservées
function lisser(q){
  if(q.length<5)return q;
  const o=[q[0]],pas=.35;let r=pas;
  for(let i=1;i<q.length;i++){let[a,b]=q[i-1];const[c,d]=q[i];let l=Math.hypot(c-a,d-b);while(l>=r&&l>0){a+=(c-a)*r/l;b+=(d-b)*r/l;o.push([a,b]);l=Math.hypot(c-a,d-b);r=pas}r-=l}
  o.push(q[q.length-1]);let v=o;
  for(let k=0;k<3;k++)v=v.map((_,i)=>{const n=Math.min(3,i,v.length-1-i);let x=0,y=0;for(let j=-n;j<=n;j++){x+=v[i+j][0];y+=v[i+j][1]}return[x/(2*n+1),y/(2*n+1)]});
  return v;
}
function couper(s,t,max){const o=[];for(const m of s.split(/\s+/)){const d=o[o.length-1];d!=null&&larg(d+' '+m,t)<=max?o[o.length-1]=d+' '+m:o.push(m)}return o}

async function pdf(x,jsPDF,titre){ // un morceau, ou une liste de morceaux (un par page)
  const L=[].concat(x),s=L[0];
  const d=new jsPDF({unit:'mm',format:'a4',compress:true});
  for(const[k,v]of[['reg','normal'],['bold','bold']]){d.addFileToVFS('B'+k+'.ttf',POLICES[k]);d.addFont('B'+k+'.ttf','Barlow',v)}
  d.setProperties({title:net(titre||s.title||'Grille'),author:net(titre?'':s.author||'')});
  L.forEach((m,i)=>{if(i)d.addPage();page(versPDF(d),m)});return d.output('blob');
}
const vignette=(f,w,h,px=h*2)=>{const p=versSVG();f(p);return`<svg viewBox="0 0 ${w} ${h}" style="height:${px}px" aria-hidden="true">${p.o.join('')}</svg>`};
window.Dessin={rythmeTab,rythmeAuto,longueur,traits,renvoi,liaison,lisser,tailleNote,versSVG,page,geo,boiteHors,boiteDiag,aire,DIV,COUL,RY,lire,propre,pdf,vignette,rythme,accord,mesure,pct,esc,net};
})();
