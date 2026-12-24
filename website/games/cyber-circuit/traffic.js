import * as T from './garage/three.min.js'

// Sections are [longitudinal position, half-width, sill, shoulder, roof].
function shell(rows){
  const positions=[],indices=[]
  const profile=[[-.83,0],[-1,.15],[-1,.69],[-.9,.92],[-.7,.99],[0,1],[.7,.99],[.9,.92],[1,.69],[1,.15],[.83,0]]
  const n=profile.length
  rows.forEach(([z,width,low,high,peak],j)=>{
    for(let k=0;k<n;k++){
      const [x,y]=profile[k]
      positions.push(width*x,k===5?peak:low+(high-low)*y,z)
      if(!j)continue
      const a=j*n+k,b=j*n+(k+1)%n
      indices.push(a-n,a,b,b,b-n,a-n)
    }
  })
  const end=(rows.length-1)*n
  for(let j=1;j<n-1;j++)indices.push(0,j,j+1,end,end+j+1,end+j)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const steel=new T.MeshStandardMaterial({color:0x919faf,roughness:.26,metalness:.72})
const carbon=new T.MeshStandardMaterial({color:0x151527,roughness:.6})
const windows=new T.MeshStandardMaterial({color:0x11233d,metalness:.64,roughness:.16})
const rubber=new T.MeshStandardMaterial({color:0x10111a,roughness:.9})
const lamp=new T.MeshBasicMaterial({color:0xff183c})
const white=new T.MeshBasicMaterial({color:0xfff6cd})
const colors=[0xff8120,0x21b5f5,0xea203f,0x9854ed,0xe8e6ed,0xfee13f]

export function traffic(index){
  const hatch=index%3===1,gt=index%3===2
  const paint=new T.MeshStandardMaterial({color:colors[index],metalness:.52,roughness:.25})
  const pieces=new Map()
  // Bake local transforms into one mesh per material, including the wheel trim.
  function add(mat,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const geo=g.index?g.toNonIndexed():g
    geo.deleteAttribute('uv')
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
    if(!pieces.has(mat))pieces.set(mat,[])
    pieces.get(mat).push(geo)
  }
  function box(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    add(mat,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
  }
  function disc(mat,x,y,z,r,w,axle=false){
    add(mat,new T.CylinderGeometry(r,r,w,20),x,y,z,axle?0:Math.PI/2,0,axle?Math.PI/2:0)
  }

  add(paint,shell([[-2.18,.71,.17,.42,.45],[-2.02,.86,.16,.58,.61],[-1.37,.95,.16,.76,.74],
    [-.72,.9,.17,.78,.81],[.18,.89,.17,.76,.8],[1.33,.97,.17,.84,.86],[1.93,.89,.18,.81,.84],[2.07,.79,.26,.72,.78]]))
  const h=hatch?1.46:gt?1.18:1.26,back=hatch?1.38:.69
  add(windows,shell([[-1.02,.73,.69,.76,.8],[-.18,.66,.71,h-.05,h],[.25,.69,.71,h,h+.02],
    [back,.68,.72,h-.03,h],[hatch?1.77:1.55,.76,.72,.8,.86]]))
  box(paint,0,h+.008,(back-.16)/2,1.12,.044,back+.18)
  box(carbon,0,.605,2.058,1.63,.22,.08)
  box(carbon,0,.212,2.02,1.68,.106,.17)
  box(white,0,.427,2.084,.4,.14,.025)
  box(carbon,0,.19,-2.1,1.71,.086,.24)
  for(const s of [-1,1]){
    box(carbon,.9*s,.17,0,.116,.115,2.94)
    box(paint,.692*s,(h+.75)/2,.36,.049,h-.72,.12)
    box(paint,.681*s,(h+.77)/2,(back+1.61)/2,.085,.09,Math.hypot(1.61-back,h-.78),Math.atan2(h-.78,1.61-back))
    box(paint,.949*s,.9,-.62,.23,.093,.16)
    box(white,.604*s,.485,-2.093,.394,.064,.062,.41,.19*s)
    if(gt){
      for(const x of [.39,.65]){
        disc(lamp,s*x,.613,2.112,.099,.045)
        disc(carbon,s*x,.613,2.14,.049,.02)
      }
      box(carbon,s*.59,1,1.82,.052,.49,.13,-.31)
    }else{
      box(lamp,.477*s,.634,2.106,.61,.072,.024,0,0,s*.064)
      box(lamp,.685*s,.556,2.106,.195,.047,.024)
    }
    for(let i=0;i<3;i++)box(carbon,s*(.25+.095*i),.263,2.08,.032,.19,.2)
    disc(steel,s*.644,.315,2.083,.093,.17)
    disc(carbon,s*.644,.315,2.18,.072,.03)
    for(const z of [-1.32,1.33]){
      disc(rubber,.886*s,.352,z,.352,.236,true)
      disc(steel,1.009*s,.352,z,.242,.018,true)
      disc(carbon,1.021*s,.352,z,.214,.013,true)
      for(let k=0;k<5;k++)box(steel,s*1.032,.352,z,.02,.031,.45,k*Math.PI/5)
      disc(paint,s*1.048,.352,z,.064,.018,true)
    }
  }
  if(hatch)box(carbon,0,h,back+.12,1.45,.065,.29)
  else box(gt?carbon:paint,0,gt?1.24:.85,1.94,gt?1.94:1.76,.073,.213,.13)
  const group=new T.Group()
  for(const [mat,parts] of pieces)group.add(new T.Mesh(T.mergeGeometries(parts),mat))
  return group
}
