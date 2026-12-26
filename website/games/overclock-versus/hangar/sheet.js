// The unfolded paint sheet of a mech, and which part each patch belongs to.
export class Sheet {
  constructor(canvas) { this.canvas = canvas; this.pen = canvas.getContext('2d') }

  use(canvas) { this.canvas = canvas; this.pen = canvas.getContext('2d'); this.state = '' }

  load(url, parts) {
    this.parts = parts
    this.state = ''
    this.lines = null
    this.image = new Image()
    this.image.onload = () => { this.state = '' }
    this.image.src = url
  }

  /** `paint` 0 to 1 fades from the bare outlines to the finished sheet. */
  draw(paint, part) {
    const {canvas: c, pen: g} = this, size = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)), state = [size, paint.toFixed(2), part, this.image?.complete].join()
    if (!size || state === this.state || !this.image?.complete || !this.image.naturalWidth) return
    this.state = state
    if (c.width !== size) { c.width = c.height = size; this.lines = null }
    g.fillStyle = '#0a1226'
    g.fillRect(0, 0, size, size)
    if (paint < 1) {
      g.globalAlpha = .8
      g.strokeStyle = '#6f93d6'
      g.lineWidth = .5
      g.stroke(this.lines ||= this.path(this.parts, size))
    }
    g.globalAlpha = paint * (part >= 0 ? .4 : 1)
    if (paint > 0) for (let i = 0; i < 3; i++) g.drawImage(this.image, 0, 0, size, size)      // Lamps are half clear on the sheet
    g.globalAlpha = 1
    if (part < 0) return
    const shape = this.path([this.parts[part]], size)
    g.save(); g.clip(shape); for (let i = 0; i < 3; i++) g.drawImage(this.image, 0, 0, size, size); g.restore()
    g.strokeStyle = g.fillStyle = '#ffd45c'
    g.lineWidth = Math.max(1.2, size / 420)
    g.globalAlpha = .5; g.fill(shape)
    g.globalAlpha = 1; g.stroke(shape)
  }

  path(parts, size) {
    const p = new Path2D()
    for (const {uv} of parts) for (let i = 0; i < uv.length; i += 6) { p.moveTo(uv[i] * size, uv[i + 1] * size); p.lineTo(uv[i + 2] * size, uv[i + 3] * size); p.lineTo(uv[i + 4] * size, uv[i + 5] * size); p.closePath() }
    return p
  }

  /** Part under a point of the sheet, both 0 to 1, or -1. */
  find(x, y) {
    for (const {uv, number} of this.parts) for (let i = 0; i < uv.length; i += 6) {
      const ax = uv[i] - x, ay = uv[i + 1] - y, bx = uv[i + 2] - x, by = uv[i + 3] - y, cx = uv[i + 4] - x, cy = uv[i + 5] - y
      const p = ax * by - ay * bx, q = bx * cy - by * cx, r = cx * ay - cy * ax
      if (p >= 0 && q >= 0 && r >= 0 || p <= 0 && q <= 0 && r <= 0) return number
    }
    return -1
  }
}
