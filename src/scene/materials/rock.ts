import { gardenSize, gardenStart } from "../garden";
import { cutProgress } from "../framing";
import { cutawayGLSL } from "./cutaway";
import * as T from "three";
import { smooth } from "../stone";
import { mineral } from "./noise";
export const carve = { value: new T.Vector3() };
export function cutaway(eye: T.Vector3, aim: T.Vector3, t: number) {
  const diff = carve.value.subVectors(eye, aim);
  present.value = smooth(t - 5);
  groundCover.value = 1 - smooth((t - 1.9) / 0.78);
  const amount = cutProgress(t);
  const dir = Math.atan2(diff.x, diff.z);
  carve.value.set(
    Math.sin(dir) * amount,
    Math.cos(dir) * amount,
    amount *
      (1 -
        smooth((Math.atan2(diff.y, Math.hypot(diff.x, diff.z)) - 0.37) / 0.62)),
  );
}
const present = { value: 0 };
const groundCover = { value: 0 };
const paint = { value: 0 };
export const stone = { value: mineral() };
export function finish(f: number) {
  paint.value = f;
}
const textures = {
  faceMap: { value: stone.value as T.Texture },
  grassMap: { value: stone.value as T.Texture },
  basaltMap: { value: stone.value as T.Texture },
  loaded: { value: 0 },
};
export async function loadMaterials() {
  const loader = new T.TextureLoader();
  const maps = ["cliff_side", "grass_ground", "rock_face_04"].map(
    async (path) => {
      const map = await loader.loadAsync("/assets/materials/" + path + ".webp");
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      return map;
    },
  );
  // Commit the three maps as a unit. If a request fails or stalls, keep the
  // procedural stone for the entire visit, even if that map arrives later.
  let timeout: number | undefined;
  const fallback = new Promise<null>((resolve) => {
    timeout = window.setTimeout(() => resolve(null), 12000);
  });
  const ready = await Promise.race([
    Promise.all(maps).catch(() => null),
    fallback,
  ]);
  clearTimeout(timeout);
  if (!ready) return;
  [textures.faceMap.value, textures.grassMap.value, textures.basaltMap.value] =
    ready;
  textures.loaded.value = 1;
}
export function surface(
  kind: "temple" | "cut" | "land",
  shade?: T.Texture,
  plan?: T.Texture,
) {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
  material.customProgramCacheKey = () => kind;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, textures);
    if (shade) shader.uniforms.treeShade = { value: shade };
    if (plan) shader.uniforms.gardenPlan = { value: plan };
    shader.uniforms.carve = carve;
    shader.uniforms.mineral = stone;
    shader.uniforms.groundCover = groundCover;
    shader.uniforms.finish = paint;
    shader.uniforms.present = present;
    const vary =
      "varying vec3 pRock; varying float vTone; varying vec3 faceDir; varying float erosion;\n" +
      (kind === "cut" ? "varying float depthCut;\n" : "");
    shader.vertexShader =
      vary +
      cutawayGLSL +
      "attribute float tone;\n" +
      (kind === "cut" ? "attribute float originalHeight;\n" : "") +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
   #include <begin_vertex>
   pRock=position;vTone=tone;faceDir=normal;erosion=0.;
   ${kind === "cut" ? "depthCut=originalHeight-position.y;" : ""}
   ${
     kind === "land"
       ? `
    float fade=position.y < 0. && tone>1.51 ? 0.:cutAmount(position);erosion=fade;
    transformed.y=mix(position.y,position.y*.066-.28,fade);
   `
       : ""
   }
  `,
      );
    shader.fragmentShader =
      vary +
      "uniform sampler2D faceMap, grassMap, basaltMap, treeShade, gardenPlan; uniform float loaded; uniform sampler2D mineral; uniform float finish;uniform float present; uniform float groundCover;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    vec3 p=pRock;
    vec3 n=abs(normalize(faceDir));
    vec2 uv=n.y>.68?p.xz:(n.x>n.z?p.zy:p.xy);
    vec3 rock=texture2D(mineral,uv*.066).rgb;
    vec3 grain=texture2D(mineral,uv*.45).rgb;
    vec3 stain=texture2D(mineral,uv*vec2(.137,.028)+rock.r*.046).rgb;
    float pit=1.-smoothstep(.04,.18,grain.g);
    float fleck=grain.b-.5;
    float speckle=.75+grain.g*.25+fleck*.25+rock.b*.23-.16*pit;
    float wet=smoothstep(.38,.88,stain.r*.67+rock.r*.33);
    vec3 basalt=mix(vec3(.342,.291,.233),vec3(.065,.058,.053),wet);
    basalt*=.59+rock.g*.58+stain.b*.31;
    float occlusion=.7+.30*smoothstep(0.,2.3,p.y);
    vec3 chips=texture2D(basaltMap,uv*.136+rock.r*.006).rgb;
    float stony=smoothstep(.14,.62,chips.r);
    vec3 rind=mix(vec3(.083,.085,.084),vec3(.308,.282,.254),stony);
    rind*=.77+.42*stain.r+.24*grain.b;
    float patina=smoothstep(.59,.81,rock.r*.61+stain.g*.25+chips.r*.36);
    rind=mix(rind,rind*vec3(1.16,.862,.634),patina);
    basalt=mix(basalt,rind,.83*loaded);
    vec2 groundUV=p.xz*.048;
    vec3 field=texture2D(grassMap,groundUV+vec2(.031,.02)*rock.r).rgb;
    float green=smoothstep(.23,.918,rock.r*.68+grain.g*.27+field.g*.36);
    vec3 meadow=mix(vec3(.222,.176,.076),vec3(.075,.144,.034),green)*pow(max(.01,field.g*2.36),2.1);
    meadow=mix(vec3(.10,.154,.039),meadow,loaded);
    ${
      kind === "temple"
        ? `
    vec3 lime=vec3(.784,.652,.445);
    float exposed=smoothstep(.48,.83,stain.r*.39+chips.g*.34+grain.r*.48);
    vec3 mineralColor=mix(vec3(.617,.456,.263),vec3(.656,.553,.384),grain.g);
    float border=1.-smoothstep(.02,.115,abs(fract(p.y*.79+stain.g*.015)-.22));
    vec3 ochre=mix(vec3(.441,.114,.043),vec3(.062,.201,.195),step(.48,fract(.275*p.y)));
    basalt=mix(basalt,mix(mineralColor,ochre,border),exposed*.47*smoothstep(3.,10.,p.y));
    basalt*=mix(1.,.64,smoothstep(.60,.804,stain.g*.69+grain.g*.36));
    float band=step(.79,fract(p.y*.731+.03*stain.r));
    vec3 plaster=mix(lime,vec3(.467,.093,.033),band*(1.-n.y)*.86);
    plaster=mix(plaster,vec3(.037,.177,.194),step(.875,fract(p.y*.333))*step(.5,n.y)*.88);
    float pigment=smoothstep(.03,.58,finish*1.36-.53*rock.r-.21*grain.g-.22*wet);
    basalt=mix(basalt,plaster,pigment*.91);
    occlusion*=.74+.26*smoothstep(.12,.94,faceDir.y+.63);
    `
        : ""
    }
    ${
      kind === "land"
        ? `
    if(vTone>1.51){
      vec2 maskUV=p.xz/256.+.5;
      float contact=mix(texture2D(treeShade,maskUV).r,1.,smoothstep(.21,.58,erosion));
      float edge=max(abs(maskUV.x-.5),abs(maskUV.y-.5));
      // Bare basalt walk on the rim and the curving modern garden paths.
      vec2 rim=vec2(abs(p.x)-23.,-41.-p.z);
      float rimDistance=max(rim.x,rim.y);
      float width=6.+2.7*sin(.127*p.z)+rock.g*3.;
      float walk=(1.-smoothstep(width-2.,width+1.,rimDistance))*(1.-smoothstep(41.,49.,p.z));
      if(p.y>.04){
        vec3 ledge=mix(vec3(.145,.138,.131),vec3(.413,.37,.313),rock.r)*(.52+.89*chips.g);
        meadow=mix(meadow,ledge,walk*.97*(1.-groundCover));
        float trail=abs(rimDistance-9.-2.16*sin(.093*p.z)+.52*(rock.r-.5));
        if(p.x>22. && p.z<46.)meadow=mix(meadow,vec3(.228,.172,.117)*(.61+.74*chips.g+.28*grain.b),present*(1.-smoothstep(.0,.21,erosion))*(1.-smoothstep(.37,.95,trail)));
      }else{
        float reach=max(0.,abs(p.x)-42.);
        vec2 planUV=vec2(clamp(p.x,-42.,42.),p.z-${gardenStart.toFixed(1)}+.95*sin(.14*reach))/${gardenSize.toFixed(1)}+vec2(.5,0.);
        vec2 path=texture2D(gardenPlan,planUV+.0016*(grain.rg-.5)).rg;
        float bounds=(1.-smoothstep(23.,52.,reach))*(1.-smoothstep(.91,.98,planUV.y));
        // Stagger the joints of warm, irregular basalt slabs. Filter them at
        // aerial distances to keep narrow seams from shimmering in motion.
        vec2 block=p.xz*vec2(1.15,1.71)+.027*(grain.rg-.5);
        float row=floor(block.y);
        block.x+=fract(sin(row*13.43)*839.76);
        float tile=fract(sin(dot(floor(block),vec2(17.25,32.87)))*742.32);
        vec2 joint=abs(fract(block)-.5);
        float seams=smoothstep(.448,.5,max(joint.x,joint.y))*(1.-smoothstep(.1,.68,max(fwidth(p.x),fwidth(p.z))));
        vec3 paving=mix(vec3(.175,.139,.108),vec3(.38,.309,.227),.42*tile+.58*rock.r);
        paving*=(.56+.55*chips.g+.31*stain.g+.21*grain.g)*(1.-.25*seams);
        vec3 lawn=meadow*.85+vec3(.021,.027,.003);
        float built=smoothstep(.05,.7,present)*bounds;
        vec3 garden=mix(lawn,paving,smoothstep(.06,.94,path.r))*(1.-.75*path.g);
        meadow=mix(meadow,garden,built);
      }
      meadow=mix(meadow,mix(vec3(.082,.074,.066),vec3(.074,.081,.033),smoothstep(3.,14.,rimDistance))*(.39+.78*chips.r+.64*rock.g),smoothstep(.035,.86,erosion));
      basalt=meadow*mix(max(.16,contact),1.,smoothstep(.46,.50,edge));
      float radius=length(p.xz);
      // Broad variations in scrub and exposed strata break up the repeating
      // lawn texture. World-space sampling keeps them fixed during an orbit.
      vec3 cover=texture2D(mineral,p.xz*.005).rgb;
      float scrub=smoothstep(.28,.73,.62*cover.r+.24*cover.g+.14*rock.r);
      vec3 hills=mix(vec3(.043,.071,.024),vec3(.182,.169,.073),scrub);
      float seam=texture2D(mineral,vec2((p.x+p.z)*.002,p.y*.024+cover.r*.13)).r;
      hills=mix(hills,vec3(.19,.14,.097),.72*smoothstep(.55,.8,seam));
      hills*=.42+.60*cover.g+.35*rock.r+.25*grain.g;
      basalt=mix(basalt,hills,smoothstep(94.,203.,radius));
      basalt=mix(basalt,vec3(.184,.125,.09),smoothstep(212.,485.,radius)*.66);
    }else if(n.y>.71&&p.y<.07){
      vec2 tile=abs(fract(p.xz*vec2(.64,.932)+.002*grain.r)-.5);
      basalt=mix(vec3(.251,.202,.163),vec3(.415,.344,.256),rock.r);
      basalt*=1.-.09*smoothstep(.462,.502,max(tile.x,tile.y));
      float gap=min(23.-abs(p.x),41.+p.z);
      float base=length(max(abs(p.xz+vec2(0.,8.))-vec2(12.,18.),0.));
      occlusion*=.48+.52*smoothstep(0.,6.,min(gap,base));
    }else{
      vec2 faceUV=vec2(abs(p.x)+p.z,p.y+1.45*rock.r);
      faceUV.y+=.085*sin(faceUV.x*.86)+.15*rock.r;
      vec3 cliff=texture2D(faceMap,faceUV*vec2(.048,.061)+rock.r*.013).rgb;
      float strata=texture2D(mineral,faceUV*vec2(.042,.285)).r;
      float sediment=cliff.r*.18+cliff.g*.64+cliff.b*.18;
      vec3 bed=mix(vec3(.035,.039,.045),vec3(.423,.365,.296),smoothstep(.12,.66,sediment));
      bed=mix(bed,bed*vec3(.62,.748,.57),smoothstep(.5,.78,wet*.64+chips.g*.45));
      basalt=mix(basalt,bed,loaded*.77);
      basalt*=.61+.71*chips.g+.39*grain.g;
      basalt*=.42+stain.r*.48+strata*.31;
      basalt*=1.-.4*smoothstep(.855,1.,stain.b);
    }
    `
        : ""
    }

    ${
      kind === "cut"
        ? `
    vec2 strataUV=vec2(p.x+p.z*.8,p.y+.32*rock.r);
    vec3 cliff=texture2D(faceMap,strataUV*vec2(.058,.074)).rgb;
    float strata=texture2D(mineral,strataUV*vec2(.052,.29)).r;
    vec3 wall=mix(vec3(.041,.034,.031),vec3(.365,.305,.238),smoothstep(.09,.63,cliff.g));
    basalt=mix(basalt,wall*(.51+.7*strata+.2*grain.g),loaded*(1.-smoothstep(.31,.83,n.y))*.79);
    basalt=mix(basalt,meadow,smoothstep(.35,.61,n.y)*groundCover*(1.-smoothstep(.12,.83,depthCut)));
    `
        : ""
    }
    diffuseColor.rgb=basalt*speckle*occlusion*(vTone>1.5?1.:vTone);
  `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
    normal=normalize(normal+.098*(grain-.5)+.079*(rock-.5));
  `,
        );
    if (kind === "cut") {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float grass=smoothstep(.35,.61,n.y)*groundCover*(1.-smoothstep(.12,.83,depthCut));
        outgoingLight=mix(outgoingLight,meadow*speckle*vec3(.83,.795,.74),grass*.92);
        #include <opaque_fragment>
        `,
      );
    }
    if (kind === "land")
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      // The cutaway moves terrain outside the static shadow frustum.
      // Blend to diffuse sky light there to avoid a visible shadow boundary.
      if(abs(vTone-.76)<.001)outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.85,.78,.72),.82);
      if(vTone>1.51)outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.83,.795,.74),.9+.1*smoothstep(.0,.27,erosion));
      #include <opaque_fragment>
    `,
      );
  };
  return material;
}
