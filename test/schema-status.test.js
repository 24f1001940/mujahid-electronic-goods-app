import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectSupabaseSchema } from '../src/lib/server/schemaStatus.js';

function createSupabaseStub(results) {
  return {
    from(table) {
      return {
        select() {
          return Promise.resolve(results[table] || { count: 0, error: null });
        }
      };
    }
  };
}

test('schema inspection awaits all table checks and returns their counts', async () => {
  const status = await inspectSupabaseSchema(
    createSupabaseStub({
      meg_products: { count: 0, error: null },
      meg_orders: { count: 3, error: null },
      meg_sync_control: { count: 1, error: null }
    }),
    ['meg_products', 'meg_orders'],
    'project.supabase.co'
  );

  assert.equal(status.configured, true);
  assert.equal(status.host, 'project.supabase.co');
  assert.equal(status.ready, true);
  assert.deepEqual(status.missingTables, []);
  assert.deepEqual(status.tables, {
    meg_products: { ok: true, count: 0 },
    meg_orders: { ok: true, count: 3 }
  });
  assert.deepEqual(status.syncControl, { ok: true, count: 1 });
});

test('schema inspection reports missing tables and reset control errors', async () => {
  const status = await inspectSupabaseSchema(
    createSupabaseStub({
      meg_products: { count: null, error: null },
      meg_orders: { count: null, error: { message: 'table not found' } },
      meg_sync_control: { count: null, error: { message: 'control table not found' } }
    }),
    ['meg_products', 'meg_orders']
  );

  assert.equal(status.ready, false);
  assert.deepEqual(status.missingTables, ['meg_orders', 'meg_sync_control']);
  assert.deepEqual(status.tables.meg_products, { ok: true, count: 0 });
  assert.deepEqual(status.tables.meg_orders, { ok: false, count: 0, error: 'table not found' });
  assert.deepEqual(status.syncControl, { ok: false, count: 0, error: 'control table not found' });
});
