import * as THREE from "three";
const mixes={natural:"none",cinema:"contrast(1.13) saturate(.83)",mono:"grayscale(1) contrast(1.13)",warm:"sepia(.25) saturate(1.3)"};
export function painter(canvas,readImage=()=>null){
  const g=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  let r,scene,camera,group;
  function overlay(t,e,color){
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
    group.children.forEach((m,i)=>{m.material.color.set(i===0&&color?color:[0xd9f588,0xc5a8f6,0xffffff][i]);m.rotation.set(t*.66+i*.76,t*.48+i*.6,i*.54);m.scale.set(isRibbon?1.45:1,isRibbon?.47:1,1);});
    r.render(scene,camera);g.drawImage(r.domElement,0,0,w,h);
  }
  function backdrop(t){const l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,"#342761");l.addColorStop(.46,"#17172a");l.addColorStop(1,"#30422f");g.fillStyle=l;g.fillRect(0,0,w,h);
    g.strokeStyle="#ded2ff24";for(let y=0;y<h;y+=36){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    g.fillStyle="#c5a8f6";g.font="600 19px monospace";
    const x=w*.5+Math.sin(t*.7)*w*.17,y=h*.42+Math.cos(t*.82)*h*.05;
    const glow=g.createRadialGradient(x,y,0,x,y,210);glow.addColorStop(0,"#c9a6f090");glow.addColorStop(1,"#c9a6f000");g.fillStyle=glow;g.fillRect(0,0,w,h);}
  return (video,p,t,showDemo)=>{
    g.fillStyle="#15141f";g.fillRect(0,0,w,h);g.filter=mixes[p.look]||"none";
    if(video?.readyState>=2&&video.videoWidth){const z=Math.max(w/video.videoWidth,h/video.videoHeight)*p.zoom;const a=video.videoWidth*z,b=video.videoHeight*z;g.drawImage(video,(w-a)/2,(h-b)/2,a,b);}
    else if(showDemo) backdrop(t);
    else {g.fillStyle="#a7a5ba";g.font="600 24px system-ui";g.textAlign="center";g.fillText("Tambahkan video",w/2,h/2);g.textAlign="left";}
    g.filter="none";
    if(p.effect!=="none") overlay(t,p.effect);
    for(const layer of p.elements||[]){
      if(t<layer.start||t>layer.end)continue;
      const age=t-layer.start,timeToEnd=layer.end-t,enter=Math.min(1,age/.38);
      const alpha=layer.motion==="none"?1:Math.min(1,age/.19,timeToEnd/.17);
      const x=w*layer.x+(layer.motion==="slide"?(1-enter)*-w*.16:0);
      const y=h*layer.y+(layer.motion==="float"?Math.sin(age*3)*12:0);
      const zoom=layer.size*(layer.motion==="pop"?.45+.55*enter:1);
      g.save();g.globalAlpha=layer.opacity*alpha;g.translate(x,y);g.rotate(layer.rotation*Math.PI/180);g.scale(zoom,zoom);
      g.fillStyle=layer.color;g.strokeStyle=layer.color;
      if(layer.type==="image"){
        const img=readImage(layer.assetId);if(img?.complete&&img.naturalWidth){const scale=Math.min(260/img.naturalWidth,240/img.naturalHeight);const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;g.drawImage(img,-iw/2,-ih/2,iw,ih);}
      }else if(layer.type==="shape"){
        if(layer.shape==="circle"){g.beginPath();g.arc(0,0,70,0,Math.PI*2);g.fill();}
        else if(layer.shape==="bar")g.fillRect(-105,-8,210,16);
        else{g.beginPath();g.roundRect(-90,-61,180,122,15);g.fill();}
      }else if(layer.type==="motion"){
        g.scale(.62,.62);g.translate(-w/2,-h*.4);overlay(age,layer.effect,layer.color);
      }else{
        const glyph={star:"★",heart:"♥",bolt:"ϟ",spark:"✦",arrow:"➜"};
        g.font=layer.type==="text"?"800 48px system-ui":"900 85px sans-serif";g.textAlign="center";g.textBaseline="middle";
        g.shadowColor="#0009";g.shadowBlur=14;
        const txt=layer.type==="text"?layer.text:glyph[layer.mark];
        const lines=[];for(const word of txt.split(/\s+/)){const i=lines.length-1;if(i>=0&&g.measureText(lines[i]+" "+word).width<w*.8)lines[i]+=" "+word;else lines.push(word);}
        lines.slice(0,4).forEach((s,i,a)=>g.fillText(s,0,(i-(a.length-1)/2)*51,w*.84));
      }
      g.restore();
    }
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