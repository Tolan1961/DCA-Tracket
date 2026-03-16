import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle, Star, Zap, Target, Users } from 'lucide-react';

const stats = [
  { value: '500+', label: 'Clients Transformed' },
  { value: '8', label: 'Years Experience' },
  { value: '98%', label: 'Client Retention' },
  { value: '15+', label: 'Certifications' },
];

const features = [
  { icon: <Target className="w-6 h-6 text-orange-500" />, title: 'Goal-Oriented Plans', desc: 'Every program is tailored to your specific goals, body type, and lifestyle.' },
  { icon: <Zap className="w-6 h-6 text-orange-500" />, title: 'High-Intensity Workouts', desc: 'Science-backed training protocols that maximize results in minimum time.' },
  { icon: <Users className="w-6 h-6 text-orange-500" />, title: '1-on-1 Coaching', desc: 'Direct access to your trainer for guidance, accountability, and motivation.' },
];

const highlights = [
  'Custom workout programming',
  'Nutrition & meal planning',
  'Progress tracking & analytics',
  'Flexible scheduling options',
  'Online & in-person sessions',
  '24/7 support & check-ins',
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 py-24 md:py-36">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-orange-600/8 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 text-center">
          <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500/10 text-orange-400 text-sm font-medium border border-orange-500/20 mb-6">
            #1 Personal Training in LA
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6">
            Transform Your Body.<br />
            <span className="text-orange-500">Change Your Life.</span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-10">
            Expert personal training designed around you. Whether you want to lose weight, build
            muscle, or boost performance — we'll get you there.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-semibold text-base transition-colors"
            >
              Start Your Journey <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full border border-gray-700 hover:border-orange-500/50 text-gray-300 hover:text-white font-semibold text-base transition-colors"
            >
              View Services
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-900 border-y border-gray-800 py-10">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map(({ value, label }) => (
            <div key={label}>
              <div className="text-3xl md:text-4xl font-extrabold text-orange-500">{value}</div>
              <div className="text-gray-400 text-sm mt-1">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose FitPro?</h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            We combine cutting-edge methodology with personalized attention to deliver real,
            lasting results.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {features.map(({ icon, title, desc }) => (
            <div key={title} className="card-dark p-8 hover:border-orange-500/30 transition-colors">
              <div className="mb-4">{icon}</div>
              <h3 className="text-lg font-semibold mb-2">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Highlights + CTA */}
      <section className="bg-gray-900 border-y border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Everything You Need to <span className="text-orange-500">Succeed</span>
            </h2>
            <ul className="space-y-3">
              {highlights.map((item) => (
                <li key={item} className="flex items-center gap-3 text-gray-300 text-sm">
                  <CheckCircle className="w-5 h-5 text-orange-500 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card-dark p-8 text-center">
            <Star className="w-10 h-10 text-orange-500 mx-auto mb-4" />
            <p className="text-gray-300 text-base italic mb-6">
              "Working with FitPro completely changed my relationship with fitness. I lost 40 lbs
              in 5 months and feel stronger than ever."
            </p>
            <p className="text-orange-400 font-semibold">— Sarah M., Client since 2023</p>
            <Link
              to="/testimonials"
              className="inline-flex items-center gap-2 mt-6 text-sm text-gray-400 hover:text-orange-400 transition-colors"
            >
              Read more success stories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Get Started?</h2>
        <p className="text-gray-400 mb-8">
          Book a free consultation today. No commitment, no pressure — just results.
        </p>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-semibold text-base transition-colors"
        >
          Book Free Consultation <ArrowRight className="w-4 h-4" />
        </Link>
      </section>
    </div>
  );
}
