export async function inspectSupabaseSchema(supabase, tables, host = null) {
  const [entries, controlResult] = await Promise.all([
    Promise.all(tables.map(async (table) => {
      const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
      return [
        table,
        error
          ? { ok: false, count: 0, error: error.message }
          : { ok: true, count: count ?? 0 }
      ];
    })),
    supabase.from('meg_sync_control').select('*', { count: 'exact', head: true })
  ]);

  const statusByTable = Object.fromEntries(entries);
  const missingTables = entries.filter(([, status]) => !status.ok).map(([name]) => name);
  const syncControl = controlResult.error
    ? { ok: false, count: 0, error: controlResult.error.message }
    : { ok: true, count: controlResult.count ?? 0 };
  if (!syncControl.ok) missingTables.push('meg_sync_control');

  return {
    configured: true,
    host,
    ready: missingTables.length === 0,
    missingTables,
    tables: statusByTable,
    syncControl
  };
}
