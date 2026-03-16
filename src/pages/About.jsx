import { Link } from 'react-router-dom';
import { ArrowRight, Award, Clock, Heart, BookOpen } from 'lucide-react';

const certs = [
  'NASM Certified Personal Trainer',
  'Precision Nutrition Level 2',
  'CSCS — Strength & Conditioning Specialist',
  'TRX Suspension Training',
  'CPR / AED Certified',
  'FMS — Functional Movement Screen',
];

const timeline = [
  { year: '2016', event: 'Started personal training at Gold\'s Gym, earning NASM certification.' },
  { year: '2018', event: 'Launched independent coaching practice; expanded to online clients.' },
  { year: '2020', event: 'Earned CSCS and Precision Nutrition credentials. Grew to 100+ clients.' },
  { year: '2022', event: 'Opened FitPro Training studio in Los Angeles.' },
  { year: '2024', event: '500+ successful client transformations and counting.' },
];

const values = [
  { icon: <Heart className="w-6 h-6 text-orange-500" />, title: 'Client-First', desc: 'Your goals drive everything we do. Every session, every plan is built around you.' },
  { icon: <BookOpen className="w-6 h-6 text-orange-500" />, title: 'Evidence-Based', desc: 'We apply the latest sports science and nutrition research — no bro-science or fads.' },
  { icon: <Clock className="w-6 h-6 text-orange-500" />, title: 'Consistency', desc: 'Results come from showing up. We build sustainable habits, not quick fixes.' },
  { icon: <Award className="w-6 h-6 text-orange-500" />, title: 'Excellence', desc: 'We hold ourselves to the highest standard in coaching, programming, and support.' },
];

export default function About() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Meet Your Coach</h1>
        <p className="text-gray-400 max-w-xl mx-auto">
          Passionate about fitness, dedicated to your results.
        </p>
      </div>

      {/* Bio */}
      <div className="grid md:grid-cols-2 gap-12 items-center mb-20">
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-orange-500/20 to-gray-800 border border-gray-700 flex items-center justify-center h-72 md:h-96">
          <div className="text-center">
            <div className="w-24 h-24 rounded-full bg-orange-500/30 border-2 border-orange-500 flex items-center justify-center text-4xl font-bold text-orange-400 mx-auto mb-4">
              AJ
            </div>
            <p className="text-gray-300 font-semibold">Alex Johnson</p>
            <p className="text-orange-400 text-sm">NASM-CPT · CSCS · PN2</p>
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-4">Alex Johnson</h2>
          <p className="text-gray-400 leading-relaxed mb-4">
            Hi, I'm Alex — a certified personal trainer with over 8 years of experience helping
            people build stronger, healthier bodies. My journey started when I transformed my own
            health after years of sedentary living, and I've been passionate about helping others
            do the same ever since.
          </p>
          <p className="text-gray-400 leading-relaxed mb-4">
            I specialize in body recomposition, athletic performance, and sustainable fat loss.
            My approach combines structured strength training, personalized nutrition, and the
            mindset work needed to make lasting change.
          </p>
          <p className="text-gray-400 leading-relaxed mb-8">
            Whether you're picking up a dumbbell for the first time or prepping for a competition,
            I'll meet you where you are and take you further than you thought possible.
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm transition-colors"
          >
            Work With Me <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Values */}
      <div className="mb-20">
        <h2 className="text-2xl font-bold text-center mb-10">My Coaching Philosophy</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map(({ icon, title, desc }) => (
            <div key={title} className="card-dark p-6 text-center hover:border-orange-500/30 transition-colors">
              <div className="flex justify-center mb-3">{icon}</div>
              <h3 className="font-semibold mb-2">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Certifications */}
      <div className="grid md:grid-cols-2 gap-12 mb-20">
        <div>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Award className="w-6 h-6 text-orange-500" /> Certifications
          </h2>
          <ul className="space-y-3">
            {certs.map((c) => (
              <li key={c} className="flex items-center gap-3 text-gray-300 text-sm">
                <span className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0" />
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-6">My Journey</h2>
          <ul className="space-y-5 relative border-l border-gray-700 pl-6">
            {timeline.map(({ year, event }) => (
              <li key={year} className="relative">
                <span className="absolute -left-[29px] top-0.5 w-3 h-3 rounded-full bg-orange-500 border-2 border-gray-950" />
                <span className="text-orange-400 text-xs font-bold">{year}</span>
                <p className="text-gray-400 text-sm mt-1 leading-relaxed">{event}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
