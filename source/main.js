const main = document.querySelector('#main'), menu = document.querySelector('#menu');
const rooms = [
  ['explore','Explore Androids','Model gallery','Explore sample infotainment systems.'],
  ['build','Build My Android','Hardware configurator','Choose each component of your system.'],
  ['sim','Experience Android','Software simulator','Take the interface for a test drive.'],
  ['compare','Compare Technology','Technical comparison','Inspect up to four systems side by side.'],
  ['box','Build My Box','Packaging studio','Design a signature retail package.'],
  ['oem','OEM & ODM Studio','Private label','Develop a system for your brand.']
];
const icon=(p)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const gridIcon=icon('<rect x="3" y="3" width="6" height="6"/><rect x="15" y="3" width="6" height="6"/><rect x="3" y="15" width="6" height="6"/><rect x="15" y="15" width="6" height="6"/>');
const fullIcon=icon('<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>');
const chevron=(right)=>icon('<path d="m'+(right?'9 6 6 6-6 6':'15 6-6 6 6 6')+'"/>');
const logo='<span class="wordmark"><svg viewBox="0 0 38 30" aria-hidden="true"><path fill="#c2f66e" d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z"/></svg>STINNZO</span>';
let cleanPage=null,route='',heroDevice=null,slide=0,noticeTimer,idleTimer,sleeping=false;

function toast(msg){const n=document.querySelector('#notice');n.textContent=msg;n.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.classList.remove('show'),3200)}
function header(){document.querySelector('#top').innerHTML='<button class="brand" onclick="go(\'home\')" aria-label="STINNZO Experience home">'+logo+'<span class="brandline"></span><span class="exp">EXPERIENCE</span></button><div class="top-actions"><span class="event-name"><i></i> BHARAT MOBILITY GLOBAL EXPO 2027</span><button class="menubtn" onclick="openMenu()">'+gridIcon+'<span>Experiences</span></button><button class="fullbtn" aria-label="Toggle fullscreen" title="Fullscreen" onclick="toggleFull()">'+fullIcon+'</button></div>'}
async function toggleFull(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Use the fullscreen option in your browser menu.')}catch{toast('Open the standalone showroom to use fullscreen.')}}
function openMenu(){menu.innerHTML='<div class="menuhead"><span class="eyebrow">SHOWROOM DIRECTORY</span><button aria-label="Close menu" onclick="menu.close()">×</button></div><h2>Experiences</h2>'+rooms.map(([key,title,sub])=>'<button class="menurow" onclick="go(\''+key+'\')"><b>'+title+'</b><small>'+sub+'</small></button>').join('')+'<button class="menubtn home-return" onclick="go(\'home\')">Showroom home</button>';menu.showModal()}
menu.addEventListener('click',e=>{if(e.target===menu)menu.close()});
function go(next){if(menu.open)menu.close();if(location.hash==='#'+next)render();else location.hash=next}
function directory(){return '<section class="directory" id="directory"><div class="dir-head"><div><div class="eyebrow"><i></i> EXPERIENCE DIRECTORY</div><h2>The showroom<span>.</span></h2></div><p>Choose your experience</p></div><div class="roomgrid">'+rooms.map(([key,title,sub,desc])=>'<button class="room" onclick="go(\''+key+'\')"><div class="room-art">'+studioDrawing(key)+'</div><div class="room-text"><small>'+sub+'</small><h3>'+title+'</h3><span>'+desc+'</span></div></button>').join('')+'</div></section>'}
function downloadLink(){return location.protocol==='file:'?'':'<a class="download-source" href="STINNZO-Showroom.zip" download>Download offline showroom &amp; source</a>'}
const collection = [
  {name:'Diamond',image:'diamond',detail:'Faceted glass · Champagne finish'},
  {name:'X80',image:'x80',detail:'Panoramic display · Satin silver'},
  {name:'TS7',image:'ts7',detail:'Rear assembly · Red anodized fins'}
];
function home(){
  const panels=collection.map((m,i)=>`<button class="model-panel" data-select="${i}" aria-pressed="${i===slide}" aria-label="Select ${m.name}"><span class="model-photo photo-${m.image}"></span><span class="model-label"><strong>${m.name}</strong><span>${m.detail}</span></span></button>`).join('');
  main.innerHTML=`<section class="collection"><div class="collection-title"><div><div class="eyebrow"><i></i> THE 2027 COLLECTION</div><h1>BEYOND THE <br>DASHBOARD<span>.</span></h1></div><p>A new dimension of automotive intelligence.</p></div><div class="model-strip" aria-label="Choose a concept model">${panels}</div><div class="selection-bar"><div aria-live="polite"><span class="tiny-label">SELECTED CONCEPT</span><h2 id="selection-name"></h2></div><div class="selection-actions"><button class="outlinebtn" onclick="enterShowroom()">All experiences</button><button class="limebtn" id="build-selected"></button></div></div></section>`+directory()+'<footer>'+logo+downloadLink()+'<span>Concept renders · Demonstration data</span></footer>';
  const selectors=[...main.querySelectorAll('[data-select]')];
  function select(index){
    slide=index;
    selectors.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    const model=collection[index];
    document.querySelector('#selection-name').textContent=model.name;
    const build=document.querySelector('#build-selected');
    build.textContent='Build '+model.name;
    build.onclick=()=>{startConceptBuild(model.name);go('build')};
  }
  selectors.forEach((el,i)=>el.onclick=()=>select(i));
  select(slide);
}
function enterShowroom(){document.querySelector('#directory').scrollIntoView({behavior:'smooth'});document.querySelector('.room').focus({preventScroll:true})}
const services=['Custom hardware','Private labeling','Retail packaging','Startup logo','Custom software','Heatsink tooling','Bulk configuration'];
function oem(){main.innerHTML='<section class="oem"><div class="oem-copy"><div class="eyebrow"><i></i> PRIVATE LABEL PROGRAMME</div><h1>OEM & ODM<br>Studio<span>.</span></h1><p>Define the hardware, software and packaging for your own product line.</p><div class="oem-art">'+studioDrawing('oem')+'</div></div><form id="enquiry"><h2>Project enquiry</h2><p>Demo enquiries stay on this device.</p><fieldset><legend>Project requirements</legend><div class="checks">'+services.map(s=>'<label><input type="checkbox" name="requirements" value="'+s+'"> '+s+'</label>').join('')+'</div></fieldset><div class="formgrid">'+[['Company','organization','text'],['Contact name','contact','text'],['Business email','email','email'],['Order quantity','quantity','number']].map(([l,k,t])=>'<label>'+l+'<input required name="'+k+'" type="'+t+'" '+(t==='number'?'min="1" step="1"':'maxlength="140"')+'></label>').join('')+'</div><label>Project notes<textarea name="notes" rows="2" maxlength="2000"></textarea></label><button class="limebtn">Save demo enquiry</button><output></output></form></section>';main.querySelector('form').onsubmit=e=>{e.preventDefault();let form=e.target,fd=new FormData(form),req=fd.getAll('requirements'),status=form.querySelector('output');if(!req.length){status.textContent='Select at least one project requirement.';return}try{let data=JSON.parse(localStorage.getItem('stinnzo.enquiries')||'[]');data.push({...Object.fromEntries(fd),requirements:req,date:new Date().toISOString()});localStorage.setItem('stinnzo.enquiries',JSON.stringify(data));form.reset();status.textContent='Enquiry saved on this device. Reference EX-'+String(data.length).padStart(4,'0')}catch{status.textContent='Device storage is unavailable. Your enquiry is still in the form.'}}}
function render(){cleanPage?.();cleanPage=null;heroDevice?.destroy();heroDevice=null;route=location.hash.slice(1)||'home';window.scrollTo(0,0);main.className='route-'+route;main.replaceChildren();if(route==='home')home();else if(['explore','build','compare'].includes(route))hardwarePage(route,main);else if(route==='box')cleanPage=boxPage(main);else if(route==='sim')cleanPage=simPage(main);else if(route==='oem')oem();else go('home');document.title=(rooms.find(r=>r[0]===route)?.[1]||'Digital Showroom')+' | STINNZO Experience'}
function resetIdle(){if(sleeping)return;clearTimeout(idleTimer);idleTimer=setTimeout(()=>{if(menu.open)menu.close();window.resetHardwareSession?.();slide=0;go('home');sleeping=true;const wake=document.createElement('button');wake.id='wake';wake.innerHTML=logo+'<strong>BEYOND THE<br>DASHBOARD<span>.</span></strong><span>Touch to explore</span>';wake.onclick=()=>{wake.remove();sleeping=false;resetIdle()};document.body.append(wake);wake.focus()},180000)}
['pointerdown','pointermove','keydown','input','scroll'].forEach(ev=>window.addEventListener(ev,resetIdle,{passive:true}));window.addEventListener('hashchange',render);header();render();resetIdle();
