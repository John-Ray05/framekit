'use strict';

const $ = id => document.getElementById(id);
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const pause = () => new Promise(resolve=>setTimeout(resolve,0));
const asset = name => window.framekitAssets?.[name] || new URL('./assets/'+name,document.baseURI).href;
const icons = {
  frame:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM7 7h10v10H7zM3 3l4 4m10 0 4-4M3 21l4-4m10 0 4 4',
  type:'M4 7V4h16v3M12 4v16m-4 0h8',
  shield:'M12 22S4 18 4 11V5l8-3 8 3v6c0 7-8 11-8 11ZM8.7 11.6l2.2 2.2 4.7-4.9',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.2 9a2.9 2.9 0 0 1 5.7.6c0 2.3-2.9 2.3-2.9 4.2M12 17h.01',
  upload:'M6 18H5.7a4.7 4.7 0 0 1-.5-9.4A7 7 0 0 1 18.8 8a5.1 5.1 0 0 1-.5 10H18M12 21V10m-4 4 4-4 4 4',
  download:'M12 3v12m-4.5-4.5L12 15l4.5-4.5M3.5 15v4a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4',
  grid:'M4.5 3h5A.5.5 0 0 1 10 3.5v6a.5.5 0 0 1-.5.5h-6a.5.5 0 0 1-.5-.5v-5A1.5 1.5 0 0 1 4.5 3ZM14.5 3h5A1.5 1.5 0 0 1 21 4.5v5a.5.5 0 0 1-.5.5h-6a.5.5 0 0 1-.5-.5v-6a.5.5 0 0 1 .5-.5ZM3.5 14h6a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-.5.5h-5A1.5 1.5 0 0 1 3 19.5v-5a.5.5 0 0 1 .5-.5ZM14.5 14h6a.5.5 0 0 1 .5.5v5a1.5 1.5 0 0 1-1.5 1.5h-5a.5.5 0 0 1-.5-.5v-6a.5.5 0 0 1 .5-.5Z',
  face:'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-8 8c.7-4 9.3-4 10 0',
  size:'M9 4H6a2 2 0 0 0-2 2v3M4 14v4a2 2 0 0 0 2 2h4m5 0h3a2 2 0 0 0 2-2v-3M13 4h7v7M20 4l-9 9',
  fit:'M9 4H5a1 1 0 0 0-1 1v4m11-5h4a1 1 0 0 1 1 1v4M4 15v4a1 1 0 0 0 1 1h4m11-5v4a1 1 0 0 1-1 1h-4',
  shuffle:'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q2 0 5-3.5m4-5Q16 6 19 6h2m-3-3 3 3-3 3',
  trash:'M3.5 6h17M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5.5 6l1 14c0 .6.4 1 1 1h9a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7',
  reset:'M3 10a9 9 0 1 1 1.5 7M3 4v6h6',
  images:'M8 3h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 7v12a2 2 0 0 0 2 2h12M6 15l5-5 4 4 3-3 3 3M16 7.5h.01',
  pointer:'m4 3 6 17 2.3-6 5.8 6 2-2-5.8-6L21 10Z',
  edit:'m15 5 4 4M4 16 16.5 3.5a2.83 2.83 0 0 1 4 4L8 20l-5 1Z',
  left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',down:'m6 9 6 6 6-6',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',x:'M5 5l14 14M19 5 5 19',
  warning:'M10.3 4a2 2 0 0 1 3.4 0l8.2 14a2 2 0 0 1-1.7 3H3.8a2 2 0 0 1-1.7-3ZM12 10v4m0 3h.01',
  spin:'M21 12a9 9 0 1 1-9-9'
};
function icon(el){
  el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>';
  return el;
}
function symbol(name){
  const el=document.createElement('i');
  el.dataset.icon=name;
  return icon(el);
}
document.querySelectorAll('[data-icon]').forEach(icon);

let photos=[],sampleMode=true,busy=false,zoom=null,scale=1,fitScale=1,across=4;
let sampleWhiteChoice=null;
let toastTimer,edit=null,dragged=null,exportController;
function status(text,working=false){
  clearTimeout(toastTimer);
  $('status').hidden=!text;
  $('status').classList.toggle('busy',working);
  $('message').textContent=text;
  if(text && !working) toastTimer=setTimeout(()=>status(''),6500);
}
function lock(active) {
  busy=active;
  frames.lock(active);
  for(const id of ['upload','white','auto','samples','emptyAdd','review']) $(id).disabled=active;
  for(const id of ['shuffle','clear','download']) $(id).disabled=active || !photos.length || (id==='shuffle' && photos.length<2);
  $('upload').disabled=active || photos.length>=50;
}
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
function context(c) {
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';
  return g;
}
function layout() {
  if(frames.active())return frames.layout();
  const w=+$('size').value,h=w*1.25,gap=+$('gap').value,margin=+$('margin').value;
  const cols=Math.min(across,Math.max(1,photos.length)),rows=Math.ceil(photos.length/cols);
  // Share the same whole-pixel centering between the preview and PNG encoder.
  const lastRowOffset=Math.floor((rows*cols-photos.length)*(w+gap)/2);
  return {w,h,gap,margin,cols,rows,lastRowOffset,
    width:w*cols+(cols-1)*gap+2*margin,height:h*rows+(rows-1)*gap+2*margin};
}
function track(range){
  range.style.setProperty('--amount',100*(range.value-range.min)/(range.max-range.min)+'%');
}
function arrange(){
  const stage=$('stage'),sheet=$('sheet'),m=layout(),len=photos.length;
  $('across').value=across;
  $('fewer').disabled=across===1;
  $('more').disabled=across===20;
  for (const id of ['gap','margin']) {
    track($(id));
    $(id+'Px').textContent=$(id).value+' px';
  }
  $('sample').hidden=!sampleMode || !len;
  $('review').hidden=sampleMode || !len;
  $('photoCount').textContent=len+(len===1?' photo':' photos');
  sheet.hidden=!len;
  $('empty').hidden=!!len;
  document.querySelector('.bottom').style.visibility=len?'visible':'hidden';
  $('dimensions').textContent=len?m.width+' × '+m.height+' px':'';
  $('detail').textContent=!sampleMode && photos.some(p=>Math.min(p.w,p.crop.w)<m.w*.95)?'Some photos will be enlarged. Increasing the size won’t add detail.':'';
  if(!len) return;
  const small=innerWidth<=735;
  const padx=small?32:Math.min(150,stage.clientWidth*.124);
  const pady=small?16:Math.min(72,stage.clientHeight*.105);
  fitScale=Math.max(.001,Math.min((stage.clientWidth-padx)/m.width,(stage.clientHeight-pady)/m.height,2));
  scale=zoom===null?fitScale:clamp(zoom,Math.min(fitScale,.03),2);
  const unit=px=>px*scale+'px';
  const s=sheet.style;
  if(m.frame)frames.preview(sheet,m,scale);
  else{
    if(sheet.classList.contains('framed'))frames.detach(sheet);
    s.width=unit(m.width);s.height=unit(m.height);s.padding=unit(m.margin);s.gap=unit(m.gap);
    s.gridTemplateColumns='repeat('+m.cols+', minmax(0,1fr))';
    s.gridTemplateRows='repeat('+m.rows+', minmax(0,1fr))';
    const lastStart=(m.rows-1)*m.cols;
    for(let i=0;i<sheet.children.length;i++){
      sheet.children[i].style.left=i>=lastStart && m.lastRowOffset ? unit(m.lastRowOffset) : '';
    }
  }
  $('scale').textContent=(scale<.01?(scale*100).toFixed(1):Math.round(scale*100))+'%';
  $('out').disabled=scale<=Math.min(.03,fitScale);
  $('in').disabled=scale>=2;
  if(zoom===null) stage.scrollTo(0,0);
}
function setZoom(next){
  const stage=$('stage');
  const rx=(stage.scrollLeft+stage.clientWidth/2)/stage.scrollWidth, ry=(stage.scrollTop+stage.clientHeight/2)/stage.scrollHeight;
  zoom=next;
  arrange();
  stage.scrollLeft=rx*stage.scrollWidth-stage.clientWidth/2;
  stage.scrollTop=ry*stage.scrollHeight-stage.clientHeight/2;
}
function warning(p){
  if(p.white && !p.mask) return 'Background unavailable. Original kept.';
  if(p.manual) return '';
  if($('auto').checked && !p.face && !p.sample && !p.keep) return 'No face found. Use Review faces to draw a box.';
  if(p.white && p.fallback) return 'Check the background around this person.';
  return '';
}
function reorder(from,to){
  if(from===to || from<0 || to<0) return;
  photos.splice(to,0,photos.splice(from,1)[0]);
  display();
}
function display(){
  const sheet=$('sheet');
  sheet.replaceChildren();
  photos.forEach((p,index)=>{
    const b=document.createElement('button');
    b.type='button';b.className='tile';b.draggable=true;
    const issue=warning(p);
    b.title=p.name+' · '+(issue||'Edit portrait');
    b.setAttribute('aria-label','Edit portrait '+(index+1)+', '+p.name+(issue?', '+issue:''));
    b.append(p.preview,symbol('edit'));
    if(issue) b.append(symbol('warning'));
    b.onclick=()=>openEditor(p);
    b.ondragstart=e=>{
      if(busy){e.preventDefault();return;}
      e.dataTransfer.setData('text/plain',String(index));
      e.dataTransfer.effectAllowed='move';
      dragged=p;
      b.classList.add('dragging');
    };
    b.ondragenter=b.ondragover=e=>{
      if(!dragged)return;
      e.preventDefault();e.dataTransfer.dropEffect='move';
      if(dragged!==p && !b.classList.contains('target'))b.classList.add('target');
    };
    b.ondragleave=e=>{
      if(!b.contains(e.relatedTarget))b.classList.remove('target');
    };
    b.ondrop=e=>{
      if(!dragged)return;
      e.preventDefault();
      const from=photos.indexOf(dragged);
      dragged=null;
      b.classList.remove('target','dragging');
      reorder(from,index);
    };
    b.ondragend=()=>{
      dragged=null;
      sheet.querySelectorAll('.tile').forEach(t=>t.classList.remove('target','dragging'));
    };
    sheet.append(b);
  });
  arrange();lock(busy);
}
function setupPhoto(source,name,w,h){
  return {source,name,w,h,preview:canvas(464,580),crop:null,manual:false,face:null,mask:null,white:false};
}
function centerCrop(p) {
  const w=Math.min(p.w,p.h*.8);
  return {w,x:(p.w-w)*.5,y:(p.h-1.25*w)*.5};
}
// Use eye spacing as a scale proxy, with face width limits for turned heads.
function portraitWidth(face){
  return clamp(face.d*5,face.box*1.55,face.box*2.2);
}
function baseCrop(p,auto=$('auto').checked||p.split){
  if(p.keep){
    const w=Math.max(p.w,p.h*.8);
    return {w,x:(p.w-w)/2,y:(p.h-w*1.25)/2};
  }
  if(!p.face || !auto)return centerCrop(p);
  const {x,y}=p.face;
  let w=portraitWidth(p.face);
  if(p.split){
    // Keep each subject centered even at an edge of the group photo.
    w=Math.min(w,p.h*.8,p.w);
    return {w,x:x-w/2,y:y-.56*w};
  }
  w=Math.min(w,(p.h-y)/.69,p.h*.8,p.w);
  const left=clamp(x-w/2,0,p.w-w);
  return {w,x:left,y:clamp(y-.56*w,0,Math.max(0,p.h-w*1.25))};
}
function paintSubject(g,p,img,crop,white,start,fullWidth) {
  const {width,height}=g.canvas,scale=fullWidth/crop.w;
  const dx=-crop.x*scale,dy=-crop.y*scale-start;
  g.clearRect(0,0,width,height);
  g.drawImage(img,dx,dy,p.w*scale,p.h*scale);
  if(white && p.mask){
    g.globalCompositeOperation='destination-in';
    const m=p.maskRect;
    if(m)g.drawImage(p.mask,dx+m.x*scale,dy+m.y*scale,m.w*scale,m.h*scale);
    else g.drawImage(p.mask,dx,dy,p.w*scale,p.h*scale);
  }
  g.globalCompositeOperation='source-over';
}
function paint(g,p,img,crop,white,start=0,fullWidth=g.canvas.width) {
  paintSubject(g,p,img,crop,white,start,fullWidth);
  const {width,height}=g.canvas;
  g.globalCompositeOperation='destination-over';
  g.fillStyle='#fff';
  g.fillRect(0,0,width,height);
  g.globalCompositeOperation='source-over';
}
// Measure the cutout before compositing white. This also respects transparent
// source pixels and masks positioned within a larger group photograph.
function fitPortrait(p,img,white=p.white,auto=$('auto').checked||p.split){
  const base=baseCrop(p,auto);
  if(p.keep || p.sample || !auto)return base;
  const face=p.face;
  const span=face?portraitWidth(face):base.w;
  const x=face?.x??base.x+base.w*.5,eye=face?.y??base.y+base.w*.56;
  // 200 samples per nominal portrait width, with context above and below.
  const w=240,h=300,mid=w/2,eyeRow=144,step=span/200;
  const scan={x:x-mid*step,y:eye-eyeRow*step,w:w*step};
  const g=context(canvas(w,h));
  paintSubject(g,p,img,scan,white,0,w);
  const pixels=g.getImageData(0,0,w,h).data;
  // Follow rows connected to the face. A cutout saved on a white background
  // can have opaque margins even after segmentation. A few nonwhite pixels
  // (e.g. folds in a white shirt) distinguish clothing from a blank row.
  function edge(direction){
    let last=eyeRow;
    for(let row=eyeRow;row>=0&&row<h;row+=direction){
      let count=0,detail=0;
      for(let col=mid-65;col<mid+65;col++){
        const k=4*(row*w+col);
        if(pixels[k+3]<150)continue;
        count++;
        if(Math.min(pixels[k],pixels[k+1],pixels[k+2])<248)detail++;
      }
      if(count>=(direction>0?36:14) && detail>=7)last=row;
      else if(Math.abs(row-last)>6)break;
    }
    return last;
  }
  const end=edge(1),start=edge(-1);
  if(end-eyeRow<42 || eyeRow-start<20)return base;
  const baseBottom=base.y+base.w*1.25;
  const edgeY=Math.min(p.h,scan.y+end*step);
  const top=Math.max(0,scan.y+start*step);
  // Avoid rescaling an already full portrait. On padded images, allow for
  // the soft edge of the mask so a thin white seam cannot show below it.
  const protectHair=start>0 && (top>step || (white && !!p.mask));
  const padded=baseBottom-edgeY>step;
  if(!padded && (!protectHair || top>=base.y))return base;
  const bottom=padded?edgeY-2*step:baseBottom;
  // Keep the eyes near 44.8% where possible. Leave room for the hair when
  // the source ends just below the chin. Change scale uniformly in both axes.
  const minWidth=protectHair?(bottom-top)/(.90*1.25):0;
  const width=Math.max(minWidth,Math.min(base.w,(bottom-eye)/.69));
  if(!(width>0))return base;
  const left=width<=p.w?clamp(x-width/2,0,p.w-width):x-width/2;
  return {x:left,y:bottom-width*1.25,w:width};
}
async function sourceOf(p) {
  return p.source instanceof Blob?createImageBitmap(p.source,{imageOrientation:'from-image'}):p.source;
}
function release(p,img){ if(p.source instanceof Blob) img?.close(); }
async function renderTile(p,w,y,count) {
  const c=canvas(w,count),img=await sourceOf(p);
  try { paint(context(c),p,img,p.crop,p.white,y,w); }
  finally {release(p,img);}
  return c;
}
async function loadSamples(){
  lock(true);
  try{
    const img=new Image();
    img.src=asset('portraits.png');
    await img.decode();
    const list=[];
    for(let i=0;i<8;i++){
      const c=canvas(392,490);
      context(c).drawImage(img,Math.round(i%4*img.naturalWidth/4)+2,Math.floor(i/4)*img.naturalHeight/2+3,392,490,0,0,392,490);
      const p=setupPhoto(c,'Sample '+(i+1),392,490);
      // Pre-framed studio examples don't require the vision runtime at startup.
      p.sample=true;
      p.crop=centerCrop(p);
      paint(context(p.preview),p,c,p.crop,false);
      list.push(p);
    }
    photos=list;sampleMode=true;zoom=null;sampleWhiteChoice=null;
    $('white').checked=false;
  }catch(err){console.warn(err);status('Samples could not load. Add photos to begin.');}
  finally{lock(false);display();}
}

// Only the supplied model and runtime assets are read. User files remain local.
let vision,detector,segmenter;
function runtime(){
  if(!vision)vision=import(asset('vision_bundle.mjs')).then(module=>({
    module,
    files:{wasmLoaderPath:asset('vision_wasm_internal.js'),wasmBinaryPath:asset('vision_wasm_internal.wasm')}
  }));
  return vision;
}
async function faceModel(){
  if(!detector) {
    const {module,files}=await runtime();
    detector=await module.FaceDetector.createFromOptions(files,{
      baseOptions:{modelAssetPath:asset('blaze_face_short_range.tflite'),delegate:'CPU'},
      runningMode:'IMAGE',minDetectionConfidence:.52
    });
  }
  return detector;
}
async function backgroundModel(){
  if(!segmenter) {
    const {module,files}=await runtime();
    segmenter=await module.ImageSegmenter.createFromOptions(files,{
      baseOptions:{modelAssetPath:asset('selfie_segmenter.tflite'),delegate:'CPU'},
      runningMode:'IMAGE',outputCategoryMask:false,outputConfidenceMasks:true
    });
  }
  return segmenter;
}
function resized(img,maxSide) {
  const s=Math.min(1,maxSide/Math.max(img.width,img.height));
  const c=canvas(Math.max(1,Math.round(img.width*s)),Math.max(1,Math.round(img.height*s)));
  context(c).drawImage(img,0,0,c.width,c.height);
  return c;
}
// Remove traces of plain studio backdrops between strands of hair. Estimate
// the backdrop only from high-confidence background pixels. For varied scenes
// retain the model's soft edges instead of treating one color as transparent.
function refineBackdrop(data,original,w,h){
  let n=0,r=0,g=0,b=0;
  for(let i=0;i<data.length;i+=16){
    if(data[i+3]>5||original[i+3]<250)continue;
    n++;r+=original[i];g+=original[i+1];b+=original[i+2];
  }
  if(n<w*h*.012)return;
  r/=n;g/=n;b/=n;
  const distance=i=>(original[i]-r)**2+(original[i+1]-g)**2+(original[i+2]-b)**2;
  let close=0;
  for(let i=0;i<data.length;i+=16){
    if(data[i+3]<=5&&original[i+3]>=250&&distance(i)<900)close++;
  }
  if(close<n*.88)return;
  // Respect interior clothing and facial detail, even when similar in color.
  const step=Math.max(2,Math.round(Math.min(w,h)*.044));
  const near=new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    let left=-2*step;
    for(let x=0;x<w;x++){
      const k=y*w+x;
      if(data[k*4+3]<12)left=x;
      if(x-left<=step)near[k]=1;
    }
    let right=w+step;
    for(let x=w-1;x>=0;x--){
      const k=y*w+x;
      if(data[k*4+3]<12)right=x;
      if(right-x<=step)near[k]=1;
    }
  }
  for(let i=0;i<w*h;i++){
    const offset=i*4;
    if(!near[i]||data[offset+3]===0)continue;
    const d=Math.sqrt(distance(offset));
    if(d<53) data[offset+3]*=clamp((d-15)/38,0,1);
  }
}
async function maskFor(img){
  const engine=await backgroundModel();
  const c=resized(img,896),ctx=context(c);
  const {width:w,height:h}=c;
  let mask=null;
  engine.segment(c,result=>{
    const confidence=result.confidenceMasks[0];
    const values=confidence.getAsFloat32Array();
    const alpha=canvas(confidence.width,confidence.height),a=context(alpha);
    const data=a.createImageData(alpha.width,alpha.height);
    let count=0;
    for(let i=0;i<values.length;i++){
      const v=clamp((values[i]-.12)/.76,0,1);
      data.data[i*4+3]=Math.round(255*v*v*(3-2*v));
      if(v>.6)count++;
    }
    if(count<values.length*.002)return;
    a.putImageData(data,0,0);
    mask=canvas(w,h);
    const out=context(mask);
    out.drawImage(alpha,0,0,w,h);
    const refined=out.getImageData(0,0,w,h);
    refineBackdrop(refined.data,ctx.getImageData(0,0,w,h).data,w,h);
    out.putImageData(refined,0,0);
  });
  return mask;
}
async function processPhoto(p,img,job){
  if(p.white && !p.mask && !job.maskError){
    try{p.mask=await getMask(p,img);}
    catch(error){console.warn('Portrait model',error);job.maskError=true;}
  }
  if(!p.customCrop)p.crop=fitPortrait(p,img);
  paint(context(p.preview),p,img,p.crop,p.white);
}
function finishProcessing(job,notes){
  lock(false);display();
  if(job.groups)notes.unshift('Created '+job.portraits+' portraits from '+job.groups+' group '+(job.groups===1?'photo.':'photos.'));
  if(job.overflow)notes.push('50-portrait limit reached. '+job.overflow+' more faces available in Review faces.');
  if(job.faceError)notes.push('Face detection unavailable. Check center crops.');
  if(job.maskError)notes.push('Background removal unavailable. Originals kept.');
  const reviews=photos.filter(warning).length;
  if(reviews)notes.push('Check '+reviews+' marked '+(reviews===1?'photo.':'photos.'));
  status(notes.join(' '));
}
async function importFiles(files){
  if(busy||document.querySelector('dialog[open]'))return;
  const all=Array.from(files);
  const valid=all.filter(f=>/^image\/(png|jpe?g|webp)$/i.test(f.type)||/\.(png|jpe?g|webp)$/i.test(f.name));
  if(!valid.length){status('Choose JPG, PNG or WebP photos.');return;}
  const room=50-(sampleMode?0:photos.length);
  if(!room){status('This grid has 50 photos. Remove a photo to make room.');return;}
  const batch=valid.slice(0,room),notes=[],job={};
  let skipped=all.length-valid.length;
  if(valid.length>room)notes.push('The first '+room+' files fit the 50-photo limit.');
  lock(true);
  zoom=null;
  for(let n=0;n<batch.length;n++){
    if(!sampleMode && photos.length>=50){
      notes.push('Grid full. '+(batch.length-n)+' files left out.');break;
    }
    let img;
    try{
      status('Processing photo '+(n+1)+' of '+batch.length,true);
      await pause();
      const file=batch[n];
      img=await createImageBitmap(file,{imageOrientation:'from-image'});
      if(img.width<1||img.height<1)throw new Error('Empty image');
      if(sampleMode) {
        photos=[];sampleMode=false;
        $('white').checked=sampleWhiteChoice??true;
      }
      const origin={file,w:img.width,h:img.height,faces:null};
      const list=await buildPortraits(origin,img,job,50-photos.length,'Photo '+(n+1)+' of '+batch.length);
      photos.push(...list);
      if(n===0 || n%4===3)display();
    }catch(err){console.warn('Import failed',err);skipped++;}
    finally{img?.close();}
  }
  if(skipped)notes.push('Skipped '+skipped+' unreadable or unsupported '+(skipped===1?'file.':'files.'));
  finishProcessing(job,notes);
}
async function updatePhotos(kind) {
  lock(true);
  const job={},notes=[];
  const prior=photos.slice();
  for(const [n,p] of prior.entries()){
    status('Updating photo '+(n+1)+' of '+prior.length,true);
    let img;
    try{
      if(kind==='white')p.white=$('white').checked;
      await pause();
      img=await sourceOf(p);
      if(kind==='auto' && $('auto').checked && !p.manual && !p.keep && p.origin && !p.face){
        const list=await buildPortraits(p.origin,img,job,51-photos.length,'Photo '+(n+1)+' of '+prior.length);
        photos.splice(photos.indexOf(p),1,...list);
        continue;
      }
      await processPhoto(p,img,job);
    }catch(err){console.warn(err);notes.push('Could not update photo '+(n+1)+'.');}
    finally{release(p,img);}
  }
  finishProcessing(job,notes);
}

function paintEdit() {
  if(!edit)return;
  paint(context($('crop')),editedPhoto(),edit.img,edit.crop,$('paper').checked);
  $('brushTools').hidden=!$('paper').checked || !edit.p.mask;
  $('undoBrush').disabled=!edit.before;
  $('pos').textContent=edit.position+1;
  $('earlier').disabled=edit.position===0;
  $('later').disabled=edit.position===photos.length-1;
  track($('magnify'));
}
function zoomEdit(value){
  const w=edit.base.w*100/value;
  const c=edit.crop;
  c.x+=(c.w-w)/2;c.y+=(c.w-w)*.625;c.w=w;
  limitEdit();paintEdit();
}
function limitEdit(){
  const {p,crop:c}=edit;
  edit.moved=true;
  c.x=clamp(c.x,-c.w*.8,p.w-c.w*.2);
  c.y=clamp(c.y,-c.w,p.h-c.w*.25);
}
async function openEditor(p){
  if(busy||edit)return;
  try{
    const img=await sourceOf(p);
    if(!photos.includes(p)||edit||busy){release(p,img);return;}
    const base=fitPortrait(p,img);
    edit={p,img,base,crop:{...p.crop},moved:!!p.customCrop,position:photos.indexOf(p),tool:'move'};
    $('paper').checked=p.white;
    $('magnify').value=Math.round(base.w/edit.crop.w*100);
    setTool('move');
    paintEdit();$('editor').showModal();
  }catch(e){console.warn(e);status('Could not open this photo.');}
}
$('editor').onclose=()=>{
  if(edit)release(edit.p,edit.img);
  edit=null;
};
$('magnify').oninput=e=>zoomEdit(+e.target.value);
function refitEditor(auto){
  edit.base=fitPortrait(editedPhoto(),edit.img,$('paper').checked,auto);
  edit.moved=false;
  edit.crop={...edit.base};$('magnify').value=100;paintEdit();
}
$('resetPhoto').onclick=()=>refitEditor(true);
$('paper').onchange=async()=>{
  const active=edit;
  setTool('move');
  if($('paper').checked&&!active.p.mask){
    $('paper').disabled=$('apply').disabled=$('saveOne').disabled=true;
    $('editTip').textContent='Removing background…';
    try{active.p.mask=await getMask(active.p,active.img);}
    catch(e){console.warn(e);}
    finally{$('paper').disabled=$('apply').disabled=$('saveOne').disabled=false;}
    if(edit!==active)return;
    if(!active.p.mask){
      $('paper').checked=false;
      $('editTip').textContent='Could not isolate a person. Original background kept.';
    }else $('editTip').textContent='Drag the photo to reposition';
  }
  if(active.moved)paintEdit();
  else refitEditor();
};
$('earlier').onclick=()=>{edit.position--;paintEdit();};
$('later').onclick=()=>{edit.position++;paintEdit();};
$('remove').onclick=()=>{
  photos.splice(photos.indexOf(edit.p),1);$('editor').close();
  if(!photos.length)zoom=null;
  display();status('');
};
$('apply').onclick=()=>{
  const {p,img,crop,position}=edit;
  p.manual=true;p.customCrop=edit.moved;p.crop={...crop};p.white=$('paper').checked;
  if(edit.mask)p.mask=edit.mask;
  paint(context(p.preview),p,img,p.crop,p.white);
  const original=photos.indexOf(p);
  photos.splice(original,1);photos.splice(position,0,p);
  $('editor').close();display();status('');
};
const cropCanvas=$('crop');
function editedPhoto(){
  return edit.mask?{...edit.p,mask:edit.mask}:edit.p;
}
function setTool(mode){
  edit.tool=mode;
  for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===mode);
  cropCanvas.style.cursor=mode==='move'?'move':'crosshair';
  $('editTip').textContent=mode==='move'?(warning(edit.p)||'Drag the photo to reposition'):
    mode==='erase'?'Brush over unwanted areas to turn them white.':'Brush to bring back the original pixels.';
}
function brush(e,start){
  const p=edit.p,c=edit.crop;
  const m=p.maskRect||{x:0,y:0,w:p.w,h:p.h};
  const view=cropCanvas.getBoundingClientRect();
  if(!edit.mask){
    edit.mask=canvas(p.mask.width,p.mask.height);
    context(edit.mask).drawImage(p.mask,0,0);
  }
  const layer=edit.mask,ctx=context(layer);
  const factor=layer.width/m.w;
  const x=(c.x+(e.clientX-view.left)*c.w/view.width-m.x)*factor;
  const y=(c.y+(e.clientY-view.top)*c.w/view.width-m.y)*factor;
  if(start){
    edit.before=ctx.getImageData(0,0,layer.width,layer.height);
    edit.last={x,y};
  }
  ctx.save();
  ctx.globalCompositeOperation=edit.tool==='erase'?'destination-out':'source-over';
  ctx.lineWidth=Math.max(1,17*c.w/view.width*factor);
  ctx.lineCap='round';ctx.beginPath();ctx.moveTo(edit.last.x,edit.last.y);
  ctx.lineTo(x+.001,y);ctx.stroke();ctx.restore();
  edit.last={x,y};
  paintEdit();
}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$('undoBrush').onclick=()=>{
  if(edit.before)context(edit.mask).putImageData(edit.before,0,0);
  edit.before=null;paintEdit();
};
cropCanvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  cropCanvas.setPointerCapture(e.pointerId);
  if(edit.tool!=='move'){brush(e,true);return;}
  const {x,y}=edit.crop;
  edit.start={x,y,px:e.clientX,py:e.clientY};
};
cropCanvas.onpointermove=e=>{
  if(edit?.tool!=='move'&&edit?.last&&cropCanvas.hasPointerCapture(e.pointerId)){brush(e,false);return;}
  if(!edit?.start||!cropCanvas.hasPointerCapture(e.pointerId))return;
  const {start:s,crop:c}=edit,ratio=c.w/cropCanvas.getBoundingClientRect().width;
  c.x=s.x-(e.clientX-s.px)*ratio;c.y=s.y-(e.clientY-s.py)*ratio;
  limitEdit();paintEdit();
};
cropCanvas.onlostpointercapture=()=>{if(edit){edit.start=null;edit.last=null;}};
cropCanvas.onkeydown=e=>{
  const dir={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(!dir)return;
  e.preventDefault();edit.crop.x+=dir[0]*edit.crop.w*.01;edit.crop.y+=dir[1]*edit.crop.w*.01;
  limitEdit();paintEdit();
};

async function download(){
  if(!photos.length||busy)return;
  const m=layout();
  exportController=new AbortController();
  lock(true);
  $('progressText').textContent=m.width+' × '+m.height+' px';
  $('percent').value=0;
  $('progress').showModal();
  try{
    await pause();
    const encode=m.frame?frames.exportPNG:encodeGrid;
    const blob=await encode(m,photos,renderTile,progress=>{
      $('percent').value=progress*100;
      $('progressText').textContent=m.width+' × '+m.height+' px · '+Math.round(progress*100)+'%';
    },exportController.signal);
    exportController.signal.throwIfAborted();
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='Framekit-'+m.width+'x'+m.height+'.png';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),120000);
    status('PNG ready · '+m.width+' × '+m.height+' px');
  }catch(e){
    if(e.name!=='AbortError'){
      console.error(e);status('Export failed. Try a smaller size in a current browser.');
    }
  }finally{$('progress').close();exportController=null;lock(false);}
}
$('download').onclick=download;
$('stop').onclick=()=>exportController?.abort();
$('progress').oncancel=e=>{e.preventDefault();exportController?.abort();};
$('dismiss').onclick=()=>status('');
$('help').onclick=()=>$('info').showModal();
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('samples').onclick=loadSamples;
$('upload').onclick=$('emptyAdd').onclick=()=>$('files').click();
$('files').onchange=e=>{importFiles([...e.target.files]);e.target.value='';};
$('fewer').onclick=()=>{across=Math.max(1,across-1);frames.manual();zoom=null;arrange();};
$('more').onclick=()=>{across=Math.min(20,across+1);frames.manual();zoom=null;arrange();};
$('across').onchange=e=>{across=clamp(Math.round(+e.target.value)||1,1,20);frames.manual();zoom=null;arrange();};
$('across').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
$('gap').oninput=$('margin').oninput=$('size').onchange=()=>{zoom=null;arrange();};
$('auto').onchange=()=>updatePhotos('auto');
$('white').onchange=()=>{
  if(sampleMode)sampleWhiteChoice=$('white').checked;
  updatePhotos('white');
};
$('resetGrid').onclick=()=>{if(frames.active())frames.resetGrid();else{across=4;$('gap').value=32;$('margin').value=64;}zoom=null;arrange();};
$('fit').onclick=$('scale').onclick=()=>setZoom(null);
$('in').onclick=()=>setZoom(scale*1.35);
$('out').onclick=()=>setZoom(scale/1.35);
$('shuffle').onclick=()=>{
  const original=photos.slice();
  for(let i=photos.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [photos[i],photos[j]]=[photos[j],photos[i]];
  }
  if(photos.every((p,i)=>original[i]===p))photos.reverse();
  display();
};
function clearAll(){
  photos=[];sampleMode=false;zoom=null;
  $('white').checked=true;
  $('confirm').close();
  display();status('');
}
$('clear').onclick=()=>sampleMode?clearAll():$('confirm').showModal();
$('removeAll').onclick=clearAll;
const dragTarget=document.querySelector('.drag-target');
window.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return;
  e.preventDefault();
  if(!busy&&!document.querySelector('dialog[open]'))dragTarget.hidden=false;
});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)dragTarget.hidden=true;});
window.addEventListener('drop',e=>{
  dragTarget.hidden=true;
  if(e.dataTransfer.types.includes('Files')){
    e.preventDefault();
    const files=[...e.dataTransfer.files];
    if(files.some(f=>/\.psd$/i.test(f.name)) || (e.target.closest('#framePanel,#importFrames')&&files.every(f=>/\.png$/i.test(f.name))))frames.importFiles(files);
    else importFiles(files);
  }
});
window.addEventListener('paste',e=>{
  if(e.clipboardData.files.length)importFiles(e.clipboardData.files);
});
new ResizeObserver(arrange).observe($('stage'));
wireGroups();
frames.install(lock);
loadSamples();

