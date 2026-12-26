'use strict';

// Artwork and font data live in memory for this browser tab only.
const frames=(()=>{
  const library=[],fonts=new Map(),families=['DM Sans','Arial','Georgia','Times New Roman','Verdana','Trebuchet MS','Courier New','Impact'];
  let selected=null,enabled=false,plain=null,reader=null,customCount=0,caption=['',''];
  const background=document.createElement('canvas');
  background.className='frame-art';
  // Keep the backing pixels independent of the visible sheet, even with cached grid CSS.
  Object.assign(background.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'0',pointerEvents:'none'});
  const active=()=>enabled&&!!selected;
  const fields=['left','top','right','bottom'];
  const round=n=>Math.round(n*10)/10;
  const color=c=>c&&Number.isFinite(c.r)?'#'+[c.r,c.g,c.b].map(n=>clamp(Math.round(n),0,255).toString(16).padStart(2,'0')).join(''):'#174f93';
  const effect=list=>list?.find(e=>e.enabled!==false);
  const fontFamily=name=>name.replace(/[-, ]?(?:ExtraBold|SemiBold|DemiBold|BoldItalic|BoldMT|Bold|Medium|Heavy|Black|Regular|Italic|Light|Book|Roman|Oblique|PSMT)$/i,'').replace(/([a-z])([A-Z])/g,'$1 $2').trim()||name;
  function styleFrom(layer){
    const text=layer.text,style={...text.style,...text.styleRuns?.[0]?.style};
    const [a,b,c,d,tx,ty]=text.transform||[1,0,0,1,0,0];
    const sy=Math.hypot(c,d)||1, font=style.font?.name||'DM Sans';
    const weight=style.fauxBold?700:/Black|Heavy/i.test(font)?900:/ExtraBold/i.test(font)?800:/SemiBold|DemiBold/i.test(font)?600:/Bold/i.test(font)?700:/Medium/i.test(font)?500:400;
    const italic=style.fauxItalic||/Italic|Oblique/i.test(font);
    const size=(style.fontSize||24)*sy*(style.verticalScale||1);
    const leading=style.autoLeading===false&&style.leading?style.leading*sy:size*1.15;
    const effects=layer.effects?.disabled?null:layer.effects;
    const lines=text.text.trim().split(/[\n\r]+/).length;
    const centered=text.paragraphStyle?.justification==='center';
    return {font,family:fontFamily(font),weight,italic,size:round(size),leading:leading/size,tracking:(style.tracking||0)/1000,
      color:color(effect(effects?.solidFill)?.color||style.fillColor),gradient:effect(effects?.gradientOverlay),
      shadows:(effects?.dropShadow||[]).filter(e=>e.enabled!==false),lines,
      x:centered&&tx>0?tx:(layer.left+layer.right)/2,
      y:ty>0?ty:(layer.top+layer.bottom)/2+size*.34-(lines-1)*leading/2};
  }
  async function loadReader(){
    if(!reader)reader=new Promise((ok,fail)=>{
      const script=document.createElement('script');
      script.src=asset('ag-psd.js');script.onload=()=>ok(window.agPsd);
      script.onerror=()=>{reader=null;fail(Error('Could not load the PSD reader.'));};
      document.head.append(script);
    });
    return reader;
  }
  function checkSize(w,h){
    if(!w||!h||w>12000||h>12000||w*h>32000000)throw Error('Use a frame under 32 megapixels and 12,000 px per side.');
  }
  // Find a large rectangular opening in a transparent or white raster frame.
  // A histogram search avoids mistaking a thin transparent outer edge for it.
  function opening(art){
    const k=Math.min(1,850/Math.max(art.width,art.height)),w=Math.max(1,Math.round(art.width*k)),h=Math.max(1,Math.round(art.height*k));
    const tmp=canvas(w,h),g=context(tmp);g.drawImage(art,0,0,w,h);
    const pixels=g.getImageData(0,0,w,h).data;
    let best=null;
    for(const white of [false,true]){
      const heights=new Uint32Array(w+1);
      for(let y=0;y<h;y++){
        const stack=[];
        for(let x=0;x<=w;x++){
          const i=(y*w+x)*4;
          const clear=white?pixels[i+3]>225&&Math.min(pixels[i],pixels[i+1],pixels[i+2])>242:pixels[i+3]<30;
          heights[x]=x<w&&clear?heights[x]+1:0;
          while(stack.length&&heights[stack.at(-1)]>heights[x]){
            const bh=heights[stack.pop()],left=stack.length?stack.at(-1)+1:0,bw=x-left,top=y+1-bh;
            if(bw<w*.18||bh<h*.12||left>w*.68||x<w*.32||top>h*.7||y<h*.24)continue;
            const score=bw*bh*(white?.98:1);
            if(!best||score>best.score)best={score,x:left*art.width/w,y:top*art.height/h,w:bw*art.width/w,h:bh*art.height/h};
          }
          stack.push(x);
        }
      }
    }
    return best||{x:art.width*.06,y:art.height*.06,w:art.width*.88,h:art.height*.74,estimated:true};
  }
  function rasterFrame(art,file,kind,styles=[],area=null,band=null){
    const {width:w,height:h}=art;
    const windowBox=area||opening(art);
    if(band){
      const top=band.top+(band.bottom-band.top)*.055;
      if(top>windowBox.y+windowBox.h*.5)windowBox.h=Math.min(windowBox.h,top-windowBox.y);
    }
    const insets={left:windowBox.x/w,top:windowBox.y/h,right:1-(windowBox.x+windowBox.w)/w,bottom:1-(windowBox.y+windowBox.h)/h};
    const yEnd=windowBox.y+windowBox.h;
    const fontSize=Math.max(7,Math.min(w/18,h*.064));
    const baseY=yEnd<h*.94?(h+yEnd)/2:h*.905;
    const defaults={font:'DM Sans',family:'DM Sans',weight:700,italic:false,size:round(fontSize),color:'#183753',leading:1.12,tracking:0,x:w/2,y:baseY+.35*fontSize,lines:1,shadows:[]};
    const style=styles.find(s=>s.lines===1)||styles[0]||defaults;
    const textWidth=band?Math.min(w*.93,(band.right-band.left)*.53):w*.88;
    return {name:file.name.replace(/\.(?:png|psd)$/i,''),kind,art,w,h,styles,style,textWidth,insets,originalInsets:{...insets},
      estimated:windowBox.estimated,overrides:{},factor:1,auto:true,across:4,gap:Math.max(1,Math.round(windowBox.h*.014)),margin:Math.max(2,Math.round(windowBox.h*.027))};
  }
  async function psdFrame(file){
    const data=await file.arrayBuffer(),header=new DataView(data);
    if(data.byteLength<26||header.getUint32(0)!==0x38425053||header.getUint16(4)!==1)throw Error('Choose a standard Photoshop PSD file.');
    checkSize(header.getUint32(18),header.getUint32(14));
    if(header.getUint16(24)!==3||header.getUint16(22)!==8)throw Error('Save as an 8-bit RGB PSD or a transparent PNG.');
    const api=await loadReader();
    const options={skipThumbnail:true,skipLinkedFilesData:true,skipCompositeImageData:true};
    const meta=api.readPsd(data,{...options,skipLayerImageData:true});
    let area=0;
    function measure(list){for(const l of list||[]){
      area+=Math.abs((l.right-l.left)*(l.bottom-l.top))||0;
      measure(l.children);
    }}
    measure(meta.children);
    if(area>96000000)throw Error('Too many layer pixels. Merge background layers or export a PNG.');
    const psd=api.readPsd(data,{...options,skipCompositeImageData:!!meta.children?.length});
    const art=canvas(psd.width,psd.height),g=context(art),texts=[];
    let border=null,band=null,drawn=false;
    function draw(list,opacity=1,group=''){
      for(const layer of list||[]){
        const name=layer.name||'';
        if(layer.text){
          // Keep inactive one- and two-line alternatives, but omit their raster placeholders.
          if(/lower[ _-]?third|caption|[12] *lin(er|e)/i.test(group+' '+name)||(!layer.hidden&&layer.top>psd.height*.6)){
            texts.push(styleFrom(layer));continue;
          }
        }
        if(layer.hidden)continue;
        const alpha=opacity*(layer.opacity??1);
        if(layer.children){draw(layer.children,alpha,group+' '+name);continue;}
        if(!layer.canvas)continue;
        let clearFill=false;
        if(/border|frame/i.test(name)&&layer.vectorMask?.paths?.length){
          const points=layer.vectorMask.paths[0].knots.map(k=>k.points);
          if(points.length===4){
            const xs=points.map(p=>p[2]),ys=points.map(p=>p[3]);
            const stroke=layer.vectorStroke?.strokeEnabled?layer.vectorStroke.lineWidth.value:0;
            const inset=Math.ceil(stroke*({inside:1,center:.5,outside:0}[layer.vectorStroke?.lineAlignment]??1));
            const x=Math.max(0,Math.round(Math.min(...xs)))+inset,y=Math.max(0,Math.round(Math.min(...ys)))+inset;
            const w=Math.min(art.width,Math.round(Math.max(...xs)))-inset-x,h=Math.min(art.height,Math.round(Math.max(...ys)))-inset-y;
            if(w>art.width*.2&&h>art.height*.15){
              border={x,y,w,h};
              const fill=layer.vectorFill?.color;
              clearFill=fill&&Math.min(fill.r,fill.g,fill.b)>248;
            }
          }
        }
        if(/lower[ _-]?third|nameplate|caption/i.test(group+' '+name)&&layer.top>art.height*.4)band=layer;
        g.save();g.globalAlpha=alpha;
        if(['multiply','screen','overlay','darken','lighten'].includes(layer.blendMode))g.globalCompositeOperation=layer.blendMode;
        g.drawImage(layer.canvas,layer.left,layer.top);g.restore();drawn=true;
        // Clear the white placeholder before drawing the lower-third artwork
        // so its overlap with the border is preserved on transparent exports.
        if(clearFill)g.clearRect(border.x,border.y,border.w,border.h);
      }
    }
    draw(psd.children);
    if(!drawn){
      if(!psd.canvas)throw Error('No visible frame artwork. Export a transparent PNG.');
      g.drawImage(psd.canvas,0,0);
    }
    const result=rasterFrame(art,file,'PSD',texts,border?{...border}:null,band);
    result.border=border;
    return result;
  }
  async function read(file){
    if(file.size>100*1024*1024)throw Error('Choose a frame under 100 MB.');
    if(/\.psd$/i.test(file.name))return psdFrame(file);
    if(!/\.png$/i.test(file.name)&&file.type!=='image/png')throw Error('Choose PNG or PSD frames.');
    const head=new DataView(await file.slice(0,24).arrayBuffer());
    if(head.byteLength<24||head.getUint32(0)!==0x89504e47)throw Error('Invalid PNG.');
    checkSize(head.getUint32(16),head.getUint32(20));
    const img=await createImageBitmap(file);
    const art=canvas(img.width,img.height);context(art).drawImage(img,0,0);img.close();
    return rasterFrame(art,file,'PNG');
  }
  function registerFont(label,css,missing=false){
    const id='font-'+fonts.size;
    fonts.set(id,{label,css,missing});$('typeface').add(new Option(label,id));
    return id;
  }
  async function resolveFont(style){
    const key=style.font;
    for(const [id,face] of fonts)if(face.ps===key||face.label===key)return id;
    // A PSD refers to installed fonts by PostScript name. Font files are never sent off device.
    const names=[key,key.replace(/-/g,' '),style.family].map(n=>'local('+JSON.stringify(n)+')').join(',');
    const css='FramekitLocal'+fonts.size;
    try{
      const font=await new FontFace(css,names,{weight:String(style.weight),style:style.italic?'italic':'normal'}).load();
      document.fonts.add(font);
      const id=registerFont(style.family,css);fonts.get(id).ps=key;return id;
    }catch{
      const id=registerFont(style.family,'DM Sans',true);fonts.get(id).ps=key;return id;
    }
  }
  async function addFont(file){
    if(!file||!selected)return;
    try{
      const css='FramekitUploaded'+(++customCount);
      const face=new FontFace(css,await file.arrayBuffer());
      await face.load();document.fonts.add(face);
      const name=file.name.replace(/\.[^.]+$/,'');
      const id=registerFont(name,css);
      const normalize=x=>x.replace(/[^a-z0-9]/gi,'').toLowerCase();
      for(const f of library)for(const style of f.styles){
        if(normalize(style.font)===normalize(name)){
          style.fontId=id;style.upload=true;
        }
      }
      selected.overrides.fontId=id;
      selected.overrides.upload=true;
      updateType();redraw();
    }catch{status('Could not load this font. Choose TTF, OTF, WOFF or WOFF2.');}
  }
  function textSettings(f){
    const lines=caption.filter(s=>s.trim());
    const n=Math.max(1,lines.length),s=f.styles.find(t=>t.lines===n)||f.style;
    const style={...s,...f.overrides};
    const font=fonts.get(style.fontId)||fonts.values().next().value;
    const scale=style.size/s.size;
    const mid=s.y+(s.lines-1)*s.size*s.leading/2-s.size*.35;
    const cy=(style.position??(mid/f.h))*f.h;
    const maxSize=Math.max(1,Math.min(cy,f.h-cy)*2/((n-1)*style.leading+1));
    return {...style,lines,cy,font,presetName:s.font,size:Math.min(style.size,maxSize),requested:style.size,effects:style.effects??!!(s.gradient||s.shadows.length),scale};
  }
  function drawType(g,f,t){
    if(!t.lines.length)return;
    g.save();
    const x=t.x||f.w*.5,limit=Math.min(f.textWidth,2*Math.min(x,f.w-x)*.98);
    function setFont(size){
      const weight=t.upload?'normal':t.weight;
      g.font=(t.italic&&!t.upload?'italic ':'')+weight+' '+size+'px "'+t.font.css+'", "DM Sans", sans-serif';
      if('letterSpacing' in g)g.letterSpacing=t.tracking*size+'px';
    }
    setFont(t.size);
    const widest=Math.max(...t.lines.map(line=>g.measureText(line).width));
    const size=t.size*Math.min(1,limit/Math.max(widest,1));
    t.drawn=size;
    setFont(size);
    g.textAlign='center';g.textBaseline='alphabetic';
    const leading=size*t.leading,y=t.cy+.35*size-leading*(t.lines.length-1)/2;
    const fill=(dx=0,dy=0)=>t.lines.forEach((line,i)=>g.fillText(line,x+dx,y+leading*i+dy));
    if(t.effects){
      for(const shadow of t.shadows.slice().reverse()){
        const d=(shadow.distance?.value||0)*t.scale,angle=(shadow.angle||0)*Math.PI/180;
        g.save();g.globalAlpha=shadow.opacity??1;
        g.fillStyle=color(shadow.color);
        if(shadow.size?.value)g.filter='blur('+Math.min(20,shadow.size.value*.45*t.scale*g.getTransform().a)+'px)';
        fill(-Math.cos(angle)*d,Math.sin(angle)*d);g.restore();
      }
    }
    g.fillStyle=t.color;
    const stops=t.gradient?.gradient?.colorStops;
    if(t.effects&&stops?.length){
      const half=(size+leading*(t.lines.length-1))*(t.gradient.scale||1)/2;
      const gradient=g.createLinearGradient(x,t.cy-half,x,t.cy+half);
      for(const stop of stops)gradient.addColorStop(clamp(t.gradient.reverse?1-stop.location:stop.location,0,1),color(stop.color));
      g.fillStyle=gradient;
    }
    fill();g.restore();
  }
  function artwork(c,f,m,fillOpening=false){
    const g=context(c);
    g.save();g.scale(c.width/f.w,c.height/f.h);
    // The preview has a white sheet behind it. Only the final collage needs a paper fill.
    if(fillOpening){
      const b=f.border||m.box;
      g.fillStyle='white';g.fillRect(b.x,b.y,b.w,b.h);
    }
    g.drawImage(f.art,0,0);
    drawType(g,f,m.text);g.restore();
  }
  function boxFor(f,t){
    const a=f.insets,x=a.left*f.w,y=a.top*f.h;
    const w=f.w*(1-a.left-a.right),bottom=f.h*(1-a.bottom);
    const textTop=t.cy-t.size*(.62+(t.lines.length-1)*t.leading/2);
    const end=t.lines.length&&textTop>y+f.h*.09?Math.min(bottom,textTop):bottom;
    return {x,y,w,h:Math.max(1,end-y)};
  }
  function layout(){
    const f=selected,k=f.factor,text=textSettings(f),box=boxFor(f,text);
    const n=photos.length,width=f.w*k,height=f.h*k;
    const margin=Math.min(+$('margin').value,Math.min(box.w,box.h)*.25);
    const widthIn=(box.w-2*margin)*k,heightIn=(box.h-2*margin)*k;
    function grid(cols){
      const rows=Math.max(1,Math.ceil(n/cols));
      const gap=Math.floor(Math.min(+$('gap').value*k,widthIn/(2*cols),heightIn/(2*rows)));
      const available=Math.min((widthIn-gap*(cols-1))/cols,(heightIn-gap*(rows-1))/(1.25*rows));
      return {cols,rows,gap,available};
    }
    let best=grid(Math.max(1,Math.min(across,n)));
    if(f.auto&&n){
      best=grid(1);
      for(let i=2;i<=Math.min(20,n);i++){
        const candidate=grid(i);
        if(candidate.available>best.available+.01)best=candidate;
      }
      across=best.cols;
    }
    const {cols,rows,gap}=best;
    const w=Math.max(1,Math.floor(best.available)),h=Math.max(1,Math.round(w*1.25));
    const startY=Math.round((box.y+box.h/2)*k-(rows*h+(rows-1)*gap)/2);
    const slots=photos.map((p,i)=>{
      const row=Math.floor(i/cols),count=Math.min(cols,n-row*cols);
      const startX=Math.round((box.x+box.w/2)*k-(count*w+(count-1)*gap)/2);
      return {x:startX+i%cols*(w+gap),y:startY+row*(h+gap)};
    });
    return {frame:f,box,text,width,height,w,h,slots,cols,rows};
  }
  function preview(sheet,m,scale){
    sheet.classList.add('framed');
    sheet.style.cssText='display:block;position:relative;isolation:isolate;width:'+m.width*scale+'px;height:'+m.height*scale+'px';
    const s=Math.min(3200/Math.max(m.width,m.height),Math.max(scale*(devicePixelRatio||1),1/m.frame.factor));
    background.width=Math.max(1,Math.round(m.width*s));background.height=Math.max(1,Math.round(m.height*s));
    artwork(background,m.frame,m);
    if(background.parentNode!==sheet)sheet.prepend(background);
    [...sheet.querySelectorAll('.tile')].forEach((tile,i)=>{
      const slot=m.slots[i];if(!slot)return;
      Object.assign(tile.style,{position:'absolute',zIndex:'1',left:100*slot.x/m.width+'%',top:100*slot.y/m.height+'%',width:100*m.w/m.width+'%',height:100*m.h/m.height+'%'});
    });
    const {drawn,requested}=m.text;
    $('fitNote').hidden=!drawn||drawn>=requested-.1;
    $('fitNote').textContent=drawn?'Text fitted to '+round(drawn)+' px to stay inside the frame.':'';
    $('frameNote').textContent=m.cols+' across · '+m.rows+' '+(m.rows===1?'row':'rows')+' · '+m.w+' × '+m.h+' px per portrait';
  }
  function detach(sheet){
    background.remove();sheet.classList.remove('framed');sheet.style.cssText='';
    sheet.querySelectorAll('.tile').forEach(el=>el.removeAttribute('style'));
  }
  async function exportPNG(m,list,render,report,signal){
    const out=canvas(m.width,m.height);
    try{
      await document.fonts.ready;
      artwork(out,m.frame,m,true);
      const ctx=context(out);
      for(let i=0;i<list.length;i++){
        signal.throwIfAborted();
        const img=await sourceOf(list[i]);
        const {x,y}=m.slots[i];
        try{
          ctx.save();ctx.beginPath();ctx.rect(x,y,m.w,m.h);ctx.clip();ctx.translate(x,y);
          const p=list[i];
          paint(ctx,p,img,p.crop,p.white,0,m.w);
          ctx.restore();
        }finally{release(list[i],img);}
        report((i+1)/(list.length+1));await pause();
      }
      signal.throwIfAborted();
      const result=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
      if(!result)throw Error('PNG size unsupported');
      report(1);return result;
    }finally{out.width=out.height=1;}
  }
  function showPanel(frame){
    $('gridPanel').hidden=frame;$('framePanel').hidden=!frame;
    $('gridTab').setAttribute('aria-pressed',!frame);$('frameTab').setAttribute('aria-pressed',frame);
    document.querySelector('aside').scrollTop=0;
  }
  function gridState(){return {across,gap:+$('gap').value,margin:+$('margin').value};}
  function setGrid(state){across=state.across;$('gap').value=state.gap;$('margin').value=state.margin;}
  function resetGrid(){
    const f=selected,b=boxFor(f,textSettings(f));
    f.auto=true;$('gap').value=Math.max(1,Math.round(b.h*.014));$('margin').value=Math.max(2,Math.round(b.h*.027));
  }
  function redraw(){zoom=null;arrange();}
  function updateType(){
    const f=selected,t=textSettings(f);
    $('typeface').value=t.fontId;
    $('typeStyle').value=t.weight+(t.italic?'i':'');
    if(!$('typeStyle').value)$('typeStyle').value='700i';
    $('typeSize').value=round(t.requested);$('typeColor').value=t.color;
    $('typePosition').value=round(t.cy*100/f.h);
    track($('typePosition'));$('positionValue').textContent=$('typePosition').value+'%';
    $('effectsRow').hidden=!t.gradient&&!t.shadows.length;
    $('typeEffects').checked=t.effects;
    $('fontNote').textContent=t.font.missing?t.font.label+' unavailable. Using DM Sans. Load a local font to match.':
      t.upload?'Using your local font file.':f.styles.length?'PSD preset · '+t.presetName+(t.lines.length>1?' · 2 lines':' · 1 line'):'Set the style for this image frame.';
  }
  function updateInsets(){
    for(const key of fields){
      const el=$('inset-'+key);el.value=round(selected.insets[key]*100);
      $('value-'+key).textContent=el.value+'%';track(el);
    }
  }
  function choose(f,on=true){
    if(active())Object.assign(selected,gridState());
    else if(on)plain=gridState();
    selected=f;enabled=!!f&&on;
    $('useFrame').checked=enabled;$('frameControls').hidden=!enabled;
    $('panelTabs').hidden=!library.length;$('importFrames').hidden=!!library.length;
    $('frameList').replaceChildren(...library.map((v,i)=>new Option(v.name+' · '+v.kind,String(i))));
    $('frameList').selectedIndex=library.indexOf(f);
    document.querySelector('.resolution').hidden=enabled;
    if(!enabled){
      if(plain)setGrid(plain);
      if(!library.length)showPanel(false);
      redraw();return;
    }
    setGrid(f);updateType();updateInsets();
    const sizes=[1,2,3,4].filter(k=>k*f.w<=12000&&k*f.h<=12000&&f.w*f.h*k*k<=48000000);
    $('frameSize').replaceChildren(...sizes.map(k=>new Option(k+'×  ·  '+k*f.w+' × '+k*f.h+' px',String(k))));
    $('frameSize').value=f.factor;
    redraw();
  }
  function lock(value){
    for(const id of ['importFrames','addFrames','frameList','useFrame','discardFrame','blankPNG','addFont'])$(id).disabled=value;
  }
  async function importFiles(files){
    if(!files.length||busy||document.querySelector('dialog[open]'))return;
    const errors=[],added=[];
    setBusy(true);
    try{
      for(const [i,file] of [...files].entries()){
        try{
          status('Reading frame '+(i+1)+' of '+files.length,true);await pause();
          const f=await read(file);
          const pixels=library.reduce((sum,v)=>sum+v.w*v.h,0);
          if(pixels+f.w*f.h>64000000)throw Error('Remove a frame to free up space.');
          for(const s of new Set([f.style,...f.styles]))s.fontId=await resolveFont(s);
          library.push(f);added.push(f);
        }catch(e){console.warn('Frame import',e);errors.push(file.name+' — '+String(e.message||'Cannot open this file.').slice(0,100));}
      }
      if(added.length){
        choose(added[0]);showPanel(true);
        if(added[0].estimated)errors.push('Check Adjust photo area for the opening.');
      }
      status(errors.length?errors.slice(0,2).join(' '):added.length>1?'Imported '+added.length+' frames. Choose one from the frame menu.':'');
    }finally{setBusy(false);}
  }
  function blankPNG(){
    const f=selected;
    f.art.toBlob(blob=>{
      if(!blob){status('Unable to save the frame.');return;}
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=f.name+' - blank.png';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    },'image/png');
  }
  let setBusy;
  function install(lockApp){
    setBusy=lockApp;
    families.forEach(family=>registerFont(family,family));
    $('frameFiles').onchange=e=>{const files=[...e.target.files];e.target.value='';importFiles(files);};
    $('addFrames').onclick=$('importFrames').onclick=()=>$('frameFiles').click();
    $('gridTab').onclick=()=>showPanel(false);$('frameTab').onclick=()=>showPanel(true);
    $('frameList').onchange=e=>choose(library[+e.target.value]);
    $('useFrame').onchange=e=>choose(selected,e.target.checked);
    $('blankPNG').onclick=blankPNG;
    $('discardFrame').onclick=()=>{
      const idx=library.indexOf(selected);
      library.splice(idx,1);choose(library[Math.min(idx,library.length-1)]||null);
    };
    for(const [i,id] of ['captionOne','captionTwo'].entries())$(id).oninput=e=>{
      caption[i]=e.target.value;updateType();arrange();
    };
    $('resetType').onclick=()=>{selected.overrides={};updateType();arrange();};
    $('typeface').onchange=e=>{
      const id=e.target.value;Object.assign(selected.overrides,{fontId:id,upload:fonts.get(id).css.startsWith('FramekitUploaded')});
      updateType();arrange();
    };
    $('addFont').onclick=()=>$('fontFile').click();
    $('fontFile').onchange=e=>{addFont(e.target.files[0]);e.target.value='';};
    $('typeStyle').onchange=e=>{
      Object.assign(selected.overrides,{weight:parseInt(e.target.value,10),italic:e.target.value.endsWith('i'),upload:false});
      arrange();
    };
    $('typeSize').oninput=e=>{
      if(+e.target.value>0){selected.overrides.size=clamp(+e.target.value,1,2000);arrange();}
    };
    $('typeSize').onchange=updateType;
    $('typeColor').oninput=e=>{
      Object.assign(selected.overrides,{color:e.target.value,effects:false});
      $('typeEffects').checked=false;arrange();
    };
    $('typeEffects').onchange=e=>{selected.overrides.effects=e.target.checked;arrange();};
    $('typePosition').oninput=e=>{
      selected.overrides.position=+e.target.value/100;track(e.target);
      $('positionValue').textContent=e.target.value+'%';arrange();
    };
    $('frameSize').onchange=e=>{selected.factor=+e.target.value;redraw();};
    for(const [idx,key] of fields.entries()){
      const block=document.createElement('div');block.className='slider';
      block.innerHTML='<div class="row"><label for="inset-'+key+'">'+key[0].toUpperCase()+key.slice(1)+'</label><output id="value-'+key+'"></output></div><input id="inset-'+key+'" type="range" min="0" max="90" step=".1">';
      $('insetFields').append(block);
      $('inset-'+key).oninput=e=>{
        const opposite=fields[(idx+2)%4];
        selected.insets[key]=clamp(+e.target.value/100,0,.92-selected.insets[opposite]);updateInsets();arrange();
      };
    }
    $('resetInsets').onclick=()=>{selected.insets={...selected.originalInsets};updateInsets();arrange();};
  }
  return {install,active,preview,layout,detach,exportPNG,importFiles,lock,resetGrid,showPanel,manual:()=>{if(active())selected.auto=false;}};
})();
