(()=>{
const original=window.fetch.bind(window);
window.fetch=async(...args)=>{
 const url=new URL(args[0] instanceof Request?args[0].url:args[0],location.href);
 const response=await original(...args);
 if(url.origin===location.origin&&/^\/(fonts|whats-new)\//.test(url.pathname)&&url.pathname.endsWith('.json')&&response.ok){
  const bytes=new Uint8Array(await response.arrayBuffer());
  const headers=new Headers(response.headers);headers.delete('content-encoding');headers.delete('content-length');
  const body=bytes[0]===31&&bytes[1]===139?new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')):bytes;
  return new Response(body,{status:response.status,statusText:response.statusText,headers});
 }
 return response;
};
document.addEventListener('click',e=>{
 const anchor=e.target.closest?.('a');
 if(anchor&&new URL(anchor.href,location.href).pathname==='/source.zip')anchor.href='https://github.com/mariogmazza/partwise/tree/sandbox/mobile-design-library-20261223';
},true);
})();
