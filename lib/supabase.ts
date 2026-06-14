// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mkoxadnbmxhqtuiuzlqm.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_lPYig4Fv_BQdfJXCCi8OLQ_OAAlcaTT';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);