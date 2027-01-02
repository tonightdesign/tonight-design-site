import { useEffect, useRef, useState } from 'react'

/* The cube on the first screen of a brief: the same chrome and studio light as the landing cube, turning slowly.
   The cube fades in once it is ready, with the space held meanwhile; the still picture only shows where 3D is not available. Drag to turn it. */
export default function BriefCube() {
  const box = useRef(null)
  const [state, setState] = useState('wait') // wait, live or fail

  useEffect(() => {
    let dead = false, stop = () => {}
    ;(async () => {
      try {
        const [THREE, { RoundedBoxGeometry }, { EXRLoader }, studio] = await Promise.all([
          import('three'),
          import('three/addons/geometries/RoundedBoxGeometry.js'),
          import('three/addons/loaders/EXRLoader.js'),
          import('@pmndrs/assets/hdri/studio.exr.js'),
        ])
        if (dead || !box.current) return
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
        const cv = document.createElement('canvas')
        cv.setAttribute('aria-hidden', 'true')
        const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' })
        R.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(max-width: 820px)').matches ? 1.5 : 2))
        R.toneMapping = THREE.ACESFilmicToneMapping
        R.toneMappingExposure = 1

        // the studio photo pushed to more contrast, plus long strip lights for crisp streaks
        const env = new THREE.Scene()
        const uri = studio.default, bin = atob(uri.slice(uri.indexOf(',') + 1)), buf = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
        const data = new EXRLoader().parse(buf.buffer)
        const tex = new THREE.DataTexture(data.data, data.width, data.height, THREE.RGBAFormat, data.type)
        tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace; tex.flipY = false
        tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true
        const sky = new THREE.ShaderMaterial({
          side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: tex } },
          vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `uniform sampler2D map; varying vec3 vD;
            void main(){ vec3 d=normalize(vD); vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5, asin(clamp(d.y,-1.,1.))/3.1415927+.5);
              vec3 c=texture2D(map,uv).rgb; float l=dot(c,vec3(.2126,.7152,.0722));
              c*=smoothstep(.015,.6,l)*2.6; c=min(c,vec3(7.)); gl_FragColor=vec4(c,1.); }`,
        })
        env.add(new THREE.Mesh(new THREE.SphereGeometry(40, 64, 32), sky))
        const strip = (w, h, pos, i) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setScalar(i); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(...pos); p.lookAt(0, 0, 0); env.add(p) }
        strip(.5, 16, [-9, 0, 6], 5); strip(18, .4, [0, 9, -4], 4); strip(.25, 12, [8, -1, -6], 6)
        strip(16, 10, [0, 12, 3], 1.3); strip(7, 14, [-12, 1, -3], .9); strip(6, 12, [11, 2, 4], 1.1); strip(10, 6, [2, 1, 13], .55); strip(9, 9, [-3, -2, -13], .7)
        const pm = new THREE.PMREMGenerator(R)
        const sc = new THREE.Scene(); sc.environment = pm.fromScene(env, .01).texture; pm.dispose(); tex.dispose()

        // the landing cube's chrome: the same slow liquid in the reflections and the same softly pillowed faces
        const uT = { value: 0 }, uLiquid = { value: .11 }
        const m = new THREE.MeshPhysicalMaterial({ color: 0xe3e6e9, metalness: 1, roughness: .035, clearcoat: 1, clearcoatRoughness: .02, iridescence: .22, iridescenceIOR: 1.45, iridescenceThicknessRange: [220, 520], envMapIntensity: 1.25 })
        m.onBeforeCompile = sh => {
          Object.assign(sh.uniforms, { uT, uLiquid })
          sh.vertexShader = 'varying vec3 vObj; varying vec3 vON;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj=position; vON=normal;')
          sh.fragmentShader = 'varying vec3 vObj; varying vec3 vON; uniform float uT; uniform float uLiquid; uniform mat3 normalMatrix;\n' + sh.fragmentShader
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
              { vec3 q=vObj*1.35;
                vec3 g=vec3(sin(q.y*2.1+q.z*1.6+uT*.21)+.6*sin(q.z*3.7-q.x*1.1-uT*.17),
                            sin(q.z*2.3+q.x*1.4-uT*.19)+.6*sin(q.x*3.3+q.y*1.2+uT*.15),
                            sin(q.x*1.8+q.y*2.5+uT*.23)+.6*sin(q.y*3.9-q.z*1.3-uT*.13));
                vec3 gv=normalize(normalMatrix*g+1e-5);
                normal=normalize(normal+uLiquid*(gv-dot(gv,normal)*normal));
                vec3 gn=normalize(normalMatrix*vON);
                vec3 sp=sign(vObj)*pow(max(abs(vObj),vec3(1e-4)),vec3(9.));
                vec3 sn=normalize(normalMatrix*sp);
                normal=normalize(sn+(normal-gn)); }`)
            .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;')
        }
        const geo = new RoundedBoxGeometry(2, 2, 2, 14, .1)
        const cube = new THREE.Mesh(geo, m), holder = new THREE.Group(); holder.add(cube); sc.add(holder)
        holder.scale.setScalar(.9)
        const cam = new THREE.PerspectiveCamera(28, 1, .05, 100); cam.position.set(0, 0, 9.2); cam.lookAt(0, 0, 0)

        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.42, -.62, .04, 'YXZ')), qd = q.clone()
        const YA = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), tq = new THREE.Quaternion()
        const IDLE = reduce ? 0 : .002 // radians per frame at 60 fps, so about one turn a minute
        let vy = IDLE, vp = 0, drag = null, vis = true, raf = 0, last = 0, t = 0
        const spin = (dy, dp) => { tq.setFromAxisAngle(YA, dy); q.premultiply(tq); tq.setFromAxisAngle(XA, dp); q.premultiply(tq) }

        const el = box.current
        el.appendChild(cv)
        const fit = () => { const W = el.clientWidth || 1, H = el.clientHeight || 1; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
        const ro = new ResizeObserver(fit); ro.observe(el); fit()
        const io = new IntersectionObserver(es => { vis = es.some(x => x.isIntersecting) }); io.observe(el)

        const down = e => { if (e.button > 0) return; drag = { x: e.clientX, y: e.clientY, t: performance.now() }; vy = vp = 0; try { cv.setPointerCapture(e.pointerId) } catch (_) {} cv.style.cursor = 'grabbing' }
        const move = e => { const d = drag; if (!d) return; const now = performance.now(), dt = Math.max(8, now - d.t), dx = e.clientX - d.x, dy = e.clientY - d.y
          d.x = e.clientX; d.y = e.clientY; d.t = now; const k = .0055; spin(dx * k, dy * k)
          vy = Math.max(-.3, Math.min(.3, dx * k / dt * 16.7)); vp = Math.max(-.3, Math.min(.3, dy * k / dt * 16.7)) }
        const up = () => { if (!drag) return; const held = performance.now() - drag.t; drag = null; cv.style.cursor = 'grab'; if (held > 90) vy = vp = 0 }
        cv.style.cursor = 'grab'
        cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)

        const draw = now => {
          const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt
          if (!drag) {
            spin(vy * dt * 60, vp * dt * 60)
            const f = Math.pow(.16, dt) // after a flick, ease back to the slow idle turn
            vy = IDLE + (vy - IDLE) * f; vp *= f
          }
          qd.slerp(q, 1 - Math.pow(.0004, dt))
          holder.quaternion.copy(qd)
          uT.value = t + 5
          R.render(sc, cam)
        }
        const loop = now => { if (dead) return; if (vis && !document.hidden) draw(now); else last = 0; raf = requestAnimationFrame(loop) }
        draw(performance.now())
        if (!reduce) raf = requestAnimationFrame(loop)
        requestAnimationFrame(() => { if (!dead) setState('live') }) // fade in once a first frame is on the canvas
        stop = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.remove(); geo.dispose(); m.dispose(); R.dispose(); R.forceContextLoss() }
      } catch (_) { if (!dead) setState('fail') } // no 3D here: the still picture shows instead
    })()
    return () => { dead = true; stop() }
  }, [])

  return (
    <div className={'bf-cube ' + state} ref={box}>
      <img src="/img/cube-chrome-hero.webp" alt="" width="1100" height="1100" fetchPriority="high" />
    </div>
  )
}
