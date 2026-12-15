// Some in-app browsers turn WebGL off. Draw the same blocks on a 2D canvas
// in that case. Orthographic projection turns each face into a parallelogram.
// A depth buffer keeps the little details on the front of a bigger block.
export function canvasRenderer(canvas, T) {
  const ctx = canvas.getContext("2d");
  const transform = new T.Matrix4(),
    base = new T.Matrix4(),
    instance = new T.Matrix4();
  const color = new T.Color();
  let frame, depth, width, height;
  function setSize(w, h) {
    const scale = Math.min(1.5, 680 / Math.min(w, h), 1152 / Math.max(w, h));
    width = canvas.width = Math.round(w * scale);
    height = canvas.height = Math.round(h * scale);
    frame = ctx.createImageData(width, height);
    depth = new Float32Array(width * height);
  }
  function face(p, u, v, shade) {
    const det = u.x * v.y - u.y * v.x;
    if (Math.abs(det) < 0.01) return;
    const left = Math.max(0, Math.floor(p.x + Math.min(0, u.x) + Math.min(0, v.x)));
    const top = Math.max(0, Math.floor(p.y + Math.min(0, u.y) + Math.min(0, v.y)));
    const right = Math.min(width, Math.ceil(p.x + Math.max(0, u.x) + Math.max(0, v.x)));
    const bottom = Math.min(height, Math.ceil(p.y + Math.max(0, u.y) + Math.max(0, v.y)));
    const rgb = color.getHex();
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const dx = x + 0.5 - p.x,
          dy = y + 0.5 - p.y;
        const a = (dx * v.y - dy * v.x) / det,
          b = (dy * u.x - dx * u.y) / det;
        if (a < 0 || a > 1 || b < 0 || b > 1) continue;
        const z = p.z + u.z * a + v.z * b,
          index = y * width + x;
        if (z > depth[index]) continue;
        depth[index] = z;
        const offset = index * 4;
        frame.data[offset] = (rgb >> 16) * shade;
        frame.data[offset + 1] = ((rgb >> 8) & 255) * shade;
        frame.data[offset + 2] = (rgb & 255) * Math.min(1, shade + 0.09);
        frame.data[offset + 3] = 255;
      }
    }
  }
  const corner = new T.Vector3(),
    p = new T.Vector3();
  const axes = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  function render(scene, camera) {
    if (!frame) return;
    frame.data.fill(0);
    depth.fill(Infinity);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    base
      .makeScale(width / 2, -height / 2, 1)
      .setPosition(width / 2, height / 2, 0)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse);
    scene.traverseVisible((mesh) => {
      if (!mesh.isInstancedMesh) return;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instance);
        mesh.getColorAt(i, color);
        transform.multiplyMatrices(base, mesh.matrixWorld).multiply(instance);
        corner.set(-0.5, -0.5, -0.5).applyMatrix4(transform);
        for (let j = 0; j < 3; j++) axes[j].setFromMatrixColumn(transform, j);
        for (let j = 0; j < 3; j++) {
          p.copy(corner);
          const sign = axes[j].z < 0 ? 1 : -1;
          if (sign > 0) p.add(axes[j]);
          const shade = j === 1 ? 1.09 : axes[j].x * sign > 0 ? 0.76 : 0.95;
          face(p, axes[(j + 1) % 3], axes[(j + 2) % 3], shade);
        }
      }
    });
    ctx.putImageData(frame, 0, 0);
  }
  return { setSize, render };
}
