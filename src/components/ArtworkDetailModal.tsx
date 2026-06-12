import React from 'react';
import { Artwork, CATEGORIES } from '../types';
import { useAuth } from '../context/AuthContext';
import { X, Heart, Calendar, Tag, User, Sparkles, Image as ImageIcon, Edit2, Trash2, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ArtworkDetailModalProps {
  artwork: Artwork | null;
  isOpen: boolean;
  onClose: () => void;
  onLike: (artwork: Artwork) => void;
  onEdit: (artwork: Artwork) => void;
  onDelete: (artwork: Artwork) => void;
}

export const ArtworkDetailModal: React.FC<ArtworkDetailModalProps> = ({
  artwork,
  isOpen,
  onClose,
  onLike,
  onEdit,
  onDelete
}) => {
  const { user } = useAuth();
  if (!artwork || !isOpen) return null;

  const isOwner = user && user.uid === artwork.userId;
  const hasLiked = user && artwork.likes?.includes(user.uid);

  const getCategoryName = (catId: string) => {
    return CATEGORIES.find((c) => c.id === catId)?.name || '未分類';
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '剛剛';
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      const d = timestamp.toDate();
      return d.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    const dateObj = new Date(timestamp);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    return '剛剛';
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
        />

        {/* Modal panel: responsive bento block */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ type: 'spring', duration: 0.4 }}
          className="relative w-full max-w-5xl bg-white shadow-2xl rounded-3xl overflow-hidden flex flex-col md:flex-row z-10 max-h-[85vh] border border-slate-100"
        >
          {/* Close Floating Button (Mobile / Global) */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2.5 bg-slate-900/55 hover:bg-slate-900/75 text-white rounded-full transition-colors backdrop-blur-xs cursor-pointer focus:outline-hidden"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Left / Top Section: Image Box (scrollable/fitted) */}
          <div className="md:flex-1 bg-slate-950 flex items-center justify-center relative overflow-hidden aspect-video md:aspect-auto select-none">
            <img
              src={artwork.imageUrl}
              alt={artwork.title}
              className="w-full h-full max-h-[60vh] md:max-h-[85vh] object-contain object-center"
              referrerPolicy="no-referrer"
            />
            {/* View Source watermark links if any */}
            <a
              href={artwork.imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/50 hover:bg-black/75 backdrop-blur-md text-white text-[11px] font-bold rounded-lg transition-all"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              查看原圖
            </a>
          </div>

          {/* Right / Bottom Section: Text details */}
          <div className="w-full md:w-[380px] bg-white p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[50vh] md:max-h-full border-t md:border-t-0 md:border-l border-slate-100">
            <div className="space-y-6">
              
              {/* Category & Date Info */}
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 uppercase">
                  {getCategoryName(artwork.category)}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 font-mono">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDate(artwork.createdAt)}
                </span>
              </div>

              {/* Title & Stats */}
              <div className="space-y-2">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 leading-tight">
                  {artwork.title}
                </h2>

                {/* Creator card */}
                <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                  {artwork.userPhoto ? (
                    <img
                      src={artwork.userPhoto}
                      alt={artwork.userName}
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="h-10 w-10 bg-indigo-100 text-indigo-700 font-bold rounded-full flex items-center justify-center text-sm shadow-inner">
                      {artwork.userName.substring(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      創作者
                    </span>
                    <span className="text-sm font-semibold text-slate-700 truncate">
                      {artwork.userName}
                    </span>
                    {artwork.userEmail && (
                      <span className="text-[10px] text-slate-400 font-mono tracking-wide flex items-center gap-1">
                        <Mail className="h-2.5 w-2.5" />
                        {artwork.userEmail}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              {artwork.description ? (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    創作靈感與思維
                  </h4>
                  <p className="text-sm text-slate-650 leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-100/50 whitespace-pre-line">
                    {artwork.description}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic">本作品尚無詳細故事描述。</p>
              )}

              {/* Tags Pillbox */}
              {artwork.tags && artwork.tags.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" /> 作品標籤
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {artwork.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-sm font-medium hover:bg-indigo-100/60 transition-colors cursor-default"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Actions Row */}
            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between gap-4 bg-white">
              
              {/* Interaction like triggers */}
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onLike(artwork)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-sm font-semibold transition-all cursor-pointer shadow-xs ${
                    hasLiked
                      ? 'bg-red-50 border-red-200 text-red-600'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`h-4.5 w-4.5 ${hasLiked ? 'fill-current' : ''}`} />
                  <span>{hasLiked ? '已喜愛' : '喜愛作品'}</span>
                </motion.button>
                <span className="font-mono text-base font-bold text-slate-700">
                  {artwork.likes?.length || 0}
                </span>
              </div>

              {/* Ownership tools (Edit and Delete) */}
              {isOwner && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(artwork);
                      onClose(); // Auto close detail view when opening editor
                    }}
                    className="p-2.5 text-amber-600 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-all cursor-pointer"
                    title="編輯作品"
                  >
                    <Edit2 className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(artwork);
                      onClose(); // Close details on deletion
                    }}
                    className="p-2.5 text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-all cursor-pointer"
                    title="刪除作品"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
              )}

            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
