// The How to play window: one picture per stage, with the controls drawn where they act.
import {STAGES} from './config.js'
import {ICONS} from './meshes.js'

// at: where the plane sits in the picture, in percent. moves: up, down, left, right.
const LESSONS = [
  {at: [30, 66], goal: 'Fly right. Line up with a target to hit it.', moves: ['Climb', 'Dive', 'Slow', 'Ahead'], missile: ['Missile', 'Chases the nearest enemy']},
  {at: [47, 75], goal: 'Slip through the gaps between the shots.', moves: ['Up', 'Down', 'Left', 'Right'], missile: ['Missile', 'Chases the nearest enemy']},
  {at: [34, 63], goal: 'Put the yellow ring on a target, then drop a bomb.', moves: ['Climb', 'Dive', 'Left', 'Right'], missile: ['Bomb', 'Lands on the yellow ring. You never run out']},
  {at: [60, 60], goal: 'Sweep the sight across planes to lock on, then launch.', moves: ['Climb', 'Dive', 'Left', 'Right'], missile: ['Missiles', 'One for every locked plane'], special: ['Barrel roll', 'Dodges anything. With a full bar it is an Overdrive']},
  {at: [50, 70], goal: 'Turn until an enemy is in front of you. Red and yellow dots on the radar show where to look.', moves: ['Climb', 'Dive', 'Turn left', 'Turn right'], missile: ['Missile', 'Chases your target'], brake: ['Air brake', 'Slows you down to turn tighter']}
]
const LOOT = {weapon: 'Stronger guns', repair: 'Repairs your plane', missile: '3 more missiles', medal: '1,000 points'}
const SIDES = ['up', 'down', 'left', 'right']

/** Fill `root` with the window. inverted: whether stages 4 and 5 climb by pulling back. */
export function showHelp(root, {stage = 0, touch = false, inverted = true}) {
  root.innerHTML = `
    <div class="howto">
      <h2>How to play</h2>
      <div class="stops" role="group" aria-label="Stage">${STAGES.map((s, i) => `
        <button data-stage="${i}" style="--shot:url(assets/stages/stage${i + 1}.webp)"><b>${i + 1}</b><span>${s.name}</span></button>`).join('')}
      </div>
      <div class="lesson" aria-live="polite"></div>
      <h3>Fly through these</h3>
      <ul class="loot">${Object.entries(LOOT).map(([kind, text]) => `
        <li><i style="--face:${ICONS[kind][1]};--rim:${ICONS[kind][2]}">${ICONS[kind][0]}</i>${text}</li>`).join('')}
      </ul>
      <a class="more" href="tutorial/">Curious how this game was made? See the game-making tutorial →</a>
    </div>`

  const key = (codes, label) => `<kbd data-codes="${codes}">${label}</kbd>`
  function show(i) {
    const {at, goal, moves, missile, brake, special = ['Overdrive', 'Wipes out every enemy shot. Ready when the bar is full']} = LESSONS[i]
    // Pulling back to climb swaps which key points up
    const flip = i >= 3 && inverted
    const caps = touch ? [flip ? '↓' : '↑', flip ? '↑' : '↓', '←', '→'] : flip ? ['S', 'W', 'A', 'D'] : ['W', 'S', 'A', 'D']
    const codes = {W: 'KeyW ArrowUp', S: 'KeyS ArrowDown', A: 'KeyA ArrowLeft', D: 'KeyD ArrowRight'}
    const actions = [
      ['Space', touch ? 'FIRE' : 'Space', 'fire', 'Guns', 'Hold to keep firing'],
      ['ShiftLeft ShiftRight KeyX KeyK', touch ? 'MSL' : 'Shift', 'missile', ...missile],
      ['KeyE KeyC', touch ? 'OD' : 'E', 'special', ...special],
      ...(brake && !touch ? [['KeyQ', 'Q', 'brake', ...brake]] : [])
    ]
    root.querySelectorAll('.stops button').forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    root.querySelector('.lesson').innerHTML = `
      <figure style="--x:${at[0]}%;--y:${at[1]}%">
        <img src="assets/stages/stage${i + 1}.webp" width="1280" height="720" alt="${STAGES[i].name}: your plane with the ${touch ? 'drag directions' : 'keys'} around it.">
        ${moves.map((m, k) => `<span class="move ${SIDES[k]}">${key(codes[caps[k]] || '', caps[k])}<em>${m}</em></span>`).join('')}
        ${touch ? '<figcaption>Drag anywhere on the screen to fly</figcaption>' : ''}
      </figure>
      <div class="todo">
        <p class="goal">${goal}</p>
        <ul>${actions.map(([c, label, kind, name, text]) => `<li class="${kind}">${key(c, label)}<div><b>${name}</b><small>${text}</small></div></li>`).join('')}</ul>
      </div>`
  }
  for (const b of root.querySelectorAll('.stops button')) b.onclick = () => show(+b.dataset.stage)
  show(stage)
  root.querySelector(`.stops [data-stage="${stage}"]`).focus()
}

// Keys light up while the window is open, so people can try them
for (const type of ['keydown', 'keyup', 'blur']) addEventListener(type, e => {
  for (const cap of document.querySelectorAll('.howto kbd')) {
    if (type === 'blur') cap.classList.remove('lit')
    else if (cap.dataset.codes.split(' ').includes(e.code)) cap.classList.toggle('lit', type === 'keydown')
  }
})
