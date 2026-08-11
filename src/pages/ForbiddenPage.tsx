import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, ArrowLeft } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-[#111319] flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[500px] h-[500px] bg-red-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-12">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f87171] to-[#dc2626] flex items-center justify-center">
            <Zap size={16} className="text-[#000000] fill-current" />
          </div>
          <span className="text-sm font-bold text-[#e2e2eb]">Routba</span>
        </div>

        {/* 403 number */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 200, damping: 20 }}
          className="mb-6"
        >
          <span className="text-[120px] font-bold leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-[#f87171] to-[#b91c1c]">403</span>
        </motion.div>

        <h1 className="text-xl font-bold text-[#e2e2eb] mb-3">Access Denied</h1>
        <p className="text-sm text-[#869397] leading-relaxed mb-8">
          You do not have the required permissions to access this observatory node. Please contact your administrator.
        </p>

        {/* Status bar */}
        <div className="bg-[#0c0e14] rounded-xl border border-[#1e1f26] px-5 py-3 mb-8 text-left">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            <span className="text-[9px] text-[#869397] uppercase tracking-widest">Error Code: 403 // Unauthorized access attempt</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <Link to="/">
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e1f26] border border-[#3d494c]/40 text-sm text-[#e2e2eb] hover:bg-[#282a30] transition-colors font-medium">
              <ArrowLeft size={14} /> Go Back Home
            </button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
