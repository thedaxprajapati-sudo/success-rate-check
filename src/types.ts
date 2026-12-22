export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  title: string;
  bio: string;
  avatarInitials: string;
  theme: ThemeMode;
  createdAt: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  description: string;
  messageCount: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorTitle: string;
  body: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}
