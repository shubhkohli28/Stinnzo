(() => {
  'use strict';
  const styles = {
    'Luxury minimal': {tone:'Obsidian', pattern:'Contour', type:'Editorial', foil:'Silver'},
    'Metallic technology': {tone:'Titanium', pattern:'Machined', type:'Technical', foil:'Graphite'},
    'Monochrome': {tone:'Ivory', pattern:'Plain', type:'Modern', foil:'Graphite'},
    'Futuristic': {tone:'Obsidian', pattern:'Circuit', type:'Technical', foil:'Lime'},
    'Premium automotive': {tone:'Sand', pattern:'Velocity', type:'Modern', foil:'Champagne'}
  };
  const tones={Obsidian:'#202322', Titanium:'#868a89', Ivory:'#e9e7dc', Sand:'#b8a58e', Forest:'#25443a'};
  const metals={Silver:'#e4e9e7',Graphite:'#323636',Champagne:'#efcd87',Lime:'#c5fd48'};
  const names=['Front','Rear','Side'];
  const featureGlyphs={
    'CarPlay':'<rect x="2" y="3" width="12" height="9" rx="2"/><path d="M6 15h4M8 12v3"/>',
    '360°':'<ellipse cx="8" cy="8" rx="7" ry="4"/><path d="m9 5 2 2-3 1"/>',
    'DSP':'<path d="M3 4v8m5-11v14m5-11v8"/>',
    'GPS':'<path d="M13 6c0 4-5 9-5 9S3 10 3 6a5 5 0 1 1 10 0Z"/><circle cx="8" cy="6" r="1.4"/>',
    '4G':'<path d="M2 13v-2m4 2V8m4 5V5m4 8V2"/>',
    'Wi-Fi':'<path d="M1 5c4-4 10-4 14 0M4 8c2.5-2.5 5.5-2.5 8 0m-5 3c.5-.5 1.5-.5 2 0"/><circle cx="8" cy="14" r=".65"/>'
  };
  const initial=()=>({style:'Luxury minimal',brand:'STINNZO',model:'Aurora A1',w:29,h:25,d:7,icons:['CarPlay','360°','DSP'],panels:Object.fromEntries(names.map(key=>[key,{...styles['Luxury minimal'],place:key==='Front'?'Right':'Hidden'}]))});
  const safe=t=>String(t).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
  const choice=(key,label,opts,val)=>`<label class="bx-field"><span>${label}</span><select data-box="${key}">${opts.map(v=>`<option ${v===val?'selected':''}>${safe(v)}</option>`).join('')}</select></label>`;
  function artwork(){
    const lines=Array.from({length:35},(_,i)=>`<path d="M0 ${50+i*.9} Q44 ${4-i*.45} 88 ${29+i*.5} T165 ${6+i*1.2}" stroke="hsl(${66+i*.08} 69% ${31+i*.95}%)"/>`).join('');
    return `<svg viewBox="0 0 178 110" aria-hidden="true"><path d="M6 3h162l7 4v91l-7 7H6l-5-5V9Z" fill="#79817d"/><rect x="2" y="3" width="168" height="99" rx="6" fill="#101314"/><svg x="9" y="9" width="154" height="82" viewBox="0 0 165 88"><rect width="165" height="88" fill="#181d19"/><g fill="none" stroke-width="1">${lines}</g><text x="8" y="18" font-family="Arial" font-size="10" fill="#f1f5e6">09:41</text></svg><text x="85" y="98" fill="#b4bbb5" text-anchor="middle" font-family="Arial" font-size="3" letter-spacing="1">STINNZO</text></svg>`;
  }
  // Replace this local adapter with a provider that returns the same panel patch.
  function designFromPrompt(prompt){
    const p=prompt.toLowerCase();
    const preset=/futur|circuit|cyber/.test(p)?'Futuristic':/mono|white|ivory/.test(p)?'Monochrome':/luxury|minimal/.test(p)?'Luxury minimal':/machined|metallic|technical|industrial/.test(p)?'Metallic technology':/sport|automotive|racing/.test(p)?'Premium automotive':null;
    const patch=preset?{...styles[preset]}:{};
    for(const [key,lex] of Object.entries({tone:{Obsidian:/black|obsidian|dark/,Ivory:/ivory|white|cream/,Titanium:/titanium|grey|gray/,Sand:/beige|sand/,Forest:/forest|dark green/},foil:{Silver:/silver/,Graphite:/graphite/,Champagne:/gold|champagne/,Lime:/lime|neon/},pattern:{Plain:/plain|no pattern|solid background/,Contour:/contour|wave/,Circuit:/circuit/,Velocity:/stripes?|speed/,Machined:/brushed|machined/},type:{Editorial:/serif|editorial/,Technical:/mono.spaced|technical type/,Modern:/sans|modern type/},place:{Hidden:/no product|hide product/,Right:/product.{0,12}right/,Left:/product.{0,12}left/,Centre:/cent(er|re)/}})){
      for(const [v,re] of Object.entries(lex))if(re.test(p))patch[key]=v;
    }
    const panel=/rear|back panel/.test(p)?'Rear':/side panel/.test(p)?'Side':/front panel/.test(p)?'Front':null;
    return {preset,patch,panel};
  }
  window.boxPage=root=>{
    let design=initial();
    try{const data=JSON.parse(localStorage.getItem('stinnzo.box.v1'));if(data&&names.every(n=>data.panels?.[n]))design=data;}catch{}
    let tab='Design',panel='Front',rx=-12,ry=-24;
    root.innerHTML=`<section class="bx-studio"><div class="bx-title"><div><p class="bx-kicker">Packaging atelier</p><h1>Build My Box<span>.</span></h1></div><div class="bx-title-meta">PRIVATE LABEL<br><b>Packaging studio</b></div></div><div class="bx-layout"><article class="bx-stage"><div class="bx-stage-meta"><span>Material preview</span><b data-bxsize></b></div><div class="bx-scene" tabindex="0" role="group" aria-label="Packaging preview. Drag or use arrow keys to rotate."><div class="bx-shadow"></div><div class="bx-object"></div></div><div class="bx-stage-bottom"><span>Drag to rotate</span><div class="bx-views">${['Perspective',...names].map(n=>`<button data-bview="${n}">${n}</button>`).join('')}</div></div></article><aside class="bx-inspector"><div class="bx-tabs">${['Design','Panels','Assistant'].map(n=>`<button data-btab="${n}">${n}</button>`).join('')}</div><div class="bx-controls"></div></aside></div></section>`;
    const q=s=>root.querySelector(s),object=q('.bx-object'),scene=q('.bx-scene'),controls=q('.bx-controls');
    const persist=()=>{try{localStorage.setItem('stinnzo.box.v1',JSON.stringify(design));}catch{}};
    const view=name=>{
      [rx,ry]=({Front:[0,0],Rear:[0,180],Side:[0,-90],Perspective:[-12,-24]})[name]||[rx,ry];
      rotation();root.querySelectorAll('[data-bview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bview===name));
    };
    function rotation(){object.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;}
    function panelArt(n,face) {
      const s=design.panels[n],light=['Ivory','Sand','Titanium'].includes(s.tone);
      const details=design.icons.map(i=>`<span><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">${featureGlyphs[i]||''}</svg>${safe(i)}</span>`).join('');
      return `<div class="bx-face bx-${face} bx-${s.pattern.toLowerCase()} bx-type-${s.type.toLowerCase()} bx-place-${s.place.toLowerCase()}" style="--bx-tone:${tones[s.tone]};--bx-ink:${light?'#171b19':'#f5f1e7'};--bx-foil:${metals[s.foil]}"><div class="bx-print"><b class="bx-mark">${safe(design.brand||'Brand')}</b><div class="bx-name">${safe(design.model||'Model')}</div>${n==='Rear'?'<div class="bx-rear-copy">Automotive infotainment system<br>Designed for in-car integration</div>':''}<div class="bx-illustration">${artwork()}</div><div class="bx-packbase"><span>ANDROID INFOTAINMENT</span><div class="bx-features">${details}</div></div></div></div>`;
    }
    function renderModel(){
      const max=Math.min(scene.clientWidth*.59,scene.clientHeight*.66,450);
      const ratio=max/Math.max(design.w,design.h);
      for(const k of ['w','h','d'])object.style.setProperty('--bx-'+k,(design[k]*ratio)+'px');
      object.innerHTML=panelArt('Front','front')+panelArt('Rear','rear')+panelArt('Side','left')+panelArt('Side','right')+`<div class="bx-face bx-top" style="--bx-tone:${tones[design.panels.Side.tone]}"></div><div class="bx-face bx-bottom" style="--bx-tone:${tones[design.panels.Side.tone]}"></div>`;
      q('[data-bxsize]').textContent=`${design.w} × ${design.h} × ${design.d} cm`;rotation();
    }
    let note='Describe a palette, finish, pattern or product placement. You can also name a single panel.',draft='';
    function renderControls(){
      root.querySelectorAll('[data-btab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.btab===tab));
      const s=design.panels[panel];
      if(tab==='Design'){
        controls.innerHTML=`<h2>Design direction</h2>${choice('style','Collection',Object.keys(styles),design.style)}<div class="bx-row"><label class="bx-field"><span>Brand</span><input data-box="brand" maxlength="24" value="${safe(design.brand)}"></label><label class="bx-field"><span>Model</span><input data-box="model" maxlength="26" value="${safe(design.model)}"></label></div><fieldset class="bx-dims"><legend>Box dimensions · cm</legend>${[['w','Width',18,45],['h','Height',14,38],['d','Depth',4,16]].map(([k,l,min,max])=>`<label>${l}<input type="number" data-box="${k}" min="${min}" max="${max}" step="0.1" value="${design[k]}"></label>`).join('')}</fieldset><div class="bx-field"><span>Feature icons</span><div class="bx-chips">${['CarPlay','360°','DSP','GPS','4G','Wi-Fi'].map(i=>`<button data-bicon="${i}" aria-pressed="${design.icons.includes(i)}">${i}</button>`).join('')}</div></div>`;
      }else if(tab==='Panels'){
        controls.innerHTML=`<h2>Panel artwork</h2>${choice('panel','Editing panel',names,panel)}<div class="bx-field"><span>Paper colour</span><div class="bx-swatches">${Object.entries(tones).map(([name,col])=>`<button title="${name}" aria-label="${name}" aria-pressed="${s.tone===name}" data-btone="${name}" style="--chip:${col}"></button>`).join('')}</div></div><div class="bx-row">${choice('pattern','Surface pattern',['Plain','Contour','Circuit','Velocity','Machined'],s.pattern)}${choice('type','Typography',['Editorial','Technical','Modern'],s.type)}</div><div class="bx-row">${choice('foil','Foil finish',Object.keys(metals),s.foil)}${choice('place','Product placement',['Right','Left','Centre','Hidden'],s.place)}</div>`;
      }else{
        controls.innerHTML=`<div class="bx-demo">Local template demo</div><h2>Design assistant</h2><p class="bx-chat" role="status">${safe(note)}</p><div class="bx-prompts">${['Black and silver luxury minimal','Ivory with graphite foil','Forest with champagne and contours'].map(p=>`<button data-bprompt="${p}">${p}</button>`).join('')}</div><form class="bx-form"><label class="bx-field"><span>Your design brief</span><textarea rows="3" required maxlength="400" placeholder="Try a minimal black box with silver foil…">${safe(draft)}</textarea></label><button class="bx-apply">Apply design</button></form>`;
      }
    }
    const fixed=e=>{
      const k=e.target.dataset.box,v=e.target.value;
      if(!k)return;
      if(k==='style'){design.style=v;for(const n of names)Object.assign(design.panels[n],styles[v]);view('Perspective');}
      else if(k==='panel'){panel=v;view(v);renderControls();return;}
      else if(['brand','model'].includes(k))design[k]=v;
      else if(['w','h','d'].includes(k)){if(e.type!=='change')return;design[k]=Math.min(+e.target.max,Math.max(+e.target.min,+v||design[k]));e.target.value=design[k];}
      else design.panels[panel][k]=v;
      renderModel();persist();
    };
    controls.addEventListener('input',e=>{if(e.target.matches('textarea'))draft=e.target.value;else if(['brand','model'].includes(e.target.dataset.box))fixed(e);});
    controls.addEventListener('change',fixed);
    root.querySelector('.bx-studio').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.btab){tab=b.dataset.btab;if(tab==='Panels')view(panel);renderControls();}
      else if(b.dataset.bview)view(b.dataset.bview);
      else if(b.dataset.btone){design.panels[panel].tone=b.dataset.btone;renderControls();renderModel();persist();}
      else if(b.dataset.bicon){const i=b.dataset.bicon;design.icons=design.icons.includes(i)?design.icons.filter(n=>n!==i):[...design.icons,i];renderControls();renderModel();persist();}
      else if(b.dataset.bprompt){draft=b.dataset.bprompt;apply(draft);}
    };
    function apply(str){
      const {patch,preset,panel:target}=designFromPrompt(str);
      if(Object.keys(patch).length){
        for(const n of target?[target]:names)Object.assign(design.panels[n],patch);
        if(preset)design.style=preset;
        note=`Applied ${Object.values(patch).join(' · ')} to ${target?target.toLowerCase()+' panel':'all panels'}.`;draft='';view(target||'Perspective');renderModel();persist();
      }else note='Try naming a paper colour, foil or pattern, such as “ivory with graphite foil on the front panel”.';
      renderControls();
    }
    controls.addEventListener('submit',e=>{e.preventDefault();apply(draft);});
    let pointer=null;
    scene.onpointerdown=e=>{pointer=[e.clientX,e.clientY,rx,ry];scene.setPointerCapture(e.pointerId);object.classList.add('bx-moving');};
    scene.onpointermove=e=>{if(!pointer)return;rx=Math.max(-75,Math.min(75,pointer[2]-(e.clientY-pointer[1])*.35));ry=pointer[3]+(e.clientX-pointer[0])*.45;rotation();root.querySelectorAll('[data-bview]').forEach(b=>b.setAttribute('aria-pressed','false'));};
    scene.onlostpointercapture=scene.onpointerup=()=>{pointer=null;object.classList.remove('bx-moving');};
    scene.onkeydown=e=>{const step={ArrowLeft:[0,-15],ArrowRight:[0,15],ArrowUp:[-10,0],ArrowDown:[10,0]}[e.key];if(step){e.preventDefault();rx=Math.max(-75,Math.min(75,rx+step[0]));ry+=step[1];rotation();}};
    renderControls();renderModel();view('Perspective');
    const observer=new ResizeObserver(()=>{if(scene.isConnected)renderModel();else observer.disconnect();});observer.observe(scene);
    return ()=>observer.disconnect();
  };
})();
