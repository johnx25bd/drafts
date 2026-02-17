import { useState } from 'react'
import { PEOPLE, deleteExpense } from '../db'

export default function History({ expenses, onDeleted }) {
  const [expanded, setExpanded] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return
    setDeleting(id)
    try {
      await deleteExpense(id)
      onDeleted()
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
    setDeleting(null)
  }

  if (expenses.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-4xl mb-4">📋</div>
        <h2 className="text-lg font-semibold text-slate-700 mb-1">No expenses yet</h2>
        <p className="text-slate-400 text-sm">Your expense history will appear here</p>
      </div>
    )
  }

  // Group by date
  const grouped = {}
  expenses.forEach(exp => {
    const date = new Date(exp.created_at).toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric'
    })
    if (!grouped[date]) grouped[date] = []
    grouped[date].push(exp)
  })

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([date, dayExpenses]) => (
        <div key={date}>
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{date}</h3>
          <div className="space-y-2">
            {dayExpenses.map(exp => (
              <div
                key={exp.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                {/* Summary row */}
                <button
                  onClick={() => setExpanded(expanded === exp.id ? null : exp.id)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left"
                >
                  <div>
                    <div className="font-medium text-slate-700">{exp.description}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {exp.paid_by} paid
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-800">${Number(exp.total).toFixed(2)}</div>
                    <div className="text-xs text-slate-400">{expanded === exp.id ? '▲' : '▼'}</div>
                  </div>
                </button>

                {/* Expanded details */}
                {expanded === exp.id && (
                  <div className="px-4 pb-3 border-t border-slate-100">
                    {exp.items && exp.items.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {exp.items.map((item, i) => (
                          <div key={i} className="flex items-center justify-between text-sm">
                            <div className="text-slate-600">
                              {item.description || 'Item'}
                              <span className="text-slate-300 ml-2">
                                ({(item.split_among || []).join(', ')})
                              </span>
                            </div>
                            <div className="text-slate-700 font-medium">
                              ${Number(item.amount).toFixed(2)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Per-person breakdown */}
                    <div className="mt-3 pt-2 border-t border-slate-100">
                      <div className="text-xs font-semibold text-slate-400 mb-1">Each person owes:</div>
                      {PEOPLE.map(person => {
                        const owes = (exp.items || []).reduce((sum, item) => {
                          if (item.split_among?.includes(person)) {
                            return sum + Number(item.amount) / item.split_among.length
                          }
                          return sum
                        }, 0)
                        if (owes < 0.005) return null
                        return (
                          <div key={person} className="flex justify-between text-xs text-slate-500">
                            <span>{person}</span>
                            <span>${owes.toFixed(2)}</span>
                          </div>
                        )
                      })}
                    </div>

                    <button
                      onClick={() => handleDelete(exp.id)}
                      disabled={deleting === exp.id}
                      className="mt-3 text-xs text-red-400 hover:text-red-600"
                    >
                      {deleting === exp.id ? 'Deleting...' : 'Delete expense'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
