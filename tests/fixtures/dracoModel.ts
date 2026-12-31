import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Encode a triangle using the encoder shipped with the same Three.js release.
export function dracoModel(): Buffer {
  const require=createRequire(import.meta.url);
  const module:{exports:unknown}={exports:{}};
  const source=readFileSync(require.resolve('three/examples/jsm/libs/draco/gltf/draco_encoder.js'),'utf8');
  new Function('module','exports','require',source)(module,module.exports,require);
  type Draco = {
    Mesh:new()=>object;
    MeshBuilder:new()=>{AddFacesToMesh(m:object,n:number,faces:Uint32Array):void; AddFloatAttributeToMesh(m:object,t:number,n:number,c:number,data:Float32Array):number};
    Encoder:new()=>{SetAttributeQuantization(t:number,b:number):void; EncodeMeshToDracoBuffer(m:object,b:object):number};
    DracoInt8Array:new()=>{GetValue(i:number):number};
    POSITION:number; destroy(o:object):void;
  };
  const previous = new Map(['uncaughtException','unhandledRejection'].map(event=>[event,process.listeners(event)]));
  const d=(module.exports as (options:object)=>Draco)({});
  for (const [event,listeners] of previous) for (const listener of process.listeners(event))
    if (!listeners.includes(listener)) process.removeListener(event,listener as (...args:unknown[])=>void);
  const mesh=new d.Mesh(), builder=new d.MeshBuilder(), encoder=new d.Encoder(), output=new d.DracoInt8Array();
  try {
    builder.AddFacesToMesh(mesh,1,new Uint32Array([0,1,2]));
    const attribute=builder.AddFloatAttributeToMesh(mesh,d.POSITION,3,3,new Float32Array([-1,-1,0,1,-1,0,0,1,0]));
    encoder.SetAttributeQuantization(d.POSITION,14);
    const length=encoder.EncodeMeshToDracoBuffer(mesh,output);
    if (length<=0) throw new Error('Draco encoding failed');
    const bytes=Buffer.alloc(length);
    for(let i=0;i<length;i++) bytes[i]=output.GetValue(i)&255;
    return Buffer.from(JSON.stringify({
      asset:{version:'2.0'}, scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
      extensionsUsed:['KHR_draco_mesh_compression'],extensionsRequired:['KHR_draco_mesh_compression'],
      meshes:[{primitives:[{attributes:{POSITION:0},extensions:{KHR_draco_mesh_compression:{bufferView:0,attributes:{POSITION:attribute}}}}]}],
      buffers:[{byteLength:length,uri:'data:application/octet-stream;base64,'+bytes.toString('base64')}],
      bufferViews:[{buffer:0,byteLength:length}],
      accessors:[{componentType:5126,count:3,type:'VEC3',min:[-1,-1,0],max:[1,1,0]}]
    }));
  } finally { for (const o of [output,encoder,builder,mesh]) d.destroy(o); }
}
