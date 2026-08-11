import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, ArrowRight, BarChart3, Award, Flame, Users, ChevronRight } from 'lucide-react';

const stagger = { container: { animate: { transition: { staggerChildren: 0.1 } } }, item: { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } } };

const features = [
  { icon: BarChart3, title: 'Track Progress', desc: 'High-precision analytics with visual feedback loops for every technical action.', color: 'text-[#4cd7f6]', bg: 'bg-[#4cd7f6]/10' },
  { icon: Award,     title: 'Earn XP & Badges', desc: 'Transform mundane maintenance into a quest for mastery. Every ticket contributes to your ranking.', color: 'text-[#d2bbff]', bg: 'bg-[#6001d1]/15' },
  { icon: Flame,     title: 'Streak System',    desc: 'Maintain consistency to trigger multi-day XP multipliers and unlock rare perks.', color: 'text-[#ffb95f]', bg: 'bg-[#e79400]/10' },
  { icon: Users,     title: 'Team Supervision', desc: 'Real-time heatmaps showing squad performance and potential bottlenecks.', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
];

const roles = [
  { title: 'Admin',   color: 'text-[#4cd7f6]', border: 'border-[#4cd7f6]/20', bg: 'bg-[#4cd7f6]/5',  desc: 'Full system oversight. Manage organization hierarchy, set global XP modifiers, and configure technical nodes.' },
  { title: 'Manager', color: 'text-[#d2bbff]', border: 'border-[#d2bbff]/20', bg: 'bg-[#6001d1]/8',  desc: 'Team supervision and workflow optimization. Distribute tasks based on player skill levels and track real-time velocity.' },
  { title: 'User',    color: 'text-[#ffb95f]', border: 'border-[#ffb95f]/20', bg: 'bg-[#e79400]/5',  desc: 'Focused task execution. Level up through completed tickets, earn badges, and climb the technical leaderboard.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#111319] text-[#e2e2eb]">
      {/* Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#111319]/90 backdrop-blur-md border-b border-[#1e1f26]">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#4cd7f6] to-[#06b6d4] flex items-center justify-center">
              <Zap size={14} className="text-[#003640] fill-current" />
            </div>
            <span className="text-sm font-bold text-[#e2e2eb]">Routba</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {['Platform', 'Solutions', 'Pricing'].map((item) => (
              <a key={item} href="#" className="text-xs text-[#869397] hover:text-[#e2e2eb] transition-colors">{item}</a>
            ))}
          </div>

          <Link to="/login">
            <button className="btn-primary-gradient px-4 py-2 text-xs font-semibold rounded-lg">
              Sign In <ArrowRight className="inline ml-1" size={12} />
            </button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Ambient glows */}
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#4cd7f6]/4 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-20 right-1/4 w-72 h-72 bg-[#6001d1]/4 rounded-full blur-3xl pointer-events-none" />

          <motion.div variants={stagger.container} initial="initial" animate="animate" className="text-center max-w-3xl mx-auto relative z-10">
            <motion.div variants={stagger.item} className="inline-flex items-center gap-2 bg-[#1e1f26] border border-[#4cd7f6]/20 rounded-full px-4 py-1.5 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4cd7f6] animate-pulse" />
              <span className="text-[10px] text-[#4cd7f6] font-semibold uppercase tracking-widest">The Technical Observatory is live</span>
            </motion.div>

            <motion.h1 variants={stagger.item} className="text-5xl lg:text-6xl font-bold text-[#e2e2eb] leading-tight tracking-tight">
              The next-generation<br />
              <span className="text-gradient-cyan">technical task platform.</span>
            </motion.h1>

            <motion.p variants={stagger.item} className="text-base text-[#869397] mt-6 leading-relaxed max-w-xl mx-auto">
              Bridge the gap between industrial precision and immersive gamification. Manage high-frequency tasks, monitor team XP, and streamline observatory throughput.
            </motion.p>

            <motion.div variants={stagger.item} className="flex items-center justify-center gap-4 mt-8 flex-wrap">
              <Link to="/login">
                <button className="btn-primary-gradient px-6 py-3 text-sm font-semibold rounded-xl flex items-center gap-2">
                  Start Now <ArrowRight size={16} />
                </button>
              </Link>
              <a href="#features" className="px-6 py-3 text-sm font-semibold rounded-xl border border-[#3d494c] text-[#e2e2eb] hover:bg-[#1e1f26] transition-colors flex items-center gap-2">
                Explore Platform <ChevronRight size={16} />
              </a>
            </motion.div>

            <motion.p variants={stagger.item} className="text-xs text-[#3d494c] mt-4">
              Join 5,000+ technical teams managing workflows with Routba
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Role cards */}
      <section className="py-16 px-6 bg-[#0c0e14]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[10px] text-[#4cd7f6] uppercase tracking-widest mb-2">Built For Every Role</p>
            <h2 className="text-2xl font-bold text-[#e2e2eb]">Precision tools tailored for your role</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {roles.map((role) => (
              <motion.div
                key={role.title}
                whileHover={{ y: -4 }}
                className={`p-6 rounded-2xl border ${role.border} ${role.bg} transition-all duration-200`}
              >
                <h3 className={`text-base font-bold mb-3 ${role.color}`}>{role.title}</h3>
                <p className="text-sm text-[#869397] leading-relaxed">{role.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[10px] text-[#4cd7f6] uppercase tracking-widest mb-2">Platform Capabilities</p>
            <h2 className="text-2xl font-bold text-[#e2e2eb]">We've replaced friction with flow.</h2>
            <p className="text-sm text-[#869397] mt-2">Experience a task management system that rewards precision and consistency.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  whileHover={{ scale: 1.02 }}
                  className="bg-[#1e1f26] rounded-2xl p-5 border border-[#3d494c]/25 hover:border-[#3d494c]/50 transition-all"
                >
                  <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                    <Icon size={18} className={f.color} />
                  </div>
                  <h3 className="text-sm font-semibold text-[#e2e2eb] mb-2">{f.title}</h3>
                  <p className="text-xs text-[#869397] leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="py-16 px-6 bg-[#0c0e14]">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-sm text-[#869397] mb-4">Elevating technical management through the science of engagement and precision analytics.</p>
          <Link to="/login">
            <button className="btn-primary-gradient px-8 py-3 text-sm font-semibold rounded-xl">
              Join the Observatory
            </button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1e1f26] py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Zap size={14} className="text-[#4cd7f6]" />
              <span className="text-sm font-bold text-[#e2e2eb]">Routba</span>
            </div>
            <p className="text-[10px] text-[#3d494c] max-w-xs">Elevating technical management through the science of engagement and precision analytics.</p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs">
            <div>
              <p className="font-semibold text-[#e2e2eb] mb-3 uppercase tracking-wider text-[10px]">Product</p>
              {['Features', 'Integrations', 'Enterprise', 'Roadmap'].map((item) => (
                <a key={item} href="#" className="block text-[#869397] hover:text-[#e2e2eb] mb-2 transition-colors">{item}</a>
              ))}
            </div>
            <div>
              <p className="font-semibold text-[#e2e2eb] mb-3 uppercase tracking-wider text-[10px]">Company</p>
              {['About Us', 'Careers', 'Privacy', 'Terms'].map((item) => (
                <a key={item} href="#" className="block text-[#869397] hover:text-[#e2e2eb] mb-2 transition-colors">{item}</a>
              ))}
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-[#1e1f26]">
          <p className="text-[10px] text-[#3d494c]">© 2024 Routba Technical Observatory. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
