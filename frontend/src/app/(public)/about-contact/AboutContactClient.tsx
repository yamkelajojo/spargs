'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Send, MapPin, Phone, Mail, Clock, Loader2, CheckCircle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { fadeUp, stagger } from '@/lib/motion/variants';
import CommunitySection from '@/components/CommunitySection';
import WritingText from '@/components/WritingText';
import CurvyUnderline from '@/components/CurvyUnderline';
import StoreCard from '@/components/StoreCard';

// ---- Stores data (matching Store type) ----
const stores = [
  {
    id: 1,
    slug: 'berea',
    name: 'Canna Collective Berea',
    address: '123 Berea Road, Berea, Durban',
    city: 'Durban',
    email: 'info@cannacollective.club',
    phone: '(031) 201-1234',
    hours: 'Mon–Sat 7am–8pm, Sun 8am–6pm',
    latitude: -29.85,
    longitude: 31.02,
    delivery_radius_km: 15,
    trading_hours: { weekday: 'Mon–Sat 7am–8pm', weekend: 'Sun 8am–6pm' },
    image: '/placeholder-store-1.jpg',
    logo: '',
    is_active: true,
    rating: 4.5,
    members: 1200,
  },
  {
    id: 2,
    slug: 'umbilo',
    name: 'Canna Collective Umbilo',
    address: '45 Umbilo Road, Durban Central',
    city: 'Durban',
    email: 'info@cannacollective.club',
    phone: '(031) 202-5678',
    hours: 'Mon–Sat 7am–8pm, Sun 8am–6pm',
    latitude: -29.87,
    longitude: 30.98,
    delivery_radius_km: 12,
    trading_hours: { weekday: 'Mon–Sat 7am–8pm', weekend: 'Sun 8am–6pm' },
    image: '/placeholder-store-2.jpg',
    logo: '',
    is_active: true,
    rating: 4.7,
    members: 950,
  },
  {
    id: 3,
    slug: 'phoenix',
    name: 'Canna Collective Phoenix',
    address: '78 Phoenix Highway, Phoenix, Durban',
    city: 'Durban',
    email: 'info@cannacollective.club',
    phone: '(031) 203-9012',
    hours: 'Mon–Sat 7am–8pm, Sun 8am–6pm',
    latitude: -29.90,
    longitude: 31.05,
    delivery_radius_km: 18,
    trading_hours: { weekday: 'Mon–Sat 7am–8pm', weekend: 'Sun 8am–6pm' },
    image: '/placeholder-store-3.jpg',
    logo: '',
    is_active: true,
    rating: 4.3,
    members: 800,
  },
];

export default function AboutContactClient() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setSuccess(false);
    try {
      await api.submitContact({ name: form.name, email: form.email, subject: form.subject || undefined, message: form.message });
      setSuccess(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Something went wrong.';
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* ==========================================
         HEADER / STORY SECTION
         ========================================== */}
      <section className="relative bg-gray-100 overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 py-12 md:py-16 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} variants={stagger}>
            <motion.h1
              variants={fadeUp}
              className="font-display text-2xl sm:text-4xl md:text-5xl font-bold text-yellow-500 leading-tight"
            >
              Our Story
              <CurvyUnderline
                width={180}
                thickness={3}
                className="mx-auto mt-3"
              />
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-4 text-gray-600 max-w-2xl mx-auto leading-relaxed"
            >
              Canna Collective is a private members&apos; collective for adults 18 and over — cannabis edibles, drinks and oils, delivered to members across Durban.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* ==========================================
         WHO WE ARE SECTION (no timeline)
         ========================================== */}
      <section className="max-w-4xl mx-auto px-4 py-12">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-display text-lg sm:text-2xl font-bold mb-6 text-gray-800"
        >
          Who We Are
        </motion.h2>
        <div className="space-y-4 text-gray-600 leading-relaxed text-sm">
          <WritingText
            text="Canna Collective is a Durban members' collective for adults 18 and over. We distribute cannabis edibles, drinks and oils to registered members through our stores and Rider delivery service."
            mode="word"
            speed={35}
            trigger
          />
          <WritingText
            text="Membership is free and identity-verified: every member is 18 or older, and every allocation is recorded for compliance. Whether you visit us in-store or order through our app, you are buying into the collective, not off a public shelf."
            mode="word"
            speed={30}
            delay={300}
            trigger
          />
          <WritingText
            text="We are proudly South African — rooted in Durban, built by locals, and driven by a passion for discretion and quality. Our motorbike Rider delivery service means your order arrives fast, to your door, for members only."
            mode="word"
            speed={28}
            delay={600}
            trigger
          />
        </div>
      </section>

      {/* ==========================================
         STORE DETAILS SECTION
         ========================================== */}
      <section className="mt-12 bg-gray-50 rounded-xl p-6 md:p-8 space-y-4">
        <h2 className="font-display font-semibold text-base sm:text-lg mb-2">Our Details</h2>
        <div className="space-y-3 text-sm">
          <div className="flex items-start gap-3">
            <MapPin size={16} className="text-yellow-500 mt-0.5" />
            <span className="text-gray-600">Durban, South Africa</span>
          </div>
          <div className="flex items-start gap-3">
            <Phone size={16} className="text-yellow-500 mt-0.5" />
            <span className="text-gray-600">(031) 000-0000</span>
          </div>
          <div className="flex items-start gap-3">
            <Mail size={16} className="text-yellow-500 mt-0.5" />
            <span className="text-gray-600">info@cannacollective.club</span>
          </div>
          <div className="flex items-start gap-3">
            <Clock size={16} className="text-yellow-500 mt-0.5" />
            <span className="text-gray-600">Mon–Sat 7am–8pm<br />Sun 8am–6pm</span>
          </div>
        </div>
      </section>

      {/* ==========================================
         STORES LIST SECTION
         ========================================== */}
      <section className="mt-12">
        <h2 className="font-display font-semibold text-base sm:text-lg mb-6">Our Stores</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stores.map(store => (
            <StoreCard key={store.id} store={store} />
          ))}
        </div>
      </section>

      {/* ==========================================
         CONTACT FORM SECTION
         ========================================== */}
      <section className="mt-12">
        <div className="max-w-md">
          {success ? (
            <div className="bg-green-500 text-white rounded-xl p-8 text-center">
              <CheckCircle size={40} className="text-white mx-auto mb-3" />
              <h2 className="font-display text-base sm:text-xl font-bold text-white mb-2">Message Sent!</h2>
              <p className="text-white text-sm">We&apos;ll get back to you as soon as possible.</p>
            </div>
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
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus-yellow-500 focus:border-yellow-500 outline-none"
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
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus-yellow-500 focus:border-yellow-500 outline-none"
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
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus-yellow-500 focus:border-yellow-500 outline-none"
                  placeholder="(031) 000-0000"
                />
              </div>
              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <input
                  id="subject"
                  value={form.subject}
                  onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus-yellow-500 focus:border-yellow-500 outline-none"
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
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus-yellow-500 focus:border-yellow-500 outline-none resize-none"
                  placeholder="Tell us more..."
                ></textarea>
              </div>
              {error && <p className="text-sm text-yellow-500">{error}</p>}
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 bg-yellow-500 text-black px-6 py-2.5 rounded-lg font-medium hover:bg-yellow-400 transition-colors disabled:opacity-60"
              >
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
