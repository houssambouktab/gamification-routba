import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';

interface SplashScreenProps {
  onFinished: () => void;
}

export default function SplashScreen({ onFinished }: SplashScreenProps) {
  const [phase, setPhase] = useState<'loading' | 'reveal' | 'done'>('loading');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Animate progress bar from 0 → 100 over ~1.6s
    let start: number | null = null;
    const duration = 1600;

    const tick = (timestamp: number) => {
      if (!start) start = timestamp;
      const elapsed = timestamp - start;
      const pct = Math.min((elapsed / duration) * 100, 100);
      setProgress(pct);
      if (pct < 100) {
        requestAnimationFrame(tick);
      } else {
        // Short pause then start exit animation
        setTimeout(() => {
          setPhase('reveal');
          setTimeout(() => {
            setPhase('done');
            onFinished();
          }, 800);
        }, 200);
      }
    };

    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onFinished]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          className="splash-root"
        >
          {/* Ambient glows */}
          <div className="splash-glow splash-glow--cyan" />
          <div className="splash-glow splash-glow--purple" />

          {/* Grid overlay */}
          <div className="splash-grid" />

          {/* Center content */}
          <div className="splash-center">
            {/* Logo mark */}
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }}
              className="splash-logo-wrap"
            >
              <div className="splash-logo-ring" />
              <div className="splash-logo-inner">
                <Zap size={28} className="splash-logo-icon" />
              </div>
            </motion.div>

            {/* Wordmark */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="splash-wordmark"
            >
              <span className="splash-title">Routba</span>
              <span className="splash-subtitle">Technical Observatory</span>
            </motion.div>

            {/* Progress bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.3 }}
              className="splash-progress-wrap"
            >
              <div className="splash-progress-track">
                <motion.div
                  className="splash-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="splash-progress-pct">
                {Math.round(progress)}%
              </span>
            </motion.div>

            {/* Status label */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              transition={{ delay: 0.6, duration: 0.4 }}
              className="splash-status"
            >
              {progress < 40
                ? 'Initializing systems…'
                : progress < 75
                ? 'Loading observatory…'
                : progress < 95
                ? 'Establishing connection…'
                : 'Ready'}
            </motion.p>
          </div>

          {/* Corner decorators */}
          <div className="splash-corner splash-corner--tl" />
          <div className="splash-corner splash-corner--br" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
