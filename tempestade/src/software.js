import { Matrix4, Vector3, Color } from "three";

// Orthographic fallback for devices without WebGL 2. Rasterize the same scene
// with barycentric depth interpolation and one directional light per triangle.
export function softwareRenderer(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const projection = new Matrix4(),
    model = new Matrix4();
  const light = new Vector3(-9, 17, 7).normalize();
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    edge = new Vector3(),
    normal = new Vector3();
  const color = new Color();
  let w,
    h,
    frame,
    zBuffer,
    last = -1;
  function setSize(width, height) {
    const ratio = Math.min(1.5, Math.sqrt(950000 / (width * height)));
    w = canvas.width = Math.max(1, Math.floor(width * ratio));
    h = canvas.height = Math.max(1, Math.floor(height * ratio));
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    frame = ctx.createImageData(w, h);
    zBuffer = new Float32Array(w * h);
    last = -1;
  }
  function project(p) {
    p.applyMatrix4(projection);
    p.x = (1 + p.x) * w * 0.5;
    p.y = (1 - p.y) * h * 0.5;
  }
  function paint(ignoreDepth) {
    const bx = b.x - a.x,
      by = b.y - a.y,
      cx = c.x - a.x,
      cy = c.y - a.y;
    const det = bx * cy - by * cx;
    if (det >= -0.0001) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x)));
    const x1 = Math.min(w - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y)));
    const y1 = Math.min(h - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    if (x0 > x1 || y0 > y1) return;
    const uStep = cy / det,
      vStep = -by / det;
    const bz = b.z - a.z,
      cz = c.z - a.z;
    const pixels = frame.data;
    color.convertLinearToSRGB();
    const red = color.r * 255,
      green = color.g * 255,
      blue = color.b * 255;
    for (let y = y0; y <= y1; y++) {
      let u = ((x0 - a.x) * cy - (y - a.y) * cx) / det;
      let v = ((y - a.y) * bx - (x0 - a.x) * by) / det;
      for (let x = x0; x <= x1; x++, u += uStep, v += vStep) {
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
        const i = y * w + x,
          depth = ignoreDepth ? -1 : a.z + u * bz + v * cz;
        if (zBuffer[i] <= depth) continue;
        zBuffer[i] = depth;
        const offset = 4 * i;
        pixels[offset] = red;
        pixels[offset + 1] = green;
        pixels[offset + 2] = blue;
        pixels[offset + 3] = 255;
      }
    }
  }
  function draw(mesh) {
    if (!mesh.isMesh) return;
    const {
      index,
      attributes: { position, color: colors },
    } = mesh.geometry;
    model.copy(mesh.matrixWorld);
    const count = index ? index.count : position.count;
    for (let k = 0; k < count; k += 3) {
      const i = index ? index.getX(k) : k;
      a.fromBufferAttribute(position, i).applyMatrix4(model);
      b.fromBufferAttribute(
        position,
        index ? index.getX(k + 1) : k + 1,
      ).applyMatrix4(model);
      c.fromBufferAttribute(
        position,
        index ? index.getX(k + 2) : k + 2,
      ).applyMatrix4(model);
      if (colors) {
        normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
        color
          .fromBufferAttribute(colors, i)
          .multiplyScalar(0.52 + 0.61 * Math.max(0, normal.dot(light)));
      } else color.copy(mesh.material.color);
      project(a);
      project(b);
      project(c);
      paint(!mesh.material.depthTest);
    }
  }
  function render(scene, camera) {
    const now = performance.now();
    if (last >= 0 && now - last < 32) return;
    last = now;
    zBuffer.fill(Infinity);
    projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    scene.updateMatrixWorld();
    scene.traverseVisible(draw);
    ctx.putImageData(frame, 0, 0);
  }
  return { setSize, render, setPixelRatio() {} };
}
