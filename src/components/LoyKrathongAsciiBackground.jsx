import { useEffect, useRef } from 'react'

const LANTERN = [
  '   .----.   ',
  '  /::::::\\  ',
  '  |:||||:|  ',
  '  |:||||:|  ',
  '  |:||||:|  ',
  '  \\::::::/  ',
  '   \\====/   ',
  '     )(     ',
]

const KRATHONG = [
  '                         .                         ',
  '                        :*:                        ',
  '                        (*)                        ',
  '                         |                         ',
  '                .       |||       .                ',
  '                :       |||       :                ',
  '                |       |||       |                ',
  '                |       |||       |                ',
  '             .  |   .   |||   .   |  .             ',
  '           .oOo.| .oOo. ||| .oOo. |.oOo.           ',
  '         .oO@@Oo.oO@@@Oo|||oO@@@Oo.oO@@Oo.         ',
  '        oO@@00@@OO@@00@@OOO@@00@@OO@@00@@Oo        ',
  '      .oOO00oo00OO00oo00OOO00oo00OO00oo00OOo.      ',
  '    .oO00oo00oo00oo00oo00ooo00oo00oo00oo00oo0Oo.    ',
  '   oO@@ooOO@@ooOO@@ooOO@@OOO@@ooOO@@ooOO@@oo@@Oo   ',
  '  oO00oo00oo00oo00oo00oo00ooo00oo00oo00oo00oo00Oo  ',
  ' .oOOOOooOOOOooOOOOooOOOOoooOOOOooOOOOooOOOOooOOOo. ',
  'vVoO00oo00oo00oo00oo00oo00ooo00oo00oo00oo00oo00OoVv',
  'vVVooOOooOOooOOooOOooOOooOOOooOOooOOooOOooOOooOVVv',
  ' vVVvvOOooOOooOOooOOooOOooOOOooOOooOOooOOooOOvvVVv ',
  '  vVVVvvVvvVvvVvvVvvVvvVvvVvvVvvVvvVvvVvvVVVVv  ',
  '   vVVV||vVVV||vVVV||vVVV||vVVV||vVVV||vVVVVv   ',
  '    vVVV||vVVV||vVVV||vVVV||vVVV||vVVV||VVVv    ',
  '     vVVV||vVVV||vVVV||vVVV||vVVV||vVVV||VVv     ',
  '       vVVVvvVVVvvVVVvvVVVvvVVVvvVVVvvVVVv       ',
  '         vVVVvvVVVvvVVVvvVVVvvVVVvvVVVvv         ',
  '            vvVVVVvvvvVVVVvvvvVVVVvv             ',
  '                vvVVVVVVVVVVVVvv                 ',
]

const KRATHONG_COLORS = [
  '#fff9da', '#fff4b8', '#ffed9b', '#fff0b5',
  '#ffd576', '#ffd576', '#ffc969', '#ffc969',
  '#f7dc76', '#fff2b3', '#fff7d4', '#fff1bd',
  '#ffe28c', '#ffd875', '#ffc6d5', '#ffd6dc',
  '#fff0aa', '#eada70', '#d4ce63', '#c2c968',
  '#a5b951', '#92ab48', '#88a044', '#7e963d',
  '#718b39', '#667d32', '#566f30', '#49632c',
]

const GOLD_TEMPLE = String.raw`
                            +
                            |
                           :|:
                           /|\
                          /:*:\
                          \===/
                         /::|::\
                         \===== /
                        /::***::\
                       /====|====\
                       \:::oOo:::/
                      /:::::|:::::\
             .       /::::::|::::::\       .
             |      /::o::o:*:o::o::\      |
            /^\    /=================\    /^\
         ^ /:::\__/:::::::::::::::::::\__/:::\ ^
         \=====================================/
          \:::::::\:::::::/^\:::::::/:::::::/
        ^  \:::::::\:::::/oOo\:::::/:::::::/  ^
        \=====================================/
         \::o::o::o::o::/::*::\::o::o::o::o::/
      ^   \___________/=======\___________/   ^
      \=======================================/
       ||:|| .--. ||:|| .---. ||:|| .--. ||:||
       ||:|| |**| ||:|| |***| ||:|| |**| ||:||
       ||:|| |**| ||:|| |***| ||:|| |**| ||:||
       ||:|| |**| ||:|| |***| ||:|| |**| ||:||
       ||:|| |__| ||:|| |___| ||:|| |__| ||:||
      [=======================================]
     [==o==o==o==o==o==o==o==o==o==o==o==o==o==]
    [===========================================]
   ~~~=========================================~~~`.trim().split('\n')

// The scene is text drawn on a canvas, so it needs no images or WebGL.
export default function LoyKrathongAsciiBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const backdrop = document.createElement('canvas')
    const sky = backdrop.getContext('2d')
    if (!sky) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let horizon = 0
    let frame = 0
    let previous = null
    let elapsed = 0
    let nextFirework = 0.6
    let fireworks = []
    let resizeFrame = 0

    const templeLayout = () => {
      const templeWidth = Math.min(width * (width < 768 ? .42 : .17), 250)
      const columns = Math.max(...GOLD_TEMPLE.map((line) => line.trim().length))
      const size = templeWidth / (columns * .61)
      return { x: width * (width < 768 ? .8 : .905), size, templeWidth, lineHeight: size * 1.05 }
    }

    // Stable scatter keeps the artwork from changing when the viewport resizes.
    const noise = (seed) => {
      const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
      return value - Math.floor(value)
    }

    // Cache soft light textures instead of blurring each animated character.
    const lightTextures = new Map()
    const drawGlow = (x, y, radius, color, intensity, verticalRadius = radius) => {
      if (!lightTextures.has(color)) {
        const texture = document.createElement('canvas')
        texture.width = texture.height = 128
        const light = texture.getContext('2d')
        if (!light) return
        const gradient = light.createRadialGradient(64, 64, 0, 64, 64, 64)
        gradient.addColorStop(0, `${color}aa`)
        gradient.addColorStop(.15, `${color}66`)
        gradient.addColorStop(.45, `${color}22`)
        gradient.addColorStop(1, `${color}00`)
        light.fillStyle = gradient
        light.fillRect(0, 0, 128, 128)
        lightTextures.set(color, texture)
      }
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.globalAlpha = Math.min(1, Math.max(0, intensity))
      ctx.drawImage(lightTextures.get(color), x - radius, y - verticalRadius, radius * 2, verticalRadius * 2)
      ctx.restore()
    }

    const drawSprite = (lines, x, y, size, colors, alpha = 1) => {
      ctx.globalAlpha = alpha
      ctx.font = `${size}px monospace`
      lines.forEach((line, row) => {
        ctx.fillStyle = colors[Math.min(colors.length - 1, Math.floor(row / lines.length * colors.length))]
        ctx.fillText(line, x - lines[0].length * size * .3, y + row * size)
      })
      ctx.globalAlpha = 1
    }

    // Bake the dense flower and leaf characters with their own colored bloom.
    const krathongTextures = new Map()
    const drawKrathong = (x, y, size, pulse) => {
      if (!krathongTextures.has(size)) {
        const texture = document.createElement('canvas')
        const padding = size * 4
        const lineHeight = size * .82
        const spriteWidth = Math.max(...KRATHONG.map((line) => line.length)) * size * .61
        texture.width = Math.ceil(spriteWidth + padding * 2)
        texture.height = Math.ceil(KRATHONG.length * lineHeight + padding * 2)
        const art = texture.getContext('2d')
        if (!art) return
        art.font = `${size}px monospace`
        art.textAlign = 'center'
        art.textBaseline = 'top'
        KRATHONG.forEach((line, row) => {
          art.fillStyle = KRATHONG_COLORS[row]
          art.shadowColor = KRATHONG_COLORS[row]
          art.shadowBlur = size * .9
          art.fillText(line.trim(), texture.width / 2, padding + row * lineHeight)
        })
        krathongTextures.set(size, { texture, padding, lineHeight, spriteWidth })
      }

      const { texture, padding, lineHeight, spriteWidth } = krathongTextures.get(size)
      const flowersY = y + lineHeight * 14
      const waterY = y + lineHeight * 27
      drawGlow(x, flowersY, spriteWidth * .95, '#d9d75a', .65 * pulse, size * 15)
      drawGlow(x, flowersY, spriteWidth * .63, '#ffcf70', .8 * pulse, size * 10)
      drawGlow(x, flowersY, spriteWidth * .4, '#ffe4b0', .65 * pulse, size * 5)
      drawGlow(x, y + lineHeight * 2, size * 9, '#ffe7a0', pulse, size * 12)
      drawGlow(x, waterY + size * 4, spriteWidth * .75, '#dfcf68', .55 * pulse, size * 7)
      ctx.drawImage(texture, x - texture.width / 2, y - padding)

      // Broken golden reflections follow the floating bowl on the river.
      ctx.save()
      ctx.font = `${Math.max(5, size * .7)}px monospace`
      ctx.textAlign = 'center'
      for (let row = 0; row < 8; row++) {
        ctx.globalAlpha = (1 - row / 8) * .45 * pulse
        ctx.fillStyle = row % 2 === 0 ? '#e5da86' : '#b4ba62'
        const ripple = Math.sin(elapsed * .7 + row * 1.8) * size * 2
        ctx.fillText('~ - -- == ~ -- - ~', x + ripple, waterY + size * (2 + row * 1.1))
      }
      ctx.restore()
    }

    const paintSky = () => {
      const gradient = sky.createLinearGradient(0, 0, 0, height)
      gradient.addColorStop(0, '#070b21')
      gradient.addColorStop(.46, '#17102d')
      gradient.addColorStop(.56, '#302038')
      gradient.addColorStop(.6, '#061d2c')
      gradient.addColorStop(1, '#030b18')
      sky.fillStyle = gradient
      sky.fillRect(0, 0, width, height)

      sky.font = '10px monospace'
      sky.shadowBlur = 7
      for (let i = 0; i < width * height / 3500; i++) {
        sky.globalAlpha = .2 + noise(i + 20) * .5
        sky.fillStyle = i % 4 === 0 ? '#f4a9e0' : '#9fbdde'
        sky.shadowColor = sky.fillStyle
        sky.fillText(i % 7 === 0 ? '+' : '.', noise(i) * width, noise(i + 4) * horizon)
      }
      sky.globalAlpha = 1
      sky.shadowBlur = 0

      const moonX = width * (width < 768 ? .14 : .265)
      const moonY = height * .22
      const radius = Math.max(36, Math.min(width * .075, height * .105))
      const glow = sky.createRadialGradient(moonX, moonY, radius * .4, moonX, moonY, radius * 2)
      glow.addColorStop(0, '#ffe1b54d')
      glow.addColorStop(.5, '#ffe1b51c')
      glow.addColorStop(1, '#ffe1b500')
      sky.fillStyle = glow
      sky.fillRect(moonX - radius * 2, moonY - radius * 2, radius * 4, radius * 4)
      sky.font = '9px monospace'
      sky.shadowColor = '#ffe1b5'
      sky.shadowBlur = 6
      for (let y = -radius; y <= radius; y += 8) {
        for (let x = -radius; x <= radius; x += 5.4) {
          if (x * x + y * y > radius * radius) continue
          sky.fillStyle = noise(x * .3 + y) > .28 ? '#f4d6b6' : '#a68caa'
          sky.fillText('o@%:.'[Math.floor(noise(x + y * 8) * 5)], moonX + x, moonY + y)
        }
      }

      // Temple roofs and a distant riverside, built entirely from characters.
      sky.font = '9px monospace'
      sky.shadowColor = '#ef91be'
      sky.shadowBlur = 7
      for (let i = 0; i < Math.ceil(width / 14); i++) {
        const levels = 2 + Math.floor(noise(i + 300) * 7)
        sky.fillStyle = i % 3 === 0 ? '#c46f9066' : '#78577c88'
        for (let j = 0; j < levels; j++) sky.fillText(j === levels - 1 ? '/\\' : '|:', i * 14, horizon - j * 8)
      }
      for (const position of [.08, .89, .96]) {
        const roofX = width * position
        const rows = position === .89 ? 15 : 9
        sky.fillStyle = '#d391b177'
        for (let row = 0; row < rows; row++) {
          const line = row < 3 ? ['+', '|', '/\\'][row] : '/' + ':'.repeat((row - 2) * 2) + '\\'
          sky.fillText(line, roofX - line.length * 2.7, horizon - (rows - row) * 7)
        }
      }
      sky.fillStyle = '#e2a5ab88'
      sky.fillText('~'.repeat(Math.ceil(width / 5.4)), 0, horizon + 7)
      sky.shadowBlur = 0

      // The illuminated temple sits above the river, clear of the main panel.
      const temple = templeLayout()
      const templeTop = horizon - (GOLD_TEMPLE.length - 1) * temple.lineHeight
      const templeGlow = sky.createRadialGradient(temple.x, horizon - temple.templeWidth * .35, 0, temple.x, horizon - temple.templeWidth * .35, temple.templeWidth * .8)
      templeGlow.addColorStop(0, '#ffc85b22')
      templeGlow.addColorStop(1, '#ffc85b00')
      sky.fillStyle = templeGlow
      sky.fillRect(temple.x - temple.templeWidth, templeTop - 40, temple.templeWidth * 2, horizon - templeTop + 80)
      sky.save()
      sky.font = `${temple.size}px monospace`
      sky.textAlign = 'center'
      sky.shadowColor = '#ffc85b'
      sky.shadowBlur = temple.size * 1.2
      GOLD_TEMPLE.forEach((line, row) => {
        sky.fillStyle = row < 12 ? '#ffe6a0' : row < 23 ? '#edbd60' : '#f9d688'
        sky.fillText(line.trim(), temple.x, templeTop + row * temple.lineHeight)
      })
      // Warm windows provide small, bright points within the gold facade.
      sky.fillStyle = '#fff3c6'
      sky.shadowBlur = temple.size * 2
      for (const offset of [-.24, 0, .24]) {
        sky.fillText('*', temple.x + temple.templeWidth * offset, horizon - temple.lineHeight * 6)
      }
      sky.restore()
    }

    const drawWater = (time) => {
      const size = width < 600 ? 8 : 9
      const cell = size * .61
      const moonX = width * (width < 768 ? .14 : .265)
      drawGlow(moonX, horizon + (height - horizon) * .55, width * .09, '#e5c5a2', .24, (height - horizon) * .7)
      drawGlow(width * .78, horizon + (height - horizon) * .5, width * .3, '#3399af', .12, (height - horizon) * .6)
      const temple = templeLayout()
      drawGlow(temple.x, horizon + height * .08, temple.templeWidth * .65, '#eabd62', .38, height * .13)
      ctx.font = `${size}px monospace`
      for (let row = 0; row < Math.ceil((height - horizon) / 11); row++) {
        const y = horizon + 21 + row * 11
        const depth = (y - horizon) / (height - horizon)
        for (let column = 0; column < Math.ceil(width / cell); column++) {
          const wave = Math.sin(column * .43 + row * 2.4 + time * .75)
          if (wave + noise(row * 173 + column) < .65) continue
          const x = column * cell
          const reflection = Math.abs(x - moonX + Math.sin(row + time) * 13) < 14 + depth * width * .08
          ctx.fillStyle = reflection ? '#e5c5a2' : ['#22637d', '#3399af', '#416c91', '#89738f'][column % 4]
          ctx.globalAlpha = (reflection ? .42 : .24) + Math.max(0, wave) * .28
          ctx.fillText('~-=.:+'[(column + row) % 6], x, y)
        }
      }
      ctx.globalAlpha = 1

      // Fragment the temple's reflection into moving gold ASCII ripples.
      ctx.save()
      ctx.textAlign = 'center'
      for (let row = 0; row < 18; row++) {
        const shimmer = .65 + Math.sin(time * 1.2 + row * 1.7) * .25
        const drift = Math.sin(time * .6 + row * 1.3) * (3 + row * .5)
        const spread = Math.max(3, Math.floor((1 - row / 24) * temple.templeWidth / (size * 1.5)))
        ctx.globalAlpha = (1 - row / 19) * shimmer * .5
        ctx.fillStyle = row % 3 === 0 ? '#ffe3a1' : '#bd914c'
        ctx.fillText('~=:.-'.repeat(Math.ceil(spread / 5)).slice(0, spread), temple.x + drift, horizon + 15 + row * 9)
      }
      ctx.restore()
    }

    const drawFireworks = (time) => {
      if (!motion.matches && time >= nextFirework) {
        const index = Math.floor(time * 10)
        fireworks.push({
          born: time,
          x: width * (.12 + noise(index) * .8),
          y: height * (.12 + noise(index + 50) * .25),
          color: ['#f6a4df', '#83dfef', '#ffd48a', '#b8a4ff'][index % 4],
          radius: Math.min(width * .17, 105) * (.65 + noise(index + 4) * .35),
        })
        nextFirework = time + 1.65 + noise(index + 2) * 1.2
      }
      const bursts = motion.matches ? [
        { born: -1, x: width * .78, y: height * .19, color: '#f6a4df', radius: 65 },
      ] : fireworks

      ctx.font = '11px monospace'
      bursts.forEach((burst) => {
        const age = time - burst.born
        ctx.fillStyle = burst.color
        if (age < .55) {
          const rocketY = horizon - (horizon - burst.y) * age / .55
          drawGlow(burst.x, rocketY, 20, burst.color, .9)
          for (let j = 0; j < 6; j++) {
            ctx.globalAlpha = (1 - j / 6) * .8
            ctx.fillText(j === 0 ? '*' : ':', burst.x, rocketY + j * 8)
          }
          return
        }
        const progress = (age - .55) / 2.5
        if (progress > 1) return
        const expansion = 1 - (1 - progress) ** 3
        drawGlow(burst.x, burst.y, Math.max(1, burst.radius * expansion * 1.4), burst.color, (1 - progress) * .22)
        for (let ray = 0; ray < 28; ray++) {
          const angle = ray / 28 * Math.PI * 2
          for (let trail = 0; trail < 3; trail++) {
            const distance = burst.radius * Math.max(0, expansion - trail * .045)
            const x = burst.x + Math.cos(angle) * distance
            const y = burst.y + Math.sin(angle) * distance + progress * progress * 32
            if (trail === 0) drawGlow(x, y, 12, burst.color, (1 - progress) * .95)
            ctx.globalAlpha = Math.max(0, (1 - progress) * (1 - trail * .27)) * .9
            ctx.fillText(trail === 0 ? '+' : '.', x, y)
          }
        }
      })
      fireworks = fireworks.filter((burst) => time - burst.born < 3.1)
      ctx.globalAlpha = 1
    }

    const draw = () => {
      ctx.drawImage(backdrop, 0, 0, width, height)
      drawWater(elapsed)
      for (let i = 0; i < 12; i++) {
        const range = height * .58
        const y = ((noise(i + 100) * range - elapsed * (3 + i % 3)) % range + range) % range - 65
        const x = width * (.04 + noise(i + 120) * .93) + Math.sin(elapsed * .25 + i) * 7
        const size = 4 + noise(i + 130) * 5
        const warmth = .75 + Math.sin(elapsed * 2 + i) * .12
        drawGlow(x, y + size * 3, size * 7, '#ffb76b', warmth)
        drawSprite(LANTERN, x, y, size, ['#bd7889', '#f1ad77', '#ffd79c'], .35 + size / 20)
      }
      for (const [i, x, y, size] of [
        [0, width < 768 ? .16 : .265, .68, .85], [1, .88, .69, 1.15], [2, .42, .61, .5], [3, .68, .88, .65],
      ]) {
        const fontSize = Math.min(8, width / 95) * size
        const boatX = width * x + Math.sin(elapsed * .18 + i) * 10
        const boatY = height * y + Math.sin(elapsed * .7 + i) * 2
        drawKrathong(boatX, boatY, fontSize, .92 + Math.sin(elapsed * 2.3 + i) * .08)
      }
      drawFireworks(elapsed)
    }

    const animate = (now) => {
      frame = requestAnimationFrame(animate)
      if (previous !== null && now - previous < 1000 / 24) return
      if (previous !== null) elapsed += Math.min((now - previous) / 1000, .1)
      previous = now
      draw()
    }

    const syncAnimation = () => {
      cancelAnimationFrame(frame)
      previous = null
      if (motion.matches) {
        elapsed = 0
        fireworks = []
        nextFirework = .6
      }
      draw()
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(animate)
    }

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      horizon = height * .56
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      backdrop.width = width
      backdrop.height = height
      paintSky()
      draw()
    }
    const onResize = () => {
      cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(resize)
    }

    resize()
    syncAnimation()
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', syncAnimation)
    motion.addEventListener('change', syncAnimation)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(resizeFrame)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', syncAnimation)
      motion.removeEventListener('change', syncAnimation)
    }
  }, [])

  return (
    <div className="ascii-festival-background" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
