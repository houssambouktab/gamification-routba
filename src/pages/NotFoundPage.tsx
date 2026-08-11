import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, ArrowLeft, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#111319] flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[500px] h-[500px] bg-[#4cd7f6]/4 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-12">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4cd7f6] to-[#06b6d4] flex items-center justify-center">
            <Zap size={16} className="text-[#003640] fill-current" />
          </div>
          <span className="text-sm font-bold text-[#e2e2eb]">Routba</span>
        </div>

        {/* 404 number */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 200, damping: 20 }}
          className="mb-6"
        >
          <span className="text-[120px] font-bold leading-none tracking-tight text-gradient-cyan">404</span>
        </motion.div>

        <h1 className="text-xl font-bold text-[#e2e2eb] mb-3">Signal Lost</h1>
        <p className="text-sm text-[#869397] leading-relaxed mb-8">
          The observatory cannot locate the resource you requested. The node may have been decommissioned or relocated.
        </p>

        {/* Status bar */}
        <div className="bg-[#0c0e14] rounded-xl border border-[#1e1f26] px-5 py-3 mb-8 text-left">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            <span className="text-[9px] text-[#869397] uppercase tracking-widest">Error Code: 404 // Node Not Found</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <Link to="/">
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e1f26] border border-[#3d494c]/40 text-sm text-[#e2e2eb] hover:bg-[#282a30] transition-colors font-medium">
              <Home size={14} /> Home
            </button>
          </Link>
          <button
            onClick={() => window.history.back()}
            className="btn-primary-gradient flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            <ArrowLeft size={14} /> Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
}
