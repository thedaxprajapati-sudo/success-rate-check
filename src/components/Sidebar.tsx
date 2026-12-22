import {Hash, LogOut, MessageSquare, Moon, Settings, Sun} from 'lucide-react';
import type {ChatRoom, ThemeMode, UserProfile} from '../types';

interface SidebarProps {
  rooms: ChatRoom[];
  activeRoomId: string;
  activeView: 'chat' | 'profile';
  user: UserProfile;
  theme: ThemeMode;
  onSelectRoom: (roomId: string) => void;
  onOpenProfile: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function Sidebar({
  rooms,
  activeRoomId,
  activeView,
  user,
  theme,
  onSelectRoom,
  onOpenProfile,
  onToggleTheme,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
      <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
          PulseChat Test
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Workspace navigation">
        <div>
          <h2 className="px-2.5 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Rooms
          </h2>
          <ul className="space-y-0.5">
            {rooms.map((room) => {
              const isActive = activeView === 'chat' && room.id === activeRoomId;
              return (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() => onSelectRoom(room.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Hash className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                      <span className="truncate">{room.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                      {room.messageCount}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h2 className="px-2.5 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Account
          </h2>
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={onOpenProfile}
                aria-current={activeView === 'profile' ? 'page' : undefined}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  activeView === 'profile'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <span>Profile settings</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onToggleTheme}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                )}
                <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
              </button>
            </li>
          </ul>
        </div>
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {user.avatarInitials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {user.displayName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {user.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
