import { Link } from 'react-router-dom';
import { Dumbbell, Instagram, Twitter, Youtube, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 border-t border-gray-800 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Brand */}
        <div>
          <Link to="/" className="flex items-center gap-2 font-bold text-xl text-orange-500 mb-3">
            <Dumbbell className="w-5 h-5" />
            FitPro Training
          </Link>
          <p className="text-gray-400 text-sm leading-relaxed">
            Transforming lives through personalized fitness coaching, nutrition guidance, and
            unwavering support.
          </p>
          <div className="flex gap-4 mt-5">
            <a href="#" aria-label="Instagram" className="text-gray-500 hover:text-orange-400 transition-colors"><Instagram className="w-5 h-5" /></a>
            <a href="#" aria-label="Twitter" className="text-gray-500 hover:text-orange-400 transition-colors"><Twitter className="w-5 h-5" /></a>
            <a href="#" aria-label="YouTube" className="text-gray-500 hover:text-orange-400 transition-colors"><Youtube className="w-5 h-5" /></a>
          </div>
        </div>

        {/* Links */}
        <div>
          <h4 className="text-white font-semibold mb-4">Quick Links</h4>
          <ul className="space-y-2 text-sm text-gray-400">
            {[['/', 'Home'], ['/services', 'Services'], ['/about', 'About'], ['/testimonials', 'Testimonials'], ['/contact', 'Contact']].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="hover:text-orange-400 transition-colors">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="text-white font-semibold mb-4">Contact</h4>
          <ul className="space-y-3 text-sm text-gray-400">
            <li className="flex items-center gap-2"><Phone className="w-4 h-4 text-orange-500" /> (555) 123-4567</li>
            <li className="flex items-center gap-2"><Mail className="w-4 h-4 text-orange-500" /> coach@fitprotraining.com</li>
            <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-orange-500" /> Los Angeles, CA</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800 text-center py-4 text-xs text-gray-600">
        © {new Date().getFullYear()} FitPro Training. All rights reserved.
      </div>
    </footer>
  );
}
