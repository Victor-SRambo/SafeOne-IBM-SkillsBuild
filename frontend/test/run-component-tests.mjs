import { build } from 'esbuild';
import { readdir, mkdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(frontend, 'src/app');
const components = path.join(app, 'components');
const output = path.join(frontend, '.angular/component-tests');
const entries = [];
const missing = [];
async function collectComponents(directory) {
  const items = await readdir(directory, { withFileTypes: true });
  const names = items.map((item) => item.name);
  const componentName = path.basename(directory);
  if (names.includes(`${componentName}.ts`)) {
    for (const extension of ['.spec.ts', '.scss']) {
      if (!names.includes(`${componentName}${extension}`))
        missing.push(`${path.relative(app, directory)}/${componentName}${extension}`);
    }
    if (names.includes(`${componentName}.spec.ts`)) entries.push(path.join(directory, `${componentName}.spec.ts`));
  }
  for (const item of items) {
    if (item.isDirectory()) await collectComponents(path.join(directory, item.name));
  }
}
await collectComponents(components);
const appFiles = await readdir(app);
for (const name of ['app.ts', 'app.spec.ts', 'app.scss']) {
  if (!appFiles.includes(name)) missing.push(name);
}
if (appFiles.includes('app.spec.ts')) entries.push(path.join(app, 'app.spec.ts'));
if (missing.length) throw new Error(`Componentes sem teste: ${missing.join(', ')}`);
if (!entries.length) throw new Error('Nenhum teste de componente encontrado.');
await mkdir(output, { recursive: true });
await build({
  entryPoints: entries,
  outdir: output,
  outbase: app,
  bundle: true,
  packages: 'external',
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outExtension: { '.js': '.mjs' },
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  sourcemap: 'inline',
  logLevel: 'warning',
  plugins: [
    {
      name: 'angular-component-resources',
      setup(builder) {
        builder.onLoad({ filter: /\.ts$/ }, async (args) => {
          let contents = await readFile(args.path, 'utf8');
          const template = contents.match(/templateUrl:\s*['"]([^'"]+)['"]/);
          if (template)
            contents = contents.replace(
              template[0],
              `template: ${JSON.stringify(await readFile(path.resolve(path.dirname(args.path), template[1]), 'utf8'))}`,
            );
          contents = contents.replace(/styleUrl:\s*['"][^'"]+['"],?\s*/g, '');
          return {
            contents,
            loader: 'ts',
            resolveDir: path.dirname(args.path),
          };
        });
      },
    },
  ],
});
const outputs = entries.map((file) => path.join(output, path.relative(app, file).replace(/\.ts$/, '.mjs')));
const result = spawnSync(
  process.execPath,
  ['--import', path.join(frontend, 'test/setup-component-tests.mjs'), '--test', ...outputs],
  { cwd: frontend, stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
