export const audioContext=()=>new (window.AudioContext||window.webkitAudioContext)();
const listen=(node,event,signal,timeout=8000)=>new Promise((ok,no)=>{
  if(signal?.aborted){no(signal.reason);return;}
  const clear=()=>{clearTimeout(timer);node.removeEventListener(event,done);node.removeEventListener("error",fail);signal?.removeEventListener("abort",stop);};
  const done=()=>{clear();ok();},fail=()=>{clear();no(Error("Media tidak dapat dibaca."));},stop=()=>{clear();no(signal.reason);};
  const timer=setTimeout(fail,timeout);node.addEventListener(event,done,{once:true});node.addEventListener("error",fail,{once:true});signal?.addEventListener("abort",stop,{once:true});
});
export async function exportVideo({file,plan,demo,canvas,draw,signal,onProgress,recordingStart,warmed}){
  if(!window.MediaRecorder||!canvas.captureStream)throw Error("Browser ini belum mendukung render video.");
  const interval=plan.out-plan.in;if(interval<=0||interval>120)throw Error("Pilih segmen video sepanjang 0,2–120 detik.");
  const mime=["video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(m=>MediaRecorder.isTypeSupported(m));
  if(!mime) throw Error("Format rekaman tidak didukung browser ini.");
  let v,src,ac,combined,capture,rec;
  try{
    if(file){ac=warmed||audioContext();if(ac.state!=="running")await Promise.race([ac.resume(),new Promise((_,no)=>setTimeout(()=>no(Error("Browser belum mengizinkan audio. Ketuk Render video untuk melanjutkan.")),2500))]);v=document.createElement("video");v.playsInline=true;v.preload="auto";src=URL.createObjectURL(file);v.src=src;if(v.readyState<2)await listen(v,"loadeddata",signal);if(plan.in>0){v.currentTime=plan.in;await listen(v,"seeked",signal);}
    }
    draw(v,plan,plan.in,demo);capture=canvas.captureStream(30);combined=new MediaStream(capture.getVideoTracks());
    if(v){const node=ac.createMediaElementSource(v),gain=ac.createGain(),out=ac.createMediaStreamDestination();gain.gain.value=plan.volume;node.connect(gain).connect(out);out.stream.getAudioTracks().forEach(track=>combined.addTrack(track));}
    rec=new MediaRecorder(combined,{mimeType:mime,videoBitsPerSecond:3200000});const chunks=[];
    const ready=new Promise((ok,no)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=()=>ok(new Blob(chunks,{type:rec.mimeType}));rec.onerror=()=>no(Error("Perekaman video gagal."));});ready.catch(()=>{});
    rec.start(300);if(v)await v.play();recordingStart?.();
    const start=performance.now();let last=start;
    await new Promise((ok,no)=>{const loop=(now)=>{if(signal.aborted){no(signal.reason);return;}
      if(rec.state!=="recording"){no(Error("Perekaman terhenti. Jalankan lagi di tab aktif."));return;}
      const t=v?v.currentTime:plan.in+(now-start)/1000;
      if(now-last>350){onProgress(Math.min(100,Math.round((t-plan.in)/interval*100)));last=now;}
      draw(v,plan,t,demo);
      if(t>=plan.out-.015||v?.ended){ok();return;}
      if(now-start>(interval+15)*1000){no(Error("Video berhenti sebelum selesai."));return;}requestAnimationFrame(loop);
    };requestAnimationFrame(loop);});
    rec.stop();const blob=await ready;
    if(!blob.size)throw Error("Hasil render kosong.");
    return {blob,ext:mime.includes("mp4")?"mp4":"webm"};
  }finally{
    if(rec?.state==="recording")rec.stop();v?.pause();if(v){v.removeAttribute("src");v.load();}if(src)URL.revokeObjectURL(src);
    combined?.getTracks().forEach(t=>t.stop());capture?.getTracks().forEach(t=>t.stop());if(ac)await ac.close().catch(()=>{});
  }
}
export async function exportMp3(file,p,signal,progress){
  if(!file)throw Error("Tambahkan video yang punya audio.");
  if(p.out-p.in>120||file.size>65*1024*1024)throw Error("Untuk MP3, gunakan sumber hingga 65 MB dan segmen hingga 120 detik.");
  const ac=audioContext();
  try{
    const [{Mp3Encoder},buffer]=await Promise.all([import("@breezystack/lamejs"),ac.decodeAudioData(await file.arrayBuffer())]);
    const end=Math.min(buffer.length,Math.floor(p.out*buffer.sampleRate)),start=Math.max(0,Math.floor(p.in*buffer.sampleRate));
    if(end<=start)throw Error("Segmen audio kosong.");
    const n=end-start;const offline=new OfflineAudioContext(Math.min(2,buffer.numberOfChannels),Math.max(1,Math.round(n/buffer.sampleRate*44100)),44100);
    const src=offline.createBufferSource(),vol=offline.createGain();src.buffer=buffer;vol.gain.value=p.volume;src.connect(vol).connect(offline.destination);src.start(0,p.in,n/buffer.sampleRate);
    const pcm=await offline.startRendering(),enc=new Mp3Encoder(pcm.numberOfChannels,44100,128),parts=[];
    const a=pcm.getChannelData(0),b=pcm.numberOfChannels>1?pcm.getChannelData(1):null;
    const convert=(x,i)=>Int16Array.from(x.subarray(i,i+1152),v=>Math.max(-1,Math.min(1,v))*(v<0?32768:32767));
    for(let i=0;i<a.length;i+=1152){if(signal.aborted)throw signal.reason;const bytes=enc.encodeBuffer(convert(a,i),b?convert(b,i):undefined);if(bytes.length)parts.push(bytes);if(i%(1152*40)===0){progress(Math.floor(i/a.length*100));await new Promise(r=>setTimeout(r,0));}}
    const endBytes=enc.flush();if(endBytes.length)parts.push(endBytes);
    return {blob:new Blob(parts,{type:"audio/mpeg"}),ext:"mp3"};
  }catch(e){if(e.name==="EncodingError"||e.name==="NotSupportedError")throw Error("Audio tidak dapat dibaca; periksa apakah video punya audio dan formatnya didukung browser.");throw e;}
  finally{await ac.close().catch(()=>{});}
}