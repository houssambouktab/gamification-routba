import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import {
  Award, CheckCircle2, LockKeyhole,
  X, Sparkles, Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { supabase } from '../lib/supabase';

/* ─────────────────────────────── types ───────────────────────────────── */
type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

interface AchievementBadge {
  id: number;
  name: string;
  description: string;
  icon: string | LucideIcon;
  unlocked: boolean;
  progress?: number;
  target?: number;
  rarity: Rarity;
  xp: number;
  conditionType: string;
}

function getRarityAndXP(targetValue: number): { rarity: Rarity, xp: number } {
  if (targetValue >= 100) return { rarity: 'legendary', xp: 1000 };
  if (targetValue >= 50) return { rarity: 'epic', xp: 500 };
  if (targetValue >= 10) return { rarity: 'rare', xp: 250 };
  return { rarity: 'common', xp: 100 };
}

/* ─────────────────────────────── data ────────────────────────────────── */
// BADGES array removed, fetching from Supabase instead

/* ─────────────────────────────── rarity config ───────────────────────── */
const RARITY_CONFIG: Record<Rarity, {
  label: string;
  borderColor: string;
  glowColor: string;
  iconBg: string;
  iconColor: string;
  badgeBg: string;
  badgeText: string;
  progressVariant: 'cyan' | 'violet' | 'amber';
}> = {
  common: {
    label: 'Common',
    borderColor: 'rgba(76,215,246,0.2)',
    glowColor: 'rgba(76,215,246,0.08)',
    iconBg: 'rgba(76,215,246,0.12)',
    iconColor: '#4cd7f6',
    badgeBg: 'rgba(76,215,246,0.1)',
    badgeText: '#4cd7f6',
    progressVariant: 'cyan',
  },
  rare: {
    label: 'Rare',
    borderColor: 'rgba(196,181,253,0.3)',
    glowColor: 'rgba(196,181,253,0.1)',
    iconBg: 'rgba(196,181,253,0.15)',
    iconColor: '#c4b5fd',
    badgeBg: 'rgba(196,181,253,0.12)',
    badgeText: '#c4b5fd',
    progressVariant: 'violet',
  },
  epic: {
    label: 'Epic',
    borderColor: 'rgba(251,191,36,0.35)',
    glowColor: 'rgba(251,191,36,0.12)',
    iconBg: 'rgba(251,191,36,0.15)',
    iconColor: '#fbbf24',
    badgeBg: 'rgba(251,191,36,0.12)',
    badgeText: '#fbbf24',
    progressVariant: 'amber',
  },
  legendary: {
    label: 'Legendary',
    borderColor: 'rgba(248,113,113,0.4)',
    glowColor: 'rgba(248,113,113,0.14)',
    iconBg: 'rgba(248,113,113,0.15)',
    iconColor: '#f87171',
    badgeBg: 'rgba(248,113,113,0.12)',
    badgeText: '#f87171',
    progressVariant: 'amber',
  },
};

/* ─────────────────────────────── confetti ────────────────────────────── */
function ConfettiPiece({ delay, color, x, rotate }: { delay: number; color: string; x: number; rotate: number }) {
  return (
    <motion.div
      initial={{ y: -20, x, opacity: 1, rotate }}
      animate={{ y: 320, opacity: 0, rotate: rotate + 360 }}
      transition={{ duration: 1.8, delay, ease: 'easeIn' }}
      className="absolute top-0 w-2 h-2 rounded-sm"
      style={{ left: `${x}%`, background: color }}
    />
  );
}

function Confetti() {
  const pieces = Array.from({ length: 28 }, (_, i) => ({
    delay: i * 0.055,
    color: ['#4cd7f6', '#c4b5fd', '#fbbf24', '#34d399', '#f87171', '#fff'][i % 6],
    x: Math.random() * 100,
    rotate: Math.random() * 180,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {pieces.map((p, i) => <ConfettiPiece key={i} {...p} />)}
    </div>
  );
}

/* ─────────────────────────────── Unlock modal ────────────────────────── */
function UnlockModal({ badge, onClose }: { badge: AchievementBadge; onClose: () => void }) {
  const cfg = RARITY_CONFIG[badge.rarity];
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [onClose]);

  // Handle icon whether it's a string emoji or a LucideIcon
  const renderIcon = (size: number, color: string) => {
    if (typeof badge.icon === 'string') {
      return <span style={{ fontSize: size * 0.8, color }}>{badge.icon}</span>;
    }
    const IconCmp = badge.icon;
    return <IconCmp size={size} style={{ color }} />;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/75 backdrop-blur-[8px]"
        onClick={onClose}
      />

      <motion.div
        initial={{ scale: 0.7, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="relative z-10 w-full max-w-sm text-center overflow-hidden rounded-[24px]"
        style={{
          background: 'var(--app-surface-elevated)',
          border: `1px solid ${cfg.borderColor}`,
          boxShadow: `0 0 60px ${cfg.glowColor}, 0 24px 60px rgba(0,0,0,0.6)`,
        }}
      >
        {/* Confetti */}
        <Confetti />

        {/* Glow ring background */}
        <div
          className="absolute inset-0 rounded-[24px] pointer-events-none"
          style={{ background: `radial-gradient(ellipse at 50% 0%, ${cfg.glowColor}, transparent 70%)` }}
        />

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 topbar-icon-btn z-10"
        >
          <X size={14} />
        </button>

        <div className="relative px-8 py-10">
          {/* Sparkle icon */}
          <motion.div
            animate={{ rotate: [0, 15, -15, 10, -10, 0] }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex justify-center mb-4"
          >
            <Sparkles size={22} style={{ color: cfg.iconColor }} className="opacity-70" />
          </motion.div>

          {/* Badge icon */}
          <motion.div
            animate={{ scale: [0.5, 1.15, 1] }}
            transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.15 }}
            className="mx-auto w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
            style={{
              background: cfg.iconBg,
              border: `2px solid ${cfg.borderColor}`,
              boxShadow: `0 0 30px ${cfg.glowColor}`,
            }}
          >
            {renderIcon(36, cfg.iconColor)}
          </motion.div>

          {/* Congrats text */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <p className="section-label mb-1" style={{ color: cfg.iconColor }}>Achievement Unlocked!</p>
            <h2 className="text-2xl font-bold text-[var(--app-text)] tracking-tight mb-2">{badge.name}</h2>
            <p className="text-[13px] text-[var(--app-text-muted)] leading-relaxed mb-5">{badge.description}</p>

            {/* XP reward */}
            <div
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 mb-6"
              style={{ background: cfg.iconBg, border: `1px solid ${cfg.borderColor}` }}
            >
              <Zap size={14} style={{ color: cfg.iconColor }} />
              <span className="text-[13px] font-bold" style={{ color: cfg.iconColor }}>+{badge.xp} XP Awarded</span>
            </div>

            {/* Rarity badge */}
            <div className="flex justify-center mb-6">
              <span
                className="text-[10px] font-bold uppercase tracking-wider rounded-full px-3 py-1"
                style={{ background: cfg.badgeBg, color: cfg.badgeText, border: `1px solid ${cfg.borderColor}` }}
              >
                ✦ {cfg.label} Achievement ✦
              </span>
            </div>

            <Button onClick={onClose} className="w-full">
              Awesome! 🎉
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─────────────────────────────── Badge card ──────────────────────────── */
function BadgeCard({ badge, onSimulateUnlock }: { badge: AchievementBadge; onSimulateUnlock?: (b: AchievementBadge) => void }) {
  const cfg = RARITY_CONFIG[badge.rarity];
  const [hovered, setHovered] = useState(false);
  const progress = badge.progress ?? 0;
  const target   = badge.target ?? 100;

  const renderIcon = (size: number, color: string) => {
    if (typeof badge.icon === 'string') {
      return <span style={{ fontSize: size * 0.8, color }}>{badge.icon}</span>;
    }
    const IconCmp = badge.icon;
    return <IconCmp size={size} style={{ color }} />;
  };

  return (
    <motion.div
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className="relative rounded-[16px] overflow-hidden cursor-default"
      style={{
        background: badge.unlocked ? 'var(--app-surface)' : 'var(--app-surface-overlay)',
        border: `1px solid ${badge.unlocked ? cfg.borderColor : 'var(--app-border)'}`,
        boxShadow: badge.unlocked && hovered ? `0 0 24px ${cfg.glowColor}, var(--card-shadow-lg)` : 'var(--card-shadow)',
        transition: 'box-shadow 0.25s ease, border-color 0.25s ease',
      }}
    >
      {/* Glow stripe top */}
      {badge.unlocked && (
        <div
          className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, transparent, ${cfg.borderColor}, transparent)` }}
        />
      )}

      {/* Shimmer when hovered + unlocked */}
      {badge.unlocked && hovered && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '200%' }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="absolute inset-0 pointer-events-none"
          style={{ background: `linear-gradient(90deg, transparent, ${cfg.glowColor}, transparent)` }}
        />
      )}

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-4">
          {/* Icon */}
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200"
            style={{
              background: badge.unlocked ? cfg.iconBg : 'var(--app-surface-raised)',
              border: `1px solid ${badge.unlocked ? cfg.borderColor : 'var(--app-border)'}`,
              transform: hovered && badge.unlocked ? 'scale(1.1)' : 'scale(1)',
            }}
          >
            {renderIcon(19, badge.unlocked ? cfg.iconColor : 'var(--app-text-muted)')}
          </div>

          {/* Status indicator only */}
          <div className="flex flex-col items-end gap-1.5">
            {badge.unlocked
              ? <CheckCircle2 size={14} className="text-[#34d399]" />
              : <LockKeyhole  size={13} className="text-[var(--app-text-muted)]" />
            }
          </div>
        </div>

        {/* Name + desc */}
        <h3 className="text-[13px] font-bold text-[var(--app-text)] mb-1">{badge.name}</h3>
        <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed mb-3">{badge.description}</p>

        {/* XP pill */}
        <div
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 mb-3"
          style={{
            background: badge.unlocked ? cfg.iconBg : 'var(--app-surface-raised)',
            border: `1px solid ${badge.unlocked ? cfg.borderColor : 'var(--app-border)'}`,
          }}
        >
          <Zap size={10} style={{ color: badge.unlocked ? cfg.iconColor : 'var(--app-text-muted)' }} />
          <span
            className="text-[10px] font-semibold"
            style={{ color: badge.unlocked ? cfg.iconColor : 'var(--app-text-muted)' }}
          >
            {badge.unlocked ? `+${badge.xp} XP` : `${badge.xp} XP reward`}
          </span>
        </div>

        {/* Progress bar for locked */}
        {!badge.unlocked && badge.target && (
          <div className="mt-1">
            <div className="flex justify-between mb-1.5">
              <span className="section-label">{progress} / {target}</span>
              <span className="text-[10px] font-semibold" style={{ color: cfg.iconColor }}>
                {Math.round((progress / target) * 100)}%
              </span>
            </div>
            <ProgressBar value={progress} max={target} size="sm" variant={cfg.progressVariant} shimmer={false} />
          </div>
        )}

        {/* Demo unlock button for locked items */}
        {!badge.unlocked && onSimulateUnlock && (
          <button
            onClick={() => onSimulateUnlock(badge)}
            className="mt-3 w-full text-center text-[10px] text-[var(--app-text-muted)] hover:text-[var(--brand)] transition-colors py-1 rounded-lg hover:bg-[var(--app-hover)] border border-transparent hover:border-[var(--app-border)]"
          >
            Preview unlock animation ↗
          </button>
        )}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────── page ────────────────────────────────── */
export default function AchievementsPage() {
  const [unlockingBadge, setUnlockingBadge] = useState<AchievementBadge | null>(null);
  const { user, allUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();
  const [dbBadges, setDbBadges] = useState<AchievementBadge[]>([]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const fetchBadges = async () => {
      if (!user) return;

      const { data: allBadgesData } = await supabase.from('badges').select('*').eq('is_active', true);
      const { data: userBadgesData } = await supabase.from('user_badges').select('*').eq('user_id', user.id);

      if (allBadgesData) {
        const userUnlockedIds = new Set((userBadgesData || []).map((ub: any) => ub.badge_id));
        const tasksCompleted = tasks.filter(t => t.assignedTo === user.id && t.status === 'done').length;
        const tasksAssigned = tasks.filter(t => t.assignedTo === user.id).length;
        const userCompletionRate = tasksAssigned > 0 ? (tasksCompleted / tasksAssigned) * 100 : 0;
        
        const tasksCreated = tasks.filter(t => t.createdBy === user.id).length;
        const tasksApproved = tasks.filter(t => t.createdBy === user.id && t.status === 'done').length;
        const teamCompletionRate = tasksCreated > 0 ? (tasksApproved / tasksCreated) * 100 : 0;
        
        const teamSize = allUsers.filter(u => u.managerId === user.id).length;
        const teamLevelUps = allUsers.filter(u => u.managerId === user.id && u.level > 1).length;
        
        const accountDays = Math.floor((new Date().getTime() - new Date(user.createdAt).getTime()) / (1000 * 3600 * 24));
        
        const mapped = allBadgesData
          .filter(b => b.target_role === 'all' || b.target_role === user.role)
          .map((b: any) => {
            const unlocked = userUnlockedIds.has(b.id);
            const { rarity, xp } = getRarityAndXP(b.condition_value || 10);
            
            let progress = 0;
            switch (b.condition_type) {
              case 'xp_reached': progress = user.xp || 0; break;
              case 'tasks_completed': 
              case 'user_tasks_approved': progress = tasksCompleted; break;
              case 'user_completion_rate': progress = userCompletionRate; break;
              case 'level_reached': progress = user.level || 1; break;
              case 'streak_reached': progress = user.streak || 0; break;
              case 'tasks_created': progress = tasksCreated; break;
              case 'manager_tasks_approved': progress = tasksApproved; break;
              case 'manage_users': progress = teamSize; break;
              case 'team_completion_rate': progress = teamCompletionRate; break;
              case 'team_member_level_up': progress = teamLevelUps; break;
              case 'account_anniversary': 
              case 'platform_veteran': 
              case 'early_adopter': progress = accountDays; break;
              default: progress = unlocked ? (b.condition_value || 1) : 0;
            }
            if (unlocked || progress > (b.condition_value || 10)) {
              progress = b.condition_value || 10;
            }

            return {
              id: b.id,
              name: b.name,
              description: b.description,
              icon: b.icon || Award, // string or LucideIcon
              unlocked,
              progress,
              target: b.condition_value || 10,
              rarity,
              xp,
              conditionType: b.condition_type,
            } as AchievementBadge;
          });
          
        setDbBadges(mapped);
      }
    };
    fetchBadges();
  }, [user, tasks, allUsers]);

  const handleSimulateUnlock = async (badge: AchievementBadge) => {
    setUnlockingBadge(badge);
    if (!user) return;
    
    // In a real scenario we'd insert into user_badges here if not already unlocked
    
    // Notify Manager
    if (user.managerId) {
      await useNotificationStore.getState().sendNotification({
        userId: user.managerId,
        title: 'Badge Unlocked',
        message: `${user.name} unlocked the "${badge.name}" badge.`,
        type: 'badge',
        relatedEntityType: 'badge',
      });
    }
    
    // Notify Admin
    const adminUser = allUsers.find(u => u.role === 'admin');
    if (adminUser) {
      await useNotificationStore.getState().sendNotification({
        userId: adminUser.id,
        title: 'Badge Unlocked',
        message: `${user.name} unlocked the "${badge.name}" badge.`,
        type: 'badge',
        relatedEntityType: 'badge',
      });
    }
  };

  const unlocked = dbBadges.filter(b => b.unlocked);
  const locked   = dbBadges.filter(b => !b.unlocked);

  const totalXp = unlocked.reduce((s, b) => s + b.xp, 0);

  const stagger = {
    container: { animate: { transition: { staggerChildren: 0.07 } } },
    item: { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } },
  };

  return (
    <>
      <motion.div
        variants={stagger.container}
        initial="initial"
        animate="animate"
        className="px-8 py-7 space-y-7 max-w-6xl mx-auto"
      >
        {/* ── Header ── */}
        <motion.div variants={stagger.item}>
          <p className="section-label mb-1">Gamification</p>
          <h1 className="text-2xl font-bold text-[var(--app-text)] tracking-tight">Achievements</h1>
        </motion.div>

        {/* ── Summary bar ── */}
        <motion.div variants={stagger.item} className="grid grid-cols-3 gap-4">
          {[
            { label: 'Unlocked', value: unlocked.length, color: '#34d399', bg: 'rgba(52,211,153,0.08)', border: 'rgba(52,211,153,0.2)' },
            { label: 'Locked',   value: locked.length,   color: 'var(--app-text-muted)', bg: 'var(--app-surface)', border: 'var(--app-border)' },
            { label: 'Total XP Earned', value: `+${totalXp}`, color: '#4cd7f6', bg: 'rgba(76,215,246,0.08)', border: 'rgba(76,215,246,0.2)' },
          ].map(s => (
            <div
              key={s.label}
              className="rounded-[14px] p-4"
              style={{ background: s.bg, border: `1px solid ${s.border}` }}
            >
              <p className="section-label mb-1.5">{s.label}</p>
              <p className="text-2xl font-bold tracking-tight" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </motion.div>

        {/* ── Unlocked ── */}
        <motion.section variants={stagger.item} className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[rgba(52,211,153,0.12)] flex items-center justify-center">
              <CheckCircle2 size={13} className="text-[#34d399]" />
            </div>
            <h2 className="text-[12px] font-bold text-[var(--app-text)] uppercase tracking-[0.08em]">Unlocked Badges</h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[rgba(52,211,153,0.1)] text-[#34d399] border border-[rgba(52,211,153,0.2)]">
              {unlocked.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {unlocked.map(badge => (
              <motion.div key={badge.id} variants={stagger.item}>
                <BadgeCard badge={badge} />
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* ── Locked ── */}
        <motion.section variants={stagger.item} className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[var(--app-surface-raised)] flex items-center justify-center border border-[var(--app-border)]">
              <LockKeyhole size={12} className="text-[var(--app-text-muted)]" />
            </div>
            <h2 className="text-[12px] font-bold text-[var(--app-text)] uppercase tracking-[0.08em]">In Progress</h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full badge-muted">
              {locked.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {locked.map(badge => (
              <motion.div key={badge.id} variants={stagger.item}>
                <BadgeCard badge={badge} onSimulateUnlock={handleSimulateUnlock} />
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* ── Footer tip ── */}
        <motion.div variants={stagger.item}>
          <div className="rounded-[14px] border border-[var(--app-border)] bg-[var(--app-surface)] p-4 flex items-center gap-3">
            <Award size={15} className="text-[#fbbf24] shrink-0" />
            <p className="text-[12px] text-[var(--app-text-muted)]">
              Complete tasks consistently to unlock badges and earn XP rewards!
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* ── Unlock celebration modal ── */}
      <AnimatePresence>
        {unlockingBadge && (
          <UnlockModal badge={unlockingBadge} onClose={() => setUnlockingBadge(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
