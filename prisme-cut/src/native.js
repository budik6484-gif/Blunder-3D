export async function saveInApp(blob,name,progress){
 const bridge=window.Prismesave; if(!bridge?.postMessage)return false;
 const ticket=crypto.randomUUID(), chunkSize=96*1024;
 function tell(payload){return new Promise((ok,no)=>{const timer=setTimeout(()=>{bridge.onmessage=null;no(Error("Aplikasi tidak merespons saat menyimpan."));},8000);
   bridge.onmessage=e=>{try{const reply=JSON.parse(e.data);if(reply.id!==ticket)return;clearTimeout(timer);bridge.onmessage=null;if(reply.ok)ok(reply);else no(Error(reply.error||"File gagal disimpan."));}catch(err){clearTimeout(timer);bridge.onmessage=null;no(err);}};
   bridge.postMessage(JSON.stringify({id:ticket,...payload}));
 });}
 try{await tell({op:"start",name,mime:blob.type,size:blob.size});
   for(let i=0;i<blob.size;i+=chunkSize){const bytes=new Uint8Array(await blob.slice(i,i+chunkSize).arrayBuffer());let s="";for(let j=0;j<bytes.length;j+=8192)s+=String.fromCharCode(...bytes.subarray(j,j+8192));await tell({op:"chunk",data:btoa(s)});progress?.(Math.floor((i+bytes.length)/blob.size*100));}
   await tell({op:"finish"});return true;
 }catch(err){bridge.postMessage(JSON.stringify({id:ticket,op:"abort"}));throw err;}
}