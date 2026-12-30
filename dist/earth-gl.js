// Draws the Earth on the graphics chip. The colors follow the same formula as
// the processor version in globe.js. Returns null when WebGL 2 is missing or
// would run in slow software, so that globe.js can use its own version.
const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(corner, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D land, clouds, night;
uniform vec2 view;
uniform float size;
out vec4 color;
const float pi = 3.141592653589793;

// The map's left and right edges meet, so the step across them is not a jump.
vec2 step2(vec2 d) { return vec2(d.x - round(d.x), d.y) * 0.7; }

void main() {
  vec2 p = gl_FragCoord.xy * 2.0 / size - 1.0;
  float r = length(p);
  float edge = clamp((1.0 - r) * size * 0.5 + 0.5, 0.0, 1.0);
  if (edge == 0.0) { color = vec4(0.0); return; }
  if (r > 0.9999) p *= 0.9999 / r;
  float x = p.x, y = p.y, z = sqrt(max(0.0, 1.0 - dot(p, p)));
  float sy = sin(view.y), cy = cos(view.y);
  vec2 uv = vec2(0.5 + (view.x + atan(x, z * cy - y * sy)) / (2.0 * pi), 0.5 - asin(clamp(y * cy + z * sy, -1.0, 1.0)) / pi);
  vec2 dx = step2(dFdx(uv)), dy = step2(dFdy(uv));
  vec3 ground = textureGrad(land, uv, dx, dy).rgb * 255.0;
  float cover = textureGrad(clouds, uv, dx, dy).r * 255.0;
  float lamps = textureGrad(night, uv, dx, dy).r * 255.0;

  float light = -0.84 * x + 0.42 * y + 0.34 * z;
  float dusk = clamp((light + 0.15) * 2.4, 0.0, 1.0);
  float day = (0.29 + 0.73 * sqrt(max(0.0, light))) * dusk;
  float haze = pow(1.0 - z, 3.0) * (0.24 + 0.76 * dusk);
  float rim = pow(1.0 - z, 10.0) * (0.45 + 0.55 * dusk);
  float cloud = clamp((cover - 12.0) * 0.0051, 0.0, 1.0);
  float lights = max(0.0, lamps - 23.0) * (1.0 - dusk) * 1.48;
  bool sea = ground.b > ground.r * 1.3;
  vec3 surface = vec3(ground.r * 0.89, ground.g * 0.99 + (sea ? 24.0 : 3.0), ground.b * (sea ? 0.89 : 0.95) + (sea ? 30.0 : 4.0));
  vec3 rgb = vec3(3.0, 9.0, 22.0 + 16.0 * day) + surface * (1.0 - cloud * 0.92) * day + cloud * (day * 210.0 + 11.0)
    + lights * vec3(1.0, 0.72, 0.34) + haze * vec3(40.0, 116.0, 219.0) + rim * vec3(115.0, 155.0, 168.0);
  color = vec4(clamp(rgb / 255.0, 0.0, 1.0) * edge, edge);
}`

const names = ['land', 'clouds', 'night']
const options = { failIfMajorPerformanceCaveat: true, antialias: false, depth: false }

// Some browsers still grant a software context with the performance flag set.
// Only check locally when the browser exposes the renderer name.
function softwareRenderer(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  if (!info) return false
  return /SwiftShader|llvmpipe|softpipe|Software Rasterizer|Microsoft Basic Render Driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
}

export function initEarth(canvas, redraw) {
  const gl = canvas.getContext('webgl2', options)
  if (!gl) return null
  const images = {}
  let spots

  function upload(name) {
    const unit = names.indexOf(name), image = images[name]
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    // Keeps the poles sharp, where the flat map is stretched sideways.
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  }

  function start() {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false
    gl.useProgram(program)
    spots = Object.fromEntries(['view', 'size', ...names].map(name => [name, gl.getUniformLocation(program, name)]))
    names.forEach((name, unit) => { gl.uniform1i(spots[name], unit); upload(name) })
    return true
  }
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 || softwareRenderer(gl) || !start()) {
    // A canvas that used WebGL cannot change to 2D, so leave a new one.
    canvas.replaceWith(canvas.cloneNode())
    return null
  }

  // The system can take the graphics chip away, for example after sleep.
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => { start(); redraw() })

  return {
    set(name, image) {
      images[name] = image
      if (!gl.isContextLost()) upload(name)
    },
    draw(lon, lat, size) {
      if (canvas.width !== size) canvas.width = canvas.height = size
      gl.viewport(0, 0, size, size)
      gl.uniform2f(spots.view, lon * Math.PI / 180, lat * Math.PI / 180)
      gl.uniform1f(spots.size, size)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}
