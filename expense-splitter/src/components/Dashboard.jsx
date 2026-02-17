import { PEOPLE } from '../db'
import { calculateSettlement, formatMoney } from '../settlement'

export default function Dashboard({ expenses }) {
  const { paid, owed, balances, settlements } = calculateSettlement(expenses)

  if (expenses.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">$</div>
        <h2 className="text-xl font-semibold text-slate-700 mb-2">No expenses yet</h2>
        <p className="text-slate-400">Tap the + tab to add your first expense</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Settlement Summary */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Who Owes Whom</h2>
        {settlements.length === 0 ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center text-green-700 font-medium">
            All settled up!
          </div>
        ) : (
          <div className="space-y-2">
            {settlements.map((s, i) => (
              <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-700">{s.from}</span>
                  <span className="text-slate-400 mx-2">pays</span>
                  <span className="font-semibold text-slate-700">{s.to}</span>
                </div>
                <div className="text-lg font-bold text-indigo-600">{formatMoney(s.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Per-Person Balances */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Balances</h2>
        <div className="space-y-2">
          {PEOPLE.map(person => {
            const net = balances[person]
            const isPositive = net > 0.005
            const isNegative = net < -0.005
            return (
              <div key={person} className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-slate-700">{person}</span>
                  <span className={`font-bold ${isPositive ? 'text-green-600' : isNegative ? 'text-red-500' : 'text-slate-400'}`}>
                    {isPositive ? '+' : ''}{formatMoney(net)}
                    {isNegative && <span className="text-xs font-normal ml-1">owes</span>}
                    {isPositive && <span className="text-xs font-normal ml-1">owed</span>}
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  Paid {formatMoney(paid[person])} · Owes {formatMoney(owed[person])}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Total Spent */}
      <section className="text-center text-slate-400 text-sm pb-4">
        Total group spending: <span className="font-semibold text-slate-600">{formatMoney(Object.values(paid).reduce((a, b) => a + b, 0))}</span>
      </section>
    </div>
  )
}
