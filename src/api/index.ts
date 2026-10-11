import { createMockBackend } from '@/api/mock';
import type { Backend } from '@/api/types';

export * from '@/api/types';

type Section = Exclude<keyof Backend, 'kind'>;
const sections: Section[] = ['auth', 'events', 'organizers', 'likes', 'deals'];

/**
 * A backend whose implementation is loaded on first use. Keeps supabase-js (about 300 kB) out of the
 * first web bundle; every call is async anyway.
 */
export function lazyBackend(kind: Backend['kind'], load: () => Promise<Backend>): Backend {
  let loading: Promise<Backend> | null = null;
  const backend = () => (loading ??= load());
  const section = (name: Section) =>
    new Proxy(
      {},
      {
        get: (_target, method: string) =>
          async (...args: unknown[]) => {
            const target = (await backend())[name] as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
            return target[method](...args);
          },
      },
    );
  return Object.fromEntries([['kind', kind], ...sections.map((name) => [name, section(name)])]) as Backend;
}

/** Picks Supabase when both public settings are present, otherwise the on-device mock. */
export function selectBackend(url: string | undefined, anonKey: string | undefined): Backend {
  const u = url?.trim();
  const key = anonKey?.trim();
  if (u && key) {
    return lazyBackend('supabase', async () => (await import('@/api/supabase')).createSupabaseBackend(u, key));
  }
  return createMockBackend();
}

/**
 * The backend the app talks to: Supabase once EXPO_PUBLIC_SUPABASE_URL and
 * EXPO_PUBLIC_SUPABASE_ANON_KEY are set (Vercel project settings, later eas.json; baked in at build
 * time), otherwise the on-device mock with the sample data.
 */
export const api: Backend = selectBackend(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
