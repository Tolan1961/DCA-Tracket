import { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Send, CheckCircle } from 'lucide-react';

const goals = ['Lose Weight', 'Build Muscle', 'Athletic Performance', 'General Fitness', 'Competition Prep', 'Other'];
const trainTypes = ['In-Person', 'Online', 'Either'];

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', goal: '', trainType: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-32 text-center">
        <CheckCircle className="w-16 h-16 text-orange-500 mx-auto mb-6" />
        <h2 className="text-3xl font-bold mb-3">Message Sent!</h2>
        <p className="text-gray-400">
          Thanks {form.name || 'for reaching out'}! I'll get back to you within 24 hours to schedule your
          free consultation.
        </p>
        <button
          onClick={() => { setSubmitted(false); setForm({ name: '', email: '', phone: '', goal: '', trainType: '', message: '' }); }}
          className="mt-8 px-7 py-3 rounded-full border border-gray-700 hover:border-orange-500/50 text-gray-300 hover:text-white text-sm font-semibold transition-colors"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      <div className="text-center mb-14">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Get In Touch</h1>
        <p className="text-gray-400 max-w-xl mx-auto">
          Ready to start your transformation? Book a free consultation or ask me anything.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        {/* Contact Info */}
        <div>
          <h2 className="text-xl font-bold mb-6">Contact Information</h2>
          <ul className="space-y-5 mb-10">
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center flex-shrink-0">
                <Phone className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-white font-medium">(555) 123-4567</p>
                <p className="text-gray-500 text-sm">Mon–Fri, 7am–8pm PT</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-white font-medium">coach@fitprotraining.com</p>
                <p className="text-gray-500 text-sm">Replies within 24 hours</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-white font-medium">Los Angeles, CA</p>
                <p className="text-gray-500 text-sm">West Hollywood Studio</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center flex-shrink-0">
                <Clock className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-white font-medium">Studio Hours</p>
                <p className="text-gray-500 text-sm">Mon–Fri: 6am–9pm</p>
                <p className="text-gray-500 text-sm">Sat–Sun: 8am–5pm</p>
              </div>
            </li>
          </ul>

          <div className="card-dark p-6 rounded-xl">
            <h3 className="font-semibold mb-2 text-orange-400">Free Consultation Includes:</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              {['30-minute strategy call', 'Goal assessment & body analysis', 'Custom program overview', 'Pricing & package options'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="card-dark p-8 rounded-2xl space-y-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Full Name *</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="Jane Smith"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Email *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="jane@example.com"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Phone</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="(555) 000-0000"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Primary Goal</label>
            <select
              name="goal"
              value={form.goal}
              onChange={handleChange}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
            >
              <option value="">Select a goal...</option>
              {goals.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Training Preference</label>
            <div className="flex gap-3 flex-wrap">
              {trainTypes.map((t) => (
                <label key={t} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="trainType"
                    value={t}
                    checked={form.trainType === t}
                    onChange={handleChange}
                    className="accent-orange-500"
                  />
                  <span className="text-sm text-gray-300">{t}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Message</label>
            <textarea
              name="message"
              value={form.message}
              onChange={handleChange}
              rows={4}
              placeholder="Tell me about your goals, any injuries, or questions you have..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm transition-colors"
          >
            <Send className="w-4 h-4" /> Send Message
          </button>
          <p className="text-center text-xs text-gray-600">
            Free consultation · No commitment required
          </p>
        </form>
      </div>
    </div>
  );
}
