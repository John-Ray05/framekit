'use strict';
// A PNG is a sequence of rows. Encode RGB in bands so tall grids don't hit
// the browser's maximum canvas height, even at 50 rows of 3000 pixels.
const encodeGrid = (() => {
  const table = Uint32Array.from({length:256}, (_,v) => {
    for(let k=0;k<8;k++) v = (v & 1) ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
    return v >>> 0;
  });
  const uint = n => new Uint8Array([n >>> 24,n >>> 16,n >>> 8,n]);
  function chunk(type,bytes) {
    const sign = new TextEncoder().encode(type);
    let crc = -1;
    for (const part of [sign,bytes]) {
      for(let i=0;i<part.length;i++) crc = table[(crc ^ part[i]) & 255] ^ (crc >>> 8);
    }
    return [uint(bytes.length),sign,bytes,uint(~crc)];
  }
  return async function encodeGrid(layout, photos, renderTile, report, signal) {
    const {width,height,margin,gap,w,h,cols,rows} = layout;
    const head = new Uint8Array([...uint(width),...uint(height),8,2,0,0,0]);
    const parts = [new Uint8Array([137,80,78,71,13,10,26,10]),...chunk('IHDR',head)];
    const stream = new CompressionStream('deflate');
    const writer = stream.writable.getWriter();
    const sink = stream.readable.pipeTo(new WritableStream({
      write(bytes) {parts.push(...chunk('IDAT',bytes));}
    }));
    const stride = width*3 + 1;
    const band = Math.max(1,Math.floor(40*1024*1024/stride));
    let completed=0;
    async function emit(rgb,n) {
      signal.throwIfAborted();
      // Sub filter significantly improves compression on photographic data.
      for(let k=0;k<n;k++){
        const start=k*stride;
        rgb[start]=1;
        for(let i=start+stride-1;i>start+3;i--) rgb[i]-=rgb[i-3];
      }
      await writer.write(rgb);
      completed+=n;
      report(completed/height);
    }
    async function blank(n){
      if(n) await emit(new Uint8Array(stride*n).fill(255),n);
    }
    try {
      await blank(margin);
      for(let row=0;row<rows;row++){
        if(row) await blank(gap);
        const rowStart=margin+(row===rows-1?layout.lastRowOffset:0);
        for(let y=0;y<h;y+=band) {
          const count=Math.min(band,h-y);
          const rgb=new Uint8Array(stride*count).fill(255);
          for(let j=0;j<cols;j++){
            const index=row*cols+j;
            if(index>=photos.length) break;
            signal.throwIfAborted();
            const tile=await renderTile(photos[index],w,y,count);
            const rgba=tile.getContext('2d').getImageData(0,0,w,count).data;
            tile.width=tile.height=1;
            let src=0;
            for(let line=0;line<count;line++) {
              let dst=line*stride+1+3*(rowStart+j*(w+gap));
              const end=src+4*w;
              while(src<end){
                rgb[dst++]=rgba[src++];
                rgb[dst++]=rgba[src++];
                rgb[dst++]=rgba[src++];
                src++;
              }
            }
            report((completed+count*(j+1)/cols)/height);
          }
          await emit(rgb,count);
        }
      }
      await blank(margin);
      await writer.close();
      await sink;
      parts.push(...chunk('IEND',new Uint8Array()));
      return new Blob(parts,{type:'image/png'});
    } catch(error) {
      await writer.abort().catch(()=>{});
      await sink.catch(()=>{});
      throw error;
    }
  };
})();
