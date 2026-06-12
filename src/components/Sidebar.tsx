import React from 'react';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CategoryType } from '../types';
import * as Icons from 'lucide-react';
import { Sparkles, Image, ShieldAlert, LogIn, Plus, Heart, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const CategoryIcon = ({ name, className }: { name: string; className?: string }) => {
  const IconComponent = (Icons as any)[name] || Icons.HelpCircle;
  return <IconComponent className={className} />;
};

interface SidebarProps {
  activeCategory: CategoryType;
  onCategorySelect: (category: CategoryType) => void;
  artworkCountMap: Record<string, number>;
  totalCount: number;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  onOpenAuth: (defaultTab: 'login' | 'register') => void;
  onOpenUpload: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeCategory,
  onCategorySelect,
  artworkCountMap,
  totalCount,
  mobileMenuOpen,
  setMobileMenuOpen,
  onOpenAuth,
  onOpenUpload
}) => {
  const { user } = useAuth();

  const handleCategoryClick = (id: CategoryType) => {
    onCategorySelect(id);
    setMobileMenuOpen(false); // Auto close mobile sidebar on category selection
  };

  const getCategoryCount = (id: CategoryType) => {
    if (id === 'all') {
      return totalCount;
    }
    return artworkCountMap[id] || 0;
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-transparent">
      {/* Category Navigation Group */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-7">
        <div>
          <h4 className="px-3 text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
            作品分類
          </h4>
          <nav className="space-y-1.5">
            {CATEGORIES.map((cat) => {
              const count = getCategoryCount(cat.id);
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${
                    isActive
                      ? 'bg-white/50 border-white/60 text-purple-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/20 border-transparent'
                  }`}
                  id={`cat-btn-${cat.id}`}
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon
                      name={cat.icon}
                      className={`h-4.5 w-4.5 ${isActive ? 'text-purple-600' : 'text-slate-450'}`}
                    />
                    <span>{cat.name}</span>
                  </div>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded-fullTransition ${
                      isActive ? 'bg-purple-150 text-purple-800 font-bold' : 'bg-white/40 border border-white/50 text-slate-500 font-medium'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Highlight Stats / Creative Banner */}
        <div className="mt-auto">
          {user ? (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-550 to-purple-650 text-white shadow-xl shadow-purple-500/10 relative overflow-hidden">
              <div className="absolute top-[-20px] right-[-20px] w-16 h-16 bg-white/20 rounded-full blur-xl" />
              <p className="text-[10px] opacity-80 uppercase tracking-wider">儲存空間</p>
              <p className="text-lg font-extrabold mb-2.5">2.4 GB <span className="text-[10px] font-normal opacity-70">/ 10 GB</span></p>
              <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden mb-3">
                <div className="w-[24%] h-full bg-white rounded-full"></div>
              </div>
              <button
                type="button"
                onClick={onOpenUpload}
                className="w-full flex items-center justify-center gap-1 bg-white hover:bg-slate-50 text-purple-950 py-2 px-3 rounded-xl text-xs font-bold cursor-pointer shadow-sm transition-all active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" /> 立即上傳作品
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-white/40 border border-white/60 backdrop-blur-md relative overflow-hidden shadow-xs">
              <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                想要發表創作？
              </h5>
              <p className="text-xs text-slate-500 leading-relaxed mb-3">
                創作者登入後即可新增、編輯和刪除插畫作品，與大家分享您的絕妙創意！
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full block bg-gradient-to-r from-purple-600 to-blue-600 hover:brightness-105 text-white text-center py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-all"
              >
                註冊加入
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="w-full mt-2.5 text-purple-600 hover:text-purple-800 text-center text-xs font-bold cursor-pointer"
              >
                登入帳號
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar Footer info */}
      <div className="p-4 border-t border-white/20 bg-white/5 text-center">
        <p className="text-[10px] text-slate-450 font-mono">
          繪創作品平台 © 2026
        </p>
        <p className="text-[9px] text-slate-400 mt-0.5">
          Firebase Auth • Firestore • Storage
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Persistent) */}
      <aside className="hidden lg:block w-64 border-r border-white/35 h-[calc(100vh-64px)] sticky top-16 shrink-0 bg-white/10 backdrop-blur-md z-10">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (with slide-over animations) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            />

            {/* Content panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="relative flex w-full max-w-xs flex-col bg-white/70 backdrop-blur-xl border-r border-white/60 h-full shadow-2xl z-10"
            >
              {/* Drawer header */}
              <div className="flex h-16 items-center justify-between px-6 border-b border-white/40 bg-white/30 backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-gradient-to-tr from-purple-600 to-blue-500 text-white rounded-lg">
                    <Sparkles className="h-4.5 w-4.5" />
                  </div>
                  <span className="text-sm font-bold text-slate-800 tracking-tight">
                    分類選單
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/20"
                >
                  <Icons.X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer body */}
              <div className="flex-1 overflow-y-auto">
                {sidebarContent}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
