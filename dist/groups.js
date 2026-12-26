'use strict';

// Detections from overlapping tiles must refer to the same coordinate system
// as the original file. Keep high-resolution source data out of the scan loop.
function mergeHits(hits) {
  const clusters=[];
  for(const hit of hits.slice().sort((a,b)=>b.rank-a.rank)){
    const match=clusters.find(({best:f})=>
      Math.hypot(hit.x-f.x,hit.y-f.y)<.48*Math.max(hit.box,f.box));
    if(match)match.hits.push(hit);
    else clusters.push({best:hit,hits:[hit]});
  }
  const faces=[];
  for(const cluster of clusters){
    const {best,hits:seen}=cluster;
    const quality=seen.filter(f=>f.confidence>=.63);
    if(best.confidence<.79 && !(quality.length>=2 && best.confidence>=.69) &&
       !seen.some(f=>f.whole && f.confidence>=.58))continue;
    const good=seen.filter(f=>f.rank>=best.rank-.055 && f.box<best.box*1.38 && f.box>best.box*.72);
    const face={};
    for(const key of ['x','y','box','d'])face[key]=good.reduce((a,b)=>a+b[key],0)/good.length;
    faces.push(face);
  }
  return faces;
}
function sortFaces(faces) {
  if(!faces.length)return [];
  const rest=faces.slice().sort((a,b)=>a.y-b.y),ordered=[];
  while(rest.length){
    const first=rest.shift(),row=[first];
    // Read distinct rows from top to bottom and faces from left to right.
    while(rest.length && rest[0].y-row.at(-1).y<.78*Math.max(row.at(-1).box,rest[0].box))row.push(rest.shift());
    ordered.push(...row.sort((a,b)=>a.x-b.x));
  }
  return ordered;
}
async function scanFaces(img) {
  const model=await faceModel(),src=resized(img,1800);
  const max=Math.max(src.width,src.height),scale=img.width/src.width;
  const patch=canvas(192,192),g=context(patch),hits=[];
  let last=performance.now();
  function scan(x,y,size,whole=false) {
    g.fillStyle='#fff';g.fillRect(0,0,192,192);
    g.drawImage(src,x,y,size,size,0,0,192,192);
    for(const hit of model.detect(patch).detections){
      const [a,b]=hit.keypoints;
      const u=(a.x+b.x)/2,v=(a.y+b.y)/2;
      const cx=(x+u*size)*scale,cy=(y+v*size)*scale;
      const d=Math.hypot(b.x-a.x,b.y-a.y)*size*scale;
      const box=hit.boundingBox.width/192*size*scale;
      const confidence=hit.categories[0].score;
      if(cx<0||cx>=img.width||cy<0||cy>=img.height||d<1||d<.15*box||d>.78*box)continue;
      if(!whole && (u<.08||u>.92||v<.08||v>.92))continue;
      const rank=confidence-.05*Math.hypot(u-.5,v-.5);
      hits.push({x:cx,y:cy,d,box,rank,confidence,whole});
    }
  }
  scan((src.width-max)/2,(src.height-max)/2,max,true);
  if(!hits.length)scan((src.width-max*1.4)/2,(src.height-max*1.4)/2,max*1.4,true);
  // Close individual headshots need no pyramid. Smaller faces benefit from
  // multiple scales even when the first detector pass already found someone.
  if(hits.length===1 && hits[0].box>=max*scale*.29 && hits[0].confidence>.75)
    return mergeHits(hits);
  for(const fraction of [.53,.29,.155]){
    const size=max*fraction;
    if(size<80)break;
    const nx=Math.max(0,Math.ceil((src.width-size)/(.55*size)));
    const ny=Math.max(0,Math.ceil((src.height-size)/(.55*size)));
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const x=(src.width-size)*(nx?i/nx:.5),y=(src.height-size)*(ny?j/ny:.5);
      scan(x,y,size);
      if(performance.now()-last>55){await pause();last=performance.now();}
    }
    const found=mergeHits(hits);
    if(found.length && found.every(f=>f.box>size*scale*.22))break;
  }
  const found=mergeHits(hits);
  if(!found.length){
    const single=hits.find(h=>h.whole);
    if(single)found.push(single);
  }
  return sortFaces(found);
}

let personModel;
function connectedMask(mask) {
  // Keep the component containing the selected face. A low alpha cutoff
  // retains soft hair edges while discarding detached foreground fragments.
  const w=mask.width,h=mask.height,ctx=context(mask),pixels=ctx.getImageData(0,0,w,h);
  const data=pixels.data,q=new Uint32Array(w*h),seen=new Uint8Array(w*h);
  const seed=Math.round(h*.48)*w+Math.floor(w*.5);
  let head=0,tail=0;
  function offer(k){
    if(!seen[k]&&data[k*4+3]>17){seen[k]=1;q[tail++]=k;}
  }
  offer(seed);
  while(head<tail){
    const k=q[head++],x=k%w;
    if(x>0)offer(k-1);
    if(x<w-1)offer(k+1);
    if(k>=w)offer(k-w);
    if(k<w*(h-1))offer(k+w);
  }
  if(tail<w*h*.014)return;
  for(let i=0;i<seen.length;i++)if(!seen[i])data[i*4+3]=0;
  ctx.putImageData(pixels,0,0);
}
async function isolatePerson(p,img){
  // Local, face-guided instance segmentation. Analyze a window with context
  // around the person, then map just its alpha mask back to source pixels.
  const f=p.face;
  const w=clamp(f.d*5,f.box*1.55,f.box*2.2)*2.1;
  const rect={x:f.x-w/2,y:f.y-.56*w,w,h:w*1.25};
  const sw=clamp(Math.round(w/4)*4,352,832),sh=sw*1.25;
  const c=canvas(sw,sh),g=context(c);
  g.fillStyle='white';g.fillRect(0,0,sw,sh);
  g.drawImage(img,rect.x,rect.y,rect.w,rect.h,0,0,sw,sh);
  let mask=null;
  try{
    if(!personModel){
      const {module,files}=await runtime();
      personModel=await module.InteractiveSegmenter.createFromOptions(files,{
        baseOptions:{modelAssetPath:asset('magic_touch.tflite'),delegate:'CPU'},
        outputConfidenceMasks:true,outputCategoryMask:false
      });
    }
    personModel.segment(c,{keypoint:{x:.5,y:.48}},result=>{
      const channel=result.confidenceMasks[0];
      const values=channel.getAsFloat32Array(),width=channel.width,height=channel.height;
      const n=width*height;
      if(values[Math.round(height*.48)*width+Math.floor(width*.5)]<.5)return;
      const layer=canvas(width,height),ctx=context(layer),data=ctx.createImageData(width,height);
      let filled=0;
      for(let i=0;i<n;i++){
        const v=clamp((values[i]-.12)/.76,0,1);
        data.data[i*4+3]=Math.round(255*v);
        if(v>.5)filled++;
      }
      if(filled<n*.021||filled>n*.92)return;
      ctx.putImageData(data,0,0);
      mask=layer;
    });
  }catch(e){console.warn('Individual mask unavailable',e);}
  if(!mask){
    // If the instance model is unavailable, keep background removal local
    // to this portrait and flag it for a visual check.
    p.fallback=true;
    const close=canvas(384,480),cg=context(close);
    cg.fillStyle='white';cg.fillRect(0,0,384,480);
    const crop=baseCrop(p);
    cg.drawImage(img,crop.x,crop.y,crop.w,crop.w*1.25,0,0,384,480);
    p.maskRect={...crop,h:crop.w*1.25};
    return maskFor(close);
  }
  p.maskRect=rect;
  // If two silhouettes touch, clear the central region of any adjacent head.
  const ctx=context(mask);
  ctx.globalCompositeOperation='destination-out';
  for(const other of p.origin.faces){
    if(other===f)continue;
    const dist=Math.hypot(f.x-other.x,f.y-other.y);
    const rx=Math.min(.56*other.box,dist-.64*f.box);
    if(rx<=0)continue;
    const r=mask.width/w;
    ctx.beginPath();
    ctx.ellipse((other.x-rect.x)*r,(other.y-rect.y+.07*other.box)*r,rx*r,rx*1.27*r,0,0,2*Math.PI);
    ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
  connectedMask(mask);
  return mask;
}
function getMask(p,img){return p.split?isolatePerson(p,img):maskFor(img);}

// Review is a draft. Nothing changes in the collage until Apply is pressed.
let review=null;
function openReview(){
  if(busy || sampleMode || !photos.length)return;
  const originals=[...new Set(photos.map(p=>p.origin))].sort((a,b)=>(b.faces?.length||0)-(a.faces?.length||0));
  review={items:originals.map(origin=>{
    const existing=photos.filter(p=>p.origin===origin);
    const faces=origin.faces?.slice()||[];
    const selected=new Set(existing.map(p=>p.face).filter(Boolean));
    return {origin,existing,faces,selected,keep:!selected.size,dirty:false};
  }),index:0};
  $('reviewFile').replaceChildren(...review.items.map(({origin,existing},i)=>
    new Option((i+1)+' · '+origin.file.name+' ('+existing.length+')',String(i))));
  $('faceReview').showModal();
  showOriginal();
}
function reviewItem(){return review.items[review.index];}
async function showOriginal(){
  const state=review,item=reviewItem(),o=item.origin;
  $('reviewFrame').classList.add('pending');
  $('selectedCount').textContent='Opening photo…';
  $('reviewLimit').textContent='';
  $('applyFaces').disabled=$('allFaces').disabled=$('useOriginal').disabled=true;
  let img;
  try{
    img=await createImageBitmap(o.file,{imageOrientation:'from-image'});
    if(review!==state||item!==reviewItem())return;
    const c=$('original'),k=Math.min(1,1800/Math.max(o.w,o.h));
    c.width=Math.max(1,Math.round(o.w*k));c.height=Math.max(1,Math.round(o.h*k));
    context(c).drawImage(img,0,0,c.width,c.height);
    $('faceMap').style.setProperty('--ratio',o.w/o.h);
    if(o.faces===null){
      $('selectedCount').textContent='Looking for faces…';
      await detectOrigin(o,img,{});
      if(review!==state||item!==reviewItem())return;
      if(o.faces)item.faces=o.faces.slice();
    }
    $('reviewFrame').classList.remove('pending');
    $('useOriginal').disabled=false;
    drawMarkers();
  }catch(e){console.warn(e);$('selectedCount').textContent='Could not open this photo.';}
  finally{img?.close();}
}
function drawMarkers(){
  const item=reviewItem(),o=item.origin,list=$('markers');
  list.replaceChildren();
  for(const [i,f] of item.faces.entries()){
    const mark=document.createElement('button');
    const selected=!item.keep&&item.selected.has(f);
    mark.type='button';mark.className='marker';
    mark.setAttribute('aria-pressed',selected);
    mark.setAttribute('aria-label','Face '+(i+1));
    mark.title=selected?'Exclude face '+(i+1):'Include face '+(i+1);
    const s=mark.style;
    s.left=100*(f.x-f.box*.58)/o.w+'%';s.top=100*(f.y-f.box*.61)/o.h+'%';
    s.width=116*f.box/o.w+'%';s.height=137*f.box/o.h+'%';
    const num=document.createElement('span');num.textContent=i+1;mark.append(num);
    mark.onclick=()=>{
      item.keep=false;item.dirty=true;
      if(selected)item.selected.delete(f);else item.selected.add(f);
      drawMarkers();
      list.children[i]?.focus({preventScroll:true});
    };
    list.append(mark);
  }
  const count=item.selected.size;
  const total=review.items.reduce((sum,d)=>sum+(d.keep?1:d.selected.size),0);
  const missing=review.items.find(d=>!d.keep&&!d.selected.size);
  $('selectedCount').textContent=item.keep?'One photo · kept together':count+' of '+item.faces.length+' selected';
  $('allFaces').textContent=count===item.faces.length && !item.keep?'Deselect all':'Select all';
  $('allFaces').disabled=!item.faces.length;
  $('useOriginal').disabled=item.keep;
  $('useOriginal').textContent=item.faces.length>1?'Keep together':'Use original';
  $('reviewLimit').textContent=total>50?'Choose '+(total-50)+' fewer to fit the 50-portrait limit.':
    missing?'Select at least one face in '+missing.origin.file.name+' or keep the photo together.':
    'After applying · '+total+' of 50 grid spaces used';
  $('applyFaces').disabled=!!missing||total>50;
}
function keepGroup(){
  const d=reviewItem();d.keep=true;d.selected.clear();d.dirty=true;
  drawMarkers();
}
function toggleFaces(){
  const d=reviewItem();
  d.keep=false;d.dirty=true;
  if(d.selected.size===d.faces.length)d.selected.clear();
  else d.selected=new Set(d.faces);
  drawMarkers();
}
function facePoint(e){
  const b=$('faceMap').getBoundingClientRect();
  return {x:clamp((e.clientX-b.left)/b.width,0,1),y:clamp((e.clientY-b.top)/b.height,0,1)};
}
function startBox(e){
  if(!e.isPrimary || e.button!==0 || e.target.closest('button'))return;
  review.start=facePoint(e);
  $('faceMap').setPointerCapture(e.pointerId);
}
function moveBox(e){
  if(!review?.start||!$('faceMap').hasPointerCapture(e.pointerId))return;
  const a=review.start,b=facePoint(e),d=$('draft');
  d.hidden=false;
  d.style.left=Math.min(a.x,b.x)*100+'%';d.style.top=Math.min(a.y,b.y)*100+'%';
  d.style.width=Math.abs(a.x-b.x)*100+'%';d.style.height=Math.abs(a.y-b.y)*100+'%';
}
function endBox(e){
  if(!review?.start||!$('faceMap').hasPointerCapture(e.pointerId))return;
  const item=reviewItem(),a=review.start,b=facePoint(e),{w,h}=item.origin;
  review.start=null;
  $('draft').hidden=true;
  const width=Math.abs(a.x-b.x)*w,height=Math.abs(a.y-b.y)*h;
  if(width<4||height<4)return;
  const box=(width+height*.8)*.5;
  const f={x:(a.x+b.x)*w/2,y:Math.min(a.y,b.y)*h+height*.42,d:box*.415,box,hand:true};
  item.keep=false;item.dirty=true;item.faces.push(f);item.selected.add(f);
  drawMarkers();
}
async function applyReview(){
  const drafts=review.items.filter(d=>d.dirty);
  $('faceReview').close();
  if(!drafts.length)return;
  const job={},notes=[];
  lock(true);
  try{
    for(const d of drafts){
      const {origin,existing,faces,keep,selected}=d;
      const chosen=keep?[null]:sortFaces([...selected]);
      const nextOrigin={...origin,faces};
      let img;
      try{
        img=await createImageBitmap(origin.file,{imageOrientation:'from-image'});
        const replacements=[];
        for(const [i,face] of chosen.entries()){
          const prev=existing.find(p=>p.face===face&&p.split);
          if(prev){replacements.push(prev);continue;}
          status('Preparing portrait '+(i+1)+' of '+chosen.length,true);await pause();
          const p=fromOrigin(nextOrigin,face,!keep);
          p.keep=keep;
          await processPhoto(p,img,job);
          replacements.push(p);
        }
        const retained=replacements.filter(p=>existing.includes(p));
        const add=replacements.filter(p=>!existing.includes(p));
        const first=photos.findIndex(p=>p.origin===origin);
        const oldLast=photos.findLastIndex(p=>p.origin===origin);
        const after=photos[oldLast+1];
        photos=photos.filter(p=>p.origin!==origin||retained.includes(p));
        const pos=retained.length?(after?photos.indexOf(after):photos.length):first;
        photos.splice(pos,0,...add);
        for(const p of replacements)p.origin=nextOrigin;
      }catch(e){console.warn(e);notes.push('Could not update '+origin.file.name+'.');}
      finally{img?.close();}
    }
  }finally{
    zoom=null;finishProcessing(job,notes);
  }
}
function wireGroups(){
  $('review').onclick=openReview;
  $('reviewFile').onchange=e=>{review.index=+e.target.value;showOriginal();};
  $('faceReview').onclose=()=>{
    review=null;$('markers').replaceChildren();$('original').width=1;$('draft').hidden=true;
  };
  $('useOriginal').onclick=keepGroup;
  $('allFaces').onclick=toggleFaces;
  $('applyFaces').onclick=applyReview;
  const map=$('faceMap');
  map.onpointerdown=startBox;map.onpointermove=moveBox;map.onpointerup=endBox;
  map.onlostpointercapture=()=>{if(review)review.start=null;$('draft').hidden=true;};
  $('saveOne').onclick=async()=>{
    const active=edit;
    const w=+$('size').value,h=w*1.25,c=canvas(w,h);
    paint(context(c),editedPhoto(),active.img,active.crop,$('paper').checked);
    const num=active.position+1;
    c.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.download='Framekit-portrait-'+num+'-'+w+'x'+h+'.png';
      link.href=url;document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    },'image/png');
  };
}
async function detectOrigin(origin,img,job){
  if(origin.faces!==null||job.faceError)return;
  try{origin.faces=await scanFaces(img);}
  catch(e){console.warn('Face model',e);job.faceError=true;}
}
function fromOrigin(origin,face,split){
  const i=origin.faces?.indexOf(face)??-1;
  const p=setupPhoto(origin.file,origin.file.name+(split?' · '+(i+1):''),origin.w,origin.h);
  p.origin=origin;p.face=face;p.split=split;
  p.white=$('white').checked;
  return p;
}
async function buildPortraits(origin,img,job,room,label){
  if($('auto').checked)await detectOrigin(origin,img,job);
  const faces=origin.faces?.length?origin.faces:[null];
  const group=faces.length>1;
  const set=[];
  for(const [n,face] of faces.slice(0,room).entries()){
    if(group){
      status(label+' · Portrait '+(n+1)+' of '+faces.length,true);
      await pause();
    }
    const p=fromOrigin(origin,face,group);
    await processPhoto(p,img,job);
    set.push(p);
  }
  if(group){
    job.groups=(job.groups||0)+1;
    job.portraits=(job.portraits||0)+set.length;
  }
  if(faces.length>room)job.overflow=(job.overflow||0)+faces.length-room;
  return set;
}
