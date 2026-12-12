// One world-space visibility function for the entire escarpment. Apply the
// same offset to each tree's anchor, so branches never stretch during orbit.
export const cutawayGLSL = `
uniform vec3 carve;
float cutAmount(vec3 p) {
 float side=smoothstep(2.,22.,abs(p.x))*smoothstep(.07,.44,sign(p.x)*carve.x);
 float rear=smoothstep(10.,40.,-p.z)*smoothstep(.01,.49,-carve.y);
 float foreground=smoothstep(-22.,16.,dot(p.xz,carve.xy));
 return max(side,rear)*carve.z*foreground*(1.-smoothstep(46.,48.,p.z));
}
`;
