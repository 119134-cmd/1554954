import React from 'react';
import { Artwork, CATEGORIES } from '../types';
import { useAuth } from '../context/AuthContext';
import { Heart, Edit2, Trash2, Tag, Calendar, User, Eye } from 'lucide-react';
import { motion } from 'motion/react';

interface CardProps {
  artwork: Artwork;
  onView: (artwork: Artwork) => void;
  onEdit: (artwork: Artwork) => void;
  onDelete: (artwork: Artwork) => void;
  onLike: (artwork: Artwork) => void;
}

export const Card: React.FC<CardProps> = ({
  artwork,
  onView,
  onEdit,
  onDelete,
  onLike
}) => {
  const { user } = useAuth();
  const isOwner = user && user.uid === artwork.userId;
  const hasLiked = user && artwork.likes?.includes(user.uid);

  const getCategoryName = (catId: string) => {
    return CATEGORIES.find((c) => c.id === catId)?.name || '未分類';
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '剛剛';
    // Firestore Timestamp
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      const d = timestamp.toDate();
      return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    }
    // JS Date string or object
    const dateObj = new Date(timestamp);
    if (!isNaN(dateObj.getTime())) {
      return `${dateObj.getFullYear()}年${dateObj.getMonth() + 1}月${dateObj.getDate()}日`;
    }
    return '剛剛';
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white/40 border border-white/65 shadow-xs hover:shadow-xl hover:shadow-purple-200/20 backdrop-blur-md transition-all h-full"
    >
      {/* Visual Image frame */}
      <div className="relative aspect-4/3 w-full overflow-hidden bg-white/15 border-b border-white/30 shrink-0">
        <img
          src={artwork.imageUrl}
          alt={artwork.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
          onClick={() => onView(artwork)}
          referrerPolicy="no-referrer"
          loading="lazy"
        />

        {/* Category Badge overlay */}
        <span className="absolute top-3 left-3 bg-white/60 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] font-bold text-purple-700 tracking-wider shadow-xs uppercase border border-white/50">
          {getCategoryName(artwork.category)}
        </span>

        {/* Hover Quick actions overlay */}
        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onView(artwork)}
            className="p-2.5 bg-white/90 text-slate-800 rounded-full hover:bg-white hover:text-purple-600 transition-colors shadow-sm cursor-pointer"
            title="查看完整作品與靈感"
          >
            <Eye className="h-5 w-5" />
          </button>
          
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => onEdit(artwork)}
                className="p-2.5 bg-white/90 text-slate-800 rounded-full hover:bg-white hover:text-amber-600 transition-colors shadow-sm cursor-pointer"
                title="編輯作品內容"
              >
                <Edit2 className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(artwork)}
                className="p-2.5 bg-white/90 text-slate-800 rounded-full hover:bg-white hover:text-red-600 transition-colors shadow-sm cursor-pointer"
                title="刪除這件作品"
              >
                <Trash2 className="h-4.5 w-4.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Artwork details wrapper */}
      <div className="p-4 flex-1 flex flex-col justify-between bg-transparent">
        <div className="space-y-1.5 flex-1">
          {/* Title */}
          <h4
            className="font-bold text-slate-800 text-sm sm:text-base hover:text-purple-700 transition-colors cursor-pointer truncate"
            onClick={() => onView(artwork)}
          >
            {artwork.title}
          </h4>

          {/* Sub description preview */}
          {artwork.description && (
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              {artwork.description}
            </p>
          )}

          {/* Tags list */}
          {artwork.tags && artwork.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {artwork.tags.slice(0, 3).map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center text-[10px] text-slate-600 bg-white/50 border border-white/60 px-1.5 py-0.5 rounded-sm font-semibold"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer meta info */}
        <div className="mt-4 pt-3 border-t border-white/40 flex items-center justify-between text-xs text-slate-500">
          
          {/* Author Widget */}
          <div className="flex items-center gap-2 max-w-[65%]">
            {artwork.userPhoto ? (
              <img
                src={artwork.userPhoto}
                alt={artwork.userName}
                className="h-5.5 w-5.5 rounded-full object-cover ring-1 ring-white"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-5.5 w-5.5 bg-white/60 text-purple-700 font-bold rounded-full flex items-center justify-center text-[10px] border border-white/50">
                {artwork.userName.substring(0, 1).toUpperCase()}
              </div>
            )}
            <span className="font-semibold text-slate-700 truncate">
              {isOwner ? '我畫的' : artwork.userName}
            </span>
          </div>

          {/* Likes trigger and count */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onLike(artwork)}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                hasLiked
                  ? 'text-red-500 hover:bg-red-50/50'
                  : 'text-slate-400 hover:text-red-500 hover:bg-white/20'
              }`}
              title={hasLiked ? '取消喜愛' : '喜愛作品'}
            >
              <Heart className={`h-4.5 w-4.5 ${hasLiked ? 'fill-current' : ''}`} />
            </button>
            <span className={`font-semibold font-mono text-xs ${hasLiked ? 'text-red-500' : 'text-slate-650'}`}>
              {artwork.likes?.length || 0}
            </span>
          </div>

        </div>

      </div>
    </motion.article>
  );
};
