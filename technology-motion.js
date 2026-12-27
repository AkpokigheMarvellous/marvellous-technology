/*
 * Marvellous Technology — responsive, original canvas network animation.
 * The globe is generated from points distributed on a sphere and nearest
 * neighbour edges. It has no external dependencies or remote assets.
 */
(() => {
  'use strict';
  const canvas = document.getElementById('technology-motion');
  const toggle = document.getElementById('motion-toggle');
  const stage = canvas?.closest('.technology-stage');
  if (!canvas || !toggle || !stage) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const TAU = Math.PI * 2;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionPreference.matches;
  let visible = true;
  let frame = 0, previousTime = 0, elapsed = 0, lastDraw = 0;
  let width = 0, height = 0, dpr = 1;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const points = Array.from({ length: 112 }, (_, i) => {
    const y = 1 - (i + 0.5) * 2 / 112;
    const r = Math.sqrt(1 - y * y);
    return { x: Math.cos(i * goldenAngle) * r, y, z: Math.sin(i * goldenAngle) * r, phase: i * 0.57 };
  });
  const edges = [];
  for (let i = 0; i < points.length; i++) {
    const nearest = points.map((p, j) => ({ j, d: (p.x-points[i].x)**2+(p.y-points[i].y)**2+(p.z-points[i].z)**2 }))
      .filter(item => item.j !== i).sort((a,b) => a.d-b.d).slice(0,4);
    for (const item of nearest) if (item.j > i) edges.push({ a:i, b:item.j, pulse:(i * 23 + item.j * 17) % 97 / 97 });
  }
  let seed = 5073;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const stars = Array.from({length:50},()=>({x:random(),y:random(),size:0.5+random()*1.1,phase:random()*TAU}));
  const streams = Array.from({length:16}, (_, i) => ({y:0.16 + random()*0.69, phase:random(), speed:0.025 + random() * 0.023, left:i % 2 === 0}));
  const orbits = [
    {rx:1.37,ry:0.49,tilt:-0.54,speed:0.34,phase:0.3,color:'#9af8d5'},
    {rx:1.25,ry:0.46,tilt:0.63,speed:-0.26,phase:1.8,color:'#73cbe2'},
    {rx:1.21,ry:0.38,tilt:1.47,speed:0.29,phase:4.2,color:'#b9f8e4'}
  ];

  function rotate(point, t) {
    const ay = t * 0.23, ax = -0.24 + Math.sin(t*0.25)*0.12;
    const x = point.x*Math.cos(ay)+point.z*Math.sin(ay);
    const z = -point.x*Math.sin(ay)+point.z*Math.cos(ay);
    const y = point.y*Math.cos(ax)-z*Math.sin(ax);
    return { x, y, z: point.y*Math.sin(ax)+z*Math.cos(ax) };
  }
  function paintLine(x1,y1,x2,y2,color,lineWidth=1) {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
    ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.stroke();
  }
  function glow(x,y,rr,color,opacity) {
    const g=ctx.createRadialGradient(x,y,0,x,y,rr);
    g.addColorStop(0,color.replace('ALPHA',opacity.toFixed(3)));
    g.addColorStop(1,color.replace('ALPHA','0'));
    ctx.fillStyle=g;ctx.fillRect(x-rr,y-rr,rr*2,rr*2);
  }
  function orbitalPoint(o, angle, cx, cy, radius) {
    const a=Math.cos(angle)*o.rx*radius,b=Math.sin(angle)*o.ry*radius;
    return {x:cx+a*Math.cos(o.tilt)-b*Math.sin(o.tilt),y:cy+a*Math.sin(o.tilt)+b*Math.cos(o.tilt)};
  }
  function roundedRect(x,y,w,h,r) {
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }

  function draw(t) {
    if (!width || !height) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    const cx=width*0.50,cy=height*0.50, radius=Math.min(width,height)*0.285;

    // A quiet star field and data traces behind the network.
    for (const s of stars) {
      const a=0.12+(Math.sin(t*0.65+s.phase)+1)*0.09;
      ctx.fillStyle='rgba(159,230,224,'+a.toFixed(3)+')';
      ctx.beginPath();ctx.arc(s.x*width,s.y*height,s.size,0,TAU);ctx.fill();
    }
    for(const s of streams) {
      const distance=((s.phase+t*s.speed)%1)*width*0.42;
      const x=s.left ? distance : width-distance;
      const y=s.y*height;
      const direction=s.left ? -1 : 1;
      const len=18+Math.sin(s.phase*TAU)*7;
      const grad=ctx.createLinearGradient(x+direction*len,y,x,y);
      grad.addColorStop(0,'rgba(98,228,202,0)');grad.addColorStop(1,'rgba(98,228,202,0.33)');
      paintLine(x+direction*len,y,x,y,grad,1);
      ctx.fillStyle='rgba(142,241,218,0.42)';ctx.fillRect(x-0.7,y-0.7,1.4,1.4);
    }
    glow(cx,cy,radius*1.65,'rgba(75,224,191,ALPHA)',0.14);
    glow(cx,cy,radius*0.98,'rgba(62,182,211,ALPHA)',0.11);

    // Architectural reticle and the orbit paths.
    ctx.beginPath();ctx.arc(cx,cy,radius*1.12,0,TAU);ctx.setLineDash([1,6]);
    ctx.strokeStyle='rgba(144,221,205,0.29)';ctx.lineWidth=.8;ctx.stroke();ctx.setLineDash([]);
    for(let i=0;i<32;i++){
      const a=i*TAU/32;const r1=radius*1.14,r2=radius*(i%4===0?1.19:1.16);
      paintLine(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,cx+Math.cos(a)*r2,cy+Math.sin(a)*r2,'rgba(128,208,199,0.23)',.8);
    }
    for(const o of orbits){
      ctx.beginPath();ctx.ellipse(cx,cy,radius*o.rx,radius*o.ry,o.tilt,0,TAU);
      ctx.strokeStyle='rgba(133,217,210,0.22)';ctx.lineWidth=1.1;ctx.stroke();
    }

    // A perspective projection makes the rotating geometry feel dimensional.
    const projected=points.map(p=>{
      const r=rotate(p,t), perspective=3.45/(3.45-r.z);
      return {x:cx+r.x*radius*perspective,y:cy+r.y*radius*perspective,z:r.z,scale:perspective,phase:p.phase};
    });
    const sortedEdges=edges.map(e=>({...e,depth:(projected[e.a].z+projected[e.b].z)/2})).sort((a,b)=>a.depth-b.depth);
    for(const e of sortedEdges){
      const a=projected[e.a],b=projected[e.b],front=(e.depth+1)/2;
      paintLine(a.x,a.y,b.x,b.y,'rgba(114,228,207,'+(0.055+front*0.36).toFixed(3)+')',0.55+front*0.65);
      if(e.pulse>0.88 && e.depth>0.1){
        const v=(t*0.33+e.pulse)%1;
        const x=a.x+(b.x-a.x)*v,y=a.y+(b.y-a.y)*v;
        glow(x,y,8,'rgba(159,255,215,ALPHA)',0.36);
        ctx.fillStyle='#c2ffe8';ctx.beginPath();ctx.arc(x,y,1.4,0,TAU);ctx.fill();
      }
    }
    for(const p of [...projected].sort((a,b)=>a.z-b.z)){
      const front=(p.z+1)/2;
      const pulse=(Math.sin(t*1.3+p.phase)+1)/2;
      const alpha=0.2+front*0.65;
      const size=0.65+front*1.65+pulse*0.35;
      if(front>0.72 && pulse>0.78)glow(p.x,p.y,7,'rgba(153,255,217,ALPHA)',0.27);
      ctx.fillStyle='rgba(183,255,224,'+alpha.toFixed(3)+')';
      ctx.beginPath();ctx.arc(p.x,p.y,size,0,TAU);ctx.fill();
    }

    // Moving satellites have short tapered orbital trails.
    for(const o of orbits) {
      const angle=t*o.speed+o.phase;
      for(let j=13;j>=0;j--){
        const tailAngle=angle-Math.sign(o.speed)*j*0.055;
        const p=orbitalPoint(o,tailAngle,cx,cy,radius);
        ctx.globalAlpha=(1-j/14)*0.8;
        ctx.fillStyle=o.color;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.65,2.1-j*.105),0,TAU);ctx.fill();
      }
      ctx.globalAlpha=1;
      const p=orbitalPoint(o,angle,cx,cy,radius);
      glow(p.x,p.y,14,'rgba(172,252,229,ALPHA)',0.48);
      ctx.fillStyle='#ddfff3';ctx.beginPath();ctx.arc(p.x,p.y,3,0,TAU);ctx.fill();
    }

    // The monogram is a compact microchip at the heart of the network.
    const chip=Math.max(53,radius*0.57),half=chip/2,cr=chip*0.15;
    glow(cx,cy,chip*1.1,'rgba(118,251,209,ALPHA)',0.27);
    const chipGradient=ctx.createLinearGradient(cx-half,cy-half,cx+half,cy+half);
    chipGradient.addColorStop(0,'rgba(22,72,75,0.98)');chipGradient.addColorStop(1,'rgba(8,34,43,0.98)');
    roundedRect(cx-half,cy-half,chip,chip,cr);
    ctx.fillStyle=chipGradient;ctx.fill();ctx.lineWidth=1.1;ctx.strokeStyle='rgba(157,245,220,0.88)';ctx.stroke();
    for(let i=-1;i<=1;i++){
      const offset=i*chip*.20;
      paintLine(cx+offset,cy-half,cx+offset,cy-half-chip*.085,'#76c9b5',1.1);
      paintLine(cx+offset,cy+half,cx+offset,cy+half+chip*.085,'#76c9b5',1.1);
      paintLine(cx-half,cy+offset,cx-half-chip*.085,cy+offset,'#76c9b5',1.1);
      paintLine(cx+half,cy+offset,cx+half+chip*.085,cy+offset,'#76c9b5',1.1);
    }
    ctx.fillStyle='#dcfff0';ctx.font='800 '+Math.round(chip*.39)+'px system-ui, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('MT',cx,cy+1);
  }

  function shouldRun(){return !paused && visible && !document.hidden;}
  function animate(now){
    frame=0;
    if(!shouldRun())return;
    if(!previousTime)previousTime=now;
    elapsed+=Math.min((now-previousTime)/1000,0.066);previousTime=now;
    if(now-lastDraw>=33){draw(elapsed);lastDraw=now;}
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    if(frame){cancelAnimationFrame(frame);frame=0;}
    previousTime=0;lastDraw=0;
    draw(elapsed);
    if(shouldRun())frame=requestAnimationFrame(animate);
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return;
    width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio || 1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    stage.classList.add('is-rendered');sync();
  }
  function updateControl(){
    toggle.setAttribute('aria-pressed',String(paused));
    toggle.querySelector('.motion-symbol').textContent=paused?'▶':'Ⅱ';
    toggle.lastElementChild.textContent=paused?'Play motion':'Pause motion';
  }
  toggle.hidden=false;updateControl();
  toggle.addEventListener('click',()=>{paused=!paused;updateControl();sync();});
  motionPreference.addEventListener?.('change',e=>{paused=e.matches;updateControl();sync();});
  document.addEventListener('visibilitychange',sync);
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize',resize);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0.02}).observe(stage);
  resize();
})();
