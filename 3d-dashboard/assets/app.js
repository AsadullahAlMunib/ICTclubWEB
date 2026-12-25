
// Light/dark theme (persisted)
window.toggleTheme3d=function(){
  const h=document.documentElement;
  const next=h.dataset.theme==='light'?'dark':'light';
  h.dataset.theme=next; try{localStorage.setItem('ict3d-theme',next)}catch(e){}
};
try{const t=localStorage.getItem('ict3d-theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}

// 3D tilt on cards + sidebar toggle
document.querySelectorAll('.card').forEach(c=>{
  c.addEventListener('pointermove',e=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    c.style.transform=`perspective(800px) rotateY(${x*7}deg) rotateX(${-y*7}deg) translateY(-3px)`;
  });
  c.addEventListener('pointerleave',()=>c.style.transform='');
});
const mb=document.querySelector('.menu-btn');
if(mb) mb.onclick=()=>document.body.classList.toggle('open');
// Three.js floating background (lazy, local)
(async()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try{
    const THREE=await import(new URL('three.module.min.js',document.querySelector('script[src$="app.js"]').src));
    const host=document.getElementById('bg3d');
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    host.appendChild(renderer.domElement);
    const scene=new THREE.Scene();
    const cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,100); cam.position.z=11;
    scene.add(new THREE.AmbientLight(0xffffff,.75));
    const key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(5,6,6); scene.add(key);
    const rim=new THREE.DirectionalLight(0xe11d63,.9); rim.position.set(-6,-3,4); scene.add(rim);
    const geos=[new THREE.TorusGeometry(.85,.3,18,48),new THREE.SphereGeometry(.62,32,24),
      new THREE.BoxGeometry(1.05,1.05,1.05),new THREE.TorusGeometry(1.05,.07,10,64),
      new THREE.IcosahedronGeometry(.68,0)];
    const cols=[0x6366f1,0xe11d63,0x8b5cf6,0x818cf8,0xf472b6];
    const objs=[];
    for(let i=0;i<14;i++){
      const m=new THREE.Mesh(geos[i%geos.length],
        new THREE.MeshStandardMaterial({color:cols[i%cols.length],roughness:.32,metalness:.12}));
      m.position.set((Math.random()-.5)*17,(Math.random()-.5)*10,-2-Math.random()*4);
      m.userData={y:m.position.y,p:Math.random()*6.28,s:.25+Math.random()*.5};
      scene.add(m); objs.push(m);
    }
    const resize=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
    addEventListener('resize',resize); resize();
    let mx=0,my=0;
    addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
    let run=true;
    new IntersectionObserver(en=>run=en[0].isIntersecting).observe(host);
    const t0=performance.now();
    (function frame(){
      requestAnimationFrame(frame);
      if(!run||document.hidden) return;
      const t=(performance.now()-t0)/1000;
      objs.forEach(o=>{o.rotation.x=t*o.userData.s;o.rotation.y=t*o.userData.s*1.3;
        o.position.y=o.userData.y+Math.sin(t*.7+o.userData.p)*.28});
      cam.position.x+=(mx*1.4-cam.position.x)*.04;
      cam.position.y+=(-my*1.1-cam.position.y)*.04;
      cam.lookAt(0,0,0);
      renderer.render(scene,cam);
    })();
  }catch(e){/* WebGL unavailable: CSS background remains */}
})();

// Toast notifications
window.toast=function(msg){
  let t=document.getElementById('toast');
  if(!t){t=document.createElement('div');t.id='toast';
    t.style.cssText='position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(80px);'+
    'background:#26224a;color:#fff;border:1px solid #37326b;border-radius:14px;padding:13px 20px;'+
    'font-weight:700;box-shadow:0 18px 36px rgba(0,0,0,.5);transition:.3s;z-index:50';
    document.body.appendChild(t);}
  t.textContent=msg;t.style.transform='translateX(-50%)';
  setTimeout(()=>t.style.transform='translateX(-50%) translateY(80px)',2400);
};
// Live table search (adds a search box above the first table)
const tbl=document.querySelector('table');
if(tbl){
  const inp=document.createElement('input');
  inp.placeholder='🔍 Search…';inp.style.cssText='max-width:320px;margin-bottom:14px';
  tbl.closest('.card').before(inp);
  inp.oninput=()=>{const q=inp.value.toLowerCase();
    tbl.querySelectorAll('tr').forEach((r,i)=>{if(i)r.style.display=r.textContent.toLowerCase().includes(q)?'':'none'});};
}

// Drawer scrim: tap outside to close on mobile
const scrim=document.createElement('div');
scrim.style.cssText='position:fixed;inset:0;background:rgba(10,8,25,.55);z-index:15;opacity:0;pointer-events:none;transition:.25s';
document.querySelector('.shell').prepend(scrim);
scrim.onclick=()=>document.body.classList.remove('open');
new MutationObserver(()=>{
  const open=document.body.classList.contains('open');
  scrim.style.opacity=open?'1':'0';
  scrim.style.pointerEvents=open?'auto':'none';
}).observe(document.body,{attributes:true,attributeFilter:['class']});
addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open')});
