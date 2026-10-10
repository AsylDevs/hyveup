import { createMockBackend } from '@/api/mock';
import type { Backend } from '@/api/types';

export * from '@/api/types';

/**
 * The backend the app talks to. Today this is the on-device mock; the Supabase implementation is
 * selected here once EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are configured.
 */
export const api: Backend = createMockBackend();
