import * as T from './garage/three.min.js'
import {drivers,roadX,roadY,pads,split,length} from './race.js'
import {backdrop,palm} from './sky.js'

function texture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'))
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
const basic=(color,opts)=>new T.MeshBasicMaterial({color,...opts})
function plane(w,h,mat){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.rotation.x=-Math.PI/2
  return mesh
}
function addBox(parent,color,w,h,l,x,y,z){
  const m=new T.Mesh(new T.BoxGeometry(w,h,l),basic(color))
  m.position.set(x,y,z)
  parent.add(m)
  return m
}

const shadowMap=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff')
  g.addColorStop(.58,'#ffffffd0')
  g.addColorStop(1,'#fff0')
  c.fillStyle=g
  c.fillRect(0,0,128,128)
})
function shadow(w,h,color=0x090719){
  return plane(w,h,basic(color,{map:shadowMap,transparent:true,depthWrite:false}))
}

async function prototype(driver){
  const file=driver.code.toLowerCase().replace('-','')
  const {scene}=await new T.GLTFLoader().loadAsync('./garage/'+file+'.glb')
  // Batch the small suspension and wheel parts into a draw per finish.
  scene.updateMatrixWorld()
  const finishes=new Map()
  scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.deleteAttribute('uv')
    g.applyMatrix4(o.matrixWorld)
    if(!finishes.has(o.material))finishes.set(o.material,[])
    finishes.get(o.material).push(g)
  })
  const group=new T.Group()
  for(const [material,geoms] of finishes)group.add(new T.Mesh(T.mergeGeometries(geoms),material))
  const shade=shadow(7.7,3.7)
  shade.position.y=.024
  group.add(shade)
  const glow=shadow(6,3.1,driver.color)
  glow.material.blending=T.AdditiveBlending
  glow.material.opacity=.43
  glow.position.y=.035
  group.add(glow)
  return group
}

function traffic(color){
  const body=new T.Group()
  addBox(body,color,1.83,.66,4.15,0,.54,0)
  addBox(body,0x232441,1.62,.54,2.32,0,1,.03)
  addBox(body,color,1.65,.08,2.36,0,1.28,.03)
  addBox(body,0x161331,1.85,.19,.14,0,.36,2.04)
  addBox(body,0xff0059,1.74,.13,.06,0,.73,2.09)
  addBox(body,0xffe4ac,.42,.135,.06,0,.52,2.09)
  for(let x of [-.8,.8])for(let z of [-1.28,1.28])addBox(body,0x100e20,.36,.57,.72,x,.31,z)
  body.add(shadow(3.9,6.5))
  return body
}

// A streamed ribbon with longitudinal texture coordinates fixed in track space.
function ribbon(parent,tex,x0,x1,y0,y1,period){
  const pos=new T.BufferAttribute(new Float32Array(90*6),3)
  const uv=new T.BufferAttribute(new Float32Array(90*4),2)
  const geo=new T.BufferGeometry()
  const indices=[]
  for(let i=0;i<178;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
  geo.setAttribute('position',pos)
  geo.setAttribute('uv',uv)
  geo.setIndex(indices)
  tex.wrapT=T.RepeatWrapping
  const mesh=new T.Mesh(geo,basic(0xffffff,{map:tex,side:T.DoubleSide}))
  mesh.frustumCulled=false
  parent.add(mesh)
  return function update(at,start){
    for(let i=0;i<90;i++){
      const d=start+5*i
      const {x,y,z}=at(d)
      pos.setXYZ(2*i,x+x0,y+y0,z)
      pos.setXYZ(2*i+1,x+x1,y+y1,z)
      uv.setXY(2*i,0,d/period)
      uv.setXY(2*i+1,1,d/period)
    }
    uv.needsUpdate=pos.needsUpdate=true
  }
}
function asphalt(c){
  const g=c.createLinearGradient(0,0,1024,0)
  ;['#4b355b','#242641','#353148','#41354a','#323148','#202139','#503755'].forEach((color,i)=>g.addColorStop(i/6,color))
  c.fillStyle=g
  c.fillRect(0,0,1024,1024)
  for(let i=0;i<67000;i++){
    c.fillStyle=Math.random()<.5?'#10112136':'#ffe6dd24'
    c.fillRect(Math.random()*1024,Math.random()*1024,1+Math.random()*3,Math.random()*5)
  }
  for(let x of [384,640]){
    c.fillStyle='#f5e9f2'
    c.fillRect(x-5,0,10,380)
  }
  for(let x of [0,976]){
    for(let j=0;j<8;j++){
      c.fillStyle=j%2?'#ff365d':'#fffde9'
      c.fillRect(x,j*128,48,128)
    }
  }
  c.fillStyle='#ffd460'
  for(let x of [64,952])c.fillRect(x,0,8,1024)
}
function barrier(c){
  c.fillStyle='#1c2044'
  c.fillRect(0,0,512,64)
  c.fillStyle='#a04d9f'
  c.fillRect(0,15,512,4)
  c.fillStyle='#ff70a7'
  c.fillRect(0,0,512,9)
  c.fillStyle='#4c5486'
  c.fillRect(0,40,512,15)
  for(let i=0;i<512;i+=64){
    c.fillStyle='#141430'
    c.fillRect(i,0,6,64)
    c.fillStyle='#fff2b5'
    c.fillRect(i,16,12,9)
  }
}

// Crop the front view directly from each project's original turnaround sheet.
function billboards(parent,base){
  const signs=drivers.map((driver,i)=>{
    const panel=new T.Group()
    const art=new Image()
    art.onload=()=>{
      const map=texture(768,384,c=>{
        c.fillStyle='#0c0b24'
        c.fillRect(0,0,768,384)
        c.fillStyle=driver.color
        c.fillRect(0,0,768,14)
        c.fillRect(0,370,768,14)
        c.fillRect(16,14,300,356)
        c.drawImage(art,[232,248,250][i],18,158,187,16,14,300,356)
        c.fillStyle='#fff'
        c.font='100px Race'
        c.fillText(driver.name.toUpperCase(),346,161,388)
        c.font='55px Bar'
        c.fillStyle=driver.color
        c.fillText(driver.code+'   /   '+driver.car.toUpperCase(),346,229,390)
        for(let n=0;n<17;n++)c.fillRect(348+n*22,294,14,37)
      })
      const board=new T.Mesh(new T.PlaneGeometry(9,4.5),basic(0xffffff,{map}))
      panel.add(board)
      addBox(panel,0x201735,.3,4,.35,0,-4,0)
    }
    art.src=base+driver.name.toLowerCase()+'/character_sheet.png'
    parent.add(panel)
    return panel
  })
  return (at,d)=>{
    signs.forEach((panel,i)=>{
      const first=79+180*i
      const cycle=Math.max(0,Math.ceil((d-first-8)/540))
      const mark=first+cycle*540
      panel.visible=mark<d+275 && mark<length
      if(!panel.visible)return
      const p=at(mark)
      const side=(cycle+i)%2?1:-1
      panel.position.set(p.x+side*12.8,p.y+4.5,p.z)
      panel.rotation.y=-side*.46
    })
  }
}

function scenery(parent,base){
  const signs=billboards(parent,base)
  const segments=[ribbon(parent,texture(1024,1024,asphalt),-8,8,0,0,15)]
  const wall=texture(64,512,c=>{c.rotate(Math.PI/2);c.translate(0,-64);barrier(c)})
  for(let s of [-1,1])segments.push(ribbon(parent,wall,s*7.96,s*7.96,0,.97,40))
  const pier=texture(32,32,c=>{
    c.fillStyle='#282442'
    c.fillRect(0,0,32,32)
    c.fillStyle='#393158'
    c.fillRect(0,0,7,32)
  })
  for(const s of [-1,1]){
    segments.push(ribbon(parent,pier,s*8,s*8,0,-18,22))
    segments.push(ribbon(parent,pier,s*8,s*17,-.04,-.04,22))
    segments.push(ribbon(parent,pier,s*17,s*17,-.04,-18,22))
  }
  const treeMap=texture(256,320,c=>{c.translate(108,320);palm(c)})
  const windows=texture(128,512,c=>{
    c.fillStyle='#251e49'
    c.fillRect(0,0,128,512)
    for(let x=4;x<126;x+=11)for(let y=6;y<512;y+=16){
      c.fillStyle=['#302b5e','#6251a2','#ffac89','#393964','#302655'][Math.floor(Math.random()*5)]
      c.fillRect(x,y,7,7)
    }
    c.fillStyle='#28cdff'
    c.fillRect(1,0,3,512)
  })
  const dummy=new T.Object3D()
  function batch(geometry,mat,count){
    const result=new T.InstancedMesh(geometry,mat,count)
    result.frustumCulled=false
    parent.add(result)
    return result
  }
  const trees=batch(new T.PlaneGeometry(),basic(0xffffff,{map:treeMap,alphaTest:.4,side:T.DoubleSide}),60)
  const towers=batch(new T.BoxGeometry(),basic(0xffffff,{map:windows}),60)
  const beams=batch(new T.BoxGeometry(),basic(0xffffff),400)
  function put(batch,x,y,z,w,h,l,color){
    dummy.position.set(x,y,z)
    dummy.scale.set(w,h,l)
    dummy.updateMatrix()
    if(color)batch.setColorAt(batch.count,new T.Color(color))
    batch.setMatrixAt(batch.count++,dummy.matrix)
  }
  const arrow=texture(128,256,c=>{
    c.fillStyle='#00eaff77'
    c.fillRect(0,0,128,256)
    for(let i=0;i<3;i++){
      c.beginPath()
      c.moveTo(6,i*82+67)
      c.lineTo(64,i*82+17)
      c.lineTo(122,i*82+67)
      c.lineWidth=17
      c.strokeStyle='#aaffff'
      c.stroke()
    }
  })
  const pad=plane(3.6,6,basic(0xffffff,{map:arrow,transparent:true}))
  parent.add(pad)
  const gates=[31,split,split*2,length].map((d,i)=>{
    const frame=new T.Group()
    const map=texture(1024,128,c=>{
      c.fillStyle='#17122f'
      c.fillRect(0,0,1024,128)
      c.fillStyle='#eeff44'
      c.fillRect(0,0,1024,6)
      c.fillRect(0,122,1024,6)
      c.font='76px Race, sans-serif'
      c.textAlign='center'
      c.fillText(['CYBER CIRCUIT','CHECKPOINT   01','CHECKPOINT   02','FINISH'][i],512,90)
      for(let x of [0,896])for(let a=0;a<4;a++)for(let b=0;b<4;b++)if((a+b)%2)c.fillRect(x+a*32,b*32,32,32)
    })
    const sign=new T.Mesh(new T.PlaneGeometry(17,2.125),basic(0xffffff,{map}))
    sign.position.y=6
    frame.add(sign)
    for(const s of [-1,1]){
      addBox(frame,0x17132d,.5,6,.6,s*8.15,3,0)
      addBox(frame,0xff468e,.24,5,.1,s*8.15,2.5,.34)
    }
    parent.add(frame)
    return {frame,d}
  })
  return (at,d)=>{
    signs(at,d)
    segments.forEach(update=>update(at,d-20))
    trees.count=towers.count=beams.count=0
    for(let i=Math.floor(d/20);i<=Math.floor(d/20)+20;i++){
      const p=i*20,{x,y,z}=at(p)
      const nearSign=Math.abs(((p-79+90)%180)-90)<12
      const city=p>=split && p<2*split
      const bridge=p>=split*2
      for(let s of [-1,1]){
        const edge=x+s*8.34
        put(beams,edge,y+1,z,.28,2,.28,'#171934')
        put(beams,edge,y+2,z,.34,.42,.34,'#ffdd7c')
        if(city && !nearSign){
          const h=18+24*Math.abs(Math.sin(i*s*1.07+s))
          put(towers,x+s*(19+5*Math.cos(i+s)),y+h/2-7,z,10,h,13)
        }else if(!bridge && !nearSign){
          const h=12+4*Math.sin(i*3+s)
          put(trees,x+s*(11+Math.cos(i)),y+h/2-1,z,h*.8,h,1)
        }
        if(bridge || i%3===0){
          const h=bridge?10:6
          put(beams,edge,y+h/2,z,.35,h,.35,'#171934')
          put(beams,edge,y+h/2,z+.2,.16,h,.1,bridge?'#ff5889':'#61fcff')
          put(beams,edge-s*1.4,y+h,z,3,.2,.4,'#191434')
          put(beams,edge-s*2,y+h-.12,z,1.8,.1,.42,'#fff3c2')
        }
      }
      if(bridge && i%2===0){
        put(beams,x,y+10,z,17,.7,.7,'#1f163a')
        put(beams,x,y+9.7,z+.4,16,.21,.14,'#ff67ac')
      }
    }
    for(let batch of [beams,trees,towers])batch.instanceMatrix.needsUpdate=true
    beams.instanceColor.needsUpdate=true
    const next=pads.find(o=>o.d>d-7)
    pad.visible=!!next
    if(next){
      const {x,y,z}=at(next.d)
      pad.position.set(x+next.x,y+.055,z)
      pad.rotation.order='YXZ'
      pad.rotation.y=-(at(next.d+1).x-x)
      pad.rotation.x=-Math.PI/2+at(next.d+1).y-y
    }
    for(const {d:mark,frame} of gates){
      frame.visible=mark>d-5 && mark<d+420
      const {x,y,z}=at(mark)
      frame.position.set(x,y,z)
    }
  }
}

export async function createWorld(base){
  const renderer=new T.WebGLRenderer({canvas:document.querySelector('#game'),antialias:true,alpha:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.12,480)
  scene.fog=new T.Fog(0xfa928e,55,360)
  const pmrem=new T.PMREMGenerator(renderer)
  const room=new T.RoomEnvironment()
  scene.environment=pmrem.fromScene(room,.04).texture
  room.dispose()
  pmrem.dispose()
  const key=new T.DirectionalLight(0xffe2ca,2.45)
  key.position.set(-4,7,4)
  const rim=new T.DirectionalLight(0xff5691,3)
  rim.position.set(3,2,-6)
  scene.add(key,rim,new T.HemisphereLight(0xe6eaff,0xe990aa,1.32))
  const cars=await Promise.all(drivers.map(prototype))
  const roadway=new T.Group()
  scene.add(roadway,...cars)
  const updateRoad=scenery(roadway,base)
  const trafficCars=Array.from({length:6},(_,i)=>traffic([0xff9244,0x64c9dc,0xff536a,0x9f83fb,0xe7dacf,0xf9cc51][i]))
  roadway.add(...trafficCars)
  const jets=new T.Group()
  for(const s of [-1,1]){
    for(const [radius,color] of [[.136,0x29deff],[.078,0xffffff]]){
      const jet=new T.Mesh(new T.CylinderGeometry(radius,.002,1.7,12),basic(color,{transparent:true,opacity:.82,blending:T.AdditiveBlending}))
      jet.rotation.x=-Math.PI/2
      jet.position.set(s*.266,0,.85)
      jets.add(jet)
    }
  }
  roadway.add(jets)
  const sky=document.querySelector('#sky')
  let current=0,showroom=true,scale=1,slowFrames=0
  function resize(){
    const w=innerWidth,h=innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1850000/(w*h)))*(showroom?1:scale))
    renderer.setSize(w,h,false)
    backdrop(sky,showroom,drivers[current].color)
    camera.clearViewOffset()
    camera.aspect=w/h
    if(showroom){
      const narrow=w<=760 && h>w
      const dx=narrow?0:.167
      camera.setViewOffset(w,h,-w*dx,h*(narrow?.035:.019),w,h)
      camera.fov=31
      const distance=Math.max(6.6,(narrow?10.5:15.3)*h/w)
      camera.position.set(-.71,.35,.83).normalize().multiplyScalar(distance)
      camera.lookAt(0,.43,0)
    }
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function select(index,menu){
    current=index
    showroom=menu
    roadway.visible=!menu
    cars.forEach((car,i)=>{
      car.visible=menu?i===index:true
      car.rotation.set(0,0,0)
      car.position.set(0,0,0)
    })
    resize()
  }
  function render(r){
    if(showroom)return
    const d=r.d
    const baseX=roadX(d), baseY=roadY(d)
    const slopeX=(roadX(d+1)-roadX(d-1))/2,slopeY=(roadY(d+1)-roadY(d-1))/2
    function at(m){
      return {x:roadX(m)-baseX-(m-d)*slopeX,y:roadY(m)-baseY-(m-d)*slopeY,z:d-m}
    }
    updateRoad(at,d)
    const car=cars[current]
    car.position.set(r.x,.043,0)
    car.rotation.set(0,-Math.PI/2-r.side*.014,-r.side*.003,'YXZ')
    jets.visible=!!r.boosting
    jets.position.set(r.x,.49,2.36)
    jets.scale.z=1+.27*Math.sin(r.time*63)
    let slot=0
    trafficCars.forEach(o=>o.visible=false)
    for(const v of r.vehicles){
      const near=v.d>d-9 && v.d<d+345
      if(v.id>=0)cars[v.id].visible=near
      if(!near)continue
      const obj=v.id<0?trafficCars[slot++]:cars[v.id]
      if(!obj)continue
      obj.visible=true
      const {x,y,z}=at(v.d)
      obj.position.set(x+v.x,y+.04,z)
      const ahead=at(v.d+1)
      obj.rotation.set(Math.atan(ahead.y-y),-Math.atan(ahead.x-x),0,'XYZ')
      if(v.id>=0)obj.rotateY(-Math.PI/2)
    }
    const portrait=Math.max(0,1-camera.aspect)
    camera.fov=54+portrait*24+Math.min(6,r.v*.062)+(r.boosting?6:0)
    camera.position.set(r.x*.83,3.05+portrait,7.48+portrait*3)
    camera.lookAt(r.x*.84,.98,-9)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  window.addEventListener('resize',resize)
  // Reduce fill rate on software WebGL and lower-powered phones.
  function adapt(delta){
    if(scale<=.55 || showroom)return
    slowFrames=delta>.048 ? slowFrames+1 : Math.max(0,slowFrames-1)
    if(slowFrames>=10){
      slowFrames=0
      scale*=.74
      resize()
    }
  }
  return {select,render,adapt}
}
