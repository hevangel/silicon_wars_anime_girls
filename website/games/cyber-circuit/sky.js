// Draw distant scenery once per resize. Foreground road and scenery are WebGL.
export function backdrop(canvas, menu, accent) {
  const w=canvas.width=innerWidth*1.5, h=canvas.height=innerHeight*1.5
  const ctx=canvas.getContext('2d')
  const horizon=h*(menu ? .415 : .365)
  const unit=Math.min(w/1300,h/800)
  let seed=317
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function rect(x,y,width,height,color){
    ctx.fillStyle=color
    ctx.fillRect(x,y,width,height)
  }
  function gradient(top,bottom,...colors){
    const g=ctx.createLinearGradient(0,top,0,bottom)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    rect(x-r,y-r,2*r,2*r,g)
  }
  rect(0,0,w,horizon+1,gradient(0,horizon,'#282072','#66328e','#ea4a90','#ff8758','#ffdc80'))
  const sx=w*(menu?.718:.59), sy=horizon*.72, radius=horizon*.315
  glow(sx,sy,radius*2.5,'#ff9358c0')
  for(let i=0;i<220;i++){
    const x=rand()*w,y=rand()*horizon*.77
    rect(x,y,rand()*2,1.6,'#fff9')
  }
  ctx.save()
  ctx.beginPath()
  ctx.arc(sx,sy,radius,0,Math.PI*2)
  ctx.clip()
  const sun=gradient(sy-radius,sy+radius,'#ffffe0','#ffed85','#ff8558')
  for(let i=-10;i<10;i++)rect(sx-radius,sy+i*radius/10,2*radius,radius*.101-Math.max(i+2,0)*radius*.004,sun)
  ctx.restore()
  for(let i=0;i<42;i++){
    const x=rand()*w,y=(.18+rand()*.69)*horizon,length=rand()*w*.17
    rect(x,y,length,rand()*5*unit,'#ffaf9655')
    rect(x+length*.5,y-4*unit,length*.7,unit,'#ffdbaf98')
  }
  for(let j=0;j<3;j++){
    ctx.fillStyle=['#c05582','#884886','#513678'][j]
    ctx.beginPath()
    ctx.moveTo(0,horizon)
    for(let x=0;x<w+20;x+=12){
      const rise=(Math.sin(x*.012+j*4)+Math.cos(x*.022)+rand()*.5+3)*(.056-.013*j)
      ctx.lineTo(x,horizon*(1-rise*Math.min(1,Math.abs(x-sx)*4/w)))
    }
    ctx.lineTo(w,horizon)
    ctx.fill()
  }
  for(let j=0;j<2;j++){
    for(let x=0;x<w;x+=(7+rand()*25)*unit){
      if(Math.abs(x-sx)<w*.105)continue
      const width=(10+rand()*26)*unit
      const height=(18+rand()**3*135+rand()*42)*unit*Math.min(1,Math.abs(x-sx)*3/w)
      const y=horizon-height, color=j?'#252052':'#61356f'
      rect(x,y,width,height,color)
      rect(x+width*.22,y-height*.13,width*.55,height*.14,color)
      rect(x+width*.53,y-height*.32,unit,height*.33,color)
      rect(x+width*.53,y-height*.32,2*unit,2*unit,'#ff5979')
      for(let k=y+3;k<horizon;k+=6*unit)
        if(rand()>.38)rect(x+2,k,width*rand(),1.6*unit,rand()>.7?'#ff9e90':'#8a72d7')
      if(rand()>.77)rect(x,y,2*unit,height,rand()>.5?'#ff5980':'#33d1ff')
    }
  }
  rect(0,horizon,w,h,gradient(horizon,horizon+h*.23,'#ff967e','#9e3e8b','#242456','#13132f'))
  for(let i=0;i<1500;i++){
    const x=rand()*w,y=rand()*.24*h
    rect(x,horizon+y,rand()*60*unit,rand()*3,Math.abs(x-sx)<radius*rand()?'#fff19daf':'#24235d45')
  }
  if(!menu)return
  const road=h*.473
  rect(0,road,w,h,gradient(road,h,'#51305f','#201d40','#100e22'))
  for(let i=0;i<32000;i++)rect(rand()*w,road+rand()*h*.5,rand()*5,1,rand()<.5?'#ffd6f012':'#09062029')
  for(let i=1;i<12;i++)rect(0,road+i*i*h*.004,w,unit,'#fb92ef42')
  for(let i=-20;i<=20;i++){
    ctx.beginPath()
    ctx.moveTo(w*.68+i*w*.025,road)
    ctx.lineTo(w*.68+i*w*.23,h)
    ctx.strokeStyle='#fa87eb42'
    ctx.stroke()
  }
  for(const [x,size] of [[.035,1.6],[.33,.65],[.41,.95],[.47,.55],[.91,1.1],[.985,1.56]]){
    ctx.save()
    ctx.translate(w*x,road)
    ctx.scale(size*unit,size*unit)
    palm(ctx)
    ctx.restore()
  }
  rect(0,road-20*unit,w,22*unit,'#1c1539')
  rect(0,road-19*unit,w,3*unit,'#ff6d95')
  rect(0,road-6*unit,w,2*unit,'#634ea5')
  for(let x=0;x<w;x+=80*unit)rect(x,road-22*unit,5*unit,24*unit,'#171330')
  ctx.save()
  ctx.translate(w*(w<h?.5:.68),h*(w<h?.54:.62))
  ctx.scale(1,.215)
  glow(0,0,Math.min(w*.57,h*.65),accent+'bd')
  ctx.restore()
}

// Silhouette shared by the menu and roadside cutouts.
export function palm(c){
  c.fillStyle='#191438'
  c.beginPath()
  c.moveTo(-7,0)
  c.quadraticCurveTo(-5,-80,23,-173)
  c.lineTo(30,-173)
  c.quadraticCurveTo(5,-82,7,0)
  c.fill()
  c.translate(26,-173)
  for(let s of [-1,1]){
    for(let j=0;j<5;j++){
      c.save()
      c.scale(s,1)
      c.rotate(j*.49-1.23+s*.09)
      c.beginPath()
      c.moveTo(0,0)
      c.quadraticCurveTo(52,-45,92,23)
      for(let k=10;k>0;k--){
        const t=k/11,x=t*92,y=-65*t+88*t*t
        c.lineTo(x+4,y)
        c.lineTo(x-2,y+16*(1-t*.6))
      }
      c.fill()
      c.restore()
    }
  }
}
