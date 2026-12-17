import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import tr from './locales/tr.json';

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : flatten(value, `${prefix}${key}.`));

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });

/** Keys written literally in the code: t('a.b'), and key constants such as label: 'nav.claims'. */
const usedKeys = () => {
  const keys = new Set<string>();
  const pattern = /(?:\bt\(\s*|label: |return |\? |: |, )'([a-z][a-zA-Z]*(?:\.[a-zA-Z0-9]+)+)'/g;
  for (const file of sourceFiles(join(__dirname, '../..'))) {
    for (const match of readFileSync(file, 'utf-8').matchAll(pattern)) keys.add(match[1]!);
  }
  return [...keys].filter((key) => !key.startsWith('embarance.') && !/\.(tsx?|json|css)$/.test(key));
};

const has = (keys: Set<string>, key: string) => keys.has(key) || keys.has(`${key}_one`) || keys.has(`${key}_other`);

describe('translations', () => {
  const trKeys = new Set(flatten(tr as Tree));
  const enKeys = new Set(flatten(en as Tree));

  it('has the same keys in Turkish and English', () => {
    expect([...trKeys].filter((k) => !enKeys.has(k))).toEqual([]);
    expect([...enKeys].filter((k) => !trKeys.has(k))).toEqual([]);
  });

  it('has every key the code uses', () => {
    const missing = usedKeys().filter((key) => !has(trKeys, key));
    expect(missing).toEqual([]);
  });
});
