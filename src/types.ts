export interface Artwork {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  tags: string[];
  userId: string;
  userName: string;
  userEmail: string;
  userPhoto?: string;
  createdAt: any; // Can be Firebase Timestamp or ISO string
  likes: string[]; // List of user IDs who liked this artwork
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export type CategoryType = 'all' | 'character' | 'landscape' | 'fantasy' | 'concept' | 'scifi' | 'cute' | 'other';

export interface CategoryInfo {
  id: CategoryType;
  name: string;
  icon: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'all', name: '全部作品', icon: 'Grid' },
  { id: 'character', name: '角色設計', icon: 'User' },
  { id: 'landscape', name: '場景空間', icon: 'Compass' },
  { id: 'fantasy', name: '奇幻魔法', icon: 'Sparkles' },
  { id: 'concept', name: '概念美術', icon: 'Lightbulb' },
  { id: 'scifi', name: '科幻未來', icon: 'Cpu' },
  { id: 'cute', name: 'Q版可愛', icon: 'Heart' },
  { id: 'other', name: '其他分類', icon: 'MoreHorizontal' }
];
