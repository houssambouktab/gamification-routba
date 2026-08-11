import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Save, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Card, CardTitle, CardSubtitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { supabase } from '../lib/supabase';

const stagger = {
  container: { animate: { transition: { staggerChildren: 0.06 } } },
  item: { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } },
};

export default function SettingsPage() {
  const [passwords, setPasswords] = useState({ newPw: '', confirm: '' });
  const [showPw, setShowPw]       = useState<Record<string, boolean>>({});
  const [pwError, setPwError]     = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);
  const [isSaving, setIsSaving]   = useState(false);

  const toggleShow = (k: string) => setShowPw(s => ({ ...s, [k]: !s[k] }));

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess(false);

    // Simple validation — just require the passwords to match and have at least 1 char
    if (!passwords.newPw) {
      setPwError('Enter a new password.');
      return;
    }
    if (passwords.newPw !== passwords.confirm) {
      setPwError('Passwords do not match.');
      return;
    }

    setIsSaving(true);

    // Call Supabase Auth — updates the password for the currently logged-in user
    const { error } = await supabase.auth.updateUser({ password: passwords.newPw });

    setIsSaving(false);

    if (error) {
      // Surface the exact Supabase error (e.g. "New password should be different from the old password")
      setPwError(error.message);
    } else {
      setPwSuccess(true);
      setPasswords({ newPw: '', confirm: '' });
      setTimeout(() => setPwSuccess(false), 4000);
    }
  };

  return (
    <motion.div variants={stagger.container} initial="initial" animate="animate" className="p-6 space-y-5 max-w-2xl">
      <motion.div variants={stagger.item}>
        <p className="section-label mb-1">Account</p>
        <h1 className="text-2xl font-bold text-[var(--app-text)] tracking-tight">Settings</h1>
      </motion.div>

      {/* ── Change Password ── */}
      <motion.div variants={stagger.item}>
        <Card>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-[rgba(76,215,246,0.1)] flex items-center justify-center shrink-0">
              <Lock size={15} className="text-[var(--brand)]" />
            </div>
            <div>
              <CardTitle>Change Password</CardTitle>
              <CardSubtitle>Set a new password for your account</CardSubtitle>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-3.5">
            <Input
              label="New Password"
              type={showPw.newPw ? 'text' : 'password'}
              value={passwords.newPw}
              onChange={e => setPasswords(p => ({ ...p, newPw: e.target.value }))}
              placeholder="e.g. sara123"
              rightIcon={
                <button type="button" onClick={() => toggleShow('newPw')}>
                  {showPw.newPw ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              }
            />
            <Input
              label="Confirm New Password"
              type={showPw.confirm ? 'text' : 'password'}
              value={passwords.confirm}
              onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))}
              placeholder="Repeat the password"
              rightIcon={
                <button type="button" onClick={() => toggleShow('confirm')}>
                  {showPw.confirm ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              }
            />

            {/* Error */}
            {pwError && (
              <div className="flex items-center gap-2 text-xs text-red-400 bg-[rgba(248,113,113,0.08)] border border-[rgba(248,113,113,0.2)] rounded-xl px-3 py-2.5">
                <AlertCircle size={13} className="shrink-0" />
                {pwError}
              </div>
            )}

            {/* Success */}
            {pwSuccess && (
              <div className="flex items-center gap-2 text-xs text-emerald-400 bg-[rgba(52,211,153,0.08)] border border-[rgba(52,211,153,0.2)] rounded-xl px-3 py-2.5">
                <CheckCircle2 size={13} className="shrink-0" />
                Password updated successfully.
              </div>
            )}

            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving
                ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
                : <><Save size={13} /> Update Password</>}
            </Button>
          </form>
        </Card>
      </motion.div>
    </motion.div>
  );
}
