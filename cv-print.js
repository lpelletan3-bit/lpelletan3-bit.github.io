// « Mon CV » : une petite imprimante bleu cobalt imprime le CV quand on arrive sur la section.
// L'encre sort bleue puis sèche en noir, la feuille se détache, et la photo se révèle comme un polaroid.
// À force de réimprimer, elle fume (3e fois), déraille (4e) puis explose (5e). Un clic la répare et tout recommence.
window.cvPrinter=(host,src,opt={})=>{
 if(!window.THREE)return null;
 const T=THREE;let ren;try{ren=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return null}
 const cv=ren.domElement,stage=document.createElement("div");stage.className="cvp-cv";stage.setAttribute("aria-hidden","true");stage.appendChild(cv);host.prepend(stage);
 ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.outputEncoding=T.sRGBEncoding;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,.8,.1,60),rig=new T.Group();scene.add(rig);
 const VH=4.75,VW=3.6,CY=.27; // zone toujours visible, en unités de scène
 const W=2.2,H=W*3508/2479,PY=2.02,PH=.5,PW=2.86,SLOT=PY-PH/2; // feuille A4, imprimante, fente
 const lin=c=>new T.Color(c).convertSRGBToLinear();

 // reflets de studio : deux boîtes à lumière et un sol clair
 {const s=new T.Scene(),box=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.background=new T.Color(.42,.43,.5);box("#ffffff",7,9,1.6,0,6,4);box("#ffffff",3,2,6,-8,1,3);box("#cdd3ff",2.4,2,6,8,0,3);box("#0b0d2a",1,14,3,0,-1.5,9);
  const p=new T.PMREMGenerator(ren);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
 const key=new T.DirectionalLight(0xffffff,.7);key.position.set(-2,5,6);scene.add(key);

 // ombres douces sur le mur
 const mkShadow=soft=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{b:{value:new T.Vector2(1,1)},s:{value:soft},o:{value:.2}},
  vertexShader:"uniform vec2 b;uniform float s;varying vec2 p;void main(){p=position.xy*2.*(b+s);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}",
  fragmentShader:"uniform vec2 b;uniform float s,o;varying vec2 p;void main(){vec2 q=abs(p)-b+s*.6;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-s*.6;float a=1.-smoothstep(-s,s,d);gl_FragColor=vec4(.05,.05,.16,a*a*o);}"}));m.frustumCulled=false;rig.add(m);return m};
 const shP=mkShadow(.3),shF=mkShadow(.2);shP.position.set(.16,PY-.34,-.5);shP.material.uniforms.b.value.set(PW/2-.06,PH/2);
 shF.renderOrder=-1;shP.renderOrder=-1;

 // l'imprimante
 const pr=new T.Group();pr.position.y=PY;rig.add(pr);
 const rbox=(w,h,d,r,mat,bev=.05)=>{const x=w/2-bev,y=h/2-bev,pts=[];r=Math.max(.004,r-bev);
  [[x-r,r-y,-.5],[x-r,y-r,0],[r-x,y-r,.5],[r-x,r-y,1]].forEach(([cx,cy,a])=>{for(let i=0;i<=14;i++){const q=(a+i/28)*Math.PI;pts.push(new T.Vector2(cx+Math.cos(q)*r,cy+Math.sin(q)*r))}});
  const g=new T.ExtrudeGeometry(new T.Shape(pts),{depth:d-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:14});g.translate(0,0,-(d-2*bev)/2);return new T.Mesh(g,mat)};
 const blue=new T.MeshPhysicalMaterial({color:lin("#3446ff"),roughness:.36,metalness:.15,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.95});
 const white=new T.MeshStandardMaterial({color:lin("#f6f6f8"),roughness:.4,envMapIntensity:.75});
 const dark=new T.MeshStandardMaterial({color:lin("#0b0c1c"),roughness:.7,envMapIntensity:.3});
 pr.add(rbox(PW,PH,.76,.24,blue,.15));
 {const lip=rbox(W+.22,.05,.26,.02,dark,.01);lip.position.set(0,-PH/2-.008,.02);pr.add(lip)}
 // la réserve de feuilles blanches
 for(let i=0;i<3;i++){const m=new T.Mesh(new T.PlaneGeometry(W,.36),new T.MeshBasicMaterial({color:lin(["#f7f7fa","#e9e9ef","#dcdce4"][i])}));m.position.set((i-1)*.018,PH/2+.02+i*.035,-.06-i*.05);m.rotation.z=(i-1)*-.004;pr.add(m)}
 // bouton et voyant
 const btn=new T.Mesh(new T.CylinderGeometry(.082,.09,.05,40),white);btn.rotation.x=Math.PI/2;btn.position.set(PW/2-.34,0,.39);pr.add(btn);
 const led=new T.Mesh(new T.CircleGeometry(.022,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true}));led.position.set(PW/2-.53,0,.384);pr.add(led);
 // la lumière de la tête d'impression, qui balaie la fente
 const glow=new T.Mesh(new T.PlaneGeometry(1.1,.2),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,uniforms:{o:{value:0}},
  vertexShader:"varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform float o;varying vec2 u;void main(){float a=exp(-u.x*u.x*7.)*exp(-u.y*u.y*22.)*(1.-smoothstep(.7,1.,abs(u.x)));gl_FragColor=vec4(vec3(.62,.7,1.)*a*o,a*o);}"}));glow.position.set(0,-PH/2-.02,.2);glow.renderOrder=5;pr.add(glow);

 // la feuille
 const blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);blank.needsUpdate=true;
 const uni=o=>({map:{value:blank},len:{value:0},free:{value:0},wob:{value:0},dev:{value:0},dim:{value:1},op:{value:1},burn:{value:0},gl:{value:0},...o});
 const U=uni(),pg=new T.PlaneGeometry(W,H,1,60),paper=uniforms=>new T.Mesh(pg,new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,
  // len = longueur déjà sortie ; free = 0 tenue par la fente, 1 détachée
  vertexShader:`uniform float len,free,wob;varying vec2 u;varying float d,sl;
   void main(){u=uv;float H=${H.toFixed(4)},top=(1.-uv.y)*H;d=top-(H-len);float e=max(d,0.);
    float z0=.2*(1.-exp(-e*1.1))+wob*e*e*.05,s0=.22*exp(-e*1.1)+wob*e*.1;
    float k=top/H,z1=.05+.17*k*k*k,s1=.51*k*k/H;
    vec3 p=position;p.z+=mix(z0,z1,free);sl=mix(s0,s1,free);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D map;uniform float free,dev,dim,op,burn,gl;varying vec2 u;varying float d,sl;
   float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
   float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
   void main(){if(d<0.&&free<.001)discard;
    // gl = lignes décalées près de la fente quand la machine déraille ; burn = bords brûlés
    float jam=gl*(1.-smoothstep(.1,1.5,d))*(1.-free);vec2 tu=vec2(u.x+(hs(vec2(floor(u.y*70.),3.))-.5)*.22*jam,u.y);
    vec2 eg=min(u,1.-u)*vec2(1.,1.415);float bd=min(eg.x,eg.y)-(ns(u*vec2(9.,13.))*.7+ns(u*vec2(38.,54.))*.3)*.034;
    if(burn>.5&&bd<-.008)discard;
    vec3 c=texture2D(map,tu).rgb;float l=dot(c,vec3(.3,.59,.11));
    vec2 q=vec2(u.x,1.-u.y);float ph=step(.6895,q.x)*step(q.x,.9395)*step(.0432,q.y)*step(q.y,.2628);
    vec3 pale=mix(vec3(.80,.83,.93),vec3(.93,.94,.99),l);
    c=mix(c,mix(pale,c,smoothstep(0.,1.,dev)),ph);
    float wet=(1.-smoothstep(.05,1.25,d))*(1.-free)*(1.-ph);
    c=mix(c,mix(vec3(.294,.357,1.),vec3(1.),smoothstep(0.,1.,l)),wet);
    float sh=1.-sl*.32;sh*=mix(mix(.72,1.,smoothstep(0.,.3,d)),1.,free);
    if(!gl_FrontFacing)c=vec3(.93);
    if(burn>.5)c*=mix(vec3(.10,.06,.05),vec3(1.),smoothstep(-.006,.024,bd));
    gl_FragColor=vec4(c*sh*dim,op);}`}));
 const sheet=paper(U);rig.add(sheet);
 const REST={y:SLOT-H/2-.4,r:.045};

 // ce qui sert quand elle lâche : fumée, encre, éclairs, morceaux de coque, feuilles perdues
 const rnd=(a,b)=>a+Math.random()*(b-a),dot=(n,paint)=>{const c=document.createElement("canvas");c.width=c.height=n;paint(c.getContext("2d"),n);return new T.CanvasTexture(c)};
 const blob=(g,x,y,q,a)=>{const l=g.createRadialGradient(x,y,0,x,y,q);l.addColorStop(0,`rgba(255,255,255,${a})`);l.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=l;g.fillRect(x-q,y-q,2*q,2*q)};
 // une bouffée : des boules serrées, claires en haut et plus sombres en bas
 const puffT=dot(192,g=>{for(let k=0;k<70;k++){const a=k*2.4,q=Math.sqrt(k/70)*58,x=96+Math.cos(a)*q,y=96+Math.sin(a)*q*.9,w=rnd(17,30)*(1-q/150),v=Math.round(205-(y-96)*.75+rnd(-14,14)),l=g.createRadialGradient(x-w*.2,y-w*.3,0,x,y,w);l.addColorStop(0,`rgba(${v},${v},${v},.8)`);l.addColorStop(.55,`rgba(${v-14},${v-14},${v-14},.5)`);l.addColorStop(1,`rgba(${v-30},${v-30},${v-30},0)`);g.fillStyle=l;g.beginPath();g.arc(x,y,w,0,7);g.fill()}}),softT=dot(128,g=>blob(g,64,64,64,1)),dropT=dot(64,g=>{g.fillStyle="#fff";g.beginPath();g.arc(32,32,29,0,7);g.fill()});
 const sprite=(map,o)=>{const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false,...o}));m.visible=false;m.renderOrder=6;rig.add(m);return m};
 const puffs=Array.from({length:80},()=>({m:sprite(puffT),l:0,max:0})),drops=Array.from({length:34},(_,k)=>({m:sprite(dropT,{color:lin(k%3?"#4b5bff":"#121214")}),l:0,max:0}));
 const flash=sprite(softT,{color:0xffffff}),halo=sprite(softT,{color:lin("#6f7cff")}),soot=sprite(softT,{color:lin("#14121a"),depthTest:true});soot.renderOrder=-2;soot.position.set(0,PY,-.48);soot.scale.set(3.7,1.9,1);flash.renderOrder=halo.renderOrder=8;
 let pi=0,di=0;const inks=[lin("#121214"),lin("#4b5bff")],hotC=lin("#ffb347");
 const puff=(x,y,z,vx,vy,size,max,tone,op)=>{const p=puffs[pi++%puffs.length];Object.assign(p,{l:max,max,vx,vy,size,op,vr:rnd(-.35,.35)});p.m.position.set(x,y,z);p.m.material.rotation=rnd(-.5,.5);p.m.material.color.copy(lin(tone));p.m.visible=true};
 const spill=(x,y,vx,vy,size,tone)=>{const p=drops[di++%drops.length];p.m.material.color.copy(tone||inks[di%3?1:0]);Object.assign(p,{l:1.5,max:1.5,vx,vy,size});p.m.position.set(x,y,.5);p.m.visible=true};
 const loose=Array.from({length:7},()=>{const u=uni({map:U.map,dim:U.dim,free:{value:1},dev:{value:1}}),m=paper(u);m.visible=false;m.renderOrder=4;rig.add(m);return{m,u,l:0}});let li=0;
 const throwSheet=(x,y,vx,vy,burn)=>{const p=loose[li++%loose.length];Object.assign(p,{l:1.9,vx,vy,vz:rnd(.2,1),w:[rnd(-3,3),rnd(-3,3),rnd(-2.4,2.4)]});p.u.burn.value=burn;p.m.position.set(x,y,.95);p.m.rotation.set(rnd(-.3,.3),0,rnd(-.4,.4));p.m.scale.setScalar(.72);p.m.visible=true};
 // les morceaux : la façade découpée en éclats irréguliers
 const shards=[],NX=7,NY=2,gp=[];{const inside=new T.MeshStandardMaterial({color:lin("#1a2199"),roughness:.6});
  for(let a=0;a<=NX;a++){gp[a]=[];for(let b=0;b<=NY;b++){const ex=a===0||a===NX,ey=b===0||b===NY;gp[a][b]=new T.Vector2((a/NX-.5)*PW+(ex?0:rnd(-.13,.13)),(b/NY-.5)*PH*(ex&&ey?.55:1)+(ey?0:rnd(-.09,.09)))}}
  const add=(m,x,y,z)=>{m.position.set(x,y,z);m.visible=false;rig.add(m);const a=rnd(-.5,.5);shards.push({m,h:m.position.clone(),v:[x*rnd(1.5,3)+a,rnd(.8,4.2),rnd(.4,3.4)],w:[rnd(-9,9),rnd(-9,9),rnd(-9,9)]})};
  for(let a=0;a<NX;a++)for(let b=0;b<NY;b++){const q=[gp[a][b],gp[a+1][b],gp[a+1][b+1],gp[a][b+1]],cx=q.reduce((u,v)=>u+v.x,0)/4,cy=q.reduce((u,v)=>u+v.y,0)/4,g=new T.ExtrudeGeometry(new T.Shape(q.map(v=>new T.Vector2(v.x-cx,v.y-cy))),{depth:.34,bevelEnabled:false});g.translate(0,0,-.17);add(new T.Mesh(g,[blue,inside]),cx,PY+cy,.2)}
  add(new T.Mesh(btn.geometry,white),PW/2-.34,PY,.42);
  for(const x of[-.6,.6])add(rbox(1.1,.05,.26,.02,dark,.01),x,PY-PH/2,.05)}
 // l'épave : la même coque, brûlée et éventrée, qui pend par un seul boulon
 const wreck=new T.Group(),carc=new T.Group(),PX=-PW/2+.34;wreck.position.set(PX,PY+.1,0);carc.position.set(-PX,-.1,0);wreck.add(carc);wreck.visible=false;rig.add(wreck);
 {const m=blue.clone();m.side=T.DoubleSide;m.onBeforeCompile=q=>{
   q.vertexShader=q.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>","#include <begin_vertex>\nvP=position;");
   q.fragmentShader=q.fragmentShader.replace("#include <common>",`#include <common>
    varying vec3 vP;float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`)
   .replace("#include <color_fragment>",`#include <color_fragment>
    vec2 w=vP.xy;float rag=(ns(w*7.)-.5)*.34+(ns(w*21.)-.5)*.14;
    float hole=min(length((w-vec2(.42,.05))/vec2(1.,.42))-.6,length((w-vec2(1.3,.24))/vec2(1.,.8))-.24)+rag;
    if(hole<0.&&vP.z>-.24)discard;
    float crack=1.-smoothstep(.0,.028,abs(ns(w*4.3+3.)-.5));crack*=1.-smoothstep(.3,.95,hole);
    float char_=max(1.-smoothstep(.0,.62,hole+(ns(w*5.)-.5)*.3),crack);char_=max(char_,.25*ns(w*9.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.007,.01),char_);if(!gl_FrontFacing)diffuseColor.rgb=vec3(.012);`)
   .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,char_);")
   .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-char_;")};
  carc.add(rbox(PW,PH,.76,.24,m,.15));
  const steel=new T.MeshStandardMaterial({color:lin("#a9adba"),roughness:.35,metalness:.85}),brass=new T.MeshStandardMaterial({color:lin("#c99a4a"),roughness:.4,metalness:.8});
  const gear=(q,teeth,mat,x,y,z)=>{const pts=[];for(let k=0;k<teeth*4;k++){const a=k/(teeth*4)*Math.PI*2,e=k%4<2?q:q*.8;pts.push(new T.Vector2(Math.cos(a)*e,Math.sin(a)*e))}const sh=new T.Shape(pts);sh.holes.push(new T.Path().absarc(0,0,q*.28,0,Math.PI*2,true));const g=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}),mat);g.position.set(x,y,z);carc.add(g)};
  gear(.19,12,steel,.16,.02,.02);gear(.13,9,brass,.45,.1,.08);gear(.1,8,steel,.66,-.04,.12);
  const rod=new T.Mesh(new T.CylinderGeometry(.045,.045,1.5,20),steel);rod.rotation.z=Math.PI/2-.12;rod.position.set(.55,-.12,-.05);carc.add(rod);
  const back=rbox(PW-.3,PH-.12,.1,.1,dark,.02);back.position.z=-.22;carc.add(back);
  const lip=rbox(1.1,.05,.26,.02,dark,.01);lip.position.set(-.62,-PH/2-.008,.02);carc.add(lip);
  // un ressort qui a sauté
  const sp=[];for(let k=0;k<=90;k++){const a=k/90*Math.PI*14;sp.push(new T.Vector3(.86+Math.cos(a)*.055+k*.0022,.12+k*.0052,.16+Math.sin(a)*.055))}carc.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sp),240,.009,6),steel));
  const bolt=new T.Mesh(new T.CylinderGeometry(.06,.06,.06,6),steel);bolt.rotation.x=Math.PI/2;bolt.position.set(PX,.1,.4);carc.add(bolt)}
 // les fils qui pendent, avec un point d'étincelle au bout
 const wires=[["#e5322d",.3,.62,.1],["#f2f2f5",.52,.36,-.08],["#17171f",.72,.74,.16]].map(([c,x,l,k])=>{const g=new T.Group();g.position.set(x,-.1,.2);
  const cu=new T.CatmullRomCurve3([[0,0,0],[k*.6,-l*.3,.12],[-k*.5,-l*.7,.16],[k,-l,.13]].map(v=>new T.Vector3(...v)));g.add(new T.Mesh(new T.TubeGeometry(cu,40,.017,8),new T.MeshStandardMaterial({color:lin(c),roughness:.5})));
  const tip=new T.Mesh(new T.CylinderGeometry(.007,.007,.07,6),new T.MeshStandardMaterial({color:lin("#d98a4a"),metalness:.8,roughness:.3}));tip.position.set(k,-l-.03,.13);g.add(tip);carc.add(g);return{g,tip}});
 const zap=sprite(softT,{color:lin("#cfd8ff"),blending:T.AdditiveBlending}),zapC=sprite(softT,{color:0xffffff});zap.renderOrder=7;zapC.renderOrder=8;let zapT=0,zapN=.6;
 // la pancarte scotchée
 const sign=new T.Mesh(new T.PlaneGeometry(1.12,.5),new T.MeshBasicMaterial({transparent:true}));sign.position.set(-.62,-.17,.47);sign.visible=false;carc.add(sign);
 const drawSign=()=>{const c=document.createElement("canvas");c.width=896;c.height=400;const g=c.getContext("2d");g.fillStyle="#fffdf4";g.fillRect(8,40,880,352);g.strokeStyle="#e5322d";g.lineWidth=14;g.strokeRect(34,66,828,300);g.fillStyle="#e5322d";g.textAlign="center";g.textBaseline="middle";g.font='700 128px Futura,"Futura PT",Jost,sans-serif';g.fillText("HORS",448,152,760);g.fillText("SERVICE",448,284,760);
  g.fillStyle="rgba(214,206,176,.85)";g.save();g.translate(448,40);g.rotate(-.04);g.fillRect(-110,-34,220,68);g.restore();const x=new T.CanvasTexture(c);x.encoding=T.sRGBEncoding;x.anisotropy=8;sign.material.map=x;sign.material.needsUpdate=true};
 (document.fonts?document.fonts.load("700 128px Jost").catch(()=>{}):Promise.resolve()).then(()=>{drawSign();wake()});
 // l'encre projetée sur le mur, avec ses coulures
 const splatT=[0,1,2].map(()=>dot(160,g=>{g.fillStyle="#fff";const o=(x,y,q)=>{g.beginPath();g.arc(x,y,q,0,7);g.fill()};o(80,80,34);for(let k=0;k<11;k++){const a=rnd(0,6.28),l=rnd(26,42);o(80+Math.cos(a)*l*.8,80+Math.sin(a)*l*.8,rnd(6,15))}for(let k=0;k<9;k++){const a=rnd(0,6.28),l=rnd(52,72);o(80+Math.cos(a)*l,80+Math.sin(a)*l,rnd(1.5,5))}}));
 const stains=Array.from({length:15},(_,k)=>{const a=k*2.4,c=lin(k%3?"#4b5bff":"#17171f"),q=rnd(.13,.36),m=sprite(splatT[k%3],{color:c,depthTest:true});m.renderOrder=-2;m.position.set(Math.cos(a)*rnd(.9,1.65),PY-.1+Math.sin(a)*rnd(.3,.62),-.47);const d=sprite(dropT,{color:c,depthTest:true});d.renderOrder=-2;return{m,d,q,run:k%2?rnd(.15,.42):.01}});

 // chronologie, en secondes : chauffe, impression, détachement, révélation de la photo
 const WARM=.7,HOLD=.25,FALL=1.9,DEV=2.6,FEEDS=[3.6,3.6,2.9,2.8,3.3,3.6],HEAT=[0,0,0,.4,.75,1],TILT=[0,0,0,0,-.12,-.17],LAST=5,LIFE=26; // LIFE : durée pendant laquelle l'épave fume et crépite encore
 let feed=FEEDS[1],rel=WARM+feed+HOLD,END=rel+Math.max(FALL,.3+DEV);
 const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=x=>{x=cl(x);return x*x*(3-2*x)};
 let n=0,t=-1,eject=0,boom=-1,fix=0,heat=0,tilt=0,emit=0,spew=0,wide=false;
 let ready=false,want=false,first=true,hovS=0,hot=null,px=0,py=0,rx=0,ry=0,press=0,state="";
 const say=s=>{if(s===state)return;state=s;opt.onState&&opt.onState(s)};
 const start=()=>{n++;t=0;feed=FEEDS[n];rel=n===LAST?WARM+feed*.66:WARM+feed+HOLD;END=rel+Math.max(FALL,.3+DEV);spew=0;U.burn.value=0};
 const cold=blue.color.clone(),burning=lin("#ff3a22");
 const running=()=>t>=0&&t<(n===LAST?rel:WARM+feed)&&boom<0&&!eject;
 const explode=()=>{boom=0;U.burn.value=1;pr.visible=false;wreck.visible=true;zapN=.9;shards.forEach(o=>{o.m.position.copy(o.h);o.m.rotation.set(0,0,0);o.m.scale.setScalar(1);o.m.visible=true});
  for(let k=0;k<44;k++){const a=rnd(0,6.28),q=rnd(.4,2.6);puff(rnd(-1.2,1.2),PY+rnd(-.2,.2),rnd(.3,.9),Math.cos(a)*q*1.5,Math.sin(a)*q+.5,rnd(.9,1.9),rnd(1.3,2.9),k%4?(k%2?"#c9c9d4":"#8e8e9c"):"#a9b0ff",.85)}
  for(let k=0;k<34;k++){const a=rnd(-.4,3.54);spill(rnd(-1,1),PY,Math.cos(a)*rnd(1.5,5),Math.sin(a)*rnd(1.5,5),rnd(.03,.12))}
  for(let k=0;k<5;k++)throwSheet(rnd(-.8,.8),PY,(k-2)*rnd(.9,1.5),rnd(1.2,3.4),1)};
 const repaired=()=>{boom=-1;fix=0;n=0;heat=tilt=0;pr.visible=true;wreck.visible=sign.visible=zap.visible=zapC.visible=false;stains.forEach(o=>o.m.visible=o.d.visible=false);soot.visible=false;shards.forEach(o=>o.m.visible=false);press=0;eject=.001};
 // fait vivre fumée, encre, feuilles perdues et morceaux ; dit s'il reste quelque chose en mouvement
 const step=dt=>{const run=running(),f=cl((t-WARM)/feed);
  const goal=run?HEAT[n]*ss(t/(WARM+feed*.45)):0;heat+=(goal-heat)*(1-Math.exp(-dt*(run?4:1.1)));if(!run&&heat<.03)heat=0;
  const tg=boom>=0?tilt:n>=4?TILT[n-1]+(TILT[n]-TILT[n-1])*(t<rel||eject?ss(f*1.4):1):0;tilt+=(tg-tilt)*(1-Math.exp(-dt*7));
  const ember=boom>=0&&!fix?cl((LIFE-boom)/5)*.42:0,tone=opt.dark&&opt.dark()?"#b9b2bd":"#d2d2dc";
  emit+=dt*(heat*20+ember*16);while(emit>1){emit--;const x=ember?rnd(-.1,1):rnd(-PW/2+.2,PW/2-.2);puff(x,PY+(boom>=0?-.05:Math.random()<.7?.2:-.25),.45,rnd(-.2,.2)+x*.1,rnd(.5,1.1),rnd(.35,.65)+heat*.5,rnd(1.1,2),heat>.85||ember?"#8f8f9b":tone,.4+heat*.4)}
  // elle recrache des feuilles n'importe comment
  if(run&&n>=4&&f>.12){spew-=dt;if(spew<0){spew=n===4?.62:.4;const d=Math.random()<.5?-1:1;throwSheet(d*.4,SLOT-.3,d*rnd(1.6,3),rnd(-.4,1.8),0);for(let k=0;k<3;k++)spill(rnd(-1,1),SLOT,rnd(-2,2),rnd(-.5,2),rnd(.02,.06))}}
  let live=false;
  for(const p of puffs)if(p.l>0){p.l-=dt;const q=1-p.l/p.max;p.vx*=1-dt*1.3;p.vy+=(.55-p.vy)*dt*1.3;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.material.rotation+=p.vr*dt;p.m.scale.setScalar(p.size*(.5+1.5*Math.sqrt(q)));p.m.material.opacity=p.op*ss(q*9)*(1-ss((q-.25)/.75));p.m.visible=p.l>0;live=true}
  for(const p of drops)if(p.l>0){p.l-=dt;p.vy-=8*dt;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;const v=p.size*ss(p.l/.4);p.m.scale.set(v,v*(1+Math.min(1,Math.abs(p.vy)*.12)),1);p.m.visible=p.l>0;live=true}
  for(const p of loose)if(p.l>0){p.l-=dt;p.vx*=1-dt*.9;p.vy=Math.max(-2.6,p.vy-6*dt);const m=p.m;m.position.x+=p.vx*dt;m.position.y+=p.vy*dt;m.position.z+=p.vz*dt*.4;m.rotation.x+=p.w[0]*dt;m.rotation.y+=p.w[1]*dt;m.rotation.z+=p.w[2]*dt;p.u.op.value=ss(p.l/.5);m.visible=p.l>0;live=true}
  if(boom>=0){boom+=dt;if(fix)fix+=dt;const b=boom;
   shards.forEach((o,k)=>{const m=o.m;if(fix){const q=1-ss((fix-k*.02)/.75),s=q*2.2;m.visible=true;m.position.set(o.h.x+o.v[0]*.45*s,o.h.y-o.v[1]*.35*s,o.h.z+o.v[2]*.3*s);m.rotation.set(o.w[0]*.3*q,o.w[1]*.3*q,o.w[2]*.3*q);m.scale.setScalar(ss(fix/.25));return}
    m.position.set(o.h.x+o.v[0]*b,o.h.y+o.v[1]*b-3.6*b*b,o.h.z+o.v[2]*b*.7);m.rotation.set(o.w[0]*b,o.w[1]*b,o.w[2]*b);m.scale.setScalar(1-ss((b-1)/.5));m.visible=b<1.5});
   const g=(m,d,a,z,o)=>{const q=b/d;m.visible=q<1&&!fix;m.position.set(0,PY,1);m.scale.set(a+(z-a)*Math.sqrt(cl(q)),(a+(z-a)*Math.sqrt(cl(q)))*.75,1);m.material.opacity=o*(1-ss(q))};g(flash,.38,2,5.5,1);g(halo,.6,3,8,.7);
   // l'épave se décroche d'un côté, puis lâche encore d'un cran ; la pancarte arrive ensuite
   const sw=(x,k,w)=>x>0?1-Math.exp(-x*k)*Math.cos(x*w):0,up=fix?1-ss(fix/.7):1;wreck.rotation.z=-(.1*sw(b-.1,2.2,8)+.11*sw(b-1.7,2.6,9))*up;wreck.visible=!(fix>1);
   wires.forEach((o,k)=>o.g.rotation.z=-wreck.rotation.z+Math.sin(b*(2.6+k*.5)+k)*.16*Math.exp(-b*.22));
   const g2=ss((b-2.5)/.22);sign.visible=b>2.5&&!(fix>.3);sign.scale.setScalar(1.7-.7*g2);sign.material.opacity=g2*(1-ss(fix/.3));sign.rotation.z=.13+.1*Math.exp(-(b-2.6)*3)*Math.cos((b-2.6)*12);
   stains.forEach(o=>{const v=o.q*ss((b-.06)/.12),L=o.run*(1-Math.exp(-Math.max(0,b-.3)*.7)),a=fix?1-ss(fix/.7):1;o.m.visible=o.d.visible=b>.06;o.m.scale.set(v,v,1);o.d.scale.set(v*.14,L+.001,1);o.d.position.set(o.m.position.x,o.m.position.y-L/2,-.47);o.m.material.opacity=o.d.material.opacity=a});
   // court-circuit au bout des fils
   zapT-=dt;zapN-=dt;if(zapN<0&&!fix&&b<LIFE-3){zapN=Math.random()<.4?.12:rnd(.5,1.9);zapT=.09;const o=wires[Math.floor(rnd(0,3))].tip,v=new T.Vector3();o.updateWorldMatrix(true,false);o.getWorldPosition(v);rig.worldToLocal(v);zap.position.copy(v);zapC.position.copy(v);zap.scale.setScalar(rnd(.5,.95));zapC.scale.setScalar(.16);for(let k=0;k<6;k++)spill(v.x,v.y,rnd(-1.6,1.6),rnd(-.4,2),rnd(.014,.032),hotC)}
   zap.visible=zapC.visible=zapT>0&&!fix;
   soot.visible=true;soot.material.opacity=(opt.dark&&opt.dark()?.75:.55)*ss(b/.2)*(fix?1-ss(fix/.8):1);if(fix>1.15)repaired();else if(fix||b<LIFE)live=true}
  return live||heat>0||emit<0||Math.abs(tg-tilt)>.001};
 const pose=now=>{
  const f=cl((t-WARM)/feed),lines=26,x=f*lines,i=Math.floor(x),adv=(i+ss((x-i)*1.7))/lines; // avance ligne par ligne
  const run=running(),out=t<0?.16:.16+(H-.16)*(t<WARM?0:Math.min(1,adv)),r=t-rel,quake=run?.0035+heat*heat*.035:0;
  U.len.value=out;pr.position.x=run&&t>.25?Math.sin(now*71)*quake:0;pr.position.y=PY+(run?Math.sin(now*83)*quake*.6:0)-Math.abs(tilt)*.3;pr.rotation.z=tilt+(run?Math.sin(now*37)*heat*heat*.022:0);
  pr.scale.setScalar(n===LAST&&run?1+.09*Math.pow(cl(t/rel),6)*(1+.35*Math.sin(now*40)):1);
  blue.color.copy(cold).lerp(burning,heat*heat*.85);blue.emissive.setRGB(.8,.05,.02).multiplyScalar(heat*heat*(.3+.16*Math.sin(now*11)));led.material.color.setRGB(1,1-cl(heat*2.4),1-cl(heat*2.4));
  const head=Math.sin(now*(7.2+heat*14));glow.position.x=head*(W/2-.25);glow.material.uniforms.o.value=run?ss(t/.4)*.95:0;
  led.material.opacity=run?(Math.sin(now*(14+heat*22))>0?1:.25):.9;
  btn.position.z=.39-.03*press;
  // tenue par la fente, la feuille suit l'inclinaison de la machine
  const a=pr.rotation.z,d=out-H/2+PH/2;let sx=pr.position.x+Math.sin(a)*d,y=pr.position.y-Math.cos(a)*d,rot=a,free=0;
  if(r>0){free=ss(r/.35);const k=1-Math.exp(-r*4.2)*Math.cos(r*7);sx*=1-k;y=T.MathUtils.lerp(y,REST.y,k);const e=n===LAST?-.07:REST.r;rot=a*Math.exp(-r*5)+e*(1-Math.exp(-r*2.6)*Math.cos(r*(n===LAST?8:5.2)))}
  const e=eject;if(e>0){y-=e*e*7;rot+=e*e*.5}
  U.free.value=free;U.gl.value=n>=4&&run?1:0;U.wob.value=run?Math.sin(now*(3.1+heat*16))*(.35+heat*.7)*f:0;U.dev.value=cl((r-.3)/DEV);U.op.value=1-ss((e-.55)/.4);
  sheet.position.set(sx,y+hovS*.03,hovS*.12+e*.2);sheet.rotation.z=rot*(1-hovS*.75);
  // l'ombre ne couvre que la partie visible
  const vis=free>0?H:out,b=shF.material.uniforms.b.value;b.set(W/2-.02,vis/2);const o=(H-vis)/2;shF.position.set(sx+Math.sin(rot)*o+.1+hovS*.05,sheet.position.y-o-.12-hovS*.05,-.45);shF.rotation.z=sheet.rotation.z;
  const so=opt.dark&&opt.dark()?.5:.2;shF.material.uniforms.o.value=so*U.op.value;shP.material.uniforms.o.value=so*1.1;{const a=boom>=0?wreck.rotation.z:tilt;shP.rotation.z=a;shP.position.y=PY-.34+(boom>=0?Math.sin(a)*-PX:0)}U.dim.value=opt.dark&&opt.dark()?.93:1;
  const q=boom>=0&&!fix?Math.exp(-boom*5)*.13:0;rig.position.set(Math.sin(now*61)*q,Math.sin(now*47)*q,0);
  rig.rotation.set(-ry*.07,rx*.13,0);
  say(t<0?"idle":fix?"fix":boom>=0?(boom<2.6?"boom":"dead"):run?["print","print","print","hot","jam","over"][n]:t<END?"dry":["done","done","done","warm","bent"][n])};

 // le cadrage est celui de la scène ; quand ça tourne mal, le canvas déborde autour pour ne pas couper la fumée
 const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;let L=0,R=0,A=0,B=0;
  if(wide){const s=stage.getBoundingClientRect(),q=opt.root||document.documentElement,x0=q.getBoundingClientRect().left;L=Math.floor(cl(s.left-x0,0,w*.6));R=Math.floor(cl(x0+q.clientWidth-s.right,0,w*.4));A=Math.round(h*.3);B=Math.round(Math.min(h*.08,50))}
  const cw=w+L+R,ch=h+A+B;Object.assign(cv.style,{left:-L+"px",top:-A+"px",width:cw+"px",height:ch+"px"});ren.setPixelRatio(Math.min(devicePixelRatio,wide?1.5:2));ren.setSize(cw,ch,false);
  cam.aspect=w/h;const tn=Math.tan(cam.fov*Math.PI/360);cam.position.set(0,CY,Math.max(VH/2/tn,VW/2/(tn*cam.aspect))+.3);cam.lookAt(0,CY,0);cam.setViewOffset(w,h,-L,-A,cw,ch)};
 // on ne dessine que si la section est à l'écran et que quelque chose bouge
 let on=false,raf=0,last=0,again=false;
 const wake=()=>{if(on&&!raf){last=0;raf=requestAnimationFrame(loop)}};
 const loop=ms=>{raf=0;if(!on)return;const now=ms/1000,dt=last?Math.min(.05,now-last):0;last=now;
  if(eject>0){eject+=dt*1.25;if(eject>=1){eject=0;start()}}else if(t>=0&&t<END){t=Math.min(END,t+dt);if(n===LAST&&t>=rel&&boom<0)explode()}
  const k=1-Math.exp(-dt*8);rx+=(px-rx)*k;ry+=(py-ry)*k;hovS+=((hot==="sheet"?1:0)-hovS)*k;press+=((again?1:0)-press)*(1-Math.exp(-dt*20));if(press>.9)again=false;
  const live=step(dt),w=(n>=3||boom>=0||live)&&t>=0&&(live||n>=3);if(w!==wide){wide=w;size()}
  pose(now);ren.render(scene,cam);
  if(dt===0||live||eject>0||(t>=0&&t<END)||again||press>.004||Math.abs(px-rx)+Math.abs(py-ry)>.002||Math.abs((hot==="sheet"?1:0)-hovS)>.004)raf=requestAnimationFrame(loop)};
 const print=()=>{if(fix||eject>0)return;if(boom>=0){if(boom>2.6){fix=.001;wake()}return}if(t>=0&&t<rel+.5)return;again=true;if(t<0)start();else eject=.001;wake()};

 const ray=new T.Raycaster(),hit=e=>{const at=b=>({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2}),m=at(stage.getBoundingClientRect());ray.setFromCamera(at(cv.getBoundingClientRect()),cam);
  if(ray.intersectObject(pr,true).length||(boom>=0&&ray.intersectObject(wreck,true).length))return["printer",m];return[t>=rel+.5&&!eject&&ray.intersectObject(sheet).length?"sheet":null,m]};
 stage.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const[h,m]=hit(e);hot=h;px=m.x;py=m.y;stage.classList.toggle("hov",!!h);wake()});
 stage.addEventListener("pointerleave",()=>{hot=null;px=py=0;stage.classList.remove("hov");wake()});
 stage.addEventListener("click",e=>{const[h]=hit(e);if(h==="printer")print();else if(h==="sheet"&&opt.onOpen)opt.onOpen()});
 new T.TextureLoader().load(src,x=>{x.anisotropy=ren.capabilities.getMaxAnisotropy();U.map.value=x;ready=true;if(want){want=false;print()}wake()});
 if(window.ResizeObserver)new ResizeObserver(()=>{size();wake()}).observe(stage);else addEventListener("resize",()=>{size();wake()});
 const root=opt.root||null;
 new IntersectionObserver(es=>{on=es[es.length-1].isIntersecting;if(on){size();wake()}},{root}).observe(stage);
 new IntersectionObserver(es=>{if(first&&es[es.length-1].isIntersecting){first=false;if(ready)print();else want=true}},{root,threshold:.55}).observe(stage);
 return{print,refresh:wake,el:stage};
};
