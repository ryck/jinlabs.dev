import { useHotkey } from "@tanstack/react-hotkeys"
import { useEffect, useRef, type RefObject } from "react"

import {
  bubbleAt,
  burstBubbles,
  MAX_BUBBLES,
  packBubbles,
  packShines,
  popAt,
  seedBubbles,
  stepBubbles,
  type Bubble,
} from "@/lib/bubbles"
import {
  announceParty,
  KONAMI,
  KONAMI_SWIPES,
  PARTY_FOR,
  partyEnvelope,
} from "@/lib/konami"
import { useSwipeSequence } from "@/lib/swipes"
import { publishTilt } from "@/lib/tilt"

/**
 * The page as a flask: a faint amber liquid in the bottom of the main area,
 * drawn smooth: a wash that deepens with depth, a slow shimmer through it, a
 * fine line at the surface and the odd bubble, some of which break through
 * and float up behind the header and off the page. It rises just after the mark's own
 * liquid, and stops at the footer, which is the flask's base.
 *
 * It behaves like liquid in a vessel:
 * - With a motion sensor (phones, tablets), the surface stays level with the
 *   ground as the device tilts side to side, surges up and back as it tips
 *   towards or away from you, and sloshes, fizzes and lags behind a jolt
 *   when it is shaken.
 * - Without one, the pointer stands in: the surface leans gently towards it,
 *   and moving it stirs the liquid.
 * The tilt runs through a spring, so the surface overshoots and settles.
 * Tap or click a bubble and it pops. Type the Konami code (or swipe its
 * arrows) and it throws a party: it surges up the page, sloshes, fizzes
 * and runs every colour, then drains back (lib/konami).
 *
 * One WebGL quad, at the device's pixel density up to SCALE, so the surface
 * line stays crisp without shading every pixel of a 3× screen. Without WebGL
 * the page keeps its plain background; under reduced motion the liquid is
 * drawn once, settled.
 */

/** Highest pixel density rendered: the wash is soft, only the line is fine. */
const SCALE = 1.5
/** The density under automation (the browser tests): CI's runners have no
 * GPU and shade every pixel in software, at a couple of frames a second at
 * full size, too slow for the page to keep up with typed keys or swipes. A
 * quarter of the pixels each way keeps it running; the tests check what
 * the liquid does, not how it looks. */
const TEST_SCALE = 0.25
/** Where the surface settles, as a fraction of the main area's height, when
 * there is no element to settle under. */
const LEVEL = 0.24
/** How far below that element the surface settles, in CSS pixels: clear of
 * its edge even at the top of a swell. */
const CLEARANCE = 22
/** The rise: when it starts (s after navigation, just after the mark's
 * liquid) and how long it takes. */
const RISE_AT = 1.2
const RISE_FOR = 2
/** Amber, as in the palette (#d08700). */
const AMBER = [208 / 255, 135 / 255, 0]
/** How strong the liquid gets at its deepest, per theme. Kept faint: it is a
 * backdrop. */
const ALPHA = { dark: 0.34, light: 0.55 }
/** Steepest the surface may lean, as a slope (rise over run). */
const MAX_TILT = 0.35
/** How far tipping towards or away from you moves the level, as a fraction
 * of the main area's height. Up only a little: it stays under the button. */
const LIFT = { up: 0.02, down: 0.08 }
/** How far past a bubble's edge a click (mouse) or tap (finger) still hits
 * it, in CSS pixels: bubbles are small and fingers are not. */
const REACH = { mouse: 4, touch: 14 }
/** How high the Konami surge reaches, as a fraction of the main area. */
const PARTY_LEVEL = 0.78
/** How strongly a slosh sweeps the bubbles sideways. */
const CARRY = 0.15
/** How far the pointer leans the surface, at the edge of the page. */
const POINTER_TILT = 0.035

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAGMENT = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_level;
uniform float u_tilt;
uniform float u_slosh;
uniform vec2 u_mouse;
uniform float u_stir;
uniform float u_shake;
// Each bubble: x, y, radius, and how far through popping (0 when whole);
// an empty slot has radius 0
uniform vec4 u_bubbles[${MAX_BUBBLES}];
// Each bubble's shine: the angle its arc is centred on, and its length
uniform vec2 u_shines[${MAX_BUBBLES}];
uniform vec3 u_color;
uniform float u_alpha;
// The Konami party, 0 to 1: how far the amber gives way to a rainbow
uniform float u_party;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  // Height-normalised: y runs 0 (bottom) to 1 (top), x keeps the aspect
  vec2 uv = px / u_res.y;
  float mid = 0.5 * u_res.x / u_res.y;
  vec2 m = u_mouse / u_res.y;
  float t = u_time;

  // The surface: level, leaning about the middle (so the volume holds), two
  // slow swells that grow when it sloshes, and ripples from the pointer
  float swell = 1.0 + 3.0 * u_slosh + 4.0 * u_shake;
  float surf = u_level
    + u_tilt * (uv.x - mid)
    + swell * (0.006 * sin(uv.x * 5.0 + t * 0.7) + 0.004 * sin(uv.x * 11.0 - t * 1.1));
  float dx = abs(uv.x - m.x);
  surf += u_stir * 0.012 * exp(-dx * 6.0) * sin(dx * 45.0 - t * 7.0);
  // A shake ruffles the whole surface, in two crossing chops
  surf += u_shake * (0.01 * sin(uv.x * 31.0 - t * 9.0) + 0.006 * sin(uv.x * 53.0 + t * 12.0));

  // One pixel, in these units: the width every edge is smoothed over
  float aa = 1.0 / u_res.y;
  float below = surf - uv.y;
  if (u_level <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // The liquid, only below the surface: above it there are only the bubbles
  // that broke through, so the noise (the costly part) is skipped there
  float d = 0.0;
  float depth = 0.0;
  if (below >= -2.0 * aa) {
    // The body: domain-warped noise drifting slowly, swirled around the
    // pointer
    vec2 q = uv * 2.4 + vec2(t * 0.025, -t * 0.04);
    vec2 off = uv - m;
    q += vec2(-off.y, off.x) * u_stir * exp(-dot(off, off) * 30.0) * 4.0;
    float n = fbm(q + 1.5 * fbm(q + vec2(t * 0.06, t * 0.035)));

    // A wash, faint at the top and deeper below, with the noise as a
    // shimmer, and a fine line along the surface
    float inside = smoothstep(-aa, aa, below);
    depth = clamp(below / max(u_level, 0.05), 0.0, 1.0);
    d = inside * (0.25 + 0.55 * depth + 0.35 * (n - 0.45));
    d += 0.9 * (1.0 - smoothstep(0.0, 2.0 * aa, abs(below - aa)));
  }

  // The bubbles' shine, kept apart from the liquid: it has its own colours
  vec3 glint = vec3(0.0);
  float glintA = 0.0;
  for (int i = 0; i < ${MAX_BUBBLES}; i++) {
    vec4 b = u_bubbles[i];
    if (b.z <= 0.0) continue;
    float dist = distance(uv, b.xy);
    if (dist > b.z * 4.0) continue;
    if (b.w <= 0.0) {
      // Whole: empty inside, with a clear rim. The liquid is faint enough
      // that the gap reads as a bubble, and the rim keeps it from a hole.
      // Out of the liquid, only the rim and the shine are left: a soap
      // bubble
      d *= mix(0.1, 1.0, smoothstep(b.z - aa, b.z + aa, dist));
      d += 0.8 * (1.0 - smoothstep(0.0, 1.5 * aa, abs(dist - b.z)));
      // The shine: an arc just inside the rim, where the light catches it,
      // tapering at both ends, and iridescent like a soap film: the colours
      // run along it and drift with time
      vec2 s = u_shines[i];
      vec2 o = uv - b.xy;
      float off = mod(atan(o.y, o.x) - s.x + 3.14159, 6.28318) - 3.14159;
      float along = 1.0 - smoothstep(0.2 * s.y, 0.5 * s.y, abs(off));
      float ring = 1.0 - smoothstep(0.4 * aa, 2.0 * aa, abs(dist - 0.64 * b.z));
      float hue = off / s.y + t * 0.15 + s.x;
      vec3 film = 0.55 + 0.45 * cos(6.28318 * (hue + vec3(0.0, 0.33, 0.67)));
      float g = along * ring;
      glint += film * g;
      glintA = max(glintA, g);
    } else {
      // Popping: the ring swells and fades as the liquid closes in, and
      // six droplets fly out
      float fade = 1.0 - b.w;
      float rr = b.z * (1.0 + 0.8 * b.w);
      d *= mix(mix(0.1, 1.0, b.w), 1.0, smoothstep(rr - aa, rr + aa, dist));
      d += 0.8 * fade * (1.0 - smoothstep(0.0, 1.5 * aa, abs(dist - rr)));
      vec2 o = uv - b.xy;
      float spoke = floor((atan(o.y, o.x) - 0.3) / 1.0472 + 0.5) * 1.0472 + 0.3;
      vec2 drop = b.xy + vec2(cos(spoke), sin(spoke)) * b.z * (1.2 + 1.8 * b.w);
      float dr = (1.0 + fade) * aa;
      d += 0.9 * fade * (1.0 - smoothstep(dr - aa, dr + aa, distance(uv, drop)));
    }
  }

  // The party: bands of every colour, sweeping across and down the liquid
  vec3 rainbow = 0.5 + 0.5 * cos(6.2832 * (uv.x * 0.4 - t * 0.3 + depth * 0.5 + vec3(0.0, 0.33, 0.67)));
  vec3 color = mix(u_color, rainbow, u_party);
  float a = clamp(d, 0.0, 1.0) * u_alpha * (1.0 + 0.5 * u_party);
  // The shine over it, stronger than the faint liquid so its colours show
  float ga = clamp(glintA * u_alpha * 2.2, 0.0, 1.0);
  vec3 rgb = mix(color * a, glint / max(glintA, 0.001) * ga, ga);
  gl_FragColor = vec4(rgb, a + ga * (1.0 - a));
}
`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader))
    return null
  }
  return shader
}

/** easeOutBack: the liquid overshoots a touch and settles, like the mark's. */
const settle = (x: number) => {
  const c = 1.2
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v))

/**
 * The device's left-right tilt in degrees, whichever way up the screen is:
 * `gamma` in portrait, `beta` in landscape, signed so that tipping the
 * screen's right edge down is positive.
 */
/** The device's tip towards (+) or away from (-) you, in degrees, for the
 * way up the screen is. Upright is about 90, lying flat 0. */
function forwards(e: DeviceOrientationEvent) {
  const angle = window.screen.orientation?.angle ?? 0
  const beta = e.beta ?? 0
  const gamma = e.gamma ?? 0
  if (angle === 90) return -gamma
  if (angle === 270 || angle === -90) return gamma
  if (angle === 180) return -beta
  return beta
}

/** A motion reading (device axes) turned to the screen's axes, as shown. */
function screenAxes(x: number, y: number) {
  const angle = window.screen.orientation?.angle ?? 0
  if (angle === 90) return { x: y, y: -x }
  if (angle === 270 || angle === -90) return { x: -y, y: x }
  if (angle === 180) return { x: -x, y: -y }
  return { x, y }
}

function sideways(e: DeviceOrientationEvent) {
  const angle = window.screen.orientation?.angle ?? 0
  const beta = e.beta ?? 0
  const gamma = e.gamma ?? 0
  if (angle === 90) return beta
  if (angle === 270 || angle === -90) return -beta
  if (angle === 180) return -gamma
  return gamma
}

/** What the liquid shows the browser tests, on `window.liquidProbe`. */
export type LiquidProbe = {
  /** The whole bubbles: centre and radius in CSS pixels, and whether it
   * escapes the liquid. */
  bubbles: () => { x: number; y: number; r: number; free: boolean }[]
  /** How strong the Konami party is, 0 to 1, by the clock rather than the
   * last frame drawn, so a slow (software) renderer doesn't lag it. */
  party: () => number
  /** Frames drawn so far. */
  frames: () => number
}

/** iOS asks before sharing motion; the request must come from a tap. */
type PermissionRequest = { requestPermission?: () => Promise<string> }

export function LiquidBackground({
  below,
}: {
  /** The surface settles just under this element (the email button). */
  below?: RefObject<HTMLElement | null>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  /** Starts the party; set by the effect once the liquid is running. */
  const partyRef = useRef<(() => void) | null>(null)
  // The arrows still scroll the page while it is typed
  useHotkey(KONAMI, () => partyRef.current?.(), {
    timeout: 2000,
    preventDefault: false,
  })
  // On a touch screen, the arrows are swiped
  useSwipeSequence(KONAMI_SWIPES, () => partyRef.current?.())

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: true })
    if (!canvas || !gl) return

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
    const program = gl.createProgram()
    if (!vs || !fs || !program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    // WebGL, not a React hook: the rule goes by the `use` prefix
    // oxlint-disable-next-line react/hooks
    gl.useProgram(program)

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    )
    const pos = gl.getAttribLocation(program, "a_pos")
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)

    const u = (name: string) => gl.getUniformLocation(program, name)
    const uniforms = {
      res: u("u_res"),
      time: u("u_time"),
      level: u("u_level"),
      tilt: u("u_tilt"),
      slosh: u("u_slosh"),
      mouse: u("u_mouse"),
      stir: u("u_stir"),
      shake: u("u_shake"),
      bubbles: u("u_bubbles"),
      shines: u("u_shines"),
      color: u("u_color"),
      alpha: u("u_alpha"),
      party: u("u_party"),
    }
    gl.uniform3fv(uniforms.color, AMBER)

    // Sized to the main area, and reaching up behind the header to the top
    // of the page, so escaped bubbles float on until they leave it
    let scale = 1
    const resize = () => {
      const main = canvas.parentElement
      if (main) {
        const above = main.getBoundingClientRect().top + window.scrollY
        // A canvas does not stretch between top and bottom: give it the
        // main area's height plus what lies above it
        canvas.style.top = `${-Math.round(above)}px`
        canvas.style.height = `calc(100% + ${Math.round(above)}px)`
      }
      scale = navigator.webdriver
        ? TEST_SCALE
        : Math.min(window.devicePixelRatio || 1, SCALE)
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale))
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uniforms.res, canvas.width, canvas.height)
    }
    resize()

    // The settled level: just under `below`, wherever the layout put it
    let level = LEVEL
    const measure = () => {
      const anchor = below?.current
      if (!anchor) return
      const area = canvas.getBoundingClientRect()
      const edge = anchor.getBoundingClientRect().bottom + CLEARANCE
      level = clamp((area.bottom - edge) / area.height, 0.08, 0.8)
    }
    measure()
    const onLayout = () => {
      resize()
      measure()
    }
    window.addEventListener("resize", onLayout)
    // Web fonts can move the button once they load
    void document.fonts?.ready.then(onLayout)

    /*
     * State. `target` is where the surface wants to lean; the spring carries
     * `tilt` there with some overshoot, and `slosh` is how hard it is moving.
     * `stir` builds with pointer movement and fades by itself; `shake` is the
     * same for the whole surface, from the motion sensor.
     * `lift` raises or lowers the level for a moment, on its own spring: it
     * follows how fast the device tips towards or away from you, not where
     * it is, so the liquid surges and then settles back to its level.
     */
    const mouse = { x: -1000, y: -1000 }
    let target = 0
    let tilt = 0
    let velocity = 0
    let slosh = 0
    let stir = 0
    let shake = 0
    let bubbles: Bubble[] = []
    const packed = new Float32Array(MAX_BUBBLES * 4)
    const shines = new Float32Array(MAX_BUBBLES * 2)
    /** The canvas's width in shader units (heights). */
    const across = () => canvas.width / canvas.height
    let lift = 0
    let liftVelocity = 0
    let pitch: number | null = null
    let pitchSlow: number | null = null
    let sensor = false
    /** When the Konami party started, on the page clock (s); and how strong
     * its colour is now. */
    let partyAt = -Infinity
    let party = 0
    let drained = true
    /** The mouse is over the page, and not over a link or button: only then
     * does a bubble under it show a hand. */
    let hovering = false
    let hand = false
    const area = canvas.parentElement

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left) * scale
      const y = (rect.bottom - e.clientY) * scale
      if (mouse.x > -1000) {
        const moved = Math.hypot(x - mouse.x, y - mouse.y)
        stir = Math.min(1, stir + (moved / scale) * 0.004)
      }
      mouse.x = x
      mouse.y = y
      // A tap on a bubble pops it, unless it was meant for a link or button
      const control = (e.target as Element | null)?.closest?.("a, button")
      hovering = e.pointerType === "mouse" && !control
      if (e.type === "pointerdown" && !control) {
        const reach =
          (e.pointerType === "mouse" ? REACH.mouse : REACH.touch) * scale
        const hit = popAt(
          bubbles,
          x / canvas.height,
          y / canvas.height,
          reach / canvas.height
        )
        if (hit) {
          stir = Math.min(1, stir + 0.2)
          navigator.vibrate?.(8)
        }
      }
      // The fallback lean, until a motion sensor speaks up
      if (!sensor) {
        const offset = (e.clientX - rect.left) / rect.width - 0.5
        target = clamp(offset * 2, -1, 1) * POINTER_TILT
      }
    }

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null && e.beta === null) return
      sensor = true
      // Liquid stays level with the ground: tip the screen's right edge down
      // and the liquid runs that way, so the surface rises on the right
      const radians = (sideways(e) * Math.PI) / 180
      target = clamp(Math.tan(radians), -MAX_TILT, MAX_TILT)
      pitch = forwards(e)
      pitchSlow ??= pitch
    }

    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration
      if (!a) return
      const { x, y } = screenAxes(a.x ?? 0, a.y ?? 0)
      const jolt = Math.hypot(x, y, a.z ?? 0)
      if (jolt < 1.2) return
      shake = Math.min(1, shake + jolt * 0.025)
      // The liquid lags behind: jerk the screen right and it piles up on the
      // left; jerk it up and the level dips, then bobs back
      velocity -= clamp(x * 0.004, -0.05, 0.05)
      liftVelocity -= clamp(y * 0.0015, -0.012, 0.012)
    }

    let listening = false
    const listen = () => {
      if (listening) return
      listening = true
      window.addEventListener("deviceorientation", onOrientation)
      window.addEventListener("devicemotion", onMotion)
    }
    // Motion events exist only on secure pages (HTTPS, localhost): on plain
    // HTTP even the constructor is missing, so look it up, never name it
    const Orientation = (
      window as unknown as {
        DeviceOrientationEvent?: PermissionRequest
      }
    ).DeviceOrientationEvent
    const needsPermission = typeof Orientation?.requestPermission === "function"
    // iOS: ask on a tap, the only time it may be asked. On a click, not a
    // pointerdown: Safari counts only the end of a touch as a user gesture,
    // and refuses the request without a prompt otherwise. Keep asking until
    // there is an answer. Called as a method, so it keeps its `this`
    const onFirstTap = () => {
      Orientation?.requestPermission?.()
        .then((answer) => {
          window.removeEventListener("click", onFirstTap)
          if (answer === "granted") listen()
        })
        .catch(() => {})
    }
    // Listen straight away: where no permission is needed (Android) events
    // flow now, and where it is (iOS) they start once the first tap grants it.
    // Chrome also has `requestPermission`, and resolves it without asking.
    listen()
    if (needsPermission) {
      window.addEventListener("click", onFirstTap)
    }

    const draw = (time: number, height: number) => {
      const dark = document.documentElement.classList.contains("dark")
      gl.uniform1f(uniforms.time, time)
      gl.uniform1f(uniforms.level, height)
      gl.uniform1f(uniforms.tilt, tilt)
      gl.uniform1f(uniforms.slosh, slosh)
      gl.uniform2f(uniforms.mouse, mouse.x, mouse.y)
      gl.uniform1f(uniforms.stir, stir)
      gl.uniform1f(uniforms.shake, shake)
      gl.uniform4fv(uniforms.bubbles, packBubbles(bubbles, packed))
      gl.uniform2fv(uniforms.shines, packShines(bubbles, shines))
      gl.uniform1f(uniforms.alpha, dark ? ALPHA.dark : ALPHA.light)
      gl.uniform1f(uniforms.party, party)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const sized = new ResizeObserver(onLayout)
    sized.observe(canvas)

    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (still.matches) {
      // One settled frame, redrawn only when the theme or size changes. The
      // party is only its colour, fading in and out, without the surge
      bubbles = seedBubbles(across(), level)
      const once = () => draw(0, level)
      once()
      let fade = 0
      const fading = (now: number) => {
        party = partyEnvelope(now / 1000 - partyAt)
        once()
        fade = party > 0 ? requestAnimationFrame(fading) : 0
      }
      partyRef.current = () => {
        partyAt = performance.now() / 1000
        announceParty(partyAt)
        if (!fade) fade = requestAnimationFrame(fading)
      }
      const themes = new MutationObserver(once)
      themes.observe(document.documentElement, { attributeFilter: ["class"] })
      const onResize = new ResizeObserver(once)
      onResize.observe(canvas)
      return () => {
        partyRef.current = null
        cancelAnimationFrame(fade)
        themes.disconnect()
        onResize.disconnect()
        sized.disconnect()
        window.removeEventListener("resize", onLayout)
        window.removeEventListener("click", onFirstTap)
        window.removeEventListener("deviceorientation", onOrientation)
        window.removeEventListener("devicemotion", onMotion)
      }
    }

    let frame = 0
    let frames = 0
    let last = 0
    let published = 0
    const loop = (now: number) => {
      frames++
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
      last = now
      // The page clock, so the rise lines up with the mark's CSS animation,
      // which starts at first paint, not at hydration
      const t = now / 1000
      const rise = clamp((t - RISE_AT) / RISE_FOR, 0, 1)

      // A damped spring towards the target lean: it overshoots and settles
      velocity = (velocity + (target - tilt) * 0.012) * 0.93
      tilt += velocity
      // Tell the mark, when it has moved enough to see
      if (Math.abs(tilt - published) > 0.0005) {
        published = tilt
        publishTilt({ slope: tilt, sensor })
      }
      slosh = slosh * 0.95 + Math.min(1, Math.abs(velocity) * 40) * 0.05
      stir *= 0.97
      shake *= 0.965

      // Tipping: the gap between where the device is and where it has been
      // lately. Lying it back (away from you) spreads the liquid up the
      // screen; standing it up drains it back down
      if (pitch !== null && pitchSlow !== null) {
        pitchSlow += (pitch - pitchSlow) * 0.03
        const surge = clamp((pitchSlow - pitch) * 0.0025, -LIFT.down, LIFT.up)
        liftVelocity = (liftVelocity + (surge - lift) * 0.03) * 0.9
      } else {
        liftVelocity = (liftVelocity - lift * 0.03) * 0.9
      }
      lift = clamp(lift + liftVelocity, -LIFT.down, LIFT.up)
      slosh = Math.max(slosh, Math.min(1, Math.abs(liftVelocity) * 60))

      // The party: the level surges up the page and drains back, choppy
      // all the while, with a slosh each way as it turns
      const surge = partyEnvelope(t - partyAt)
      party = surge
      if (surge > 0) {
        shake = Math.max(shake, 0.45 * surge)
        if (drained && t - partyAt > PARTY_FOR * 0.68) {
          drained = false
          velocity -= 0.05
        }
      }
      const boost = surge * Math.max(0, PARTY_LEVEL - level)
      const surface = (level + lift + boost) * settle(rise)
      // Shaken, they fizz: born faster and rising faster. As the party
      // drains, the bubbles left above the surface pop in a cascade
      stepBubbles(bubbles, {
        dt,
        time: t,
        width: across(),
        surface,
        // They rise square to the leaning surface, and a slosh (the lean
        // changing) sweeps them along: per frame, so ×60 for per second
        slope: tilt,
        carry: velocity * 60 * CARRY,
        speedUp: 1 + 8 * shake + 2 * surge,
        rate: 1 + 6 * shake + 12 * surge,
      })
      // The hand: checked every frame, as bubbles rise under a still mouse
      const over =
        hovering &&
        bubbleAt(
          bubbles,
          mouse.x / canvas.height,
          mouse.y / canvas.height,
          (REACH.mouse * scale) / canvas.height
        ) !== null
      if (over !== hand && area) {
        hand = over
        area.style.cursor = over ? "pointer" : ""
      }
      draw(t, surface)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    partyRef.current = () => {
      partyAt = performance.now() / 1000
      announceParty(partyAt)
      drained = true
      velocity += 0.07
      shake = 1
      burstBubbles(bubbles, across(), level)
      navigator.vibrate?.([30, 40, 30])
    }

    // For the browser tests (e2e/), which can't see into the canvas: where
    // the whole bubbles are, in CSS pixels, and how strong the party is.
    // Only in a browser driven by automation
    const probe = window as unknown as { liquidProbe?: LiquidProbe }
    if (navigator.webdriver) {
      probe.liquidProbe = {
        bubbles: () => {
          const box = canvas.getBoundingClientRect()
          return bubbles
            .filter((b) => b.pop === null)
            .map((b) => ({
              x: box.left + b.x * box.height,
              y: box.bottom - b.y * box.height,
              r: b.r * box.height,
              free: b.free,
            }))
        },
        party: () => partyEnvelope(performance.now() / 1000 - partyAt),
        frames: () => frames,
      }
    }

    const onLeave = () => {
      hovering = false
    }
    window.addEventListener("pointermove", onPointer, { passive: true })
    window.addEventListener("pointerdown", onPointer, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(frame)
      partyRef.current = null
      delete probe.liquidProbe
      document.documentElement.removeEventListener("pointerleave", onLeave)
      if (area) area.style.cursor = ""
      sized.disconnect()
      window.removeEventListener("resize", onLayout)
      window.removeEventListener("pointermove", onPointer)
      window.removeEventListener("pointerdown", onPointer)
      window.removeEventListener("click", onFirstTap)
      window.removeEventListener("deviceorientation", onOrientation)
      window.removeEventListener("devicemotion", onMotion)
    }
    // A ref object is stable, so this still runs once
  }, [below])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 size-full"
    />
  )
}
