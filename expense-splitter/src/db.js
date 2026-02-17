import { createClient } from '@supabase/supabase-js'

const PEOPLE = ['Frog', 'John', 'Jessie']
const EXPENSES_KEY = 'expense-splitter-expenses'
const SETTINGS_KEY = 'expense-splitter-settings'

// --- Settings ---
export function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
  } catch {
    return {}
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export { PEOPLE }

// --- Supabase client (lazy init) ---
let _supabase = null
function getSupabase() {
  const { supabaseUrl, supabaseKey } = getSettings()
  if (!supabaseUrl || !supabaseKey) return null
  if (!_supabase) {
    _supabase = createClient(supabaseUrl, supabaseKey)
  }
  return _supabase
}

export function resetSupabaseClient() {
  _supabase = null
}

export function isSupabaseConfigured() {
  const { supabaseUrl, supabaseKey } = getSettings()
  return !!(supabaseUrl && supabaseKey)
}

// --- localStorage backend ---
function localGetExpenses() {
  try {
    return JSON.parse(localStorage.getItem(EXPENSES_KEY) || '[]')
  } catch {
    return []
  }
}

function localAddExpense(expense) {
  const expenses = localGetExpenses()
  const newExpense = {
    ...expense,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  }
  expenses.unshift(newExpense)
  localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses))
  return newExpense
}

function localDeleteExpense(id) {
  const expenses = localGetExpenses().filter(e => e.id !== id)
  localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses))
}

// --- Supabase backend ---
async function supabaseGetExpenses() {
  const sb = getSupabase()
  const { data, error } = await sb
    .from('expenses')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

async function supabaseAddExpense(expense) {
  const sb = getSupabase()
  const { data, error } = await sb
    .from('expenses')
    .insert({
      description: expense.description,
      paid_by: expense.paid_by,
      total: expense.total,
      items: expense.items,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

async function supabaseDeleteExpense(id) {
  const sb = getSupabase()
  const { error } = await sb.from('expenses').delete().eq('id', id)
  if (error) throw error
}

// --- Unified API ---
export async function getExpenses() {
  if (isSupabaseConfigured()) {
    return supabaseGetExpenses()
  }
  return localGetExpenses()
}

export async function addExpense(expense) {
  if (isSupabaseConfigured()) {
    return supabaseAddExpense(expense)
  }
  return localAddExpense(expense)
}

export async function deleteExpense(id) {
  if (isSupabaseConfigured()) {
    return supabaseDeleteExpense(id)
  }
  return localDeleteExpense(id)
}
