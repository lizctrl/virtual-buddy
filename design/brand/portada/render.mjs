// node render.js <ancho|alto> <luz|mask> <altoPx> <muestras> [vacia]
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const V={ancho:{ar:16/9,cam:[-2.75,3.0,15.2],at:[-2.75,2.1,0],fov:.5,page:[5.7,3.9]},alto:{ar:9/16,cam:[0,4.0,17.5],at:[0,3.25,0],fov:.66,page:[4.5,5.3]}};
const L={1:{s:[-.78,.50,.62],c:[3.9,3.15,2.25],k:[.62,.74,.92],seed:0,e:.42},2:{s:[-.42,.80,.68],c:[4.1,3.7,3.05],k:[.70,.80,.92],seed:1.2,e:.31},3:{s:[.30,.78,.70],c:[4.1,3.6,2.85],k:[.70,.78,.88],seed:2.6,e:.37},4:{s:[.80,.36,.55],c:[5.0,2.75,1.15],k:[.62,.56,.66],seed:4.1,e:.44}};
export { V };
if (import.meta.url === `file://${process.argv[1]}`) (async()=>{const [,,v,l,hh,sp,solo]=process.argv;const e=solo==='vacia';const c=V[v],m=l==='mask',q=L[m?1:l];const H=+hh,W=Math.round(H*c.ar/2)*2;
const b=await chromium.launch({executablePath:process.env.CH,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',x=>console.log(x.text()));
const url=await p.evaluate(async({A,B,W,H,c,q,m,e,sp})=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:true});g.getExtension('EXT_color_buffer_float');
const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw g.getShaderInfoLog(x);return x};
const pr=f=>{const x=g.createProgram();g.attachShader(x,sh(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));g.attachShader(x,sh(g.FRAGMENT_SHADER,f));g.linkProgram(x);return x};
const P=pr(A),Q=pr(B);const mk=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,W,H);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f}};
let a=mk(),d=mk();g.viewport(0,0,W,H);g.bindVertexArray(g.createVertexArray());const U=n=>g.getUniformLocation(P,n);const nz=v=>{const k=Math.hypot(...v);return v.map(x=>x/k)};
g.useProgram(P);g.uniform2f(U('res'),W,H);g.uniform1i(U('maskMode'),m?1:0);g.uniform1i(U('empty'),e?1:0);g.uniform3fv(U('camP'),c.cam);g.uniform3fv(U('camT'),c.at);g.uniform1f(U('fov'),c.fov);g.uniform2fv(U('page'),c.page);g.uniform3fv(U('sunDir'),nz(q.s));g.uniform3fv(U('sunCol'),q.c);g.uniform3fv(U('skyCol'),q.k);g.uniform1f(U('seed0'),q.seed);
for(let i=0;i<sp;i++){g.useProgram(P);g.uniform1i(U('frame'),i);g.bindFramebuffer(g.FRAMEBUFFER,d.f);g.bindTexture(g.TEXTURE_2D,a.t);g.drawArrays(g.TRIANGLES,0,3);[a,d]=[d,a];g.flush();if(i%4==3){g.bindFramebuffer(g.FRAMEBUFFER,a.f);g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,new Float32Array(4));await new Promise(r=>setTimeout(r))}}
g.useProgram(Q);g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,a.t);g.uniform1f(g.getUniformLocation(Q,'n'),sp);g.uniform1f(g.getUniformLocation(Q,'expo'),q.e);g.uniform1i(g.getUniformLocation(Q,'maskMode'),m?1:0);g.drawArrays(g.TRIANGLES,0,3);return cv.toDataURL('image/png')},{A:fs.readFileSync('scene.glsl','utf8'),B:fs.readFileSync('show.glsl','utf8'),W,H,c,q,m,e,sp:+sp});
fs.mkdirSync('out',{recursive:true});fs.writeFileSync(`out/${v}-${l}${e?'-vacia':''}.png`,Buffer.from(url.split(',')[1],'base64'));console.log(v,l,W,H);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
