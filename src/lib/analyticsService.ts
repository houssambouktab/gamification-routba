/**
 * analyticsService.ts
 *
 * Central service for writing to `analytics_events`.
 * This is NOT for XP — it is purely an activity/audit log for dashboards,
 * charts, and reports.
 *
 * Every important application action must call logEvent().
 * Do not use analytics_events to calculate XP or gamification state.
 */

import { supabase } from './supabase';

export type EventCategory =
  | 'auth'
  | 'task'
  | 'gamification'
  | 'account'
  | 'system';

export type EventType =
  // Auth
  | 'user_login'
  | 'user_registered'
  // Task lifecycle
  | 'task_created'
  | 'task_updated'
  | 'task_submitted'
  | 'task_approved'
  | 'task_rejected'
  | 'task_archived'
  | 'task_restored'
  // Gamification
  | 'badge_earned'
  | 'level_up'
  // Account management
  | 'account_approved'
  | 'account_rejected'
  | 'manager_assigned';

interface LogEventParams {
  userId: string;
  eventType: EventType;
  eventCategory: EventCategory;
  relatedEntityId?: string | number | null;
  metadata?: Record<string, unknown>;
}

/**
 * Fire-and-forget analytics event logger.
 * Errors are swallowed so they never break the main user flow.
 */
export async function logEvent(params: LogEventParams): Promise<void> {
  const { error } = await supabase.from('analytics_events').insert({
    user_id: params.userId,
    event_type: params.eventType,
    event_category: params.eventCategory,
    related_entity_id: params.relatedEntityId ?? null,
    metadata: params.metadata ?? null,
  });

  if (error) {
    // Non-blocking: log to console but never throw
    console.warn('[analyticsService] Failed to log event:', error.message);
  }
}
