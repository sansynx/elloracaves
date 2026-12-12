import * as T from "three";
export function sky(stone: { value: T.Texture }) {
  return new T.Mesh(
    new T.SphereGeometry(520, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { noiseTex: stone },
      vertexShader: `varying vec3 ray;void main(){ray=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D noiseTex;
  void main(){
    vec3 p=normalize(ray);
    float angle=atan(p.x,p.z)/6.283185;
    vec3 col=mix(vec3(.99,.703,.421),vec3(.284,.137,.079),smoothstep(-.055,.35,p.y));
    float sun=max(0.,dot(p,normalize(vec3(-.73,.154,-.653))));
    col+=vec3(.63,.391,.159)*pow(sun,13.);
    float cloud=texture2D(noiseTex,vec2(angle*4.,p.y*4.2)).r;
    col=mix(col,vec3(1.,.842,.674),.32*smoothstep(.5,.93,cloud));
    for(int i=0;i<4;i++){
      float f=float(i);
      float h=texture2D(noiseTex,vec2(angle*3.,.2+f*.3)).r*.075+.011-.031*f;
      col=mix(col,mix(vec3(.56,.343,.212),vec3(.138,.081,.055),f*.26),1.-smoothstep(h-.002,h,p.y));
    }
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
    }),
  );
}
