import { build } from 'esbuild';
import { readdir, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const services = path.join(frontend, 'src/app/services');
const output = path.join(frontend, '.angular/service-tests');
const entries = [];
const missing = [];
for (const folder of await readdir(services, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const names = await readdir(path.join(services, folder.name));
  const service = `${folder.name}.ts`;
  const spec = `${folder.name}.spec.ts`;
  if (names.includes(service) && !names.includes(spec)) missing.push(`${folder.name}/${spec}`);
  if (names.includes(spec)) entries.push(path.join(services, folder.name, spec));
}
if (missing.length) throw new Error(`Serviços sem teste: ${missing.join(', ')}`);
if (!entries.length) throw new Error('Nenhum teste de serviço encontrado.');
await mkdir(output, { recursive: true });
await build({
  entryPoints: entries,
  outdir: output,
  outbase: services,
  bundle: true,
  packages: 'external',
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outExtension: { '.js': '.mjs' },
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  sourcemap: 'inline',
  logLevel: 'warning',
});
const outputs = entries.map((file) => path.join(output, path.relative(services, file).replace(/\.ts$/, '.mjs')));
const result = spawnSync(process.execPath, ['--test', ...outputs], {
  cwd: frontend,
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
