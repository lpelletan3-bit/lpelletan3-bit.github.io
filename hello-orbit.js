// « Hello, moi c'est Léa » : même spirale 3D que la page Travaux, avec des mots à la place des projets
window.helloOrbit=(host,photo,isOn)=>{
 if(!window.THREE)return null;
 let ren;try{ren=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){return null}
 const T=THREE,cv=ren.domElement;cv.className="hello-orbit";cv.setAttribute("aria-hidden","true");host.appendChild(cv);
 ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.outputEncoding=T.sRGBEncoding;
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,200);
 const WORDS=["HELLO,","MOI","C'EST","LÉA."],RAD=3.7,STEP=Math.PI*2/7,PITCH=.6;
 // grille courbe, comme sur Travaux
 const gm=new T.LineBasicMaterial({color:0xe3e3e8,transparent:true,opacity:1}),grid=new T.Group();grid.renderOrder=-1;gm.depthWrite=false;scene.add(grid);
 for(let k=0;k<12;k++){const a=k/12*Math.PI*2,g=new T.BufferGeometry().setFromPoints([new T.Vector3(Math.sin(a)*16,-14,Math.cos(a)*16),new T.Vector3(Math.sin(a)*16,14,Math.cos(a)*16)]);grid.add(new T.Line(g,gm))}
 for(let y=-12;y<=12;y+=3){const pts=[];for(let k=0;k<=64;k++){const a=k/64*Math.PI*2;pts.push(new T.Vector3(Math.sin(a)*16,y,Math.cos(a)*16))}grid.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),gm))}
 // la figurine animée au centre, comme sur Travaux (vidéo : couleur en haut, alpha en bas)
 const fv=document.createElement("video");fv.src=photo;fv.muted=true;fv.loop=true;fv.playsInline=true;fv.setAttribute("playsinline","");fv.preload="auto";
 const vt=new T.VideoTexture(fv);vt.minFilter=T.LinearFilter;vt.magFilter=T.LinearFilter;vt.generateMipmaps=false;
 const LH=4.2,lea=new T.Mesh(new T.PlaneGeometry(LH*486/1036,LH),new T.ShaderMaterial({uniforms:{map:{value:vt}},transparent:true,depthWrite:false,
  vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform sampler2D map;varying vec2 vUv;void main(){vec3 c=texture2D(map,vec2(vUv.x,.5+vUv.y*.5)).rgb;float a=texture2D(map,vec2(vUv.x,vUv.y*.5)).r;gl_FragColor=vec4(c,a);}"}));
 lea.renderOrder=1;scene.add(lea);let vOn=false;
 // les mots, posés sur la spirale comme les cartes projets
 const tex={};const wordTex=w=>{if(tex[w])return tex[w];const fs=200,c=document.createElement("canvas"),g=c.getContext("2d");g.font=`500 ${fs}px Futura,"Futura PT",Jost,sans-serif`;
  const tw=Math.ceil(g.measureText(w).width)+40;c.width=tw;c.height=Math.round(fs*1.5);g.font=`500 ${fs}px Futura,"Futura PT",Jost,sans-serif`;g.fillStyle="#4b5bff";g.textBaseline="middle";g.fillText(w,20,c.height/2+fs*.12);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return tex[w]={t,ar:c.width/c.height}};
 const cards=[];let LEN=1,SPAN=12;const TURN=7*PITCH,H=1.19,GAP=.45;
 // la phrase forme un ruban continu, enroulé en spirale autour de Léa (même rayon et même pas que les projets)
 const make=()=>{cards.forEach(m=>{scene.remove(m);m.geometry.dispose()});cards.length=0;
  const ws=WORDS.map(w=>({w,...wordTex(w)})),one=ws.reduce((a,x)=>a+x.ar*H+GAP,0),circ=2*Math.PI*RAD,reps=Math.max(2,Math.round(12*circ/TURN/one));
  LEN=one*reps;SPAN=LEN/circ*TURN;let x=0;
  for(let r=0;r<reps;r++)ws.forEach(({t,ar})=>{const wd=ar*H,th=wd/RAD,c=x+wd/2;x+=wd+GAP;
   const g=new T.CylinderGeometry(RAD,RAD,H,32,1,true,-th/2,th);g.translate(0,0,-RAD);
   const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,side:T.FrontSide,transparent:true,alphaTest:.3}));const bk=new T.Mesh(g,new T.MeshBasicMaterial({map:t,side:T.BackSide,transparent:true,depthWrite:false,opacity:.2}));m.add(bk);m.userData={c,bk};cards.push(m);scene.add(m)})};
 (document.fonts?document.fonts.load('500 200px Jost').catch(()=>{}):Promise.resolve()).then(()=>{Object.keys(tex).forEach(k=>delete tex[k]);make()});
 const size=()=>{const w=cv.clientWidth||host.clientWidth,h=cv.clientHeight||host.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);const a=w/h;cam.aspect=a;cam.position.z=Math.max(12,6.4/(.5735*a));grid.scale.setScalar(cam.position.z/12);cam.updateProjectionMatrix()};
 addEventListener("resize",size);
 let s=0,ts=0,vel=0,dragging=false,lx=0,px=0,py=0,sized=false;
 cv.addEventListener("pointerdown",e=>{dragging=true;lx=e.clientX;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener("pointermove",e=>{const r=cv.getBoundingClientRect();px=(e.clientX-r.left)/r.width*2-1;py=-((e.clientY-r.top)/r.height*2-1);if(dragging){const dx=e.clientX-lx;ts+=dx*.012;vel=dx*.012;lx=e.clientX}});
 const end=()=>{if(!dragging)return;dragging=false;ts+=vel*8;vel=0};cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
 cv.addEventListener("pointerleave",()=>{px=py=0});
 const wrap=v=>((v%SPAN)+SPAN*1.5)%SPAN-SPAN/2;
 const loop=now=>{requestAnimationFrame(loop);if(isOn&&!isOn()){sized=false;if(vOn){fv.pause();vOn=false}return}if(!sized){size();sized=true}
  const t=now/1000;if(!reduce&&!dragging)ts+=.0035;s+=(ts-s)*.07;
  cam.position.x+=(0-cam.position.x)*.05;cam.position.y+=(.25-cam.position.y)*.05;cam.lookAt(0,0,0);
  grid.rotation.y=-s*STEP*.15;{const hh=cam.position.z*Math.tan(cam.fov*Math.PI/360),lh=(hh+.6+.12)/.74*(cam.aspect<1?Math.max(.58,cam.aspect*1.15):1);lea.scale.set(lh/LH,lh/LH,1);lea.position.y=cam.position.y-.25-hh+lh/2-.6}lea.quaternion.copy(cam.quaternion);if(!vOn&&!reduce){vOn=true;fv.play().catch(()=>{vOn=false})}
  const off=s*STEP*RAD;cards.forEach(m=>{const u=m.userData.c-off,a=u/RAD,y=wrap(u/(2*Math.PI*RAD)*TURN);m.position.set(Math.sin(a)*RAD,y,Math.cos(a)*RAD);m.rotation.set(0,a,0);
   const f=Math.max(0,Math.min(1,1-(Math.abs(y)-3.1)/1.6));m.material.opacity=f;m.userData.bk.material.opacity=f*.2;m.visible=f>.01});
  ren.render(scene,cam)};
 requestAnimationFrame(loop);
 return cv;
};
