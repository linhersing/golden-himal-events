// Build the compression worker for isolated acceptance only.
import { copyFile } from 'node:fs/promises';
import { build } from 'vite';

await build({
 configFile: false,
 publicDir: false,
 build: {
  target: 'es2022',
  outDir: 'dist',
  emptyOutDir: false,
  lib: { entry: 'src/demo-media-compression-worker.js', formats: ['es'], fileName: () => 'demo-media-compression-worker.js' }
 }
});
await copyFile('node_modules/mediabunny/LICENSE', 'dist/demo-media-compression-LICENSE.txt');
