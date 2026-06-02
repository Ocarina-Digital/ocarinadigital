  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

  // nav scroll state + scroll progress bar
  const nav=document.getElementById('nav'),progress=document.getElementById('progress');
  let scrollTick=false, scrolling=false, scrollStopT;
  function onScroll(){
    scrolling=true; clearTimeout(scrollStopT); scrollStopT=setTimeout(()=>{scrolling=false;},140);
    if(scrollTick) return; scrollTick=true;
    requestAnimationFrame(()=>{
      nav.classList.toggle('scrolled',scrollY>40);
      const h=document.documentElement.scrollHeight-innerHeight;
      progress.style.transform='scaleX('+(h>0?scrollY/h:0)+')';
      scrollTick=false;
    });
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();

  // mobile menu toggle
  const navToggle=document.getElementById('navToggle'),navLinks=document.getElementById('navLinks');
  if(navToggle&&navLinks){
    const setOpen=o=>{nav.classList.toggle('open',o);navToggle.setAttribute('aria-expanded',o);};
    navToggle.addEventListener('click',e=>{e.stopPropagation();setOpen(!nav.classList.contains('open'));});
    navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setOpen(false)));
    document.addEventListener('click',e=>{if(!nav.contains(e.target))setOpen(false);});
  }

  // scroll-spy: highlight the nav link for the section in view
  const spyLinks=[...document.querySelectorAll('.nav-links a')],spyMap={};
  spyLinks.forEach(a=>{const id=a.getAttribute('href').slice(1),s=document.getElementById(id);if(s)spyMap[id]=a;});
  if(Object.keys(spyMap).length){
    const spyIO=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){
      spyLinks.forEach(l=>l.classList.remove('active'));spyMap[en.target.id]?.classList.add('active');
    }}),{rootMargin:'-45% 0px -50% 0px',threshold:0});
    Object.keys(spyMap).forEach(id=>spyIO.observe(document.getElementById(id)));
  }

  // custom cursor - crisp, follows pointer exactly (no easing lag)
  const cur=document.getElementById('cursor');
  const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(fine){
    addEventListener('mousemove',e=>{
      cur.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0)`;
      cur.classList.add('on');   // always (re)show on any movement — self-healing, stays consistent
    },{passive:true});
    addEventListener('blur',()=>cur.classList.remove('on'));   // hide only when the window loses focus
    addEventListener('mousedown',()=>cur.classList.add('down'),{passive:true});
    addEventListener('mouseup',()=>cur.classList.remove('down'),{passive:true});
    document.querySelectorAll('[data-cursor]').forEach(el=>{
      el.addEventListener('mouseenter',()=>cur.classList.add('big'));
      el.addEventListener('mouseleave',()=>cur.classList.remove('big'));
    });
  } else {
    cur.style.display='none';
    document.documentElement.style.cursor='auto';
  }

  // card spotlight follow (glow tracks the cursor - no transform, so it never shakes)
  document.querySelectorAll('.card').forEach(c=>{
    c.addEventListener('mousemove',e=>{const r=c.getBoundingClientRect();
      c.style.setProperty('--mx',(e.clientX-r.left)+'px');
      c.style.setProperty('--my',(e.clientY-r.top)+'px');},{passive:true});
  });


  // count-up for stats
  function countUp(el){
    const target=+el.dataset.count, pre=el.dataset.prefix||'', suf=el.dataset.suffix||'';
    if(reduce){el.textContent=pre+target+suf;return;}
    let cur=0;const step=Math.max(1,target/45);
    const id=setInterval(()=>{cur+=step;if(cur>=target){cur=target;clearInterval(id);}
      el.textContent=pre+Math.floor(cur)+suf;},22);
  }

  // scroll reveal — content is VISIBLE by default; we only ARM (hide) elements that
  // start below the fold, then animate them in as they scroll into view. Above-the-fold
  // content stays painted on first render, so cross-page navigation is ONE clean
  // crossfade with no second "load"/pop-in.
  const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){
    const el=en.target;
    const sibs=el.parentElement?[...el.parentElement.children].filter(c=>c.classList.contains('reveal')):[el];
    const idx=Math.max(0,sibs.indexOf(el));
    el.style.transitionDelay=(Math.min(idx,6)*0.07)+'s';
    el.style.willChange='opacity,transform';
    el.addEventListener('transitionend',()=>{el.style.transitionDelay='';el.style.willChange='auto';},{once:true});
    el.classList.remove('pre');
    const n=el.querySelector&&el.querySelector('[data-count]'); if(n) countUp(n);
    io.unobserve(el);
  }}),{threshold:.18,rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.reveal').forEach(el=>{
    const n=el.querySelector&&el.querySelector('[data-count]');
    if(reduce){ if(n) countUp(n); return; }
    const r=el.getBoundingClientRect();
    if(r.top > innerHeight*0.92){       // below the fold -> arm, then animate on scroll
      el.classList.add('pre');
      io.observe(el);
    } else if(n){                       // already visible -> no entrance, just run counters
      countUp(n);
    }
  });


  // ===== particle constellation network =====
  (function(){
    const cv=document.getElementById('net'),ctx=cv.getContext('2d');
    let w,h,pts=[],dpr=1;  // cap at 1 - faint lines don't need hi-dpi, and it slashes fill cost
    function size(){w=cv.width=innerWidth*dpr;h=cv.height=innerHeight*dpr;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';
      const count=Math.min(44,Math.floor(innerWidth/34));
      pts=Array.from({length:count},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.22*dpr,vy:(Math.random()-.5)*.22*dpr}));}
    size();addEventListener('resize',size);
    const LINK=120*dpr,LINK2=LINK*LINK;
    let last=0;
    function frame(t){
      requestAnimationFrame(frame);
      if(document.hidden||scrolling||scrollY>innerHeight*1.3) return;
      if(t-last<40) return; last=t;   // cap ~30fps so it never starves pointer input
      ctx.clearRect(0,0,w,h);
      ctx.lineWidth=dpr;
      for(const p of pts){p.x+=p.vx;p.y+=p.vy;
        if(p.x<0||p.x>w)p.vx*=-1; if(p.y<0||p.y>h)p.vy*=-1;}
      for(let i=0;i<pts.length;i++){
        const a=pts[i];
        for(let j=i+1;j<pts.length;j++){
          const b=pts[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;
          if(d2<LINK2){const d=Math.sqrt(d2);ctx.strokeStyle=`rgba(167,139,250,${(1-d/LINK)*.26})`;
            ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
        }
        ctx.fillStyle='rgba(200,210,255,.5)';ctx.beginPath();ctx.arc(a.x,a.y,1.4*dpr,0,7);ctx.fill();
      }
    }
    if(!reduce) requestAnimationFrame(frame); else cv.style.display='none';
  })();

  // (animated favicon removed for performance — the crisp static SVG gem favicon in <head> is used)

  // service cards funnel to the contact form and pre-fill the message
  const formMsg=document.querySelector('.form textarea');
  document.querySelectorAll('[data-prefill]').forEach(el=>{
    el.addEventListener('click',()=>{
      if(formMsg) formMsg.value=`Hi Ocarina, I'm interested in ${el.dataset.prefill} for my business. Here's a bit about my project: `;
    });
  });

  // ===== UI sound — techy terminal bleep on click + premium typewriter while typing the quote form =====
  // Fires on pointer-down so clicks always play before navigation; kept short so a navigating click
  // never cuts it off; one-time silent-buffer unlock keeps it consistent on the first and every click.
  (function(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    let actx, unlocked = false;
    try{ actx = new AC({latencyHint:'interactive'}); }catch(e){}   // create early so the audio device is warm before the first click
    function ensure(){
      try{ if(!actx) actx = new AC({latencyHint:'interactive'}); }catch(e){ return null; }
      if(actx.state === 'suspended'){ try{ actx.resume(); }catch(e){} }
      if(!unlocked){
        try{
          const b = actx.createBuffer(1, 1, actx.sampleRate);
          const s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0);
          unlocked = true;
        }catch(e){}
      }
      return actx;
    }

    // --- click bleep ---
    function bleep(){
      const a = ensure(); if(!a) return;
      const t = a.currentTime;
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.9;
      const master = a.createGain(); master.gain.value = 0.85;
      bp.connect(master); master.connect(a.destination);
      const tone = (freq, peak, start, dur) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(freq, t + start);
        g.gain.setValueAtTime(0.0001, t + start);
        g.gain.exponentialRampToValueAtTime(peak, t + start + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
        o.connect(g).connect(bp);
        o.start(t + start); o.stop(t + start + dur + 0.02);
      };
      tone(2100, 0.05, 0, 0.016);
      tone(1040, 0.17, 0, 0.055);
    }
    const sel = 'a,button,summary,[role="button"],input[type="submit"],label,.btn,.card,.ind,.tile,.nav-toggle,.plan,details';
    ['pointerdown','keydown','touchstart'].forEach(ev =>
      addEventListener(ev, ensure, {once:true, capture:true, passive:true}));
    addEventListener('pointerdown', e => { if(e.target.closest(sel)) bleep(); }, true);

    // --- premium typewriter on the contact form ---
    let noiseBuf = null;
    function noise(a){
      if(noiseBuf) return noiseBuf;
      const n = Math.ceil(a.sampleRate * 0.04);
      noiseBuf = a.createBuffer(1, n, a.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for(let i = 0; i < n; i++){ ch[i] = (Math.random()*2 - 1) * Math.pow(1 - i/n, 2.2); }
      return noiseBuf;
    }
    function strike(kind){
      const a = ensure(); if(!a) return;
      const t = a.currentTime;
      const r = 0.92 + Math.random()*0.16;
      const src = a.createBufferSource(); src.buffer = noise(a);
      const bp = a.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = (kind === 'space' ? 1500 : kind === 'back' ? 2600 : 2100) * r; bp.Q.value = 0.8;
      const ng = a.createGain(); ng.gain.value = (kind === 'back' ? 0.28 : 0.42);
      src.connect(bp); bp.connect(ng); ng.connect(a.destination); src.start(t);
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle';
      const f0 = (kind === 'space' ? 150 : 188) * r;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0*0.5, t + 0.05);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kind === 'space' ? 0.14 : 0.11, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.09);
    }
    function bell(){
      const a = ensure(); if(!a) return;
      const t = a.currentTime;
      const ring = (freq, peak) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.46);
      };
      ring(1760, 0.12); ring(2640, 0.05);
    }
    addEventListener('keydown', e => {
      const el = e.target;
      if(!el || !el.matches || !el.matches('.form input, .form textarea')) return;
      const k = e.key;
      if(k === 'Enter'){ bell(); }
      else if(k === 'Backspace' || k === 'Delete'){ strike('back'); }
      else if(k === ' ' || k === 'Spacebar'){ strike('space'); }
      else if(k && k.length === 1){ strike('key'); }
    }, true);
  })();

  async function handleSubmit(e){
    e.preventDefault();
    const form=e.target, btn=form.querySelector('button'), label='Get my free quote →';
    btn.disabled=true; btn.textContent='Sending…';
    try{
      const res=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Accept':'application/json'},body:new FormData(form)});
      const data=await res.json();
      if(data.success){ btn.textContent='Sent ✦ Talk soon'; form.reset(); }
      else { btn.textContent="Couldn't send, please try again"; }
    }catch(err){ btn.textContent='Connection issue, please try again'; }
    setTimeout(()=>{btn.disabled=false; btn.textContent=label;},3200);
    return false;
  }
