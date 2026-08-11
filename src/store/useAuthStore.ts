import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { User } from '../types/user';
import { logEvent } from '../lib/analyticsService';
import { calcLevel } from '../lib/constants';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  pendingUsers: User[];
  allUsers: User[];
  login: (email: string, password: string) => Promise<{ error: string | null }>;
  register: (data: any) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  initializeAuth: () => void;
  fetchPendingUsers: () => Promise<void>;
  fetchAllUsers: () => Promise<void>;
  approvePending: (id: string, finalRole?: User['role'], managerId?: string | null) => Promise<void>;
  rejectPending: (id: string) => Promise<void>;
  updateUser: (id: string, updates: Partial<User>) => Promise<void>;
  addXp: (userId: string, xpAmount: number, reason: string, taskId?: string) => Promise<void>;
}

const mapSupabaseUser = (sbUser: any, dbUser: any): User | null => {
  if (!sbUser) return null;
  return {
    id: sbUser.id,
    email: sbUser.email || '',
    name: dbUser?.full_name || sbUser.user_metadata?.name || 'User',
    role: dbUser?.role || 'user',
    requestedRole: dbUser?.requested_role,
    accountStatus: dbUser?.account_status === 'approved' ? 'active' : (dbUser?.account_status || 'pending'),
    managerId: dbUser?.manager_id,
    approvedBy: dbUser?.approved_by,
    approvedAt: dbUser?.approved_at,
    xp: dbUser?.total_xp || 0,
    level: dbUser?.level || 1,
    streak: dbUser?.streak || 0,
    createdAt: sbUser.created_at || new Date().toISOString(),
    avatarUrl: dbUser?.avatar_url,
    avatarColor: '#4cd7f6',
  };
};

const mapDbUser = (dbUser: any): User => ({
  id: dbUser.id || dbUser.email,
  email: dbUser.email || '',
  name: dbUser.full_name || 'User',
  role: dbUser.role || 'user',
  requestedRole: dbUser.requested_role,
  accountStatus: dbUser.account_status === 'approved' ? 'active' : (dbUser.account_status || 'pending'),
  managerId: dbUser.manager_id,
  approvedBy: dbUser.approved_by,
  approvedAt: dbUser.approved_at,
  xp: dbUser.total_xp || 0,
  level: dbUser.level || 1,
  streak: dbUser.streak || 0,
  createdAt: dbUser.created_at || new Date().toISOString(),
  avatarUrl: dbUser.avatar_url,
  avatarColor: '#4cd7f6',
});


export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  pendingUsers: [],
  allUsers: [],

  login: async (email, password) => {
    set({ isLoading: true });

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      set({ isLoading: false });
      return { error: authError.message };
    }

    const { data: dbData, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (dbError) {
      console.error('Database fetch error:', dbError.message);
    }

    const blockLoginStates = ['pending', 'rejected', 'terminated'];
    if (blockLoginStates.includes(dbData?.account_status)) {
      await supabase.auth.signOut();
      set({ isLoading: false });
      return { error: 'ACCOUNT_NOT_ACTIVE' };
    }

    set({
      user: mapSupabaseUser(authData.user, dbData),
      isAuthenticated: true,
      isInitialized: true,
      isLoading: false,
    });

    // ── Analytics: user login ──
    logEvent({
      userId: authData.user.id,
      eventType: 'user_login',
      eventCategory: 'auth',
    });

    return { error: null };
  },

  register: async ({ email, password, name, role }) => {
    set({ isLoading: true });

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          requested_role: role,
        },
      },
    });

    if (authError) {
      set({ isLoading: false });
      return { error: authError.message };
    }

    // ── Analytics: user registered ──
    if (authData.user) {
      logEvent({
        userId: authData.user.id,
        eventType: 'user_registered',
        eventCategory: 'auth',
        metadata: { requested_role: role },
      });
    }

    set({ isLoading: false });
    return { error: null };
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({ user: null, isAuthenticated: false });
  },

  initializeAuth: () => {
    let hasInitialized = false;

    const handleSession = async (session: any) => {
      if (session?.user) {
        const { data: dbData } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();

        const blockLoginStates = ['pending', 'rejected', 'terminated'];
        if (blockLoginStates.includes(dbData?.account_status)) {
          await supabase.auth.signOut();
          set({ user: null, isAuthenticated: false, isInitialized: true });
        } else {
          set({
            user: mapSupabaseUser(session.user, dbData),
            isAuthenticated: true,
            isInitialized: true,
          });
        }
      } else {
        set({ user: null, isAuthenticated: false, isInitialized: true });
      }
      hasInitialized = true;
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!hasInitialized) handleSession(session);
    });

    supabase.auth.onAuthStateChange(async (_event, session) => {
      handleSession(session);
    });
  },

  fetchPendingUsers: async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('account_status', 'pending');

    if (error) {
      console.error('Error fetching pending users:', error.message);
      return;
    }
    if (data) {
      set({ pendingUsers: data.map(mapDbUser) });
    }
  },

  fetchAllUsers: async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .neq('account_status', 'pending')
      .neq('account_status', 'rejected');

    if (error) {
      console.error('Error fetching all users:', error.message);
      return;
    }
    if (data) {
      set({ allUsers: data.map(mapDbUser) });
    }
  },

  approvePending: async (id: string, finalRole?: User['role'], managerId?: string | null) => {
    const currentUserId = useAuthStore.getState().user?.id;
    const updateData: any = {
      account_status: 'active',
      approved_by: currentUserId,
      approved_at: new Date().toISOString(),
    };

    if (finalRole) updateData.role = finalRole;
    if (managerId !== undefined) updateData.manager_id = managerId;

    const { error } = await supabase.from('users').update(updateData).eq('id', id);

    if (error) {
      console.error('Error approving user:', error.message);
    } else {
      set((state) => ({
        pendingUsers: state.pendingUsers.filter((u) => u.id !== id),
      }));

      // ── Analytics: account approved ──
      if (currentUserId) {
        logEvent({
          userId: id,                    // the user who was approved
          eventType: 'account_approved',
          eventCategory: 'account',
          metadata: {
            approved_by: currentUserId,
            assigned_role: finalRole,
            manager_id: managerId,
          },
        });

        // If a manager was assigned, also log that event
        if (managerId) {
          logEvent({
            userId: id,
            eventType: 'manager_assigned',
            eventCategory: 'account',
            metadata: { manager_id: managerId, assigned_by: currentUserId },
          });
        }
      }
    }
  },

  rejectPending: async (id: string) => {
    const currentUserId = useAuthStore.getState().user?.id;

    const { error } = await supabase
      .from('users')
      .update({ account_status: 'rejected' })
      .eq('id', id);

    if (error) {
      console.error('Error rejecting user:', error.message);
    } else {
      set((state) => ({
        pendingUsers: state.pendingUsers.filter((u) => u.id !== id),
      }));

      // ── Analytics: account rejected ──
      if (currentUserId) {
        logEvent({
          userId: id,
          eventType: 'account_rejected',
          eventCategory: 'account',
          metadata: { rejected_by: currentUserId },
        });
      }
    }
  },

  updateUser: async (id: string, updates: Partial<User>) => {
    const dbUpdates: any = {};
    if (updates.name !== undefined)          dbUpdates.full_name     = updates.name;
    if (updates.avatarUrl !== undefined)     dbUpdates.avatar_url    = updates.avatarUrl;
    if (updates.role)                        dbUpdates.role          = updates.role;
    if (updates.accountStatus)               dbUpdates.account_status = updates.accountStatus;
    if (updates.managerId !== undefined)     dbUpdates.manager_id    = updates.managerId;
    if (updates.xp !== undefined)            dbUpdates.total_xp      = updates.xp;
    if (updates.level !== undefined)         dbUpdates.level         = updates.level;
    if (updates.streak !== undefined)        dbUpdates.streak        = updates.streak;

    const { error } = await supabase.from('users').update(dbUpdates).eq('id', id);

    if (error) {
      console.error('Error updating user:', error.message);
      alert(`Error saving to database: ${error.message}`);
    } else {
      set((state) => ({
        allUsers: state.allUsers.map((u) => (u.id === id ? { ...u, ...updates } : u)),
        user: state.user?.id === id ? { ...state.user, ...updates } : state.user,
      }));
    }
  },

  /**
   * addXp — central XP mutation.
   *
   * 1. Calculates new total XP and level.
   * 2. Persists both to the `users` table.
   * 3. Inserts an `xp_history` audit record.
   * 4. If the user levelled up → awards level-up XP bonus,
   *    inserts a second xp_history record, and logs a level_up analytics event.
   * 5. Triggers badge check via `checkAndAwardBadges`.
   */
  addXp: async (userId: string, xpAmount: number, reason: string, taskId?: string) => {
    // Fetch the latest user state from DB to avoid stale closure values
    const { data: freshUser, error: fetchErr } = await supabase
      .from('users')
      .select('total_xp, level, full_name')
      .eq('id', userId)
      .single();

    if (fetchErr || !freshUser) {
      console.error('addXp: could not fetch user', fetchErr?.message);
      return;
    }

    const oldXp    = freshUser.total_xp || 0;
    const oldLevel = freshUser.level    || 1;
    const newXp    = oldXp + xpAmount;
    const newLevel = calcLevel(newXp);

    // 1. Update user in DB
    await useAuthStore.getState().updateUser(userId, { xp: newXp, level: newLevel });

    // 2. Insert xp_history record
    const { error: xpHistErr } = await supabase.from('xp_history').insert({
      user_id:         userId,
      xp_change:       xpAmount,
      reason,
    });
    if (xpHistErr) {
      console.warn('addXp: xp_history insert failed:', xpHistErr.message);
    }

    // 3. Level-up bonus (only if level actually increased)
    if (newLevel > oldLevel) {
      const levelBonus = 100 * newLevel; // e.g. level 2 = +200 XP, level 3 = +300 XP

      // Apply bonus XP
      const bonusXp    = (newXp) + levelBonus;
      const bonusLevel = calcLevel(bonusXp);
      await useAuthStore.getState().updateUser(userId, { xp: bonusXp, level: bonusLevel });

      // xp_history: level-up bonus record
      await supabase.from('xp_history').insert({
        user_id:         userId,
        xp_change:       levelBonus,
        reason:          `Level up bonus — reached Level ${newLevel}`,
      });

      // Analytics: level_up
      logEvent({
        userId,
        eventType:      'level_up',
        eventCategory:  'gamification',
        metadata: {
          old_level: oldLevel,
          new_level: newLevel,
          bonus_xp:  levelBonus,
        },
      });
    }

    // 4. Check badge eligibility after every XP change
    await checkAndAwardBadges(userId);
  },
}));

/* ─────────────────────────────────────────────────────────────────────────
   BADGE ENGINE
   Runs after every XP mutation. Reads all active badges, computes the user's
   current progress for each condition, and awards any newly earned badges.
   ───────────────────────────────────────────────────────────────────────── */
async function checkAndAwardBadges(userId: string): Promise<void> {
  // Fetch fresh user data
  const { data: dbUser } = await supabase
    .from('users')
    .select('total_xp, level, streak, role, manager_id, full_name, created_at')
    .eq('id', userId)
    .single();
  if (!dbUser) return;

  // Fetch all active badges the user hasn't earned yet
  const { data: earned } = await supabase
    .from('user_badges')
    .select('badge_id')
    .eq('user_id', userId);
  const earnedIds = new Set((earned || []).map((r: any) => r.badge_id));

  const { data: allBadges } = await supabase
    .from('badges')
    .select('*')
    .eq('is_active', true);
  if (!allBadges || allBadges.length === 0) return;

  // Compute task-based stats (needed for many condition types)
  const { data: userTasks } = await supabase
    .from('tasks')
    .select('status, xp_value, assigned_to, assigned_by')
    .eq('assigned_to', userId);

  const tasksCompleted   = (userTasks || []).filter((t: any) => t.status === 'done').length;
  const totalTasks       = (userTasks || []).length;
  const completionRate   = totalTasks > 0 ? (tasksCompleted / totalTasks) * 100 : 0;

  // Manager-specific stats
  const { data: createdTasks } = await supabase
    .from('tasks')
    .select('status, assigned_to')
    .eq('assigned_by', userId);
  const tasksCreated   = (createdTasks || []).length;
  const tasksApproved  = (createdTasks || []).filter((t: any) => t.status === 'done').length;

  const { data: teamMembers } = await supabase
    .from('users')
    .select('id, level')
    .eq('manager_id', userId);
  const teamSize        = (teamMembers || []).length;
  const teamLevelUps    = (teamMembers || []).filter((u: any) => u.level > 1).length;
  const teamTotalTasks  = tasksCreated;
  const teamDone        = tasksApproved;
  const teamCompletion  = teamTotalTasks > 0 ? (teamDone / teamTotalTasks) * 100 : 0;

  const accountDays = Math.floor(
    (Date.now() - new Date(dbUser.created_at || Date.now()).getTime()) / (1000 * 3600 * 24)
  );

  const userXp     = dbUser.total_xp  || 0;
  const userLevel  = dbUser.level     || 1;
  const userStreak = dbUser.streak    || 0;
  const userRole   = dbUser.role      || 'user';

  for (const badge of allBadges) {
    // Skip already earned
    if (earnedIds.has(badge.id)) continue;

    // Skip if badge targets a different role
    if (badge.target_role !== 'all' && badge.target_role !== userRole) continue;

    const target = badge.condition_value || 1;
    let progress = 0;

    switch (badge.condition_type) {
      case 'tasks_completed':
      case 'user_tasks_approved':     progress = tasksCompleted;        break;
      case 'xp_reached':              progress = userXp;                break;
      case 'level_reached':           progress = userLevel;             break;
      case 'streak_reached':          progress = userStreak;            break;
      case 'user_completion_rate':    progress = completionRate;        break;
      case 'tasks_created':           progress = tasksCreated;          break;
      case 'manager_tasks_approved':  progress = tasksApproved;         break;
      case 'manage_users':            progress = teamSize;              break;
      case 'team_completion_rate':    progress = teamCompletion;        break;
      case 'team_member_level_up':    progress = teamLevelUps;          break;
      case 'account_anniversary':
      case 'platform_veteran':
      case 'early_adopter':           progress = accountDays;           break;
      default:                        progress = 0;
    }

    if (progress < target) continue;

    // ── Award the badge ──
    const { error: insertErr } = await supabase.from('user_badges').insert({
      user_id:     userId,
      badge_id:    badge.id,
      unlocked_at: new Date().toISOString(),
    });

    if (insertErr) {
      console.warn(`checkAndAwardBadges: failed to insert badge ${badge.id}:`, insertErr.message);
      continue;
    }

    // XP reward for earning badge (use condition_value as a proxy for badge XP tier)
    const badgeXp = badge.condition_value >= 100 ? 1000
                  : badge.condition_value >= 50  ? 500
                  : badge.condition_value >= 10  ? 250
                  : 100;

    // XP history: badge reward
    await supabase.from('xp_history').insert({
      user_id:         userId,
      xp_change:       badgeXp,
      reason:          `Badge earned: ${badge.name}`,
    });

    // Update user XP in DB (avoid circular addXp to prevent infinite badge loops)
    const { data: latestUser } = await supabase
      .from('users')
      .select('total_xp, level')
      .eq('id', userId)
      .single();

    if (latestUser) {
      const updatedXp    = (latestUser.total_xp || 0) + badgeXp;
      const updatedLevel = calcLevel(updatedXp);
      await supabase.from('users').update({
        total_xp: updatedXp,
        level:    updatedLevel,
      }).eq('id', userId);

      // Sync local store if this is the current user
      const storeUser = useAuthStore.getState().user;
      if (storeUser?.id === userId) {
        useAuthStore.setState((s) => ({
          user: s.user ? { ...s.user, xp: updatedXp, level: updatedLevel } : s.user,
        }));
      }
    }

    // Analytics: badge_earned
    logEvent({
      userId,
      eventType:     'badge_earned',
      eventCategory: 'gamification',
      relatedEntityId: badge.id,
      metadata: {
        badge_name: badge.name,
        badge_xp:   badgeXp,
      },
    });

    // Notification to user
    const { useNotificationStore } = await import('./useNotificationStore');
    useNotificationStore.getState().sendNotification({
      userId,
      title:   '🏅 Badge Unlocked!',
      message: `You earned the "${badge.name}" badge and +${badgeXp} XP!`,
      type:    'badge',
      relatedEntityType: 'badge',
      relatedEntityId:   badge.id,
    });

    // Notify the manager
    if (dbUser.manager_id) {
      useNotificationStore.getState().sendNotification({
        userId:  dbUser.manager_id,
        title:   'Badge Unlocked',
        message: `${dbUser.full_name} earned the "${badge.name}" badge.`,
        type:    'badge',
        relatedEntityType: 'badge',
        relatedEntityId:   badge.id,
      });
    }
  }
}
