/* global document */
// Genera las fotos de la marca con la tarjeta gráfica, sin servicios externos.
// Uso, desde la raíz: node docs/marca/playa.mjs [encuadre…]. Deja los PNG en .data/marca.
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { height, shade } from './escena.mjs';

const SHOTS = JSON.parse(fs.readFileSync(new URL('./encuadres.json', import.meta.url)));
const only = process.argv.slice(2);
fs.mkdirSync('.data/marca', { recursive: true });
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: [
      '--enable-gpu',
      '--use-angle=d3d11',
      '--ignore-gpu-blocklist',
      '--force_high_performance_gpu',
    ],
  });
  const p = await b.newPage();
  await p.goto('about:blank');
  for (const [name, S] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    const t = Date.now();
    const r = await p.evaluate(
      async ({ S, height, shade }) => {
        const c = document.createElement('canvas');
        c.width = S.w;
        c.height = S.h;
        const g = c.getContext('webgl2', {
          preserveDrawingBuffer: true,
          alpha: true,
          premultipliedAlpha: true,
        });
        const info = g.getExtension('WEBGL_debug_renderer_info');
        g.getExtension('EXT_color_buffer_float');
        g.getExtension('OES_texture_float_linear');
        const prog = (fs) => {
          const P = g.createProgram();
          for (const [t, s] of [
            [
              g.VERTEX_SHADER,
              '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}',
            ],
            [g.FRAGMENT_SHADER, fs],
          ]) {
            const x = g.createShader(t);
            g.shaderSource(x, s);
            g.compileShader(x);
            if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x));
            g.attachShader(P, x);
          }
          g.linkProgram(P);
          if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P));
          return P;
        };
        const tex = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, tex);
        g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, S.w, S.h);
        for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER])
          g.texParameteri(g.TEXTURE_2D, k, g.LINEAR);
        for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
          g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
        const fb = g.createFramebuffer();
        g.bindFramebuffer(g.FRAMEBUFFER, fb);
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
        const run = async (P) => {
          g.useProgram(P);
          const u = (n) => g.getUniformLocation(P, n);
          g.uniform2f(u('uRes'), S.w, S.h);
          g.uniform2f(u('uC'), ...S.c);
          g.uniform1f(u('uW'), S.width);
          g.uniform1f(u('uRot'), (S.rot * Math.PI) / 180);
          g.uniform1f(u('uSeed'), S.seed ?? 1);
          g.uniform1f(u('uAmp'), S.amp ?? 1);
          g.uniform1i(u('uMode'), S.mode ?? 1);
          g.uniform4f(u('uFeet'), ...S.feet);
          g.uniform1i(u('tH'), 0);
          const [az, el] = S.sun.map((x) => (x * Math.PI) / 180);
          g.uniform3f(
            u('uSun'),
            Math.cos(az) * Math.cos(el),
            Math.sin(az) * Math.cos(el),
            Math.sin(el),
          );
          g.viewport(0, 0, S.w, S.h);
          g.enable(g.SCISSOR_TEST);
          for (let y = 0; y < S.h; y += 256) {
            for (let x = 0; x < S.w; x += 512) {
              g.scissor(x, y, 512, 256);
              g.drawArrays(g.TRIANGLES, 0, 3);
            }
            g.finish();
            await new Promise((r) => setTimeout(r, 0));
          }
        };
        await run(prog(height));
        g.bindFramebuffer(g.FRAMEBUFFER, null);
        await run(prog(shade));
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const a = new Uint8Array(await blob.arrayBuffer());
        let s = '';
        for (let i = 0; i < a.length; i += 32768)
          s += String.fromCharCode(...a.subarray(i, i + 32768));
        return {
          d: btoa(s),
          gpu: info && g.getParameter(info.UNMASKED_RENDERER_WEBGL),
          e: g.getError(),
        };
      },
      { S, height, shade },
    );
    fs.writeFileSync(`.data/marca/${name}.png`, Buffer.from(r.d, 'base64'));
    console.log(name, S.w + 'x' + S.h, Date.now() - t + 'ms', r.gpu, r.e);
  }
  await b.close();
})().catch((e) => {
  console.error(String(e).slice(0, 1500));
  process.exit(1);
});
