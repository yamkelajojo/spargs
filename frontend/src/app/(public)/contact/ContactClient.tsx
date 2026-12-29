'use client'



import { useState } from 'react'

import StoresClient from '../stores/StoresClient'

import { motion } from 'motion/react'

import { Send, MapPin, Phone, Mail, Loader2, CheckCircle } from '@/components/icons'

import { api, ApiError } from '@/lib/api'



export default function ContactClient() {

  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' })

  const [sending, setSending] = useState(false)

  const [success, setSuccess] = useState(false)

  const [error, setError] = useState('')



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault()

    setSending(true)

    setError('')

    setSuccess(false)

    try {

      await api.submitContact({ name: form.name, email: form.email, subject: form.subject || undefined, message: form.message })

      setSuccess(true)

      setForm({ name: '', email: '', phone: '', subject: '', message: '' })

    } catch (err) {

      const msg = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Something went wrong.'

      setError(msg)

    } finally {

      setSending(false)

    }

  }



  return (

    <>

      <div className="max-w-6xl mx-auto px-4 py-8">

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

          <h1 className="font-display text-2xl sm:text-4xl font-bold mb-2">Contact Us</h1>

          <p className="text-gray-500 mb-12">We&apos;d love to hear from you. Get in touch with our team.</p>

        </motion.div>



        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">

          <motion.div

            initial={{ opacity: 0, x: -20 }}

            animate={{ opacity: 1, x: 0 }}

            className="lg:col-span-3"

          >

            {success ? (

              <motion.div

                initial={{ opacity: 0, scale: 0.95 }}

                animate={{ opacity: 1, scale: 1 }}

                className="bg-green-50 rounded-xl p-8 text-center"

              >

                <CheckCircle size={40} className="text-green-600 mx-auto mb-3" />

                <h2 className="font-display text-base sm:text-xl font-bold text-green-800 mb-2">Message Sent!</h2>

                <p className="text-green-600 text-sm">We&apos;ll get back to you as soon as possible.</p>

              </motion.div>

            ) : (

              <form onSubmit={handleSubmit} className="space-y-4">

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div>

                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Name *</label>

                    <input

                      id="name"

                      required

                      value={form.name}

                      onChange={e => setForm(p => ({ ...p, name: e.target.value }))}

                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"

                      placeholder="Your name"

                    />

                  </div>

                  <div>

                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email *</label>

                    <input

                      id="email"

                      type="email"

                      required

                      value={form.email}

                      onChange={e => setForm(p => ({ ...p, email: e.target.value }))}

                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"

                      placeholder="your@email.com"

                    />

                  </div>

                </div>

                <div>

                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">Phone</label>

                  <input

                    id="phone"

                    value={form.phone}

                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}

                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"

                    placeholder="+27 00 000 0000"

                  />

                </div>

                <div>

                  <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">Subject</label>

                  <input

                    id="subject"

                    value={form.subject}

                    onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}

                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"

                    placeholder="How can we help? (optional)"

                  />

                </div>

                <div>

                  <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">Message *</label>

                  <textarea

                    id="message"

                    required

                    rows={5}

                    value={form.message}

                    onChange={e => setForm(p => ({ ...p, message: e.target.value }))}

                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none resize-none"

                    placeholder="Tell us more..."

                  />

                </div>

                {error && <p className="text-sm text-foreground">{error}</p>}

                <motion.button

                  type="submit"

                  disabled={sending}

                  whileTap={{ scale: 0.98 }}

                  className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"

                >

                  {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}

                  {sending ? 'Sending...' : 'Send Message'}

                </motion.button>

              </form>

            )}

          </motion.div>



          <motion.div

            initial={{ opacity: 0, x: 20 }}

            animate={{ opacity: 1, x: 0 }}

            transition={{ delay: 0.1 }}

            className="lg:col-span-2 space-y-6"

          >

            <div className="bg-gray-50 rounded-xl p-6 space-y-3">

              <h2 className="font-display text-base sm:text-lg font-semibold">Our Details</h2>

              <div className="space-y-3 text-sm">

                <div className="flex items-start gap-3">

                  <MapPin size={16} className="text-primary mt-0.5" />

                  <span className="text-gray-600">Kokstad, South Africa</span>

                </div>

                <div className="flex items-start gap-3">

                  <Phone size={16} className="text-primary mt-0.5" />

                  <a href="tel:0437117500" className="text-gray-600 hover:text-primary">043 711 7500</a>

                </div>

                <div className="flex items-start gap-3">

                  <Mail size={16} className="text-primary mt-0.5" />

                  <a href="mailto:info@spargsgroup.co.za" className="text-gray-600 hover:text-primary">info@spargsgroup.co.za</a>

                </div>

              </div>

            </div>

            <p className="text-sm leading-relaxed text-gray-600">For store-specific availability and trading hours, please call our team.</p>

          </motion.div>

        </div>

      </div>

      <StoresClient />

    </>

  )

}

