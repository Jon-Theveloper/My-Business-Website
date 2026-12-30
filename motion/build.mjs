import { build } from 'esbuild';

await build({
  entryPoints: { motion: 'src/motion.js', hero3d: 'src/hero3d.js' },
  outdir: '../js',
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  target: ['es2019'],
  chunkNames: 'chunk-[hash]',
  legalComments: 'eof',
  logLevel: 'info',
});
