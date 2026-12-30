import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'

// Dust at different depths catches the expanding light during the reveal.
// Render on animation updates only. The finished hero has no running frame loop.
export function createDust(host) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context, alpha: true })
  host.append(canvas)
  const camera = new PerspectiveCamera(44, 1, 0.1, 40)
  const scene = new Scene()
  const geometry = new BufferGeometry()
  const coords = [],
    sizes = []
  let seed = 17
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 900; i++) {
    const x = (random() - 0.5) * 17
    const y = (random() + random() - 1) * 3.7 - 0.5
    coords.push(x, y, random() * 6 - 3)
    sizes.push(0.65 + random() ** 5 * 2.45)
  }
  geometry.setAttribute('position', new Float32BufferAttribute(coords, 3))
  geometry.setAttribute('size', new Float32BufferAttribute(sizes, 1))
  const material = new ShaderMaterial({
    uniforms: { strength: { value: 0 }, ratio: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      attribute float size;
      uniform float ratio;
      varying float intensity;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = max(1., size * ratio * 7. / -p.z);
        vec2 uv = gl_Position.xy / gl_Position.w;
        intensity = (.17 + .16 * size) * (1. - smoothstep(.32,.96,length(uv * vec2(.82,1.18))));
      }`,
    fragmentShader: `
      uniform float strength;
      varying float intensity;
      void main(){
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(1.,.75,.33,intensity * strength * (1. - smoothstep(.05, .5, d)));
      }`,
  })
  const particles = new Points(geometry, material)
  scene.add(particles)
  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2)
    renderer.setPixelRatio(ratio)
    material.uniforms.ratio.value = ratio
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    camera.aspect = host.clientWidth / host.clientHeight
    camera.updateProjectionMatrix()
  }
  resize()
  return {
    resize,
    draw(intro, step) {
      if (step >= 1) {
        renderer.clear()
        return
      }
      camera.position.z = 10.5 - 2.5 * intro - step * 4
      particles.rotation.z = (1 - intro) * -0.06 + step * 0.3
      particles.rotation.y = step * 0.65
      material.uniforms.strength.value = intro * (1 - step)
      renderer.render(scene, camera)
    },
    dispose() {
      material.dispose()
      geometry.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
