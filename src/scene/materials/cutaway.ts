// One world-space visibility function for the entire escarpment. Apply the
// same offset to each tree's anchor, so branches never stretch during orbit.
export const cutawayGLSL = `
uniform vec3 carve;
float cutAmount(vec3 p) {
 float side=smoothstep(2.,22.,abs(p.x))*smoothstep(.015,.58,sign(p.x)*carve.x);
 float rear=smoothstep(10.,40.,-p.z)*smoothstep(.0,.62,-carve.y);
 float foreground=smoothstep(-22.,16.,dot(p.xz,carve.xy));
 float rim=(side+rear-side*rear)*carve.z*foreground;
 // The valley trees are already at ground level, outside the moving rim.
 if(p.z>46.)return 0.;
 // Keep nearby rock below a low lens across the front corners too.
 // A shared weight moves whole trees with the ground under their roots.
 float low=1.-smoothstep(42.,65.,cameraPosition.y);
 float proximity=1.-smoothstep(15.,39.,distance(p.xz,cameraPosition.xz));
 return max(rim,proximity*low*length(carve.xy));
}
`;
