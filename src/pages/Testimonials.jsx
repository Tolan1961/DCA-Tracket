import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Sarah M.',
    result: 'Lost 40 lbs in 5 months',
    rating: 5,
    text: "I've tried every diet and program out there with minimal results. Alex took the time to understand my lifestyle and built something that actually worked. The support was incredible — I never felt alone in the process.",
    duration: 'Client for 1 year',
  },
  {
    name: 'Marcus R.',
    result: 'Gained 18 lbs of muscle',
    rating: 5,
    text: 'As a hard gainer, I was skeptical, but Alex designed a program specifically for my body type. Twelve months later I\'m 18 lbs heavier with abs. The programming is legit.',
    duration: 'Client for 14 months',
  },
  {
    name: 'Jennifer K.',
    result: 'Ran first marathon',
    rating: 5,
    text: 'I came in wanting to just get fit for my wedding. I ended up training for a marathon six months later. Alex builds your confidence alongside your fitness. Truly life-changing.',
    duration: 'Client for 8 months',
  },
  {
    name: 'David L.',
    result: 'Recovered from knee injury',
    rating: 5,
    text: 'After my knee surgery, doctors said I\'d never squat heavy again. Alex worked around my limitations and gradually rebuilt my strength. I\'m now back to 315 lb squats — pain free.',
    duration: 'Client for 2 years',
  },
  {
    name: 'Priya S.',
    result: 'Lost 25 lbs postpartum',
    rating: 5,
    text: 'The online coaching format was perfect for a new mom. Alex was flexible, patient, and always encouraging. The nutrition plan was realistic and sustainable. Highly recommend!',
    duration: 'Online client, 9 months',
  },
  {
    name: 'Tom W.',
    result: 'Prep for bodybuilding show',
    rating: 5,
    text: 'First-time competitor at 42 years old. Alex guided me through every step of contest prep — the training, diet, and posing. Placed 2nd in my class. Couldn\'t be more grateful.',
    duration: 'Client for 18 months',
  },
];

const overallStats = [
  { value: '4.9/5', label: 'Average Rating' },
  { value: '500+', label: 'Success Stories' },
  { value: '98%', label: 'Would Recommend' },
];

function Stars({ count }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} className="w-4 h-4 text-orange-400 fill-orange-400" />
      ))}
    </div>
  );
}

export default function Testimonials() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      <div className="text-center mb-14">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Real Results, Real People</h1>
        <p className="text-gray-400 max-w-xl mx-auto">
          Don't just take our word for it. Here's what our clients have to say about their
          transformations.
        </p>
      </div>

      {/* Rating summary */}
      <div className="card-dark bg-gray-900 py-8 px-6 rounded-2xl grid grid-cols-3 gap-6 text-center mb-14">
        {overallStats.map(({ value, label }) => (
          <div key={label}>
            <div className="text-3xl font-extrabold text-orange-500">{value}</div>
            <div className="text-gray-400 text-sm mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Testimonial grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {testimonials.map(({ name, result, rating, text, duration }) => (
          <div key={name} className="card-dark p-7 flex flex-col hover:border-orange-500/30 transition-colors">
            <Quote className="w-6 h-6 text-orange-500/40 mb-3" />
            <p className="text-gray-300 text-sm leading-relaxed flex-1 mb-5 italic">"{text}"</p>
            <div>
              <Stars count={rating} />
              <p className="text-white font-semibold mt-2">{name}</p>
              <p className="text-orange-400 text-xs font-medium">{result}</p>
              <p className="text-gray-600 text-xs mt-0.5">{duration}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
