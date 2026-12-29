import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

type SidebarItem = { type: 'doc'; id: string } | { type: 'category'; items: SidebarItem[] };

function collectDocIds(items: SidebarItem[]): string[] {
  return items.flatMap(item => item.type === 'category' ? collectDocIds(item.items) : [item.id]);
}

test('all generated .NET API docs appear in the sidebar', {
  annotation: { type: 'issue', description: 'https://github.com/microsoft/playwright/issues/45092' },
}, async () => {
  const root = path.join(__dirname, '..', 'dotnet');
  for (const version of [
    { name: 'next', docs: 'docs', sidebar: 'sidebars.js' },
    { name: 'stable', docs: 'versioned_docs/version-stable', sidebar: 'versioned_sidebars/version-stable-sidebars.json' },
  ]) {
    const sidebars: Record<string, SidebarItem[]> = require(path.join(root, version.sidebar));
    const docIds = new Set(Object.values(sidebars).flatMap(collectDocIds));
    const missing = fs.readdirSync(path.join(root, version.docs, 'api'))
      .filter(file => file.endsWith('.mdx'))
      .map(file => `api/${path.basename(file, '.mdx')}`)
      .filter(id => !docIds.has(id))
      .sort();
    expect.soft(missing, `${version.name} .NET API docs missing from the sidebar`).toEqual([]);
  }
});
