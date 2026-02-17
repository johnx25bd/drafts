import { useState, useEffect, useCallback } from 'react'
import { getExpenses } from './db'
import Dashboard from './components/Dashboard'
import AddExpense from './components/AddExpense'
import History from './components/History'
import Settings from './components/Settings'

const TABS = [
  { id: 'dashboard', label: 'Home', icon: '⌂' },
  { id: 'add', label: 'Add', icon: '+' },
  { id: 'history', label: 'History', icon: '☰' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
]

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getExpenses()
      setExpenses(data)
    } catch (err) {
      console.error('Failed to load expenses:', err)
    }
    setLoading(false)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const onExpenseAdded = () => {
    refresh()
    setTab('dashboard')
  }

  const onExpenseDeleted = () => {
    refresh()
  }

  return (
    <>
      {/* Header */}
      <header className="bg-indigo-500 text-white px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold tracking-tight">Split</h1>
        <span className="text-indigo-200 text-sm">{expenses.length} expense{expenses.length !== 1 ? 's' : ''}</span>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-4 py-4">
        {loading && expenses.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-slate-400">Loading...</div>
        ) : (
          <>
            {tab === 'dashboard' && <Dashboard expenses={expenses} />}
            {tab === 'add' && <AddExpense onSaved={onExpenseAdded} />}
            {tab === 'history' && <History expenses={expenses} onDeleted={onExpenseDeleted} />}
            {tab === 'settings' && <Settings onSettingsChanged={refresh} />}
          </>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="bg-white border-t border-slate-200 flex">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-3 text-center text-xs font-medium transition-colors ${
              tab === t.id
                ? 'text-indigo-600 border-t-2 border-indigo-500'
                : 'text-slate-400'
            }`}
          >
            <div className="text-xl leading-none">{t.icon}</div>
            <div className="mt-0.5">{t.label}</div>
          </button>
        ))}
      </nav>
    </>
  )
}
