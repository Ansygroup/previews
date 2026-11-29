// Bundles hero3d.src.js + only the three.js parts it imports into one minified ES module.
// Usage: node hero3d/build-3d.mjs <out.js>   (needs esbuild + three@0.170.0 from npm)
import { build } from 'esbuild';
const out = process.argv[2] || 'hero3d.js';
await build({ entryPoints: [new URL('./hero3d.src.js', import.meta.url).pathname], bundle: true, minify: true, format: 'esm', target: 'es2019', outfile: out, legalComments: 'none', banner: { js: '/* Stash Camp hero 3D. Includes three.js r170 (MIT, Copyright (c) 2010-2024 three.js authors, see three-LICENSE.txt). */' } });
console.log('built', out);
