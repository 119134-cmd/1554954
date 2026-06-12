import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Search, Plus, LogIn, LogOut, Menu, User } from 'lucide-react';
import { motion } from 'motion/react';

interface NavbarProps {
  onSearchChange: (query: string) => void;
  searchQuery: string;
  onOpenAuth: (defaultTab: 'login' | 'register') => void;
  onOpenUpload: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onSearchChange,
  searchQuery,
  onOpenAuth,
  onOpenUpload,
  mobileMenuOpen,
  setMobileMenuOpen
}) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/30 backdrop-blur-md border-b border-white/40 shadow-xs">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Left section: Hamburger (Mobile) and Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 -ml-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-white/20 lg:hidden focus:outline-hidden transition-colors"
            id="mobile-menu-toggle"
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-purple-650 to-indigo-500 text-white rounded-xl shadow-md shadow-purple-600/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight hidden sm:block bg-clip-text text-transparent bg-gradient-to-r from-purple-650 to-indigo-600">
              繪創空間 <span className="text-xs text-purple-650 font-semibold px-1.5 py-0.5 rounded-full bg-white/50 border border-white/60 ml-1 backdrop-blur-xs">插畫作品管理</span>
            </span>
          </div>
        </div>

        {/* Center section: Search Bar */}
        <div className="flex-1 max-w-md mx-4 sm:mx-8">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 sm:py-2 bg-white/40 border border-white/60 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-purple-400/30 focus:border-purple-400 backdrop-blur-xs transition-all focus:bg-white/60"
              placeholder="搜尋作品名稱、技術細節、創作者或標籤..."
            />
          </div>
        </div>

        {/* Right section: Actions and User Account */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {/* Upload Button */}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onOpenUpload}
                className="hidden md:flex items-center gap-1.5 bg-gradient-to-r from-purple-650 to-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer shadow-md shadow-purple-600/10"
              >
                <Plus className="h-4 w-4" />
                上傳插畫
              </motion.button>

              {/* User Avatar & Name */}
              <div className="flex items-center gap-2.5 pl-2 border-l border-white/40 animate-fade-in">
                <div className="flex flex-col items-end text-right hidden lg:flex">
                  <span className="text-sm font-semibold text-slate-700">
                    {user.displayName || '創作者'}
                  </span>
                  <span className="text-[10px] text-slate-450 font-mono">
                    {user.email}
                  </span>
                </div>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'user'}
                    className="h-9 w-9 rounded-full object-cover ring-2 ring-white/60"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-9 w-9 bg-linear-to-tr from-purple-500 to-indigo-500 text-white font-bold rounded-full flex items-center justify-center shadow-inner text-sm">
                    {(user.displayName || user.email || 'U').substring(0, 1).toUpperCase()}
                  </div>
                )}

                {/* Logout Button */}
                <button
                  type="button"
                  onClick={() => logout()}
                  title="登出系統"
                  className="p-2 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50/50 transition-colors focus:outline-hidden"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="text-slate-600 hover:text-slate-800 px-3 py-1.5 text-sm font-semibold transition-colors focus:outline-hidden cursor-pointer hover:bg-white/10 rounded-lg"
              >
                登入
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="bg-white/50 hover:bg-white/70 text-purple-700 px-4 py-1.5 rounded-xl text-sm font-semibold transition-colors focus:outline-hidden cursor-pointer border border-white/60 shadow-xs"
              >
                註冊
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};
