import {normalizePlan} from "./plan.js";
export const STUDIO="https://prisme-cut-studio.vercel.app";
export const MCP_URL=STUDIO+"/api/mcp";
const KIND="PCUT1.";
const MAX=20000;
function enc(value){
 const bytes=new TextEncoder().encode(JSON.stringify(value));
 if(bytes.length>14000)throw Error("Rencana terlalu besar untuk dibagikan.");
 let text="";for(let i=0;i<bytes.length;i+=4096)text+=String.fromCharCode(...bytes.subarray(i,i+4096));
 return btoa(text).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function dec(raw){
 if(typeof raw!=="string"||raw.length>MAX+3000)throw Error("Kode edit terlalu panjang.");
 const code=raw.trim().match(/\bPCUT1\.[A-Za-z0-9_-]{15,20000}\b/)?.[0];
 if(!code||code.length>MAX)throw Error("Tidak ada kode Prisme Cut yang valid.");
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(code.slice(KIND.length).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));}
 catch{throw Error("Kode rusak atau terpotong. Salin kode lengkap dari AI.");}
}
function projectId(id){if(typeof id!=="string"||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i).test(id))throw Error("Kode proyek tidak valid.");return id;}
function duration(t){if(typeof t!=="number"||!Number.isFinite(t)||t<=0||t>3600)throw Error("Durasi proyek tidak valid.");return t;}
function plain(val){return val&&typeof val==="object"&&!Array.isArray(val);}
export function createHandoff({id,length,current,changes}){
 const d=duration(length);if(!plain(changes))throw Error("Tidak ada perubahan edit.");
 const plan=normalizePlan(changes,d,normalizePlan(current||{},d));
 const code=KIND+enc({project:projectId(id),duration:d,plan});
 return {code,url:STUDIO+"/#edit="+code};
}
export function readHandoff(input){
 const q=dec(input);if(!plain(q)||!plain(q.plan))throw Error("Rencana edit tidak valid.");
 return {id:projectId(q.project),length:duration(q.duration),plan:normalizePlan(q.plan,q.duration)};
}
export function promptForAI(project){
 const context={id:projectId(project.id),length:duration(project.duration),current:normalizePlan(project.plan,project.duration)};
 return "Pakai server MCP Prisme Cut. Panggil tool prepare_edit_handoff dengan data proyek berikut sebagai id, length, dan current. Ubah hanya bidang yang diminta lewat parameter changes. Elemen adalah daftar lengkap jika diubah; pertahankan elemen lain. Setelah tool berhasil, berikan tautan hasil dan kode PCUT1 lengkap, jangan ditulis ulang atau dipotong. Untuk mengirim file baru, panggil upload_project_asset dengan id proyek yang sama dan kembalikan kode PCAS1 utuh. Video asli tidak dikirim.\n\nKonteks proyek: "+JSON.stringify(context)+"\n\nInstruksi edit: ";
}
