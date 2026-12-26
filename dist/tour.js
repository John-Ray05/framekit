'use strict';

// Remember only that this browser has seen the tour. Some private windows
// and offline file viewers allow session storage but block local storage.
function seenTour(mark=false){
  const key='framekit.tourSeen.v1';
  for(const name of ['localStorage','sessionStorage']){
    try{
      if(mark){window[name].setItem(key,'1');return true;}
      if(window[name].getItem(key)==='1')return true;
    }catch{} // The editor and manual replay still work without storage.
  }
  return false;
}

function installTour(){
  const tour=$('tour'),card=$('tourCard'),spot=$('tourSpot');
  const sidebar=document.querySelector('aside'),stage=$('stage');
  const steps=[
    {
      target:'#upload',icon:'upload',title:'Welcome to Framekit',
      copy:'Choose <strong>Add photos</strong> or drop in a group shot to replace the samples. Your photos stay on this device.'
    },
    {
      target:'.layout',icon:'grid',title:'Set up your grid',
      copy:'Choose up to 20 photos per row. Adjust the spacing and outer margin. Framekit centers the last row for you.'
    },
    {
      target:'.portraits',icon:'face',title:'Turn faces into portraits',
      copy:'<strong>Auto-crop faces</strong> splits group shots into portraits. Use <strong>Review faces</strong> after import to add anyone missed or keep the group together.'
    },
    {
      target:'.tile',icon:'edit',title:'Edit and reorder',
      copy:'Select a portrait to crop it or use <strong>Auto-fit</strong>. Drag it onto another portrait to change the order.'
    },
    {
      target:'#importFrames',icon:'frame',title:'Add a frame and caption',
      copy:'Import a PNG or PSD frame for the whole collage. In <strong>Frame &amp; text</strong>, add a caption and choose its font, size and color.'
    },
    {
      target:'#download',icon:'download',title:'Save your collage',
      copy:'Select <strong>Download PNG</strong> before closing or refreshing this tab. To replay the tour, open <strong>How it works</strong> using the question mark.'
    }
  ];
  const marks=steps.map(()=>$('tourTrack').appendChild(document.createElement('span')));
  let index=0,previous;

  function currentTarget(){
    const selector=steps[index].target;
    if(selector==='#importFrames' && $('importFrames').hidden)return $('frameTab');
    if(selector!=='.tile')return document.querySelector(selector);
    if($('sheet').hidden)return $('emptyAdd');
    // At higher zoom the first portrait may be scrolled out of the preview.
    const view=stage.getBoundingClientRect();
    let best,area=0;
    for(const tile of document.querySelectorAll('#sheet .tile')){
      const r=tile.getBoundingClientRect();
      const w=Math.max(0,Math.min(view.right,r.right)-Math.max(view.left,r.left));
      const h=Math.max(0,Math.min(view.bottom,r.bottom)-Math.max(view.top,r.top));
      if(w*h>area){area=w*h;best=tile;}
      if(w>=r.width-1 && h>=r.height-1)break;
    }
    return best||stage;
  }

  function position(){
    if(!tour.open)return;
    const width=tour.clientWidth,height=tour.clientHeight;
    const mobile=matchMedia('(max-width:735px)').matches;
    const margin=14,gap=23,pad=5;
    card.style.removeProperty('--card-height');
    card.style.removeProperty('width');
    let cw=card.offsetWidth,ch=card.offsetHeight;
    let target=currentTarget();
    const roomForSettings=mobile?height-ch-gap-44:sidebar.clientHeight-2*margin;
    if(target.matches('section') && target.offsetHeight>roomForSettings){
      target=target.matches('.layout')?$('across').closest('.row'):$('auto').closest('.row');
    }
    if(mobile && target===$('upload') && target.offsetHeight+ch+gap+44>height){
      target=target.querySelector('span');
    }
    // Scroll just the relevant pane. Never change the zoom, selection or photos.
    if(sidebar.contains(target)){
      const r=target.getBoundingClientRect();
      if(mobile){
        window.scrollBy(0,r.bottom-height+margin);
      }else{
        const bounds=sidebar.getBoundingClientRect();
        if(r.top<bounds.top+margin)sidebar.scrollTop+=r.top-bounds.top-margin;
        else if(r.bottom>bounds.bottom-margin)sidebar.scrollTop+=r.bottom-bounds.bottom+margin;
      }
    }else if(mobile){
      window.scrollTo(0,0);
      if(stage.contains(target)){
        const r=target.getBoundingClientRect();
        const room=r.top-document.querySelector('header').offsetHeight-margin;
        window.scrollBy(0,Math.max(0,Math.min(room,r.bottom+pad+gap+ch+margin-height)));
      }
    }

    const r=target.getBoundingClientRect();
    const clip=stage.contains(target)?stage.getBoundingClientRect():tour.getBoundingClientRect();
    const l=Math.max(6,clip.left,r.left-pad),t=Math.max(6,clip.top,r.top-pad);
    const right=Math.min(width-6,clip.right,r.right+pad),bottom=Math.min(height-6,clip.bottom,r.bottom+pad);
    Object.assign(spot.style,{left:l+'px',top:t+'px',width:(right-l)+'px',height:(bottom-t)+'px'});

    // On a short landscape screen a narrower card can fit beside a portrait
    // without covering it or putting the navigation below the fold.
    const sideRoom=Math.floor(Math.max(l,width-right)-gap-margin);
    if(sideRoom>=245 && sideRoom<cw && Math.max(t,height-bottom)<ch+gap+margin){
      card.style.width=sideRoom+'px';
      cw=card.offsetWidth;ch=card.offsetHeight;
    }
    const cx=(l+right)/2,cy=(t+bottom)/2;
    let x,y,tipX,tipY;
    const fitsRight=right+gap+cw+margin<=width;
    if(fitsRight || l>=cw+gap+margin){
      x=fitsRight?right+gap:l-gap-cw;
      y=clamp(cy-ch/2,margin,height-ch-margin);
      tipX=fitsRight?0:cw;
      tipY=clamp(cy-y,24,ch-24);
    }else{
      const below=height-bottom>=t;
      const available=(below?height-bottom:t)-gap-margin;
      card.style.setProperty('--card-height',Math.max(80,available)+'px');
      x=clamp(cx-cw/2,margin,width-cw-margin);
      y=below?bottom+gap:t-gap-card.offsetHeight;
      tipX=clamp(cx-x,24,cw-24);
      tipY=below?0:card.offsetHeight;
    }
    card.style.left=x+'px';card.style.top=y+'px';
    card.style.setProperty('--tip-x',tipX+'px');card.style.setProperty('--tip-y',tipY+'px');
  }

  function show(i){
    if(i===steps.length){tour.close();return;}
    index=i;
    const step=steps[i],last=i===steps.length-1;
    $('tourStep').textContent='Step '+(i+1)+' of '+steps.length;
    $('tourIcon').dataset.icon=step.icon;
    icon($('tourIcon'));
    $('tourTitle').textContent=step.title;
    let copy=step.copy;
    if(step.target==='#upload' && $('sample').hidden){
      copy='Choose <strong>Add photos</strong> to import portraits or a group shot. Up to 50 portraits fit in a collage. Photos stay on this device.';
    }
    if(step.target==='.tile' && matchMedia('(pointer:coarse)').matches){
      copy='Tap a portrait to crop it or use <strong>Auto-fit</strong>. Use <strong>Position</strong> in the editor to change the order.';
    }
    if(step.target==='#importFrames' && $('importFrames').hidden){
      copy='Open <strong>Frame &amp; text</strong> to select a frame, edit its caption or import another PNG or PSD.';
    }
    $('tourCopy').innerHTML=copy;
    $('tourSkip').hidden=last;
    $('tourBack').hidden=i===0;
    $('tourNext').textContent=last?'Finish':'Next';
    marks.forEach((mark,n)=>mark.className=n===i?'current':n<i?'done':'');
    position();
    card.firstElementChild.scrollTop=0;
    $('tourNext').focus({preventScroll:true});
  }
  // The grid can finish resizing after the viewport has already changed.
  // Watch its final geometry too, especially when rotating a phone.
  const observer=new ResizeObserver(position);
  function start(){
    if(busy || document.querySelector('dialog[open]'))return;
    previous={frameTab:$('gridPanel').hidden,sidebar:sidebar.scrollTop,page:scrollY};
    if(previous.frameTab)frames.showPanel(false);
    tour.showModal();
    show(0);
    seenTour(true);
    for(const element of [tour,stage,$('sheet')])observer.observe(element);
    document.fonts.ready.then(position);
  }
  tour.onclose=()=>{
    observer.disconnect();
    if(previous.frameTab)frames.showPanel(true);
    sidebar.scrollTop=previous.sidebar;
    window.scrollTo(0,previous.page);
  };
  $('tourSkip').onclick=()=>tour.close();
  $('tourBack').onclick=()=>show(index-1);
  $('tourNext').onclick=()=>show(index+1);
  tour.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowRight' || (e.key==='ArrowLeft' && index>0)){
      e.preventDefault();
      show(index+(e.key==='ArrowRight'?1:-1));
    }
  };
  $('replayTour').onclick=()=>{$('info').close();start();};
  if(!seenTour())start();
}
