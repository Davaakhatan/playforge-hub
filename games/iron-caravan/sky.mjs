// One half-turn spans the painting. On the return arc, dissolve the
// painted sun and its halo into a neighbouring bank of clouds.
export const skySample = `
vec3 valleySky(sampler2D skyMap, vec3 rayDir){
 float az=mod(atan(-rayDir.z,-rayDir.x)/3.14159265+.231,2.);
 float u=1.-abs(az-1.);
 float v=.5+.61*asin(clamp(rayDir.y,-1.,1.));
 vec3 painted=texture2D(skyMap,vec2(u,v)).rgb;
 float mask=step(1.,az)*(1.-smoothstep(.055,.26,abs(u-.333)));
 vec3 clouds=texture2D(skyMap,vec2(.8-.27*u,v)).rgb;
 return mix(painted,clouds,mask);
}
`;
