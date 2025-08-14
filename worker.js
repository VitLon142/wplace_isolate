let W = 0, H = 0;
let srcData = null; // Uint8ClampedArray

function rgbaKey(r,g,b,a){
  return '#' + [r,g,b,a].map(v=>v.toString(16).padStart(2,'0')).join('');
}

function buildPalette(){
  const map = new Map();
  const d = srcData;
  for (let i=0;i<d.length;i+=4){
    const k = rgbaKey(d[i], d[i+1], d[i+2], d[i+3]);
    map.set(k, (map.get(k)||0)+1);
  }
  const entries = Array.from(map.entries()).map(([key,count])=>{
    const k = key.slice(1);
    const r = parseInt(k.slice(0,2),16);
    const g = parseInt(k.slice(2,4),16);
    const b = parseInt(k.slice(4,6),16);
    const a = parseInt(k.slice(6,8),16);
    return { key, rgba:{r,g,b,a}, count };
  });
  entries.sort((a,b)=>{
    const ao = a.rgba.a===255?0:1; const bo = b.rgba.a===255?0:1;
    if (ao!==bo) return ao-bo; return b.count-a.count;
  });
  return entries;
}

function isolate(selectedKeys, transparentOthers){
  const set = new Set(selectedKeys);
  const d = srcData;
  const out = new Uint8ClampedArray(d.length);
  for (let i=0;i<d.length;i+=4){
    const r=d[i], g=d[i+1], b=d[i+2], a=d[i+3];
    const k = rgbaKey(r,g,b,a);
    if (set.has(k)){
      out[i]=r; out[i+1]=g; out[i+2]=b; out[i+3]=a;
    } else if (transparentOthers){
      // leave transparent
    } else {
      out[i]=255; out[i+1]=255; out[i+2]=255; out[i+3]=255;
    }
  }
  return out;
}

onmessage = (e)=>{
  const {type} = e.data;
  if (type==='init'){
    const { width, height, buffer } = e.data;
    W = width; H = height; srcData = new Uint8ClampedArray(buffer);
    postMessage({type:'inited'});
    setTimeout(()=>{
      const palette = buildPalette();
      postMessage({type:'palette', palette});
    },0);
  }
  else if (type==='isolate'){
    const { selectedKeys, transparentOthers } = e.data;
    const out = isolate(selectedKeys, transparentOthers);
    postMessage({type:'isolated', width:W, height:H, buffer: out.buffer});
  }
};
