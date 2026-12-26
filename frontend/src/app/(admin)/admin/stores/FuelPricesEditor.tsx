'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import Checkbox from '@/components/ui/checkbox'

type FuelPrice = { grade: string; label: string; price_cents: number; is_active: boolean }

export default function FuelPricesEditor({ storeId }: { storeId: number }) {
  const [prices, setPrices] = useState<FuelPrice[]>([])
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const [grade, setGrade] = useState('')
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    api.getAdminFuelPrices(storeId).then(r => {
      if (active) {
        setPrices(r.data)
        setAmounts(Object.fromEntries(r.data.map(p => [p.grade, (p.price_cents / 100).toFixed(2)])))
      }
    })
      .catch(() => { if (active) setMessage('Could not load fuel prices.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [storeId])

  const save = async (row: FuelPrice) => {
    if (!/^[a-zA-Z0-9-]{1,30}$/.test(row.grade) || !row.label.trim() || !Number.isInteger(row.price_cents) || row.price_cents < 1) {
      setMessage('Enter a grade, label and positive price.')
      return
    }
    try {
      await api.updateAdminFuelPrice(storeId, row.grade, row)
      setPrices(old => [...old.filter(p => p.grade !== row.grade), row])
      setAmounts(old => ({ ...old, [row.grade]: (row.price_cents / 100).toFixed(2) }))
      setGrade(''); setLabel(''); setAmount(''); setMessage('Fuel price saved.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save fuel price.')
    }
  }

  return (
    <fieldset className="space-y-2 rounded-lg border p-3">
      <legend className="text-sm font-semibold">Fuel prices per litre</legend>
      {loading && <p className="text-sm">Loading prices…</p>}
      {prices.map(price => (
        <div key={price.grade} className="flex items-center gap-2 text-sm">
          <span className="flex-1">{price.label}</span>
          <input aria-label={`${price.label} price in rand`} type="number" step="0.01" value={amounts[price.grade] ?? ''}
            onChange={e => setAmounts(old => ({ ...old, [price.grade]: e.target.value }))}
            className="w-20 rounded border px-2 py-1" />
          <label className="flex items-center gap-1.5"><Checkbox size="sm" checked={price.is_active} onChange={e => setPrices(old => old.map(p => p.grade === price.grade ? { ...p, is_active: e.target.checked } : p))} /> Active</label>
          <button type="button" onClick={() => void save({ ...price, price_cents: Math.round(Number(amounts[price.grade]) * 100) })} className="text-primary">Save</button>
        </div>
      ))}
      <div className="grid grid-cols-3 gap-2">
        <input value={grade} onChange={e => setGrade(e.target.value)} placeholder="Grade ID" className="min-w-0 rounded border px-2 py-1 text-sm" />
        <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Label" className="min-w-0 rounded border px-2 py-1 text-sm" />
        <input value={amount} onChange={e => setAmount(e.target.value)} type="number" step="0.01" placeholder="R / litre" className="min-w-0 rounded border px-2 py-1 text-sm" />
      </div>
      <button type="button" onClick={() => void save({ grade: grade.trim(), label: label.trim(), price_cents: Math.round(Number(amount) * 100), is_active: true })} className="text-sm font-semibold text-primary">Add grade</button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </fieldset>
  )
}
