import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

type Violation = { file: string; import: string; rule: string };

const compositionRoots = new Set([
  'src/server/app.ts',
  'src/server/index.ts',
  'src/web/main.tsx',
  'src/web/App.tsx',
]);

const importPattern =
  /\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

function resolvedImport(file: string, specifier: string): string {
  if (specifier.startsWith('.')) {
    return path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
  }
  return specifier.startsWith('src/') ? path.posix.normalize(specifier) : specifier;
}

function findViolations(file: string, source: string): Violation[] {
  const violations: Violation[] = [];
  for (const match of source.matchAll(importPattern)) {
    const specifier = match[1] ?? match[2];
    if (!specifier) continue;

    const target = resolvedImport(file, specifier);
    const inCore = file.startsWith('src/core/');
    const inWeb = file.startsWith('src/web/');
    const inServer = file.startsWith('src/server/');
    const inDb = file.startsWith('src/server/db/');
    const featureRoot = file.match(/^src\/(server|web)\/features\/([^/]+)/);
    const targetFeatureRoot = target.match(/^src\/(server|web)\/features\/([^/]+)/);
    const isPg = /^pg(?:\/|$)/.test(specifier);
    const isClerk = /^@clerk\//.test(specifier);
    const isAiProviderSdk = /^@mistralai\/mistralai$/.test(specifier);
    let rule: string | undefined;

    if (
      inCore &&
      ((target.startsWith('src/web/') || target.startsWith('src/server/')) ||
        /^(?:react(?:-dom|-router)?|express|pg)(?:\/|$)/.test(specifier) ||
        isClerk)
    ) {
      rule = 'Core stays plain';
    } else if (
      inWeb &&
      (target.startsWith('src/server/') ||
        /^(?:express|pg)(?:\/|$)/.test(specifier) ||
        specifier === '@clerk/express' ||
        specifier.startsWith('@clerk/express/'))
    ) {
      rule = 'Interface stays screens';
    } else if (
      inServer &&
      (target.startsWith('src/web/') || /^react(?:[^/]*|\/.*)?$/.test(specifier))
    ) {
      rule = 'Server stays server';
    } else if (isPg && !inDb) {
      rule = 'pg only under src/server/db/';
    } else if (isAiProviderSdk && !file.startsWith('src/server/ai/')) {
      rule = 'AI provider SDK only under src/server/ai/';
    } else if (
      featureRoot &&
      targetFeatureRoot &&
      (featureRoot[1] !== targetFeatureRoot[1] || featureRoot[2] !== targetFeatureRoot[2])
    ) {
      rule = 'Features do not import each other';
    } else if (targetFeatureRoot && !featureRoot && !compositionRoots.has(file)) {
      rule = 'Features are imported only by the four composition roots';
    }

    if (rule) violations.push({ file, import: specifier, rule });
  }
  return violations;
}

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return sourceFiles(fullPath);
      return /\.tsx?$/.test(entry.name) ? [fullPath] : [];
    }),
  );
  return nested.flat();
}

test('source imports respect the layer and feature boundaries', async () => {
  const files = await sourceFiles('src');
  const violations = (
    await Promise.all(
      files.map(async (file) =>
        findViolations(path.posix.normalize(file), await readFile(file, 'utf8')),
      ),
    )
  ).flat();

  assert.deepEqual(
    violations,
    [],
    violations.map(({ file, import: specifier, rule }) => `${rule}: ${file} imports ${specifier}`).join('\n'),
  );
});

test('the scanner flags a bad sample for every boundary rule and accepts a good sample', () => {
  const samples: Array<{ file: string; source: string; rule: string; specifier: string }> = [
    {
      file: 'src/core/rule.ts',
      source: "import { screen } from '../web/screen.js';",
      rule: 'Core stays plain',
      specifier: '../web/screen.js',
    },
    {
      file: 'src/web/screen.ts',
      source: "import { route } from '../server/route.js';",
      rule: 'Interface stays screens',
      specifier: '../server/route.js',
    },
    {
      file: 'src/server/route.ts',
      source: "export { screen } from '../web/screen.js';",
      rule: 'Server stays server',
      specifier: '../web/screen.js',
    },
    {
      file: 'src/server/routes.ts',
      source: "import pg from 'pg';",
      rule: 'pg only under src/server/db/',
      specifier: 'pg',
    },
    {
      file: 'src/server/routes.ts',
      source: "import { Mistral } from '@mistralai/mistralai';",
      rule: 'AI provider SDK only under src/server/ai/',
      specifier: '@mistralai/mistralai',
    },
    {
      file: 'src/server/features/identity/route.ts',
      source: "import { piece } from '../../features/pieces/store.js';",
      rule: 'Features do not import each other',
      specifier: '../../features/pieces/store.js',
    },
    {
      file: 'src/server/routes.ts',
      source: "import { route } from './features/identity/route.js';",
      rule: 'Features are imported only by the four composition roots',
      specifier: './features/identity/route.js',
    },
  ];

  for (const sample of samples) {
    const violations = findViolations(sample.file, sample.source);
    assert.ok(
      violations.some(
        (violation) =>
          violation.rule === sample.rule &&
          violation.file === sample.file &&
          violation.import === sample.specifier,
      ),
      `expected ${sample.file} importing ${sample.specifier} to fail ${sample.rule}`,
    );
  }

  assert.deepEqual(
    findViolations('src/server/db/store.ts', "import pg from 'pg';"),
    [],
  );
  assert.deepEqual(
    findViolations('src/server/ai/providers/mistral.ts', "import { Mistral } from '@mistralai/mistralai';"),
    [],
  );
});

test('modules within one feature may import each other', () => {
  assert.deepEqual(findViolations('src/web/features/rooms/one.ts', "import { two } from './two.js';"), []);
  assert.equal(findViolations('src/web/features/rooms/one.ts', "import { two } from '../viewer/two.js';")[0]?.rule,
    'Features do not import each other');
});
