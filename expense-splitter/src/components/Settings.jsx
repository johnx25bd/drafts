import { useState } from 'react'
import { getSettings, saveSettings, resetSupabaseClient, isSupabaseConfigured } from '../db'

export default function Settings({ onSettingsChanged }) {
  const [settings, setSettings] = useState(getSettings)
  const [saved, setSaved] = useState(false)

  const update = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = () => {
    saveSettings(settings)
    resetSupabaseClient()
    setSaved(true)
    onSettingsChanged()
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* AI API Key */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">AI Features</h2>
        <p className="text-xs text-slate-400 mb-3">For voice parsing and receipt scanning. Uses Claude Haiku (cheap).</p>
        <label className="text-sm text-slate-600 block mb-1">Anthropic API Key</label>
        <input
          type="password"
          value={settings.aiApiKey || ''}
          onChange={e => update('aiApiKey', e.target.value)}
          placeholder="sk-ant-..."
          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 font-mono"
        />
      </section>

      {/* Supabase */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Multi-Device Sync</h2>
        <p className="text-xs text-slate-400 mb-3">
          Optional: connect Supabase for sharing between phones.
          {isSupabaseConfigured() ? (
            <span className="text-green-600 font-medium ml-1">Connected</span>
          ) : (
            <span className="text-amber-500 font-medium ml-1">Using local storage only</span>
          )}
        </p>

        <div className="space-y-3">
          <div>
            <label className="text-sm text-slate-600 block mb-1">Supabase URL</label>
            <input
              type="url"
              value={settings.supabaseUrl || ''}
              onChange={e => update('supabaseUrl', e.target.value)}
              placeholder="https://xxxx.supabase.co"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 font-mono"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 block mb-1">Supabase Anon Key</label>
            <input
              type="password"
              value={settings.supabaseKey || ''}
              onChange={e => update('supabaseKey', e.target.value)}
              placeholder="eyJ..."
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 font-mono"
            />
          </div>
        </div>
      </section>

      {/* Supabase Setup Instructions */}
      <section className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-slate-600 mb-2">Supabase Setup (5 min)</h3>
        <ol className="text-xs text-slate-500 space-y-1.5 list-decimal list-inside">
          <li>Go to supabase.com and create a free account</li>
          <li>Create a new project (any name/password)</li>
          <li>Go to SQL Editor and run this:</li>
        </ol>
        <pre className="mt-2 bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-600 overflow-x-auto">{`create table expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  paid_by text not null,
  total numeric(10,2) not null,
  items jsonb not null default '[]',
  created_at timestamptz default now()
);

-- Allow all operations (simple auth)
alter table expenses enable row level security;
create policy "Allow all" on expenses
  for all using (true) with check (true);`}</pre>
        <ol className="text-xs text-slate-500 space-y-1.5 list-decimal list-inside mt-2" start={4}>
          <li>Go to Project Settings → API</li>
          <li>Copy the URL and anon/public key above</li>
        </ol>
      </section>

      {/* Save */}
      <button
        onClick={handleSave}
        className={`w-full py-3 rounded-xl text-sm font-semibold transition-colors shadow-md ${
          saved
            ? 'bg-green-500 text-white'
            : 'bg-indigo-500 text-white hover:bg-indigo-600 active:bg-indigo-700'
        }`}
      >
        {saved ? 'Saved!' : 'Save Settings'}
      </button>

      {/* Data Management */}
      <section className="pt-2 border-t border-slate-200">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Data</h2>
        <button
          onClick={() => {
            if (confirm('Export all local expenses as JSON?')) {
              const data = localStorage.getItem('expense-splitter-expenses') || '[]'
              const blob = new Blob([data], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = `expenses-${new Date().toISOString().slice(0, 10)}.json`
              a.click()
              URL.revokeObjectURL(url)
            }
          }}
          className="w-full py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-medium mb-2"
        >
          Export Local Data
        </button>
        <button
          onClick={() => {
            if (confirm('Delete ALL local expense data? This cannot be undone.')) {
              localStorage.removeItem('expense-splitter-expenses')
              onSettingsChanged()
            }
          }}
          className="w-full py-2.5 bg-white border border-red-200 text-red-500 rounded-xl text-sm font-medium"
        >
          Clear Local Data
        </button>
      </section>
    </div>
  )
}
