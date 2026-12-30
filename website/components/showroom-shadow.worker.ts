import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

// Work on copies so the full-resolution display and picking geometry stay live.
self.onmessage = async ({ data }: MessageEvent<{
  id: number; indices: Uint32Array; positions: Float32Array;
}>) => {
  if (!MeshoptSimplifier.supported) {
    self.postMessage({ id: data.id, indices: new Uint32Array() });
    return;
  }
  await MeshoptSimplifier.ready;
  const [indices] = MeshoptSimplifier.simplify(
    data.indices, data.positions, 3, 36000, 0.001, ['Permissive']
  );
  const [remap, count] = MeshoptSimplifier.compactMesh(indices);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] === 0xffffffff) continue;
    const offset = remap[i] * 3;
    positions[offset] = data.positions[3 * i];
    positions[offset + 1] = data.positions[3 * i + 1];
    positions[offset + 2] = data.positions[3 * i + 2];
  }
  self.postMessage({ id: data.id, indices, positions }, { transfer: [indices.buffer, positions.buffer] });
};
