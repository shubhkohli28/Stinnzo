(() => {
  "use strict";
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
    navigation: '<path d="m20 3-6 18-3-8-8-3z"/>',
    music: '<path d="M9 17V6l11-2v11M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
    phone: '<path d="m6 3 3 5-2 3c2 3 3 4 6 6l3-2 5 3c-1 3-2 4-5 3C8 19 2 11 3 6z"/>',
    dsp: '<path d="M4 5v5m0 4v5m8-16v10m0 4v4m8-18v3m0 4v11M1 10h6m2 3h6m2-7h6"/>',
    camera: '<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
    reverse: '<path d="m4 8 3-5h10l3 5 1 10H3zM3 10h18m-15 4h2m8 0h2M5 18v3m14-3v3"/>',
    split: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M14 4v16"/>',
    apps: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    settings: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    play: '<path d="m8 4 13 8-13 8z" fill="currentColor"/>', pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
    next:'<path d="m5 5 10 7-10 7zM19 5v14"/>', prev:'<path d="m19 5-10 7 10 7zM5 5v14"/>',
    wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
    battery:'<rect x="2" y="6" width="18" height="12" rx="2"/><path d="M22 10v4M5 9h12v6H5z"/>',
    route:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7c5 0 5-8 0-8H9c-4 0-4-4 0-4h7"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+paths[name]+'</svg>';
  const modes=['Android','CarPlay','Android Auto'];
  const launchers=['Horizon','Orbit','Mono'];
  const apps={navigation:'Navigation',music:'Music',phone:'Bluetooth calling',dsp:'Equalizer',camera:'360° camera',reverse:'Reverse camera',split:'Split screen',settings:'Settings'};
  const tracks=[['Night Passage','Obsidian Sessions',110],['Silverline','Transit Studies',130.81],['The Long Way','Studio Afterhours',98]];
  const destinations=['Expo entrance','Airport terminal','Studio garage'];
  const roads=['Convention Avenue','Terminal Road','Sector 21 Road'];
  const bands=['60','250','1k','4k','12k'];
  const presets={Balanced:[0,0,0,0,0],Drive:[3,1,-1,2,3],Vocal:[-2,-1,3,2,0]};
  const coords=[[187,196],[240,168],[279,194],[367,140],[450,188],[502,154],[568,193]];
  const alternates=[coords,[[187,196],[240,168],[279,194],[367,140],[317,112],[375,76],[441,111]],[[187,196],[240,168],[270,147],[217,115],[286,75],[233,43]]];
  function scenery(s,small=false){
    const points=alternates[s.dest], path=points.map(p=>p.join(',')).join(' '), stop=points.at(-1), pos=Math.min(points.length-1,s.distance*(points.length-1)), i=Math.floor(pos), part=pos-i, a=points[i], b=points[Math.min(i+1,points.length-1)], x=a[0]+(b[0]-a[0])*part,y=a[1]+(b[1]-a[1])*part;
    let blocks='';
    for(let j=-6;j<7;j++)for(let k=-3;k<8;k++){let px=340+j*66+k*50,py=40+j*38-k*31;blocks+='<path d="M'+px+' '+py+'l55 32 40-24-55-32z" fill="'+(['#263832','#2a3c35','#22372f','#293d35'][Math.abs(j*23+k*17)%4])+'" stroke="#35483d" stroke-width="1"/>';}
    return '<svg class="sx-mapart" viewBox="0 0 720 280" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustrated simulation map of the expo district"><rect width="720" height="280" fill="#17251f"/>'+blocks+'<path d="M-100 78 207 265 514 77 803 250M77-40 515 228 770 68" fill="none" stroke="#4c594b" stroke-width="10"/><path d="M-100 78 207 265 514 77 803 250M77-40 515 228 770 68" fill="none" stroke="#b0aa87" opacity=".46" stroke-width="2"/><g fill="#adbbab" font-size="10" font-family="Arial,sans-serif" letter-spacing="1.6"><text x="117" y="104">DWARKA</text><text x="442" y="57">SECTOR 25</text><text x="505" y="235">EXPO DISTRICT</text></g><polyline points="'+path+'" fill="none" stroke="#17251f" stroke-width="11" stroke-linejoin="round"/><polyline points="'+path+'" fill="none" stroke="#d1f187" stroke-width="5" stroke-linejoin="round"/><circle cx="'+stop[0]+'" cy="'+stop[1]+'" r="6" fill="#fff" stroke="#2a3b29" stroke-width="3"/><g transform="translate('+x+' '+y+')"><circle r="16" fill="#cfef84" opacity=".18"/><path d="m0-10 8 17-8-4-8 4z" fill="#d6ff98" stroke="#223025" stroke-width="2"/></g></svg>';
  }
  function cameraArt(s,reverse){
    if(!reverse){
      const rotation={Front:0,Right:90,Rear:180,Left:270}[s.angle];
      return '<svg viewBox="0 0 640 265" class="sx-camera-art" aria-label="Illustrated overhead camera simulation"><defs><pattern id="sx-floor" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24" fill="none" stroke="#414641" stroke-width=".7"/></pattern></defs><rect width="640" height="265" fill="#252a27"/><rect width="640" height="265" fill="url(#sx-floor)"/><g stroke="#a9aaa2" stroke-width="3" fill="none"><path d="M100 20v225h105V20m225 0v225h105V20"/></g><g transform="translate(320 134) rotate('+rotation+')"><path d="m-19-46-57-93H76L19-46z" fill="#d3f98a" opacity=".22"/><path d="M-50-110q50-29 100 0m-84 24q34-18 68 0" fill="none" stroke="#d3f98a"/></g><g transform="translate(320 134)"><rect x="-23" y="-54" width="46" height="108" rx="14" fill="#a9ada9" stroke="#f3f4ee"/><path d="m-18-28 6 23h24l6-23q-18-8-36 0m1 55 5-15h24l5 15q-17 6-34 0" fill="#26332c"/><rect x="-14" y="-3" width="28" height="14" rx="3" fill="#778278"/></g></svg>';
    }
    const offset=s.steer*0.8;
    return '<svg viewBox="0 0 640 265" class="sx-camera-art" aria-label="Illustrated rear view with steering guides"><defs><linearGradient id="sx-garage" x2="0" y2="1"><stop stop-color="#555951"/><stop offset="1" stop-color="#262c29"/></linearGradient></defs><rect width="640" height="265" fill="#383e39"/><path d="M0 0h640l-115 99H115z" fill="#222924"/><path d="M0 265V165l115-66h410l115 66v100" fill="url(#sx-garage)"/><path d="M70 0h18v128H70zm485 0h18v128h-18z" fill="#86877c"/><g stroke="#b3b2a0" stroke-width="2"><path d="M0 218 204 105m75 0L76 265m277-160 148 160m103 0L441 105"/></g><g stroke-width="4" fill="none"><path d="M147 250Q175 208 '+(233+offset)+' 151m260 99Q465 208 '+(407+offset)+' 151" stroke="#deec87"/><path d="M147 250h346" stroke="#e47c67"/><path d="M185 211h268" stroke="#eacc83"/><path d="M'+(233+offset)+' 151h174" stroke="#b9ec87"/></g></svg>';
  }
  const btn=(act,label,content=label,cls='',selected='')=>'<button type="button" data-sx="'+act+'" aria-label="'+label+'" class="'+cls+'" '+selected+'>'+content+'</button>';
  const choices=(items,current,fn)=>items.map((t,i)=>btn(fn+':'+i,t,t,'sx-chip', 'aria-pressed="'+(t===current)+'"')).join('');
  window.simPage=function(root){
    let s={app:'home',mode:'Android',launcher:'Horizon',track:0,playing:false,elapsed:0,dest:0,guiding:false,distance:0,angle:'Front',steer:0,vol:35,brightness:100,eq:presets.Balanced.slice(),preset:'Balanced',number:'',call:'',boot:false};
    let ctx=null,pulse=0,gain,filters=[],bootTimer,observer;
    function sound(){
      if(!s.playing)return;
      try{
        if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();let output=gain;
          filters=bands.map((name,i)=>{const f=ctx.createBiquadFilter();f.type='peaking';f.frequency.value=[60,250,1000,4000,12000][i];f.Q.value=.8;output.connect(f);output=f;return f});output.connect(ctx.destination);}
        ctx.resume().catch(()=>{});gain.gain.value=s.vol*.0014;filters.forEach((f,i)=>f.gain.value=s.eq[i]);
        const t=ctx.currentTime;
        [1,1.5,2].forEach((ratio,i)=>{const osc=ctx.createOscillator(),env=ctx.createGain();osc.type='sine';osc.frequency.value=tracks[s.track][2]*[1,1.12246,1.25992,1.4983][Math.floor(pulse/4)%4]*ratio;env.gain.setValueAtTime(.001,t+i*.16);env.gain.exponentialRampToValueAtTime(.27,t+i*.16+.06);env.gain.exponentialRampToValueAtTime(.001,t+.85+i*.16);osc.connect(env);env.connect(gain);osc.start(t+i*.16);osc.stop(t+.9+i*.16);osc.onended=()=>{osc.disconnect();env.disconnect()};});pulse++;
      }catch{}
    }
    const drawer=()=>'<div class="sx-grid">'+Object.entries(apps).map(([k,v])=>btn('app:'+k,v,icon(k)+'<span>'+v+'</span>','sx-appbutton')).join('')+'</div>';
    const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
    const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    function media(compact){
      let t=tracks[s.track];
      return '<div class="sx-media '+(compact?'sx-compact':'')+'"><div class="sx-record '+(s.playing?'spinning':'')+'"><i></i></div><div class="sx-song"><small>STUDIO RADIO</small><h3>'+t[0]+'</h3><p>'+t[1]+'</p><div class="sx-playkeys">'+btn('prev','Previous track',icon('prev'))+btn('play',s.playing?'Pause music':'Play music',icon(s.playing?'pause':'play'),'sx-accent')+btn('next','Next track',icon('next'))+'</div></div></div>'+(compact?'':'<label class="sx-range">Track position <output data-elapsed>'+time(s.elapsed)+' / 2:30</output><input aria-label="Track position" data-slide="seek" type="range" min="0" max="149" value="'+s.elapsed+'"></label>');
    }
    function mapPanel(compact){
      return '<div class="sx-map">'+scenery(s,compact)+'<div class="sx-mapcaption"><span>'+icon('route')+'</span><div><small>'+(s.guiding?'GUIDANCE ACTIVE':s.distance===1?'ARRIVED':'ROUTE PREVIEW')+'</small><strong>'+destinations[s.dest]+'</strong></div></div></div>';
    }
    function content(){
      if(s.boot)return '<div class="sx-boot"><strong>STINNZO</strong><span>Starting cockpit</span><i></i></div>';
      if(s.app==='home'){
        if(s.mode==='CarPlay')return '<div class="sx-cphome"><div class="sx-home-line"><h3>CarPlay</h3><span>Connected interface demo</span></div>'+drawer()+'</div>';
        if(s.mode==='Android Auto'||s.launcher==='Orbit')return '<div class="sx-home-line"><h3>'+(s.mode==='Android Auto'?'Android Auto':'Orbit')+'</h3>'+btn('app:apps','Open app drawer','All apps','sx-chip')+'</div><div class="sx-split">'+mapPanel(true)+media(true)+'</div>';
        if(s.launcher==='Mono')return '<div class="sx-monohome"><div><small>MONO LAUNCHER</small><h3>'+clock()+'</h3></div><div>'+['navigation','music','phone','apps'].map(k=>btn('app:'+k,apps[k]||'All apps',icon(k)+(apps[k]||'All apps'),'sx-monokey')).join('')+'</div></div>';
        return '<div class="sx-home-line"><div><small>HORIZON LAUNCHER</small><h3>Drive overview</h3></div>'+btn('app:apps','Open app drawer','All apps','sx-chip')+'</div><div class="sx-split"><div class="sx-maplink">'+mapPanel(true)+btn('app:navigation','Open navigation','Open navigation','sx-mapopen')+'</div>'+media(true)+'</div>';
      }
      if(s.app==='apps')return '<div class="sx-home-line"><h3>Applications</h3></div>'+drawer();
      if(s.app==='music')return media(false);
      if(s.app==='split')return '<div class="sx-home-line"><h3>Split screen</h3>'+btn('guide','Toggle guidance',s.guiding?'Stop guidance':'Start guidance','sx-chip')+'</div><div class="sx-split">'+mapPanel(true)+media(true)+'</div>';
      if(s.app==='navigation')return '<div class="sx-home-line"><label>Destination <select data-choose="destination">'+destinations.map((d,i)=>'<option value="'+i+'" '+(s.dest===i?'selected':'')+'>'+d+'</option>').join('')+'</select></label>'+btn('guide','Toggle guidance',s.guiding?'Stop guidance':'Start guidance','sx-chip')+'</div>'+mapPanel(false)+'<div class="sx-routefoot"><span>'+roads[s.dest]+'</span><span>'+((1-s.distance)*[2.4,6.8,3.6][s.dest]).toFixed(1)+' km remaining</span></div>';
      if(s.app==='phone'){
        if(s.call)return '<div class="sx-call"><span>'+icon('phone')+'</span><small>SIMULATED CALL IN PROGRESS</small><h3>'+s.call+'</h3>'+btn('hang','End simulated call','End call','sx-chip')+'</div>';
        return '<div class="sx-home-line"><h3>Bluetooth calling</h3><small>DEMO HANDSET</small></div><div class="sx-phone"><div class="sx-contacts"><span>Contacts</span>'+['Studio desk','Service team','Expo host'].map((t,i)=>btn('contact:'+i,'Call '+t,icon('phone')+t)).join('')+'</div><div><div class="sx-number">'+(s.number||'Dial a number')+'</div><div class="sx-dial">'+['1','2','3','4','5','6','7','8','9','Clear','0','Call'].map(v=>btn('digit:'+v,v,v,'',v==='Call'&&!s.number?'disabled':'')).join('')+'</div></div></div>';
      }
      if(s.app==='dsp')return '<div class="sx-home-line"><h3>Audio equalizer</h3><small>5-BAND DSP</small></div><div class="sx-choices">'+choices(Object.keys(presets),s.preset,'preset')+'</div><div class="sx-bands">'+bands.map((n,i)=>'<label class="sx-range">'+n+' Hz <output>'+s.eq[i]+' dB</output><input aria-label="'+n+' Hz gain" type="range" min="-9" max="9" value="'+s.eq[i]+'" data-slide="band'+i+'"></label>').join('')+'</div>';
      if(s.app==='camera'||s.app==='reverse'){const rev=s.app==='reverse';return '<div class="sx-home-line"><h3>'+apps[s.app]+'</h3>'+btn('app:'+(rev?'camera':'reverse'),rev?'360° overview':'Rear view',rev?'360° overview':'Rear view','sx-chip')+'</div>'+cameraArt(s,rev)+(rev?'<label class="sx-range">Steering angle <output>'+s.steer+'°</output><input aria-label="Steering angle" type="range" min="-35" max="35" value="'+s.steer+'" data-slide="steer"></label>':'<div class="sx-choices">'+choices(['Front','Right','Rear','Left'],s.angle,'angle')+'</div>');}
      return '<div class="sx-home-line"><h3>Settings</h3>'+btn('boot','Replay startup','Replay startup','sx-chip')+'</div><div class="sx-settings"><small>ANDROID LAUNCHER</small><div class="sx-choices">'+choices(launchers,s.launcher,'launcher')+'</div>'+[['vol','Audio volume',0,s.vol],['brightness','Screen brightness',55,s.brightness]].map(([k,l,min,v])=>'<label class="sx-range">'+l+'<output>'+v+'%</output><input aria-label="'+l+'" type="range" data-slide="'+k+'" min="'+min+'" max="100" value="'+v+'"></label>').join('')+'</div>';
    }
    function paint(){
      root.innerHTML='<section class="sx"><header class="sx-header"><div><small class="sx-overline">SOFTWARE STUDIO</small><h1>Experience Android<span>.</span></h1></div><p>Take the driver’s seat. Explore the software directly on the display.</p></header><div class="sx-shell"><div class="sx-top"><span class="sx-label">Cockpit interface</span><div class="sx-modes">'+choices(modes,s.mode,'mode')+'</div></div><div class="sx-device"><div class="sx-glass" style="filter:brightness('+s.brightness+'%)"><div class="sx-status"><span>'+s.mode+' <b> / </b> '+(apps[s.app]||({home:'Home',apps:'Apps'}[s.app]))+'</span><span>'+icon('wifi')+icon('battery')+' <time>'+clock()+'</time></span></div><div class="sx-view">'+content()+'</div><nav class="sx-dock" aria-label="Simulator applications">'+[['home','Home'],['navigation','Maps'],['music','Music'],['phone','Calls'],['camera','Camera'],['apps','Apps']].map(([k,t])=>btn('app:'+k,t,icon(k)+'<span>'+t+'</span>','sx-dockkey','aria-pressed="'+(s.app===k)+'"')).join('')+'</nav></div><div class="sx-wordmark">STINNZO</div></div><footer class="sx-foot"><span>Interactive simulation · Local demo content</span>'+btn('app:settings','Open simulator settings',icon('settings')+' Cockpit settings','sx-setting')+'</footer></div></section>';
    }
    function dispatch(action){
      let [k,v]=action.split(':'),i=Number(v);
      if(k==='app'){s.boot=false;s.app=v;}
      if(k==='mode'){s.mode=modes[i];s.app='home';s.boot=false;}
      if(k==='launcher'){s.launcher=launchers[i];s.mode='Android';s.app='home';}
      if(k==='play'){s.playing=!s.playing;if(s.playing)sound();else if(gain)gain.gain.value=0;}
      if(k==='next'||k==='prev'){s.track=(s.track+(k==='next'?1:tracks.length-1))%tracks.length;s.elapsed=0;sound();}
      if(k==='guide'){s.guiding=!s.guiding;if(s.guiding&&s.distance>=1)s.distance=0;}
      if(k==='angle')s.angle=['Front','Right','Rear','Left'][i];
      if(k==='preset'){s.preset=Object.keys(presets)[i];s.eq=presets[s.preset].slice();filters.forEach((f,j)=>f.gain.value=s.eq[j]);}
      if(k==='contact')s.call=['Studio desk','Service team','Expo host'][i];
      if(k==='digit'){if(v==='Clear')s.number='';else if(v==='Call'){if(s.number)s.call=s.number;}else s.number=(s.number+v).slice(0,16);}
      if(k==='hang'){s.call='';s.number='';}
      if(k==='boot'){s.boot=true;clearTimeout(bootTimer);bootTimer=setTimeout(()=>{s.boot=false;s.app='home';if(root.querySelector('.sx'))paint();},1800);}
      paint();
    }
    function click(event){let target=event.target.closest('[data-sx]');if(target)dispatch(target.dataset.sx);}
    function change(event){if(event.target.dataset.choose==='destination'){s.dest=Number(event.target.value);s.guiding=false;s.distance=0;paint();}}
    function slide(event){
      let t=event.target,k=t.dataset.slide;if(!k)return;
      let v=Number(t.value),out=t.parentElement.querySelector('output');
      if(k.startsWith('band')){s.eq[Number(k.slice(4))]=v;s.preset='Custom';out.textContent=v+' dB';root.querySelectorAll('[data-sx^="preset:"]').forEach(b=>b.setAttribute('aria-pressed','false'));if(filters.length)filters[Number(k.slice(4))].gain.value=v;}
      else if(k==='seek'){s.elapsed=v;out.textContent=time(v)+' / 2:30';}
      else if(k==='steer'){s.steer=v;out.textContent=v+'°';root.querySelector('.sx-camera-art').outerHTML=cameraArt(s,true);}
      else {s[k]=v;out.textContent=v+'%';if(k==='vol'&&gain)gain.gain.value=s.playing?v*.0014:0;if(k==='brightness')root.querySelector('.sx-glass').style.filter='brightness('+v+'%)';}
    }
    paint();
    root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('input',slide);
    const tick=setInterval(()=>{
      if(!root.isConnected||!root.querySelector('.sx')){dispose();return;}
      root.querySelector('.sx-status time').textContent=clock();
      if(s.playing){s.elapsed++;if(s.elapsed===150){s.track=(s.track+1)%tracks.length;s.elapsed=0;paint();}sound();const seek=root.querySelector('[data-slide="seek"]');if(seek){seek.value=s.elapsed;root.querySelector('[data-elapsed]').textContent=time(s.elapsed)+' / 2:30';}}
      if(s.guiding){s.distance=Math.min(1,s.distance+.035);if(s.distance===1)s.guiding=false;const map=root.querySelector('.sx-map');if(map){map.outerHTML=mapPanel(false);let d=root.querySelector('.sx-routefoot span:last-child');if(d)d.textContent=((1-s.distance)*[2.4,6.8,3.6][s.dest]).toFixed(1)+' km remaining';if(!s.guiding)paint();}}
    },1000);
    function dispose(){clearInterval(tick);clearTimeout(bootTimer);observer?.disconnect();root.removeEventListener('click',click);root.removeEventListener('change',change);root.removeEventListener('input',slide);if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});}
    observer=new MutationObserver(()=>{if(!root.querySelector('.sx'))dispose()});observer.observe(root,{childList:true});return dispose;
  };
})();
