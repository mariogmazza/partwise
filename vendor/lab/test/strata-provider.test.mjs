import test from "node:test";
import assert from "node:assert/strict";
import { PROVIDERS, strataURL } from "../src/chatproviders.js";
import { startMock } from "./mockmodel.mjs";

test("Strata accepts only explicit loopback /v1 and discovers loaded models", async () => {
  for (const bad of ["https://localhost/v1","http://example.com/v1","http://192.168.1.9/v1","http://127.1/v1","http://127.0.0.1:8093/api","http://localhost/v1?q=x","http://user:pass@localhost/v1"])
    assert.throws(()=>strataURL(bad),/loopback/);
  assert.equal(strataURL("http://127.0.0.1:18080/v1/"),"http://127.0.0.1:18080/v1");
  const mock=await startMock();
  try{
    const cfg={url:mock.url+"/v1", model:"mock-tools",key:""};
    assert.deepEqual(await PROVIDERS.strata.listModels(cfg),["mock-tools","mock-vision"]);
    mock.script=[{tool:"add_shape",args:{kind:"box",size:{w:2,d:3,h:4}}},{text:"Done."}];
    const tools=[{name:"add_shape",description:"Add box",parameters:{type:"object"}}];
    const first=await PROVIDERS.strata.chat(cfg,{system:"No external services",messages:[{role:"user",text:"box"}],tools});
    assert.equal(first.toolCalls[0].name,"add_shape");
    const result=await PROVIDERS.strata.chat(cfg,{system:"No external services",messages:[{role:"user",text:"box"},{role:"assistant",family:"strata",...first},{role:"tool",id:first.toolCalls[0].id,name:"add_shape",text:'{"id":"demo"}'}],tools});
    assert.equal(result.text,"Done.");
    assert.equal(mock.requests.length,2);
    assert.equal(mock.requests[1].body.messages.at(-1).tool_call_id,first.toolCalls[0].id);
    assert.ok(mock.requests.every(r=>r.path==="/v1/chat/completions"&&!r.headers.authorization));
    await assert.rejects(PROVIDERS.strata.chat({...cfg,url:"http://example.com/v1"},{system:"",messages:[],tools:[]}),/loopback/);
    assert.equal(mock.requests.length,2);
  }finally{await mock.close();}
});
