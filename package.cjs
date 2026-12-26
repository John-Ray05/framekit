const fs=require('node:fs');
const path=require('node:path');
process.chdir(__dirname);
const dist=path.resolve('dist');
const read=(f,fmt='utf8')=>fs.readFileSync(path.join(dist,f),fmt);
const mime={js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',tflite:'application/octet-stream',png:'image/png'};
// Strip local asset versions before inlining the stylesheet and scripts.
let html=read('index.html').replace(/((?:href|src)="[\w.-]+\.(?:css|js))\?v=[\w.-]+"/g,'$1"');
const css=read('style.css').replace('assets/dm-sans.woff2','data:font/woff2;base64,'+read('assets/dm-sans.woff2','base64'));
html=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>');
html=html.replaceAll('assets/framekit.svg','data:image/svg+xml;base64,'+read('assets/framekit.svg','base64'));
html=html.replace('<script src="theme.js"></script>',()=>'<script>'+read('theme.js')+'</script>');
const data={};
for(const f of fs.readdirSync(path.join(dist,'assets'))){
 const type=mime[f.split('.').pop()];
 if(!type)continue;
 data[f]=[type,read('assets/'+f,'base64')];
}
let pack='window.framekitAssets={};\nfor(const [name,[mime,data]] of Object.entries('+JSON.stringify(data)+')){\n const raw=atob(data),buf=new Uint8Array(raw.length);\n for(let j=0;j<raw.length;j++)buf[j]=raw.charCodeAt(j);\n framekitAssets[name]=URL.createObjectURL(new Blob([buf],{type:mime}));\n}';
const notice=read('assets/NOTICE.txt')+'\n'+read('assets/Apache-2.0.txt')+'\n'+read('assets/DM-Sans-LICENSE.txt')+'\n'+read('assets/PSD-LICENSES.txt');
html=html.replace('<script src="png.js"></script>',()=>'<script type="text/plain" id="licenses">'+notice+'</script>\n<script>'+pack+'</script>\n<script>'+read('png.js')+'</script>');
html=html.replace('<script src="groups.js"></script>',()=>'<script>'+read('groups.js')+'</script>');
html=html.replace('<script src="frames.js"></script>',()=>'<script>'+read('frames.js')+'</script>');
html=html.replace('<script src="tour.js"></script>',()=>'<script>'+read('tour.js')+'</script>');
html=html.replace('<script src="app.js"></script>',()=>'<script>'+read('app.js')+'</script>');
fs.writeFileSync('Framekit.html',html);
console.log('Packaged bytes',fs.statSync('Framekit.html').size);

