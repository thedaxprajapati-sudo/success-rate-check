import {useEffect, useState, type FormEvent} from 'react';
import {ArrowLeft, Check, Moon, Sun} from 'lucide-react';
import type {ThemeMode, UserProfile} from '../types';

interface ProfileViewProps {
  user: UserProfile;
  theme: ThemeMode;
  onSaveProfile: (updates: {
    displayName: string;
    title: string;
    bio: string;
    theme: ThemeMode;
  }) => Promise<void>;
  onToggleTheme: () => void;
  onBackToChat: () => void;
}

export function ProfileView({
  user,
  theme,
  onSaveProfile,
  onToggleTheme,
  onBackToChat,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [title, setTitle] = useState(user.title);
  const [bio, setBio] = useState(user.bio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDisplayName(user.displayName);
    setTitle(user.title);
    setBio(user.bio);
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        title: title.trim(),
        bio: bio.trim(),
        theme,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-slate-950">
      <header className="h-16 px-6 flex items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToChat}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to rooms</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
          <h1 className="text-base font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
            Profile settings
          </h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          <section className="flex items-center gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div
              className="w-14 h-14 rounded-full bg-blue-600 text-white text-lg font-semibold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {user.avatarInitials}
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50 truncate">
                {user.displayName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                {user.title} · {user.email}
              </p>
            </div>
          </section>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Identity
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Updates appear on your messages across all team rooms.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Display name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      setSaved(false);
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="profile-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Role title
                  </label>
                  <input
                    id="profile-title"
                    type="text"
                    maxLength={80}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setSaved(false);
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Account email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  readOnly
                  value={user.email}
                  className="w-full px-3.5 py-2 text-sm bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-400 cursor-not-allowed"
                />
              </div>

              <div>
                <label htmlFor="profile-bio" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={280}
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    setSaved(false);
                  }}
                  placeholder="A short note about your role or focus."
                  className="w-full resize-none px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                <div className="mt-1 text-right font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {bio.length} / 280
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Appearance
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose between light and dark interface themes.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</span>
              </button>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-4 py-3">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-4">
              <div className="text-sm">
                {saved && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Changes saved
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
