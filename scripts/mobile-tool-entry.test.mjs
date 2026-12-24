import { createServer } from 'vite';
import test from 'node:test';
import assert from 'node:assert/strict';
const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null,hmr:false},appType:'custom'});
try {
  const {activateLab}=await vite.ssrLoadModule('/src/transfer.js');
  for (const tool of ['cam','bricks','voxel']) {
    await test(`${tool}: new empty workspace opens with a named practice block`,async()=>{
      const sequence=[];const win={__app:{[tool]:{open:()=>sequence.push('open')}},JS3D:{list:()=>[],add:(kind,opts)=>sequence.push([kind,opts]),ready:async()=>sequence.push('ready'),fit:()=>sequence.push('fit')}};
      await activateLab(win,tool);
      assert.deepEqual(sequence,[['box',{name:'Practice block',size:[40,32,18]}],'ready','fit','open']);
    });
    await test(`${tool}: existing geometry is never replaced or supplemented`,async()=>{
      const sequence=[];const win={__app:{[tool]:{open:()=>sequence.push('open')}},JS3D:{list:()=>[{name:'Customer design'}],add:()=>{throw Error('must not add geometry')}}};
      await activateLab(win,tool);assert.deepEqual(sequence,['open']);
    });
  }
 await test('sculpting: use a practice sphere only for an empty design',async()=>{
   const sequence=[];const win={__app:{switchMode:async(tool)=>sequence.push(tool)},JS3D:{list:()=>[],add:(kind,opts)=>sequence.push([kind,opts]),ready:async()=>sequence.push('ready'),fit:()=>sequence.push('fit')}};
   await activateLab(win,'chisel');assert.deepEqual(sequence,[['sphere',{name:'Practice sphere'}],'ready','fit','chisel']);
   sequence.length=0;win.JS3D.list=()=>[{name:'Existing model'}];win.JS3D.add=()=>{throw Error('must not add geometry')};
   await activateLab(win,'chisel');assert.deepEqual(sequence,['chisel']);
 });
} finally {await vite.close();}
