// Tactical overlay drawn on a 2D canvas: altitude tape, lock boxes, pitch ladder and radar.
import {clamp, attitudeFromQuat, v3Dist, v3AddScaled} from './math.js'

export function createHud(canvas, camera, scratch) {
  const hudCtx = canvas.getContext('2d')
  let width = innerWidth, height = innerHeight
  function project(pos) {
    scratch.set(pos.x, pos.y, pos.z).project(camera)
    return {x: (scratch.x * 0.5 + 0.5) * width, y: (0.5 - scratch.y * 0.5) * height, inFront: scratch.z < 1 && scratch.z > -1}
  }

  function drawTacticalHUD(sim) {
    const W = width, H = height
    const c = hudCtx
    c.clearRect(0, 0, W, H)

    // Subtle cinematic letterbox framing during smooth transitions!
    if (sim.phase === 'transition' && sim.transition) {
      const t = sim.transition.elapsed / sim.transition.duration
      const bar = Math.sin(t * Math.PI) ** 0.5 * Math.min(46, H * 0.055)
      c.fillStyle = 'rgba(5, 8, 16, 0.92)'
      c.fillRect(0, 0, W, bar)
      c.fillRect(0, H - bar, W, bar)
      return
    }
    if (sim.phase !== 'stage') return

    const mode = sim.stage.mode

    // Stage 3 (Blue Max): vertical dashed line linking plane to shadow + crisp Altitude meter!
    if (mode === 'isometric') {
      const planeScr = project(sim.player.pos)
      const shadowScr = project({x: sim.player.pos.x, y: 0.5, z: sim.player.pos.z})
      const retScr = project(sim.player.reticle)
      if (planeScr.inFront && shadowScr.inFront) {
        c.save()
        c.strokeStyle = 'rgba(255,255,255,0.42)'
        c.setLineDash([4, 4])
        c.lineWidth = 1.5
        c.beginPath()
        c.moveTo(planeScr.x, planeScr.y)
        c.lineTo(shadowScr.x, shadowScr.y)
        c.stroke()
        c.setLineDash([])
        if (retScr.inFront && sim.player.reticleLocked) {
          c.font = 'bold 12px Bar, sans-serif'
          c.fillStyle = '#ffec4d'
          c.textAlign = 'center'
          c.fillText('BOMB LOCK · SHIFT', retScr.x, retScr.y - 16)
        }
        c.restore()
      }
      // Left-side Altitude Bar
      const bx = Math.max(22, W * 0.03), by = H * 0.34, bh = H * 0.3
      const normAlt = clamp((sim.player.pos.y - 9) / 39, 0, 1)
      c.save()
      c.fillStyle = 'rgba(8,14,28,0.55)'
      c.fillRect(bx, by, 12, bh)
      c.strokeStyle = 'rgba(255,255,255,0.45)'
      c.strokeRect(bx, by, 12, bh)
      c.fillStyle = '#53e5ff'
      c.fillRect(bx + 2, by + bh * (1 - normAlt), 8, bh * normAlt)
      c.fillStyle = '#fff'
      c.font = 'bold 12px Bar, sans-serif'
      c.fillText('ALT', bx - 2, by - 8)
      c.fillText(Math.round(sim.player.pos.y * 12) + 'FT', bx - 2, by + bh + 16)
      c.restore()
    }

    // Stage 4 (After Burner): glowing flight crosshair + pulsing multi-lock diamonds!
    if (mode === 'afterburner') {
      const aimPos = {x: sim.player.pos.x, y: sim.player.pos.y, z: sim.player.pos.z - 120}
      const aim = project(aimPos)
      c.save()
      c.strokeStyle = 'rgba(130, 255, 190, 0.85)'
      c.lineWidth = 2
      c.beginPath()
      c.arc(aim.x, aim.y, 26, 0, Math.PI * 2)
      c.moveTo(aim.x - 36, aim.y); c.lineTo(aim.x - 14, aim.y)
      c.moveTo(aim.x + 14, aim.y); c.lineTo(aim.x + 36, aim.y)
      c.moveTo(aim.x, aim.y - 36); c.lineTo(aim.x, aim.y - 14)
      c.moveTo(aim.x, aim.y + 14); c.lineTo(aim.x, aim.y + 36)
      c.stroke()

      // Multi-Lock Diamonds
      for (const e of sim.enemies) {
        const idx = sim.locks.indexOf(e.id)
        const s = project(e.pos)
        if (!s.inFront) continue
        if (idx !== -1) {
          const pulse = 20 + Math.sin(sim.totalTime * 18) * 3
          c.strokeStyle = '#ff364d'
          c.lineWidth = 2.5
          c.strokeRect(s.x - pulse, s.y - pulse, pulse * 2, pulse * 2)
          c.fillStyle = '#ffec4d'
          c.font = 'bold 12px Bar, sans-serif'
          c.textAlign = 'center'
          c.fillText('LOCK ' + (idx + 1), s.x, s.y - pulse - 6)
        }
      }
      c.restore()
    }

    // Stage 5 (Air Combat 22): Full 3D Fighter HUD — Pitch Ladder, Compass Tape, 360° Radar, Lead Pipper & Off-Screen Arrows!
    if (mode === 'free3d') {
      const att = attitudeFromQuat(sim.player.quat)
      const cx = W * 0.5, cy = H * 0.5
      const hudGreen = 'rgba(104, 255, 168, 0.82)'

      c.save()
      // 1) Rotating Artificial Horizon & Pitch Ladder
      c.translate(cx, cy)
      c.rotate(att.roll)
      const pitchPx = (att.pitch * 180 / Math.PI) * 5.2
      c.strokeStyle = hudGreen
      c.fillStyle = hudGreen
      c.lineWidth = 1.8
      c.font = 'bold 11px Bar, sans-serif'
      for (let deg = -60; deg <= 60; deg += 15) {
        const y = pitchPx - deg * 5.2
        if (Math.abs(y) > H * 0.24) continue
        const half = deg === 0 ? 78 : 42
        c.beginPath()
        c.moveTo(-half, y); c.lineTo(-18, y)
        c.moveTo(18, y); c.lineTo(half, y)
        c.stroke()
        if (deg !== 0) {
          c.textAlign = 'right'
          c.fillText(String(deg), -half - 5, y + 4)
          c.textAlign = 'left'
          c.fillText(String(deg), half + 5, y + 4)
        }
      }
      c.restore()

      // Fixed center boresight gun reticle
      c.save()
      c.strokeStyle = hudGreen
      c.lineWidth = 2
      c.beginPath()
      c.arc(cx, cy, 14, 0, Math.PI * 2)
      c.moveTo(cx - 22, cy); c.lineTo(cx - 10, cy)
      c.moveTo(cx + 10, cy); c.lineTo(cx + 22, cy)
      c.moveTo(cx, cy - 22); c.lineTo(cx, cy - 10)
      c.stroke()

      // 2) Top Compass Tape
      const tapeW = Math.min(340, W * 0.42), tapeY = sim.boss ? 112 : 66
      c.fillStyle = 'rgba(6, 14, 26, 0.5)'
      c.fillRect(cx - tapeW / 2, tapeY - 14, tapeW, 24)
      c.strokeStyle = hudGreen
      c.lineWidth = 1.4
      c.beginPath()
      c.moveTo(cx - tapeW / 2, tapeY + 10); c.lineTo(cx + tapeW / 2, tapeY + 10)
      c.stroke()
      const cardinals = {0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW'}
      c.fillStyle = hudGreen
      c.font = 'bold 12px Bar, sans-serif'
      c.textAlign = 'center'
      for (let d = -60; d <= 60; d += 15) {
        const hdg = (Math.round(att.heading / 15) * 15 + d + 360) % 360
        let diff = hdg - att.heading
        if (diff > 180) diff -= 360
        if (diff < -180) diff += 360
        const tx = cx + diff * (tapeW / 120)
        if (tx < cx - tapeW / 2 + 10 || tx > cx + tapeW / 2 - 10) continue
        c.fillText(cardinals[hdg] ?? String(hdg).padStart(3, '0'), tx, tapeY + 3)
      }

      // 3) Target Boxes, Lead Pipper, and Off-Screen Bandit Arrows!
      for (const e of sim.enemies) {
        const dist = Math.round(v3Dist(sim.player.pos, e.pos))
        const locked = e.id === sim.primaryTargetId
        const s = project(e.pos)
        const onScreen = s.inFront && s.x > 28 && s.x < W - 28 && s.y > 28 && s.y < H - 28
        if (onScreen) {
          const box = e.isBoss ? 34 : 20
          c.strokeStyle = locked ? '#ff3a52' : hudGreen
          c.lineWidth = locked ? 2.5 : 1.6
          c.strokeRect(s.x - box, s.y - box, box * 2, box * 2)
          c.fillStyle = locked ? '#ffec4d' : hudGreen
          c.font = 'bold 11px Bar, sans-serif'
          c.textAlign = 'center'
          c.fillText((e.isBoss ? 'FORTRESS ' : 'ACE ') + dist + 'M', s.x, s.y - box - 6)
          if (locked) {
            c.fillText('LOCK · SHIFT', s.x, s.y + box + 14)
            // Target Lead Pipper!
            const leadPos = v3AddScaled(e.pos, e.vel || {x: 0, y: 0, z: 0}, dist / 460)
            const lp = project(leadPos)
            if (lp.inFront) {
              c.strokeStyle = '#ffec4d'
              c.lineWidth = 1.6
              c.beginPath()
              c.arc(lp.x, lp.y, 7, 0, Math.PI * 2)
              c.stroke()
            }
          }
        } else {
          // Edge-of-screen directional arrow so you NEVER lose a bandit in 360° 3D!
          let dx = s.x - cx, dy = s.y - cy
          if (!s.inFront) { dx = -dx; dy = -dy }
          const ang = Math.atan2(dy, dx)
          const rad = Math.min(W, H) * 0.4
          const ax = cx + Math.cos(ang) * rad
          const ay = cy + Math.sin(ang) * rad
          c.save()
          c.translate(ax, ay)
          c.rotate(ang)
          c.fillStyle = e.isBoss ? '#ff3a52' : '#ffec4d'
          c.beginPath()
          c.moveTo(11, 0); c.lineTo(-7, -7); c.lineTo(-4, 0); c.lineTo(-7, 7)
          c.closePath()
          c.fill()
          c.restore()
        }
      }

      // 4) 360° Tactical Mini-Radar (bottom-right above gauges)
      const rRad = Math.min(62, W * 0.085)
      const rx = W - rRad - Math.max(24, W * 0.04)
      const ry = H - rRad - 118
      c.fillStyle = 'rgba(6, 20, 32, 0.72)'
      c.beginPath(); c.arc(rx, ry, rRad, 0, Math.PI * 2); c.fill()
      c.strokeStyle = hudGreen
      c.lineWidth = 1.8
      c.beginPath(); c.arc(rx, ry, rRad, 0, Math.PI * 2); c.stroke()
      c.strokeStyle = 'rgba(104,255,168,0.28)'
      c.lineWidth = 1
      c.beginPath(); c.arc(rx, ry, rRad * 0.5, 0, Math.PI * 2); c.stroke()
      // Forward FOV cone wedge
      c.fillStyle = 'rgba(104,255,168,0.14)'
      c.beginPath()
      c.moveTo(rx, ry)
      c.arc(rx, ry, rRad, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45)
      c.closePath()
      c.fill()
      // Enemy blips rotated relative to player heading!
      const hdgRad = att.heading * Math.PI / 180
      const ch = Math.cos(hdgRad), sh = Math.sin(hdgRad)
      for (const e of sim.enemies) {
        const dx = e.pos.x - sim.player.pos.x
        const dz = e.pos.z - sim.player.pos.z
        // Local right & forward in XZ plane
        const lx = dx * ch + dz * sh
        const lz = -dx * sh + dz * ch
        const bx = rx + clamp(lx / 620, -0.92, 0.92) * rRad
        const by = ry + clamp(lz / 620, -0.92, 0.92) * rRad
        c.fillStyle = e.isBoss ? '#ff3a52' : '#ffec4d'
        c.beginPath()
        c.arc(bx, by, e.isBoss ? 4.8 : 3.2, 0, Math.PI * 2)
        c.fill()
      }
      // Player triangle in center
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.moveTo(rx, ry - 5); c.lineTo(rx - 4, ry + 4); c.lineTo(rx + 4, ry + 4)
      c.closePath()
      c.fill()
      c.restore()
    }

    // Subtle enemy HP bars on damaged tough enemies (bombers/destroyers/bridges)
    for (const e of sim.enemies) {
      if (e.isBoss || e.hp >= e.maxHp || e.maxHp < 60) continue
      const s = project(e.pos)
      if (!s.inFront) continue
      const w = 38
      c.fillStyle = 'rgba(0,0,0,0.6)'
      c.fillRect(s.x - w / 2, s.y - 28, w, 5)
      c.fillStyle = '#ff425c'
      c.fillRect(s.x - w / 2 + 1, s.y - 27, (w - 2) * clamp(e.hp / e.maxHp, 0, 1), 3)
    }
  }

  return {
    draw: drawTacticalHUD,
    clear() { hudCtx.clearRect(0, 0, width, height) },
    resize(ratio, w, h) {
      width = w
      height = h
      canvas.width = Math.floor(w * ratio)
      canvas.height = Math.floor(h * ratio)
      hudCtx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
  }
}
