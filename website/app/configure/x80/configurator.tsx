'use client';
import { useState } from 'react';
import styles from './configurator.module.css';
import AssemblyViewer from './assembly-viewer';

const choices = {
  display: ['Panoramic', 'Floating', 'Integrated'],
  finish: ['Graphite', 'Satin silver', 'Champagne'],
  connectivity: ['Essential', 'Connected', 'Expanded'],
  interface: ['Horizon', 'Minimal', 'Instrument'],
} as const;
type Configuration = { display: string; finish: string; connectivity: string; interface: string };
const defaults: Configuration = { display: choices.display[0], finish: choices.finish[0], connectivity: choices.connectivity[0], interface: choices.interface[0] };
const steps = ['Hardware', 'Exterior', 'Connectivity', 'Identity', 'Review'] as const;
const fields = ['display', 'finish', 'connectivity', 'interface'] as const;
const fieldLabels = ['Display concept', 'Finish', 'Connectivity concept', 'Interface theme'] as const;
const key = 'stinnzo.x80.configuration.v2';
const legacyKey = 'stinnzo.x80.configuration.v1';
function valid(value: unknown): value is Configuration {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return fields.every(field => typeof candidate[field] === 'string' && (choices[field] as readonly string[]).includes(candidate[field] as string));
}
export default function Configurator() {
  const [config, setConfig] = useState<Configuration>(defaults);
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  function save() {
    try { localStorage.setItem(key, JSON.stringify(config)); setMessage('Saved on this browser and device.'); }
    catch { setMessage('Browser storage is unavailable. You can export a JSON copy instead.'); }
  }
  function load() {
    try { const current = localStorage.getItem(key); const raw = current ?? localStorage.getItem(legacyKey); if (!raw) { setMessage('No saved X80 configuration was found in this browser.'); return; } const parsed: unknown = JSON.parse(raw); const saved = !current && parsed && typeof parsed === 'object' ? { ...parsed, connectivity: defaults.connectivity } : parsed; if (!valid(saved)) { setMessage('The saved configuration could not be read. Your current choices are unchanged.'); return; } setConfig(saved); setMessage(current ? 'Saved configuration loaded from this browser.' : 'Earlier build loaded; connectivity uses the demo default. Save to update it.'); }
    catch { setMessage('The saved configuration could not be read. Your current choices are unchanged.'); }
  }
  function reset() { setConfig({...defaults}); setStep(0); setMessage('Current choices reset. A previously saved build is unchanged until you save again.'); }
  function exportJson() {
    const blob = new Blob([JSON.stringify({ concept: 'X80', illustrative: true, configuration: config }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'stinnzo-x80-concept.json'; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage('JSON export started.');
  }
  function navigate(next: number) { setStep(next); setMessage(''); }
  const field = step < 4 ? fields[step] : null;
  return <><header className={styles.header}><a className={styles.brand} href="/" aria-label="Stinnzo home"><svg viewBox="0 0 38 30" aria-hidden="true"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z"/></svg>STINNZO <span>EXPERIENCE</span></a><a className={styles.back} href="/products/x80">← Back to X80</a></header>
  <main className={styles.main}><div className={styles.heading}><div><p className={styles.eyebrow}><span/> CONCEPT CONFIGURATOR / X80</p><h1>Build <em>X80.</em></h1></div><p>Explore illustrative choices for the X80 concept. These are demo ideas, not confirmed specifications.</p></div>
  <nav className={styles.steps} aria-label="Configuration steps">{steps.map((name, index) => <button key={name} type="button" onClick={() => navigate(index)} aria-current={step === index ? 'step' : undefined}><span>0{index + 1}</span> {name}</button>)}</nav>
  <div className={styles.layout}><AssemblyViewer />
  <section className={styles.panel} aria-labelledby="step-title"><div className={styles.panelTop}><span>STEP 0{step + 1} / 05</span><span>ILLUSTRATIVE DEMO</span></div><h2 id="step-title">{steps[step]}<span>.</span></h2>{field ? <><p className={styles.copy}>{step === 0 ? 'Choose an illustrative display concept for your demo build.' : step === 1 ? 'Select an illustrative exterior finish.' : step === 2 ? 'Choose a connectivity concept. These labels do not describe actual features.' : 'Choose an illustrative screen theme for the concept.'}</p><fieldset className={styles.options}><legend>Choose {fieldLabels[step].toLowerCase()}</legend>{choices[field].map(option => <label key={option} className={styles.option}><input type="radio" name={field} value={option} checked={config[field] === option} onChange={() => { setConfig({...config, [field]: option}); setMessage(''); }}/><span>{option}</span><small>DEMO OPTION</small></label>)}</fieldset></> : <><p className={styles.copy}>Your choices are illustrative and do not represent available product options.</p><dl className={styles.summary}>{fields.map((f, i) => <div key={f}><dt>{fieldLabels[i]}</dt><dd>{config[f]}</dd></div>)}</dl><div className={styles.saveActions}><button type="button" onClick={save}>Save to browser</button><button type="button" onClick={exportJson}>Export JSON ↗</button></div><p className={styles.storageNote}>A saved build is stored only in this browser on this device and may be lost if browser data is cleared.</p></>}
  <p className={styles.status} role="status">{message}</p><div className={styles.controls}>{step > 0 && <button type="button" className={styles.textButton} onClick={() => navigate(step - 1)}>← Previous</button>}{step < 4 && <button type="button" className={styles.primary} onClick={() => navigate(step + 1)}>Continue to {steps[step + 1]} <span>↗</span></button>}</div><div className={styles.utilities}><button type="button" onClick={load}>Load saved build</button><button type="button" onClick={reset}>Reset choices</button></div></section></div></main>
  <footer className={styles.footer}><a href="/products/x80">← X80 CONCEPT</a><span>ILLUSTRATIVE DEMO · NO PURCHASE OR ENQUIRY</span><a href="/#products">CONCEPT COLLECTION ↗</a></footer></>;
}
