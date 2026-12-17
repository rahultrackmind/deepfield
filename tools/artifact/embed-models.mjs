// The claude.ai artifact host does not serve .glb files. After `nx build --configuration=artifact`,
// rewrite each GLB as glTF JSON with its binary buffer embedded as a data URI, saved as .gltf.json
// (served as JSON; GLTFLoader reads it the same way). The engine falls back to it when .glb fails.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] ?? 'dist/apps/deepfield/browser/assets/models';
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.glb'))) {
  const b = fs.readFileSync(path.join(dir, f));
  if (b.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${f} is not a GLB`);
  let off = 12, json, bin;
  while (off < b.length) {
    const len = b.readUInt32LE(off), type = b.readUInt32LE(off + 4);
    const chunk = b.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8').trim());
    else if (type === 0x004e4942) bin = chunk;
    off += 8 + len;
  }
  if (bin && json.buffers?.[0] && !json.buffers[0].uri) {
    json.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64');
  }
  const out = path.join(dir, f.replace(/\.glb$/, '.gltf.json'));
  fs.writeFileSync(out, JSON.stringify(json));
  fs.unlinkSync(path.join(dir, f));
  console.log(`${f} -> ${path.basename(out)} (${(fs.statSync(out).size / 1e6).toFixed(2)} MB)`);
}
