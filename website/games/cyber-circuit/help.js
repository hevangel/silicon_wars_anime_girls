// The How to play window: the controls drawn around the car, and four pictures for the rules.
const phone=(body,tilt=0)=>`<svg viewBox="0 0 220 130" aria-hidden="true"><g transform="rotate(${tilt} 110 65) translate(110 65) scale(${tilt?.8:1}) translate(-110 -65)"><rect x="14" y="10" width="192" height="110" rx="14" fill="#0c0e24" stroke="#8b91b8" stroke-width="4"/><path d="M34 112 96 48h28l62 64z" fill="#34335a"/><path d="M110 56v10m0 12v12" stroke="#fff" stroke-width="3"/><path d="M98 104h24l-4-12h-16z" fill="var(--team)"/></g>${body}</svg>`
const arrow=(d,color='#efff4d')=>`<path d="${d}" stroke="${color}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
const thumb=(x,y)=>`<circle cx="${x}" cy="${y}" r="13" fill="#fff" opacity=".92"/><circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>`
const MODES={
  drag:['Analog Drag',[
    [phone(thumb(110,72)+arrow('M80 72H52m10-10L52 72l10 10')+arrow('M140 72h28m-10-10 10 10-10 10')),'Drag sideways','Steer. A longer drag turns harder'],
    [phone(thumb(110,84)+arrow('M110 56V28m-10 10 10-10 10 10','#6cf3ff')),'Slide up','Boost'],
    [phone(thumb(110,50)+arrow('M110 78v28m-10-10 10 10 10-10','#ff6d84')),'Slide down','Brake']]],
  classic:['Classic Arcade',[
    [phone('<path d="M16 12h94v106H28q-12 0-12-14z" fill="#efff4d44"/>'+thumb(56,70)),'Hold one side','Steer that way'],
    [phone('<path d="M16 24q0-12 12-12h164q12 0 12 12v82q0 12-12 12H28q-12 0-12-12z" fill="#6cf3ff33"/>'+thumb(56,70)+thumb(164,70)),'Hold both sides','Boost'],
    [phone(thumb(56,44)+arrow('M56 72v30m-10-10 10 10 10-10','#ff6d84')),'Slide down','Brake']]],
  tilt:['Tilt',[
    [phone(arrow('M10 92Q-4 62 12 34m-10 6 10-6 5 11')+arrow('M210 38q14 30-2 58m10-6-10 6-5-11'),-9),'Lean the phone sideways','Steer'],
    [phone(arrow('M110 44V16m-10 10 10-10 10 10')+arrow('M110 82v26m-10-10 10 10 10-10','#ff6d84')),'Tip it away, or toward you','Accelerate, or brake'],
    [phone(thumb(110,70)),'Touch anywhere','Boost']]]
}
const key=(codes,label)=>`<kbd data-codes="${codes}">${label}</kbd>`
const RULES=[
  ['<path d="M4 50V34h16v16zm36 0V38h16v12z" fill="#7a80aa"/><path d="M21 50V22h18v28z" fill="#efff4d"/><path d="M27 31l4-3v15" stroke="#0d0e23" stroke-width="4" fill="none"/><path d="m30 1 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff"/>','Pass both rivals','Be first over the line to win'],
  ['<circle cx="30" cy="28" r="17" fill="none" stroke="#efff4d" stroke-width="5"/><path d="M30 17v11l8 6M23 6h14" stroke="#fff" stroke-width="4" fill="none"/>','Watch the clock','Each checkpoint adds 24 seconds'],
  ['<path d="m14 24 16-14 16 14M14 37l16-14 16 14M14 50l16-14 16 14" stroke="#46e6ff" stroke-width="6" fill="none"/>','Drive over blue arrows','They refill your boost'],
  ['<path d="m30 5 5 13 14-3-7 12 11 9-14 2 1 14-10-9-10 9 1-14-14-2 11-9-7-12 14 3z" fill="#ff5470"/>','Stay off cars and rails','A crash costs you speed']
]

/** Fill `root` with the window. mode is the control the player has chosen in the menu. */
export function showHelp(root,{touch=false,mode='drag'}){
  root.innerHTML=`<div class="howto"><h2>How to play</h2>
    <div class="tabs" role="group" aria-label="Controls">${[['keys','Keyboard'],...Object.entries(MODES).map(([k,[name]])=>[k,name])].map(([k,name])=>`<button data-tab="${k}">${name}</button>`).join('')}</div>
    <div class="lesson" aria-live="polite"></div>
    <ul class="rules">${RULES.map(([icon,title,text])=>`<li><svg viewBox="0 0 60 56" aria-hidden="true">${icon}</svg><b>${title}</b><span>${text}</span></li>`).join('')}</ul>
    <a class="more" href="tutorial/">See how this game was made →</a></div>`
  function show(tab){
    root.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab))
    root.querySelector('.lesson').innerHTML=tab==='keys'?`<figure>
      <img src="howto.jpg" width="1280" height="640" alt="Your car seen from behind, with the keys around it.">
      <span class="move up">${key('KeyW ArrowUp','W')}<em>Go</em></span><span class="move left">${key('KeyA ArrowLeft','A')}<em>Left</em></span>
      <span class="move right">${key('KeyD ArrowRight','D')}<em>Right</em></span><span class="move down">${key('KeyS ArrowDown','S')}<em>Brake</em></span>
      <span class="move boost">${key('Space','Space')}<em>Boost</em></span></figure>
      <p>The arrow keys work too. ${key('Escape KeyP','P')} pauses.</p>`
      :`<div class="phones">${MODES[tab][1].map(([picture,title,text])=>`<div>${picture}<b>${title}</b><span>${text}</span></div>`).join('')}</div>
      <p>${tab==='tilt'?'Hold the phone still when the race starts. That becomes the middle position.':'Your car accelerates by itself.'}</p>`
  }
  for(const b of root.querySelectorAll('.tabs button'))b.onclick=()=>show(b.dataset.tab)
  show(touch?mode:'keys')
  root.querySelector('.tabs [aria-pressed=true]').focus()
}
// Keys light up while the window is open, so people can try them
for(const type of ['keydown','keyup','blur'])addEventListener(type,e=>{
  for(const cap of document.querySelectorAll('.howto kbd')){
    if(type==='blur')cap.classList.remove('lit')
    else if(cap.dataset.codes.split(' ').includes(e.code))cap.classList.toggle('lit',type==='keydown')
  }
})
