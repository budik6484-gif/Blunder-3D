import * as THREE from "three";
const mixes={natural:"none",cinema:"contrast(1.13) saturate(.83)",mono:"grayscale(1) contrast(1.13)",warm:"sepia(.25) saturate(1.3)"};
export function painter(canvas){
  const g=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  let r,scene,camera,group;
  function overlay(t,e){
    if(!r){
      try{
        r=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
        r.setSize(270,480);r.setClearColor(0,0);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,270/480,.1,30);
        camera.position.z=8;group=new THREE.Group();scene.add(group);
        for(let i=0;i<3;i++){
          const mesh=new THREE.Mesh(new THREE.TorusGeometry(.94+i*.17,.024+i*.014,10,64),new THREE.MeshBasicMaterial({color:[0xd9f588,0xc5a8f6,0xffffff][i],transparent:true,opacity:[.88,.75,.48][i]}));
          group.add(mesh);
        }
      }catch{r=false;}
    }
    if(!r){g.save();g.translate(w*.49,h*.40);g.rotate(t*.6);g.strokeStyle="#d9f588";g.lineWidth=4;g.beginPath();g.ellipse(0,0,w*.21,w*.11,0,0,2*Math.PI);g.stroke();g.restore();return;}
    const isRibbon=e==="ribbon";
    group.position.set(isRibbon?Math.sin(t*1.4)*.5:0,isRibbon?Math.cos(t)*.18:.33,0);
    group.children.forEach((m,i)=>{m.rotation.set(t*.66+i*.76,t*.48+i*.6,i*.54);m.scale.set(isRibbon?1.45:1,isRibbon?.47:1,1);});
    r.render(scene,camera);g.drawImage(r.domElement,0,0,w,h);
  }
  function demo(t){const l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,"#342761");l.addColorStop(.46,"#17172a");l.addColorStop(1,"#30422f");g.fillStyle=l;g.fillRect(0,0,w,h);
    g.strokeStyle="#ded2ff24";for(let y=0;y<h;y+=36){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    g.fillStyle="#c5a8f6";g.font="600 19px monospace";g.fillText("PRISME ORIGINAL  /  01",30,65);
    const x=w*.5+Math.sin(t*.7)*w*.17,y=h*.42+Math.cos(t*.82)*h*.05;
    const glow=g.createRadialGradient(x,y,0,x,y,210);glow.addColorStop(0,"#c9a6f090");glow.addColorStop(1,"#c9a6f000");g.fillStyle=glow;g.fillRect(0,0,w,h);}
  return (video,p,t,showDemo)=>{
    g.fillStyle="#15141f";g.fillRect(0,0,w,h);g.filter=mixes[p.look]||"none";
    if(video?.readyState>=2&&video.videoWidth){const z=Math.max(w/video.videoWidth,h/video.videoHeight)*p.zoom;const a=video.videoWidth*z,b=video.videoHeight*z;g.drawImage(video,(w-a)/2,(h-b)/2,a,b);}
    else if(showDemo) demo(t);
    else {g.fillStyle="#a7a5ba";g.font="600 24px system-ui";g.textAlign="center";g.fillText("Tambahkan video",w/2,h/2);g.textAlign="left";}
    g.filter="none";
    if(p.effect!=="none") overlay(t,p.effect);
    if(p.title){
      g.font="800 51px system-ui";g.textAlign="center";g.textBaseline="middle";
      const rows=[];for(const word of p.title.split(/\s+/)){const i=rows.length-1;if(i>=0&&g.measureText(rows[i]+" "+word).width<w*.83)rows[i]+=" "+word;else rows.push(word);}
      const y=h*({top:.18,middle:.5,bottom:.81}[p.position]||.81);
      const alpha=Math.min(1,.3+Math.max(0,t-p.in)*4);g.globalAlpha=alpha;
      g.shadowColor="#000";g.shadowBlur=17;g.fillStyle="#fcf9f0";
      const show=rows.slice(0,4);show.forEach((s,i)=>g.fillText(s,w/2,y+(i-(show.length-1)/2)*56,w*.88));
      g.shadowBlur=0;g.textAlign="left";g.textBaseline="alphabetic";g.globalAlpha=1;
    }
  };
}