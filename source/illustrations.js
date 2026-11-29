// Axonometric drawings share a single projection, material palette and light direction.
window.studioDrawing = function(kind) {
  let out='';
  const project=([x,y,z])=>[150+.97*x-.62*y,81+.28*x+.45*y-z];
  const points=ps=>ps.map(p=>project(p).join(',')).join(' ');
  const face=(ps,fill,line='#333a31',width=.8)=>out+='<polygon points="'+points(ps)+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+width+'" stroke-linejoin="round"/>';
  const line=(ps,col='#5b6253',w=.85)=>out+='<polyline points="'+points(ps)+'" fill="none" stroke="'+col+'" stroke-width="'+w+'"/>';
  function slab(x,y,z,w,d,h,metal='#c1c7bb',side='#313730',front='#50564d'){
    const A=[x,y,z+h],B=[x+w,y,z+h],C=[x+w,y+d,z+h],D=[x,y+d,z+h];
    face([B,[x+w,y,z],[x+w,y+d,z],C],side);face([D,C,[x+w,y+d,z],[x,y+d,z]],front);
    face([A,B,C,D],metal);
  }
  function panel(x,y,z,w,d){slab(x,y,z,w,d,4,'#40473e');face([[x+4,y+4,z+4.2],[x+w-4,y+4,z+4.2],[x+w-4,y+d-5,z+4.2],[x+4,y+d-5,z+4.2]],'#20261f','#a8b0a0');for(let i=0;i<19;i++){let path=[];for(let j=0;j<=40;j++){let u=j/40;path.push([x+5+u*(w-10),y+9+i*(d-20)/19+4*Math.sin(u*8+i*.13),z+4.4])}line(path,i%4?'#68755b':'#b5d581',.7)}}
  if(kind==='explore'){slab(-55,-43,0,111,70,7);panel(-62,-52,8,126,83)}
  if(kind==='build'){slab(-56,-38,-12,112,70,6);for(let i=0;i<14;i++)slab(-54+i*8,-35,-6,3,64,5);slab(-53,-36,12,106,65,2,'#69775d');for(let i=0;i<8;i++)slab(-45+(i%4)*24,-29+Math.floor(i/4)*27,15,13,14,2,'#252b24');panel(-56,-38,35,112,70)}
  if(kind==='sim'){panel(-63,-39,5,128,78);for(let i=0;i<6;i++)slab(-50+i*17,10,10,13,14,1,['#b4da6f','#81947f','#e1e0d5'][i%3]);slab(-48,-28,10,44,30,1,'#c7cbb8');for(let i=0;i<6;i++)line([[-45,-22+i*4,12],[-34,-22+i*4,12],[-30,-18+i*4,12],[-12,-18+i*4,12]],'#667952')}
  if(kind==='compare'){for(let i=0;i<2;i++){let x=-72+i*76;slab(x,-33,0,59,59,5);slab(x+8,-25,5,42,43,3,'#373f33');for(let j=0;j<11;j++){slab(x+3+j*5,-37,1,1.5,5,1);slab(x+3+j*5,26,1,1.5,5,1)}}}
  if(kind==='box'){slab(-53,-37,-10,106,75,28,'#757f70','#393e36','#505b49');slab(-57,-40,29,114,80,10,'#d0d1c4');for(let i=0;i<16;i++)line([[-45+i*3,-30,39.2],[-33+i*3,-9,39.2],[-49+i*3,24,39.2]],'#68725f')}
  if(kind==='oem'){slab(-64,-38,-5,128,79,3,'#7a876e');for(let i=0;i<12;i++)slab(-54+(i%6)*18,-30+Math.floor(i/6)*21,0,11,12,3,'#2e352c');slab(-35,0,2,61,34,7,'#464e40');for(let i=0;i<12;i++)slab(-34+i*5,1,9,2,31,5);for(let j=0;j<4;j++)slab(-59+j*27,30,-2,18,15,8,'#b7bcad')}
  return '<svg aria-hidden="true" viewBox="0 0 300 145" preserveAspectRatio="xMidYMid meet">'+out+'</svg>'
}
