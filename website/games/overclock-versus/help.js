// The How to play window.
const ROWS = {
  keys: [['Move', 'WASD or arrows'], ['Jump, rise', 'Hold Space'], ['Boost dash', 'Shift, or Space twice'], ['Side step', 'Tap a direction twice'], ['Shoot', 'J or left click'], ['Melee', 'K or right click'], ['Sub weapon', 'U or F'], ['Special shot', 'I or R'], ['Rush attack', 'O or C'], ['Guard', 'Hold Q'], ['Change target', 'L, Tab or middle click'], ['Overclock, finisher', 'E'], ['Pause', 'Esc or P']],
  pad: [['Move', 'Left stick'], ['Jump, rise', 'Hold A'], ['Boost dash', 'A twice, or L3'], ['Side step', 'Flick the stick twice'], ['Shoot', 'X'], ['Melee', 'Y'], ['Sub weapon', 'RB'], ['Special shot', 'RT'], ['Rush attack', 'LB'], ['Guard', 'Hold LT'], ['Change target', 'B'], ['Overclock, finisher', 'R3 or Back'], ['Pause', 'Start']],
  touch: [['Move', 'Left stick'], ['Jump, rise', 'Hold Jump'], ['Boost dash', 'Jump twice'], ['Side step', 'Flick the stick twice'], ['Shoot', 'Shoot'], ['Melee', 'Melee, again on each hit'], ['Sub weapon', 'Sub'], ['Special shot', 'Special'], ['Rush attack', 'Rush'], ['Guard', 'Hold Guard'], ['Change target', 'Target'], ['Overclock, finisher', 'Overclock']],
}

export const help = (device, unit) => `<h2>How to play</h2>
<div class="how"><section class="text"><div><h3>Win the cost war</h3><p>Each team starts with 6000. Losing a frame costs its team that frame's price, and the first team at zero loses. An expensive frame hits harder and hurts more to lose.</p></div>
<div><h3>Boost is everything</h3><p>Jumping, dashing, stepping and rushing all burn the boost bar. It refills when you land. The emptier the bar, the longer you stand there, so land early and behind cover. Run it dry and you overheat.</p></div>
<div><h3>Red lock, green lock</h3><p>Shots only follow a target while the frame around it is red. Green means too far away. Yellow means the target cannot be hit right now.</p></div>
<div><h3>Step out, then punish</h3><p>A side step breaks the homing of every shot and rush that is after you. Dash cancels almost anything you do. The best moment to shoot is when the other frame lands.</p></div>
<div><h3>Melee</h3><p>Press melee again on each hit to run the chain. Add left or right to curve around a shot, forward for a fast stab. A shield stops blades and beams from the front.</p></div>
<div><h3>Overclock</h3><p>The gauge fills as you deal and take damage. From half full you can overclock, even in the middle of being hit. While it runs, press again once for the finisher: <b>${unit.burst.name}</b>.</p></div></section>
<section><table>${ROWS[device].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table></section></div>`
