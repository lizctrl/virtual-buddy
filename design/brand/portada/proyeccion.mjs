// Imprime las matrices que usa DayScene.module.css y AuthScene.module.css para colocar la hoja.
import { V } from './render.mjs';
const A=.262,FZ=.9;
for(const [k,c] of Object.entries(V)){const H=c.page[1]+.34,cy=H/2+.02-.024;const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nz=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)};
const f=nz(sub(c.at,c.cam)),r=nz(cr(f,[0,1,0])),u=cr(r,f);const [SW,SH]={ancho:[1600,900],alto:[900,1600],cuenta:[1000,1600]}[k];
const pj=(qx,qy)=>{const z=.1,p=[qx+.014,qy*Math.cos(A)+z*Math.sin(A)+.03,-qy*Math.sin(A)+z*Math.cos(A)+FZ];const d=sub(p,c.cam),w=dot(d,f),t=2*Math.tan(c.fov/2);return [SW/2+dot(d,r)/w/t*SH,SH/2-dot(d,u)/w/t*SH]};
const w=c.page[0]*200,h=c.page[1]*200,hx=c.page[0]/2,hy=c.page[1]/2;const src=[[0,0],[w,0],[w,h],[0,h]],dst=[pj(-hx,cy+hy),pj(hx,cy+hy),pj(hx,cy-hy),pj(-hx,cy-hy)];
const M=[],B=[];src.forEach(([x,y],i)=>{const [X,Y]=dst[i];M.push([x,y,1,0,0,0,-x*X,-y*X]);B.push(X);M.push([0,0,0,x,y,1,-x*Y,-y*Y]);B.push(Y)});
for(let i=0;i<8;i++){let m=i;for(let j=i;j<8;j++)if(Math.abs(M[j][i])>Math.abs(M[m][i]))m=j;[M[i],M[m]]=[M[m],M[i]];[B[i],B[m]]=[B[m],B[i]];for(let j=0;j<8;j++)if(j!=i){const q=M[j][i]/M[i][i];for(let n=i;n<8;n++)M[j][n]-=q*M[i][n];B[j]-=q*B[i]}}
const s=B.map((b,i)=>b/M[i][i]);const n=x=>+x.toPrecision(6);
console.log(k,w,h,dst.map(p=>p.map(Math.round)+'').join(' '),`matrix3d(${[s[0],s[3],0,s[6],s[1],s[4],0,s[7],0,0,1,0,s[2],s[5],0,1].map(n)})`)}
