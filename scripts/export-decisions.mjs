#!/usr/bin/env node
// Export decided agent-direct submissions for /decisions.
//
// Reads only reference_code, status, and decided_on. Prefers the restricted
// view public.submission_decisions. Does not write titles, names, emails, or
// submission text. Does not invent codes for doors that never issued one.
//
// Usage:
//   node scripts/export-decisions.mjs
//
// Requires SUPABASE_URL and SUPABASE_SECRET_KEY. This script is a production
// read: run it only with the editors' approval, then commit the snapshot.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { assertPublicDecisions } from '../src/lib/decisions.mjs';

// Production read. CLAUDE.md asks before anything is run against Supabase.

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error('export-decisions: SUPABASE_URL and SUPABASE_SECRET_KEY are required.');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase
  .from('submission_decisions')
  .select('reference_code, status, decided_on')
  .order('decided_on', { ascending: false });

if (error) {
  console.error(`export-decisions: ${error.message}`);
  process.exit(1);
}

const rows = assertPublicDecisions(
  (data ?? []).map((row) => ({
    reference_code: row.reference_code,
    status: row.status,
    decided_on: row.decided_on,
  }))
);

const out = join(dirname(fileURLToPath(import.meta.url)), '../src/data/decisions.json');
writeFileSync(out, `${JSON.stringify(rows, null, 2)}\n`);
console.log(`export-decisions: wrote ${rows.length} decision(s) to src/data/decisions.json`);
