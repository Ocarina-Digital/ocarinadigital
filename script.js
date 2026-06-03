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

  // mobile menu: hamburger toggle + accordion submenus + dimmed backdrop + scroll lock
  const navToggle=document.getElementById('navToggle'),navLinks=document.getElementById('navLinks');
  if(navToggle&&navLinks){
    const isMobile=()=>matchMedia('(max-width:760px)').matches;
    let backdrop=null;
    const collapseAll=()=>nav.querySelectorAll('.nav-item.open').forEach(i=>i.classList.remove('open'));
    const setOpen=o=>{
      nav.classList.toggle('open',o);
      navToggle.setAttribute('aria-expanded',o);
      document.body.classList.toggle('nav-lock',o);
      if(o){
        if(!backdrop){backdrop=document.createElement('div');backdrop.className='nav-backdrop';backdrop.addEventListener('click',()=>setOpen(false));document.body.appendChild(backdrop);}
        requestAnimationFrame(()=>backdrop.classList.add('show'));
      }else{
        if(backdrop) backdrop.classList.remove('show');
        collapseAll();
      }
    };
    navToggle.addEventListener('click',e=>{e.stopPropagation();setOpen(!nav.classList.contains('open'));});
    // Services / Industries become tap-to-expand accordions on mobile (desktop keeps hover dropdowns + section links)
    nav.querySelectorAll('.nav-item.has-menu > a').forEach(a=>{
      a.addEventListener('click',e=>{
        if(!isMobile()) return;
        e.preventDefault();
        const item=a.parentElement, open=item.classList.contains('open');
        nav.querySelectorAll('.nav-item.open').forEach(i=>{if(i!==item)i.classList.remove('open');});
        item.classList.toggle('open',!open);
      });
    });
    // tapping a real destination link closes the menu (skip the accordion parent labels)
    navLinks.querySelectorAll('a').forEach(a=>{
      const p=a.parentElement;
      if(p.classList.contains('has-menu') && p.firstElementChild===a) return;
      a.addEventListener('click',()=>setOpen(false));
    });
    document.addEventListener('click',e=>{if(!nav.contains(e.target) && !(backdrop&&backdrop.contains(e.target))) setOpen(false);});
    addEventListener('resize',()=>{ if(!isMobile() && nav.classList.contains('open')) setOpen(false); });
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

  // ===== magnetic buttons — signature micro-interaction (desktop, motion-safe) =====
  if(fine && !reduce){
    const CAP=12, PULL=0.32;                       // max px travel + pull strength
    document.querySelectorAll('.btn, .nav-cta').forEach(el=>{
      let hov=false, down=false, x=0, y=0;
      const lift=()=> el.classList.contains('nav-cta') ? -1 : (el.classList.contains('btn-ghost')||el.classList.contains('btn-primary') ? -2 : 0);
      const render=()=>{ el.style.transform = 'translate('+x.toFixed(2)+'px,'+(y+(hov?lift():0)).toFixed(2)+'px) scale('+(down?0.96:1)+')'; };
      el.addEventListener('pointerenter',e=>{ if(e.pointerType==='touch') return; hov=true; });
      el.addEventListener('pointermove',e=>{
        if(e.pointerType==='touch' || !hov) return;
        const r=el.getBoundingClientRect();
        let dx=(e.clientX-(r.left+r.width/2))*PULL, dy=(e.clientY-(r.top+r.height/2))*PULL;
        x=Math.max(-CAP,Math.min(CAP,dx)); y=Math.max(-CAP,Math.min(CAP,dy));
        render();
      });
      el.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch') return; down=true; render(); });
      const up=()=>{ down=false; if(hov) render(); };
      el.addEventListener('pointerup',up);
      el.addEventListener('pointercancel',up);
      el.addEventListener('pointerleave',()=>{ hov=false; down=false; x=0; y=0; el.style.transform=''; }); // springs back via CSS transition
    });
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

  // (UI click/typing sounds removed)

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


  // ===== reliable fragment landing =====
  // When a page loads with a #hash (e.g. a "Get my free quote" button on another
  // page links to index.html#contact), browsers can fail to scroll to it because
  // smooth-scroll, the cross-page view transition, and the async font swap all
  // fight each other. We land on the target explicitly: once after layout settles,
  // and again once fonts finish (which can shift positions) — both instant, so it's
  // a clean arrival with no extra motion.
  function landOnHash(){
    if(!location.hash || location.hash.length < 2) return;
    let el; try{ el=document.getElementById(decodeURIComponent(location.hash.slice(1))); }catch(e){ return; }
    if(!el) return;
    const land=()=>{
      const root=document.documentElement, prev=root.style.scrollBehavior;
      root.style.scrollBehavior='auto';
      // reveal the destination instantly so you arrive on a fully-visible form,
      // not on content still waiting for the scroll-reveal observer
      el.classList.remove('pre');
      el.querySelectorAll && el.querySelectorAll('.pre').forEach(n=>n.classList.remove('pre'));
      el.scrollIntoView();
      root.style.scrollBehavior=prev;
    };
    requestAnimationFrame(()=>requestAnimationFrame(land));
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(land).catch(()=>{});
  }
  addEventListener('pageshow', landOnHash);  // fresh load / cross-page arrival (in-page clicks keep native smooth scroll)
