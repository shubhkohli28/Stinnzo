/* Illustrative engineering catalogue. Replace this table with verified production records. */
(() => {
  'use strict';
  const rows = [
    ['TS7','Octa-core',10,4,64,'In-Cell',true,true,true,true],
    ['T100','Quad-core',9,2,32,'IPS',false,false,false,false],
    ['T133','Quad-core',10,4,64,'In-Cell',true,true,false,true],
    ['MTK8163','Quad-core',9,2,32,'IPS',true,false,false,false],
    ['T9','Octa-core',13,8,128,'In-Cell',true,true,true,true],
    ['T5','Quad-core',10,4,64,'IPS',true,false,true,false],
    ['A100','Quad-core',9,2,32,'IPS',false,false,false,true],
    ['NWD8581','Octa-core',13,8,128,'In-Cell',true,true,true,true],
    ['RK3320','Quad-core',10,4,64,'IPS',true,false,false,true]
  ];
  const catalogue = rows.map(([processor,architecture,size,ram,storage,display,carplay,sim,surround,dsp]) => ({
    processor,architecture,size,ram,storage,display,carplay,sim,surround,dsp,androidAuto:carplay,
    frame:'Slimline',frameColor:'Graphite',boardColor:'Emerald',heatsink:'Linear fins',finish:'Brushed silver',
    bluetooth:true,gps:true,wifi:true,frontCamera:true,rearCamera:true,ports:'Dual USB + RCA',
    launcher:'Horizon',apps:'Maps + Music',startup:'Wordmark',brand:'STINNZO',packaging:'Luxury minimal'
  }));
  const concepts = {
    Diamond:{frame:'Sport',frameColor:'Champagne',finish:'Brushed silver',size:10},
    X80:{frame:'Slimline',frameColor:'Titanium',finish:'Brushed silver',size:13},
    TS7:{frame:'Touring',frameColor:'Graphite',finish:'Anodized red',ram:2,storage:32}
  };
  window.startConceptBuild=name=>{
    if(!Object.hasOwn(concepts,name))return;
    active={...copy(catalogue[0]),...concepts[name],concept:name};
    step=0;view='front';notice='Concept configuration · illustrative hardware';
  };
  const families = catalogue.map(r=>r.processor);
  const copy = o=>JSON.parse(JSON.stringify(o));
  const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const flag = b=>b?'Included':'—';
  const key='stinnzo.hardware.build.v1';
  let active = copy(catalogue[0]), sample = catalogue[0], comparison=['TS7','T100'];
  let step=0, view='front', selectedFilters={}, notice='', device;
  const steps=['Hardware','Exterior','Connectivity','Identity','Review'];
  const groups=[
    [['processor','Motherboard',families],['size','Display size',[9,10,13]],['ram','RAM',[2,4,8]],['storage','Storage',[32,64,128]],['display','Display panel',['IPS','In-Cell']]],
    [['frame','Frame profile',['Slimline','Touring','Sport']],['frameColor','Frame finish',['Graphite','Titanium','Champagne']],['boardColor','Motherboard color',['Emerald','Cobalt','Black']],['heatsink','Heatsink design',['Linear fins','Radial fins','Crosscut']],['finish','Heatsink finish',['Brushed silver','Black chrome','Copper','Anodized red']]],
    [['carplay','Wireless Apple CarPlay'],['androidAuto','Wireless Android Auto'],['bluetooth','Bluetooth'],['gps','GPS'],['wifi','Wi-Fi'],['sim','4G SIM'],['dsp','Digital signal processor'],['frontCamera','Front camera'],['rearCamera','Rear camera'],['surround','360° camera system'],['ports','Expansion ports',['Dual USB + RCA','USB-C + RCA','Dual USB + HDMI']]],
    [['launcher','Launcher',['Horizon','Instrument','Minimal']],['apps','Preinstalled apps',['Maps + Music','Maps + Music + Calls','Music only']],['startup','Startup logo',['Wordmark','Monogram','Minimal line']],['brand','Product branding','text'],['packaging','Packaging',['Luxury minimal','Metallic technology','Monochrome','Futuristic','Premium automotive']]]
  ];
  const units=(k,v)=>k==='size'?v+'″':k==='ram'||k==='storage'?v+' GB':v;
  function spec(c) {return [
    ['Processor',c.processor+' · '+c.architecture],['Display',c.size+'″ '+c.display],['RAM / storage',c.ram+' / '+c.storage+' GB'],
    ['Wireless',c.sim?'Wi-Fi + 4G SIM':'Wi-Fi'],['Wireless CarPlay',flag(c.carplay)],['Android Auto',flag(c.androidAuto)],
    ['Audio',c.dsp?'DSP audio':'Standard audio'],['Cameras',c.surround?'Front, rear + 360°':'Front + rear']
  ];}
  const labels = [...groups.flat()].reduce((a,[k,l])=>(a[k]=l,a),{});
  function title(kicker,title,desc=''){
    return '<div class="hw-heading"><div><span class="hw-kicker">'+kicker+'</span><h1>'+title+'</h1></div><p>'+desc+'</p></div>';
  }
  const badge='<span class="hw-badge">Demonstration data</span>';
  function stage(label,config){
    return '<div class="hw-stage"><div class="hw-caption"><span class="hw-kicker">'+label+'</span><b data-modelname>'+esc(config.concept||config.processor)+'</b><span class="hw-livevalue" aria-live="polite"></span></div><div class="hw-model" aria-label="Interactive 3D infotainment system"></div><div class="hw-stagebar"><div class="hw-view">'+['front','rear','inside','exploded'].map(v=>'<button data-view="'+v+'" aria-pressed="'+(v===view)+'">'+({front:'Front',rear:'Rear',inside:'Board',exploded:'Explode'}[v])+'</button>').join('')+'</div><div class="hw-zoom"><button data-spin aria-label="Rotate 30 degrees">↻</button><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="1" aria-label="Zoom in">+</button></div></div></div>';
  }
  function attachStage(root,cfg){
    device=window.mountDevice(root.querySelector('.hw-model'),cfg,{interactive:true});
    device.setView(view);
    let factor=1;
    root.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>showView(root,btn.dataset.view));
    root.querySelector('[data-spin]').onclick=()=>device.rotate(30);
    root.querySelectorAll('[data-zoom]').forEach(btn=>btn.onclick=()=>{
      factor=Math.min(1.45,Math.max(.65,factor+.15*Number(btn.dataset.zoom)));device.zoom(factor);
    });
  }
  function showView(root,v){ view=v;device.setView(v);root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v))); }
  function release(){if(device){device.destroy();device=null;}}
  const filters=[
    ['processor','Processor family',families],['size','Display size',[9,10,13]],['ram','RAM',[2,4,8]],['storage','Storage',[32,64,128]],
    ['display','Panel',['IPS','In-Cell']],['sim','Connectivity',['Wi-Fi only','Wi-Fi + 4G']],['carplay','CarPlay',['Included','Unavailable']],['surround','Cameras',['Front + rear','360° system']]
  ];
  function filterValue(c,k){return k==='sim'?(c.sim?'Wi-Fi + 4G':'Wi-Fi only'):k==='carplay'?(c.carplay?'Included':'Unavailable'):k==='surround'?(c.surround?'360° system':'Front + rear'):String(c[k]);}
  function explore(root){
    release();
    const matched=catalogue.filter(c=>Object.entries(selectedFilters).every(([k,v])=>!v||filterValue(c,k)===v));
    if(matched.length&&!matched.includes(sample))sample=matched[0];
    root.innerHTML='<section class="hw hw-explore">'+title('Product collection','Explore Androids.','Inspect nine sample hardware families and find a starting point for your build.')+
      '<details class="hw-filter"><summary>Filter collection <span>'+Object.values(selectedFilters).filter(Boolean).length+' active · '+matched.length+' families</span></summary><div class="hw-filters">'+filters.map(([k,l,values])=>'<label>'+l+'<select data-filter="'+k+'"><option value="">All</option>'+values.map(v=>'<option '+(String(v)===selectedFilters[k]?'selected':'')+' value="'+esc(v)+'">'+esc(units(k,v))+'</option>').join('')+'</select></label>').join('')+'<button data-clear>Clear filters</button></div></details>'+
      (matched.length?'<div class="hw-families" aria-label="Select a family">'+matched.map(c=>'<button data-family="'+c.processor+'" aria-pressed="'+(c===sample)+'">'+c.processor+'</button>').join('')+'</div><div class="hw-layout">'+stage('Collection preview',sample)+'<aside class="hw-pane">'+badge+'<h2>'+sample.processor+'</h2><p class="hw-prose">'+sample.architecture+' infotainment platform</p><dl class="hw-spec">'+spec(sample).slice(1).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><button class="hw-primary" data-start>Configure this family</button></aside></div>':'<div class="hw-empty"><h2>No matching families</h2><p>Clear a filter to see more sample configurations.</p><button data-clear>Reset filters</button></div>')+'</section>';
    const details=root.querySelector('details');
    function again(open){explore(root);root.querySelector('details').open=open;}
    root.querySelectorAll('[data-filter]').forEach(el=>el.onchange=()=>{selectedFilters[el.dataset.filter]=el.value;again(true);});
    root.querySelectorAll('[data-clear]').forEach(el=>el.onclick=()=>{selectedFilters={};again(true);});
    root.querySelectorAll('[data-family]').forEach(el=>el.onclick=()=>{sample=catalogue.find(c=>c.processor===el.dataset.family);view='front';again(details.open);});
    if(matched.length){
      attachStage(root,sample);
      root.querySelector('[data-start]').onclick=()=>{active=copy(sample);step=0;notice='';view='front';window.go('build');};
    }
  }
  function limits(k,v){
    const base=catalogue.find(c=>c.processor===active.processor);
    if(k==='ram'&&v>(base.architecture==='Quad-core'?4:8))return 'Quad-core demo boards support up to 4 GB RAM.';
    if(k==='storage'&&v===128&&active.ram<4)return '128 GB storage requires at least 4 GB RAM.';
    if(k==='surround'&&v&&(!base.surround||!active.rearCamera||!active.frontCamera))return '360° requires a compatible board and both cameras.';
    if(k==='sim'&&v&&!base.sim)return 'This sample board has no 4G modem.';
    if(['carplay','androidAuto'].includes(k)&&v&&!active.wifi)return 'Wireless projection requires Wi-Fi.';
    return '';
  }
  function change(k,val,root){
    const invalid=limits(k,val);if(invalid){notice=invalid;refreshControls(root);return;}
    active[k]=val;
    if(k==='processor')active.architecture=catalogue.find(c=>c.processor===val).architecture;
    const fixes=[];
    ['ram','storage','sim','surround','carplay','androidAuto'].forEach(key=>{
      if(limits(key,active[key])){active[key]=key==='ram'?4:key==='storage'?64:false;fixes.push(labels[key]);}
    });
    notice=fixes.length?'Adjusted for compatibility: '+fixes.join(', ')+'.':'';
    const nextView=['boardColor','processor','ram','storage'].includes(k)?'inside':['heatsink','finish','ports'].includes(k)?'rear':'front';
    const preview={...active};
    if(k==='launcher'||k==='apps'||k==='startup'){preview.carplay=false;preview.androidAuto=false;}
    if(k==='androidAuto'&&val)preview.carplay=false;
    device.update(preview); showView(root,nextView);
    root.querySelector('.hw-livevalue').textContent=labels[k]+' · '+(typeof val==='boolean'?(val?'Enabled':'Off'):units(k,val));
    root.querySelector('[data-modelname]').textContent=active.concept||active.processor;
    refreshControls(root);
  }
  function fields(){
    return groups[step].map(([k,l,opts])=>{
      if(opts==='text') return '<label class="hw-field">'+l+'<input data-brand maxlength="24" value="'+esc(active.brand)+'" placeholder="Brand wordmark"></label>';
      if(!opts){
        const blocked=limits(k,true);
        return '<label class="hw-toggle"><span>'+esc(l)+(blocked?'<small>'+esc(blocked)+'</small>':'')+'</span><input type="checkbox" data-toggle="'+k+'" '+(active[k]?'checked ':'')+(blocked?'disabled':'')+'><i></i></label>';
      }
      const reasons=new Set();
      return '<fieldset class="hw-field"><legend>'+esc(l)+'</legend><div class="hw-choices">'+opts.map(v=>{
        const reason=limits(k,v);if(reason)reasons.add(reason);
        return '<button data-field="'+k+'" data-value="'+esc(v)+'" aria-pressed="'+(v===active[k])+'" '+(reason?'disabled':'')+'>'+esc(units(k,v))+'</button>';
      }).join('')+'</div>'+[...reasons].map(s=>'<small>'+s+'</small>').join('')+'</fieldset>';
    }).join('');
  }
  function summary(){
    return '<div class="hw-summary"><h3>'+esc(active.brand||'Unbranded')+' '+esc(active.concept||active.processor)+'</h3>'+groups.map((items,i)=>'<details '+(i===0?'open':'')+'><summary>'+steps[i]+'</summary><dl class="hw-spec">'+items.map(([k,l])=>'<div><dt>'+l+'</dt><dd>'+esc(typeof active[k]==='boolean'?(active[k]?'Enabled':'Off'):units(k,active[k]))+'</dd></div>').join('')+'</dl></details>').join('')+'</div><div class="hw-actions"><button class="hw-primary" data-save>Save to device</button><button data-export>Export build</button></div>';
  }
  function refreshControls(root){
    const panel=root.querySelector('.hw-panelbody');
    const scroll=panel.scrollTop;
    panel.innerHTML=(step===4?summary():fields())+'<div class="hw-note" role="status">'+esc(notice)+'</div>';
    panel.scrollTop=scroll;
    panel.querySelectorAll('[data-field]').forEach(b=>b.onclick=()=>{const k=b.dataset.field;change(k,['size','ram','storage'].includes(k)?Number(b.dataset.value):b.dataset.value,root);});
    panel.querySelectorAll('[data-toggle]').forEach(b=>b.onchange=()=>change(b.dataset.toggle,b.checked,root));
    const brand=panel.querySelector('[data-brand]');
    if(brand)brand.oninput=()=>{active.brand=brand.value;device.update(active);showView(root,'front');};
    const save=panel.querySelector('[data-save]');
    if(save)save.onclick=()=>{
      try{localStorage.setItem(key,JSON.stringify(active));notice='Build saved on this device.';}
      catch{notice='Local storage is unavailable. Use Export build to keep a copy.';}
      refreshControls(root);root.querySelector('[data-load]').disabled=!savedBuild();
    };
    const exp=panel.querySelector('[data-export]');
    if(exp)exp.onclick=()=>{
      const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify({showroom:'STINNZO EXPERIENCE',schema:1,demonstration:true,configuration:active},null,2)],{type:'application/json'}));
      a.href=url;a.download='STINNZO-'+active.processor+'-configuration.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      notice='Configuration exported.'; refreshControls(root);
    };
  }
  function savedBuild(){try{const c=JSON.parse(localStorage.getItem(key));return c&&families.includes(c.processor)?c:null;}catch{return null;}}
  function builder(root){
    release();
    root.innerHTML='<section class="hw hw-build">'+title('Configuration studio',active.concept?'Build '+esc(active.concept)+'.':'Build My Android.',active.concept?'Concept exterior with configurable demonstration hardware.':'Shape the hardware, finish and interface of your own system.')+
    '<div class="hw-stepnav" aria-label="Configuration steps">'+steps.map((s,i)=>'<button data-step="'+i+'" aria-pressed="'+(step===i)+'">'+s+'</button>').join('')+'<button class="hw-load" data-load '+(savedBuild()?'':'disabled')+'>Load saved build</button></div>'+
    '<div class="hw-layout">'+stage(step===4?'Completed system':'Live assembly',active)+'<aside class="hw-pane hw-panel">'+badge+'<h2>'+steps[step]+'</h2><div class="hw-panelbody"></div>'+(step<4?'<button class="hw-primary hw-next" data-next>Continue to '+steps[step+1].toLowerCase()+'</button>':'')+'</aside></div></section>';
    attachStage(root,active);refreshControls(root);
    function goto(n){
      if(n===step)return;
      const direction=n>step?1:-1;
      step=n;notice='';
      if(n===4)showView(root,'front');
      root.querySelector('.hw-caption .hw-kicker').textContent=n===4?'Completed system':'Live assembly';
      root.querySelectorAll('[data-step]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
      const pane=root.querySelector('.hw-panel');
      pane.querySelector('h2').textContent=steps[n];
      refreshControls(root);
      pane.querySelector('.hw-panelbody').scrollTop=0;
      pane.querySelector('[data-next]')?.remove();
      if(n<4){
        const next=document.createElement('button');
        next.className='hw-primary hw-next';next.dataset.next='';
        next.textContent='Continue to '+steps[n+1].toLowerCase();
        next.onclick=()=>goto(step+1);pane.append(next);
      }
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        pane.getAnimations().forEach(a=>a.cancel());
        pane.animate([{opacity:.35,transform:'translateX('+direction*24+'px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
      }
    }
    root.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>goto(Number(b.dataset.step)));
    root.querySelector('[data-next]')?.addEventListener('click',()=>goto(step+1));
    root.querySelector('[data-load]').onclick=()=>{const saved=savedBuild();if(saved){active={...copy(catalogue.find(c=>c.processor===saved.processor)),...saved};step=4;view='front';notice='Loaded the last build saved on this device.';builder(root);}};
  }
  function compare(root){
    release(); const picks=comparison.map(id=>catalogue.find(c=>c.processor===id));
    const names=spec(catalogue[0]).map(s=>s[0]);
    root.innerHTML='<section class="hw hw-compare">'+title('Technology studio','Compare technology.','Select up to four model families to compare their sample configurations.')+
    '<div class="hw-families">'+catalogue.map(c=>'<button data-pick="'+c.processor+'" aria-pressed="'+comparison.includes(c.processor)+'" '+(!comparison.includes(c.processor)&&picks.length===4?'disabled':'')+'>'+c.processor+'</button>').join('')+'</div>'+
    (picks.length?'<div class="hw-tablewrap"><table><thead><tr><th scope="col">'+badge+'</th>'+picks.map(c=>'<th scope="col"><span class="hw-chip" aria-hidden="true"><i></i></span>'+c.processor+'</th>').join('')+'</tr></thead><tbody>'+names.map((l,i)=>'<tr><th scope="row">'+l+'</th>'+picks.map(c=>'<td>'+spec(c)[i][1]+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<div class="hw-empty"><h2>Select a model above.</h2></div>')+'</section>';
    root.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const id=b.dataset.pick;comparison=comparison.includes(id)?comparison.filter(x=>x!==id):comparison.concat(id);compare(root);});
  }
  window.hardwarePage=(route,root)=>{view='front';({build:builder,compare,explore}[route])(root);};
  window.resetHardwareSession=()=>{release();step=0;active=copy(catalogue[0]);sample=catalogue[0];selectedFilters={};comparison=['TS7','T100'];notice='';view='front';};
})();
