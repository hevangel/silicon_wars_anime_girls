import * as T from './garage/three.min.js'
import {aeroRig,aeroTracks} from './garage/aero.js'
import {traffic} from './traffic.js'
import {drivers,courses,pads,split,length} from './race.js'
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
  const {scene,animations}=await new T.GLTFLoader().loadAsync('./garage/'+file+'.glb')
  // Batch the small suspension and wheel parts into a draw per finish.
  scene.updateMatrixWorld()
  const group=new T.Group()
  const batches=new Map()
  // Preserve animated sections while batching static bodywork by material.
  const moving=new Set(aeroTracks(animations).map(track=>track.name.split('.')[0]))
  scene.traverse(o=>{
    if(!o.isMesh)return
    const section=moving.has(o.parent.name)?o.parent.name:'Chassis'
    if(!batches.has(section))batches.set(section,new Map())
    const finishes=batches.get(section)
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    // Redstone's embedded livery needs its original texture coordinates.
    if(!o.material.map)g.deleteAttribute('uv')
    g.applyMatrix4(o.matrixWorld)
    if(!finishes.has(o.material))finishes.set(o.material,[])
    finishes.get(o.material).push(g)
  })
  for(const [name,finishes] of batches){
    const part=new T.Group()
    part.name=name
    for(const [material,geoms] of finishes)part.add(new T.Mesh(T.mergeGeometries(geoms),material))
    group.add(part)
  }
  group.userData.deploy=aeroRig(group,animations)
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
  function update(at,start){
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
  return {update,material:mesh.material}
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
function barrier(c,level){
  c.fillStyle='#1c2044'
  c.fillRect(0,0,512,64)
  c.fillStyle='#a04d9f'
  c.fillRect(0,15,512,4)
  c.fillStyle=['#ff70a7','#ffb950','#52fce8'][level]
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
  const walls=courses.map((_,level)=>texture(64,512,c=>{
    c.rotate(Math.PI/2)
    c.translate(0,-64)
    barrier(c,level)
  }))
  const wall=walls[0]
  for(let s of [-1,1])segments.push(ribbon(parent,wall,s*7.96,s*7.96,0,.97,40))
  const pier=texture(32,32,c=>{
    c.fillStyle='#282442'
    c.fillRect(0,0,32,32)
    c.fillStyle='#393158'
    c.fillRect(0,0,7,32)
  })
  const ground=[pier,...['#d88c50','#b8deeb'].map(color=>texture(128,128,c=>{
    c.fillStyle=color
    c.fillRect(0,0,128,128)
    for(let n=0;n<400;n++){
      c.fillStyle=n%2?'#fff3':'#64333520'
      c.fillRect(Math.random()*128,Math.random()*128,3,1)
    }
  }))]
  for(const s of [-1,1]){
    segments.push(ribbon(parent,pier,s*8,s*8,0,-18,22))
    segments.push(ribbon(parent,pier,s*8,s*17,-.04,-.04,22))
    segments.push(ribbon(parent,pier,s*17,s*17,-.04,-18,22))
  }
  // Switch the textures on the existing road strips without allocating new geometry.
  const stripMaterials=segments.map(segment=>segment.material)
  let lastLevel=-1
  function styleRoad(level){
    if(lastLevel===level)return
    lastLevel=level
    for(const map of [walls[level],ground[level]])map.wrapT=T.RepeatWrapping
    stripMaterials[0].color.set([0xffffff,0xffe4ce,0xb8ddff][level])
    for(const material of stripMaterials.slice(1)){
      material.map=walls.includes(material.map)?walls[level]:ground[level]
    }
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
  function put(batch,x,y,z,w,h,l,color,rz=0,rx=0){
    dummy.rotation.set(rx,0,rz)
    dummy.position.set(x,y,z)
    dummy.scale.set(w,h,l)
    dummy.updateMatrix()
    if(color)batch.setColorAt(batch.count,tint.set(color))
    batch.setMatrixAt(batch.count++,dummy.matrix)
  }
  const tint=new T.Color()
  const ice=batch(new T.CylinderGeometry(.08,1,1,6),new T.MeshStandardMaterial({roughness:.65,flatShading:true}),21*2*20)
  const rocks=batch(new T.CylinderGeometry(.74,1,1,7),new T.MeshStandardMaterial({roughness:.95,flatShading:true}),320)
  const stems=batch(new T.CylinderGeometry(.78,1,1,9),new T.MeshStandardMaterial({roughness:.8}),390)

  function desert(x,y,z,i,s,section,time,nearSign){
    const variant=Math.sin(i*9+s*4)
    const h=(section===1?28:14)+variant*7
    const base=x+s*(section===1?21:34+variant*5)
    for(let j=0;j<4;j++){
      const radius=(9-j)*(section===1?1:1.28)
      put(rocks,base,y+(j+.5)*h/4-1,z,radius,h*.29,radius*1.24,['#9d4629','#d9733a','#ae4d24','#eb8a44'][j])
    }
    if(nearSign)return
    const cx=x+s*(11.5+variant)
    if(section===2 && i%4===0){
      const height=16+variant*3
      put(stems,cx,y+height/2,z,.47,height,.47,'#e5ddd7')
      put(stems,cx,y+height,z+.52,.73,1,.73,'#ff6733',0,Math.PI/2)
      for(let j=0;j<3;j++){
        const a=j*Math.PI*2/3+time*1.6+i
        put(stems,cx-3.8*Math.sin(a),y+height+3.8*Math.cos(a),z+.8,.31,7.6,.15,'#faf8dd',a)
      }
    }else{
      const size=1+variant*.37
      put(stems,cx,y+1.95*size,z,.31,4*size,.31,'#347554')
      for(const arm of [-1,1]){
        const dy=size*(1.7+arm*.42)
        put(stems,cx+arm*.43,y+dy,z,.22,1.12,.22,'#2c6d50',Math.PI/2)
        put(stems,cx+arm*.89,y+dy+.6,z,.22,1.5,.22,'#36815b')
      }
      put(rocks,cx+s*2,y+.32,z+2,1.6,1.3,1.5,'#bf5529')
    }
  }
  function alpine(x,y,z,i,s,section,nearSign){
    const variant=Math.sin(i*7+s)
    const count=section===2?1:3
    for(let j=0;j<count;j++){
      if(nearSign && !j)continue
      const px=x+s*(12+j*3+variant),pz=z-j*5
      const h=8+Math.cos(i+j*s)*3
      put(stems,px,y+.95,pz,.39,2.1,.39,'#202947')
      for(let k=0;k<3;k++){
        const dy=h*(.33+.22*k),r=h*(.29-k*.05)
        put(ice,px,y+dy,pz,r,h*.46,r,'#103453')
        put(ice,px,y+dy+h*.074,pz,r*.88,h*.36,r*.88,'#c0ebff')
      }
    }
    if(section!==0){
      put(ice,x+s*22,y+4,z,6,15+variant*5,7,'#6db5e8')
      put(ice,x+s*26,y+8,z-7,8,25+variant*8,9,'#9bddf4')
    }
    if(section===1){
      put(beams,x+s*8.55,y+4.6,z,.8,9.3,.84,'#1a3867')
      put(beams,x+s*6.63,y+9,z,.85,6.14,.85,'#6ac6ef',s*.8)
      put(beams,x+s*6.46,y+8.94,z+.45,.16,6,.08,'#7bffea',s*.8)
      if(s===1)put(beams,x,y+11,z,9,.52,.8,'#b4e8ff')
    }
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
  return (at,d,level,time)=>{
    styleRoad(level)
    signs(at,d)
    segments.forEach(segment=>segment.update(at,d-20))
    const batches=[trees,towers,beams,rocks,stems,ice]
    for(const batch of batches)batch.count=0
    for(let i=Math.floor(d/20);i<=Math.floor(d/20)+20;i++){
      const p=i*20,{x,y,z}=at(p)
      const nearSign=Math.abs(((p-79+90)%180)-90)<12
      const city=p>=split && p<2*split
      const bridge=p>=split*2
      for(let s of [-1,1]){
        const edge=x+s*8.34
        put(beams,edge,y+1,z,.28,2,.28,'#171934')
        put(beams,edge,y+2,z,.34,.42,.34,'#ffdd7c')
        const section=Math.min(2,Math.floor(p/split))
        if(level===1){
          desert(x,y,z,i,s,section,time,nearSign)
          continue
        }
        if(level===2){
          alpine(x,y,z,i,s,section,nearSign)
          continue
        }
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
      if(level===0 && bridge && i%2===0){
        put(beams,x,y+10,z,17,.7,.7,'#1f163a')
        put(beams,x,y+9.7,z+.4,16,.21,.14,'#ff67ac')
      }
    }
    for(const batch of batches){
      batch.visible=batch.count>0
      if(!batch.visible)continue
      batch.instanceMatrix.needsUpdate=true
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true
    }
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
  const garage=Array.from({length:6},(_,i)=>traffic(i))
  const trafficCars=[]
  function makeTraffic(i){
    const car=garage[i%garage.length].clone()
    const shade=shadow(3.9,6.5)
    shade.position.y=.015
    car.add(shade)
    car.visible=false
    roadway.add(car)
    return car
  }
  // Mount each jet on its nozzle so the flame follows the GLB's boost animation.
  // Coordinates are relative to the chassis, with positive X pointing aft.
  const outlets={
    'FX-01':{part:'Rear_turbine',x:2.37,y:.421,offsets:[0],radius:.136,color:0x29deff},
    'AX-02':{x:2.33,y:.513,offsets:[0],radius:.079,color:0x29deff},
    'NV-09':{part:'Jet_nozzles',x:2.107,y:.719,offsets:[-.351,.351],radius:.111,color:0x52ff46}
  }
  const exhausts=cars.map((car,index)=>{
    const {part,x,y,offsets,radius,color}=outlets[drivers[index].code]
    const plume=new T.Group()
    for(const z of offsets){
      for(const [width,tint] of [[radius,color],[radius*.57,0xffffff]]){
        const jet=new T.Mesh(new T.CylinderGeometry(width,.002,1.7,16),
          basic(tint,{transparent:true,depthWrite:false,opacity:.82,blending:T.AdditiveBlending}))
        jet.rotation.z=Math.PI/2
        jet.position.set(.85,0,z)
        plume.add(jet)
      }
    }
    plume.visible=false
    plume.position.set(x,y,0)
    const mount=(part && car.getObjectByName(part)) || car
    mount.add(plume)
    return plume
  })
  const sky=document.querySelector('#sky')
  let current=0,level=0,showroom=true,scale=1,slowFrames=0
  function resize(){
    const w=innerWidth,h=innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1850000/(w*h)))*(showroom?1:scale))
    renderer.setSize(w,h,false)
    backdrop(sky,showroom,drivers[current].color,level)
    camera.clearViewOffset()
    camera.aspect=w/h
    if(showroom){
      const narrow=h>w
      const compact=!narrow && h<=550
      const dx=narrow?0:.167
      camera.setViewOffset(w,h,-w*dx,h*(narrow?.073:compact?.092:.043),w,h)
      camera.fov=31
      const distance=Math.max(compact?8:7.45,(narrow?10.5:15.3)*h/w)
      camera.position.set(-.71,.35,.83).normalize().multiplyScalar(distance)
      camera.lookAt(0,.43,0)
    }
    camera.updateProjectionMatrix()
    if(showroom)renderer.render(scene,camera)
  }
  function select(index,menu,course){
    level=course
    scene.fog.color.set(courses[level].fog)
    rim.color.set(courses[level].rim)
    key.color.set(level===2?0xbedeff:0xffe2ca)
    current=index
    showroom=menu
    roadway.visible=!menu
    exhausts.forEach(plume=>plume.visible=false)
    cars.forEach((car,i)=>{
      car.userData.deploy?.(0)
      car.visible=menu?i===index:true
      car.rotation.set(0,0,0)
      car.position.set(0,0,0)
    })
    resize()
  }
  function render(r){
    if(showroom)return
    const {x:roadX,y:roadY}=r.course
    const d=r.d
    const baseX=roadX(d), baseY=roadY(d)
    const slopeX=(roadX(d+1)-roadX(d-1))/2,slopeY=(roadY(d+1)-roadY(d-1))/2
    function at(m){
      return {x:roadX(m)-baseX-(m-d)*slopeX,y:roadY(m)-baseY-(m-d)*slopeY,z:d-m}
    }
    updateRoad(at,d,level,r.time)
    const car=cars[current]
    car.position.set(r.x,.043,0)
    car.rotation.set(0,-Math.PI/2-r.side*.014,-r.side*.003,'YXZ')
    const plume=exhausts[current]
    plume.visible=!!r.boosting
    plume.scale.x=1+.27*Math.sin(r.time*63)
    car.userData.deploy?.(r.deployment)
    let slot=0
    trafficCars.forEach(o=>o.visible=false)
    for(const v of r.vehicles){
      const near=v.d>d-9 && v.d<d+345
      if(v.id>=0)cars[v.id].visible=near
      const index=v.id<0?slot++:v.id
      if(!near)continue
      const obj=v.id<0?(trafficCars[index]??=makeTraffic(index)):cars[index]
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
