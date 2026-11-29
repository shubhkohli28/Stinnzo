/* STINNZO procedural hardware. All artwork is rendered from paths and geometry. */
(() => {
  let serial = 0;
  const escape = (s) => String(s ?? '').replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const on = v => v === true || /^(yes|on|enabled|wireless|included|true)$/i.test(v || '');
  const color = (v, fallback) => {
    if (/^#[0-9a-f]{3,8}$/i.test(v || '')) return v;
    const names = {black:'#242627',silver:'#b7b9b8',gunmetal:'#626867',champagne:'#bea684',gold:'#b69252',red:'#9c3232',rose:'#ad7870',emerald:'#346b4c',cobalt:'#315682',green:'#38614a',blue:'#405b79',graphite:'#424747',white:'#c7c4bc',bronze:'#87694c',copper:'#9b6548',titanium:'#898c89'};
    return Object.entries(names).find(([k])=> String(v).toLowerCase().includes(k))?.[1] || fallback;
  };
  
  const glyphs = {
    nav:'<path d="m12 2 8 19-8-4-8 4z"/>',
    music:'<path d="M8 17V6l11-3v12M8 9l11-3"/><ellipse cx="5" cy="18" rx="3" ry="2"/><ellipse cx="16" cy="16" rx="3" ry="2"/>',
    phone:'<path d="M5 3l4-1 2 6-3 2q2 5 6 6l3-3 5 3-1 4q-2 4-9 0T3 8z"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    wifi:'<path d="M2 8q10-9 20 0M6 12q6-6 12 0M10 16q2-2 4 0"/><circle cx="12" cy="19" r="1"/>',
    bt:'<path d="m5 6 13 12-6 4V2l6 4L5 18"/>',
    volume:'<path d="M2 9h5l5-4v14l-5-4H2zM16 8q4 4 0 8m3-11q7 7 0 14"/>'
  };
  const icon=(name,x,y,s=1,stroke='#e4e8dc')=>'<g transform="translate('+x+' '+y+') scale('+s+')" fill="none" stroke="'+stroke+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</g>';
  const svg=(body,view='0 0 800 445')=>'<svg aria-hidden="true" preserveAspectRatio="none" viewBox="'+view+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
  // Sweep closely spaced paths over offset ridges to produce a luminous, woven surface.
  function landscape(id) {
    let silk = '';
    for (let i=0;i<146;i++) {
      const t=i/145, d=[];
      for (let x=-24;x<=836;x+=7) {
        const u=x/800;
        const crest = 142*Math.exp(-Math.pow((u-.76-.10*t)/.265,2));
        const near = 55*Math.exp(-Math.pow((u-.24+.09*t)/.24,2));
        const wave = 24*Math.sin(u*8+1.7*t) + 7*Math.sin(u*16.2+t*3);
        const y=305+t*127-crest-near+wave-72*Math.sin(t*2.85+u*3.3)*Math.exp(-Math.pow((u-.67)/.74,2));
        d.push((d.length?'L':'M')+x+' '+y.toFixed(1));
      }
      silk+='<path d="'+d.join('')+'" opacity="'+(0.44+.48*Math.pow(Math.sin(Math.PI*t),.45)).toFixed(2)+'" />';
    }
    return '<defs><linearGradient id="sky'+id+'" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#10140f"/><stop offset=".48" stop-color="#182010"/><stop offset="1" stop-color="#070b08"/></linearGradient><linearGradient id="silk'+id+'"><stop stop-color="#27351c"/><stop offset=".14" stop-color="#697944"/><stop offset=".35" stop-color="#a2b76d"/><stop offset=".53" stop-color="#d8fa80"/><stop offset=".69" stop-color="#9dc852"/><stop offset=".88" stop-color="#587831"/><stop offset="1" stop-color="#324c23"/></linearGradient></defs><rect width="800" height="445" fill="url(#sky'+id+')"/><g stroke="url(#silk'+id+')" fill="none" stroke-width=".85">'+silk+'</g>';
  }
  let terrain;
  function screen(config) {
    const id='sx'+(++serial), brand=escape(config.brand||'STINNZO');
    terrain ||= landscape('WALLPAPER');
    const background=terrain.replaceAll('WALLPAPER',id);
    const isCP=on(config.carplay), isAA=!isCP && on(config.androidAuto);
    const face=String(config.launcher || 'Horizon');
    const titles=isCP?['Maps','Music','Phone','Apps']:isAA?['Navigate','Media','Calls','All apps']:['Navigation','Audio','Phone','Apps'];
    const system=isCP?'CarPlay':isAA?'Android Auto':face;
    const tile=(label,i)=>{
      const x=35+i*187;
      return '<g transform="translate('+x+' 350)"><rect width="172" height="62" rx="10" fill="#10170f" fill-opacity=".92" stroke="#a3b186" stroke-opacity=".27"/>'+icon(['nav','music','phone','grid'][i],15,20,.95,i===0?'#c9f580':'#d9dfcc')+'<text x="51" y="38" fill="#eff0e6" font-size="17">'+label+'</text></g>';
    };
    const status=(config.wifi!==false?icon('wifi',701,21,.78):'')+(config.bluetooth!==false?icon('bt',733,21,.78):'')+icon('volume',763,21,.78);
    const indicators=[config.sim?'4G LTE':'',config.surround?'360°':'',config.dsp?'DSP':'',config.gps?'GPS':''].filter(Boolean).join('   ·   ');
    const projectionPalette=isCP?['#409967','#b54f65','#37875e','#617482']:['#5c8bac','#856dae','#47796c','#52606b'];
    const projected=(label,i)=>'<g transform="translate('+(95+172*i)+' 191)"><rect width="88" height="88" rx="22" fill="'+projectionPalette[i]+'"/>'+icon(['nav','music','phone','grid'][i],23,22,1.8)+'<text x="44" y="118" text-anchor="middle" font-size="18" fill="#fff">'+label+'</text></g>';
    if(isCP||isAA) return svg('<g font-family="Arial, sans-serif">'+background+'<rect width="800" height="445" fill="#070d10" opacity=".64"/><text x="42" y="52" font-size="22" fill="#e6edda">09:41</text>'+status+'<text x="86" y="136" font-size="44" fill="#f4f5eb">'+system+'</text>'+titles.map(projected).join('')+'<rect x="362" y="411" width="76" height="4" rx="2" fill="#cccfc6"/></g>');
    const appTiles=titles.map((label,i)=>(i===0&&/music only/i.test(config.apps)||i===2&&config.apps&&!/calls/i.test(config.apps))?'':tile(label,i)).join('');
    const mode = /minimal|mono/i.test(face)?'opacity=".55"':'';
    return svg('<g font-family="Arial, sans-serif"><g '+mode+'>'+background+'</g><text x="36" y="40" font-size="14" font-weight="700" letter-spacing="2.2" fill="#e5ebdf">'+brand.toUpperCase()+'  /  '+escape(system.toUpperCase())+'</text>'+status+'<text x="30" y="171" font-size="114" fill="#f6f8e9" font-weight="300" letter-spacing="-6">09:41</text><text x="38" y="205" font-size="19" fill="#c8d2b8" letter-spacing=".6">Thursday, 4 February</text>'+appTiles+'<text x="762" y="71" text-anchor="end" font-size="11" fill="#b0bca9">'+indicators+'</text></g>');
  }
  function board(c) {
    const pcb=color(c.boardColor,'#294e40');
    let routes='', components='';
    for(let n=0;n<28;n++){
      const y=30+n*5, end=48+(n*37)%335;
      routes+='<path d="M0 '+y+'h'+end+'l30 30h92m22 0h100"/>';
    }
    const seed=Array.from(String(c.processor||'A')).reduce((v,ch)=>v+ch.charCodeAt(0),0);
    for(let n=0;n<74;n++){
      const x=28+(n*79+seed)%511, y=19+(n*37+seed)%193;
      components+='<rect x="'+x+'" y="'+y+'" width="'+(n%4?7:24)+'" height="'+(n%4?4:7)+'" fill="'+(n%3?'#aba78b':'#292c2d')+'"/>';
    }
    return svg('<rect width="560" height="240" rx="8" fill="'+pcb+'"/><g fill="none" stroke="#a9a669" stroke-width=".9" opacity=".67">'+routes+'</g>'+components+'<g stroke="#c8c3a3" stroke-dasharray="3 3" stroke-width="6" fill="#222625"><rect x="228" y="72" width="106" height="94"/><rect x="366" y="90" width="63" height="42"/><rect x="366" y="144" width="63" height="42"/></g><text x="281" y="123" fill="#dddcc4" text-anchor="middle" font-family="monospace" font-size="12">'+escape(c.processor||'STINNZO')+'</text><g fill="#d7d8c6" font-family="monospace" font-size="9" text-anchor="middle"><text x="398" y="115">'+escape(c.ram||4)+' GB</text><text x="398" y="170">'+escape(c.storage||64)+' GB</text></g>','0 0 560 240');
  }
  function rear(c) {
    const finish=color(c.finish,'#535852'), n=/fine|radial|dense/i.test(c.heatsink)?29:19;
    let fins='',ports='';
    for(let i=0;i<n;i++){
      const x=53+(i*452/n);
      fins+='<path d="M'+x+' 28v113l4-4V25z" fill="#161b1a"/><path d="M'+x+' 28v113" stroke="#c0c5bf" stroke-opacity=".68" stroke-width="1.8"/>';
    }
    if(/radial/i.test(c.heatsink)){
      fins='';
      for(let j=0;j<56;j++) {
        const a=Math.PI*2*j/56;
        fins+='<path d="M'+(280+Math.cos(a)*27)+' '+(83+Math.sin(a)*15)+'L'+(280+Math.cos(a)*219)+' '+(83+Math.sin(a)*57)+'" stroke="#aaa" stroke-width="2"/>';
      }
    } else if(/crosscut/i.test(c.heatsink)){
      for(let y=43;y<139;y+=17) fins+='<rect x="46" y="'+y+'" width="461" height="5" fill="#191f1c"/>';
    }
    for(let i=0;i<(/dual|extended|advanced/i.test(c.ports)?7:5);i++) {
      ports+='<rect x="'+(35+i*65)+'" y="161" width="49" height="30" rx="2" fill="#191c19" stroke="#8d948a"/>';
      for(let j=0;j<8;j++) ports+='<rect x="'+(38+i*65+j*5.5)+'" y="165" width="2" height="17" fill="#aaad98"/>';
    }
    return svg('<rect width="560" height="220" rx="8" fill="'+finish+'"/><rect x="21" y="15" width="516" height="134" rx="8" fill="#343a36"/>'+fins+ports+'<text x="525" y="206" fill="#e0e3d8" font-size="10" text-anchor="end" font-family="monospace">'+escape(c.processor||'STINNZO')+'   /   '+escape(c.ports||'I/O')+'</text>'+[[12,12],[548,12],[12,208],[548,208]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="#222"/><path d="m'+(x-2)+' '+(y+2)+' 4 -4" stroke="#b8bbb1"/>').join(''),'0 0 560 220');
  }
  function deviceHTML(c={}) {
    return '<div class="mdl-stage" role="img" aria-label="Procedural three-dimensional infotainment system"><div class="mdl-float"><div class="mdl-rotor"><div class="mdl-body"><div class="mdl-ply mdl-housing"></div><div class="mdl-ply mdl-rear">'+rear(c)+'</div><div class="mdl-ply mdl-board">'+board(c)+'</div><div class="mdl-ply mdl-frame"></div><div class="mdl-ply mdl-lcd">'+screen(c)+'</div><div class="mdl-ply mdl-glass"><i class="mdl-lens"></i><span>'+escape(c.brand||'STINNZO')+'</span></div></div></div></div><div class="mdl-ground"></div></div>';
  }
  function mountDevice(el,config={},options={}) {
    el.innerHTML=deviceHTML(config);
    let c={...config}, yaw=options.hero?-19:-13, pitch=options.hero?9:4, zoom=1, mode='front', start;
    const stage=el.querySelector('.mdl-stage'), rotor=stage.querySelector('.mdl-rotor');
    stage.classList.toggle('mdl-hero',!!options.hero);
    stage.classList.toggle('mdl-interactive',options.interactive!==false);
    function pose(){
      rotor.style.setProperty('--mdl-y',yaw+'deg');
      rotor.style.setProperty('--mdl-x',pitch+'deg');
      stage.style.setProperty('--mdl-zoom',zoom);
    }
    function materials(){
      stage.style.setProperty('--mdl-metal',color(c.frameColor,'#82877e'));
      stage.style.setProperty('--mdl-round',/squar|angular|sport/i.test(c.frame)?'1.2%':/touring/i.test(c.frame)?'5%':'3.3%');
      const size=parseFloat(c.size)||10;
      stage.style.setProperty('--mdl-size',size>=13?'1.07':size<=9?'.91':'1');
      stage.style.setProperty('--mdl-chroma',/ips/i.test(c.display)?'.79':'1');
    }
    function setView(v){
      mode=v;
      stage.classList.toggle('mdl-separated',v==='exploded'||v==='inside');
      stage.classList.toggle('mdl-inside',v==='inside');
      yaw=v==='rear'?161:v==='inside'?55:v==='exploded'?-42:options.hero?-19:-13;
      pitch=v==='rear'?-7:v==='inside'?-12:v==='exploded'?-14:options.hero?9:4;
      pose();
    }
    function down(e){
      if(options.interactive===false)return;
      start=[e.clientX,e.clientY,yaw,pitch];stage.setPointerCapture(e.pointerId);stage.classList.add('mdl-drag');
    }
    function move(e){
      if(!start)return;
      yaw=start[2]+(e.clientX-start[0])*.48;pitch=Math.max(-70,Math.min(70,start[3]-(e.clientY-start[1])*.35));pose();
    }
    function up(){start=null;stage.classList.remove('mdl-drag');}
    stage.addEventListener('pointerdown',down);stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
    pose();materials();
    return {
      update(next={}){const previous=c;c={...c,...next};materials();
        if(['boardColor','processor','ram','storage'].some(k=>previous[k]!==c[k]))stage.querySelector('.mdl-board').innerHTML=board(c);
        if(['processor','heatsink','finish','ports'].some(k=>previous[k]!==c[k]))stage.querySelector('.mdl-rear').innerHTML=rear(c);
        if(['carplay','androidAuto','launcher','brand','startup','apps','gps','surround','dsp','sim','wifi','bluetooth'].some(k=>previous[k]!==c[k]))stage.querySelector('.mdl-lcd').innerHTML=screen(c);
        stage.querySelector('.mdl-glass span').textContent=c.brand||'STINNZO';
      },setView,rotate(deg){yaw+=Number(deg)||0;pose();},zoom(factor){zoom=Math.max(.6,Math.min(1.6,Number(factor)||1));pose();},
      destroy(){stage.removeEventListener('pointerdown',down);stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerup',up);stage.removeEventListener('pointercancel',up);stage.remove();}
    };
  }
  Object.assign(window,{deviceHTML,mountDevice});
})();
