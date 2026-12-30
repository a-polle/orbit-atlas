import test from 'node:test'
import assert from 'node:assert/strict'
import { initEarth } from '../dist/earth-gl.js'

test('missing WebGL leaves the original canvas available for 2D drawing', () => {
  assert.equal(initEarth({ getContext: () => null }), null)
})

test('a slow or undersized WebGL context is replaced before the globe loads', () => {
  for (const [renderer, limit] of [
    ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 8192],
    ['Mesa llvmpipe (LLVM)', 8192],
    [null, 2048]
  ]) {
    const gl = {
      MAX_TEXTURE_SIZE: 1,
      getExtension: name => name === 'WEBGL_debug_renderer_info' && renderer ? { UNMASKED_RENDERER_WEBGL: 2 } : null,
      getParameter: key => key === 1 ? limit : renderer,
      createProgram: () => assert.fail('Should skip shader setup')
    }
    const fresh = {}
    let replacement
    const canvas = { getContext: () => gl, cloneNode: () => fresh, replaceWith: node => { replacement = node } }
    assert.equal(initEarth(canvas), null)
    assert.equal(replacement, fresh)
  }
})
