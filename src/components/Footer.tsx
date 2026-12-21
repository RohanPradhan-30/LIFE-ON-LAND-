import { Mail, MapPin, Phone } from 'lucide-react';
import type { AppView } from '../types/models.ts';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  isAdmin: boolean;
}

export function Footer({ onNavigate, isAdmin }: FooterProps) {
  const handleJump = (view: AppView) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#14532D] text-[#E6F4E8] border-t border-[#0E3B20] mt-20">
      <div className="max-w-[1200px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-3">
          <h3 className="font-display text-2xl font-semibold text-white">
            Life on Land
          </h3>
          <p className="text-sm text-[#CBE7CE] leading-relaxed max-w-sm">
            Environmental Protection System dedicated to community tree plantation
            tracking, conservation awareness, and transparent reforestation
            progress monitoring.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Explore</p>
          <ul className="space-y-2 text-sm text-[#CBE7CE]">
            <li>
              <button
                type="button"
                onClick={() => handleJump('home')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Home
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleJump('awareness')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Environmental Awareness
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleJump('progress')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Progress Dashboard
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleJump('plantations')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Tree Plantation Tracker
              </button>
            </li>
            {isAdmin ? (
              <li>
                <button
                  type="button"
                  onClick={() => handleJump('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Administrator Console
                </button>
              </li>
            ) : null}
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">Contact</p>
          <ul className="space-y-2.5 text-sm text-[#CBE7CE]">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#86EFAC]" />
              <span>Environmental Stewardship Cell, Green Campus Block</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 shrink-0 text-[#86EFAC]" />
              <a
                href="mailto:conservation@lifeonland.org"
                className="hover:text-white transition-colors"
              >
                conservation@lifeonland.org
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 shrink-0 text-[#86EFAC]" />
              <span>+91 98000 00142</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#B9DFBD]">
          <p>© {new Date().getFullYear()} Life on Land – Environmental Protection System.</p>
          <p>Community Reforestation &amp; Biodiversity Initiative</p>
        </div>
      </div>
    </footer>
  );
}
