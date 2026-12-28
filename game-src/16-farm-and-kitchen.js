// ================= HENS MAPS: dedicated farm arenas for «Курячий переполох». Shared kit FK (fence, bales, coops, trees, grass), then «Ферма» and «Млин біля річки» =================
const ellD=(x,z,q)=>{const k=Math.hypot((x-q.x)/q.rx,(z-q.z)/q.rz);return (k-1)*Math.min(q.rx,q.rz)};
const HENDEF={};
const FK={};
{const V3=(x,y,z)=>new THREE.Vector3(x,y,z),QE=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z)),ONE=V3(1,1,1),MX=(x,y,z,rx,ry,rz,s)=>new THREE.Matrix4().compose(V3(x,y,z),QE(rx||0,ry||0,rz||0),s||ONE);
 FK.MX=MX;
 const T=(w,h,f)=>canvasTex(w,h,f);
 const ruralRepeat102=new WeakMap();
 FK.rep=(t,rx,ry)=>{let views=ruralRepeat102.get(t);if(!views)ruralRepeat102.set(t,views=new Map());
  const key=rx+':'+ry;if(views.has(key))return views.get(key);
  const c=t.clone();c.needsUpdate=true;c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(rx,ry);views.set(key,c);return c};
 // Natural grass, compact earth and the rural construction kit are painted
 // once into their existing albedo canvases. No time-varying material or pass.
 const grain94=(R,min,max)=>min+(max-min)*R();
 const smooth94=t=>t*t*(3-2*t);
 // Periodic value noise; the edge of a repeating meadow tile never develops
 // a square dark/bright border. Precompute interpolation along both axes.
 function field94(w,h,nx,ny,R){
   const f=new Float32Array(nx*ny),xs=new Int32Array(w),ys=new Int32Array(h),us=new Float32Array(w),vs=new Float32Array(h);
   for(let i=0;i<f.length;i++)f[i]=R();
   for(let i=0;i<w;i++){const t=i*nx/w;xs[i]=t|0;us[i]=smooth94(t-xs[i])}
   for(let i=0;i<h;i++){const t=i*ny/h;ys[i]=t|0;vs[i]=smooth94(t-ys[i])}
   return (x,y)=>{const a=xs[x],b=ys[y],a1=(a+1)%nx,b1=(b+1)%ny,u=us[x],v=vs[y],p=f[b*nx+a],q=f[b1*nx+a];return (p+(f[b*nx+a1]-p)*u)*(1-v)+(q+(f[b1*nx+a1]-q)*u)*v};
 }
 FK.grassPaint=(x,w,h,k=1)=>{
   const R=surfaceSeed('hens-meadow94:'+w+':'+h+':'+k),D=x.createImageData(w,h),p=D.data;
   const layers=[Math.max(4,w/86|0),Math.max(4,h/86|0),Math.max(9,w/23|0),Math.max(9,h/23|0),Math.max(18,w/7|0),Math.max(18,h/7|0)];
   const a=field94(w,h,layers[0],layers[1],R),b=field94(w,h,layers[2],layers[3],R),c=field94(w,h,layers[4],layers[5],R);
   for(let iy=0,j=0;iy<h;iy++)for(let ix=0;ix<w;ix++,j+=4){
     const n=a(ix,iy),m=b(ix,iy),t=c(ix,iy),dry=smooth94(clamp((n*.6+m*.4-.46)*2.8,0,1));
     const g=(n-.5)*8+(m-.5)*13+(t-.5)*9+(R()-.5)*11;
     // A muted, organically irregular green meadow, blending into higher,
     // paler seed-head patches and exposed warm soil (not painted green noise).
     p[j]=84+dry*33+g;p[j+1]=111+dry*5+g;p[j+2]=58+dry*17+g*.75;p[j+3]=255;
   }
   x.putImageData(D,0,0);
   const count=Math.ceil(w*h/31),colors=['rgba(49,75,31,.32)','rgba(119,147,72,.25)','rgba(160,151,87,.23)','rgba(66,95,43,.32)','rgba(186,174,108,.20)'];
   x.save();x.lineCap='round';
   for(let pass=0;pass<colors.length;pass++){
     x.strokeStyle=colors[pass];x.lineWidth=pass===4?.65:.85;x.beginPath();
     for(let i=0;i<count/colors.length;i++){
       const px=R()*w,py=R()*h,angle=R()*6.283,L=grain94(R,.85,3.8)*Math.min(1.05,k);
       const dx=Math.cos(angle)*L,dz=Math.sin(angle)*L;
       const add=(a,b)=>{x.moveTo(a,b);x.quadraticCurveTo(a+dx*.6+dz*.13,b+dz*.6-dx*.13,a+dx,b+dz)};
       add(px,py);
       // Periodic strokes on either edge, also wrapping a tile corner.
       const X=px<4?w:px>w-4?-w:0,Y=py<4?h:py>h-4?-h:0;
       if(X)add(px+X,py);if(Y)add(px,py+Y);if(X&&Y)add(px+X,py+Y)
     }
     x.stroke()
   }
   // Dry fragments and low meadow foliage. Isolated muted flecks, not a speckled carpet.
   for(let i=0;i<w*h/1700;i++){
     const px=R()*w,py=R()*h;x.fillStyle=i%4?'rgba(147,131,84,.34)':'rgba(194,178,116,.42)';
     x.beginPath();x.ellipse(px,py,grain94(R,.7,1.8),grain94(R,.35,.85),R()*6.28,0,7);x.fill()
   }
   x.restore()
 };
 FK.grassT=T(256,256,(x,w,h)=>FK.grassPaint(x,w,h,1));
 const board94=(x,w,h,col,lines,R,flat=false)=>{
   const step=w/lines;
   x.fillStyle=col;x.fillRect(0,0,w,h);
   for(let i=0;i<lines;i++){
     const left=i*step+(!flat?.55:0),right=(i+1)*step,ww=right-left;
     x.save();x.beginPath();x.rect(left,0,ww,h);x.clip();
     const tint=grain94(R,-.08,.10);x.fillStyle=tint<0?'rgba(27,21,15,'+(-tint)+')':'rgba(206,194,163,'+tint+')';x.fillRect(left,0,ww,h);
     // Grain runs along the boards with nonuniform long fibres.
     for(let j=0;j<Math.ceil(ww*1.8);j++){
       const px=left+R()*ww,y=grain94(R,-14,h-8),end=y+grain94(R,29,h*1.1),q=grain94(R,-1.15,1.15);
       x.strokeStyle=R()<.57?'rgba(34,27,19,'+grain94(R,.09,.19)+')':'rgba(224,207,169,'+grain94(R,.06,.15)+')';
       x.lineWidth=grain94(R,.35,.85);x.beginPath();x.moveTo(px,y);x.bezierCurveTo(px+q,y+(end-y)*.34,px-q,end-(end-y)*.30,px+q*.5,end);x.stroke()
     }
     if(!flat&&R()<.57||flat){
       // A knot with changing fibre direction; no large repeated dark circles.
       const px=left+ww*grain94(R,.27,.68),py=grain94(R,12,h-12),rw=Math.min(ww*.21,3.8),rh=rw*grain94(R,1.7,3.7);
       for(let ring=0;ring<4;ring++){x.strokeStyle='rgba(43,32,21,'+(.18-ring*.032)+')';x.lineWidth=.55;x.beginPath();x.ellipse(px,py,rw+ring*.8,rh+ring*1.5,grain94(R,-.22,.22),0,6.28);x.stroke()}
       x.fillStyle='rgba(38,28,21,.26)';x.beginPath();x.ellipse(px,py,rw*.46,rh*.52,0,0,7);x.fill()
     }
     // Sun-bleached patches and narrow scratches follow the grain.
     for(let j=0;j<4;j++){const px=left+R()*ww,py=R()*h,hw=grain94(R,1.3,4),hh=grain94(R,6,20),g=x.createRadialGradient(px,py,0,px,py,hh);
       g.addColorStop(0,j%2?'rgba(199,195,166,.14)':'rgba(28,27,19,.14)');g.addColorStop(1,'rgba(0,0,0,0)');x.save();x.translate(px,py);x.scale(hw/hh,1);x.translate(-px,-py);x.fillStyle=g;x.fillRect(px-hh,py-hh,hh*2,hh*2);x.restore()}
     x.restore();
     if(!flat){x.fillStyle='rgba(32,23,17,.47)';x.fillRect(i*step,0,.8,h);x.fillStyle='rgba(236,215,179,.12)';x.fillRect(i*step+1,0,.65,h)}
     if(!flat&&R()<.72){for(const yy of [grain94(R,5,14),h-grain94(R,5,14)]){const xx=left+ww*.5;x.fillStyle='rgba(31,30,27,.56)';x.beginPath();x.arc(xx,yy,.65,0,6.3);x.fill();x.fillStyle='rgba(236,222,193,.27)';x.fillRect(xx,yy-.6,.55,.5)}}
   }
   for(let i=0;i<w*h/7;i++){const v=R();x.fillStyle=v<.5?'rgba(0,0,0,.055)':'rgba(255,255,255,.045)';x.fillRect(R()*w,R()*h,1,1)}
 };
 FK.woodT=T(128,128,(x,w,h)=>{x.save();x.translate(w,0);x.rotate(Math.PI/2);board94(x,h,w,'#8a765c',2,surfaceSeed('hen-wood94'),true);x.restore()});
 const plankCache94=new Map();
 FK.plankT=(col,lines=8)=>{const key=col+':'+lines;if(!plankCache94.has(key))plankCache94.set(key,T(128,128,(x,w,h)=>board94(x,w,h,col,Math.max(3,lines|0),surfaceSeed('hen-plank94:'+key))));return plankCache94.get(key)};
 FK.strawT=T(128,128,(x,w,h)=>{
   const R=surfaceSeed('hens-hay94'),pal=['rgba(80,60,28,.26)','rgba(128,94,41,.54)','rgba(184,151,71,.52)','rgba(222,198,120,.58)','rgba(246,220,146,.49)'];
   x.fillStyle='#b29558';x.fillRect(0,0,w,h);x.lineCap='round';
   for(let j=0;j<5;j++){x.strokeStyle=pal[j];x.lineWidth=j<2?1.12:.72;x.beginPath();for(let i=0;i<300;i++){
     const px=R()*w,py=R()*h,L=grain94(R,4,16),a=grain94(R,-.9,.9),dx=Math.cos(a)*L,dz=Math.sin(a)*L;
     x.moveTo(px,py);x.quadraticCurveTo(px+dx*.53-dz*.09,py+dz*.53+dx*.09,px+dx,py+dz);
     if(px+dx>w){x.moveTo(px-w,py);x.lineTo(px+dx-w,py+dz)}
   }x.stroke()}
   for(let i=0;i<66;i++){const px=R()*w,py=R()*h;x.strokeStyle='rgba(242,218,148,.33)';x.beginPath();x.moveTo(px,py);x.lineTo(px+3,py-2);x.lineTo(px+7,py+.5);x.stroke()}
 });
 FK.spiralT=T(128,128,(x,w,h)=>{
   const R=surfaceSeed('hens-bale-cap94'),C=w/2;x.fillStyle='#b19253';x.fillRect(0,0,w,h);
   for(let i=0;i<20;i++){const r=4+i*3;for(const [off,col,ww] of [[-.85,'rgba(91,67,30,.32)',1.15],[.65,'rgba(225,201,133,.48)',1.3]]){
     x.strokeStyle=col;x.lineWidth=ww;x.beginPath();for(let j=0;j<=96;j++){const a=j/96*6.28,rr=r+off+Math.sin(a*3+i*.3)*.65+Math.cos(a*7+i)*.37,px=C+rr*Math.cos(a),py=C+rr*Math.sin(a);j?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()
   }}
   for(let i=0;i<780;i++){
     const a=R()*6.283,r=grain94(R,3,62),dx=Math.cos(a),dy=Math.sin(a),l=grain94(R,1,6);
     x.strokeStyle=R()<.45?'rgba(85,62,30,.24)':'rgba(232,208,139,.45)';x.lineWidth=.65;x.beginPath();x.moveTo(C+dx*r,C+dy*r);x.lineTo(C+dx*r-dy*l,C+dy*r+dx*l);x.stroke()
   }
   x.globalCompositeOperation='destination-in';x.beginPath();x.arc(C,C,C-.2,0,7);x.fill();x.globalCompositeOperation='source-over'
 });
 FK.stoneT=T(128,128,(x,w,h)=>{
   const R=surfaceSeed('hens-fieldstone94'),shade=(v,a=0)=>'rgb('+Math.round(v+4+a)+','+Math.round(v+1+a)+','+Math.round(v-7+a)+')';
   x.fillStyle='#6b655a';x.fillRect(0,0,w,h);
   for(let row=0;row<8;row++){
     let px=(row%2?-13:-3);const y=row*16;
     while(px<w){const ww=grain94(R,17,29),hh=grain94(R,12.2,14.4),xx=px+1.25,yy=y+(16-hh)*.48+grain94(R,-.6,.6),v=grain94(R,112,151);
       const pts=[[xx+grain94(R,1.6,3.5),yy],[xx+ww-grain94(R,2.4,4.2),yy+grain94(R,-.3,1.3)],[xx+ww-1.6,yy+hh*.24],[xx+ww-2.1,yy+hh*.76],[xx+ww-grain94(R,3,5),yy+hh],[xx+2.3,yy+hh-.25],[xx,yy+hh*.65],[xx+.45,yy+hh*.25]];
       const path=()=>{x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};
       path();x.fillStyle=shade(v,-22);x.fill();x.save();x.clip();
       const grd=x.createLinearGradient(0,yy,0,yy+hh);grd.addColorStop(0,shade(v,14));grd.addColorStop(.24,shade(v,3));grd.addColorStop(.74,shade(v,-4));grd.addColorStop(1,shade(v,-19));
       x.fillStyle=grd;x.fillRect(xx+1,yy+.8,ww-3,hh-1.6);
       // Mineral and pitted surface inside the irregular stone face.
       for(let j=0;j<ww*hh/7;j++){const a=xx+R()*ww,b=yy+R()*hh;x.fillStyle=R()<.56?'rgba(48,43,35,.12)':'rgba(231,222,200,.16)';x.fillRect(a,b,grain94(R,.6,1.45),grain94(R,.5,1.2))}
       if(R()<.31){const a=xx+ww*.27,b=yy+hh*.33;x.strokeStyle='rgba(64,57,45,.22)';x.lineWidth=.6;x.beginPath();x.moveTo(a,b);x.lineTo(a+ww*.18,b+hh*.22);x.lineTo(a+ww*.44,b+hh*.24);x.stroke()}
       x.restore();px+=ww
     }
   }
 });
 FK.metalT=T(128,128,(x,w,h)=>{
   const R=surfaceSeed('hens-weathered-metal94'),d=x.createImageData(w,h);for(let y=0,j=0;y<h;y++){const stripe=grain94(R,-9,9);for(let i=0;i<w;i++,j+=4){const q=227+stripe+grain94(R,-12,12);d.data[j]=q;d.data[j+1]=q;d.data[j+2]=q-1;d.data[j+3]=255}}x.putImageData(d,0,0);
   for(let i=0;i<45;i++){x.fillStyle='rgba(54,48,38,'+grain94(R,.04,.12)+')';x.fillRect(R()*w,R()*h,grain94(R,1,7),.7)}
 });
 FK.wood=new THREE.MeshStandardMaterial({map:FK.woodT,roughness:.92});
 FK.post=new THREE.MeshStandardMaterial({map:FK.woodT,roughness:.95,color:0xb8a890});
 FK.straw=new THREE.MeshStandardMaterial({map:FK.strawT,roughness:1});
 FK.strawEnd=new THREE.MeshStandardMaterial({map:FK.spiralT,roughness:1,transparent:false,alphaTest:.5});
 FK.dark=std(0x26241f,{roughness:.8});FK.iron=std(0x56595c,{map:FK.metalT,roughness:.62,metalness:.55});FK.galv=std(0xa6aeb2,{map:FK.metalT,roughness:.48,metalness:.55});
 FK.leaf=[std(0x4a6e2a,{roughness:.9}),std(0x3c5e24,{roughness:.9}),std(0x5c7a30,{roughness:.9}),std(0x6a7a2c,{roughness:.9})];FK.bark=std(0x5a4430,{roughness:.95});
 // wooden rail fence along segments: posts every ~2.2, rails at the given heights; optional coloured top rail
 FK.fence=(g,segs,o)=>{o=o||{};const P=[],R=[],Tp=[],ph=o.h||1.15;for(const s of segs){const [x1,z1,x2,z2]=s,L=Math.hypot(x2-x1,z2-z1),a=Math.atan2(z2-z1,x2-x1),n=Math.max(1,Math.round(L/(o.gap||2.2)));
     for(let k=0;k<=n;k++){const t=k/n;P.push([box(.2,ph+.12,.2),MX(x1+(x2-x1)*t,(ph+.12)/2,z1+(z2-z1)*t,rnd(-.03,.03),-a+rnd(-.08,.08),rnd(-.03,.03))])}
     const rails=o.rails||[.4,.8];rails.forEach((y,i)=>{(i===rails.length-1&&o.top?Tp:R).push([box(L+.1,.13,.07),MX((x1+x2)/2,y,(z1+z2)/2,0,-a,rnd(-.012,.012))])});
     if(o.board)R.push([box(L,.7,.04),MX((x1+x2)/2,.42,(z1+z2)/2,0,-a,0)])}
   g.add(new THREE.Mesh(mergeG(P),o.pm||FK.post),new THREE.Mesh(mergeG(R),o.rm||FK.wood));if(Tp.length)g.add(new THREE.Mesh(mergeG(Tp),o.top))};
 // an open farm gate leaf (frame + diagonal brace) from (x1,z1) to (x2,z2)
 FK.gate=(g,x1,z1,x2,z2,m)=>{const L=Math.hypot(x2-x1,z2-z1),a=Math.atan2(z2-z1,x2-x1),gr=new THREE.Group();gr.position.set(x1,0,z1);gr.rotation.y=-a;g.add(gr);
   const P=[];for(const y of [.3,.7,1.05])P.push([box(L,.1,.06),MX(L/2,y,0)]);for(const x of [.06,L-.06])P.push([box(.1,.95,.06),MX(x,.65,0)]);P.push([box(Math.hypot(L,.75),.08,.05),MX(L/2,.68,0,0,0,Math.atan2(.75,L))]);
   gr.add(new THREE.Mesh(mergeG(P),m||FK.wood));const ps=new THREE.Mesh(box(.26,1.4,.26),FK.post);ps.position.set(0,.7,0);gr.add(ps)};
 // round straw bale lying on its side
 FK.bale=(g,x,z,ry,s)=>{s=s||1;const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=ry||0;b.scale.setScalar(s);g.add(b);const c=new THREE.Mesh(cg('fkBale',()=>new THREE.CylinderGeometry(1,1,1.3,20,1,true).rotateZ(Math.PI/2)),FK.straw);c.position.y=1;b.add(c);
   for(const sx of [-1,1]){const e=new THREE.Mesh(cg('fkBaleE',()=>new THREE.CircleGeometry(1,20)),FK.strawEnd);e.rotation.y=sx*Math.PI/2;e.position.set(sx*.65,1,0);b.add(e)}
   const tw=new THREE.Mesh(cg('fkTw',()=>new THREE.TorusGeometry(1.01,.018,4,24).rotateY(Math.PI/2)),std(0xd0c8b0));for(const dx of [-.3,.3]){const t2=tw.clone();t2.position.set(dx,1,0);b.add(t2)}return b};
 // rectangular bale wall: rows of small square bales, two deep, two high (x1..x2 along x at z)
 FK.baleWall=(g,x1,x2,z,ry)=>{const P=[],n=Math.round((x2-x1)/1.25);for(let l=0;l<2;l++)for(let d=0;d<2;d++)for(let i=0;i<n-l;i++){const x=x1+.62+i*1.25+l*.62+rnd(-.05,.05);P.push([box(1.2,.58,.7),MX(x,.29+l*.58,(d-.5)*.72+rnd(-.04,.04),0,rnd(-.06,.06),0)])}
   const m=new THREE.Mesh(mergeG(P),FK.straw);m.position.set(0,0,z);if(ry)m.rotation.y=ry;g.add(m);
   const tw=[];for(let l=0;l<2;l++)for(let i=0;i<n-l;i++){const x=x1+.62+i*1.25+l*.62;for(const dx of [-.3,.3])tw.push([box(.03,.6,1.46),MX(x+dx,.29+l*.58,0)])}const t=new THREE.Mesh(mergeG(tw),std(0xc8b890));t.position.copy(m.position);t.rotation.y=m.rotation.y;g.add(t)};
 // Hens countryside trees: branched trunks, uneven living crowns and leaf sprays.
 // One atlas and one opaque cut-out material across species; existing groupForest
 // turns identical tree meshes into spatially bounded instance batches.
 const tree94Tex=cg('hens-tree-atlas94',()=>canvasTex(1024,512,(c)=>{
  const N=256,R=surfaceSeed('hensTrees94Atlas');
  const rng=(a,b)=>a+(b-a)*R();
  function leaf(px,py,l,w,a,color,vein,needle=false){
   c.save();c.translate(px,py);c.rotate(a);c.fillStyle=color;c.beginPath();c.moveTo(0,-l*.5);
   c.bezierCurveTo(w*.68,-l*.35,w*.61,l*.13,0,l*.5);
   c.bezierCurveTo(-w*.61,l*.13,-w*.62,-l*.33,0,-l*.5);c.fill();
   if(vein){c.strokeStyle=needle?'rgba(181,187,115,.14)':'rgba(208,206,138,.25)';c.lineWidth=.55;c.beginPath();c.moveTo(0,-l*.39);c.lineTo(0,l*.36);c.stroke()}
   c.restore()
  }
  function palette(kind){return kind==='needle'?['#293d2d','#354932','#445b35','#516b3b','#617b43','#7e8d4a']:kind==='willow'?['#394c2a','#485d2e','#5d7339','#708844','#899d4b','#a1a95b']:['#324426','#40562b','#526734','#617d3d','#799447','#9ba35b','#a4934b','#52652f']}
  function tile(i,draw){const ox=(i%4)*N,oy=(i/4|0)*N;c.save();c.translate(ox,oy);c.beginPath();c.rect(0,0,N,N);c.clip();draw();c.restore()}
  tile(0,()=>{c.fillStyle='#695443';c.fillRect(0,0,N,N);
   for(let i=0;i<190;i++){const x=rng(-4,N+4),f=rng(.3,5.1),a=rng(.13,.5),light=R()<.36;c.strokeStyle=light?'rgba(164,132,98,'+a+')':'rgba(44,34,27,'+a+')';c.lineWidth=f;c.beginPath();c.moveTo(x,0);for(let y=16;y<=N;y+=16)c.lineTo(x+Math.sin(y*.08+x*.5)*rng(.6,3),y);c.stroke()}
   for(let i=0;i<120;i++){c.fillStyle=R()<.5?'rgba(44,38,27,.17)':'rgba(150,137,93,.22)';c.fillRect(rng(0,N),rng(0,N),rng(1,4),rng(3,19))}
   for(let i=0;i<6;i++){const x=rng(20,236),y=rng(15,240);c.strokeStyle='rgba(53,42,30,.4)';for(let j=1;j<=4;j++){c.beginPath();c.ellipse(x,y,j*1.8,j*3.1,.1,0,7);c.stroke()}}
  });
  function solid(i,kind){tile(i,()=>{const p=palette(kind);c.fillStyle=p[0];c.fillRect(0,0,N,N);
   // Offset broad deposits layer, then detailed leaves; no large repetitive spots.
   for(let j=0;j<320;j++){c.fillStyle=p[1+(R()*3|0)];c.beginPath();c.ellipse(rng(0,N),rng(0,N),rng(7,19),rng(3,13),rng(0,6.28),0,7);c.fill()}
   for(let j=0;j<1650;j++){const l=kind==='needle'?rng(4,13):kind==='willow'?rng(9,18):rng(6,14),w=kind==='needle'?rng(1.1,2.4):kind==='willow'?rng(1.7,3.8):l*rng(.48,.75);leaf(rng(-4,N+4),rng(-4,N+4),l,w,rng(0,6.28),p[R()*p.length|0],j%4===0,kind==='needle')}
  })}
  function spray(i,kind){tile(i,()=>{
   const p=palette(kind);const needle=kind==='needle',willow=kind==='willow';
   // Branching twigs plus irregular leaf groups make the canopy edge ragged.
   for(let j=0;j<9;j++){
    const a=willow?Math.PI*.5+(j-4)*.26:j*Math.PI*2/9+rng(-.16,.16);
    const cx=128+rng(-14,14),cy=willow?73+rng(-7,7):128+rng(-12,12),len=willow?rng(104,164):rng(80,107);
    c.strokeStyle=willow?'#687047':'#64553b';c.lineWidth=1.5;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*len,cy+Math.sin(a)*len);c.stroke();
    const steps=needle?14:11;
    for(let k=1;k<=steps;k++)for(const s of [-1,1]){
     const t=k/(steps+1),ang=a+s*rng(.57,1.19),d=needle?rng(7,22):willow?rng(5,23):rng(8,28),fx=cx+Math.cos(a)*len*t+Math.cos(ang)*d,fy=cy+Math.sin(a)*len*t+Math.sin(ang)*d;
     const size=(needle?rng(16,31):willow?rng(21,37):rng(15,30))*(.62+.38*Math.sin(t*Math.PI*.85));
     leaf(fx,fy,size,needle?size*.22:willow?size*.22:size*rng(.46,.72),ang-Math.PI/2,p[1+(R()*(p.length-1)|0)],!needle,needle)
    }
   }
  })}
  solid(1,'broad');spray(2,'broad');solid(3,'needle');spray(4,'needle');solid(5,'willow');spray(6,'willow');
  tile(7,()=>{c.fillStyle='#796855';c.fillRect(0,0,N,N)});
 }));
 tree94Tex.anisotropy=4;
 const tree94Mat=std(0xffffff,{map:tree94Tex,vertexColors:true,roughness:.94,metalness:0,flatShading:false,side:THREE.DoubleSide,alphaTest:.39,envMapIntensity:.22});
 tree94Mat.userData.keepCol=true;
 // Use a single private geometry per species. More detail around the silhouette,
 // fewer triangles than dozens of traditional clustered shrub sprays.
 function tree94Geo(kind){return cg('hens-tree94:'+kind,()=>{
  const parts=[],R=surfaceSeed('hens-tree94:'+kind),r=(a,b)=>a+(b-a)*R(),up=V3(0,1,0),q=new THREE.Quaternion();
  const tile=(geo,i)=>{const a=geo.attributes.uv,x=(i%4)*256,y=(i/4|0)*256;for(let j=0;j<a.count;j++)a.setXY(j,(x+4+Math.max(0,Math.min(1,a.getX(j)))*248)/1024,1-(y+4+(1-Math.max(0,Math.min(1,a.getY(j))))*248)/512);a.needsUpdate=true;return geo};
  const color=(n,t=1)=>new THREE.Color().setRGB(n,n,n*t);
  function part(geo,index,x,y,z,sx,sy,sz,rx,ry,rz,shade){parts.push([tile(geo,index),color(shade),MX(x,y,z,rx,ry,rz,V3(sx,sy,sz))])}
  function branch(a,b,base,tip,n=7){const A=V3(...a),B=V3(...b),D=B.clone().sub(A),L=D.length(),p=A.clone().addScaledVector(D,.5);
   q.setFromUnitVectors(up,D.normalize());const g=tile(new THREE.CylinderGeometry(tip,base,L,n,1),0);
   parts.push([g,color(r(.74,.97)),new THREE.Matrix4().compose(p,q,ONE)])
  }
  const needle=kind==='pine'||kind==='cypress',willow=kind==='willow',orchard=kind==='orchard';
  const core=needle?3:willow?5:1,sheet=needle?4:willow?6:2;
  function crown(x,y,z,sx,sy,sz,shade,orient=0){
   // Smooth but irregular clump core. Procedural leaves are physically on its
   // surface; cut-out cards add natural gaps and silhouetted spray tips.
   const geo=new THREE.IcosahedronGeometry(1,1),a=geo.attributes.position;
   for(let j=0;j<a.count;j++){const u=a.getX(j),v=a.getY(j),w=a.getZ(j),k=1+.09*Math.sin(u*11+v*5)*Math.cos(w*9-v*5)+.055*Math.sin((u+w)*11+v*7);a.setXYZ(j,u*k,v*k,w*k)}
   // Preserve the sphere's smooth radial normals: recomputing on nonindexed faces would facet each clump.
   part(geo,core,x,y,z,sx*.72,sy*.77,sz*.72,0,orient,0,shade*.82);
   // One upward and three side-facing cards, shaped by the alpha atlas.
   part(new THREE.PlaneGeometry(2.15,2.15),sheet,x,y+sy*.32,z,sx,sz,1,-1.27+r(-.15,.15),orient,0,shade);
   for(let j=0;j<3;j++){const a=orient+j*Math.PI/3,rise=willow?-.05:0;part(new THREE.PlaneGeometry(2.15,2.15),sheet,x,y+rise,z,sx*.93,sy,1,r(-.23,.23),a,r(-.15,.15),shade*r(.86,1.07))}
  }
  if(kind==='cypress'){
   branch([0,0,0],[.045,2.6,.02],.22,.13);branch([.045,2.6,.02],[-.04,5.5,.015],.13,.027,6);
   for(let i=0;i<7;i++){const t=i/6,rad=(.72+.35*Math.sin(t*Math.PI))*(1-.66*t),a=i*2.39;crown(Math.cos(a)*rad*.12,.97+i*.72,Math.sin(a)*rad*.13,rad,.88-t*.31,rad*.86,.74+.21*t,a)}
  }else if(kind==='pine'){
   branch([0,0,0],[.075,3.25,.04],.29,.17,8);branch([.075,3.25,.04],[-.02,6.25,0],.17,.028,7);
   for(let i=0;i<4;i++){const y=2.2+i*.99,rad=1.32-i*.28,count=i<2?4:3;
    for(let j=0;j<count;j++){const a=i*.83+j*2*Math.PI/count+r(-.14,.14),x=Math.cos(a)*rad*.69,z=Math.sin(a)*rad*.69;
     branch([0,y+.34,0],[x*1.2,y-.13,z*1.2],.064-i*.011,.019,5);crown(x,y,z,rad*.77,.59-i*.04,rad*.77,.74+i*.05,a)}
   }
   crown(0,5.92,0,.43,.65,.41,.98,0)
  }else{
   const top=orchard?2.45:willow?3.15:3.05,kink=willow?.17:.11;
   branch([0,0,0],[kink,top*.57,.035],willow?.36:.31,willow?.26:.21,9);
   branch([kink,top*.57,.035],[kink+.06,top,-.04],willow?.26:.21,.105,8);
   for(let j=0;j<4;j++){const a=j*Math.PI/2+r(-.35,.35);branch([0,.36,0],[Math.cos(a)*.5,.07,Math.sin(a)*.5],.15,.045,5)}
   const count=willow?7:6;
   for(let j=0;j<count;j++){const a=j*Math.PI*2/count+r(-.25,.25),dist=r(willow?1.18:1.04,willow?1.45:1.46),x=Math.cos(a)*dist,z=Math.sin(a)*dist,y=top+r(.48,1.09);
    const start=[kink,top*r(.53,.8),.035],mid=[x*.55,y-.49,z*.55];
    branch(start,mid,.13,.076,6);branch(mid,[x,y+.05,z],.076,.027,5);
    const tw=a+r(.5,1.5);branch(mid,[x+Math.cos(tw)*.3,y-.1,z+Math.sin(tw)*.4],.057,.016,5);
    crown(x,y-(willow?.35:0),z,r(.91,1.16),willow?r(1.05,1.3):r(.8,1.1),r(.85,1.08),r(.75,1.07),a)
   }
   crown(kink-.17,top+1.23,.12,willow?1.35:1.16,willow?.82:1.03,1.15,.96,.28);
  }
  const g=vcMerge(parts);g.computeBoundingBox();g.computeBoundingSphere();return g
 })}
 FK.tree=(g,x,z,s,kind)=>{const type=kind||'oak';
   // Preserve the explicit random draws used by the old tree generator. Three
   // itself also generates UUIDs, so seeded placement may still vary by mesh count.
   let angle=type==='cypress'?surfaceSeed('vine-cypress'+x+':'+z)()*6.28:type==='willow'?surfaceSeed('mill-willow'+x+':'+z)()*6.28:rnd(0,6);
   if(type==='oak'||type==='orchard'){const n=ri(3,4);for(let i=0;i<n*8;i++)Math.random()}
   if(type==='willow')for(let i=0;i<6;i++)Math.random();
   const t=new THREE.Mesh(tree94Geo(type),tree94Mat);t.position.set(x,0,z);t.rotation.y=angle;t.scale.setScalar(s||1);
   t.userData.spray=true;t.userData.henTree94=type;t.castShadow=t.receiveShadow=true;g.add(t);return t
 };
 // hen house: raised plank box, gable roof, ramp to a small door, nest box, team flag; faces local +z
 FK.coop=(g,x,z,ry,col)=>{const c=new THREE.Group();c.position.set(x,0,z);c.rotation.y=ry;g.add(c);const P=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);c.add(o);return o};
   const wall=new THREE.MeshStandardMaterial({map:FK.plankT('#'+new THREE.Color(col).multiplyScalar(.72).getHexString(),10),roughness:.85}),trim=std(0xcfc8b8,{roughness:.7}),roof=new THREE.MeshStandardMaterial({map:T(128,128,(x,w,h)=>{x.fillStyle='#4a3a32';x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let i=0;i<8;i++){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'120,100,90'},${rnd(.1,.3)})`;x.fillRect(i*16+(r%2)*8,r*16,15,14)}}),roughness:.8});
   for(const [lx,lz] of [[-1.45,-1.05],[1.45,-1.05],[-1.45,1.05],[1.45,1.05]])P(box(.18,.5,.18),FK.post,lx,.25,lz);
   P(box(3.2,1.75,2.4),wall,0,1.37,0);for(const [lx,lz] of [[-1.6,-1.2],[1.6,-1.2],[-1.6,1.2],[1.6,1.2]])P(box(.12,1.8,.12),trim,lx,1.37,lz);
   {const sh=new THREE.Shape();sh.moveTo(-2,0);sh.lineTo(2,0);sh.lineTo(0,1.15);sh.closePath();const gb=new THREE.ExtrudeGeometry(sh,{depth:2.4,bevelEnabled:false});gb.translate(0,0,-1.2);const gm=new THREE.Mesh(gb,wall);gm.position.y=2.24;gm.scale.set(.8,1,1);c.add(gm)}
   for(const s of [-1,1]){const r=P(box(2.25,.1,3.0),roof,s*.9,2.84,0);r.rotation.z=-s*Math.atan2(1.15,1.6)}P(box(.16,.16,3.05),FK.dark,0,3.38,0);
   P(box(.7,.8,.05),FK.dark,.7,1.1,1.21);P(box(.8,.08,.08),trim,.7,1.53,1.24);for(const lx of [.32,1.08])P(box(.08,.9,.08),trim,lx,1.1,1.24);
   P(box(.7,.5,.05),std(0x23303a,{roughness:.2,metalness:.3}),-.8,1.6,1.21);P(box(.82,.06,.08),trim,-.8,1.88,1.24);P(box(.82,.06,.08),trim,-.8,1.33,1.24);P(box(.06,.56,.08),trim,-.8,1.6,1.24);
   {const rp=new THREE.Group();rp.position.set(.7,.55,2.15);rp.rotation.x=.52;c.add(rp);const pl=new THREE.Mesh(box(.65,.06,1.9),FK.wood);rp.add(pl);for(let i=0;i<6;i++){const sl=new THREE.Mesh(box(.65,.05,.05),FK.wood);sl.position.set(0,.05,-.8+i*.32);rp.add(sl)}}
   {const nb=P(box(.8,.7,1.6),wall,-1.98,1.05,0);const lid=P(box(.95,.08,1.75),roof,-2.03,1.47,0);lid.rotation.z=.32}
   const pole=P(cyl(.04,.04,2.4,6),FK.iron,1.5,3.1,-1.1);const fl=new THREE.Mesh(cg('fkFlag',()=>new THREE.PlaneGeometry(1,.62,6,1).translate(.5,0,0)),new THREE.MeshStandardMaterial({color:col,roughness:.7,side:THREE.DoubleSide}));fl.position.set(1.5,4.0,-1.1);c.add(fl);
   const fa=fl.geometry.attributes.position,f0=Float32Array.from(fa.array);mapAnim.push(t=>{fl.rotation.y=Math.sin(t*1.3+x)*.35-.3});
   return c};
 // tractor (forward = local +x)
 FK.tractor=(g,x,z,ry)=>{const t=new THREE.Group();t.position.set(x,0,z);t.rotation.y=ry||0;g.add(t);const P=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);t.add(o);return o};
   const red=std(0xa8382c,{roughness:.45,metalness:.2}),cream=std(0xcfc6aa,{roughness:.5}),rim=std(0xd0a020,{roughness:.5,metalness:.3}),gl=std(0x1e2a32,{roughness:.1,metalness:.5});
   for(const s of [-1,1]){const w=P(cyl(1.05,1.05,.55,18),MAT.tyre,-.85,1.05,s*1.08);w.rotation.x=Math.PI/2;const h=P(cyl(.6,.6,.57,12),rim,-.85,1.05,s*1.09);h.rotation.x=Math.PI/2;
     for(let k=0;k<12;k++){const a=k/12*Math.PI*2,lug=P(box(.16,.12,.56),MAT.tyre,-.85+Math.cos(a)*1.06,1.05+Math.sin(a)*1.06,s*1.08);lug.rotation.z=a}
     const fw=P(cyl(.55,.55,.34,14),MAT.tyre,1.55,.55,s*.82);fw.rotation.x=Math.PI/2;const fh=P(cyl(.3,.3,.36,10),rim,1.55,.55,s*.83);fh.rotation.x=Math.PI/2;
     const fe=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.6,14,1,true,Math.PI/2,Math.PI),red);fe.material.side=THREE.DoubleSide;fe.rotation.x=Math.PI/2;fe.position.set(-.85,1.05,s*1.08);t.add(fe)}
   P(box(2.5,.45,.8),FK.dark,.4,.75,0);P(box(1.9,.85,.95),red,.95,1.35,0);P(box(.1,.75,.85),FK.dark,1.92,1.3,0);for(let i=0;i<5;i++)P(box(.11,.06,.8),cream,1.95,1.02+i*.14,0);
   for(const s of [-1,1])P(box(.14,.14,.05),new THREE.MeshBasicMaterial({color:0xfff0c0}),1.96,1.62,s*.3);
   P(box(1.2,.25,1.3),red,-.6,1.45,0);P(box(.7,.6,.6),FK.dark,-.7,1.85,0);P(box(.15,.45,.6),FK.dark,-1.0,2.25,0);P(cyl(.18,.18,.12,10),FK.dark,-.1,2.3,0).rotation.z=.9;
   for(const [px,pz] of [[-1.25,-.7],[-1.25,.7],[.05,-.7],[.05,.7]])P(box(.07,1.6,.07),FK.dark,px,2.4,pz);P(box(1.5,.08,1.6),cream,-.6,3.22,0);
   P(cyl(.07,.08,1.3,8),FK.dark,1.45,2.3,.3);P(cyl(.09,.07,.12,8),FK.iron,1.45,2.98,.3);P(box(.6,.4,.06),gl,.15,2.6,0).rotation.y=Math.PI/2;
   return t};
 // hay wagon (forward = local +x)
 FK.wagon=(g,x,z,ry)=>{const t=new THREE.Group();t.position.set(x,0,z);t.rotation.y=ry||0;g.add(t);const P=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);t.add(o);return o};
   P(box(3.6,.15,2.1),FK.wood,0,.95,0);for(const s of [-1,1]){P(box(3.6,.5,.08),FK.wood,0,1.3,s*1.03);for(let i=0;i<5;i++)P(box(.1,.75,.1),FK.post,-1.7+i*.85,1.3,s*1.06)}P(box(.08,.5,2.1),FK.wood,-1.78,1.3,0);
   const hay=P(new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),FK.straw,0,1.0,0);hay.scale.set(1.85,1.05,1.0);
   for(const [px,s] of [[-1.1,-1],[-1.1,1],[1.1,-1],[1.1,1]]){const w=P(cyl(.48,.48,.18,14),FK.wood,px,.48,s*.98);w.rotation.x=Math.PI/2;const h=P(cyl(.12,.12,.22,8),FK.iron,px,.48,s*.99);h.rotation.x=Math.PI/2;const tyr=P(new THREE.TorusGeometry(.47,.04,4,18),FK.iron,px,.48,s*.98)}
   P(box(1.6,.08,.08),FK.iron,2.5,.55,0);P(box(.08,.08,1.2),FK.iron,3.25,.55,0);return t};
 FK.well=(g,x,z)=>{const t=new THREE.Group();t.position.set(x,0,z);g.add(t);const st=new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,3,1),roughness:.95});
   const ring=new THREE.Mesh(new THREE.CylinderGeometry(.95,1.0,.85,18,1,true),st);ring.position.y=.42;ring.material.side=THREE.DoubleSide;t.add(ring);const cap=new THREE.Mesh(new THREE.RingGeometry(.78,1.02,18).rotateX(-Math.PI/2),std(0x7a766c,{roughness:.9}));cap.position.y=.86;t.add(cap);
   const wt=new THREE.Mesh(new THREE.CircleGeometry(.8,18).rotateX(-Math.PI/2),std(0x0e1418,{roughness:.1}));wt.position.y=.45;t.add(wt);
   for(const s of [-1,1]){const p=new THREE.Mesh(box(.14,2.0,.14),FK.post);p.position.set(s*.85,1.4,0);t.add(p)}const ax=new THREE.Mesh(cyl(.07,.07,1.9,8),FK.wood);ax.rotation.z=Math.PI/2;ax.position.y=1.85;t.add(ax);
   for(const s of [-1,1]){const r=new THREE.Mesh(box(1.25,.07,2.1),new THREE.MeshStandardMaterial({map:FK.plankT('#5e4a3a',6),roughness:.85}));r.position.set(s*.45,2.62,0);r.rotation.z=-s*.75;t.add(r)}
   const rope=new THREE.Mesh(cyl(.015,.015,.8,4),std(0xb8a878));rope.position.set(.1,1.45,0);t.add(rope);const bk=new THREE.Mesh(cyl(.18,.14,.3,10),FK.galv);bk.position.set(.1,1.0,0);t.add(bk);return t};
 FK.tank=(g,x,z,r)=>{const t=new THREE.Group();t.position.set(x,0,z);g.add(t);const gt=T(128,32,(c,w,h)=>{c.fillStyle='#8e969c';c.fillRect(0,0,w,h);for(let i=0;i<w;i+=8){c.fillStyle='rgba(0,0,0,.18)';c.fillRect(i,0,2,h);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(i+3,0,2,h)}blotch(c,w,h,8,['rgba(120,100,70,.25)'],4,14)});
   const s=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.75,26,1,true),new THREE.MeshStandardMaterial({map:FK.rep(gt,4,1),roughness:.4,metalness:.5,side:THREE.DoubleSide}));s.position.y=.375;t.add(s);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(r,.04,5,28).rotateX(Math.PI/2),FK.galv);rim.position.y=.75;t.add(rim);const w=new THREE.Mesh(new THREE.CircleGeometry(r-.02,26).rotateX(-Math.PI/2),std(0x22403e,{roughness:.08,metalness:.2}));w.position.y=.6;t.add(w);return t};
 FK.scarecrow=(g,x,z)=>{const t=new THREE.Group();t.position.set(x,0,z);t.rotation.y=rnd(0,6);g.add(t);const P=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);t.add(o);return o};
   P(box(.14,2.6,.14),FK.post,0,1.3,0);P(box(1.9,.12,.12),FK.post,0,2.0,0);P(box(.8,.9,.45),std(0x7a4a6a,{roughness:.9}),0,1.75,0);for(const s of [-1,1])P(box(.7,.3,.32),std(0x7a4a6a,{roughness:.9}),s*.62,1.98,0);
   P(box(.5,.12,.2),std(0x3a5a8a,{roughness:.9}),0,1.28,0);P(new THREE.SphereGeometry(.32,10,8),std(0xb8a070,{roughness:1}),0,2.55,0);P(new THREE.CylinderGeometry(.6,.6,.04,14),std(0x8a6a3a,{roughness:1}),0,2.78,0);P(new THREE.ConeGeometry(.3,.45,10),std(0x8a6a3a,{roughness:1}),0,3.0,0);
   for(let i=0;i<10;i++){const s=P(cyl(.015,.01,.35,3),FK.straw,rnd(-.9,.9),rnd(1.85,2.1),rnd(-.1,.1));s.rotation.z=rnd(-2,2)}return t};
 FK.logs=(g,x,z,ry)=>{const P=[],E=[];for(let l=0;l<3;l++)for(let i=0;i<3-l;i++){const y=.27+l*.47,oz=(i-(2-l)/2)*.55;P.push([new THREE.CylinderGeometry(.27,.27,2.4,9),MX(rnd(-.08,.08),y,oz,0,0,Math.PI/2)]);for(const s of [-1,1])E.push([new THREE.CircleGeometry(.25,9).rotateY(s*Math.PI/2),MX(s*1.205,y,oz)])}
   const m=new THREE.Mesh(mergeG(P),FK.bark);m.position.set(x,0,z);m.rotation.y=ry||0;g.add(m);const e=new THREE.Mesh(mergeG(E),std(0xb8945e,{roughness:.9}));e.position.copy(m.position);e.rotation.y=m.rotation.y;g.add(e);
   const cb=new THREE.Mesh(cyl(.42,.45,.6,10),FK.bark);cb.position.set(x+1.9,.3,z+.5);g.add(cb);const axe=new THREE.Mesh(box(.05,.05,.8),FK.wood);axe.position.set(x+1.9,.75,z+.5);axe.rotation.x=.6;g.add(axe)};
 // reeds clump
 FK.reeds=(P,x,z,n)=>{for(let i=0;i<n;i++){const h=rnd(.7,1.4);P.push([new THREE.ConeGeometry(.035,h,3),MX(x+rnd(-.4,.4),h/2-.05,z+rnd(-.4,.4),rnd(-.2,.2),0,rnd(-.2,.2))])}};
 // a duck that swims along an ellipse (decor, animated)
 FK.duck=(g,cx,cz,rx,rz,sp,ph,y)=>{const d=new THREE.Group();g.add(d);const b=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),std(0x8a6a48,{roughness:.8}));b.scale.set(1,.6,1.5);d.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),std(0x2a6a3a,{roughness:.5}));h.position.set(0,.22,.3);d.add(h);const bk=new THREE.Mesh(box(.1,.05,.14),std(0xd8a020));bk.position.set(0,.2,.46);d.add(bk);
   mapAnim.push(t=>{const a=t*sp+ph;d.position.set(cx+Math.cos(a)*rx,y+Math.sin(t*2+ph)*.02,cz+Math.sin(a)*rz);d.rotation.y=-a+(sp>0?0:Math.PI)});return d};
}
const henWaterTime94={value:0};
function henWater94(opts,flow=false){
 const mat=new THREE.MeshStandardMaterial({...opts,roughness:flow?.27:.30,metalness:.045,envMapIntensity:.65});
 mat.userData.henWater94=true;
 mat.customProgramCacheKey=()=>flow?'henSunWater94-flow':'henSunWater94-pond';
 mat.onBeforeCompile=shader=>{
   shader.uniforms.henWaterTime94=henWaterTime94;shader.uniforms.henWaterNoise94={value:mineralTile()};
   shader.vertexShader='varying vec3 henWaterWorld94;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nhenWaterWorld94=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader='varying vec3 henWaterWorld94; uniform float henWaterTime94; uniform sampler2D henWaterNoise94;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 waterP94=henWaterWorld94.xz;
   float t94=henWaterTime94;
   // One packed noise sample from the existing terrain atlas breaks
   // the repeating wave phase; no new texture is allocated for water.
   vec4 rip94=texture2D(henWaterNoise94,waterP94*.091+vec2(t94*.013,-t94*.009))-.5;
   float wa94=sin(dot(waterP94,vec2(2.6,4.2))+rip94.r*8.0+${flow?'t94*1.8':'t94*1.2'});
   float wb94=sin(dot(waterP94,vec2(-3.7,1.5))+rip94.g*9.0-${flow?'t94*1.1':'t94*.85'});
   vec3 wn94=normalize(vec3(wa94*.17+wb94*.08+rip94.b*.9,1.,wb94*.20-wa94*.10+rip94.a*.9));
   normal=normalize(mat3(viewMatrix)*wn94);
   `);
 };
 return mat
}
// ---- «Ферма»: a farmyard closed by a rail fence; pens with open gates at both ends, a duck pond in the middle splits the yard into lanes, bale walls and machinery give cover ----
const FAX=36,FAZ=28,FPOND={x:0,z:0,rx:5.2,rz:3.5};
// Same car/world scale; move the boundary and both team stations rather than
// stretching models. Gate dimensions remain unchanged (6.3m opening).
const HEN_GATE_X94=FAX-7,HEN_COOP_X94=FAX-2.4,HEN_TARGET_X94=FAX-3.4;
const HEN_BARN_SITES94={farm:[-22,-18],mill:[22,18],vine:[24,-17]};
function henBarnReserve94(map,x,z,r=0){const p=HEN_BARN_SITES94[map];return !!p&&Math.abs(x-p[0])<6+r&&Math.abs(z-p[1])<4.6+r}
const henLaneSegs94=pts=>pts.slice(1).map(([x,z],i)=>[...pts[i],x,z]);
const henBarnLane94=map=>{const [x,z]=HEN_BARN_SITES94[map];return [[x,z-7.5],[x,z+8.5]]};
// The separate barn router's full-car graph uses 8.5 m side and 7 m end
// offsets. Keep its two exterior bypasses and the entrance aprons free of
// both randomized loose props and hand-authored obstacle groups.
const henBarnDetour94=map=>{const [x,z]=HEN_BARN_SITES94[map];return [
 [x-8.5,z-7,x-8.5,z+7],[x+8.5,z-7,x+8.5,z+7],
 [x-8.5,z-7,x+8.5,z-7],[x-8.5,z+7,x+8.5,z+7]]};
function farmEdge(x,z){return Math.min(FAX+3-Math.abs(x),FAZ+3-Math.abs(z),ellD(x,z,FPOND))}
const HENGATE=3.15,VINEGAP=3.10;
const penSegs=(s,X,gx,zH,gH)=>[[X,-zH,gx,-zH],[X,zH,gx,zH],[gx,-zH,gx,-gH],[gx,gH,gx,zH]];
function farmHerdPath(x,z,tx,tz,pad){const a=FPOND.rx+pad,b=FPOND.rz+pad;
  const clear=(x,z,X,Z)=>{x/=a;z/=b;X/=a;Z/=b;const u=X-x,v=Z-z,t=clamp(-(x*u+z*v)/(u*u+v*v||1),0,1);return Math.hypot(x+t*u,z+t*v)>.99};
  if(clear(x,z,tx,tz))return [tx,tz];
  const pts=[[-a-.5,-b-.45],[a+.5,-b-.45],[-a-.5,b+.45],[a+.5,b+.45]];
  let best=null,dist=Infinity;
  for(const [px,pz] of pts){if(Math.hypot(x-px,z-pz)<.85||!clear(x,z,px,pz))continue;for(const [qx,qz] of [[px,pz],...pts]){
    if(!clear(px,pz,qx,qz)||!clear(qx,qz,tx,tz))continue;
    const d=Math.hypot(x-px,z-pz)+Math.hypot(px-qx,pz-qz)+Math.hypot(qx-tx,qz-tz);
    if(d<dist){dist=d;best=[px,pz]}}}
  return best||[tx,tz]}
HENDEF.farm={area:[23,21],
  nav(c,x,z){return farmHerdPath(c.x,c.z,x,z,1.3)},
  hp(h,P){const [x,z]=henHerd(h,P);return farmHerdPath(h.x,h.z,x,z,.6)},
  pens:[-1,1].map(s=>({x:s*(FAX-3.4),z:0,gx:s*HEN_GATE_X94,gz:0,hx:s*(HEN_GATE_X94+1.6),hz:0,s,rect:s<0?[-FAX,-HEN_GATE_X94-.25,-4.65,4.65]:[HEN_GATE_X94+.25,FAX,-4.65,4.65]}))};
const FOBS=[[-11,-8.5,1.15],[12,8.7,1.15],[-14,11,1.15],[14,-11,1.15],[-15.5,13.5,1.2],[15.5,-13.5,1.25],[0,-16,.55]];
const FWALLS=[[-4.6,-11,4.6,-11,.8],[-4.6,11,4.6,11,.8],[-9.2,-16.5,-5.8,-16.5,1.3],[11.4,15.6,15,15.6,1.25],[-1.3,16,1.3,16,.7]];
const FMUD=[[-6,8.8,1.9],[6,-8.8,1.9],[-17,-9,1.4],[17,9,1.4]];
const FARM_LANES=[-1,1].map(s=>[[-27,0],[-18,s*2.7],[-12.6,s*4.4],[-7,s*6.8],[7,s*6.8],[12.6,s*4.4],[18,s*2.7],[27,0]]);
// Two outer service routes bypass the busy pond/yard, with a branch through
// the barn. Paths are painted ground tracks, not additional hard walls.
const FARM_OUTER94=[[[-27,0],[-28,-8],[-31,-12],[-31,-24],[-23,-25],[-8,-24],[9,-24],[25,-23],[29,-13],[27,-5],[27,0]],
[[-27,0],[-27,10],[-24,22],[-10,23],[10,23],[24,22],[27,10],[27,0]],henBarnLane94('farm')];
const FNEWBALES94=[[-21,17],[21,-17],[-5,-20.5],[6,19]];
function henTrackPaint(x,PX,PZ,U,pts,wide,soil,rut){x.save();x.lineCap='round';x.lineJoin='round';
 const R=surfaceSeed('hen-worn-path94:'+pts.map(p=>p.join(',')).join('|')+':'+wide);
 const trace=(o=0)=>{x.beginPath();for(let i=0;i<pts.length;i++){
   const [a,b]=pts[i],pr=pts[Math.max(0,i-1)],nx=pts[Math.min(pts.length-1,i+1)],angle=Math.atan2(nx[1]-pr[1],nx[0]-pr[0]);
   const px=PX(a-Math.sin(angle)*o),pz=PZ(b+Math.cos(angle)*o);if(!i)x.moveTo(px,pz);else x.lineTo(px,pz)
 }x.stroke()};
 // Broad, feathered shoulders and worn central earth; paired continuous ruts.
 x.strokeStyle=soil;for(const [w,a] of [[1.24,.34],[1.04,.46],[.82,.6],[.51,.50]]){x.globalAlpha=a;x.lineWidth=wide*w*U;trace()}
 x.strokeStyle=rut;for(const [w,a] of [[.33,.4],[.16,.63]]){x.lineWidth=U*w;x.globalAlpha=a;trace(-wide*.25);trace(wide*.25)}
 x.globalAlpha=1;
 for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.max(.001,Math.hypot(dx,dz)),nx=-dz/L,nz=dx/L;
   for(let j=0;j<L*7;j++){const t=R(),o=(R()-.5)*wide*.98,px=PX(a[0]+t*dx+nx*o),pz=PZ(a[1]+t*dz+nz*o);
     x.fillStyle=j%3?'rgba(76,60,39,.27)':'rgba(219,192,146,.30)';x.beginPath();x.ellipse(px,pz,(.055+R()*.115)*U,(.035+R()*.05)*U,R()*6.28,0,7);x.fill()
   }
 }
 x.restore()}
{const g=new THREE.Group();scene.add(g);mapGroups.farm=g;g.visible=false;
 const M=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o};
 const IX=42,IZ=34,U=10,PX=v=>(v+IX)*U,PZ=v=>(v+IZ)*U;
 const ao=(x,cx,cz,rx,rz,a)=>{const R=Math.max(rx,rz)*U,gr=x.createRadialGradient(PX(cx),PZ(cz),0,PX(cx),PZ(cz),R);gr.addColorStop(0,`rgba(22,18,10,${a})`);gr.addColorStop(1,'rgba(22,18,10,0)');x.save();x.translate(PX(cx),PZ(cz));x.scale(rx/Math.max(rx,rz),rz/Math.max(rx,rz));x.translate(-PX(cx),-PZ(cz));x.fillStyle=gr;x.fillRect(PX(cx)-R,PZ(cz)-R,R*2,R*2);x.restore()};
 const dirt=(x,cx,cz,r,a,col)=>{const gr=x.createRadialGradient(PX(cx),PZ(cz),0,PX(cx),PZ(cz),r*U);gr.addColorStop(0,`rgba(${col||'120,96,64'},${a})`);gr.addColorStop(.6,`rgba(${col||'120,96,64'},${a*.7})`);gr.addColorStop(1,`rgba(${col||'120,96,64'},0)`);x.fillStyle=gr;x.beginPath();x.arc(PX(cx),PZ(cz),r*U,0,7);x.fill()};
 const groundT=canvasTex(IX*2*U,IZ*2*U,(x,w,h)=>{FK.grassPaint(x,w,h,1.4);
   // trampled yard: worn dirt in the middle and on the routes between the gates round both sides of the pond
   for(let i=0;i<480;i++){const a=rnd(0,6.28),r=Math.sqrt(Math.random());dirt(x,Math.cos(a)*r*23,Math.sin(a)*r*18,rnd(1.2,3.2),rnd(.12,.3))}
   for(const s of [-1,1])for(let t=0;t<=1;t+=.025){const px=-27+54*t,pz=s*(3.3+Math.sin(t*Math.PI)*3.3);dirt(x,px+rnd(-.5,.5),pz+rnd(-.6,.6),rnd(1.4,2.2),.32)}
   for(const s of [-1,1])for(let t=0;t<=1;t+=.04)dirt(x,s*(HEN_GATE_X94-t*5),rnd(-1.5,1.5),rnd(1.6,2.4),.34);
   for(const pts of FARM_LANES)henTrackPaint(x,PX,PZ,U,pts,4.0,'rgba(151,119,76,.42)','rgba(80,61,34,.40)');
   for(const pts of FARM_OUTER94)henTrackPaint(x,PX,PZ,U,pts,3.5,'rgba(144,111,70,.34)','rgba(75,58,33,.32)');
   // wheel ruts of the tractor and the wagon
   x.lineCap='round';for(const [x0,z0,x1,z1,x2,z2] of [[-7.5,-16.5,-3,-14,3,-15],[13,15.6,6,13,-3,15]])for(const o of [-.75,.75]){x.strokeStyle='rgba(60,44,26,.35)';x.lineWidth=.36*U;x.beginPath();x.moveTo(PX(x0),PZ(z0+o));x.quadraticCurveTo(PX(x1),PZ(z1+o),PX(x2),PZ(z2+o));x.stroke()}
   // pens: straw bedding, scattered grain and droppings
   for(const s of [-1,1]){const [a,b,c,d]=HENDEF.farm.pens[s<0?0:1].rect;x.fillStyle='#9e8446';x.fillRect(PX(a),PZ(c),(b-a)*U,(d-c)*U);for(let i=0;i<1400;i++){x.strokeStyle=Math.random()<.5?`rgba(220,196,110,${rnd(.3,.7)})`:`rgba(110,84,36,${rnd(.2,.5)})`;x.lineWidth=1;const px=PX(rnd(a,b)),py=PZ(rnd(c,d)),an=rnd(0,6.3);x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(an)*rnd(3,8),py+Math.sin(an)*rnd(3,8));x.stroke()}
     for(let i=0;i<260;i++){x.fillStyle=`rgba(${Math.random()<.7?'236,206,96':'250,246,230'},.8)`;x.fillRect(PX(s*rnd(HEN_GATE_X94-5,HEN_GATE_X94+.5)),PZ(rnd(-4,4)),1.5,1.5)}}
   // pond: wet dark shore and a muddy beach where the ducks get out
   x.save();x.shadowColor='rgba(30,26,14,.8)';x.shadowBlur=18;x.strokeStyle='rgba(54,46,28,.7)';x.lineWidth=.9*U;x.beginPath();x.ellipse(PX(FPOND.x),PZ(FPOND.z),(FPOND.rx+.25)*U,(FPOND.rz+.25)*U,0,0,7);x.stroke();x.restore();
   dirt(x,FPOND.x+3.6,FPOND.z+2.6,1.6,.5,'82,64,40');
   // mud patches
   for(const [mx,mz,r] of FMUD){for(let i=0;i<7;i++)dirt(x,mx+rnd(-.6,.6),mz+rnd(-.4,.4),r*rnd(.6,.95),.55,'70,52,32');x.fillStyle='rgba(96,70,40,.5)';x.beginPath();x.ellipse(PX(mx),PZ(mz),r*.8*U,r*.55*U,rnd(0,3),0,7);x.fill();
     for(let i=0;i<10;i++){x.strokeStyle='rgba(40,28,16,.35)';x.lineWidth=2;x.beginPath();const a=rnd(0,6.3);x.arc(PX(mx+rnd(-.8,.8)),PZ(mz+rnd(-.5,.5)),rnd(4,10),a,a+1.2);x.stroke()}}
   // contact shadows of everything that stands on the ground
   for(const [ox,oz,r] of FOBS.slice(4))ao(x,ox,oz,r*1.25,r*1.05,.5);for(const [x1,z1,x2,z2,r] of FWALLS.slice(2))ao(x,(x1+x2)/2,(z1+z2)/2,Math.abs(x2-x1)/2+r+.4,r+.7,.5);
   for(const s of [-1,1])ao(x,s*HEN_COOP_X94,0,2,2.4,.55);
   x.save();x.strokeStyle='rgba(24,20,10,.3)';x.lineWidth=.5*U;x.shadowColor='rgba(24,20,10,.6)';x.shadowBlur=10;const segs=[[-FAX,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]];for(const s of [-1,1])segs.push(...penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE));
   for(const [a,b,c,d] of segs){x.beginPath();x.moveTo(PX(a),PZ(b));x.lineTo(PX(c),PZ(d));x.stroke()}x.restore();
   // outside the fence: a dirt road along the south side to the farmhouse and the gate
   for(let t=0;t<=1;t+=.012)dirt(x,-40+80*t,FAZ+3+Math.sin(t*9)*.3,rnd(1.4,1.9),.42)});
 {const sh=new THREE.Shape();sh.moveTo(-IX,IZ);sh.lineTo(IX,IZ);sh.lineTo(IX,-IZ);sh.lineTo(-IX,-IZ);sh.closePath();const p=new THREE.Path();p.absellipse(FPOND.x,-FPOND.z,FPOND.rx,FPOND.rz,0,Math.PI*2,true);sh.holes.push(p);
   const ge=new THREE.ShapeGeometry(sh,48),pa=ge.attributes.position,uv=ge.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,(pa.getX(i)+IX)/(IX*2),(pa.getY(i)+IZ)/(IZ*2));ge.rotateX(-Math.PI/2);
  arenaSurfaces.set('farm',groundT);
   const f=M(ge,new THREE.MeshStandardMaterial({map:groundT,roughness:1}),0,0,0);f.receiveShadow=true}
 {const sh=new THREE.Shape();sh.moveTo(-160,160);sh.lineTo(160,160);sh.lineTo(160,-160);sh.lineTo(-160,-160);sh.closePath();const p=new THREE.Path();p.moveTo(-IX,IZ);p.lineTo(-IX,-IZ);p.lineTo(IX,-IZ);p.lineTo(IX,IZ);p.closePath();sh.holes.push(p);
   const ge=new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2);const t=FK.grassT.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/24,1/24);const f=M(ge,new THREE.MeshStandardMaterial({map:t,roughness:1}),0,-.005,0);f.receiveShadow=true}
 // the pond: muddy bank, dark water, lily pads, reeds, two ducks
 {const bank=new THREE.Mesh(new THREE.CylinderGeometry(1,.82,1,40,1,true),new THREE.MeshStandardMaterial({color:0x4a3a26,roughness:1,side:THREE.BackSide}));bank.scale.set(FPOND.rx,.9,FPOND.rz);bank.position.set(FPOND.x,-.45,FPOND.z);g.add(bank);
   const wm=henWater94({color:0x2b4947});const w=M(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),wm,FPOND.x,-.38,FPOND.z);w.scale.set(FPOND.rx,1,FPOND.rz);
   const lp=[];for(let i=0;i<9;i++){const a=rnd(0,6.3),r=rnd(.45,.85);lp.push([new THREE.CircleGeometry(rnd(.22,.4),10,.3,5.9).rotateX(-Math.PI/2),FK.MX(FPOND.x+Math.cos(a)*FPOND.rx*r,-.36,FPOND.z+Math.sin(a)*FPOND.rz*r,0,rnd(0,6),0)])}M(mergeG(lp),std(0x3e6a2a,{roughness:.6,side:THREE.DoubleSide}),0,0,0);
   const rd=[];for(let i=0;i<11;i++){const a=rnd(0,6.3);if(Math.cos(a)>.5&&Math.sin(a)>.3)continue;FK.reeds(rd,FPOND.x+Math.cos(a)*(FPOND.rx-.15),FPOND.z+Math.sin(a)*(FPOND.rz-.15),ri(6,10))}M(mergeG(rd),std(0x5a6a2a,{roughness:.9}),0,-.3,0);
   FK.duck(g,FPOND.x,FPOND.z,FPOND.rx*.55,FPOND.rz*.5,.35,0,-.33);FK.duck(g,FPOND.x,FPOND.z,FPOND.rx*.45,FPOND.rz*.42,.35,.6,-.33);}
 // perimeter rail fence and the two pens with open gates; team-coloured top rails and coops
 FK.fence(g,[[-FAX,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]],{rails:[.38,.78,1.12],h:1.2});
 const TC=[0x4d7cff,0xff3b5c];
 for(const s of [-1,1]){const t=s<0?0:1,col=TC[t],tm=std(new THREE.Color(col).multiplyScalar(.8).getHex(),{roughness:.6});FK.fence(g,penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE),{rails:[.35,.72,1.0],h:1.05,top:tm,gap:1.6});
   for(const sz of [-1,1])FK.gate(g,s*(HEN_GATE_X94-.18),sz*(HENGATE+.02),s*(HEN_GATE_X94-.18),sz*4.6,tm);
   FK.coop(g,s*HEN_COOP_X94,0,s<0?Math.PI/2:-Math.PI/2,col);
   // feeders and a water dispenser inside the pen
   for(const dz of [-3.2,3.2]){M(box(1.4,.25,.35),FK.wood,s*(FAX-4.5),.2,dz);M(cyl(.2,.25,.5,10),FK.galv,s*(FAX-.8),.25,dz*.9)}}
 // cover and lanes: round bales, bale walls, tractor, hay wagon, well, stock tank, scarecrow, log pile
 FK.tractor(g,-7.5,-16.5,Math.PI);FK.wagon(g,13.2,15.6,0);FK.well(g,-15.5,13.5);FK.tank(g,15.5,-13.5,1.15);FK.scarecrow(g,0,-16);FK.logs(g,0,16,0);
 // ---- around the yard: red barn, silo, farmhouse, wind pump, fields, trees, hills ----
 {const bx=-10,bz=-38,bw=12,bd=9;const red=new THREE.MeshStandardMaterial({map:FK.rep(FK.plankT('#8a3226',12),1,1),roughness:.85}),trim=std(0xcfc8b8,{roughness:.6}),roof=std(0x4a4e54,{roughness:.5,metalness:.35});
   const prof=[[-6,0],[6,0],[6,4.2],[4.9,6.3],[0,7.7],[-4.9,6.3],[-6,4.2]];const sh=new THREE.Shape();sh.moveTo(...prof[0]);for(const p of prof.slice(1))sh.lineTo(...p);sh.closePath();
   const eg=new THREE.ExtrudeGeometry(sh,{depth:bd,bevelEnabled:false});eg.translate(0,0,-bd/2);{const pa=eg.attributes.position,uv=eg.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,(pa.getX(i)+pa.getZ(i))/3,pa.getY(i)/3)}
   const b=M(eg,red,bx,0,bz);b.material.map.repeat.set(1,1);
   for(let i=4;i<prof.length;i++){}
   const rs=[[6,4.2,4.9,6.3],[4.9,6.3,0,7.7]];for(const s of [-1,1])for(const [x1,y1,x2,y2] of rs){const L=Math.hypot(x2-x1,y2-y1),r=M(box(L+.25,.16,bd+.7),roof,bx+s*(x1+x2)/2,(y1+y2)/2+.12,bz);r.rotation.z=s*Math.atan2(y2-y1,x2-x1)+(s<0?0:0);if(s<0)r.rotation.z=-Math.atan2(y2-y1,x2-x1)}
   const fz=bz+bd/2+.02;M(box(4.2,4,.06),std(0x6e2820,{roughness:.8}),bx,2,fz);for(const [w,h,x,y,rz] of [[4.4,.2,0,4.05,0],[.2,4,-2.1,2,0],[.2,4,2.1,2,0],[5.6,.16,0,2,.76],[5.6,.16,0,2,-.76]]){const o=M(box(w,h,.1),trim,bx+x,y,fz+.04);o.rotation.z=rz}
   M(box(1.8,1.5,.06),FK.dark,bx,5.6,fz);for(const [w,h,x,y] of [[2,.14,0,6.4],[2,.14,0,4.8],[.14,1.6,-.95,5.6],[.14,1.6,.95,5.6]])M(box(w,h,.1),trim,bx+x,y,fz+.04);
   M(box(.12,.12,1.2),FK.iron,bx,7.2,fz+.6);
   for(const s of [-1,1])M(box(.16,4.2,.16),trim,bx+s*6,2.1,fz+.02);
   // silo
   const gt=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#8a9096';c.fillRect(0,0,w,h);for(let i=0;i<h;i+=10){c.fillStyle='rgba(0,0,0,.2)';c.fillRect(0,i,w,2);c.fillStyle='rgba(255,255,255,.1)';c.fillRect(0,i+3,w,2)}blotch(c,w,h,10,['rgba(120,90,60,.25)'],6,20)});
   const sl=M(new THREE.CylinderGeometry(2.3,2.3,10.5,28,1,true),new THREE.MeshStandardMaterial({map:FK.rep(gt,5,3),roughness:.45,metalness:.5}),bx+9.5,5.25,bz-.5);
   M(new THREE.SphereGeometry(2.35,28,10,0,Math.PI*2,0,Math.PI/2),std(0x9aa2a8,{roughness:.35,metalness:.6}),bx+9.5,10.5,bz-.5);for(let i=0;i<14;i++)M(box(.5,.05,.05),FK.iron,bx+9.5,.6+i*.7,bz-.5+2.38);for(const s of [-1,1])M(box(.05,10,.05),FK.iron,bx+9.5+s*.25,5.2,bz-.5+2.4);
   for(const [x,z,ry] of [[bx-8,bz+4,0],[bx-8.6,bz+1.6,.4],[bx-8.2,bz+4,0]].slice(0,2))FK.bale(g,x,z,ry);FK.bale(g,bx-8.3,bz+2.8,.2).position.y=1.6}
 {const hx=16,hz=38;const wall=new THREE.MeshStandardMaterial({map:FK.rep(FK.plankT('#bfb49a',14),1,1),roughness:.8}),roof=std(0x6a2a24,{roughness:.7}),trim=std(0xcfc8b8,{roughness:.6}),win=std(0x22303c,{roughness:.1,metalness:.5});
   M(box(10,3.8,7),wall,hx,1.9,hz);const sh=new THREE.Shape();sh.moveTo(-3.6,0);sh.lineTo(3.6,0);sh.lineTo(0,2.6);sh.closePath();const gb=new THREE.ExtrudeGeometry(sh,{depth:9.8,bevelEnabled:false});gb.translate(0,0,-4.9);gb.rotateY(Math.PI/2);M(gb,wall,hx,3.8,hz);
   for(const s of [-1,1]){const r=M(box(10.6,.18,4.7),roof,hx,5.1,hz+s*1.75);r.rotation.x=s*Math.atan2(2.6,3.6)}M(box(.6,2,.6),std(0x7a3a2a,{roughness:.9}),hx+3,6,hz+1);
   for(const dx of [-3.4,-1.2,3.4])for(const y of [1.6]){M(box(1.1,1.2,.06),win,hx+dx,y+.2,hz-3.52);M(box(1.3,.1,.1),trim,hx+dx,y+.85,hz-3.55);M(box(1.3,.1,.1),trim,hx+dx,y-.45,hz-3.55)}
   M(box(1,2,.06),std(0x5a3a2a),hx+1.2,1,hz-3.52);M(box(4.2,.15,1.8),FK.wood,hx+1.2,.4,hz-4.4);for(const dx of [-.8,3.2])M(box(.14,2.6,.14),trim,hx+dx,1.6,hz-5.2);M(box(4.4,.12,2.1),roof,hx+1.2,2.95,hz-4.4).rotation.x=-.18}
 {const wx=44,wz=-10;const P=[];for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])P.push([new THREE.BoxGeometry(.12,10.2,.12),FK.MX(wx+sx*.75,5,wz+sz*.75,sz*.075,0,-sx*.075)]);for(let y=1;y<9.5;y+=1.6)for(const [ax,az,ry] of [[0,-1,0],[0,1,0],[-1,0,Math.PI/2],[1,0,Math.PI/2]]){const k=1-y/10*.9;P.push([new THREE.BoxGeometry(1.5*k+.05,.06,.06),FK.MX(wx+ax*.75*k,y,wz+az*.75*k,0,ry,0)])}
   M(mergeG(P),FK.iron,0,0,0);const hub=new THREE.Group();hub.position.set(wx-.4,10.2,wz);g.add(hub);const fan=new THREE.Group();hub.add(fan);const bl=std(0xb8bcc0,{roughness:.4,metalness:.5,side:THREE.DoubleSide});
   for(let i=0;i<14;i++){const b=new THREE.Mesh(box(.04,1.4,.3),bl);const a=i/14*Math.PI*2;b.position.set(0,Math.cos(a)*1.0,Math.sin(a)*1.0);b.rotation.x=-a;b.rotation.y=.3;fan.add(b)}fan.add(new THREE.Mesh(cyl(.18,.18,.3,10).rotateZ(Math.PI/2),FK.iron));
   const tail=new THREE.Mesh(box(1.8,.05,.05),FK.iron);tail.position.set(1.0,0,0);hub.add(tail);const vane=new THREE.Mesh(box(.04,.8,1.1),std(0xa8302a,{roughness:.6}));vane.position.set(1.9,0,0);hub.add(vane);
   mapAnim.push(t=>{fan.rotation.x=t*2.4;hub.rotation.y=Math.sin(t*.13)*.25});FK.tank(g,wx-3.2,wz+3,1.6)}
 // fields: ploughed rows to the west, wheat to the east
 {const rowT=(soil,crop,wide)=>canvasTex(256,256,(x,w,h)=>{x.fillStyle=soil;x.fillRect(0,0,w,h);texNoise(x,w,h,6000,.12);for(let i=0;i<w;i+=32){x.fillStyle='rgba(0,0,0,.25)';x.fillRect(i,0,6,h);if(crop){for(let y=0;y<h;y+=6){x.fillStyle=crop;x.beginPath();x.arc(i+18+rnd(-2,2),y+rnd(-2,2),wide*rnd(.7,1.1),0,7);x.fill()}}}});
   const fw=FK.rep(rowT('#5e4830','rgba(70,110,40,.85)',6),6,8),fe=FK.rep(rowT('#8a7a48','rgba(196,170,90,.9)',9),6,8);
   M(new THREE.PlaneGeometry(34,56).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:fw,roughness:1}),-IX-19,.01,0).receiveShadow=true;
   M(new THREE.PlaneGeometry(30,56).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:fe,roughness:1}),IX+19,.01,4).receiveShadow=true;
   const hl=std(0x5e7a3a,{roughness:1});for(const [x,z,sx,sy,sz] of [[-90,-80,60,14,40],[20,-110,80,18,40],[100,-40,40,12,60],[90,60,60,16,40],[-40,110,80,14,40],[-110,30,40,16,60]]){const h=M(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),hl,x,-1,z);h.scale.set(sx,sy,sz)}}
 {const avoid=[[-20,-44,4,-31],[6,31,22,44],[40,-15,48,-5],[-74,-29,-42,29],[46,-24,76,32]];let n=0;for(let t=0;t<400&&n<42;t++){const x=rnd(-54,54),z=rnd(-54,54);if(Math.abs(x)<FAX+3.5&&Math.abs(z)<FAZ+3.5)continue;if(Math.abs(z-(FAZ+3))<2.2&&Math.abs(x)<30)continue;if(avoid.some(([a,b,c,d])=>x>a-1&&x<c+1&&z>b-1&&z<d+1))continue;
   FK.tree(g,x,z,rnd(.9,1.35),Math.random()<.25?'pine':null);n++}}
}
function farmStart(S){const W=(x1,z1,x2,z2,r,solid)=>{const w={x1,z1,x2,z2,r:r||.4,g:new THREE.Group(),on:true,solid:solid===0?0:1};S.walls.push(w);return w};
  for(const s of [[-FAX,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]])W(...s,.3);
  for(const s of [-1,1]){for(const q of penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE))W(...q,.2,0);W(s*HEN_COOP_X94,-1.8,s*HEN_COOP_X94,1.8,1.3)}
  for(const [x1,z1,x2,z2,r] of FWALLS.slice(2))W(x1,z1,x2,z2,r,0);
  for(const [x,z,r] of FOBS.slice(4))S.obst.push({x,z,r,on:true});
  S.oil=S.oil||[];for(const [x,z,r] of FMUD)S.oil.push({x,z,r:r*.85,m:new THREE.Object3D()});
  S.haz=S.haz||[];S.haz.push({x:FPOND.x,z:FPOND.z,on:true,d:(px,pz)=>ellD(px,pz,FPOND)});S.hens=HENDEF.farm}
// ---- «Млин біля річки»: a meadow split by a winding river; three bridges are the only way across, a watermill turns on the north bank ----
const MRW=2.5,mrx=z=>2.2*Math.sin(z*.16)+.6*Math.sin(z*.41+1),MILL_SPAN94=MRW+2.4;
const MBR=[{z:-11,w:6.2},{z:1,w:7,stone:1},{z:12.5,w:6.2},{z:23,w:6.2}];
const MSIDE=(x,z)=>x-mrx(z)<0?-1:1;
function millEdge(x,z){const e=Math.min(FAX+3-Math.abs(x),FAZ+3-Math.abs(z));for(const b of MBR)if(Math.abs(z-b.z)<b.w/2&&Math.abs(x-mrx(b.z))<MILL_SPAN94)return e;return Math.min(e,Math.abs(x-mrx(z))-MRW)}
const MOBS=[[-9,-7,1.1],[9,7,1.1],[-14,-2.5,1.0],[14,2.5,1.0],[-11,9,1.15],[11,-9,1.15]];
const MWALLS=[[-16.2,-13.5,-12.4,-13.5,.75],[7.1,18.5,10.9,18.5,.6],[-9,16.6,-5.4,16.6,1.25]];
const MMUD=[[-6,5.5,1.5],[6.5,-5.5,1.5]];
const MHOUSE=[2.9,9.4,-24,-15];  // x0,x1,z0,z1 of the mill house
const MILL_LANES94=[...[-1,1].flatMap(s=>MBR.map(b=>{const x=mrx(b.z),bx=x+s*(MRW+1.5);return [[s*27,0],[s*18,b.z*.52],[bx+s*2.6,b.z],[x,b.z]]})),
[[-27,0],[-29,-11],[-26,-23],[-13,-23]],
[[27,0],[29,-10],[24,-23],[12,-24]],
[[-27,0],[-28,10],[-26,23],[-14,24],[mrx(23)-MRW-1.6,23]],
[[27,0],[31,8],[31,22],[24,25.5],[12,24],[mrx(23)+MRW+1.6,23]],
henBarnLane94('mill')];
const MNEWBALES94=[[-25,19],[25,-18],[-18,-20],[9.5,16]];
function henSolid94(map,x,z,r=0){return map==='mill'&&x>MHOUSE[0]-r&&x<MHOUSE[1]+r&&z>MHOUSE[2]-r&&z<MHOUSE[3]+r}
HENDEF.mill={area:[23,21],pens:HENDEF.farm.pens,
  nav(c,tx,tz){const sc=MSIDE(c.x,c.z);if(sc===MSIDE(tx,tz))return [tx,tz];let b=MBR[0],bd=1e9;for(const q of MBR){const d=Math.abs(c.z-q.z)+Math.abs(tz-q.z);if(d<bd){bd=d;b=q}}
    const bx=mrx(b.z),near=[bx+sc*(MRW+2.6),b.z],far=[bx-sc*(MRW+2.6),b.z];if((Math.abs(c.z-b.z)<b.w/2-.3&&Math.abs(c.x-bx)<MRW+2.8)||Math.hypot(c.x-near[0],c.z-near[1])<1.8)return far;return near},
  hp(h,P){const sh=MSIDE(h.x,h.z);if(sh===P.s)return henHerd(h,P);let b=MBR[0],bd=1e9;for(const q of MBR){const d=Math.abs(h.z-q.z)*1.5+Math.abs(P.gz-q.z);if(d<bd){bd=d;b=q}}
    const bx=mrx(b.z);if(Math.abs(h.z-b.z)>b.w/2-.6||Math.abs(h.x-bx)>MRW+3)return [bx+sh*(MRW+1.2),b.z];return [bx-sh*(MRW+3),b.z]}};
{const g=new THREE.Group();scene.add(g);mapGroups.mill=g;g.visible=false;
 const M=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o};
 const IX=44,IZ=50,U=8,PX=v=>(v+IX)*U,PZ=v=>(v+IZ)*U;
 const ao=(x,cx,cz,rx,rz,a)=>{const R=Math.max(rx,rz)*U,gr=x.createRadialGradient(PX(cx),PZ(cz),0,PX(cx),PZ(cz),R);gr.addColorStop(0,`rgba(22,18,10,${a})`);gr.addColorStop(1,'rgba(22,18,10,0)');x.save();x.translate(PX(cx),PZ(cz));x.scale(rx/Math.max(rx,rz),rz/Math.max(rx,rz));x.translate(-PX(cx),-PZ(cz));x.fillStyle=gr;x.fillRect(PX(cx)-R,PZ(cz)-R,R*2,R*2);x.restore()};
 const dirt=(x,cx,cz,r,a,col)=>{const gr=x.createRadialGradient(PX(cx),PZ(cz),0,PX(cx),PZ(cz),r*U);gr.addColorStop(0,`rgba(${col||'124,100,66'},${a})`);gr.addColorStop(.6,`rgba(${col||'124,100,66'},${a*.7})`);gr.addColorStop(1,`rgba(${col||'124,100,66'},0)`);x.fillStyle=gr;x.beginPath();x.arc(PX(cx),PZ(cz),r*U,0,7);x.fill()};
 const path=(x,pts,r,a)=>{for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0);for(let t=0;t<=L;t+=.45)dirt(x,x0+(x1-x0)*t/L+rnd(-.3,.3),z0+(z1-z0)*t/L+rnd(-.3,.3),r*rnd(.8,1.1),a)}};
 const groundT=canvasTex(IX*2*U,IZ*2*U,(x,w,h)=>{FK.grassPaint(x,w,h,1.2);
   // wildflowers in the meadow
   for(let i=0;i<1800;i++){x.fillStyle=pick(['rgba(250,240,200,.85)','rgba(240,200,60,.85)','rgba(200,120,220,.7)','rgba(250,250,250,.8)']);const px=Math.random()*w,py=Math.random()*h;x.fillRect(px,py,2,2)}
   // tracks: from every gate to every bridge and across; the yard in front of the mill
   for(const pts of MILL_LANES94){path(x,pts,1.7,.25);henTrackPaint(x,PX,PZ,U,pts,3.5,'rgba(145,119,80,.30)','rgba(69,55,34,.28)')}
   for(let i=0;i<60;i++)dirt(x,rnd(3,10),rnd(-15,-10),rnd(1.2,2.4),.25);
   for(const b of MBR)for(const s of [-1,1]){const xx=mrx(b.z);henTrackPaint(x,PX,PZ,U,[[xx+s*(MRW+7),b.z],[xx+s*(MRW+1.35),b.z]],b.stone?4.8:4.15,'rgba(154,133,98,.37)','rgba(68,58,43,.42)')}
   // wet dark banks and a muddy strip along the river
   x.save();x.lineJoin='round';for(const sd of [-1,1]){x.beginPath();for(let z=-IZ;z<=IZ;z+=.5){const px=PX(mrx(z)+sd*(MRW+.15)),pz=PZ(z);z===-IZ?x.moveTo(px,pz):x.lineTo(px,pz)}x.strokeStyle='rgba(74,60,36,.65)';x.lineWidth=1.8*U;x.stroke();x.strokeStyle='rgba(40,34,20,.6)';x.lineWidth=.6*U;x.stroke()}x.restore();
   for(const s of [-1,1]){const [a,b,c,d]=HENDEF.farm.pens[s<0?0:1].rect;x.fillStyle='#9e8446';x.fillRect(PX(a),PZ(c),(b-a)*U,(d-c)*U);for(let i=0;i<1100;i++){x.strokeStyle=Math.random()<.5?`rgba(220,196,110,${rnd(.3,.7)})`:`rgba(110,84,36,${rnd(.2,.5)})`;x.lineWidth=1;const px=PX(rnd(a,b)),py=PZ(rnd(c,d)),an=rnd(0,6.3);x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(an)*rnd(3,7),py+Math.sin(an)*rnd(3,7));x.stroke()}}
   for(const [mx,mz,r] of MMUD){for(let i=0;i<7;i++)dirt(x,mx+rnd(-.6,.6),mz+rnd(-.4,.4),r*rnd(.6,.95),.55,'70,52,32');x.fillStyle='rgba(54,40,24,.55)';x.beginPath();x.ellipse(PX(mx),PZ(mz),r*.8*U,r*.55*U,rnd(0,3),0,7);x.fill()}
   for(const [ox,oz,r] of MOBS.slice(0,4))ao(x,ox,oz,r*1.25,r*1.05,.5);for(const [x1,z1,x2,z2,r] of MWALLS)ao(x,(x1+x2)/2,(z1+z2)/2,Math.abs(x2-x1)/2+r+.4,r+.7,.5);
   for(const s of [-1,1])ao(x,s*HEN_COOP_X94,0,2,2.4,.55);ao(x,(MHOUSE[0]+MHOUSE[1])/2,(MHOUSE[2]+MHOUSE[3])/2,(MHOUSE[1]-MHOUSE[0])/2+1,(MHOUSE[3]-MHOUSE[2])/2+1,.6);
   x.save();x.strokeStyle='rgba(24,20,10,.3)';x.lineWidth=.5*U;x.shadowColor='rgba(24,20,10,.6)';x.shadowBlur=8;for(const [a,b,c,d] of MFENCE()){x.beginPath();x.moveTo(PX(a),PZ(b));x.lineTo(PX(c),PZ(d));x.stroke()}x.restore()});
 // ground: two banks (the river is the gap between them)
 const bank=sd=>{const sh=new THREE.Shape(),pts=[];for(let z=-IZ;z<=IZ+.01;z+=1)pts.push([mrx(z)+sd*MRW,z]);sh.moveTo(sd*IX,IZ);for(const [x,z] of pts)sh.lineTo(x,-z);sh.lineTo(sd*IX,-IZ);sh.closePath();
   const ge=new THREE.ShapeGeometry(sh),pa=ge.attributes.position,uv=ge.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,(pa.getX(i)+IX)/(IX*2),(pa.getY(i)+IZ)/(IZ*2));ge.rotateX(-Math.PI/2);return ge};
  arenaSurfaces.set('mill',groundT);
 const gm=new THREE.MeshStandardMaterial({map:groundT,roughness:1});for(const sd of [-1,1])M(bank(sd),gm,0,0,0).receiveShadow=true;
 {const sh=new THREE.Shape();sh.moveTo(-160,160);sh.lineTo(160,160);sh.lineTo(160,-160);sh.lineTo(-160,-160);sh.closePath();const p=new THREE.Path();p.moveTo(-IX,IZ);p.lineTo(-IX,-IZ);p.lineTo(IX,-IZ);p.lineTo(IX,IZ);p.closePath();sh.holes.push(p);
   const ge=new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2);const t=FK.grassT.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/24,1/24);M(ge,new THREE.MeshStandardMaterial({map:t,roughness:1}),0,-.005,0).receiveShadow=true}
 // river: earth banks sloping down to the water, flowing water with streaks, reeds and stones on the banks
 {const N=Math.round(IZ*2),pos=[],idx=[];for(const sd of [-1,1]){const b0=pos.length/3;for(let i=0;i<=N;i++){const z=-IZ+i*2*IZ/N,x=mrx(z)+sd*MRW;pos.push(x,0,z,x-sd*.55,-.95,z)}for(let i=0;i<N;i++){const a=b0+i*2;sd<0?idx.push(a,a+1,a+2,a+1,a+3,a+2):idx.push(a,a+2,a+1,a+1,a+2,a+3)}}
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bg.setIndex(idx);bg.computeVertexNormals();M(bg,new THREE.MeshStandardMaterial({color:0x4e3e28,roughness:1,side:THREE.DoubleSide}),0,0,0);
   const wt=canvasTex(256,512,(c,w,h)=>{
    const random=surfaceSeed('river'),shade=c.createLinearGradient(0,0,w,0);
    for(const [at,col] of [[0,'#1c3229'],[.16,'#376b58'],[.4,'#255059'],[.72,'#377578'],[1,'#24392c']])shade.addColorStop(at,col);
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    for(let i=0;i<620;i++){
     const x=random()*w,y=random()*h,l=4+random()**3*44;
     c.strokeStyle=i%4?'#a1ebde35':'#0a1c2b47';c.lineWidth=.6+random()*1.7;
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.55,y+random()*6,x+l,y-2);c.stroke()
    }
   });
   wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.repeat.set(1,IZ/8);const sh=new THREE.Shape();sh.moveTo(mrx(-IZ)-MRW+.5,IZ);for(let z=-IZ;z<=IZ;z+=1)sh.lineTo(mrx(z)-MRW+.5,-z);for(let z=IZ;z>=-IZ;z-=1)sh.lineTo(mrx(z)+MRW-.5,-z);sh.closePath();
   const wg=new THREE.ShapeGeometry(sh),pa=wg.attributes.position,uv=wg.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,(pa.getX(i)-mrx(-pa.getY(i))+MRW)/(MRW*2),(pa.getY(i)+IZ)/(IZ*2));wg.rotateX(-Math.PI/2);
   const wm=henWater94({map:wt},true);M(wg,wm,0,-.75,0);mapAnim.push((t,dt)=>{wt.offset.y=-t*.05});
   const rd=[];for(let i=0;i<46;i++){const z=rnd(-IZ+2,IZ-2);if(MBR.some(b=>Math.abs(z-b.z)<b.w/2+1)||(z>-25&&z<-13))continue;const sd=pick([-1,1]);FK.reeds(rd,mrx(z)+sd*(MRW-.1),z,ri(5,9))}M(mergeG(rd),std(0x5a6a2a,{roughness:.9}),0,-.35,0);
   const st=[];for(let i=0;i<30;i++){const z=rnd(-IZ,IZ),sd=pick([-1,1]);st.push([new THREE.IcosahedronGeometry(rnd(.2,.45),0),FK.MX(mrx(z)+sd*(MRW-.3+rnd(0,.5)),-.3,z,rnd(0,3),rnd(0,3),0)])}M(mergeG(st),std(0x7a766e,{roughness:.9}),0,0,0);
   FK.duck(g,mrx(6)-.6,6,.6,2,.3,0,-.72);FK.duck(g,mrx(-5)+.5,-5,.5,1.6,-.25,1,-.72)}
 // bridges: a stone arch in the middle, two plank bridges with rails
 {const stoneM=new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,.35,.35),roughness:.95});
   for(const b of MBR){const bx=mrx(b.z),L=2*MILL_SPAN94;
     if(b.stone){const sh=new THREE.Shape();sh.moveTo(-L/2,.08);sh.lineTo(L/2,.08);sh.lineTo(L/2,-1.3);sh.lineTo(MRW-.1,-1.3);sh.absellipse(0,-1.3,MRW-.1,.95,0,Math.PI,false);sh.lineTo(-L/2,-1.3);sh.closePath();
       const eg=new THREE.ExtrudeGeometry(sh,{depth:b.w,bevelEnabled:false});eg.translate(0,0,-b.w/2);const pa=eg.attributes.position,uv=eg.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,pa.getX(i)+pa.getZ(i),pa.getY(i));M(eg,stoneM,bx,0,b.z);
       const top=M(new THREE.PlaneGeometry(L,b.w).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,L/3,b.w/3),roughness:.9,color:0xc8c0b0}),bx,.085,b.z);top.receiveShadow=true;
       for(const s of [-1,1]){M(box(L+.4,.6,.38),stoneM,bx,.38,b.z+s*(b.w/2+.05));M(box(L+.5,.1,.46),std(0x8a857a,{roughness:.9}),bx,.72,b.z+s*(b.w/2+.05));for(const e of [-1,1])M(box(.6,.9,.6),stoneM,bx+e*(L/2+.1),.45,b.z+s*(b.w/2+.05))}}
     else{const pl=[];for(let x=-L/2;x<L/2;x+=.42)pl.push([box(.38,.12,b.w),FK.MX(x+.21,.04,0,0,rnd(-.015,.015),0)]);const d=M(mergeG(pl),FK.wood,bx,0,b.z);d.receiveShadow=true;
       for(const s of [-1,1])M(box(L+.6,.3,.3),FK.post,bx,-.2,b.z+s*(b.w/2-.25));for(const px of [-MRW-.4,0,MRW+.4])M(box(.3,1.4,.3),FK.post,bx+px,-.75,b.z+(b.w/2-.3))&&M(box(.3,1.4,.3),FK.post,bx+px,-.75,b.z-(b.w/2-.3));
       FK.fence(g,[[bx-L/2,b.z-b.w/2-.05,bx+L/2,b.z-b.w/2-.05],[bx-L/2,b.z+b.w/2+.05,bx+L/2,b.z+b.w/2+.05]],{rails:[.5,.95],h:1.0,gap:1.4})}}}
 // the watermill: stone ground floor, timber upper floor, tiled roof, the wheel turning in the river fed by a wooden flume
 {const [x0,x1,z0,z1]=MHOUSE,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0;const stoneM=new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,2.4,1),roughness:.95}),tim=new THREE.MeshStandardMaterial({map:FK.rep(FK.plankT('#a89878',10),1,1),roughness:.85}),beam=std(0x3e2e20,{roughness:.8}),tile=new THREE.MeshStandardMaterial({map:canvasTex(128,128,(x,W,H)=>{x.fillStyle='#7a3a28';x.fillRect(0,0,W,H);for(let r=0;r<8;r++)for(let i=0;i<8;i++){x.fillStyle=`rgba(${Math.random()<.5?'40,10,0':'200,120,90'},${rnd(.1,.25)})`;x.beginPath();x.arc(i*16+8+(r%2)*8,r*16+12,8,Math.PI,0);x.fill();x.fillStyle='rgba(0,0,0,.25)';x.fillRect(i*16+(r%2)*8,r*16+14,16,2)}}),roughness:.75});
   M(box(w,2.4,d),stoneM,cx,1.2,cz);M(box(w-.1,2.4,d-.1),tim,cx,3.6,cz);M(box(w+.1,.2,d+.1),beam,cx,2.45,cz);for(const [px,pz] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]])M(box(.22,2.5,.22),beam,px,3.65,pz);
   for(const px of [x0+1.6,cx,x1-1.6]){M(box(.12,2.3,.08),beam,px,3.6,z1+.03);M(box(.9,.8,.06),std(0x23303a,{roughness:.15,metalness:.4}),px+.8,3.7,z1+.03)}
   const sh=new THREE.Shape();sh.moveTo(-w/2-.2,0);sh.lineTo(w/2+.2,0);sh.lineTo(0,2.8);sh.closePath();const gb=new THREE.ExtrudeGeometry(sh,{depth:d-.1,bevelEnabled:false});gb.translate(0,0,-(d-.1)/2);const gbm=M(gb,tim,cx,4.8,cz);
   const ra=Math.atan2(2.8,w/2+.2),rl=Math.hypot(2.8,w/2+.2)+.5;for(const s of [-1,1]){const r=M(box(rl,.2,d+.8),tile,cx+s*(w/4+.1),6.25,cz);r.rotation.z=-s*ra}M(box(.3,.3,d+.9),beam,cx,7.65,cz);
   M(box(1.6,2.1,.08),std(0x4a3222,{roughness:.8}),cx+1.2,1.05,z1+.03);M(box(1.9,.2,.2),beam,cx+1.2,2.15,z1+.06);M(box(2.6,.3,1.4),stoneM,cx+1.2,.15,z1+.7);
   // sacks by the door
   const sk=std(0xd8ceb0,{roughness:.95});for(const [px,pz,py,r] of [[cx-1.2,z1+.6,.3,0],[cx-2,z1+.7,.3,.3],[cx-1.6,z1+.6,.82,.1],[x1-.6,z1+.6,.3,.5]]){const s=M(new THREE.SphereGeometry(.42,10,8),sk,px,py,pz);s.scale.set(1,.75,.7);s.rotation.y=r}
   // wheel
   const wx=x0-1.4,wz=cz+1.2,wy=1.0,R=2.4;const wheel=new THREE.Group();wheel.position.set(wx,wy,wz);g.add(wheel);const wd=std(0x4a3a2a,{roughness:.85});
   for(const s of [-1,1]){const rim=new THREE.Mesh(new THREE.TorusGeometry(R,.09,5,28).rotateY(Math.PI/2),wd);rim.position.x=s*.38;wheel.add(rim);for(let i=0;i<8;i++){const sp=new THREE.Mesh(box(.08,R*2,.12),wd);sp.position.x=s*.38;sp.rotation.x=i/8*Math.PI;wheel.add(sp)}}
   for(let i=0;i<16;i++){const a=i/16*Math.PI*2,pd=new THREE.Mesh(box(.9,.08,.5),FK.wood);pd.position.set(0,Math.cos(a)*(R-.15),Math.sin(a)*(R-.15));pd.rotation.x=-a;wheel.add(pd)}
   const ax=new THREE.Mesh(cyl(.16,.16,1.6,10).rotateZ(Math.PI/2),FK.iron);ax.position.x=.5;wheel.add(ax);mapAnim.push(t=>{wheel.rotation.x=-t*1.1;if(mapEffectVisible(g)&&Math.random()<.06)puff(wx+rnd(-.3,.3),-.5,wz+rnd(-1.6,1.6),.5,false)});
   // flume from upstream onto the top of the wheel
   for(let k=0;k<4;k++){const z=wz-R-1-k*3.2;M(box(.18,4.2,.18),FK.post,wx-.5,1.4,z);M(box(.18,4.2,.18),FK.post,wx+.5,1.4,z)}
   const fl=M(box(1.1,.12,12.5),FK.wood,wx,3.45,wz-R-6.2);for(const s of [-1,1])M(box(.08,.5,12.5),FK.wood,wx+s*.52,3.7,wz-R-6.2);const fw=M(box(.9,.05,12.4),new THREE.MeshStandardMaterial({map:wt2(),roughness:.08,metalness:.2}),wx,3.58,wz-R-6.2);
   function wt2(){const t=canvasTex(64,128,(x,W,H)=>{x.fillStyle='#3a6a62';x.fillRect(0,0,W,H);for(let i=0;i<30;i++){x.strokeStyle=`rgba(200,230,225,${rnd(.1,.3)})`;x.beginPath();const px=Math.random()*W,py=Math.random()*H;x.moveTo(px,py);x.lineTo(px+rnd(-2,2),py+rnd(10,30));x.stroke()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,4);mapAnim.push(tt=>{t.offset.y=-tt*.4});return t}}
 // perimeter fence (broken by the river and the mill), pens, cover
 FK.fence(g,MFENCE(),{rails:[.38,.78,1.12],h:1.2});
 const TC=[0x4d7cff,0xff3b5c];
 for(const s of [-1,1]){const t=s<0?0:1,col=TC[t],tm=std(new THREE.Color(col).multiplyScalar(.8).getHex(),{roughness:.6});FK.fence(g,penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE),{rails:[.35,.72,1.0],h:1.05,top:tm,gap:1.6});
   for(const sz of [-1,1])FK.gate(g,s*(HEN_GATE_X94-.18),sz*(HENGATE+.02),s*(HEN_GATE_X94-.18),sz*4.6,tm);FK.coop(g,s*HEN_COOP_X94,0,s<0?Math.PI/2:-Math.PI/2,col);for(const dz of [-3.2,3.2]){M(box(1.4,.25,.35),FK.wood,s*(FAX-4.5),.2,dz);M(cyl(.2,.25,.5,10),FK.galv,s*(FAX-.8),.25,dz*.9)}}
 {const stoneM=new THREE.MeshStandardMaterial({map:FK.stoneT,roughness:.9,color:0xb8b0a0});for(const [x,z] of MOBS.slice(0,2)){M(cyl(1.05,1.05,.34,20),stoneM,x,.17,z);const s2=M(cyl(.95,.95,.3,20),stoneM,x+.15,.5,z-.1);s2.rotation.z=.12;M(cyl(.2,.2,.66,10),FK.dark,x+.1,.4,z)}
   for(const [x,z,r] of MOBS.slice(2,4)){const rk=M(new THREE.DodecahedronGeometry(r*.95,0),std(0x8a857c,{roughness:.9}),x,r*.45,z);rk.scale.set(1.15,.75,1);rk.rotation.set(rnd(0,1),rnd(0,6),0)}}
 {const sk=std(0xd8ceb0,{roughness:.95}),[x1,z1,x2]=MWALLS[0];for(let l=0;l<2;l++)for(let i=0;i<5-l;i++)for(const dz of [-.4,.4]){const s=M(new THREE.SphereGeometry(.45,10,8),sk,x1+.4+i*.8+l*.4,.3+l*.48,z1+dz);s.scale.set(.95,.7,.75);s.rotation.y=rnd(-.3,.3)}
   M(box(x2-x1+.4,.12,1.6),FK.wood,(x1+x2)/2,.06,z1)}
 {const [x1,z1,x2]=MWALLS[1];M(box(x2-x1+.3,.25,.9),FK.wood,(x1+x2)/2,.35,z1);for(let i=0;i<4;i++){const hx=x1+.5+i*.95;M(box(.7,.75,.6),std(0xd8d0b8,{roughness:.7}),hx,.85,z1);M(box(.82,.08,.72),std(0x6a5a48,{roughness:.8}),hx,1.27,z1);M(box(.75,.06,.12),std(0xb8a060),hx,.55,z1+.31)}
   for(const [a,b] of [[x1+.3,1],[x2-.3,1]])for(const s of [-1,1])M(box(.08,.35,.08),FK.post,a,.15,z1+s*.35)}
 FK.wagon(g,-7.2,16.6,0);
 // around: willows along the river, a cottage, an orchard, fields, hills
 {const willow=(x,z,s)=>FK.tree(g,x,z,s,'willow');
   for(const z of [-33,-41,33,40,47])for(const sd of [-1,1])if(Math.random()<.8)willow(mrx(z)+sd*(MRW+2.2),z,rnd(.9,1.2));
   const hx=-22,hz=38;const wall=std(0xc8bea6,{roughness:.8}),roof=std(0x7a3a28,{roughness:.7});M(box(8,3.2,6),wall,hx,1.6,hz);const sh=new THREE.Shape();sh.moveTo(-3.3,0);sh.lineTo(3.3,0);sh.lineTo(0,2.3);sh.closePath();const gb=new THREE.ExtrudeGeometry(sh,{depth:7.8,bevelEnabled:false});gb.translate(0,0,-3.9);gb.rotateY(Math.PI/2);M(gb,wall,hx,3.2,hz);
   for(const s of [-1,1]){const r=M(box(8.6,.18,4.3),roof,hx,4.35,hz+s*1.6);r.rotation.x=s*Math.atan2(2.3,3.3)}M(box(.6,1.8,.6),std(0x7a3a2a),hx-2.5,5.2,hz+1);for(const dx of [-2.4,2.4])M(box(1.1,1.1,.06),std(0x22303c,{roughness:.1,metalness:.5}),hx+dx,1.8,hz-3.02);M(box(1,2,.06),std(0x5a3a2a),hx,1,hz-3.02);
   for(let i=0;i<12;i++){const x=-36+(i%4)*4.5,z=-44+(i/4|0)*4.5;FK.tree(g,x+rnd(-.5,.5),z+rnd(-.5,.5),rnd(.75,.9),'orchard')}
   let n=0;for(let t=0;t<300&&n<26;t++){const x=rnd(-54,54),z=rnd(-54,54);if(Math.abs(x)<FAX+3.5&&Math.abs(z)<FAZ+3.5)continue;if(Math.abs(x-mrx(z))<MRW+4)continue;if(x<-20&&z<-31&&z>-48)continue;if(Math.abs(x-hx)<6&&Math.abs(z-hz)<5)continue;if(x>MHOUSE[0]-1&&x<MHOUSE[1]+2&&z<-12&&z>-38)continue;FK.tree(g,x,z,rnd(.9,1.3),Math.random()<.3?'pine':null);n++}
   const rowT=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#8a7a48';x.fillRect(0,0,w,h);texNoise(x,w,h,6000,.12);for(let i=0;i<w;i+=32){x.fillStyle='rgba(0,0,0,.22)';x.fillRect(i,0,6,h);for(let y=0;y<h;y+=6){x.fillStyle='rgba(196,170,90,.9)';x.beginPath();x.arc(i+18+rnd(-2,2),y+rnd(-2,2),8*rnd(.7,1.1),0,7);x.fill()}}});
   M(new THREE.PlaneGeometry(28,40).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:FK.rep(rowT,5,7),roughness:1}),IX+16,.01,0).receiveShadow=true;
   const hl=std(0x5e7a3a,{roughness:1});for(const [x,z,sx,sy,sz] of [[-90,-80,60,14,40],[20,-110,80,18,40],[100,-40,40,12,60],[90,60,60,16,40],[-40,110,80,14,40],[-110,30,40,16,60]]){const h=M(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),hl,x,-1,z);h.scale.set(sx,sy,sz)}}
}
function MFENCE(){const bN=mrx(-FAZ),bS=mrx(FAZ);return [[-FAX,-FAZ,bN-MRW-.3,-FAZ],[bN+MRW+.3,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,bS+MRW+.3,FAZ],[bS-MRW-.3,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]]}
function millStart(S){const W=(x1,z1,x2,z2,r,solid)=>{const w={x1,z1,x2,z2,r:r||.4,g:new THREE.Group(),on:true,solid:solid===0?0:1};S.walls.push(w);return w};
  for(const s of MFENCE())W(...s,.3);
  for(const s of [-1,1]){for(const q of penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE))W(...q,.2,0);W(s*HEN_COOP_X94,-1.8,s*HEN_COOP_X94,1.8,1.3)}
  for(const [x1,z1,x2,z2,r] of MWALLS)W(x1,z1,x2,z2,r,0);
  {const [x0,x1,z0,z1]=MHOUSE;W(x0,z1,x1,z1,.45);W(x0,z1,x0,z0,.45);W(x1,z1,x1,z0,.45);W(x0,z0,x1,z0,.45)}
  for(const b of MBR){const bx=mrx(b.z),L=MILL_SPAN94;for(const s of [-1,1])W(bx-L,b.z+s*(b.w/2+.05),bx+L,b.z+s*(b.w/2+.05),.22,0)}
  for(const [x,z,r] of MOBS.slice(0,4))S.obst.push({x,z,r,on:true});
  S.oil=S.oil||[];for(const [x,z,r] of MMUD)S.oil.push({x,z,r:r*.85,m:new THREE.Object3D()});
  S.haz=S.haz||[];S.haz.push({x:0,z:0,on:true,d:(px,pz)=>millEdge(px,pz)},{x:(MHOUSE[0]+MHOUSE[1])/2,z:(MHOUSE[2]+MHOUSE[3])/2,on:true,d:(x,z)=>Math.max(MHOUSE[0]-x,x-MHOUSE[1],MHOUSE[2]-z,z-MHOUSE[3])});S.hens=HENDEF.mill}
// ---- «Виноградник»: long trellis rows split the field into corridors with a few gaps; a gravel avenue in the middle leads straight to both gates ----
const VROWS=[-18.5,-11.5,-5.5,5.5,11.5,18.5],VX=13;
const VINE_LANES94=[[[-27,0],[-21,0],[-21,-24],[-11,-24],[11,-24],[21,-24],[21,-6],[27,0]],
[[-27,0],[-21,0],[-21,24],[-11,24],[11,24],[21,24],[27,6],[27,0]],henBarnLane94('vine')];
const vGap=k=>k%2?4.5:8.5;   // every row has two gaps at ±vGap
const VSEGS=(()=>{const out=[];VROWS.forEach((z,k)=>{const g=vGap(k);out.push([-VX,z,-g-VINEGAP,z],[-g+VINEGAP,z,g-VINEGAP,z],[g+VINEGAP,z,VX,z])});return out})();
const VOBS=[[0,0,1.45],[-9.5,0,.8],[9.5,0,.8],[-26,-12,.75],[26,12,.75]];
const VMUD=[[-2,-8.5,1.5],[2,8.5,1.5],[11,-15,1.2],[-11,15,1.2]];
const vBand=z=>VROWS.reduce((n,r)=>n+(z>r?1:0),0);
function vineEdge(x,z){return Math.min(FAX+3-Math.abs(x),FAZ+3-Math.abs(z))}
HENDEF.vine={area:[23,21],pens:HENDEF.farm.pens,
  // cars and hens change corridors only at the row ends or through the gaps
  nav(c,tx,tz){const bc=vBand(c.z),bt=vBand(tz);if(bc===bt)return [tx,tz];const ex=[VX+2.5,-VX-2.5];if(Math.abs(bc-bt)===1){const g=vGap(Math.min(bc,bt));ex.push(g,-g)}
    let best=ex[0],bd=1e9;for(const x of ex){const d=Math.abs(c.x-x)+Math.abs(tx-x);if(d<bd){bd=d;best=x}}
    if(Math.abs(c.x-best)<.65||(Math.abs(best)>VX&&Math.abs(c.x)>VX+2.15))return [best,tz];return [best,c.z]},
  hp(h,P){const bh=vBand(h.z),b0=vBand(0);if(Math.abs(h.x)>=VX+1.0||bh===b0)return henHerd(h,P);const dir=bh<b0?1:-1,k=bh<b0?bh:bh-1,r=VROWS[k],ex=P.s*(VX+1.8);let x=ex,bd=Math.abs(h.x-ex)+Math.abs(ex-P.gx);
    for(const gx of [vGap(k),-vGap(k)]){const d=Math.abs(h.x-gx)+Math.abs(gx-P.gx);if(d<bd){bd=d;x=gx}}if(Math.abs(h.x-x)<1)return [x,r+dir*2.5];return [x,h.z]}};
{const g=new THREE.Group();scene.add(g);mapGroups.vine=g;g.visible=false;
 const M=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o};
 const IX=44,IZ=36,U=9,PX=v=>(v+IX)*U,PZ=v=>(v+IZ)*U;
 const ao=(x,cx,cz,rx,rz,a)=>{const R=Math.max(rx,rz)*U,gr=x.createRadialGradient(PX(cx),PZ(cz),0,PX(cx),PZ(cz),R);gr.addColorStop(0,`rgba(22,18,10,${a})`);gr.addColorStop(1,'rgba(22,18,10,0)');x.save();x.translate(PX(cx),PZ(cz));x.scale(rx/Math.max(rx,rz),rz/Math.max(rx,rz));x.translate(-PX(cx),-PZ(cz));x.fillStyle=gr;x.fillRect(PX(cx)-R,PZ(cz)-R,R*2,R*2);x.restore()};
 const groundT=canvasTex(IX*2*U,IZ*2*U,(x,w,h)=>{FK.grassPaint(x,w,h,1.2);
   // tilled soil under every row, grass between, a gravel avenue, worn tracks at the row ends
   for(const z of VROWS){const gr=x.createLinearGradient(0,PZ(z-2),0,PZ(z+2));gr.addColorStop(0,'rgba(120,92,60,0)');gr.addColorStop(.3,'rgba(120,92,60,.75)');gr.addColorStop(.7,'rgba(120,92,60,.75)');gr.addColorStop(1,'rgba(120,92,60,0)');x.fillStyle=gr;x.fillRect(PX(-VX-1),PZ(z-2),(VX*2+2)*U,4*U);
     for(let i=0;i<500;i++){x.fillStyle=`rgba(${Math.random()<.5?'70,52,32':'170,140,100'},${rnd(.2,.5)})`;x.fillRect(PX(rnd(-VX,VX)),PZ(z+rnd(-1.4,1.4)),2,2)}}
   {x.fillStyle='rgba(176,160,134,.9)';x.fillRect(PX(-HEN_GATE_X94),PZ(-3.4),HEN_GATE_X94*2*U,6.8*U);for(let i=0;i<7000;i++){const v=rnd(-40,40)|0;x.fillStyle=`rgba(${150+v},${140+v},${120+v},.8)`;x.fillRect(PX(rnd(-HEN_GATE_X94,HEN_GATE_X94)),PZ(rnd(-3.6,3.6)),2,2)}for(let i=0;i<900;i++){x.fillStyle=`rgba(${Math.random()<.5?'70,90,40':'150,170,90'},.5)`;x.fillRect(PX(rnd(-HEN_GATE_X94,HEN_GATE_X94)),PZ(rnd(-5.6,5.6)),2,3)}
     const gr=x.createLinearGradient(0,PZ(-4.2),0,PZ(-3.2));gr.addColorStop(0,'rgba(176,160,134,0)');gr.addColorStop(1,'rgba(176,160,134,.9)');x.fillStyle=gr;x.fillRect(PX(-HEN_GATE_X94),PZ(-4.2),HEN_GATE_X94*2*U,U);const g2=x.createLinearGradient(0,PZ(3.2),0,PZ(4.2));g2.addColorStop(0,'rgba(176,160,134,.9)');g2.addColorStop(1,'rgba(176,160,134,0)');x.fillStyle=g2;x.fillRect(PX(-HEN_GATE_X94),PZ(3.2),HEN_GATE_X94*2*U,U)}
   for(const s of [-1,1])for(let z=-25;z<25;z+=.5){const r=x.createRadialGradient(PX(s*17.5),PZ(z),0,PX(s*17.5),PZ(z),1.6*U);r.addColorStop(0,'rgba(124,100,66,.22)');r.addColorStop(1,'rgba(124,100,66,0)');x.fillStyle=r;x.fillRect(PX(s*17.5)-15,PZ(z)-15,30,30)}
   for(const s of [-1,1]){const [a,b,c,d]=HENDEF.farm.pens[s<0?0:1].rect;x.fillStyle='#9e8446';x.fillRect(PX(a),PZ(c),(b-a)*U,(d-c)*U);for(let i=0;i<1100;i++){x.strokeStyle=Math.random()<.5?`rgba(220,196,110,${rnd(.3,.7)})`:`rgba(110,84,36,${rnd(.2,.5)})`;x.lineWidth=1;const px=PX(rnd(a,b)),py=PZ(rnd(c,d)),an=rnd(0,6.3);x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(an)*rnd(3,7),py+Math.sin(an)*rnd(3,7));x.stroke()}}
   for(const [i,z] of VROWS.entries())for(const s of [-1,1]){const x0=s*vGap(i);henTrackPaint(x,PX,PZ,U,[[x0,z-2.7],[x0,z+2.7]],4.0,'rgba(196,169,123,.48)','rgba(83,66,39,.33)')}
   for(const pts of VINE_LANES94)henTrackPaint(x,PX,PZ,U,pts,3.6,'rgba(178,151,108,.35)','rgba(79,57,38,.30)');
   for(const [mx,mz,r] of VMUD){x.fillStyle='rgba(60,44,28,.6)';x.beginPath();x.ellipse(PX(mx),PZ(mz),r*U,r*.6*U,rnd(-.3,.3),0,7);x.fill()}
   for(const [x1,z1,x2,z2] of VSEGS)ao(x,(x1+x2)/2,z1,Math.abs(x2-x1)/2+.6,.9,.45);for(const [ox,oz,r] of VOBS)ao(x,ox,oz,r*1.3,r*1.1,.5);for(const s of [-1,1])ao(x,s*HEN_COOP_X94,0,2,2.4,.55);
   x.save();x.strokeStyle='rgba(24,20,10,.3)';x.lineWidth=.6*U;x.shadowColor='rgba(24,20,10,.6)';x.shadowBlur=8;for(const [a,b,c,d] of [[-FAX,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]]){x.beginPath();x.moveTo(PX(a),PZ(b));x.lineTo(PX(c),PZ(d));x.stroke()}x.restore()});
  arenaSurfaces.set('vine',groundT);
 M(new THREE.PlaneGeometry(IX*2,IZ*2).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:groundT,roughness:1}),0,0,0).receiveShadow=true;
 {const sh=new THREE.Shape();sh.moveTo(-160,160);sh.lineTo(160,160);sh.lineTo(160,-160);sh.lineTo(-160,-160);sh.closePath();const p=new THREE.Path();p.moveTo(-IX,IZ);p.lineTo(-IX,-IZ);p.lineTo(IX,-IZ);p.lineTo(IX,IZ);p.closePath();sh.holes.push(p);
   const ge=new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2);const t=FK.grassT.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/24,1/24);M(ge,new THREE.MeshStandardMaterial({map:t,roughness:1}),0,-.005,0).receiveShadow=true}
 // trellis rows: posts, wires, a leafy hedge with bunches of grapes hanging below
 {const leafT=canvasTex(128,64,(x,w,h)=>{x.fillStyle='#3e5e24';x.fillRect(0,0,w,h);for(let i=0;i<260;i++){x.fillStyle=pick(['rgba(90,130,50,.8)','rgba(50,80,30,.8)','rgba(120,150,60,.7)','rgba(150,140,60,.5)']);x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,rnd(3,7),rnd(2,5),rnd(0,3),0,7);x.fill()}});
   const leaf=new THREE.MeshStandardMaterial({map:FK.rep(leafT,1,1),roughness:.9});const Pp=[],Wp=[],Lp=[],Gp=[];
   for(const [x1,z,x2] of VSEGS){const L=x2-x1;for(let k=0;k<=Math.round(L/2.2);k++){const x=x1+L*k/Math.round(L/2.2);Pp.push([new THREE.BoxGeometry(.12,1.6,.12),FK.MX(x,.8,z,0,0,rnd(-.04,.04))])}
     for(const y of [.55,1.0,1.4])Wp.push([new THREE.CylinderGeometry(.012,.012,L,3),FK.MX((x1+x2)/2,y,z,0,0,Math.PI/2)]);
     for(let x=x1+.3;x<x2-.2;x+=rnd(.42,.6)){const s=rnd(.85,1.2);Lp.push([new THREE.IcosahedronGeometry(.45,0),FK.MX(x,1.1+rnd(-.1,.15),z+rnd(-.1,.1),rnd(0,3),rnd(0,3),0,new THREE.Vector3(s*1.2,s*1.0,s*.85))]);
       if(Math.random()<.55)for(const sd of [-1,1])if(Math.random()<.6)Gp.push([new THREE.ConeGeometry(.12,.26,6),FK.MX(x+rnd(-.2,.2),.62,z+sd*.32,Math.PI,0,0)])}}
   M(mergeG(Pp),FK.post,0,0,0);M(mergeG(Wp),FK.iron,0,0,0);M(mergeG(Lp),leaf,0,0,0);M(mergeG(Gp),std(0x4a2a5a,{roughness:.45}),0,0,0)}
 // low stone wall around the vineyard
 {const st=new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,1,1),roughness:.95});for(const [x1,z1,x2,z2] of [[-FAX,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]]){const L=Math.hypot(x2-x1,z2-z1),m=new THREE.Mesh(box(L+.7,.85,.7),new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,L/2.5,.4),roughness:.95}));m.position.set((x1+x2)/2,.42,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);g.add(m);
   const cap=new THREE.Mesh(box(L+.8,.12,.8),std(0x8a857a,{roughness:.9}));cap.position.set(m.position.x,.9,m.position.z);cap.rotation.y=m.rotation.y;g.add(cap)}}
 // pens and coops
 const TC=[0x4d7cff,0xff3b5c];
 for(const s of [-1,1]){const t=s<0?0:1,col=TC[t],tm=std(new THREE.Color(col).multiplyScalar(.8).getHex(),{roughness:.6});FK.fence(g,penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE),{rails:[.35,.72,1.0],h:1.05,top:tm,gap:1.6});
   for(const sz of [-1,1])FK.gate(g,s*(HEN_GATE_X94-.18),sz*(HENGATE+.02),s*(HEN_GATE_X94-.18),sz*4.6,tm);FK.coop(g,s*HEN_COOP_X94,0,s<0?Math.PI/2:-Math.PI/2,col);for(const dz of [-3.2,3.2]){M(box(1.4,.25,.35),FK.wood,s*(FAX-4.5),.2,dz);M(cyl(.2,.25,.5,10),FK.galv,s*(FAX-.8),.25,dz*.9)}}
 // the avenue: an old wine vat in the middle, barrel stacks, crates of grapes
 {const oak=new THREE.MeshStandardMaterial({map:FK.rep(FK.plankT('#7a5232',14),1,1),roughness:.75}),hoop=FK.iron;
   const v=M(new THREE.CylinderGeometry(1.35,1.45,1.5,24),oak,0,.75,0);for(const y of [.25,.75,1.3])M(new THREE.TorusGeometry(1.42-y*.05,.04,5,28).rotateX(Math.PI/2),hoop,0,y,0);M(new THREE.CircleGeometry(1.28,24).rotateX(-Math.PI/2),std(0x3a1630,{roughness:.2}),0,1.42,0);
   M(box(.12,1.3,.12),FK.post,1.25,1.3,0);M(box(.12,.12,1.6),FK.post,1.25,1.95,0);M(cyl(.05,.05,1.2,6),FK.iron,.6,2.0,0).rotation.z=Math.PI/2;
   const barrel=(x,z,y,rot)=>{const b=M(new THREE.CylinderGeometry(.36,.36,.85,14),oak,x,y||.43,z);if(rot){b.rotation.z=Math.PI/2;b.rotation.y=rot}for(const k of [-.28,.28]){const h=new THREE.Mesh(new THREE.TorusGeometry(.37,.025,4,16).rotateX(Math.PI/2),hoop);h.position.y=k;b.add(h)}};
   for(const [x,z] of VOBS.slice(1,3)){barrel(x-.4,z,.37,.1);barrel(x+.4,z,.37,.1);barrel(x,z,1.0,.1);M(box(1.6,.1,.9),FK.wood,x,.05,z)}
   const crate=new THREE.MeshStandardMaterial({map:FK.plankT('#a88050',5),roughness:.8});for(const [x,z] of VOBS.slice(3,5)){for(const [dx,dz,dy] of [[-.4,-.3,0],[.4,-.3,0],[0,.35,0],[0,0,.5]]){M(box(.75,.45,.55),crate,x+dx,.23+dy,z+dz);M(new THREE.SphereGeometry(.3,8,5,0,6.3,0,1.3),std(0x4a2a5a,{roughness:.5}),x+dx,.4+dy,z+dz).scale.set(1.1,.5,.8)}}}
 // around: hillside rows, cypresses, a stone farmhouse with terracotta roof, a gazebo
 {const rowT=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#7a6a44';x.fillRect(0,0,w,h);texNoise(x,w,h,5000,.1);for(let i=0;i<h;i+=32){x.fillStyle='rgba(60,96,40,.95)';for(let k=0;k<w;k+=6){x.beginPath();x.arc(k+rnd(-2,2),i+16+rnd(-2,2),rnd(5,8),0,7);x.fill()}}});
   for(const [x,z,w,d] of [[-58,0,26,76],[58,0,26,76],[0,-48,86,24],[0,48,86,24]])M(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:FK.rep(rowT,w/8,d/8),roughness:1}),x,.01,z).receiveShadow=true;
   const cy=std(0x2e4a26,{roughness:.9});for(const [x,z] of [[-38,-32],[-34,-32],[-30,-32],[38,32],[34,32],[30,32],[-40,8],[40,-8],[-40,-8],[40,8]]){FK.tree(g,x,z,1,'cypress')}
   const hx=14,hz=-39,wall=new THREE.MeshStandardMaterial({map:FK.rep(FK.stoneT,4,2),roughness:.9}),roof=std(0xb05a38,{roughness:.7});M(box(12,4.5,7),wall,hx,2.25,hz);
   for(const s of [-1,1]){const r=M(box(12.8,.2,4.3),roof,hx,5.3,hz+s*1.7);r.rotation.x=-s*.42}const sh=new THREE.Shape();sh.moveTo(-3.6,0);sh.lineTo(3.6,0);sh.lineTo(0,1.6);sh.closePath();const gb=new THREE.ExtrudeGeometry(sh,{depth:11.8,bevelEnabled:false});gb.translate(0,0,-5.9);gb.rotateY(Math.PI/2);M(gb,wall,hx,4.5,hz);
   for(const dx of [-4,-1.5,1.5,4]){M(box(1,1.3,.06),std(0x22303c,{roughness:.15,metalness:.4}),hx+dx,2.8,hz+3.52);for(const s of [-1,1])M(box(.45,1.35,.06),std(0x2e5a3a,{roughness:.6}),hx+dx+s*.75,2.8,hz+3.55)}M(box(1.4,2.3,.06),std(0x5a3a22),hx,1.15,hz+3.52);
   for(let i=0;i<5;i++){const b=M(new THREE.CylinderGeometry(.36,.36,.85,12),new THREE.MeshStandardMaterial({map:FK.plankT('#7a5232',10),roughness:.75}),hx-5+i*.8,.36,hz+4.3);b.rotation.z=Math.PI/2;b.rotation.y=Math.PI/2}
   {const gx=-16,gz=39,wd=FK.wood;for(const [a,b] of [[-2,-2],[2,-2],[-2,2],[2,2]])M(box(.2,2.6,.2),FK.post,gx+a,1.3,gz+b);const P=[];for(let k=-2;k<=2;k+=.5)P.push([new THREE.BoxGeometry(.1,.1,4.4),FK.MX(gx+k,2.65,gz)]);M(mergeG(P),wd,0,0,0);
     const lv=[];for(let i=0;i<40;i++)lv.push([new THREE.IcosahedronGeometry(.4,0),FK.MX(gx+rnd(-2.2,2.2),2.8+rnd(0,.3),gz+rnd(-2.2,2.2),rnd(0,3),rnd(0,3),0)]);M(mergeG(lv),std(0x4a6e2a,{roughness:.9}),0,0,0);M(box(2,.8,1),wd,gx,.4,gz)}
   const hl=std(0x5e7a3a,{roughness:1});for(const [x,z,sx,sy,sz] of [[-90,-80,60,14,40],[20,-110,80,18,40],[100,-40,40,12,60],[90,60,60,16,40],[-40,110,80,14,40],[-110,30,40,16,60]]){const h=M(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),hl,x,-1,z);h.scale.set(sx,sy,sz)}}
}
function vineStart(S){const W=(x1,z1,x2,z2,r,solid)=>{const w={x1,z1,x2,z2,r:r||.4,g:new THREE.Group(),on:true,solid:solid===0?0:1};S.walls.push(w);return w};
  for(const s of [[-FAX,-FAZ,FAX,-FAZ],[FAX,-FAZ,FAX,FAZ],[FAX,FAZ,-FAX,FAZ],[-FAX,FAZ,-FAX,-FAZ]])W(...s,.4);
  for(const s of [-1,1]){for(const q of penSegs(s,s*FAX,s*HEN_GATE_X94,4.7,HENGATE))W(...q,.2,0);W(s*HEN_COOP_X94,-1.8,s*HEN_COOP_X94,1.8,1.3)}
  for(const [x1,z1,x2,z2] of VSEGS)W(x1,z1,x2,z2,.45,0);
  for(const [x,z,r] of VOBS)S.obst.push({x,z,r,on:true});
  S.oil=S.oil||[];for(const [x,z,r] of VMUD)S.oil.push({x,z,r:r*.85,m:new THREE.Object3D()});S.hens=HENDEF.vine}
// ===== 94: drive-through farm buildings with real openings and camera reveal =====
// Local z is the through-axis. Small props live only in the two side bays so
// the clear 8.0m aisle remains usable by long wheelbases and angled pickups.
const BARN94={
 farm:{x:-22,z:-18,style:'timber',sign:'САРАЙ',sub:'СІНО • ФУРАЖ',profile:[[0,7.15],[4.58,5.94],[6,4.14]]},
 mill:{x:22,z:18,style:'grain',sign:'КОМОРА',sub:'ЗЕРНО • БОРОШНО',profile:[[0,6.42],[6,4.05]]},
 vine:{x:24,z:-17,style:'stone',sign:'ВИНОСХОВИЩЕ',sub:'ВИНОГРАД • ВИТРИМКА',profile:[[0,6.45],[6,4.08]]}
};
const barn94HalfX=6,barn94HalfZ=4.5,barn94Door=4.15,barn94Walls=(()=>{
 const w=[],add=(x1,z1,x2,z2,r)=>w.push({x1,z1,x2,z2,r});
 for(const s of [-1,1]){
  add(s*5.87,-4.42,s*5.87,4.42,.25);
  for(const z of [-4.42,4.42])add(s*(barn94Door+.16),z,s*5.87,z,.19);
  // One continuous side storage bay, not invisible blocks in the aisle.
  add(s*5.04,-2.30,s*5.04,2.30,.72)
 }
 return w
})();
function barn94Random(seed){return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}}
function barn94Siding(kind){
 const stone=kind==='stone',grain=kind==='grain';
 return canvasTex(256,256,(c,w,h)=>{
  const R=barn94Random(stone?947:grain?955:949),base=stone?[147,131,105]:grain?[143,129,106]:[133,57,38],color=(v,alpha=1)=>'rgba('+base.map(k=>Math.round(Math.max(0,Math.min(255,k+v)))).join(',')+','+alpha+')';
  c.fillStyle=color(-10);c.fillRect(0,0,w,h);
  if(stone){
   for(let j=0;j<10;j++)for(let i=-1;i<6;i++){
    const x=i*51+(j%2)*25,y=j*26;
    c.fillStyle=color(-24+48*R());c.fillRect(x+2,y+2,48,23);
    c.fillStyle='rgba(248,215,166,.18)';c.fillRect(x+2,y+2,48,2);
    c.fillStyle='rgba(45,34,25,.23)';c.fillRect(x+2,y+23,48,2)
   }
  }else{
   for(let i=0;i<16;i++){
    const x=i*16;c.fillStyle=color(-15+30*R());c.fillRect(x+1,0,14,h);
    c.fillStyle='rgba(26,13,9,.35)';c.fillRect(x,0,1.3,h);
    c.fillStyle='rgba(255,230,179,.12)';c.fillRect(x+2,0,1,h);
    for(let j=0;j<14;j++){
     const px=x+2+12*R(),y=R()*h;c.strokeStyle=R()<.52?'rgba(26,13,8,.15)':'rgba(255,221,165,.13)';c.lineWidth=.4+R()*.75;
     c.beginPath();c.moveTo(px,y);c.bezierCurveTo(px-1.6,y+12,px+1.5,y+29,px-.8,y+50+38*R());c.stroke()
    }
    for(const y of [5,h/2,h-7]){c.fillStyle='rgba(45,32,20,.48)';c.beginPath();c.arc(x+8,y,1.05,0,7);c.fill()}
   }
  }
  for(let i=0;i<5500;i++){const a=R()*.14;c.fillStyle=R()>.5?'rgba(255,232,193,'+a+')':'rgba(30,22,12,'+a+')';c.fillRect(R()*w,R()*h,.5+R()*2,.5+R()*2)}
  const baseF=c.createLinearGradient(0,0,0,h);baseF.addColorStop(0,'rgba(255,215,161,.06)');baseF.addColorStop(.82,'rgba(64,39,20,0)');baseF.addColorStop(1,'rgba(49,39,25,.32)');c.fillStyle=baseF;c.fillRect(0,0,w,h)
 })
}
function barn94RoofTex(kind){
 return canvasTex(256,256,(c,w,h)=>{
  const R=barn94Random(15194),tile=kind==='stone',zinc=kind==='grain';
  c.fillStyle=tile?'#9b5031':zinc?'#747f83':'#485353';c.fillRect(0,0,w,h);
  if(tile){
   for(let j=0;j<13;j++)for(let i=-1;i<9;i++){
    const x=i*34+(j%2)*17,y=j*21,v=Math.floor(R()*22);
    c.fillStyle='rgb('+(148+v)+','+(69+v)+','+(43+v)+')';c.fillRect(x+1,y+1,32,19);
    const g=c.createLinearGradient(x,y,x+33,y);g.addColorStop(0,'rgba(51,26,15,.35)');g.addColorStop(.31,'rgba(255,199,139,.25)');g.addColorStop(1,'rgba(48,22,11,.17)');c.fillStyle=g;c.fillRect(x+1,y+1,32,19);
    c.fillStyle='rgba(39,20,12,.46)';c.fillRect(x+1,y+19,32,1.6)
   }
  }else{
   for(let i=0;i<24;i++){const x=i*w/24,g=c.createLinearGradient(x,0,x+w/24,0);g.addColorStop(0,'rgba(13,20,22,.30)');g.addColorStop(.27,'rgba(255,238,215,.15)');g.addColorStop(.60,'rgba(255,235,213,.035)');g.addColorStop(1,'rgba(9,13,15,.28)');c.fillStyle=g;c.fillRect(x,0,w/24,h)}
   for(let j=0;j<5;j++){const y=55*j;c.fillStyle='rgba(27,30,30,.19)';c.fillRect(0,y,w,1.5);c.fillStyle='rgba(235,220,192,.09)';c.fillRect(0,y+1.5,w,1)}
  }
  for(let i=0;i<4200;i++){const a=R()*.14;c.fillStyle=R()>.5?'rgba(255,235,207,'+a+')':'rgba(44,37,29,'+a+')';c.fillRect(R()*w,R()*h,1+R()*2,.8+R()*1.5)}
 })
}
function barn94FloorTex(kind){
 return canvasTex(256,256,(c,w,h)=>{
  const R=barn94Random(10194),stone=kind==='stone';c.fillStyle=stone?'#9f9280':kind==='grain'?'#928779':'#a4885d';c.fillRect(0,0,w,h);
  if(stone||kind==='grain')for(let j=0;j<12;j++)for(let i=-1;i<13;i++){
   const x=i*22+(j%2)*11,y=j*23;c.fillStyle='rgba(38,28,21,'+(.025+.12*R())+')';c.fillRect(x+.7,y+1,21,21);
   c.fillStyle='rgba(50,42,32,.16)';c.fillRect(x,y,22,1);c.fillRect(x,y,1,23)
  }
  for(let k=0;k<6;k++){const a=w*(.5+(k%2?1:-1)*.14)+(R()-.5)*8,gr=c.createLinearGradient(a-10,0,a+10,0);gr.addColorStop(0,'rgba(45,33,22,0)');gr.addColorStop(.5,'rgba(55,43,29,.18)');gr.addColorStop(1,'rgba(45,33,22,0)');c.fillStyle=gr;c.fillRect(a-10,0,20,h)}
  for(let i=0;i<8000;i++){const a=R()*.15;c.fillStyle=R()>.5?'rgba(248,224,182,'+a+')':'rgba(32,27,19,'+a+')';c.fillRect(R()*w,R()*h,.4+R()*2,.4+R()*1.3)}
  for(let i=0;i<500;i++){const x=R()<.5?R()*48:w-R()*48,y=h*R();c.strokeStyle=R()<.5?'rgba(221,177,102,.45)':'rgba(63,47,25,.25)';c.beginPath();c.moveTo(x,y);c.lineTo(x+4*R(),y-1+4*R());c.stroke()}
 })
}
function barn94SignTex(b){
 return canvasTex(256,96,(c,w,h)=>{
  c.fillStyle=b.style==='timber'?'#59372a':b.style==='grain'?'#515047':'#64553e';c.fillRect(0,0,w,h);
  c.strokeStyle='#c2a678';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8);
  c.textAlign='center';c.fillStyle='#eee0b9';c.font='bold 34px Arial,sans-serif';c.fillText(b.sign,w/2,40,w-17);
  c.fillStyle='#d5bc8d';c.font='bold 17px Arial,sans-serif';c.fillText(b.sub,w/2,67,w-20);
  const R=barn94Random(92);for(let i=0;i<350;i++){c.fillStyle=R()<.5?'rgba(29,20,14,.14)':'rgba(251,218,170,.10)';c.fillRect(w*R(),h*R(),2*R(),1)}
 })
}
function barn94Build(key,b){
 const mapRoot=mapGroups[key];if(!mapRoot)return;
 const root=new THREE.Group();root.name='hens94:barn:'+key;root.position.set(b.x,0,b.z);root.userData.keep=true;mapRoot.add(root);
 const farm=b.style==='timber',vine=b.style==='stone',eave=b.profile[b.profile.length-1][1],ridge=b.profile[0][1],R=barn94Random(farm?170:vine?344:274);
 // Main materials stay distinct from other scenery. Fade canvases have one
 // instance per material per building so no other map/structure can dim.
 const side=new THREE.MeshStandardMaterial({map:barn94Siding(b.style),roughness:.88,metalness:.015,side:THREE.FrontSide});
 const roof=new THREE.MeshStandardMaterial({map:barn94RoofTex(b.style),roughness:vine?.76:.43,metalness:vine?.035:.32,side:THREE.FrontSide});
 const stone=new THREE.MeshStandardMaterial({map:FK.stoneT,color:0xafa391,roughness:.95});
 const topWood=std(farm?0xe0c8b0:vine?0x896348:0x7d6953,{roughness:.78}),beam=std(farm?0x88664a:0x72583d,{roughness:.86});
 const board=std(farm?0x795133:vine?0x936b47:0x8a6e53,{roughness:.86});
 const metal=std(0x42484a,{metalness:.56,roughness:.5}),galv=std(0x989d95,{metalness:.45,roughness:.47}),dark=std(0x2d281e,{roughness:.9});
 const signMat=new THREE.MeshStandardMaterial({map:barn94SignTex(b),roughness:.88});
 const windowMat=new THREE.MeshStandardMaterial({color:0x3c5355,roughness:.12,metalness:.28,envMapIntensity:.35,transparent:true,opacity:.58,depthWrite:false,side:THREE.DoubleSide});
 const lampMat=new THREE.MeshStandardMaterial({color:0xffe6a1,emissive:0xffbe6b,emissiveIntensity:.7,roughness:.35});
 const floorMat=new THREE.MeshStandardMaterial({map:barn94FloorTex(b.style),roughness:1});
 const straw=FK.straw,sack=std(0xc5af82,{roughness:1,flatShading:false}),sack2=std(0xb9a17c,{roughness:.98,flatShading:false}),fruit=std(0x423045,{roughness:.83});
 const buckets=new Map(),add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,phase='static',cast=true)=>{
  const tag=mat.uuid+'|'+phase+'|'+(+cast);
  if(!buckets.has(tag))buckets.set(tag,{mat,phase,cast,parts:[]});
  buckets.get(tag).parts.push([geo,FK.MX(x,y,z,rx,ry,rz,new THREE.Vector3(sx,sy,sz))])
 };
 const B=(w,h,d,m,x,y,z,rz=0,phase='static',cast=true,ry=0,rx=0)=>add(box(w,h,d),m,x,y,z,rx,ry,rz,1,1,1,phase,cast);
 const C=(r1,r2,h,m,x,y,z,rx=0,ry=0,rz=0,phase='static',n=12)=>add(cyl(r1,r2,h,n),m,x,y,z,rx,ry,rz,1,1,1,phase);
 const ball=cg('barn94sack',()=>new THREE.SphereGeometry(1,10,7));
 function bar2(x1,y1,x2,y2,z,th,depth,m,phase='shell'){const L=Math.hypot(x2-x1,y2-y1);B(L,th,depth,m,(x1+x2)/2,(y1+y2)/2,z,Math.atan2(y2-y1,x2-x1),phase)}
 // Walkable painted/compacted yard slab; no raised collision threshold.
 add(new THREE.PlaneGeometry(11.45,8.88).rotateX(-Math.PI/2),floorMat,0,.026,0,0,0,0,1,1,1,'static',false);
 // Low natural masonry plinth remains even with the upper shell faded.
 for(const s of [-1,1]){
  B(.44,.55,8.86,stone,s*5.84,.275,0);
  for(const z of [-4.42,4.42])B(1.70,.55,.38,stone,s*5.03,.275,z);
  // Side wall has real window voids, not an opaque painted rectangle.
  B(.24,1.32,8.84,side,s*5.84,1.21,0,0,'wall');
  B(.24,eave-2.82,8.84,side,s*5.84,(2.82+eave)/2,0,0,'wall');
  let edge=-4.42;
  for(const cz of [-2.7,0,2.7]){
   const h=.68;B(.24,.95,cz-h-edge,side,s*5.84,2.34,(edge+cz-h)/2,0,'wall');edge=cz+h;
   B(.09,.9,1.31,windowMat,s*5.87,2.34,cz,0,'glass',false);
   for(const z of [cz-h,cz+h])B(.32,1.12,.13,topWood,s*5.82,2.34,z,0,'wall');
   for(const y of [1.84,2.84])B(.32,.13,1.5,topWood,s*5.82,y,cz,0,'wall');
   B(.31,.065,1.37,beam,s*5.82,2.32,cz,0,'wall');B(.31,.95,.07,beam,s*5.82,2.34,cz,0,'wall');
   B(.44,.08,1.48,topWood,s*5.78,1.82,cz,0,'wall');
  }
  B(.24,.95,4.42-edge,side,s*5.84,2.34,(edge+4.42)/2,0,'wall');
  // Vertical posts and trim visually keep the outline, fade high pieces
  // if the camera aims through them; no column is in the driving aisle.
  for(const z of [-4.29,-1.34,1.34,4.29]){
   B(.23,.82,.22,beam,s*5.68,.64,z);B(.23,eave-1.05,.22,beam,s*5.68,(eave+1.05)/2,z,0,'wall')
  }
  B(.25,.23,9.13,beam,s*5.72,eave-.15,0,0,'shell');
  for(const z of [-4.42,4.42]){
   // Door shoulders sit outside +/-4.15. Jamb faces match capsule colliders.
   B(1.64,eave-.55,.26,side,s*5.03,(eave+.55)/2,z,0,'wall');
   B(.24,1.08,.40,topWood,s*4.29,.54,z);
   B(.24,eave-1.08,.40,topWood,s*4.29,(eave+1.08)/2,z,0,'wall');
   // Folded-back door leaves, painted cross brace, hinges and handle.
   B(1.56,2.7,.16,board,s*5.02,1.92,z+Math.sign(z)*.21,0,'wall');
   for(const y of [.64,3.20])B(1.58,.15,.22,topWood,s*5.02,y,z+Math.sign(z)*.23,0,'wall');
   bar2(s*4.30,.75,s*5.74,3.14,z+Math.sign(z)*.24,.12,.19,topWood,'wall');
   bar2(s*4.30,3.14,s*5.74,.75,z+Math.sign(z)*.24,.12,.19,topWood,'wall');
   for(const y of [1.02,2.72])B(.32,.08,.08,metal,s*4.36,y,z+Math.sign(z)*.34,0,'wall')
  }
 }
 for(const z of [-4.42,4.42]){
  // Header and real gable above the portal. The underside is >3.75m.
  B(8.33,.24,.31,topWood,0,eave-.05,z,0,'shell');
  const sh=new THREE.Shape();sh.moveTo(-6,eave);for(const q of b.profile.slice().reverse())sh.lineTo(-q[0],q[1]);for(const q of b.profile.slice(1))sh.lineTo(q[0],q[1]);sh.lineTo(6,eave);sh.closePath();
  const gable=new THREE.ExtrudeGeometry(sh,{depth:.20,bevelEnabled:false});gable.translate(0,0,-.10);
  const p=gable.attributes.position,uv=gable.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+6)/12,(p.getY(i)-eave)/(ridge-eave));add(gable,side,0,0,z,0,0,0,1,1,1,'wall');
  // Loft vent frame centred above the open aisle.
  B(1.44,.78,.08,dark,0,eave+.76,z+Math.sign(z)*.12,0,'wall');
  for(const x of [-.78,.78])B(.10,.86,.10,topWood,x,eave+.76,z+Math.sign(z)*.17,0,'wall');
  for(const y of [eave+.35,eave+1.17])B(1.65,.11,.13,topWood,0,y,z+Math.sign(z)*.16,0,'wall');
  for(let j=0;j<5;j++)B(1.43,.05,.11,beam,0,eave+.43+j*.14,z+Math.sign(z)*.19,0,'wall');
  B(3.35,1.12,.13,signMat,0,eave+.16,z+Math.sign(z)*.23,0,'shell');
  // Small exterior lamps with visible, warm glass. No expensive point light.
  for(const x of [-4.56,4.56]){
   B(.14,.28,.11,metal,x,3.55,z+Math.sign(z)*.32,0,'wall');
   C(.09,.28,.13,metal,x,3.49,z+Math.sign(z)*.48,0,0,0,'wall',10);
   add(ball,lampMat,x,3.37,z+Math.sign(z)*.48,0,0,0,.12,.13,.12,'wall',false)
  }
 }
 // Roof profile, end fascia, seams and ridge. Farm uses gambrel, mill uses
 // weathered sheet iron, the winery tiled roof. Geometry really slopes.
 for(const s of [-1,1])for(let i=0;i<b.profile.length-1;i++){
  const [a,y1]=b.profile[i],[d,y2]=b.profile[i+1],x1=s*a,x2=s*d;
  const L=Math.hypot(x2-x1,y2-y1),angle=Math.atan2(y2-y1,x2-x1),t=(vine?.14:.12);
  B(L+.26,t,9.84,roof,(x1+x2)/2,(y1+y2)/2+.11,0,angle,'shell');
  for(const z of [-4.84,4.84])bar2(x1,y1+.08,x2,y2+.08,z,.19,.17,topWood,'shell');
  // Raised corrugation/tile course ribs add real glints at sunset.
  for(let z=-4.5;z<=4.51;z+=vine?.76:.83)B(L+.20,.06,.025,roof,(x1+x2)/2,(y1+y2)/2+.2,z,angle,'shell');
  for(const z of [-3.35,0,3.35])bar2(x1,y1-.16,x2,y2-.16,z,.17,.22,beam,'shell');
 }
 B(.20,.20,9.91,roof,0,ridge+.13,0,0,'shell');
 for(const z of [-3.35,0,3.35]){
  B(11.37,.17,.17,beam,0,eave-.12,z,0,'shell');
  for(const s of [-1,1])bar2(s*3.75,eave-.12,0,ridge-.29,z,.13,.15,beam,'shell')
 }
 // Side bays: continuous shelves/pallet plinths that precisely account for
 // collision capsules, all decoration stays outside the central drive lane.
 for(const s of [-1,1]){
  B(1.42,.23,4.60,board,s*5.04,.115,0);
  for(const z of [-2.24,2.24])C(.70,.70,.23,board,s*5.04,.115,z,0,0,0,'static',12);
  for(const z of [-2.16,-.72,.72,2.16]){
   B(.08,.13,1.28,beam,s*4.35,.20,z,0,'static',true,Math.PI/2)
  }
  // Side-only upper shelf and timber struts.
  B(1.10,.10,3.54,board,s*5.22,2.19,0);
  for(const z of [-1.56,1.56]){
   B(.12,2.05,.12,beam,s*4.73,1.14,z);
   B(.12,2.05,.12,beam,s*5.68,1.14,z);
   bar2(s*4.76,1.71,s*5.70,2.17,z,.08,.09,beam,'static')
  }
 }
 if(farm){
  for(const [x,z] of [[-5.04,-1.63],[-5.04,-.22],[-5.04,1.20],[5.04,-1.60]]){
   for(let i=0;i<(z<.1?2:1);i++){
    B(1.05,.60,1.20,straw,x,.53+i*.60,z,0,'static');
    for(const dz of [-.34,.34]){
     B(1.07,.02,.028,beam,x,.839+i*.60,z+dz);
     B(.022,.60,.028,beam,x-.537,.53+i*.60,z+dz)
    }
   }
  }
  // Feed buckets, compact wooden trough, rake and pitchfork hung on the wall.
  for(const z of [-.22,.42]){C(.26,.20,.32,galv,5.05,.40,z);C(.22,.22,.025,dark,5.05,.57,z)}
  B(1.05,.42,1.24,board,5.04,.44,1.63);B(.88,.02,1.10,straw,5.04,.661,1.63);
  for(const z of [-1.05,.10,.95]){
   C(.045,.045,1.83,beam,5.54,1.48,z,.12,0,-.13,'wall',7);
   B(.35,.05,.09,metal,5.47,2.4,z,0,'wall')
  }
 }else if(!vine){
  // Grain sacks with loosely tied tops, stacked flour bins and milling drive.
  for(const [s,z] of [[-1,-1.65],[-1,-.35],[-1,.94],[1,-1.62],[1,-.36]]){
   const x=s*5.04;
   for(let i=0;i<2;i++){
    add(ball,i?sack2:sack,x,.49+i*.48,z,0,aRand94(R),0,.46,.39,.55,'static');
    C(.075,.07,.07,beam,x,.84+i*.48,z,0,0,0,'static',7)
   }
  }
  B(1.22,1.0,1.24,board,5.04,.73,1.52);B(1.24,.12,1.26,metal,5.04,1.27,1.52);
  C(.49,.49,.30,stone,5.02,1.48,1.52,0,0,0,'static',18);
  C(.10,.10,.82,metal,5.02,1.94,1.52);
  for(const d of [-1,1])B(.88,.07,.10,galv,5.02,2.32,1.52,0,'static',true,d*Math.PI/4)
 }else{
  // Wooden wine barrels with round hoops and staves; grape crates on pallets.
  for(const x of [-5.04,5.04])for(const z of [-1.65,-.42,.84]){
   C(.45,.47,.86,board,x,.66,z,0,0,0,'static',16);
   C(.46,.46,.04,metal,x,.34,z);C(.46,.46,.04,metal,x,.98,z);
   C(.40,.40,.025,dark,x,1.10,z);
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4;B(.014,.82,.027,beam,x+Math.sin(a)*.458,.68,z+Math.cos(a)*.458,0,'static',true,a)
   }
  }
  for(const s of [-1,1]){
   B(1.18,.38,1.14,board,s*5.04,.41,1.98);
   for(let j=0;j<8;j++){const dx=(R()-.5)*.8,dz=(R()-.5)*.7;add(ball,fruit,s*5.04+dx,.65,1.98+dz,0,R(),0,.13,.11,.13,'static')}
  }
 }
 // Work lighting hung off the aisle (no central hanging obstruction).
 for(const [x,z] of [[-3.80,-2.25],[3.80,2.25]]){
  C(.024,.024,.72,metal,x,3.77,z,0,0,0,'shell',6);
  C(.12,.34,.19,metal,x,3.36,z,0,0,0,'shell',14);
  add(ball,lampMat,x,3.24,z,0,0,0,.16,.12,.16,'shell',false)
 }
 // Merge by material/phase rather than dozens of small meshes. Only the
 // dynamic shell uses transparent material, no baked shadow ever includes it.
 b.parts=[];b.fade=1;b.root=root;
 for(const {mat,phase,cast,parts} of buckets.values()){
  const m=phase==='static'?mat:mat.clone();const o=new THREE.Mesh(mergeG(parts),m);
  o.name='hens94:'+key+':'+phase;o.userData.keep=true;o.receiveShadow=true;o.castShadow=cast;
  if(phase==='static')o.layers.set(5);
  else{
   const base=phase==='glass'?.58:1;
   m.transparent=true;m.opacity=base;m.depthWrite=phase!=='glass';
   o.layers.set(0);o.renderOrder=phase==='glass'?3:phase==='wall'?4:5;
   b.parts.push({mesh:o,mat:m,base,mn:phase==='glass'?.045:phase==='wall'?.14:.11,shadow:cast&&phase!=='glass'})
  }
  root.add(o)
 }
}
function aRand94(R){return (R()-.5)*.46}
// Axis-aligned capsule segments have conservative expanded boxes for navigation.
// Current contact can be escaped on the same side; crossing a wall is rejected.
function barn94ClearLocal(x,z,tx,tz,pad){
 for(const w of barn94Walls){
  const r=w.r+pad,a=Math.min(w.x1,w.x2)-r,b=Math.max(w.x1,w.x2)+r,c=Math.min(w.z1,w.z2)-r,d=Math.max(w.z1,w.z2)+r;
  let lo=0,hi=1;
  for(const [p,v,L,H] of [[x,tx-x,a,b],[z,tz-z,c,d]]){
   if(Math.abs(v)<1e-8){if(p<L||p>H){lo=2;break}continue}
   const t1=(L-p)/v,t2=(H-p)/v;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)break
  }
  if(lo>hi)continue;
  if(x>=a&&x<=b&&z>=c&&z<=d){
   const vertical=w.x1===w.x2,line=vertical?w.x1:w.z1,from=(vertical?x:z)-line,to=(vertical?tx:tz)-line;
   if(from*to>=0&&Math.abs(to)>Math.abs(from)+.1&&!(tx>=a&&tx<=b&&tz>=c&&tz<=d))continue
  }
  return false
 }
 return true
}
const barn94Graphs={};
function barn94Graph(pad){
 const key=String(pad);if(barn94Graphs[key])return barn94Graphs[key];
 const side=6+pad+.85,ends=4.5+pad+.85;
 const q=[[-side,-ends],[side,-ends],[-side,ends],[side,ends],[0,-ends],[0,ends],[0,0]];
 const edges=q.map((a,i)=>q.map((b,j)=>i!==j&&barn94ClearLocal(a[0],a[1],b[0],b[1],pad)?Math.hypot(a[0]-b[0],a[1]-b[1]):Infinity));
 return barn94Graphs[key]={q,edges}
}
function barn94Route(b,x,z,tx,tz,pad){
 const X=x-b.x,Z=z-b.z,A=tx-b.x,D=tz-b.z;
 if(Math.max(X,A)<-8||Math.min(X,A)>8||Math.max(Z,D)<-7||Math.min(Z,D)>7)return [tx,tz];
 if(barn94ClearLocal(X,Z,A,D,pad))return [tx,tz];
 // Static adjacency is cached once per clearance class. Only start/goal
 // visibility and the tiny graph's distances are evaluated for moving bots.
 const {q,edges}=barn94Graph(pad);
 const n=q.length,d=Array(n).fill(Infinity),first=Array(n).fill(-1),used=Array(n).fill(false),fit=(a,z)=>barn94ClearLocal(a[0],a[1],z[0],z[1],pad);
 for(let i=0;i<n;i++){const gap=Math.hypot(X-q[i][0],Z-q[i][1]);if(gap>.35&&fit([X,Z],q[i])){d[i]=gap;first[i]=i}}
 let best=-1,score=Infinity,near=-1,nearScore=Infinity;
 for(let j=0;j<n;j++){
  let i=-1,mi=Infinity;for(let k=0;k<n;k++)if(!used[k]&&d[k]<mi){mi=d[k];i=k}if(i<0)break;used[i]=true;
  const arrive=Math.hypot(A-q[i][0],D-q[i][1]);
  if(fit(q[i],[A,D])&&mi+arrive<score){score=mi+arrive;best=first[i]}
  if(mi+arrive*2<nearScore){nearScore=mi+arrive*2;near=first[i]}
  for(let k=0;k<n;k++)if(!used[k]&&Number.isFinite(edges[i][k])){
   const next=mi+edges[i][k];if(next<d[k]){d[k]=next;first[k]=first[i]}
  }
 }
 const i=best>=0?best:near;if(i<0)return [tx,tz];
 return [b.x+q[i][0],b.z+q[i][1]]
}
function barn94Start(S){
 const b=BARN94[S.map];if(!b||!S.hens)return;
 S.barn94=b;
 for(const w of barn94Walls)S.walls.push({x1:b.x+w.x1,z1:b.z+w.z1,x2:b.x+w.x2,z2:b.z+w.z2,r:w.r,g:new THREE.Group(),on:true,solid:1,fixture:true,barn94:true});
 // Layer on top of each map's established pond/bridge/vineyard routing.
 const old=S.hens;S.hens={...old,
  nav(c,tx,tz){const q=old.nav?old.nav(c,tx,tz):[tx,tz];return barn94Route(b,c.x,c.z,q[0],q[1],1.65)},
  hp(h,P){const q=old.hp?old.hp(h,P):henHerd(h,P);return barn94Route(b,h.x,h.z,q[0],q[1],.43)}
 };
}
function barn94HerdTarget(S,h,x,z){return S.barn94?barn94Route(S.barn94,h.x,h.z,x,z,.43):[x,z]}
let barn94Prev=null,barn94At=0;
function barn94Apply(b,opacity){
 opacity=clamp(opacity,0,1);if(b.fade===opacity)return;
 b.fade=opacity;
 for(const q of b.parts){
  const alpha=q.mn+(q.base-q.mn)*opacity;q.mat.opacity=alpha;
  q.mat.depthWrite=opacity>.985&&q.base===1;
  q.mesh.castShadow=q.shadow&&opacity>.96
 }
}
function barn94FogDistance(b,x,z){
 return Math.max(Math.abs(x-b.x)-6.1,Math.abs(z-b.z)-4.62,0)
}
function barn94View(){
 const b=G&&BARN94[G.map]&&mapGroups[G.map]?.visible?BARN94[G.map]:null,t=performance.now(),dt=Math.max(.012,Math.min(.10,(t-barn94At)/1000));
 if(barn94Prev!==b){if(barn94Prev)barn94Apply(barn94Prev,1);barn94Prev=b;barn94At=t}
 if(!b)return;
 // Use the actually visible replay subjects rather than their final-world
 // positions. During live play the roof reveals the player's whole approach.
 const targets=[];
 if(RP.play){const p=RP.play.b;for(const i of [p.vi,p.ki]){const c=G.cars[i];if(c?.g.visible)targets.push([c.g.position.x,c.g.position.y,c.g.position.z])}}
 else if(G.ghost&&(!G.player.alive||G.player.falling))targets.push([G.ghost.x,.6,G.ghost.z]);
 else if(G.player){const c=G.player;targets.push([c.x,c.y||0,c.z]);if(c.alive)targets.push([c.x+(c.vx||0)*.20,c.y||0,c.z+(c.vz||0)*.20])}
 let d=99;
 for(const [x,y,z] of targets){
  d=Math.min(d,barn94FogDistance(b,x,z));
  // Account for parallax at roof and eave heights, so the camera never
  // looks through an opaque overhang at a car just outside either portal.
  for(const H of [2.4,4.2,6.0]){const u=(H-y-.45)/(cam.position.y-y-.45);if(u>0&&u<1)d=Math.min(d,1.2+3.2*barn94FogDistance(b,x+(cam.position.x-x)*u,z+(cam.position.z-z)*u))}
 }
 const k=clamp((d-1.8)/4.3,0,1),target=k*k*(3-2*k);
 // Approach clears quickly. Exit fades back slower, with no threshold
 // flicker; exactly opaque well clear, transparent before reaching doors.
 let a=b.fade+(target-b.fade)*(1-Math.exp(-dt*(target<b.fade?16:6)));
 if(Math.abs(a-target)<.006)a=target;
 if(RP.play&&target<a)a=Math.min(a,target+.08);
 barn94Apply(b,a);barn94At=t
}
for(const [key,b] of Object.entries(BARN94))barn94Build(key,b);

// ================= KITCHEN: a real kitchen room. L-shaped worktop along the window wall and the side wall, island in the middle, gaps = floor =================
const KR=[[-32,28,-24,-12],[16,28,-24,20],[-13,13,-9,9]];  // back worktop, side worktop, island [x0,x1,z0,z1]
const sinkLocal={x:-8,z:-18,hw:5,hd:3.6};
const KS=Object.fromEntries(Object.entries(sinkLocal).map(([k,v])=>[k,v*KITCHEN_SCALE]));   // sink under the window (real size: 1 unit = 5 cm, toy cars are ~12 cm)
function kitEdge(x,z,ng){x/=KITCHEN_SCALE;z/=KITCHEN_SCALE;const KS=sinkLocal;let e=-1e9;for(const [a,b,c,d] of KR)e=Math.max(e,Math.min(x-a,b-x,z-c,d-z));if(ng===true)e=Math.max(e,Math.min(x+13,13-x,z+24,9-z),Math.min(x+13,28-x,z+9,9-z));const s=Math.max(Math.abs(x-KS.x)-KS.hw,Math.abs(z-KS.z)-KS.hd),fr=Math.max(Math.abs(x+26)-6,Math.abs(z+18)-6);return KITCHEN_SCALE*Math.min(e,s,fr)}
{const g=new THREE.Group();scene.add(g);mapGroups.kitchen=g;g.visible=false;g.scale.set(KITCHEN_SCALE,1,KITCHEN_SCALE);const KS=sinkLocal;
 const STV={x:22,z:8};const FY=-18;  // floor level: worktop 90 cm
 const marble=canvasTex(512,512,(x,w,h)=>{x.fillStyle='#e6e2da';x.fillRect(0,0,w,h);blotch(x,w,h,24,['rgba(190,185,180,.3)','rgba(255,255,255,.4)'],30,110);
   for(let i=0;i<20;i++){let px=Math.random()*w,py=Math.random()*h;x.strokeStyle=`rgba(${120+Math.random()*40|0},${118+Math.random()*30|0},${112+Math.random()*30|0},${.15+Math.random()*.25})`;x.lineWidth=1+Math.random()*2;x.beginPath();x.moveTo(px,py);
     for(let k=0;k<12;k++){px+=rnd(-10,36);py+=rnd(-20,20);x.lineTo(px,py)}x.stroke()}texNoise(x,w,h,16000,.04)});marble.wrapS=marble.wrapT=THREE.RepeatWrapping;
  arenaSurfaces.set('kitchen',marble);
 const mM=new THREE.MeshStandardMaterial({map:marble,roughness:.35,metalness:.05});
 const white=std(0xf4f1ea,{roughness:.6}),steel=std(0xc8ccd4,{metalness:.7,roughness:.3}),dark=std(0x2a2a30,{roughness:.5}),front=std(0x6fa8bc,{roughness:.55}),door=std(0x7fb8cc,{roughness:.5});
 // worktops (top surface with the sink hole), cabinet bodies down to the floor, door fronts on open sides
 const topOf=(x0,x1,z0,z1,hole)=>{const sh=new THREE.Shape();sh.moveTo(x0,-z1);sh.lineTo(x1,-z1);sh.lineTo(x1,-z0);sh.lineTo(x0,-z0);sh.closePath();
   if(hole){const a=KS.x-KS.hw,b=KS.x+KS.hw,c=-(KS.z+KS.hd),d=-(KS.z-KS.hd),ho=new THREE.Path();ho.moveTo(a,c);ho.lineTo(a,d);ho.lineTo(b,d);ho.lineTo(b,c);ho.closePath();sh.holes.push(ho)}
   const ge=new THREE.ShapeGeometry(sh),pa=ge.attributes.position,uv=ge.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,pa.getX(i)/16,pa.getY(i)/16);ge.rotateX(-Math.PI/2);
   const m=new THREE.Mesh(ge,mM);m.position.y=.001;m.receiveShadow=true;g.add(m)};
 topOf(-32,28,-24,-12,1);topOf(16,28,-12,20);topOf(-13,13,-9,9);
 const slab=(x0,x1,z0,z1,y0,y1,mat)=>{const m=new THREE.Mesh(box(x1-x0,y1-y0,z1-z0),mat);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);g.add(m);return m};
 // worktop thickness (around the sink opening) and cabinets
 slab(-32.2,KS.x-KS.hw,-24,-11.8,-.8,0,white);slab(KS.x+KS.hw,28.2,-24,-11.8,-.8,0,white);slab(KS.x-KS.hw,KS.x+KS.hw,-24,KS.z-KS.hd,-.8,0,white);slab(KS.x-KS.hw,KS.x+KS.hw,KS.z+KS.hd,-11.8,-.8,0,white);
 slab(15.8,28.2,-11.8,20.2,-.8,0,white);slab(-13.2,13.2,-9.2,9.2,-.8,0,white);
 slab(-32,28,-24,-12.6,FY,-.8,front);slab(16.6,28,-12.6,19.6,FY,-.8,front);slab(-12.4,12.4,-8.4,8.4,FY,-.8,front);
 const doors=(x0,x1,z,nz,y0,y1)=>{const n=Math.max(1,Math.round((x1-x0)/4.2)),w=(x1-x0)/n;for(let i=0;i<n;i++){const cx=x0+w*(i+.5);const d=new THREE.Mesh(box(w-.3,y1-y0,.2),door);
   if(nz){d.position.set(cx,(y0+y1)/2,z);}g.add(d);const hd=new THREE.Mesh(box(1.4,.18,.25),steel);hd.position.set(cx,y1-1,z+.15*Math.sign(z||1));g.add(hd);if(nz)hd.position.z=z+.15}};
 // drawer/door fronts: back worktop front face (z=-10.6), island all faces, side worktop front face (x=13.6)
 for(let i=0;i<9;i++){const cx=-20+i*4.8+2.4;if(cx>16)break;const d=new THREE.Mesh(box(4.4,15.4,.2),door);d.position.set(cx,-9.6,-12.45);g.add(d);const hd=new THREE.Mesh(box(1.4,.18,.25),steel);hd.position.set(cx,-2.6,-12.25);g.add(hd)}
 slab(-20,28,-23.6,-12.9,FY,FY+1.2,dark);
 for(let i=0;i<7;i++){const cz=-10+i*4.4+2.2;if(Math.abs(cz-STV.z)<5)continue;const d=new THREE.Mesh(box(.2,15.4,4),door);d.position.set(16.45,-9.6,cz);g.add(d);const hd=new THREE.Mesh(box(.25,.18,1.4),steel);hd.position.set(16.25,-2.6,cz);g.add(hd)}
 for(const sz of [-1,1])for(let i=0;i<5;i++){const cx=-9.6+i*4.8;const d=new THREE.Mesh(box(4.4,15.4,.2),door);d.position.set(cx,-9.6,sz*8.55);g.add(d)}
 for(const sx of [-1,1])for(let i=0;i<4;i++){const d=new THREE.Mesh(box(.2,15.4,3.8),door);d.position.set(sx*12.55,-9.6,-6+i*4);g.add(d)}
 // bar stools around the island
 for(const [x,z] of [[-7,12],[-2,12],[3,12],[8,12]]){const s=new THREE.Group();s.position.set(x,FY,z);g.add(s);const leg=new THREE.Mesh(cyl(.35,.6,14,10),steel);leg.position.y=7;s.add(leg);const seat=new THREE.Mesh(cyl(1.6,1.5,.9,18),std(0xe0503c));seat.position.y=14.4;s.add(seat);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(1.1,.12,6,18),steel);ring.rotation.x=Math.PI/2;ring.position.y=5;s.add(ring)}
 // floor
 const fl=canvasTex(512,512,(x,w,h)=>{for(let r=0;r<8;r++)for(let c=0;c<8;c++){x.fillStyle=(r+c)%2?'#e8dccb':'#8a6a5e';x.fillRect(c*64,r*64,64,64)}texNoise(x,w,h,8000,.06)});fl.wrapS=fl.wrapT=THREE.RepeatWrapping;fl.repeat.set(10,10);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshStandardMaterial({map:fl,roughness:.6}));floor.rotation.x=-Math.PI/2;floor.position.y=FY;g.add(floor);
 const rug=new THREE.Mesh(new THREE.PlaneGeometry(30,20),new THREE.MeshStandardMaterial({map:canvasTex(256,160,(x,w,h)=>{x.fillStyle='#c84a3a';x.fillRect(0,0,w,h);x.strokeStyle='#ffd8a0';x.lineWidth=8;x.strokeRect(12,12,w-24,h-24);x.lineWidth=3;x.strokeRect(26,26,w-52,h-52)}),roughness:1}));
 rug.rotation.x=-Math.PI/2;rug.position.set(-2,FY+.05,4);g.add(rug);
 // walls: tiled backsplash, plaster above, window over the sink, side wall with the cooker hood
 const tl=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#8a9096';x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=-1;c<5;c++){const ox=r%2?32:0;x.fillStyle='#f2f6f6';x.fillRect(c*64+ox+2,r*32+2,60,28);x.fillStyle='rgba(255,255,255,.6)';x.fillRect(c*64+ox+4,r*32+4,56,4)}});
 tl.wrapS=tl.wrapT=THREE.RepeatWrapping;
 // Bake the repeat/offset into each unique plane's UVs instead of uploading
 // five copies of the same tile image. The PBR material and texels are unchanged.
 const tileM102=new THREE.MeshStandardMaterial({map:tl,roughness:.35});
 const tilePlane102=(w,h,rx,ry,ox=0)=>{const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*rx+ox,uv.getY(i)*ry);return new THREE.Mesh(geo,tileM102)};
 const plaster=std(0xf0e2c8,{roughness:.95});
 // window wall has a real opening (x KS.x±6.5, y 2.5..11.5): the yard behind it is real geometry, not a picture
 const WX0=KS.x-6.5,WX1=KS.x+6.5,WY0=2.5,WY1=11.5;
 slab(-45,WX0,-25,-24,FY,40,plaster);slab(WX1,45,-25,-24,FY,40,plaster);slab(WX0,WX1,-25,-24,FY,WY0,plaster);slab(WX0,WX1,-25,-24,WY1,40,plaster);slab(28,29,-45,45,FY,40,plaster);
 {for(const [x0,x1,y0,y1] of [[-32,WX0,0,9],[WX1,28,0,9],[WX0,WX1,0,WY0]]){
   const b=tilePlane102(x1-x0,y1-y0,17*(x1-x0)/60,2.5*(y1-y0)/9,17*(x0+32)/60);b.position.set((x0+x1)/2,(y0+y1)/2,-23.95);g.add(b)}}
 // window reveal (the wall thickness inside the opening)
 for(const [w,h,x,y] of [[13,.1,0,-4.5],[13,.1,0,4.5],[.1,9,-6.5,0],[.1,9,6.5,0]]){const b=new THREE.Mesh(box(w||.1,h||.1,1.1),plaster);b.position.set(KS.x+x,7+y,-24.5);g.add(b)}
 const bs2=tilePlane102(44,9,12,2.5);bs2.rotation.y=-Math.PI/2;bs2.position.set(27.95,4.5,-2);g.add(bs2);
 // window: real glass with a faint reflection, the yard outside (lawn, fence, tree, shed, swing, flowers), sill with a plant
 const glass=new THREE.Mesh(new THREE.PlaneGeometry(13,9),new THREE.MeshStandardMaterial({color:0xdff2ff,transparent:true,opacity:.14,roughness:.05,metalness:.3,depthWrite:false}));glass.position.set(KS.x,7,-24.6);g.add(glass);
 const glint=new THREE.Mesh(new THREE.PlaneGeometry(2.2,12),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.12,depthWrite:false}));glint.rotation.z=-.6;glint.position.set(KS.x-2,7,-24.58);g.add(glint);
 {const y=new THREE.Group();g.add(y);const GY=-14;  // yard ground: house sits a bit higher than the lawn
   const gr=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#5aa646';x.fillRect(0,0,w,h);blotch(x,w,h,30,['rgba(40,110,40,.35)','rgba(140,200,90,.35)'],10,40);texNoise(x,w,h,9000,.08)});gr.wrapS=gr.wrapT=THREE.RepeatWrapping;gr.repeat.set(8,5);
   const lawn=new THREE.Mesh(new THREE.PlaneGeometry(120,70),new THREE.MeshStandardMaterial({map:gr,roughness:1}));lawn.rotation.x=-Math.PI/2;lawn.position.set(KS.x,GY,-60);y.add(lawn);
   // stone path from the back door, flower beds along the house
   const stone=std(0xc9c1b2,{roughness:.9});for(let i=0;i<7;i++){const p=new THREE.Mesh(cyl(1.6,1.6,.2,9),stone);p.position.set(KS.x+4+Math.sin(i*.9)*2,GY+.1,-29-i*4.2);p.scale.z=.75;y.add(p)}
   const soil=std(0x5a3a26,{roughness:1});const bed=new THREE.Mesh(box(26,.6,3),soil);bed.position.set(KS.x-6,GY+.3,-27);y.add(bed);
   for(let i=0;i<22;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(.55,0),std(pick([0xff5a7a,0xffd23f,0xffffff,0xb27cff,0xff8a3a]),{flatShading:true}));f.position.set(KS.x-18+i*1.1+rnd(-.3,.3),GY+1.2+rnd(0,.6),-27+rnd(-1,1));y.add(f)}
   // wooden fence at the back and sides
   const wood=std(0xb07a4a,{roughness:.85}),woodD=std(0x8a5a34,{roughness:.9});
   for(let x=-50;x<=36;x+=2.2){const pk=new THREE.Mesh(box(1.8,9,.4),wood);pk.position.set(x,GY+4.5,-78);y.add(pk)}
   for(const h of [2.5,7]){const r=new THREE.Mesh(box(88,.8,.5),woodD);r.position.set(-7,GY+h,-77.6);y.add(r)}
   for(const sx of [-50,36])for(let z=-30;z>=-78;z-=2.2){const pk=new THREE.Mesh(box(.4,9,1.8),wood);pk.position.set(sx,GY+4.5,z);y.add(pk)}
   // big tree with a swing
   const trunk=std(0x6a4a30,{roughness:1}),leaf=std(0x3e8a3e,{flatShading:true,roughness:.9}),leaf2=std(0x5aa84a,{flatShading:true,roughness:.9});
   const tx=-22,tz=-56;const tr=new THREE.Mesh(cyl(1.4,2,22,8),trunk);tr.position.set(tx,GY+11,tz);y.add(tr);
   const br=new THREE.Mesh(cyl(.7,.9,14,6),trunk);br.rotation.z=Math.PI/2.3;br.position.set(tx+6,GY+17,tz);y.add(br);
   for(let i=0;i<9;i++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(5,7.5),1),i%2?leaf:leaf2);c.position.set(tx+rnd(-8,10),GY+22+rnd(-2,5),tz+rnd(-6,6));y.add(c)}
   const rope=std(0xe8d8b0);for(const dz of [-1.6,1.6]){const r=new THREE.Mesh(cyl(.08,.08,11,4),rope);r.position.set(tx+9,GY+11.5,tz+dz);y.add(r)}const seat=new THREE.Mesh(box(2,.3,4),woodD);seat.position.set(tx+9,GY+6,tz);y.add(seat);
   // garden shed, small bushes, a bench, clothesline
   const shed=new THREE.Group();shed.position.set(20,GY,-66);y.add(shed);const sw=new THREE.Mesh(box(14,10,10),std(0xd86a4a,{roughness:.8}));sw.position.y=5;shed.add(sw);
   const roof=new THREE.Mesh(new THREE.CylinderGeometry(.01,8.6,4.5,4,1),std(0x4a4a58,{roughness:.7}));roof.rotation.y=Math.PI/4;roof.scale.set(1.25,1,.9);roof.position.y=12.2;shed.add(roof);
   const sd=new THREE.Mesh(box(3.4,6.5,.3),std(0xf4efe2));sd.position.set(-2,3.25,5.1);shed.add(sd);const swn=new THREE.Mesh(box(3,2.4,.3),std(0x9fd0ff,{roughness:.1}));swn.position.set(3.4,6,5.1);shed.add(swn);
   for(const [bx,bz,r] of [[-40,-40,3],[-36,-70,4],[4,-72,3.5],[30,-40,3],[-6,-44,2.2]]){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),i2(bx)?leaf:leaf2);b.position.set(bx,GY+r*.7,bz);b.scale.y=.75;y.add(b)}
   function i2(v){return v%2===0}
   const bench=new THREE.Group();bench.position.set(-2,GY,-48);bench.rotation.y=.3;y.add(bench);const bs3=new THREE.Mesh(box(8,.4,2.4),wood);bs3.position.y=2.4;bench.add(bs3);const bb=new THREE.Mesh(box(8,2.4,.3),wood);bb.position.set(0,4,-1.1);bench.add(bb);for(const lx of [-3.4,3.4]){const l=new THREE.Mesh(box(.4,2.4,2),dark);l.position.set(lx,1.2,0);bench.add(l)}
   for(const px of [-44,-28]){const pl=new THREE.Mesh(cyl(.25,.25,12,5),steel);pl.position.set(px,GY+6,-36);y.add(pl)}const ln=new THREE.Mesh(cyl(.05,.05,16,3),rope);ln.rotation.z=Math.PI/2;ln.position.set(-36,GY+11.6,-36);y.add(ln);
   for(let i=0;i<5;i++){const cl=new THREE.Mesh(box(2,2.6,.1),std(pick([0xffffff,0x6fa8ff,0xff7a9a,0xffd23f]),{side:THREE.DoubleSide}));cl.position.set(-42+i*3,GY+10.2,-36);y.add(cl)}
   // neighbour houses and the sky behind the fence
   for(const [hx,hw,hh,col] of [[-36,22,26,0xe8d6b8],[-6,18,22,0xc8dce8],[22,24,30,0xf0c8b0]]){const hs=new THREE.Mesh(box(hw,hh,10),std(col,{roughness:.9}));hs.position.set(hx,GY+hh/2,-92);y.add(hs);
     const rf=new THREE.Mesh(new THREE.CylinderGeometry(.01,hw*.75,9,4,1),std(0x9a4a3a));rf.rotation.y=Math.PI/4;rf.scale.set(1,1,.5);rf.position.set(hx,GY+hh+4.5,-92);y.add(rf);
     for(let wx=-1;wx<=1;wx+=2)for(const wy of [.35,.7]){const w=new THREE.Mesh(new THREE.PlaneGeometry(3.4,4),std(0x8ac4ee,{roughness:.1}));w.position.set(hx+wx*hw*.25,GY+hh*wy,-86.9);y.add(w)}}
   const sk=canvasTex(256,256,(x,w,h)=>{const q=x.createLinearGradient(0,0,0,h);q.addColorStop(0,'#4ea8f4');q.addColorStop(1,'#d6f0ff');x.fillStyle=q;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<6;i++){x.beginPath();x.ellipse(rnd(0,w),rnd(20,h*.6),rnd(20,40),rnd(6,12),0,0,7);x.fill()}});
   const skyP=new THREE.Mesh(new THREE.PlaneGeometry(300,160),new THREE.MeshBasicMaterial({map:sk,fog:false}));skyP.position.set(KS.x,GY+60,-130);y.add(skyP);
 }
 const wf=std(0xffffff,{roughness:.5});for(const [w,h,x,y] of [[14,.6,0,4.5],[14,.6,0,-4.5],[.6,9.6,-6.8,0],[.6,9.6,6.8,0],[.35,9,0,0],[13,.35,0,0]]){const b=new THREE.Mesh(box(w,h,.6),wf);b.position.set(KS.x+x,7+y,-24.3);g.add(b)}
 const sill=new THREE.Mesh(box(15,.4,1.6),wf);sill.position.set(KS.x,2.4,-23.2);g.add(sill);
 const pot=new THREE.Mesh(cyl(.7,.5,1.2,12),std(0xc8643c));pot.position.set(KS.x+4.5,3.2,-23.2);g.add(pot);for(let i=0;i<5;i++){const l=new THREE.Mesh(new THREE.IcosahedronGeometry(.55,0),std(0x4aa84a,{flatShading:true}));l.position.set(KS.x+4.5+rnd(-.5,.5),4.2+rnd(0,.8),-23.2+rnd(-.3,.3));g.add(l)}
 const lightIn=new THREE.Sprite(glowMat(0xfff4d8));lightIn.scale.set(14,9,1);lightIn.position.set(KS.x,7,-23.2);lightIn.material.opacity=.12;g.add(lightIn);
 // upper cabinets either side of the window, open shelf with plates
 for(const x of [6,12,-18]){const uc=new THREE.Mesh(box(5.6,7,2.2),door);uc.position.set(x,17,-22.8);g.add(uc);const h=new THREE.Mesh(box(.18,1.4,.25),steel);h.position.set(x+(x<0?2:-2),14.3,-21.6);g.add(h)}
 for(const z of [-18,-12,-2,18]){const uc=new THREE.Mesh(box(2.2,7,5.6),door);uc.position.set(26.8,19,z);g.add(uc)}
 // cooker hood over the stove
 const hood=new THREE.Mesh(new THREE.CylinderGeometry(2.2,5,3,4,1),steel);hood.rotation.y=Math.PI/4;hood.position.set(26,20,STV.z);hood.scale.set(.7,1,1);g.add(hood);
 const ch=new THREE.Mesh(box(3,12,3.4),steel);ch.position.set(27,28,STV.z);g.add(ch);
 const hl=new THREE.Sprite(GLOW.lamp);hl.scale.setScalar(3.4);hl.position.set(25,18.4,STV.z);g.add(hl);
 // oven door under the stove, knobs on the worktop edge
 const ov=new THREE.Mesh(box(.3,12,9.6),std(0x1a1a20,{metalness:.4,roughness:.2}));ov.position.set(16.5,-8.5,STV.z);g.add(ov);const ovw=new THREE.Mesh(box(.32,6,7),std(0x3a2a20,{emissive:0xff7a20,emissiveIntensity:.25,roughness:.1}));ovw.position.set(16.48,-9,STV.z);g.add(ovw);
 const ovh=new THREE.Mesh(cyl(.2,.2,8,8),steel);ovh.rotation.x=Math.PI/2;ovh.position.set(16.1,-2.4,STV.z);g.add(ovh);
 for(let i=0;i<4;i++){const k=new THREE.Mesh(cyl(.35,.35,.4,12),dark);k.rotation.z=Math.PI/2;k.position.set(16.3,-.45,STV.z-3.6+i*2.4);g.add(k)}
 // fridge at the end of the worktop run, doors facing the room (+z), with magnets and a drawing
 const FRX=-26,FRZ=-18,frM=std(0xe8eaee,{metalness:.3,roughness:.3});
 const fr=new THREE.Mesh(box(12,36,12,.4),frM);fr.position.set(FRX,FY+18,FRZ);g.add(fr);
 const gap=new THREE.Mesh(box(11.8,.15,.1),std(0x9a9ea6));gap.position.set(FRX,1,-11.98);g.add(gap);
 for(const [y,h] of [[8,10],[-5,8]]){const hd=new THREE.Mesh(box(.45,h,.55),steel);hd.position.set(FRX+4.8,y,-11.7);g.add(hd)}
 const disp=new THREE.Mesh(box(2.2,3,.1),std(0x2a2c32,{roughness:.2}));disp.position.set(FRX-2.5,10,-11.98);g.add(disp);const dl=new THREE.Mesh(box(1.4,.3,.12),std(0x3ad0ff,{emissive:0x3ad0ff,emissiveIntensity:.8}));dl.position.set(FRX-2.5,10.8,-11.95);g.add(dl);
 const mag=[0xff3b5c,0xffd23f,0x4d7cff,0x34d399];for(let i=0;i<6;i++){const m=new THREE.Mesh(box(.9,.9,.15),std(mag[i%4]));m.position.set(FRX+rnd(-4.5,3.5),rnd(-12,14),-11.92);g.add(m)}
 const draw=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.6),new THREE.MeshBasicMaterial({map:canvasTex(128,96,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.strokeStyle='#ff3b5c';x.lineWidth=4;x.strokeRect(20,40,50,30);x.strokeStyle='#4d7cff';x.beginPath();x.arc(30,74,8,0,7);x.arc(62,74,8,0,7);x.stroke();x.fillStyle='#ffd23f';x.beginPath();x.arc(104,20,12,0,7);x.fill()})}));
 draw.position.set(FRX-1,4.5,-11.9);g.add(draw);
 // wall clock and a hanging towel on the oven handle
 const clk=new THREE.Mesh(cyl(2,2,.3,24),std(0xffffff));clk.rotation.x=Math.PI/2;clk.position.set(18,20,-24);g.add(clk);const cr=new THREE.Mesh(new THREE.TorusGeometry(2,.2,6,24),std(0xd84a3a));cr.position.set(18,20,-23.8);g.add(cr);
 const hand=new THREE.Mesh(box(.15,1.6,.1),dark);hand.position.set(18,20.6,-23.7);g.add(hand);const hand2=new THREE.Mesh(box(1.1,.15,.1),dark);hand2.position.set(18.5,20,-23.7);g.add(hand2);
 mapAnim.push(t=>{hand.rotation.z=-t*.3;hand.position.set(18+Math.sin(t*.3)*.7,20+Math.cos(t*.3)*.7,-23.7)});
 const towel=new THREE.Mesh(box(.15,4,2.6),std(0x4d7cff,{roughness:1}));towel.position.set(16,-4,STV.z+2);g.add(towel);
 // sink: steel bowl, water that moves, running tap
 const basin=new THREE.Group();basin.position.set(KS.x,0,KS.z);g.add(basin);
 for(const [w,d,x,z] of [[KS.hw*2,.2,0,-KS.hd],[KS.hw*2,.2,0,KS.hd],[.2,KS.hd*2,-KS.hw,0],[.2,KS.hd*2,KS.hw,0]]){const m=new THREE.Mesh(box(w+.2,5,d+.2),steel);m.position.set(x,-2.5,z);basin.add(m)}
 for(const [w,d,x,z] of [[KS.hw*2+.9,.45,0,-KS.hd-.22],[KS.hw*2+.9,.45,0,KS.hd+.22],[.45,KS.hd*2,-KS.hw-.22,0],[.45,KS.hd*2,KS.hw+.22,0]]){const m=new THREE.Mesh(box(w,.08,d),steel);m.position.set(x,.03,z);basin.add(m)}
 const wm=waterMat('river');wm.uniforms?0:0;const wat=new THREE.Mesh(new THREE.PlaneGeometry(KS.hw*2,KS.hd*2),wm);wat.rotation.x=-Math.PI/2;wat.position.y=-1.6;basin.add(wat);
 const bot=new THREE.Mesh(box(KS.hw*2,.1,KS.hd*2),steel);bot.position.y=-5;basin.add(bot);
 const stream=new THREE.Mesh(cyl(.22,.28,5.6,10,1,true),new THREE.MeshBasicMaterial({color:0xbfe8ff,transparent:true,opacity:.6}));stream.position.set(0,1.2,-KS.hd+.8);basin.add(stream);
 const splash=new THREE.Mesh(new THREE.RingGeometry(.2,.6,16),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6}));splash.rotation.x=-Math.PI/2;splash.position.set(0,-1.55,-KS.hd+.8);basin.add(splash);
 mapAnim.push(t=>{wm.userData.u.uT.value=t*.3;splash.scale.setScalar(1+Math.sin(t*9)*.25);stream.material.opacity=.45+Math.sin(t*17)*.1});
 // gas hob: black glass, cast-iron grates (cars drive over them)
 const hob=new THREE.Mesh(box(11,.06,11),std(0x111116,{metalness:.3,roughness:.15}));hob.position.set(STV.x,.03,STV.z);g.add(hob);
 const gr=std(0x22222a,{roughness:.6});for(const k of [-1,0,1]){const b1=new THREE.Mesh(box(10.4,.16,.2),gr);b1.position.set(STV.x,.12,STV.z+k*5);g.add(b1);const b2=new THREE.Mesh(box(.2,.16,10.4),gr);b2.position.set(STV.x+k*5,.12,STV.z);g.add(b2)}
 // spice rack and knife strip on the backsplash
 const rack=new THREE.Mesh(box(6,.3,1),std(0x9a6a3a));rack.position.set(5,5,-23.4);g.add(rack);for(let i=0;i<5;i++){const j=new THREE.Mesh(cyl(.35,.35,1.1,10),std([0xd84a3a,0xffd23f,0x7ad04a,0xff8a3d,0xb36bff][i]));j.position.set(2.6+i*1.2,5.7,-23.3);g.add(j)}
 const ks=new THREE.Mesh(box(6,.5,.2),dark);ks.position.set(20,6,-23.8);g.add(ks);for(let i=0;i<4;i++){const kn=new THREE.Mesh(box(.5,2.6,.08),steel);kn.position.set(18+i*1.3,4.9,-23.6);g.add(kn);const hh=new THREE.Mesh(box(.5,1.1,.2),dark);hh.position.set(18+i*1.3,6.6,-23.6);g.add(hh)}
}
// cover pieces on the worktops
function kitObst(g,t,na){g.scale.setScalar({ts:2.8,kt:2.3,jr:2,fb:2,pm:1.8,fc:2.2,mw:2.3,kb:2.8,pt:2.2,pan:2.3}[t]||1);const steel=cg('kSteel',()=>std(0xc8ccd4,{metalness:.75,roughness:.25})),dk=cg('kDk',()=>std(0x2a2a30,{roughness:.5}));
  if(t==='ts'){const b=new THREE.Mesh(box(2,1.5,1.3,.25),cg('kRed',()=>std(0xe0303c,{roughness:.35})));b.position.y=.75;b.castShadow=true;g.add(b);
    for(const x of [-.45,.45]){const sl=new THREE.Mesh(box(.3,.05,1),dk);sl.position.set(x,1.51,0);g.add(sl);const br=new THREE.Mesh(box(.26,.5,.9),cg('kBread',()=>std(0xd89a50,{roughness:.9})));br.position.set(x,1.55,0);g.add(br)}
    const lv=new THREE.Mesh(box(.3,.15,.12),steel);lv.position.set(1.05,1,0);g.add(lv)}
  else if(t==='kt'){const b=new THREE.Mesh(cyl(.6,.8,1.3,18),steel);b.position.y=.65;b.castShadow=true;g.add(b);const lid=new THREE.Mesh(new THREE.SphereGeometry(.6,16,8,0,Math.PI*2,0,Math.PI/2),steel);lid.position.y=1.3;g.add(lid);
    const kn=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),dk);kn.position.y=1.9;g.add(kn);const h=new THREE.Mesh(new THREE.TorusGeometry(.5,.08,6,14,Math.PI),dk);h.position.set(0,1.35,0);h.rotation.y=Math.PI/2;g.add(h);
    const sp=new THREE.Mesh(cyl(.08,.14,.7,8),steel);sp.position.set(.75,.9,0);sp.rotation.z=-.9;g.add(sp);
    if(!na)mapAnim.push(t=>{if(mapEffectVisible(g)&&Math.random()<.05)puff(g.position.x+2.4,4.2,g.position.z,.6,false)})}
  else if(t==='jr'){const b=new THREE.Mesh(cyl(.5,.5,1.3,16),cg('kGlass',()=>std(0xe8f4ff,{transparent:true,opacity:.45,roughness:.1})));b.position.y=.65;g.add(b);
    const f=new THREE.Mesh(cyl(.44,.44,.9,16),std([0xffd23f,0xff8a3d,0x8fd06a][Math.abs(Math.round(g.position.z))%3],{roughness:.8}));f.position.y=.5;g.add(f);const lid=new THREE.Mesh(cyl(.52,.52,.18,16),cg('kLid',()=>std(0xc84a3a)));lid.position.y=1.38;g.add(lid)}
  else if(t==='fb'){const b=new THREE.Mesh(new THREE.SphereGeometry(1.2,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2),cg('kBowl',()=>std(0xffffff,{roughness:.3,side:THREE.DoubleSide})));b.position.y=1.15;b.castShadow=true;g.add(b);
    const ft=new THREE.Mesh(cyl(.5,.6,.15,16),cg('kBowl',()=>std(0xffffff)));ft.position.y=.07;g.add(ft);
    [[0xff3030,.42],[0xffa020,.45],[0x7ad04a,.4],[0xffe040,.38],[0xff3030,.4]].forEach(([c,r],i)=>{const a=i/5*Math.PI*2;const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),std(c,{roughness:.5}));m.position.set(Math.sin(a)*.55,1.05+(i%2)*.15,Math.cos(a)*.55);g.add(m)})}
  else if(t==='pm'){const b=new THREE.Mesh(cyl(.4,.48,1.6,12),cg('kPm',()=>std(0x6b3a22,{roughness:.6})));b.position.y=.8;b.castShadow=true;g.add(b);const t1=new THREE.Mesh(new THREE.SphereGeometry(.42,12,8),cg('kPm',()=>std(0x6b3a22)));t1.position.y=1.7;g.add(t1)}
  else if(t==='fc'){const b=new THREE.Mesh(cyl(.25,.3,.6,10),steel);b.position.y=.3;g.add(b);const up=new THREE.Mesh(cyl(.09,.09,1.8,8),steel);up.position.y=1.4;g.add(up);
    const arc=new THREE.Mesh(new THREE.TorusGeometry(.6,.09,6,14,Math.PI),steel);arc.position.set(0,2.3,.6);arc.rotation.y=Math.PI/2;g.add(arc);const tap=new THREE.Mesh(cyl(.09,.12,.4,8),steel);tap.position.set(0,2.1,1.2);g.add(tap)}
  else if(t==='mw'){g.rotation.y=Math.PI/2;const b=new THREE.Mesh(box(3.2,1.9,2.2,.12),cg('kMw',()=>std(0x2a2c32,{metalness:.4,roughness:.4})));b.position.y=.95;b.castShadow=true;g.add(b);
    const w=new THREE.Mesh(box(.05,1.2,1.4),std(0x3a5a6a,{emissive:0x1a2a30,roughness:.1}));w.position.set(-1.62,1,-.2);g.add(w);const pn=new THREE.Mesh(box(.05,1.5,.5),std(0x8a8e96));pn.position.set(-1.62,1,.75);g.add(pn)}
  else if(t==='kb'){const b=new THREE.Mesh(box(1.2,1.4,.9),cg('kWood',()=>std(0x9a6a3a,{roughness:.7})));b.position.y=.7;b.rotation.x=-.2;g.add(b);for(let i=0;i<4;i++){const h=new THREE.Mesh(box(.18,.7,.3),dk);h.position.set(-.4+i*.27,1.6,-.15);g.add(h)}}
  else if(t==='pt'){const r=new THREE.Mesh(cyl(.6,.6,1.8,16),cg('kTowel',()=>std(0xffffff,{roughness:1})));r.position.y=1.1;g.add(r);const st=new THREE.Mesh(cyl(.08,.08,2.4,8),steel);st.position.y=1.2;g.add(st);const bs=new THREE.Mesh(cyl(.7,.7,.12,16),steel);bs.position.y=.06;g.add(bs)}
  else if(t==='pan'){const p=new THREE.Mesh(cyl(1.1,.9,.35,20),dk);p.position.y=.35;p.castShadow=true;g.add(p);const h=new THREE.Mesh(box(.25,.15,1.8),dk);h.position.set(0,.45,1.8);g.add(h);
    const egg=new THREE.Mesh(cyl(.6,.6,.05,14),std(0xffffff));egg.position.y=.54;g.add(egg);const y=new THREE.Mesh(new THREE.SphereGeometry(.25,10,6),std(0xffb020));y.scale.y=.5;y.position.y=.58;g.add(y);
    if(!na)mapAnim.push(t=>{if(mapEffectVisible(g)&&Math.random()<.05)puff(g.position.x,1,g.position.z,.4,false)})}}
function kitchenStart(S){S.kit={fl:0,fT:0};const root=S.root,wm=cg('kitWater',()=>new THREE.MeshStandardMaterial({color:0x9ad8ff,roughness:.02,metalness:.3,transparent:true,opacity:.5}));
  S.oilAt=(x,z,r,water)=>{const m=new THREE.Mesh(cg('pkOilG',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),water?wm:cg('pkOil',()=>new THREE.MeshStandardMaterial({color:0x0c0a08,roughness:.05,metalness:.6,transparent:true,opacity:.88})));m.scale.set(r,1,r*rnd(.7,1));m.rotation.y=rnd(0,6);m.position.set(x,.02,z);m.renderOrder=-1;root.add(m);S.oil.push({x,z,r,m})};S.haz=[{x:KS.x,z:KS.z,on:true,d:(px,pz)=>Math.max(Math.abs(px-KS.x)-KS.hw,Math.abs(pz-KS.z)-KS.hd)}];
  const W=(x1,z1,x2,z2)=>S.walls.push({x1:x1*KITCHEN_SCALE,z1:z1*KITCHEN_SCALE,x2:x2*KITCHEN_SCALE,z2:z2*KITCHEN_SCALE,r:.4,g:new THREE.Group(),on:true,solid:1,fixture:true});
  W(-20,-24.3,28,-24.3);W(28.3,-24,28.3,20);W(-20,-24,-20,-12);W(-32,-12,-20,-12);   // window wall, side wall, fridge
  S.fires.forEach((f,i)=>f.ph=(i===0||i===3)?0:3)}
function kitchenUpdate(S,dt){
  // the sink overflows after 90 s: water spreads over the back worktop, it is slippery like oil
  if(G&&G.mode==='derby'&&G.T>60&&G.state==='play'&&S.kit.fl<18){S.kit.fT-=dt;if(S.kit.fT<=0){S.kit.fT=.55;if(!S.kit.fl)feed('💧 Мийка переповнилась! Стільниця слизька');
    for(let n=0;n<10;n++){const a=rnd(0,Math.PI*2),d=KS.hw+.8+S.kit.fl*.55*rnd(.6,1.2),x=KS.x+Math.cos(a)*d,z=KS.z+Math.sin(a)*d*.55;if(kitEdge(x,z)>.9){S.oilAt(x,z,rnd(1.4,2.2),true);S.kit.fl++;break}}}}if(G&&G.mode==='derby'&&G.T>75){if(!S.kit.max){S.kit.max=1;if(G.state==='play')feed('🔥 Плита на максимум!');for(const f of S.fires){f.r=1.6*KITCHEN_SCALE;f.g.scale.setScalar(1.3)}}for(const f of S.fires)f.on=true}
  for(const f of S.fires){const cm=f.g.userData.coil;if(!cm)continue;const tgt=f.on?1.8:f.warn?.5:0;cm.emissiveIntensity+=(tgt-cm.emissiveIntensity)*Math.min(1,dt*5);
    const gl=f.g.userData.gl;if(gl){gl.visible=cm.emissiveIntensity>.1;gl.material.opacity=Math.min(1,cm.emissiveIntensity/1.8)}}}
function labPads(S){
  const marks=cg('labExpansionMarks',()=>['boost','shield'].map((type,i)=>canvasTex(128,128,(c,w,h)=>{
    c.fillStyle=i?'#223c4e':'#254a42';c.fillRect(0,0,w,h);
    c.strokeStyle=i?'#5eaacf':'#7ecbbb';c.lineWidth=5;c.strokeRect(4,4,w-8,h-8);
    c.strokeStyle=i?'#afecff':'#b0f3db';c.lineWidth=8;c.lineJoin='round';
    if(i){c.beginPath();c.moveTo(64,22);c.lineTo(94,34);c.lineTo(90,73);c.quadraticCurveTo(84,91,64,103);c.quadraticCurveTo(44,91,38,73);c.lineTo(34,34);c.closePath();c.stroke();c.fillStyle='#afecff';c.fillRect(61,44,6,30);c.fillRect(49,56,30,6)}
    else for(const y of [26,54,82]){c.beginPath();c.moveTo(31,y+16);c.lineTo(64,y-5);c.lineTo(97,y+16);c.stroke()}
  })));
  const strip=([x,z,dx,dz],i)=>{
    const g=new THREE.Group(),pad=new THREE.Mesh(cg(i?'labShieldPlane':'labBoostPlane',()=>new THREE.PlaneGeometry(i?3.3:3.1,i?3.3:6.2).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({map:marks[i],color:0xffffff,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3}));
    g.position.set(x,.046,z);g.rotation.y=i?0:Math.atan2(-dx,-dz);g.add(pad);S.root.add(g);
    if(i){
      const lamp=new THREE.Mesh(cg('labShieldRing',()=>new THREE.RingGeometry(1.48,1.62,24).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:0x97e2ff,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));
      lamp.position.y=.006;g.add(lamp);return {x,z,g,pad,lamp,ready:0,last:true}
    }
    return {x,z,dx,dz,g,pad}
  };
  S.labBoost=LAB_BOOST.map(q=>strip(q,0));S.labShield=LAB_SHIELD.map(q=>strip(q,1));
}
function labPadTick(S,t){
  if(G.state!=='play')return;
  for(const q of S.labShield){
    const ready=t>=q.ready;
    if(ready!==q.last){q.pad.material.color.setHex(ready?0xffffff:0x607782);q.lamp.material.opacity=ready?.8:.2;q.last=ready}
    if(!ready)continue;
    for(const c of G.cars){
      if(!c.alive||c.falling||c.air||(c.y||0)>.3||c.shieldT>1.5||t<(c.labShieldAt||0)||Math.hypot(c.x-q.x,c.z-q.z)>1.38)continue;
      c.shieldT=2.4;c.labShieldAt=t+5;q.ready=t+11;
      q.pad.material.color.setHex(0x607782);q.lamp.material.opacity=.2;q.last=false;
      sparks(q.x,q.z,4);
      if(c.player){SFX.coin();flash('🛡 Щитова станція · 2,4 с',1,false)}
      break
    }
  }
  for(const c of G.cars){
    if(!c.alive||c.falling||c.air||(c.y||0)>.3||t<(c.labBoostAt||0))continue;
    for(const q of S.labBoost){
      const x=c.x-q.x,z=c.z-q.z,along=x*q.dx+z*q.dz,side=x*q.dz-z*q.dx;
      if(Math.abs(along)>2.8||Math.abs(side)>1.45)continue;
      const speed=c.vx*q.dx+c.vz*q.dz;
      if(speed<2.6||speed>16.5||Math.sin(c.a)*q.dx+Math.cos(c.a)*q.dz<.68)continue;
      const k=Math.min(5.2,18.3-speed);c.vx+=q.dx*k;c.vz+=q.dz*k;
      c.labBoostAt=t+3.4;sparks(c.x,c.z,4);
      if(c.player){SFX.dash();flash('⚡ Індукційний розгін',.8,false)}
      break
    }
  }
}
function labStart(S){const root=S.root;LBR.on=1;S.lab=1;S.haz=[];S.labMsg={};labPads(S);
  const sol=(a,b,c,d,r)=>{const w={x1:a,z1:b,x2:c,z2:d,r:r||.3,g:new THREE.Group(),on:true,solid:1};S.walls.push(w);return w};
  sol(-LX+.1,-LZ+.1,LX-.1,-LZ+.1);sol(-LX+.1,LZ-.1,LX-.1,LZ-.1);sol(-LX+.1,-LZ+.1,-LX+.1,LZ-.1);sol(LX-.1,-LZ+.1,LX-.1,LZ-.1);
  for(const [x1,z1,x2,z2] of LSEG)sol(x1,z1,x2,z2,.3);
  for(const [x,z,a] of LBENCH){const ca=Math.cos(a),sa=Math.sin(a);sol(x-ca*1.9,z+sa*1.9,x+ca*1.9,z-sa*1.9,.5)}
  S.obst.push({x:-32.3,z:0,r:1.4,on:true},{x:32.3,z:0,r:1.4,on:true});
  // automatic sliding doors
  const fr=cg('labDoorFr',()=>std(0x5a6470,{metalness:.5,roughness:.4})),pm=cg('labDoorP',()=>new THREE.MeshStandardMaterial({color:0xbfe8e4,roughness:.15,metalness:.4,transparent:true,opacity:.75})),
    stripe=cg('labDoorS',()=>new THREE.MeshBasicMaterial({color:0xf2c22e})),lg=cg('labDoorG',()=>new THREE.MeshBasicMaterial({color:0x3aff6a})),lr=cg('labDoorR',()=>new THREE.MeshBasicMaterial({color:0xff3a3a}));
  S.doors=LDOORS.map(([x,z,ax])=>{const g=new THREE.Group();g.position.set(x,0,z);if(ax)g.rotation.y=Math.PI/2;root.add(g);
    for(const s of [-1,1]){const p=new THREE.Mesh(box(.4,2.3,.5),fr);p.position.set(s*(LDW+.1),1.15,0);g.add(p)}const hd=new THREE.Mesh(box(LDW*2+.6,.3,.5),fr);hd.position.set(0,2.25,0);g.add(hd);
    const lamp=new THREE.Mesh(box(.5,.12,.54),lr);lamp.position.set(0,2.45,0);g.add(lamp);const pans=[];
    for(const s of [-1,1]){const pg=new THREE.Group();g.add(pg);const p=new THREE.Mesh(box(LDW,2.05,.12),pm);p.position.y=1.03;pg.add(p);const st=new THREE.Mesh(box(LDW,.16,.14),stripe);st.position.y=.9;pg.add(st);pg.position.x=s*LDW/2;pans.push(pg)}
    const w=ax?sol(x,z-LDW,x,z+LDW,.2):sol(x-LDW,z,x+LDW,z,.2);w.door=1;return {x,z,ax,g,pans,lamp,w,open:0,want:0}});
  // bridge over the main basin
  {const p=LPITS[0],L=p.hw*2+1.2,g=new THREE.Group();root.add(g);const grate=cg('labGrate',()=>{const t=canvasTex(64,64,(x,w,h)=>{x.fillStyle='#5a6068';x.fillRect(0,0,w,h);x.fillStyle='#22262a';for(let i=0;i<8;i++)for(let j=0;j<8;j++)x.fillRect(i*8+2,j*8+2,5,5)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(8,2);return t});
    const deck=new THREE.Mesh(box(L,.3,LBR.hw*2),[std(0x3a3e44),std(0x3a3e44),new THREE.MeshStandardMaterial({map:grate,roughness:.6,metalness:.5}),std(0x3a3e44),std(0xf2c22e),std(0xf2c22e)]);deck.position.y=-.12;deck.castShadow=true;g.add(deck);
    for(const s of [-1,1]){for(let i=0;i<=8;i++){const po=new THREE.Mesh(cyl(.05,.05,1,6),std(0xf2c22e));po.position.set(-L/2+i*L/8,.5,s*LBR.hw);g.add(po)}for(const y of [.55,1]){const r=new THREE.Mesh(box(L,.07,.07),std(0xf2c22e));r.position.set(0,y,s*LBR.hw);g.add(r)}
      const w=sol(-p.hw-.3,s*LBR.hw,p.hw+.3,s*LBR.hw,.12);w.brail=1}
    S.brg={g,fall:0}}
  // containment tubes
  S.tubes=[];const tg=cg('labTubeG',()=>new THREE.CylinderGeometry(.85,.85,2.6,20,1,true)),gm=cg('labTubeM',()=>new THREE.MeshStandardMaterial({color:0xd8fff0,transparent:true,opacity:.3,roughness:.05,metalness:.5,depthWrite:false,side:THREE.DoubleSide})),
    lm=cg('labTubeL',()=>toxMat()),mt=cg('labTubeMt',()=>std(0x9aa2aa,{metalness:.75,roughness:.3})),spec=cg('labSpec',()=>std(0x1a3a1a,{roughness:.4,flatShading:true}));
  for(const [x,z] of LTUBES){const g=new THREE.Group();g.position.set(x,0,z);root.add(g);const base=new THREE.Mesh(cyl(1,1.1,.35,20),mt);base.position.y=.17;base.castShadow=true;g.add(base);
    const cap=new THREE.Mesh(cyl(1,.95,.35,20),mt);cap.position.y=3.1;g.add(cap);const liq=new THREE.Mesh(cyl(.78,.78,2.2,20),lm);liq.position.y=1.45;g.add(liq);const gl2=new THREE.Mesh(tg,gm);gl2.position.y=1.6;gl2.renderOrder=3;g.add(gl2);
    const sp=new THREE.Mesh(cg('labSpecG',()=>new THREE.IcosahedronGeometry(.38,1)),spec);sp.position.y=1.6;g.add(sp);for(const a of [0,2.1,4.2]){const pp=new THREE.Mesh(cyl(.06,.06,3,6),mt);pp.position.set(Math.cos(a)*.95,1.6,Math.sin(a)*.95);g.add(pp)}
    const glow=new THREE.Sprite(glowMat(0x7aff3a));glow.scale.setScalar(4);glow.position.y=1.5;g.add(glow);
    const w=sol(x,z,x+.001,z,.95);const t={x,z,g,liq,gl2,sp,glow,w,dead:false,ph:rnd(0,7)};w.tube=t;S.tubes.push(t)}
  // gas vents
  S.vents=LVENTS.map(([x,z],i)=>{const g=new THREE.Group();g.position.set(x,0,z);root.add(g);
    const ring=new THREE.Mesh(cg('coolRing109',()=>new THREE.RingGeometry(1.65,2.05,32).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:LAB_COOL[0],transparent:true,opacity:.9,depthWrite:false}));ring.position.y=.049;g.add(ring);
    const disc=new THREE.Mesh(cg('coolDisc109',()=>new THREE.CircleGeometry(1.65,32).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:LAB_COOL[0],transparent:true,opacity:0,depthWrite:false}));disc.position.y=.045;g.add(disc);
    const h={x,z,on:false,gas:false,d:(px,pz)=>Math.hypot(px-x,pz-z)-2.05};S.haz.push(h);return {x,z,g,ring,disc,h,bank:i<2?0:1,phase:0,cycle:-1,used:false}});
  // One shared four-state world-space display for each location. Labels remain
  // readable independently of lighting and colour; textures are cached.
  const status=cg('coolStatus109',()=>['НОРМА','УВАГА','ПАРА','ЩИТ'].map((t,i)=>canvasTex(256,64,(c,w,h)=>{
    c.fillStyle='#152229';c.fillRect(0,0,w,h);c.fillStyle='#'+LAB_COOL[i].toString(16).padStart(6,'0');c.fillRect(0,0,8,h);c.fillRect(w-8,0,8,h);c.font='900 42px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,h/2)
  })));
  for(const v of S.vents){const sign=new THREE.Mesh(cg('coolSign109',()=>new THREE.PlaneGeometry(3.9,.98).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({map:status[0]}));sign.position.set(v.x?Math.sign(v.x)*4.5:0,.055,v.x?0:Math.sign(v.z)*2.8);v.g.add(sign);v.sign=sign;v.status=status;}

  // overflow bands around the basins (grow late in the match)
  const om=toxMat(.88);S.over=LPITS.map(p=>{const n=64,pos=new Float32Array((n+1)*2*3),idx=[];for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setIndex(idx);const m=new THREE.Mesh(geo,om);m.position.y=.04;m.visible=false;m.frustumCulled=false;m.renderOrder=-1;root.add(m);
    const o={p,m,geo,n,ov:0};const h={x:p.x,z:p.z,on:false,pit:p,d:(px,pz)=>boxOut(px,pz,p)-o.ov};o.h=h;S.haz.push(h);return o});
  S.spills=[];labNavBuild(S)}
function labOver(o,ov){o.ov=ov;const P=o.geo.attributes.position,p=o.p,n=o.n,per=4*(p.hw+p.hd),m=Math.min(p.hw,p.hd)-.01;
  for(let i=0;i<=n;i++){let s=(i%n)/n*per,x,z;if(s<2*p.hw){x=-p.hw+s;z=-p.hd}else if((s-=2*p.hw)<2*p.hd){x=p.hw;z=-p.hd+s}else if((s-=2*p.hd)<2*p.hw){x=p.hw-s;z=p.hd}else{s-=2*p.hw;x=-p.hw;z=p.hd-s}
    const dx=x-clamp(x,-(p.hw-m),p.hw-m),dz=z-clamp(z,-(p.hd-m),p.hd-m),dl=Math.hypot(dx,dz)||1,wob=ov>0?.15*Math.sin(i*.7+G.T*1.3):0;
    P.setXYZ(i*2,p.x+x,0,p.z+z);P.setXYZ(i*2+1,p.x+x+dx/dl*(ov+wob),0,p.z+z+dz/dl*(ov+wob))}P.needsUpdate=true;o.m.visible=ov>.05;o.h.on=ov>.15}
function tubeBreak(S,t,by,vx,vz){if(t.dead)return;t.dead=true;t.w.on=false;t.liq.visible=t.gl2.visible=t.glow.visible=false;t.by=by;
  const near=G.player&&Math.hypot(t.x-G.player.x,t.z-G.player.z)<14;SFXO.glass(9,!near);if(near){SFXL.splash(false);shake=Math.max(shake,.25)}
  const sm=cg('ofShardM',()=>new THREE.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.8})),sg=cg('ofShard',()=>new THREE.PlaneGeometry(.28,.2));
  for(let i=0;i<(HI()?22:10);i++){const a=rnd(0,7);spawn(sg,sm,t.x+Math.cos(a)*.85,rnd(.4,2.8),t.z+Math.sin(a)*.85,Math.cos(a)*rnd(2,6)+vx*.3,rnd(2,6),Math.sin(a)*rnd(2,6)+vz*.3,rnd(.7,1.3),{g:-20})}
  for(let i=0;i<(HI()?26:12);i++){const a=rnd(0,7);spawn(pGeo.cube,toxDropM,t.x,rnd(.5,2.2),t.z,Math.cos(a)*rnd(2,7),rnd(1,5),Math.sin(a)*rnd(2,7),rnd(.5,.9),{g:-18})}
  t.sp.userData.fall=1;const m=new THREE.Mesh(cg('pkOilG',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),new THREE.ShaderMaterial({uniforms:{uT:toxU.uT,uO:{value:.85}},transparent:true,depthWrite:false,vertexShader:VS_WORLD,fragmentShader:TOX_FS}));
  m.position.set(t.x,.03,t.z);m.scale.setScalar(.1);m.renderOrder=-1;S.root.add(m);const h={x:t.x,z:t.z,r:.1,on:true,spill:1,m,life:28,R:2.8,by,d:(px,pz)=>Math.hypot(px-t.x,pz-t.z)-h.r};S.haz.push(h);S.spills.push(h);
  if(by&&by.player)flash('☣ Колба розбита! Отрута розливається',1,true)}
function labUpdate(S,dt){const t=G.T,live=G.state==='play',der=G.mode==='derby'&&!G.resp;labPadTick(S,t);
  // doors: open when anything drives up, stay open while someone is in the doorway
  for(const d of S.doors){let near=false,inside=false;const chk=(x,z,vx=0,vz=0,a=0,hl=0)=>{const u=d.ax?z-d.z:x-d.x,v=d.ax?x-d.x:z-d.z,du=d.ax?vz:vx,dv=d.ax?vx:vz;
      const nose=hl*Math.abs(d.ax?Math.sin(a):Math.cos(a));const closing=-Math.sign(v)*dv;
      const lead=closing>0?clamp(.24*closing+nose+.5,5.2,15):5.2;
      const tu=closing>0&&Math.abs(v)>5.2?u+du*(Math.abs(v)/closing):u;
      if(Math.abs(tu)<LDW+1&&Math.abs(v)<lead)near=true;
      if(Math.abs(u)<LDW+.6&&Math.abs(v)<1.6+nose)inside=true};
    for(const c of G.cars)if(c.alive&&!c.falling)chk(c.x,c.z,c.vx,c.vz,c.a,c.hl);if(S.props)for(const p of S.props)if(!p.dead&&!p.fall&&Math.hypot(p.vx||0,p.vz||0)>1)chk(p.x,p.z);
    const want=near||inside?1:0;if(want&&!d.want&&G.player&&Math.hypot(G.player.x-d.x,G.player.z-d.z)<12)SFXL.door(Math.hypot(G.player.x-d.x,G.player.z-d.z)>6);d.want=want;
    d.open=clamp(d.open+(want?dt*3.2:-(inside?0:dt*1.6)),0,1);d.w.on=d.open<.55;const o=d.open*d.open*(3-2*d.open);d.pans[0].position.x=-(LDW/2+o*LDW*.95);d.pans[1].position.x=LDW/2+o*LDW*.95;
    d.lamp.material=d.open>.5?cg('labDoorG',()=>0):cg('labDoorR',()=>0)}
  for(const b of LBELT){const inB=(x,z)=>x>b.x0-.4&&x<b.x1+.4&&Math.abs(z-b.z)<1.35;for(const c of G.cars)if(c.alive&&!c.falling&&!c.air&&c.y<.3&&inB(c.x,c.z))c.x+=b.dir*4*dt;
    if(S.props)for(const p of S.props)if(!p.dead&&!p.fall&&inB(p.x,p.z))p.x+=b.dir*4*dt}
  for(const tb of S.tubes){if(!tb.dead){tb.sp.position.y=1.6+Math.sin(t*1.3+tb.ph)*.25;tb.sp.rotation.y+=dt*.6}else if(tb.sp.userData.fall){tb.sp.position.y=Math.max(.3,tb.sp.position.y-dt*5)}}
  const q=labCoolStage(t);
  for(const v of S.vents){
    const phase=v.bank===q.bank?q.phase:0;if(v.cycle!==q.cycle){v.cycle=q.cycle;v.used=false}
    const show=phase===3&&v.used?0:phase;
    if(v.phase!==phase||v.show!==show){v.phase=phase;v.show=show;v.sign.material.map=v.status[show];v.ring.material.color.setHex(LAB_COOL[show]);v.disc.material.color.setHex(LAB_COOL[show]);
      if(live&&phase===1&&G.player&&Math.hypot(G.player.x-v.x,G.player.z-v.z)<12){SFXL.hiss(false);flash('⚠ Продування контуру · 3 с',1.4,false)}}
    v.h.on=phase===1||phase===2;v.h.gas=phase===2;
    v.ring.material.opacity=phase===1?.73+.24*Math.sin(t*5):.9;v.disc.material.opacity=show===2?.29:show===1?.12:show===3?.22:0;
    if(!live)continue;
    if(phase===2&&Math.random()<dt*(HI()?5:2)&&G.player&&Math.hypot(G.player.x-v.x,G.player.z-v.z)<24)spawn('spr',toxSmokeM,v.x+rnd(-.6,.6),.2,v.z+rnd(-.6,.6),rnd(-.4,.4),rnd(2,3),rnd(-.4,.4),rnd(.8,1.2),{g:0,grow:1.7,fade:true,s:1.25});
    for(const c of G.cars){if(!c.alive||c.falling||c.air||(c.y||0)>.3)continue;
      const d=Math.hypot(c.x-v.x,c.z-v.z);
      if(phase===2&&d<2.05){damage(c,14*dt,null,'fire');c.vx*=1-dt*.8;c.vz*=1-dt*.8}
      if(phase===3&&!v.used&&d<1.38&&c.shieldT<=0&&t>=(c.labCoolAt||0)){
        c.shieldT=3;c.labCoolAt=t+18;v.used=true;if(c.player){SFX.coin();flash('🛡 Резерв реактора · щит 3 с',1.4,false)}sparks(v.x,v.z,3);break
      }
    }
  }
  for(let i=S.spills.length-1;i>=0;i--){const h=S.spills[i];h.life-=dt;h.r=Math.min(h.R,h.r+dt*3);const a=Math.min(1,h.life/4);h.m.scale.set(h.r,1,h.r);h.m.material.uniforms.uO.value=.85*a;
    if(h.life<=0){S.root.remove(h.m);S.spills.splice(i,1);h.on=false;S.haz.splice(S.haz.indexOf(h),1)}}
  for(const h of S.haz)if(h.on&&(h.spill||h.pit))for(const c of G.cars)if(c.alive&&!c.falling&&!c.air&&h.d(c.x,c.z)<.2){damage(c,(h.spill?20:16)*dt,h.spill&&h.by&&h.by!==c?h.by:null,'fire');c.burnT=.3;
    if(Math.random()<dt*10)spawn('spr',toxSmokeM,c.x,.3,c.z,0,rnd(1,2),0,.8,{g:0,grow:1.5,fade:true,s:1})}
  // falling into a basin: stay inside the drop, splash
  for(const c of G.cars)if(c.falling&&!c.boom){for(const p of LPITS){if(boxOut(c.x,c.z,p)<1.3){c.x=clamp(c.x,p.x-p.hw+1,p.x+p.hw-1);c.z=clamp(c.z,p.z-p.hd+1,p.z+p.hd-1);c.vx*=1-dt*3;c.vz*=1-dt*3;
      if(c.y<-1.1&&(!c.tsT||G.T-c.tsT>3)){c.tsT=G.T;const near=G.player&&Math.hypot(G.player.x-c.x,G.player.z-c.z)<16;SFXL.splash(!near);for(let i=0;i<(HI()?24:12);i++)spawn(pGeo.cube,toxDropM,c.x,-1.15,c.z,rnd(-4,4),rnd(4,9),rnd(-4,4),rnd(.6,1),{g:-18});
        for(let i=0;i<4;i++)spawn('spr',toxSmokeM,c.x+rnd(-1,1),-1.5,c.z+rnd(-1,1),0,rnd(1,2),0,rnd(1.2,1.8),{g:0,grow:1.6,fade:true,s:2})}break}}}
  if(S.brg){const B=S.brg;if(!LBR.on&&B.g.visible){B.fall=Math.min(1,B.fall+dt*.8);B.g.position.y=-B.fall*B.fall*3.5;B.g.rotation.z=B.fall*.35;B.g.rotation.x=B.fall*.2;if(B.fall>=1)B.g.visible=false}}
  if(der&&live){
    if(t>48&&!S.labMsg.b1){S.labMsg.b1=1;flash('Місток над басейном тріщить!',1.4,true);SFXL.creak();sparks(-5,0,8);sparks(5,0,8)}
    if(t>55&&LBR.on){LBR.on=0;flash('Місток обвалився!',1.2,true);SFX.crash(12,false);shake=Math.max(shake,.35);for(const w of S.walls)if(w.brail)w.on=false;labNavBuild(S);
      for(let i=0;i<20;i++)spawn(pGeo.cube,pMat.spark,rnd(-6,6),.2,rnd(-1.5,1.5),rnd(-3,3),rnd(3,7),rnd(-3,3),rnd(.4,.8))}
    if(t>85){const ov=Math.min(4,(t-85)*.05);for(const o of S.over)labOver(o,ov);if(!S.labMsg.o){S.labMsg.o=1;flash('☣ Басейни переливаються! Кислота розтікається',1.8,true)}}}}
const toys0=m=>m==='toys';
