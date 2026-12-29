'use client'

import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '@/lib/api'
import { Modal, ModalContent, ModalDescription, ModalTitle } from '@/components/ui/modal'
import { Plus, Image, X } from '@/components/icons'
import { toast } from 'sonner'

type Option = { label: string; barcode: string; price: string }
type Preview = { token: string; original_url: string; cutout_url: string; cutout_metadata: Record<string, unknown> }

export function AddStoreItemModal({ storeSelected, canPublish }: { storeSelected: boolean; canPublish: boolean }) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<'details' | 'image' | 'review'>('details')
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [department, setDepartment] = useState('grocery')
  const [description, setDescription] = useState('')
  const [unit, setUnit] = useState('each')
  const [price, setPrice] = useState('')
  const [tags, setTags] = useState('')
  const [ageRestricted, setAgeRestricted] = useState(false)
  const [options, setOptions] = useState<Option[]>([{ label: 'Standard', barcode: '', price: '' }])
  const [preview, setPreview] = useState<Preview | null>(null)
  const queryClient = useQueryClient()
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: () => api.getCategories().then(r => r.data), enabled: open })
  const imageMutation = useMutation({
    mutationFn: (file: File) => api.previewProductImage(file).then(r => r.data),
    onSuccess: (value) => { setPreview(value); setStep('review') },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Could not prepare the image preview.'),
  })
  const createMutation = useMutation({
    mutationFn: () => api.createSharedProduct({
      image_upload_token: preview!.token,
      category_id: Number(categoryId), department, name: name.trim(), description: description.trim() || undefined,
      unit: unit.trim(), price: Number(price), age_restricted: ageRestricted,
      tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
      variants: options.map(option => ({ label: option.label.trim(), barcode: option.barcode.trim() || undefined, price_override: option.price.trim() ? Number(option.price) : null })),
    }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['store-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(`${result.data.length} product option${result.data.length === 1 ? '' : 's'} published to active stores`)
      reset()
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Could not publish this product.'),
  })

  const detailsValid = useMemo(() => name.trim().length >= 2 && !!categoryId && unit.trim().length > 0 && Number(price) > 0 && options.length > 0 && options.every(option => option.label.trim().length > 0), [name, categoryId, unit, price, options])

  const reset = () => {
    setOpen(false); setStep('details'); setName(''); setCategoryId(''); setDepartment('grocery'); setDescription('')
    setUnit('each'); setPrice(''); setTags(''); setAgeRestricted(false); setOptions([{ label: 'Standard', barcode: '', price: '' }]); setPreview(null)
  }

  if (!canPublish) return null

  return <>
    <button disabled={!storeSelected} onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50">
      <Plus size={16} /> Add store item
    </button>
    <Modal open={open} onOpenChange={(next) => { if (!next && !imageMutation.isPending && !createMutation.isPending) reset() }}>
      <ModalContent className="w-[min(48rem,calc(100vw-1.5rem))] max-h-[92vh] overflow-y-auto p-0">
        <div className="border-b border-gray-100 px-6 py-5">
          <ModalTitle className="text-xl font-semibold text-gray-900">Add a store item</ModalTitle>
          <ModalDescription className="mt-1 text-sm text-gray-500">One shared product is added to every active store. Stores can change availability independently.</ModalDescription>
          <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-medium">
            {(['details', 'image', 'review'] as const).map((value, index) => <div key={value} className={`rounded-lg px-3 py-2 text-center ${step === value ? 'bg-primary/10 text-primary' : 'bg-gray-50 text-gray-400'}`}>{index + 1}. {value === 'details' ? 'Product details' : value === 'image' ? 'Photo cutout' : 'Preview and publish'}</div>)}
          </div>
        </div>

        {step === 'details' && <div className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name" required><input value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="e.g. Cotton crew neck T-shirt" /></Field>
            <Field label="Category" required><select value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="">Choose a category</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
            <Field label="Department" required><select value={department} onChange={e => setDepartment(e.target.value)}>{[['grocery','Grocery'],['nxiba','Nxiba'],['sella','Sella'],['homeware','Homeware'],['fuel','Fuel']].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
            <Field label="Unit / size description" required><input value={unit} onChange={e => setUnit(e.target.value)} maxLength={50} placeholder="each, 500 g, pair" /></Field>
            <Field label="Shared regular price (R)" required><input type="number" min="0.01" step="0.01" value={price} onChange={e => setPrice(e.target.value)} /></Field>
            <Field label="Search tags"><input value={tags} onChange={e => setTags(e.target.value)} placeholder="comma, separated, words" /></Field>
          </div>
          <Field label="Description"><textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={3000} placeholder="Describe the item clearly for customers" /></Field>
          <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-3 text-sm"><input type="checkbox" checked={ageRestricted} onChange={e => setAgeRestricted(e.target.checked)} className="mt-0.5" /><span><b>Age restricted</b><span className="block text-xs text-gray-500">Customers must confirm their age at checkout.</span></span></label>
          <section className="rounded-xl border border-gray-200 p-4">
            <div className="mb-3 flex items-center justify-between"><div><h3 className="text-sm font-semibold">Size or colour options</h3><p className="text-xs text-gray-500">Every option gets its own generated item code. Barcode is optional.</p></div><button type="button" onClick={() => setOptions(prev => [...prev, { label: '', barcode: '', price: '' }])} className="rounded-lg border px-3 py-2 text-xs font-semibold">Add option</button></div>
            <div className="space-y-2">{options.map((option, index) => <div key={index} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
              <input aria-label={`Option ${index + 1} name`} value={option.label} onChange={e => setOptions(prev => prev.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} placeholder="Option label" maxLength={60} />
              <input aria-label={`Option ${index + 1} barcode`} value={option.barcode} onChange={e => setOptions(prev => prev.map((item, i) => i === index ? { ...item, barcode: e.target.value } : item))} placeholder="Barcode (optional)" maxLength={80} />
              <input aria-label={`Option ${index + 1} price override`} type="number" min="0.01" step="0.01" value={option.price} onChange={e => setOptions(prev => prev.map((item, i) => i === index ? { ...item, price: e.target.value } : item))} placeholder="Price override" />
              <button type="button" aria-label="Remove option" disabled={options.length === 1} onClick={() => setOptions(prev => prev.filter((_, i) => i !== index))} className="rounded-lg p-2 text-gray-400 hover:text-red-600 disabled:opacity-30"><X size={16} /></button>
            </div>)}</div>
          </section>
          <div className="flex justify-end"><button disabled={!detailsValid} onClick={() => setStep('image')} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Continue to photo</button></div>
        </div>}

        {step === 'image' && <div className="p-6">
          <div className="rounded-2xl border-2 border-dashed border-gray-200 p-8 text-center">
            <Image size={28} className="mx-auto text-primary" />
            <h3 className="mt-3 font-semibold">Upload a clear product photo</h3>
            <p className="mt-1 text-sm text-gray-500">JPG, PNG or WebP. Use a square photo at least 400 × 400 px, with one product clearly visible.</p>
            <label className="mt-5 inline-flex cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white">
              {imageMutation.isPending ? 'Preparing cutout…' : preview ? 'Upload another photo' : 'Choose photo'}
              <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={imageMutation.isPending} onChange={event => { const file = event.target.files?.[0]; if (file) imageMutation.mutate(file); event.currentTarget.value = '' }} />
            </label>
          </div>
          <div className="mt-5 flex justify-between"><button onClick={() => setStep('details')} className="rounded-xl border px-4 py-2.5 text-sm">Back</button>{preview && <button onClick={() => setStep('review')} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white">Review cutout</button>}</div>
        </div>}

        {step === 'review' && preview && <div className="p-6">
          <p className="text-sm text-gray-600">Check both images. The original appears in the shop; the transparent cutout can be used in banners.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <PreviewCard title="Shop photo" src={preview.original_url} />
            <PreviewCard title="Transparent banner cutout" src={preview.cutout_url} transparent />
          </div>
          <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm">
            <b>{name}</b>
            <p className="mt-1 text-gray-500">R{Number(price).toFixed(2)} shared price · Available in all active stores</p>
            <ul className="mt-3 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
              {options.map((option, index) => <li key={index} className="flex items-center justify-between gap-3 px-3 py-2 text-xs"><span>{option.label}</span><span className="text-gray-500">R{Number(option.price || price).toFixed(2)}{option.barcode ? ` · Barcode ${option.barcode}` : ' · No barcode'}</span></li>)}
            </ul>
            <p className="mt-3 text-xs text-gray-500">If the cutout edge looks wrong, retry with a clearer photo before publishing.</p>
          </div>
          <div className="mt-5 flex justify-between"><button onClick={() => setStep('image')} className="rounded-xl border px-4 py-2.5 text-sm">Retry photo</button><button disabled={createMutation.isPending} onClick={() => createMutation.mutate()} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{createMutation.isPending ? 'Publishing…' : 'Approve and publish'}</button></div>
        </div>}
      </ModalContent>
    </Modal>
  </>
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="block text-xs font-semibold text-gray-700">{label}{required && <span className="text-red-500"> *</span>}<span className="mt-1.5 block [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-gray-200 [&_input]:px-3 [&_input]:py-2.5 [&_input]:text-sm [&_input]:outline-none [&_select]:w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-gray-200 [&_select]:px-3 [&_select]:py-2.5 [&_select]:text-sm [&_textarea]:w-full [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:border-gray-200 [&_textarea]:px-3 [&_textarea]:py-2.5 [&_textarea]:text-sm">{children}</span></label>
}

function PreviewCard({ title, src, transparent = false }: { title: string; src: string; transparent?: boolean }) {
  return <div><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3><div className={`flex h-64 items-center justify-center overflow-hidden rounded-xl border border-gray-200 p-4 ${transparent ? 'bg-[linear-gradient(45deg,#e5e7eb_25%,transparent_25%),linear-gradient(-45deg,#e5e7eb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e5e7eb_75%),linear-gradient(-45deg,transparent_75%,#e5e7eb_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px]' : 'bg-gray-50'}`}><img src={src} alt={title} className="max-h-full max-w-full object-contain" /></div></div>
}
