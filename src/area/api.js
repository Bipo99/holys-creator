import { createDemoBackend } from './api-demo.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Supabase when configured, otherwise the in-browser demo. */
export const api = url && anonKey
  ? (await import('./api-supabase.js')).createSupabaseBackend({ url, anonKey })
  : createDemoBackend();
