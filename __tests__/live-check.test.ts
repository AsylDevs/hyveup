import { describe, expect, it } from '@jest/globals';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// The daily live check (scripts/live_check.py) calls every database function once to see that the
// migrations reached the live project. This keeps its list in step with supabase/migrations/.

const root = path.join(__dirname, '..');

function callableFunctions(): string[] {
  const dir = path.join(root, 'supabase', 'migrations');
  const live = new Map<string, boolean>(); // name -> callable (not a trigger function)
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8').replace(/--[^\n]*/g, '');
    const statement = /(create(?:\s+or\s+replace)?|drop)\s+function\s+(?:if\s+exists\s+)?public\.(\w+)\s*\(/gi;
    let match: RegExpExecArray | null;
    while ((match = statement.exec(sql))) {
      const [, verb, name] = match;
      if (verb.toLowerCase() === 'drop') {
        live.delete(name);
      } else {
        const returns = /\breturns\s+(\w+)/i.exec(sql.slice(statement.lastIndex));
        live.set(name, returns?.[1].toLowerCase() !== 'trigger');
      }
    }
  }
  return [...live].filter(([, callable]) => callable).map(([name]) => name).sort();
}

function liveCheckFunctions(): string[] {
  const source = fs.readFileSync(path.join(root, 'scripts', 'live_check.py'), 'utf8');
  const block = /^FUNCTIONS = \{([\s\S]*?)^\}/m.exec(source);
  if (!block) throw new Error('FUNCTIONS not found in scripts/live_check.py');
  return [...block[1].matchAll(/^\s*'(\w+)':/gm)].map((m) => m[1]).sort();
}

describe('live check', () => {
  it('finds the functions of the migrations', () => {
    const fns = callableFunctions();
    expect(fns).toContain('events_in_view');
    expect(fns).toContain('my_event_stats'); // dropped and created again
    expect(fns).not.toContain('handle_new_user'); // trigger
  });

  it('calls every callable database function of the migrations', () => {
    expect(liveCheckFunctions()).toEqual(callableFunctions());
  });

  it('names failure screenshots so GitHub can upload them (no ":")', () => {
    // A name like "app:.png" made the artifact upload fail and hid the screenshot (23 Dec).
    const out = execFileSync('python3', ['-I', '-c',
      'import sys; sys.path.insert(0, sys.argv[1]); import live_check as l; ' +
      "print(l.shot_name('app: Karte shows the events')); print(l.shot_name('signed in: Konto löschen'))",
      path.join(root, 'scripts')], { encoding: 'utf8' }).trim().split('\n');
    expect(out).toEqual(['app-karte-shows-the-events.png', 'signed-in-konto-l-schen.png']);
    for (const name of out) expect(name).not.toMatch(/[":<>|*?\r\n]/);
  });

  it('looks for any live event on Karte, not only the samples', () => {
    // The map's cards start with the real events since 23 Dec, so sample titles may not be rendered.
    const source = fs.readFileSync(path.join(root, 'scripts', 'live_check.py'), 'utf8');
    const mapTab = /async def map_tab[\s\S]*?(?=\n    async def )/.exec(source)?.[0] ?? '';
    expect(mapTab).toContain('event_cards');
    expect(mapTab).not.toContain("'The Party'");
  });
});
