#version 300 es
precision highp float; uniform sampler2D prev; uniform float n; uniform float expo; uniform int maskMode; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec4 c=texelFetch(prev,ivec2(gl_FragCoord.xy),0)/n; if(maskMode==1){ o=vec4(vec3(1)*c.a,c.a); return; } vec3 x=aces(c.rgb*expo); o=vec4(pow(x,vec3(1./2.2)),1); }
