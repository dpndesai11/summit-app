import { useState } from 'react';
import useDarkMode from './useDarkMode.js';

// Client-side password gate wrapped around a whole app. The unlocked flag is
// kept in sessionStorage, which is per-tab but shared across paths on the
// same origin — so one unlock covers Planner, Fitness and Eat while you move
// between them in a tab. (Same behaviour as the single merged app had; how
// strong this is as protection is a known, separately-tracked question.)
const SESSION_KEY = 'summit_authed';

export default function AuthGate({ title = 'Summit', subtitle, children }) {
  const [isAuthed, setIsAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  // Applies the saved light/dark choice here too: the app that normally does it
  // isn't mounted until the screen is unlocked.
  useDarkMode();

  if (isAuthed) return children;

  const handleUnlock = () => {
    if (passwordInput === import.meta.env.VITE_APP_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, '1');
      setIsAuthed(true);
    } else {
      setPasswordError(true);
      setPasswordInput('');
      setTimeout(() => setPasswordError(false), 1500);
    }
  };

  // The password field is auto-focused on every launch, and iOS Safari zooms
  // into any focused input whose text is under 16px (and stays zoomed after
  // unlocking) — hence text-base here and maximum-scale=1 in each index.html.
  return (
    <div className="lock-screen min-h-screen bg-[#f7f7f5] dark:bg-[#14101f] flex items-center justify-center">
      <div className="flex flex-col items-center gap-6 w-72">
        <div className="text-center">
          <div className="lock-title text-2xl font-semibold text-black dark:text-white">{title}</div>
          {subtitle && <div className="lock-subtitle text-xs text-black dark:text-white mt-1">{subtitle}</div>}
        </div>
        <div className={`w-full flex flex-col gap-3 ${passwordError ? 'animate-bounce' : ''}`}>
          <input
            type="password"
            placeholder="Password"
            value={passwordInput}
            onChange={e => setPasswordInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUnlock()}
            autoFocus
            className={`w-full bg-white dark:bg-[#211b34] border ${passwordError ? 'border-danger' : 'border-gray-200 dark:border-violet-400/15'} rounded-lg px-4 py-3 text-black dark:text-white text-base outline-none focus:border-focus-ring transition-colors`}
          />
          <button
            onClick={handleUnlock}
            className="w-full bg-primary text-on-primary font-medium text-sm py-3 rounded-lg hover:bg-primary-hover transition-colors"
          >
            Unlock
          </button>
          {passwordError && <p className="text-danger text-xs text-center">Incorrect password</p>}
        </div>
      </div>
    </div>
  );
}
