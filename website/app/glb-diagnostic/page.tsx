'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

type Audit = { url: string; mesh: string; vertices: number; uvBounds: [number,number,number,number]; materials: string[] };

export default function GlbDiagnosticPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    const urls = ['/models/stinnzo-x8.glb', '/models/stinnzo-x80.glb'];
    Promise.all(urls.map(url => new Promise<Audit>((resolve, reject) => {
      loader.load(url, gltf => {
        const rows: Audit[] = [];
        gltf.scene.traverse(obj => {
          if (!(obj instanceof THREE.Mesh)) return;
          const uv = obj.geometry.getAttribute('uv');
          const pos = obj.geometry.getAttribute('position');
          if (!uv || !pos) return;
          let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity;
          for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);minU=Math.min(minU,u);maxU=Math.max(maxU,u);minV=Math.min(minV,v);maxV=Math.max(maxV,v);}
          rows.push({url,mesh:obj.name,vertices:pos.count,uvBounds:[minU,minV,maxU,maxV],materials:(Array.isArray(obj.material)?obj.material:[obj.material]).map(m=>m.name)});
          const canvas=canvasRef.current;
          if(canvas){
            const ctx=canvas.getContext('2d');
            if(ctx){
              const offset=url.includes('x8.glb')?0:canvas.width/2;
              const scale=canvas.width/2;
              const material=Array.isArray(obj.material)?obj.material[0]:obj.material;
              const image=(material as THREE.MeshStandardMaterial).map?.image as CanvasImageSource|undefined;
              if(image){
                try { ctx.drawImage(image,offset,0,scale,canvas.height); } catch { /* UV wireframe remains useful if image is not canvas-ready. */ }
              }
              ctx.save();ctx.translate(offset,0);ctx.scale(1,-1);ctx.translate(0,-canvas.height);
              ctx.strokeStyle=url.includes('x8.glb')?'#ef4444':'#22c55e';ctx.globalAlpha=.52;ctx.lineWidth=.55;
              const index=obj.geometry.index;
              if(index){for(let t=0;t<index.count;t+=3){ctx.beginPath();for(let k=0;k<3;k++){const vi=index.getX(t+k),x=uv.getX(vi)*scale,y=uv.getY(vi)*canvas.height;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.stroke();}}
              ctx.restore();
            }
          }
        });
        resolve(rows[0]);
      },undefined,reject);
    }))).then(rows=>{if(!cancelled)setAudits(rows);}).catch(e=>{if(!cancelled)setError(String(e));});
    return ()=>{cancelled=true;draco.dispose();};
  },[]);
  return <main style={{background:'#101114',color:'#eee',minHeight:'100vh',padding:24,fontFamily:'monospace'}}>
    <h1>GLB UV diagnostic</h1><p>Red: X8 UV triangles. Green: X80 UV triangles. Atlas space is normalized 0–1.</p>
    <canvas ref={canvasRef} width={2048} height={1024} style={{width:'100%',height:'auto',border:'1px solid #555',background:'#24272b'}}/>
    <pre>{JSON.stringify(audits,null,2)}</pre>{error&&<pre>{error}</pre>}
  </main>;
}
