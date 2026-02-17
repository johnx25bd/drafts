import { PEOPLE } from './db'

/**
 * Calculate how much each person paid and owes across all expenses.
 * Returns { balances: { name: net }, settlements: [{ from, to, amount }] }
 */
export function calculateSettlement(expenses) {
  // Track total paid and total owed per person
  const paid = {}
  const owed = {}
  PEOPLE.forEach(p => { paid[p] = 0; owed[p] = 0 })

  for (const expense of expenses) {
    // Who paid
    paid[expense.paid_by] = (paid[expense.paid_by] || 0) + Number(expense.total)

    // Who owes what (from items)
    if (expense.items && expense.items.length > 0) {
      for (const item of expense.items) {
        const splitAmong = item.split_among || []
        if (splitAmong.length === 0) continue
        const perPerson = Number(item.amount) / splitAmong.length
        for (const person of splitAmong) {
          owed[person] = (owed[person] || 0) + perPerson
        }
      }
    }
  }

  // Net balance: positive = owed money, negative = owes money
  const balances = {}
  PEOPLE.forEach(p => {
    balances[p] = Math.round((paid[p] - owed[p]) * 100) / 100
  })

  // Calculate minimum settlements
  const settlements = minimumSettlements(balances)

  return { paid, owed, balances, settlements }
}

function minimumSettlements(balances) {
  const settlements = []

  // Create mutable copy
  const nets = {}
  Object.keys(balances).forEach(p => { nets[p] = balances[p] })

  // Iteratively settle: biggest debtor pays biggest creditor
  const MAX_ITER = 10
  for (let i = 0; i < MAX_ITER; i++) {
    const debtors = Object.entries(nets)
      .filter(([, v]) => v < -0.005)
      .sort((a, b) => a[1] - b[1]) // most negative first

    const creditors = Object.entries(nets)
      .filter(([, v]) => v > 0.005)
      .sort((a, b) => b[1] - a[1]) // most positive first

    if (debtors.length === 0 || creditors.length === 0) break

    const [debtor, debtAmt] = debtors[0]
    const [creditor, creditAmt] = creditors[0]

    const amount = Math.min(Math.abs(debtAmt), creditAmt)
    const rounded = Math.round(amount * 100) / 100

    if (rounded > 0) {
      settlements.push({ from: debtor, to: creditor, amount: rounded })
    }

    nets[debtor] += amount
    nets[creditor] -= amount
  }

  return settlements
}

/**
 * Format a dollar amount nicely
 */
export function formatMoney(amount) {
  return '$' + Math.abs(amount).toFixed(2)
}
