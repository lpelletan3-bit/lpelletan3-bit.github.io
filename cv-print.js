// « Mon CV » : une petite imprimante bleu cobalt imprime le CV quand on arrive sur la section.
// L'encre sort bleue puis sèche en noir, la feuille se détache, et la photo se révèle comme un polaroid.
window.cvPrinter=(host,src,opt={})=>{
 if(!window.THREE)return null;
 const T=THREE;let ren;try{ren=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return null}
 const cv=ren.domElement;cv.className="cvp-cv";cv.setAttribute("aria-hidden","true");host.prepend(cv);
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
 // le nom, posé sur la façade
 const name=new T.Mesh(new T.PlaneGeometry(1.2,.2),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));name.position.set(-PW/2+.84,-.005,.384);name.visible=false;pr.add(name);
 const label=()=>{const c=document.createElement("canvas");c.width=1200;c.height=200;const g=c.getContext("2d");g.font='500 104px Futura,"Futura PT",Jost,sans-serif';g.fillStyle="#fff";g.textBaseline="middle";g.fillText("Léa Pelletan",12,106);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;name.material.map=t;name.material.needsUpdate=true;name.visible=true;wake()};
 // la lumière de la tête d'impression, qui balaie la fente
 const glow=new T.Mesh(new T.PlaneGeometry(1.1,.2),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,uniforms:{o:{value:0}},
  vertexShader:"varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform float o;varying vec2 u;void main(){float a=exp(-u.x*u.x*7.)*exp(-u.y*u.y*22.)*(1.-smoothstep(.7,1.,abs(u.x)));gl_FragColor=vec4(vec3(.62,.7,1.)*a*o,a*o);}"}));glow.position.set(0,-PH/2-.02,.2);glow.renderOrder=5;pr.add(glow);

 // la feuille
 const blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);blank.needsUpdate=true;
 const U={map:{value:blank},len:{value:0},free:{value:0},wob:{value:0},dev:{value:0},dim:{value:1},op:{value:1}};
 const sheet=new T.Mesh(new T.PlaneGeometry(W,H,1,60),new T.ShaderMaterial({uniforms:U,transparent:true,side:T.DoubleSide,
  // len = longueur déjà sortie ; free = 0 tenue par la fente, 1 détachée
  vertexShader:`uniform float len,free,wob;varying vec2 u;varying float d,sl;
   void main(){u=uv;float H=${H.toFixed(4)},top=(1.-uv.y)*H;d=top-(H-len);float e=max(d,0.);
    float z0=.2*(1.-exp(-e*1.1))+wob*e*e*.05,s0=.22*exp(-e*1.1)+wob*e*.1;
    float k=top/H,z1=.05+.17*k*k*k,s1=.51*k*k/H;
    vec3 p=position;p.z+=mix(z0,z1,free);sl=mix(s0,s1,free);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D map;uniform float free,dev,dim,op;varying vec2 u;varying float d,sl;
   void main(){if(d<0.&&free<.001)discard;
    vec3 c=texture2D(map,u).rgb;float l=dot(c,vec3(.3,.59,.11));
    vec2 q=vec2(u.x,1.-u.y);float ph=step(.6895,q.x)*step(q.x,.9395)*step(.0432,q.y)*step(q.y,.2628);
    vec3 pale=mix(vec3(.80,.83,.93),vec3(.93,.94,.99),l);
    c=mix(c,mix(pale,c,smoothstep(0.,1.,dev)),ph);
    float wet=(1.-smoothstep(.05,1.25,d))*(1.-free)*(1.-ph);
    c=mix(c,mix(vec3(.294,.357,1.),vec3(1.),smoothstep(0.,1.,l)),wet);
    float sh=1.-sl*.32;sh*=mix(mix(.72,1.,smoothstep(0.,.3,d)),1.,free);
    if(!gl_FrontFacing)c=vec3(.93);
    gl_FragColor=vec4(c*sh*dim,op);}`}));
 rig.add(sheet);
 const REST={y:SLOT-H/2-.4,r:.045};

 // chronologie, en secondes : chauffe, impression, détachement, révélation de la photo
 const WARM=.7,FEED=3.6,HOLD=.25,FALL=1.9,DEV=2.6,END=WARM+FEED+HOLD+Math.max(FALL,.3+DEV);
 const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=x=>{x=cl(x);return x*x*(3-2*x)};
 let t=-1,eject=0,ready=false,want=false,first=true,hovS=0,hovP=0,hot=null,px=0,py=0,rx=0,ry=0,press=0,state="";
 const say=s=>{if(s===state)return;state=s;opt.onState&&opt.onState(s)};
 const pose=now=>{
  const f=cl((t-WARM)/FEED),lines=26,x=f*lines,i=Math.floor(x),adv=(i+ss((x-i)*1.7))/lines; // avance ligne par ligne
  const run=t>=0&&t<WARM+FEED,out=t<0?.16:.16+(H-.16)*(t<WARM?0:Math.min(1,adv)),r=t-(WARM+FEED+HOLD);
  U.len.value=out;pr.position.x=run&&t>.25?Math.sin(now*71)*.0035:0;
  const head=Math.sin(now*7.2);glow.position.x=head*(W/2-.25);glow.material.uniforms.o.value=run?ss(t/.4)*.95:0;
  led.material.opacity=run?(Math.sin(now*14)>0?1:.25):.9;
  btn.position.z=.39-.03*press;
  let y=SLOT-out+H/2,rot=0,free=0;
  if(r>0){free=ss(r/.35);const k=1-Math.exp(-r*4.2)*Math.cos(r*7);y=T.MathUtils.lerp(y,REST.y,k);rot=REST.r*(1-Math.exp(-r*2.6)*Math.cos(r*5.2));}
  const e=eject;if(e>0){y-=e*e*7;rot+=e*e*.5}
  U.free.value=free;U.wob.value=run?Math.sin(now*3.1)*.35*f:0;U.dev.value=cl((r-.3)/DEV);U.op.value=1-ss((e-.55)/.4);
  sheet.position.set(0,y+hovS*.03,hovS*.12+e*.2);sheet.rotation.z=rot*(1-hovS*.75);
  // l'ombre ne couvre que la partie visible
  const vis=free>0?H:out,b=shF.material.uniforms.b.value;b.set(W/2-.02,vis/2);shF.position.set(.1+hovS*.05,sheet.position.y-(H-vis)/2-.12-hovS*.05,-.45);shF.rotation.z=sheet.rotation.z;
  const so=opt.dark&&opt.dark()?.5:.2;shF.material.uniforms.o.value=so*U.op.value;shP.material.uniforms.o.value=so*1.1;U.dim.value=opt.dark&&opt.dark()?.93:1;
  rig.rotation.set(-ry*.07,rx*.13,0);
  say(t<0?"idle":run?"print":t<END?"dry":"done")};

 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);cam.aspect=w/h;const tn=Math.tan(cam.fov*Math.PI/360);cam.position.set(0,CY,Math.max(VH/2/tn,VW/2/(tn*cam.aspect))+.3);cam.lookAt(0,CY,0);cam.updateProjectionMatrix()};
 // on ne dessine que si la section est à l'écran et que quelque chose bouge
 let on=false,raf=0,last=0,again=false;
 const wake=()=>{if(on&&!raf){last=0;raf=requestAnimationFrame(loop)}};
 const loop=ms=>{raf=0;if(!on)return;const now=ms/1000,dt=last?Math.min(.05,now-last):0;last=now;
  if(eject>0){eject+=dt*1.25;if(eject>=1){eject=0;t=0}}else if(t>=0&&t<END)t=Math.min(END,t+dt);
  const k=1-Math.exp(-dt*8);rx+=(px-rx)*k;ry+=(py-ry)*k;hovS+=((hot==="sheet"?1:0)-hovS)*k;press+=((again?1:0)-press)*(1-Math.exp(-dt*20));if(press>.9)again=false;
  pose(now);ren.render(scene,cam);
  if(dt===0||eject>0||(t>=0&&t<END)||again||press>.004||Math.abs(px-rx)+Math.abs(py-ry)>.002||Math.abs((hot==="sheet"?1:0)-hovS)>.004)raf=requestAnimationFrame(loop)};
 const print=()=>{if(eject>0||(t>=0&&t<WARM+FEED+HOLD+.5))return;again=true;if(t<0)t=0;else eject=.001;wake()};

 const ray=new T.Raycaster(),hit=e=>{const r=cv.getBoundingClientRect(),m={x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2};ray.setFromCamera(m,cam);
  if(ray.intersectObject(pr,true).length)return["printer",m];return[t>=WARM+FEED+HOLD+.5&&!eject&&ray.intersectObject(sheet).length?"sheet":null,m]};
 cv.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const[h,m]=hit(e);hot=h;px=m.x;py=m.y;cv.classList.toggle("hov",!!h);wake()});
 cv.addEventListener("pointerleave",()=>{hot=null;px=py=0;cv.classList.remove("hov");wake()});
 cv.addEventListener("click",e=>{const[h]=hit(e);if(h==="printer")print();else if(h==="sheet"&&opt.onOpen)opt.onOpen()});
 new T.TextureLoader().load(src,x=>{x.anisotropy=ren.capabilities.getMaxAnisotropy();U.map.value=x;ready=true;if(want){want=false;print()}wake()});
 (document.fonts?document.fonts.load("500 104px Jost").catch(()=>{}):Promise.resolve()).then(label);
 if(window.ResizeObserver)new ResizeObserver(()=>{size();wake()}).observe(cv);else addEventListener("resize",()=>{size();wake()});
 const root=opt.root||null;
 new IntersectionObserver(es=>{on=es[es.length-1].isIntersecting;if(on){size();wake()}},{root}).observe(cv);
 new IntersectionObserver(es=>{if(first&&es[es.length-1].isIntersecting){first=false;if(ready)print();else want=true}},{root,threshold:.55}).observe(cv);
 return{print,refresh:wake,el:cv};
};
