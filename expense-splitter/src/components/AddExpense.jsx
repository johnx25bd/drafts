import { useState } from 'react'
import { PEOPLE, addExpense, getSettings } from '../db'
import VoiceInput from './VoiceInput'
import ReceiptScanner from './ReceiptScanner'

const EMPTY_ITEM = { description: '', amount: '', split_among: [...PEOPLE] }

export default function AddExpense({ onSaved }) {
  const [paidBy, setPaidBy] = useState('')
  const [description, setDescription] = useState('')
  const [items, setItems] = useState([{ ...EMPTY_ITEM }])
  const [saving, setSaving] = useState(false)
  const [mode, setMode] = useState('manual') // manual | voice | camera

  const total = items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)

  const updateItem = (index, field, value) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item))
  }

  const togglePersonOnItem = (index, person) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== index) return item
      const has = item.split_among.includes(person)
      return {
        ...item,
        split_among: has
          ? item.split_among.filter(p => p !== person)
          : [...item.split_among, person]
      }
    }))
  }

  const addItem = () => {
    setItems(prev => [...prev, { ...EMPTY_ITEM, split_among: [...PEOPLE] }])
  }

  const removeItem = (index) => {
    if (items.length === 1) return
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    if (!paidBy) return alert('Select who paid')
    if (!description.trim()) return alert('Add a description')
    if (total <= 0) return alert('Add at least one item with an amount')

    const validItems = items
      .filter(item => parseFloat(item.amount) > 0 && item.split_among.length > 0)
      .map(item => ({
        description: item.description || 'Item',
        amount: parseFloat(parseFloat(item.amount).toFixed(2)),
        split_among: item.split_among,
      }))

    if (validItems.length === 0) return alert('Add at least one valid item')

    setSaving(true)
    try {
      await addExpense({
        description: description.trim(),
        paid_by: paidBy,
        total: parseFloat(total.toFixed(2)),
        items: validItems,
      })
      onSaved()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
    setSaving(false)
  }

  // Handle voice transcript - try AI parsing or use as description
  const handleVoiceResult = async (transcript) => {
    const settings = getSettings()
    if (settings.aiApiKey) {
      try {
        const parsed = await parseWithAI(transcript, settings.aiApiKey)
        if (parsed) {
          if (parsed.paid_by) setPaidBy(parsed.paid_by)
          if (parsed.description) setDescription(parsed.description)
          if (parsed.items?.length) setItems(parsed.items.map(it => ({
            description: it.description || '',
            amount: String(it.amount || ''),
            split_among: it.split_among || [...PEOPLE],
          })))
          setMode('manual')
          return
        }
      } catch (e) {
        console.error('AI parse failed, using transcript as description', e)
      }
    }
    setDescription(transcript)
    setMode('manual')
  }

  // Handle receipt scan result
  const handleReceiptResult = (parsed) => {
    if (parsed.description) setDescription(parsed.description)
    if (parsed.items?.length) {
      setItems(parsed.items.map(it => ({
        description: it.description || '',
        amount: String(it.amount || ''),
        split_among: it.split_among || [...PEOPLE],
      })))
    }
    setMode('manual')
  }

  if (mode === 'voice') {
    return <VoiceInput onResult={handleVoiceResult} onCancel={() => setMode('manual')} />
  }

  if (mode === 'camera') {
    return <ReceiptScanner onResult={handleReceiptResult} onCancel={() => setMode('manual')} />
  }

  return (
    <div className="space-y-5">
      {/* Input mode buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('voice')}
          className="flex-1 bg-white border border-slate-200 rounded-xl py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 active:bg-slate-100"
        >
          🎤 Voice
        </button>
        <button
          onClick={() => setMode('camera')}
          className="flex-1 bg-white border border-slate-200 rounded-xl py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 active:bg-slate-100"
        >
          📷 Receipt
        </button>
      </div>

      {/* Who paid */}
      <div>
        <label className="text-sm font-semibold text-slate-500 uppercase tracking-wide block mb-2">Who paid?</label>
        <div className="flex gap-2">
          {PEOPLE.map(person => (
            <button
              key={person}
              onClick={() => setPaidBy(person)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                paidBy === person
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {person}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="text-sm font-semibold text-slate-500 uppercase tracking-wide block mb-2">What for?</label>
        <input
          type="text"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Dinner, groceries, gas..."
          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
        />
      </div>

      {/* Items */}
      <div>
        <label className="text-sm font-semibold text-slate-500 uppercase tracking-wide block mb-2">Items</label>
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={item.description}
                  onChange={e => updateItem(index, 'description', e.target.value)}
                  placeholder="Item name"
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 text-sm">$</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={item.amount}
                    onChange={e => updateItem(index, 'amount', e.target.value)}
                    placeholder="0.00"
                    className="w-24 border border-slate-200 rounded-lg pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                {items.length > 1 && (
                  <button
                    onClick={() => removeItem(index)}
                    className="text-slate-300 hover:text-red-400 px-1 text-lg"
                  >
                    ×
                  </button>
                )}
              </div>
              {/* Split among */}
              <div className="flex gap-1.5">
                <span className="text-xs text-slate-400 py-1">Split:</span>
                {PEOPLE.map(person => (
                  <button
                    key={person}
                    onClick={() => togglePersonOnItem(index, person)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      item.split_among.includes(person)
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {person}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addItem}
          className="mt-2 w-full py-2 border-2 border-dashed border-slate-200 rounded-xl text-sm text-slate-400 hover:border-indigo-300 hover:text-indigo-400"
        >
          + Add item
        </button>
      </div>

      {/* Total & Save */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
        <span className="text-slate-500 font-medium">Total</span>
        <span className="text-xl font-bold text-slate-800">${total.toFixed(2)}</span>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-indigo-500 text-white font-semibold py-3.5 rounded-xl hover:bg-indigo-600 active:bg-indigo-700 disabled:opacity-50 transition-colors shadow-md"
      >
        {saving ? 'Saving...' : 'Save Expense'}
      </button>
    </div>
  )
}

// AI parsing helper (uses Claude API)
async function parseWithAI(text, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: `Parse this expense description into structured data. The people involved are: Frog, John, Jessie.

Text: "${text}"

Return JSON only (no markdown) with this structure:
{
  "paid_by": "person name who paid (Frog, John, or Jessie)",
  "description": "short description of the expense",
  "items": [
    { "description": "item name", "amount": 12.50, "split_among": ["Frog", "John"] }
  ]
}

If you can't determine who paid, omit paid_by. If items aren't specified, create one item with the total split among everyone mentioned. Amounts should be numbers.`
      }],
    }),
  })

  if (!response.ok) throw new Error('AI request failed')
  const data = await response.json()
  const content = data.content?.[0]?.text
  if (!content) throw new Error('No response from AI')

  return JSON.parse(content)
}
