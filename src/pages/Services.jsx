import { Link } from 'react-router-dom';
import { ArrowRight, Dumbbell, Apple, Activity, Video, Users, BarChart2 } from 'lucide-react';

const services = [
  {
    icon: <Dumbbell className="w-8 h-8 text-orange-500" />,
    title: '1-on-1 Personal Training',
    price: 'From $80/session',
    desc: 'Fully customized workouts with hands-on coaching. Perfect for beginners and advanced athletes alike.',
    perks: ['Custom program design', 'Form correction', 'Progress tracking', 'Flexible scheduling'],
  },
  {
    icon: <Apple className="w-8 h-8 text-orange-500" />,
    title: 'Nutrition Coaching',
    price: 'From $120/month',
    desc: 'Evidence-based nutrition plans tailored to your goals, preferences, and lifestyle — no fad diets.',
    perks: ['Personalized meal plans', 'Macro tracking guidance', 'Weekly check-ins', 'Recipe recommendations'],
  },
  {
    icon: <Video className="w-8 h-8 text-orange-500" />,
    title: 'Online Coaching',
    price: 'From $60/month',
    desc: 'Train anywhere in the world with live video sessions and app-based programming.',
    perks: ['Live video calls', 'App-based workouts', 'Daily messaging support', 'Video form reviews'],
  },
  {
    icon: <Users className="w-8 h-8 text-orange-500" />,
    title: 'Small Group Training',
    price: 'From $35/session',
    desc: 'Energetic group sessions (2–6 people) that keep you accountable while cutting costs.',
    perks: ['Semi-private coaching', 'Partner motivation', 'Community atmosphere', 'Varied programming'],
  },
  {
    icon: <Activity className="w-8 h-8 text-orange-500" />,
    title: 'Athletic Performance',
    price: 'From $100/session',
    desc: 'Sport-specific training for athletes looking to improve speed, power, and endurance.',
    perks: ['Speed & agility drills', 'Strength periodization', 'Recovery protocols', 'Competition prep'],
  },
  {
    icon: <BarChart2 className="w-8 h-8 text-orange-500" />,
    title: 'Body Transformation Package',
    price: 'From $350/month',
    desc: 'The complete package — training, nutrition, and accountability all in one program.',
    perks: ['3x/week training', 'Full nutrition plan', 'Weekly body assessments', 'Priority support'],
    featured: true,
  },
];

const packages = [
  { name: 'Starter', sessions: '4 sessions/mo', price: '$280', highlight: false },
  { name: 'Popular', sessions: '8 sessions/mo', price: '$480', highlight: true },
  { name: 'Elite', sessions: '12 sessions/mo', price: '$650', highlight: false },
];

export default function Services() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      <div className="text-center mb-14">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Training Services</h1>
        <p className="text-gray-400 max-w-xl mx-auto">
          From beginner-friendly sessions to elite athlete programming — we have a service to match
          every goal and budget.
        </p>
      </div>

      {/* Service Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
        {services.map(({ icon, title, price, desc, perks, featured }) => (
          <div
            key={title}
            className={`card-dark p-7 flex flex-col transition-colors ${
              featured ? 'border-orange-500/50 ring-1 ring-orange-500/30' : 'hover:border-orange-500/20'
            }`}
          >
            {featured && (
              <span className="self-start text-xs font-bold text-orange-500 bg-orange-500/10 px-3 py-1 rounded-full mb-4">
                BEST VALUE
              </span>
            )}
            <div className="mb-4">{icon}</div>
            <h3 className="text-lg font-bold mb-1">{title}</h3>
            <p className="text-orange-400 text-sm font-semibold mb-3">{price}</p>
            <p className="text-gray-400 text-sm leading-relaxed mb-5 flex-1">{desc}</p>
            <ul className="space-y-2">
              {perks.map((p) => (
                <li key={p} className="text-xs text-gray-400 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Pricing Table */}
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold mb-3">Session Packages</h2>
        <p className="text-gray-400">Save more when you commit to your transformation.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-6 mb-16">
        {packages.map(({ name, sessions, price, highlight }) => (
          <div
            key={name}
            className={`card-dark p-8 text-center transition-colors ${
              highlight ? 'border-orange-500/60 ring-1 ring-orange-500/30 scale-105' : 'hover:border-orange-500/20'
            }`}
          >
            {highlight && (
              <span className="inline-block text-xs font-bold text-orange-500 bg-orange-500/10 px-3 py-1 rounded-full mb-4">
                MOST POPULAR
              </span>
            )}
            <h3 className="text-xl font-bold mb-2">{name}</h3>
            <p className="text-gray-400 text-sm mb-4">{sessions}</p>
            <p className="text-4xl font-extrabold text-orange-500 mb-6">{price}</p>
            <Link
              to="/contact"
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-colors ${
                highlight
                  ? 'bg-orange-500 hover:bg-orange-400 text-white'
                  : 'border border-gray-700 hover:border-orange-500/50 text-gray-300 hover:text-white'
              }`}
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>

      <div className="text-center">
        <p className="text-gray-400 text-sm mb-4">Not sure which plan is right for you?</p>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-semibold transition-colors"
        >
          Book a Free Consultation <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
