import { loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';

export const env = loadEnv('test', process.cwd(), '');
export const configured = Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY && env.TEST_PASSWORD);

export const admin = () => createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

export async function signIn(email) {
  const c = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: env.TEST_PASSWORD });
  if (error) throw error;
  return c;
}
