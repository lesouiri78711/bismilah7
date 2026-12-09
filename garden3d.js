(function(){
  if(!window.THREE) return;
  var T = window.THREE;

  function ctex(w,h,draw){
    var c=document.createElement("canvas"); c.width=w; c.height=h;
    draw(c.getContext("2d"),w,h);
    var t=new T.CanvasTexture(c); t.needsUpdate=true;
    t.anisotropy=4;
    return t;
  }

  var frondTex = ctex(256,96,function(x,w,h){
    x.clearRect(0,0,w,h);
    var g=x.createLinearGradient(0,0,w,0);
    g.addColorStop(0,"#255c39"); g.addColorStop(.5,"#3f8250"); g.addColorStop(1,"#6aa868");
    x.fillStyle=g;
    x.beginPath();
    x.moveTo(3,h/2);
    x.quadraticCurveTo(w*0.42,2,w-4,h*0.33);
    x.quadraticCurveTo(w-1,h/2,w-4,h*0.67);
    x.quadraticCurveTo(w*0.42,h-2,3,h/2);
    x.fill();
    x.strokeStyle="rgba(18,46,28,.5)"; x.lineWidth=2;
    x.beginPath(); x.moveTo(3,h/2); x.lineTo(w-8,h/2); x.stroke();
    x.strokeStyle="rgba(18,46,28,.22)"; x.lineWidth=1;
    for(var i=1;i<11;i++){
      var px=6+i*(w-24)/11;
      x.beginPath();
      x.moveTo(px,h/2); x.lineTo(px+7,h*0.33);
      x.moveTo(px,h/2); x.lineTo(px+7,h*0.67);
      x.stroke();
    }
  });

  var barkTex = ctex(64,256,function(x,w,h){
    x.fillStyle="#8a6a43"; x.fillRect(0,0,w,h);
    for(var i=0;i<26;i++){
      x.fillStyle=(i%2)?"rgba(96,72,44,.5)":"rgba(160,128,86,.45)";
      x.fillRect(0,i*10+((i*7)%5),w,2);
    }
    for(var j=0;j<120;j++){
      x.fillStyle="rgba(70,52,32,.18)";
      x.fillRect(Math.random()*w,Math.random()*h,1,3);
    }
  });
  barkTex.wrapS=barkTex.wrapT=T.RepeatWrapping; barkTex.repeat.set(1,3);

  var sandTex = ctex(256,256,function(x,w,h){
    x.fillStyle="#dcc08e"; x.fillRect(0,0,w,h);
    for(var i=0;i<4200;i++){
      x.fillStyle=(i%3===0)?"rgba(158,124,84,.13)":"rgba(255,243,214,.18)";
      x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5);
    }
    for(var k=0;k<40;k++){
      x.strokeStyle="rgba(190,160,116,.22)"; x.lineWidth=1;
      var y=Math.random()*h;
      x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(w*.3,y+4,w*.6,y-4,w,y+2); x.stroke();
    }
  },0);
  sandTex.wrapS=sandTex.wrapT=T.RepeatWrapping; sandTex.repeat.set(60,60);

  var pathTex = ctex(256,256,function(x,w,h){
    x.fillStyle="#eedcb8"; x.fillRect(0,0,w,h);
    for(var i=0;i<3000;i++){
      x.fillStyle=(i%2)?"rgba(210,186,146,.35)":"rgba(255,248,228,.5)";
      x.fillRect(Math.random()*w,Math.random()*h,1.6,1.6);
    }
  },0);
  pathTex.wrapS=pathTex.wrapT=T.RepeatWrapping; pathTex.repeat.set(2,18);

  function shadowTexture(){
    var c=document.createElement("canvas"); c.width=c.height=128;
    var x=c.getContext("2d");
    var g2=x.createRadialGradient(64,64,2,64,64,62);
    g2.addColorStop(0,"rgba(40,32,18,.42)");
    g2.addColorStop(.55,"rgba(40,32,18,.18)");
    g2.addColorStop(1,"rgba(40,32,18,0)");
    x.fillStyle=g2; x.fillRect(0,0,128,128);
    var t=new T.CanvasTexture(c); t.needsUpdate=true; return t;
  }

  function sunTexture(){
    var c=document.createElement("canvas"); c.width=c.height=256;
    var x=c.getContext("2d");
    var g=x.createRadialGradient(128,128,2,128,128,126);
    g.addColorStop(0,"rgba(255,252,236,1)");
    g.addColorStop(.22,"rgba(255,240,190,.95)");
    g.addColorStop(.55,"rgba(255,216,140,.32)");
    g.addColorStop(1,"rgba(255,208,120,0)");
    x.fillStyle=g; x.fillRect(0,0,256,256);
    var t=new T.CanvasTexture(c); t.needsUpdate=true; return t;
  }

  function buildPalm(stage){
    var g=new T.Group();
    var H=[0.65,2.4,4.3,6.0][stage];
    if(stage===0){
      for(var i=0;i<4;i++){
        var pg=new T.PlaneGeometry(0.55,0.28); pg.translate(0.27,0,0);
        var m=new T.Mesh(pg,new T.MeshStandardMaterial({map:frondTex,transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:.9}));
        var pv=new T.Group(); pv.rotation.y=i*1.6; pv.rotation.z=-0.35+i*0.1;
        m.rotation.x=-Math.PI/2; pv.add(m); g.add(pv);
      }
      return g;
    }
    var bend=0.5+stage*0.06;
    var curve=new T.CatmullRomCurve3([
      new T.Vector3(0,0,0),
      new T.Vector3(0.06,H*0.35,0.02),
      new T.Vector3(bend*0.5,H*0.72,0),
      new T.Vector3(bend,H,0)
    ]);
    var trunkGeo=new T.TubeGeometry(curve,20,0.17-(stage*0.006),8,false);
    var trunk=new T.Mesh(trunkGeo,new T.MeshStandardMaterial({map:barkTex,color:0xa07c4f,roughness:.95}));
    g.add(trunk);

    var top=new T.Vector3(bend,H,0);
    var count=11;
    for(var k=0;k<count;k++){
      var leaf=new T.PlaneGeometry(3.0+stage*0.15,1.15,4,1);
      leaf.translate(1.5,0,0);
      var pos=leaf.attributes.position;
      for(var v=0;v<pos.count;v++){
        var vx=pos.getX(v);
        pos.setY(v,pos.getY(v)-Math.pow(vx/1.6,2)*0.16);
      }
      leaf.computeVertexNormals();
      var mat=new T.MeshStandardMaterial({map:frondTex,transparent:true,alphaTest:.32,side:T.DoubleSide,roughness:.85,color:k%2?0xffffff:0xe7f0df});
      var mesh=new T.Mesh(leaf,mat);
      mesh.rotation.x=-Math.PI/2;
      var droop=new T.Group(); droop.rotation.z=-0.12-(k%4)*0.1;
      var rot=new T.Group(); rot.rotation.y=k*(Math.PI*2/count);
      rot.add(droop); droop.add(mesh); rot.position.copy(top);
      rot.userData.sway=k;
      g.add(rot);
    }
    if(stage>=2){
      var dm=new T.MeshStandardMaterial({color:0xc79a46,roughness:.75});
      for(var d=0;d<(stage===3?6:3);d++){
        var s=new T.Mesh(new T.SphereGeometry(0.12,8,6),dm);
        s.position.set(top.x+Math.cos(d*1.7)*0.38,H-0.2-d*0.11,top.z+Math.sin(d*1.7)*0.38);
        g.add(s);
      }
    }
    return g;
  }

  function ribbonGeometry(curve,width,segs){
    var pos=[],uv=[],idx=[];
    for(var i=0;i<=segs;i++){
      var t=i/segs;
      var p=curve.getPointAt(t);
      var tg=curve.getTangentAt(t);
      var n=new T.Vector3(-tg.z,0,tg.x).normalize();
      var half=width/2;
      pos.push(p.x+n.x*half,0.02,p.z+n.z*half);
      pos.push(p.x-n.x*half,0.02,p.z-n.z*half);
      uv.push(0,t*18); uv.push(1,t*18);
      if(i<segs){
        var a=i*2;
        idx.push(a,a+1,a+2, a+1,a+3,a+2);
      }
    }
    var geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function mount(canvas,opts){
    opts=opts||{};
    var palms=opts.palms||[];
    var night=!!opts.night;
    var wrap=canvas.parentElement;
    var renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:"high-performance",alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.9));
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=night?0.95:1.02;

    var scene=new T.Scene();
    var fogColor=night?0x18313f:0xdfeee2;
    scene.fog=new T.Fog(fogColor,40,170);

    var camera=new T.PerspectiveCamera(68,1,0.1,700);

    var skyTop=night?0x061423:0xbfe0ef;
    var skyBot=night?0x2a4a5a:0xf8ead2;
    var skyMat=new T.ShaderMaterial({
      side:T.BackSide, depthWrite:false, fog:false,
      uniforms:{top:{value:new T.Color(skyTop)},bottom:{value:new T.Color(skyBot)}},
      vertexShader:"varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader:"uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h=normalize(vP).y; float k=clamp(h*1.25+0.1,0.0,1.0); gl_FragColor=vec4(mix(bottom,top,k),1.0); }"
    });
    scene.add(new T.Mesh(new T.SphereGeometry(340,28,18),skyMat));

    if(night){
      var starPos=[]; for(var si=0;si<700;si++){
        var th=Math.random()*Math.PI*2, ph=Math.random()*Math.PI*0.46;
        var r=300;
        starPos.push(Math.cos(th)*Math.cos(ph)*r,Math.sin(ph)*r,Math.sin(th)*Math.cos(ph)*r);
      }
      var sg=new T.BufferGeometry(); sg.setAttribute("position",new T.Float32BufferAttribute(starPos,3));
      scene.add(new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:.85,fog:false})));
    } else {
      var sun=new T.Sprite(new T.SpriteMaterial({map:sunTexture(),transparent:true,depthWrite:false,fog:false}));
      sun.scale.set(110,110,1); sun.position.set(120,58,-210); scene.add(sun);
      var disc=new T.Sprite(new T.SpriteMaterial({map:sunTexture(),transparent:true,depthWrite:false,fog:false,opacity:.95}));
      disc.scale.set(26,26,1); disc.position.copy(sun.position); disc.position.y+=1; scene.add(disc);
    }

    scene.add(new T.HemisphereLight(night?0x3c5a72:0xe6f3ff,0xc9a878,night?0.5:0.9));
    var dl=new T.DirectionalLight(night?0x9dbcd6:0xfff1d2,night?0.35:1.05);
    dl.position.set(60,80,-40); scene.add(dl);
    scene.add(new T.AmbientLight(0xffffff,night?0.14:0.18));

    var groundMat=new T.MeshStandardMaterial({map:sandTex,color:night?0x8e8069:0xffffff,roughness:1,metalness:0});
    var ground=new T.Mesh(new T.PlaneGeometry(900,900),groundMat);
    ground.rotation.x=-Math.PI/2; ground.position.y=-0.03; scene.add(ground);

    var duneMat=new T.MeshStandardMaterial({color:night?0x4b4a40:0xe0c79c,roughness:1,flatShading:false});
    for(var i=0;i<26;i++){
      var a=(i/26)*Math.PI*2 + 0.2;
      var rr=120+((i*29)%70);
      var dg=new T.SphereGeometry(34+((i*17)%22),16,10);
      var dm=new T.Mesh(dg,duneMat);
      dm.position.set(Math.cos(a)*rr,-16-((i*11)%10),Math.sin(a)*rr);
      dm.scale.set(1.5,0.42,1.1);
      scene.add(dm);
    }

    var total=Math.max(95,palms.length*11+45);
    var pts=[];
    for(var z=0;z<=total;z+=5){
      pts.push(new T.Vector3(Math.sin(z*0.045)*3.4+Math.sin(z*0.012)*6.5,0,-z));
    }
    var curve=new T.CatmullRomCurve3(pts,false,"catmullrom",0.5);
    var L=curve.getLength();

    var path=new T.Mesh(ribbonGeometry(curve,3.6,220),new T.MeshStandardMaterial({map:pathTex,color:0xffffff,roughness:1}));
    scene.add(path);

    var shadowTex=shadowTexture();
    function addShadow(x,z,size){
      var m=new T.Mesh(new T.PlaneGeometry(size,size),
        new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:night?0.35:0.55}));
      m.rotation.x=-Math.PI/2; m.position.set(x,0.015,z); scene.add(m);
    }
    var palmGroups=[];
    var rayTargets=[];
    for(var pi=0;pi<palms.length;pi++){
      var d=8+pi*11;
      if(d>L-12) d=L-12;
      var t=d/L;
      var p=curve.getPointAt(t), tg=curve.getTangentAt(t);
      var n=new T.Vector3(-tg.z,0,tg.x).normalize();
      var side=(pi%2?1:-1);
      var off=2.2+((pi*13)%7)*0.12;
      var palm=buildPalm(palms[pi].stage||1);
      palm.position.set(p.x+n.x*off*side,0,p.z+n.z*off*side);
      palm.rotation.y=pi*1.7;
      if((palms[pi].stage||1)<2) palm.scale.setScalar(1.3);
      addShadow(palm.position.x,palm.position.z,3.4);
      palm.userData.surah=palms[pi].surah;
      palm.traverse(function(o){ o.userData.surah=palms[pi].surah; });
      scene.add(palm);
      palmGroups.push(palm);
      rayTargets.push(palm);
    }

    function decor(mesh,dist,lateral){ mesh.position.set(0,0,0); var t=Math.min(1,dist/L); var p=curve.getPointAt(t); var tg=curve.getTangentAt(t); var n=new T.Vector3(-tg.z,0,tg.x).normalize(); mesh.position.set(p.x+n.x*lateral,0,p.z+n.z*lateral); scene.add(mesh); }

    if(palms.length>=2){
      var pond=new T.Mesh(new T.CircleGeometry(7.5,40),new T.MeshStandardMaterial({color:night?0x2b5563:0x6fb3c4,roughness:.15,metalness:.55}));
      pond.rotation.x=-Math.PI/2; pond.position.y=0.03; decor(pond,L*0.45,-9);
    }
    if(palms.length>=3){
      for(var li=0;li<4;li++){
        var lg=new T.Group();
        var pole=new T.Mesh(new T.CylinderGeometry(0.06,0.08,1.9,6),new T.MeshStandardMaterial({color:0x6d5a3e,roughness:.9}));
        pole.position.y=0.95; lg.add(pole);
        var bulb=new T.Mesh(new T.SphereGeometry(0.16,10,8),new T.MeshStandardMaterial({color:0xffd27a,emissive:0xffb347,emissiveIntensity:1.6,roughness:.4}));
        bulb.position.y=2.0; lg.add(bulb);
        decor(lg,L*(0.18+li*0.18),li%2?4.2:-4.2);
      }
    }
    if(palms.length>=6){
      var kg=new T.Group();
      var base=new T.Mesh(new T.BoxGeometry(5,3,4),new T.MeshStandardMaterial({color:0xd8c39a,roughness:1}));
      base.position.y=1.5; kg.add(base);
      var roof=new T.Mesh(new T.ConeGeometry(4.4,2.2,4),new T.MeshStandardMaterial({color:0x9a6f43,roughness:1}));
      roof.position.y=4.1; roof.rotation.y=Math.PI/4; kg.add(roof);
      decor(kg,L*0.62,11);
    }
    if(palms.length>=10){
      var fg=new T.Group();
      var basin=new T.Mesh(new T.CylinderGeometry(2.4,2.6,0.5,20),new T.MeshStandardMaterial({color:0xd9c9a6,roughness:1}));
      basin.position.y=0.25; fg.add(basin);
      var wtr=new T.Mesh(new T.CircleGeometry(2.2,24),new T.MeshStandardMaterial({color:0x8cc6d4,roughness:.1,metalness:.5}));
      wtr.rotation.x=-Math.PI/2; wtr.position.y=0.52; fg.add(wtr);
      decor(fg,L*0.8,-12);
    }

    var dist=2, paused=false, yaw=0, pitch=0, dragging=false, lastX=0, lastY=0, moved=0;
    var raycaster=new T.Raycaster();
    var ptr=new T.Vector2();

    function resize(){
      var w=wrap.clientWidth||360, h=wrap.clientHeight||420;
      renderer.setSize(w,h,false);
      camera.aspect=w/h; camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize",resize);

    canvas.addEventListener("pointerdown",function(e){
      dragging=true; lastX=e.clientX; lastY=e.clientY; moved=0;
    });
    window.addEventListener("pointermove",function(e){
      if(!dragging) return;
      var dx=e.clientX-lastX, dy=e.clientY-lastY;
      lastX=e.clientX; lastY=e.clientY;
      moved+=Math.abs(dx)+Math.abs(dy);
      yaw-=dx*0.005; pitch=Math.max(-0.55,Math.min(0.5,pitch-dy*0.003));
      yaw=Math.max(-Math.PI,Math.min(Math.PI,yaw));
    });
    window.addEventListener("pointerup",function(e){
      if(!dragging) return;
      dragging=false;
      if(moved<10){
        var r=canvas.getBoundingClientRect();
        ptr.x=((e.clientX-r.left)/r.width)*2-1;
        ptr.y=-((e.clientY-r.top)/r.height)*2+1;
        raycaster.setFromCamera(ptr,camera);
        var hits=raycaster.intersectObjects(rayTargets,true);
        if(hits.length){
          var o=hits[0].object, s=null;
          while(o){ if(o.userData && o.userData.surah){ s=o.userData.surah; break; } o=o.parent; }
          if(s) canvas.dispatchEvent(new CustomEvent("palm",{detail:s}));
        }
      }
    });

    var clock=new T.Clock();
    var raf=0;
    function frame(){
      raf=requestAnimationFrame(frame);
      var dt=Math.min(0.05,clock.getDelta());
      if(!paused) dist+=dt*1.45;
      if(dist>L-4){ dist=L-4; if(!paused){ paused=true; canvas.dispatchEvent(new CustomEvent("end")); } }

      var t=Math.min(1,dist/L);
      var p=curve.getPointAt(t);
      var tg=curve.getTangentAt(t);
      var dir=tg.clone().normalize();
      dir.applyAxisAngle(new T.Vector3(0,1,0),yaw);
      dir.y+=pitch;
      dir.normalize();

      camera.position.set(p.x,1.62+Math.sin(dist*2.7)*0.035,p.z);
      camera.lookAt(p.x+dir.x*10,1.62+dir.y*10,p.z+dir.z*10);

      var tt=clock.elapsedTime;
      for(var i2=0;i2<scene.children.length;i2++){
        var ch=scene.children[i2];
        if(ch.userData && ch.userData.sway!==undefined){
          ch.rotation.z=Math.sin(tt*1.1+ch.userData.sway)*0.03;
        }
      }
      if(!dragging) yaw*=0.997;
      renderer.render(scene,camera);
    }
    frame();

    return {
      toggle:function(){ paused=!paused; return paused; },
      isPaused:function(){ return paused; },
      restart:function(){ dist=2; paused=false; yaw=0; pitch=0; },
      dispose:function(){
        cancelAnimationFrame(raf);
        window.removeEventListener("resize",resize);
        scene.traverse(function(o){
          if(o.geometry) o.geometry.dispose();
          if(o.material){
            if(o.material.map) o.material.map.dispose();
            o.material.dispose();
          }
        });
        renderer.dispose();
      }
    };
  }

  window.Garden3D={mount:mount};
})();
