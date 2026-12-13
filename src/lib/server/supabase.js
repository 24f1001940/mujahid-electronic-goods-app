import 'server-only';
import { createClient } from '@supabase/supabase-js';

let adminClient;

export function isSharedDatabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Shared database access is not configured on the server.');
  }
  if (!adminClient) {
    adminClient = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  }
  return adminClient;
}
