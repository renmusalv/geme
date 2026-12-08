'use strict';
(() => {
const slots={scene:'场景底图',foreground:'前景层（可选）',characterIdle:'角色待机',characterBlow:'角色吹泡泡',bubble:'泡泡外观',hitEffect:'答对爆裂',missEffect:'答错反馈'};
const required=Object.keys(slots).filter(k=>k!=='foreground');
const cap=8*1024*1024, decoder=new TextDecoder('utf-8',{fatal:true});
const bad=s=>{throw new Error(s);};
const crcTable=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
const crc=bytes=>{let x=0xffffffff;for(const y of bytes)x=crcTable[(x^y)&255]^(x>>>8);return (x^0xffffffff)>>>0;};
function entries(buf){
 const v=new DataView(buf), b=new Uint8Array(buf), u16=x=>v.getUint16(x,true),u32=x=>v.getUint32(x,true);
 let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===b.length){end=i;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))bad('ZIP 文件不完整，或使用了不支持的分卷格式。');
 const count=u16(end+10),start=u32(end+16),endDir=start+u32(end+12);
 if(count<1||count>60||endDir!==end||start>=end)bad('ZIP 结构不支持，最多允许 60 个记录。');
 const files=new Map();let n=start,total=0;
 for(let i=0;i<count;i++){
  if(n+46>endDir||u32(n)!==0x02014b50)bad('ZIP 文件索引损坏。');
  const flags=u16(n+8),method=u16(n+10),hash=u32(n+16),bytes=u32(n+20),size=u32(n+24),nl=u16(n+28),xl=u16(n+30),cl=u16(n+32),position=u32(n+42);
  if(n+46+nl+xl+cl>endDir||!nl||nl>240||flags&1||u16(n+34)!==0)bad('不支持加密或异常 ZIP 条目。');
  const name=decoder.decode(b.subarray(n+46,n+46+nl)).normalize('NFC');n+=46+nl+xl+cl;
  if(!name||name.startsWith('/')||/[\\:\u0000-\u001f]/.test(name)||name.split('/').some(x=>x==='..'||x==='.'))bad('ZIP 中有不安全的文件路径。');
  if(name.endsWith('/')||name.startsWith('__MACOSX/')||name.endsWith('.DS_Store'))continue;
  if(files.has(name))bad('ZIP 中有重名文件：'+name);
  if(size>3*1024*1024||bytes>cap||(total+=size)>12*1024*1024||position+30>start||u32(position)!==0x04034b50||u16(position+8)!==method)bad('ZIP 中有超限或损坏的资源。');
  const startName=position+30,startData=startName+u16(position+26)+u16(position+28);
  if(startData+bytes>start||decoder.decode(b.subarray(startName,startName+u16(position+26))).normalize('NFC')!==name)bad('ZIP 文件索引不一致。');
  files.set(name,{data:b.subarray(startData,startData+bytes),size,method,hash});
 }
 if(n!==endDir)bad('ZIP 文件目录不完整。');
 return files;
}
async function extract(item){
 if(!item)bad('缺少文件。');
 const {data,size,method,hash}=item;
 let bytes;
 if(method===0)bytes=data;
 else if(method===8){
  let stream;try{stream=new DecompressionStream('deflate-raw');}catch{bad('当前浏览器不支持压缩 ZIP。请使用 Chrome 或无压缩 ZIP（Store）。');}
  const read=new Blob([data]).stream().pipeThrough(stream).getReader();let length=0;const chunks=[];
  try {while(true){const {value,done}=await read.read();if(done)break;length+=value.length;if(length>size){await read.cancel();bad('资源解压后超出声明大小。');}chunks.push(value);}}
  finally{read.releaseLock();}
  bytes=new Uint8Array(length);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.length;}
 }else bad('压缩方式不支持，请使用标准 ZIP（Store 或 Deflate）。');
 if(bytes.length!==size||crc(bytes)!==hash)bad('ZIP 资源校验失败，文件可能损坏。');return bytes;
}
const svgTags=new Set('svg defs g path circle ellipse rect line polygon polyline linearGradient radialGradient stop pattern clipPath mask title desc'.split(' '));
const svgAttrs=new Set('viewBox width height preserveAspectRatio id x x1 x2 y y1 y2 r rx ry cx cy fx fy fr gradientTransform gradientUnits spreadMethod patternUnits patternContentUnits patternTransform offset d points fill fill-rule fill-opacity stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit opacity transform clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits stop-color stop-opacity vector-effect'.split(' '));
function safeVector(bytes){
 const s=decoder.decode(bytes);
 if(/<!DOCTYPE|<!ENTITY|<\?/i.test(s.replace(/^\uFEFF?\s*<\?xml[^?]*\?>/,'') ))bad('SVG 声明不支持。');
 const doc=new DOMParser().parseFromString(s,'image/svg+xml'), root=doc.documentElement;
 if(root.localName!=='svg'||root.namespaceURI!=='http://www.w3.org/2000/svg')bad('SVG 无法解析。');
 const nodes=[root,...root.querySelectorAll('*')];if(nodes.length>2500)bad('SVG 图层太多。');
 for(const n of nodes){
  if(n.namespaceURI!==root.namespaceURI||!svgTags.has(n.localName))bad('SVG 含非绘图元素。');
  for(const a of n.attributes){
   if(a.name==='xmlns'&&n===root&&a.value===root.namespaceURI)continue;
   if(a.namespaceURI||!svgAttrs.has(a.name)||/url\s*\(/i.test(a.value)&&!/^url\(#[A-Za-z0-9_-]+\)$/.test(a.value.trim()))bad('SVG 含外部链接或不支持的绘图属性。');
  }
 }
 return new TextEncoder().encode(new XMLSerializer().serializeToString(root));
}
async function bake(bytes,path,key){
 const ext=path.split('.').pop().toLowerCase(), media={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[ext];
 if(!media)bad('资源格式不支持：'+slots[key]);
 if(ext==='svg')bytes=safeVector(bytes);
 const url=URL.createObjectURL(new Blob([bytes],{type:media}));
 try{
  const im=new Image();im.src=url;await im.decode();
  if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>24000000)bad('图片像素尺寸超限：'+slots[key]);
  if(['scene','foreground'].includes(key)&&Math.abs(im.naturalWidth/im.naturalHeight-16/9)>.07)bad(slots[key]+'需要是 16:9 横图。');
  const lim=['scene','foreground'].includes(key)?1280:480, sz=Math.min(1,lim/im.naturalWidth,lim/im.naturalHeight);
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*sz));canvas.height=Math.max(1,Math.round(im.naturalHeight*sz));
  const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0,canvas.width,canvas.height);
  for(const q of [.88,.73,.55]){
   const d=canvas.toDataURL('image/webp',q);
   if(globalThis.skinAdminStore.safeImage(d))return d;
  }
  bad('图片压缩后仍过大：'+slots[key]);
 }finally{URL.revokeObjectURL(url);}
}
function box(a,n){return Array.isArray(a)&&a.length===n&&a.every(x=>typeof x==='number'&&x>=0&&x<=1);}
function rect(a){return box(a,4)&&a[2]>.01&&a[3]>.01&&a[0]+a[2]<=1.001&&a[1]+a[3]<=1.001;}
const defaultLayout={characterRect:[.032,.602,.205,.352],bubbleOrigin:[.219,.785],safeArea:[.27,.24,.64,.5]};
async function read(file){
 if(file.size>cap||file.size<22)bad('请选择 8 MB 以内的皮肤资源包 ZIP。');
 const files=entries(await file.arrayBuffer());
 const roots=[...files.keys()].filter(x=>/^(?:[^/]+\/)?manifest\.json$/.test(x));
 if(roots.length!==1)bad('请在 ZIP 根目录放一份 manifest.json，也支持 ZIP 内只有一层素材文件夹。');
 const root=roots[0].slice(0,-'manifest.json'.length), declared=files.get(roots[0]);if(declared.size>40*1024)bad('资源清单过大。');
 let m;try{m=JSON.parse(decoder.decode(await extract(declared)));}catch{bad('manifest.json 无法读取，请重新检查资源包。');}
 if(!m||m.schemaVersion!==1||m.gameplayId!=='bubble')bad('当前仅支持搓泡泡 v1 资源包。');
 if(typeof m.name!=='string'||!m.name.trim()||typeof m.skinId!=='string'||!/^[-a-z0-9]{1,60}$/i.test(m.skinId)||typeof m.version!=='string'||!/^\d+\.\d+\.\d+(?:[-+][a-z0-9.]+)?$/i.test(m.version))bad('资源包名称、皮肤 ID 或版本号不完整。');
 const absent=required.filter(k=>typeof m.assets?.[k]?.path!=='string'||!files.has(root+m.assets[k].path)).map(k=>slots[k]);
 if(absent.length)bad('缺少必需资源：'+absent.join('、'));
 const assets={};
 for(const k of Object.keys(slots)){
  const path=m.assets[k]?.path;if(!path)continue;
  if(typeof path!=='string'||!/^assets\/[-a-z0-9_]+\.(svg|png|jpe?g|webp)$/i.test(path))bad('资源文件名或路径不支持：'+slots[k]);
  try{assets[k]=await bake(await extract(files.get(root+path)),path,k);}
  catch(e){bad(slots[k]+'：'+(e?.message||'资源无法显示。'));}
 }
 if(Object.values(assets).reduce((n,s)=>n+s.length,0)>1700000)bad('整包转为可预览资源后超过 1.7 MB，请减少图片尺寸后重试。');
 const l=m.layout||{},layout={characterRect:rect(l.characterRect)?l.characterRect:defaultLayout.characterRect,bubbleOrigin:box(l.bubbleOrigin,2)?l.bubbleOrigin:defaultLayout.bubbleOrigin,safeArea:rect(l.safeArea)?l.safeArea:defaultLayout.safeArea};
 const dur=(key,d,min,max)=>{const v=m.motions?.[key]?.durationMs;return typeof v==='number'&&Number.isFinite(v)?Math.round(Math.min(max,Math.max(min,v))):d;};
 return {id:m.skinId,version:m.version,name:m.name.trim().slice(0,30),assets,layout,motions:{launch:dur('launch',530,330,700),blow:dur('blow',520,220,850),hit:dur('hit',350,200,500),miss:dur('miss',280,160,500)}};
}
globalThis.bubbleSkinPack={read,slots};
})();
