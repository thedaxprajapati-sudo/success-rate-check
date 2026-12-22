import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ApiError,
  fetchMessages,
  fetchRooms,
  logout,
  sendMessage,
  setAuthToken,
  updateUserProfile,
} from './api';
import {ChatView} from './components/ChatView';
import {LoginView} from './components/LoginView';
import {ProfileView} from './components/ProfileView';
import {Sidebar} from './components/Sidebar';
import type {ChatMessage, ChatRoom, ThemeMode, UserProfile} from './types';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem('pulsechat-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<'chat' | 'profile'>('chat');
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('pulsechat-theme', theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  const handleAuthExpired = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setRooms([]);
    setMessages([]);
    setActiveView('chat');
    setSearchQuery('');
  }, []);

  const loadRooms = useCallback(async () => {
    try {
      const data = await fetchRooms();
      setRooms(data);
      setActiveRoomId((prev) => (data.some((room) => room.id === prev) ? prev : data[0]?.id ?? 'general'));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleAuthExpired();
      }
    }
  }, [handleAuthExpired]);

  const loadMessages = useCallback(
    async (roomId: string, query: string, showSpinner: boolean) => {
      if (!roomId) return;
      if (showSpinner) setLoadingMessages(true);
      try {
        const data = await fetchMessages(roomId, query);
        setMessages(data);
        setMessagesError(null);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleAuthExpired();
          return;
        }
        setMessagesError(err instanceof Error ? err.message : 'Unable to load messages.');
      } finally {
        if (showSpinner) setLoadingMessages(false);
      }
    },
    [handleAuthExpired],
  );

  useEffect(() => {
    if (!user) return;
    void loadRooms();
  }, [user, loadRooms]);

  useEffect(() => {
    if (!user || activeView !== 'chat' || !activeRoomId) return;
    const timer = window.setTimeout(() => {
      void loadMessages(activeRoomId, searchQuery, true);
    }, searchQuery ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [user, activeView, activeRoomId, searchQuery, loadMessages]);

  useEffect(() => {
    if (!user || activeView !== 'chat' || !activeRoomId) return;
    const interval = window.setInterval(() => {
      void loadMessages(activeRoomId, searchQuery, false);
      void loadRooms();
    }, 5000);
    return () => window.clearInterval(interval);
  }, [user, activeView, activeRoomId, searchQuery, loadMessages, loadRooms]);

  const handleToggleTheme = useCallback(() => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user) {
      void updateUserProfile(user.id, {theme: next})
        .then((updated) => setUser(updated))
        .catch(() => {
          // Keep local theme active if background preference sync fails
        });
    }
  }, [theme, user]);

  const handleAuthenticated = useCallback((authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setActiveView('chat');
    setActiveRoomId('general');
    setSearchQuery('');
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    handleAuthExpired();
  }, [handleAuthExpired]);

  const handleSelectRoom = useCallback((roomId: string) => {
    setActiveRoomId(roomId);
    setActiveView('chat');
    setSearchQuery('');
  }, []);

  const handleSendMessage = useCallback(
    async (body: string) => {
      const created = await sendMessage(activeRoomId, body);
      setMessages((prev) => [...prev, created]);
      setRooms((prev) =>
        prev.map((room) =>
          room.id === activeRoomId
            ? {...room, messageCount: room.messageCount + 1}
            : room,
        ),
      );
    },
    [activeRoomId],
  );

  const handleSaveProfile = useCallback(
    async (updates: {displayName: string; title: string; bio: string; theme: ThemeMode}) => {
      if (!user) return;
      const updated = await updateUserProfile(user.id, updates);
      setUser(updated);
      setTheme(updated.theme);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.authorId === updated.id
            ? {
                ...msg,
                authorName: updated.displayName,
                authorTitle: updated.title,
                authorInitials: updated.avatarInitials,
              }
            : msg,
        ),
      );
    },
    [user],
  );

  const activeRoom = useMemo(
    () => rooms.find((room) => room.id === activeRoomId) ?? null,
    [rooms, activeRoomId],
  );

  if (!user) {
    return (
      <LoginView
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        rooms={rooms}
        activeRoomId={activeRoomId}
        activeView={activeView}
        user={user}
        theme={theme}
        onSelectRoom={handleSelectRoom}
        onOpenProfile={() => setActiveView('profile')}
        onToggleTheme={handleToggleTheme}
        onLogout={() => {
          void handleLogout();
        }}
      />

      {activeView === 'chat' ? (
        <ChatView
          room={activeRoom}
          messages={messages}
          currentUserId={user.id}
          loading={loadingMessages}
          error={messagesError}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSendMessage={handleSendMessage}
        />
      ) : (
        <ProfileView
          user={user}
          theme={theme}
          onSaveProfile={handleSaveProfile}
          onToggleTheme={handleToggleTheme}
          onBackToChat={() => setActiveView('chat')}
        />
      )}
    </div>
  );
}
