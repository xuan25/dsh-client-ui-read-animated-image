// Build the client bundle: esbuild (cjs, externals react + react/jsx-runtime)
// wrapped in the window.__ModuleLoader__ form the host client-module scan
// expects. The bundle id equals the package name. The server half is compiled
// separately by tsc (tsconfig.build.json); tsc must never touch lib/client.js.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/client.ts'],
  bundle: true,
  format: 'cjs',
  target: 'es2022',
  external: ['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'],
  legalComments: 'none',
  write: false,
});
const code = result.outputFiles[0].text;

const indented = code
  .split('\n')
  .map((line) => (line.length > 0 ? `\t\t${line}` : line))
  .join('\n');

const wrapped = [
  'window.__ModuleLoader__.load({',
  `\tid: ${JSON.stringify(pkg.name)},`,
  '\tfactory: (require) => {',
  '\t\tvar module = { exports: {} };',
  '\t\tvar exports = module.exports;',
  '\t\tObject.defineProperty(exports, Symbol.toStringTag, { value: "Module" });',
  indented,
  '\t\treturn module.exports;',
  '\t}',
  '});',
  '',
].join('\n');

await mkdir(path.join(root, 'lib'), { recursive: true });
// The ascii encoding makes writeFile reject any non-ASCII byte.
await writeFile(path.join(root, 'lib', 'client.js'), wrapped, 'ascii');
console.log('built lib/client.js');