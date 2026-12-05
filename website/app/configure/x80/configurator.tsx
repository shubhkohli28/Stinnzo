'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import styles from './configurator.module.css';
import AssemblyViewer from './assembly-viewer';

type Field = { key: string; label: string; options?: readonly string[]; kind?: 'toggle' | 'text' };
const groups: readonly { title: string; fields: readonly Field[] }[] = [
  { title: 'Hardware', fields: [
    { key: 'motherboard', label: 'Motherboard', options: ['TS7', 'T100', 'T133', 'MTK8163', 'T9', 'T5', 'A100', 'NWD8581', 'RK3320'] },
    { key: 'displaySize', label: 'Display size', options: ['9″', '10″', '13″'] }, { key: 'ram', label: 'RAM', options: ['2 GB', '4 GB', '8 GB'] },
    { key: 'storage', label: 'Storage', options: ['32 GB', '64 GB', '128 GB'] }, { key: 'displayPanel', label: 'Display panel', options: ['IPS', 'In-Cell'] },
  ]},
  { title: 'Exterior', fields: [
    { key: 'frameProfile', label: 'Frame profile', options: ['Slimline', 'Touring', 'Sport'] }, { key: 'frameFinish', label: 'Frame finish', options: ['Graphite', 'Titanium', 'Champagne'] },
    { key: 'motherboardColor', label: 'Motherboard color', options: ['Emerald', 'Cobalt', 'Black'] }, { key: 'heatsinkDesign', label: 'Heatsink design', options: ['Linear fins', 'Radial fins', 'Crosscut'] },
    { key: 'heatsinkFinish', label: 'Heatsink finish', options: ['Brushed silver', 'Black chrome', 'Copper', 'Anodized red'] },
  ]},
  { title: 'Connectivity', fields: [
    ...[['carplay','Wireless Apple CarPlay'], ['androidAuto','Wireless Android Auto'], ['bluetooth','Bluetooth'], ['gps','GPS'], ['wifi','Wi-Fi'], ['sim','4G SIM'], ['dsp','Digital signal processor'], ['frontCamera','Front camera'], ['rearCamera','Rear camera'], ['surround','360° camera system']].map(([key,label]) => ({key,label,kind:'toggle' as const})),
    { key: 'ports', label: 'Expansion ports', options: ['Dual USB + RCA', 'USB-C + RCA', 'Dual USB + HDMI'] },
  ]},
  { title: 'Identity', fields: [
    { key: 'launcher', label: 'Launcher', options: ['Horizon', 'Instrument', 'Minimal'] }, { key: 'apps', label: 'Preinstalled apps', options: ['Maps + Music', 'Maps + Music + Calls', 'Music only'] },
    { key: 'startup', label: 'Startup logo', options: ['Wordmark', 'Monogram', 'Minimal line'] }, { key: 'brand', label: 'Product branding', kind: 'text' },
    { key: 'packaging', label: 'Packaging', options: ['Luxury minimal', 'Metallic technology', 'Monochrome', 'Futuristic', 'Premium automotive'] },
  ]},
];
type Configuration = Record<string, string | boolean>;
const allFields = groups.flatMap(group => group.fields);
const defaults: Configuration = Object.fromEntries(allFields.map(f => [f.key, f.kind === 'toggle' ? false : f.kind === 'text' ? 'STINNZO' : f.options![0]]));
const steps = [...groups.map(group => group.title), 'Review'];
const key = 'stinnzo.x80.configuration.v3';
function valid(value: unknown): value is Configuration {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  return allFields.every(f => f.kind === 'toggle' ? typeof data[f.key] === 'boolean' : f.kind === 'text' ? typeof data[f.key] === 'string' && (data[f.key] as string).length <= 24 : typeof data[f.key] === 'string' && f.options!.includes(data[f.key] as string));
}
export default function Configurator() {
  const [config, setConfig] = useState<Configuration>({...defaults});
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const [completed, setCompleted] = useState<number[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const positions = useRef<Record<number, number>>({});
  useLayoutEffect(() => { if (panelRef.current) panelRef.current.scrollTop = positions.current[step] ?? 0; }, [step]);
  function save() { try { localStorage.setItem(key, JSON.stringify(config)); setMessage('Build saved on this browser and device.'); } catch { setMessage('Browser storage is unavailable. Use Export build to keep a copy.'); } }
  function load() {
    try {
      const raw = localStorage.getItem(key);
      if (raw) { const saved: unknown = JSON.parse(raw); if (!valid(saved)) { setMessage('The saved build could not be read. Your choices are unchanged.'); return; } setConfig(saved); setMessage('Saved build loaded from this browser.'); return; }
      const oldRaw = localStorage.getItem('stinnzo.x80.configuration.v2') ?? localStorage.getItem('stinnzo.x80.configuration.v1');
      if (!oldRaw) { setMessage('No saved X80 build was found in this browser.'); return; }
      const old = JSON.parse(oldRaw); if (!old || typeof old !== 'object' || typeof old.display !== 'string' || typeof old.finish !== 'string' || typeof old.interface !== 'string') { setMessage('The earlier build could not be read. Your choices are unchanged.'); return; }
      const migrated = {...defaults};
      if (['Graphite','Champagne'].includes(old.finish)) migrated.frameFinish = old.finish;
      if (['Horizon','Instrument','Minimal'].includes(old.interface)) migrated.launcher = old.interface;
      setConfig(migrated); setMessage('Earlier build loaded where choices match; other fields use demo defaults. The earlier saved build is unchanged.');
    } catch { setMessage('The saved build could not be read. Your choices are unchanged.'); }
  }
  function reset() { positions.current = {}; setCompleted([]); setConfig({...defaults}); setStep(0); if (panelRef.current) panelRef.current.scrollTop = 0; setMessage('Current choices reset. A previously saved build is unchanged until you save again.'); }
  function exportJson() {
    try {
      const blob = new Blob([JSON.stringify({ concept: 'X80', schema: 3, illustrative: true, configuration: config }, null, 2)], {type:'application/json'});
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='stinnzo-x80-concept.json'; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage('Build export started; check your downloads.');
    } catch { setMessage('Could not start the export. Please try again.'); }
  }
  function navigate(next: number, markComplete = false) {
    if (panelRef.current) positions.current[step] = panelRef.current.scrollTop;
    if (markComplete) setCompleted(previous => previous.includes(step) ? previous : [...previous, step]);
    setStep(next); setMessage('');
  }
  function update(field: string, value: string | boolean) {
    setConfig(prev => ({...prev, [field]: value}));
    const label = allFields.find(f => f.key === field)?.label ?? 'Choice';
    setMessage(`${label} updated${typeof value === 'boolean' ? value ? ': On.' : ': Off.' : `: ${value || 'Unbranded'}.`}`);
  }
  return <><header className={styles.header}><a className={styles.brand} href="/" aria-label="Stinnzo home"><svg viewBox="0 0 38 30" aria-hidden="true"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z"/></svg>STINNZO <span>EXPERIENCE</span></a><a className={styles.back} href="/products/x80">← Back to X80</a></header>
  <main className={styles.main}><div className={styles.heading}><div><p className={styles.eyebrow}><span/> CONCEPT CONFIGURATOR / X80</p><h1>Build <em>X80.</em></h1></div><p>All choices are illustrative demo data, not verified specifications, compatibility or available options.</p></div>
  <nav className={styles.steps} aria-label="Configuration steps">{steps.map((name,index)=><button key={name} type="button" onClick={()=>navigate(index)} data-completed={completed.includes(index) || undefined} aria-current={step===index?'step':undefined}><span>0{index+1}</span> {name}{completed.includes(index) && <span className={styles.completed}> <span aria-hidden="true">✓</span><span className={styles.srOnly}> completed</span></span>}</button>)}</nav>
  <div className={styles.layout}><AssemblyViewer/><section className={styles.panel} aria-labelledby="step-title"><div className={styles.panelTop}><span>STEP 0{step+1} / 05</span><span>ILLUSTRATIVE DEMO</span></div><h2 id="step-title">{steps[step]}<span>.</span></h2>
  <div className={styles.panelScroll} ref={panelRef}><div className={styles.stepContent} key={step}>{step<4 ? <><p className={styles.copy}>Choose demo options. These selections do not change the static image.</p>{groups[step].fields.map(f => f.kind === 'toggle' ? <label className={styles.toggle} key={f.key}><span>{f.label}</span><input type="checkbox" checked={config[f.key] as boolean} onChange={e=>update(f.key,e.target.checked)}/></label> : f.kind === 'text' ? <label className={styles.textField} key={f.key}>{f.label}<input value={config[f.key] as string} maxLength={24} onChange={e=>update(f.key,e.target.value)}/></label> : <fieldset className={styles.field} key={f.key}><legend>{f.label}</legend><div className={styles.choices}>{f.options!.map(option=><label className={styles.choice} key={option}><input type="radio" name={f.key} value={option} checked={config[f.key]===option} onChange={()=>update(f.key,option)}/><span>{option}</span></label>)}</div></fieldset>)}</> : <><p className={styles.copy}>Review all illustrative selections. These do not represent confirmed product options.</p>{groups.map(group=><div key={group.title}><h3 className={styles.reviewHeading}>{group.title}</h3><dl className={styles.summary}>{group.fields.map(f=><div key={f.key}><dt>{f.label}</dt><dd>{f.kind==='toggle' ? config[f.key] ? 'On' : 'Off' : (config[f.key] as string) || 'Unbranded'}</dd></div>)}</dl></div>)}<div className={styles.saveActions}><button type="button" onClick={save}>Save to device</button><button type="button" onClick={exportJson}>Export build ↗</button></div><p className={styles.storageNote}>A saved build is stored only in this browser on this device and may be lost if browser data is cleared.</p></>}</div></div>
  <p className={styles.status} role="status">{message}</p><div className={styles.controls}>{step>0&&<button type="button" className={styles.textButton} onClick={()=>navigate(step-1)}>← Previous</button>}{step<4&&<button type="button" className={styles.primary} onClick={()=>navigate(step+1,true)}>Continue to {steps[step+1]} <span>↗</span></button>}</div><div className={styles.utilities}><button type="button" onClick={load}>Load saved build</button><button type="button" onClick={reset}>Reset choices</button></div></section></div></main>
  <footer className={styles.footer}><a href="/products/x80">← X80 CONCEPT</a><span>ILLUSTRATIVE DEMO · NO PURCHASE OR ENQUIRY</span><a href="/#products">CONCEPT COLLECTION ↗</a></footer></>;
}
