import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES } from '../types';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';
import { X, Upload, Image as ImageIcon, Link2, Loader2, Plus, Sparkles, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Artwork } from '../types';

interface ArtworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (artworkData: Omit<Artwork, 'id' | 'likes' | 'createdAt' | 'userId' | 'userName' | 'userEmail' | 'userPhoto'>) => Promise<void>;
  editingArtwork?: Artwork | null;
}

export const ArtworkModal: React.FC<ArtworkModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingArtwork
}) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('character');
  const [tagsInput, setTagsInput] = useState('');
  
  // Image states
  const [imageType, setImageType] = useState<'upload' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Statuses
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  useEffect(() => {
    if (editingArtwork) {
      setTitle(editingArtwork.title);
      setDescription(editingArtwork.description);
      setCategory(editingArtwork.category);
      setTagsInput(editingArtwork.tags.join(', '));
      setImageUrl(editingArtwork.imageUrl);
      setImagePreview(editingArtwork.imageUrl);
      setImageType('url'); // Defaut to url view if editing
    } else {
      resetForm();
    }
  }, [editingArtwork, isOpen]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('character');
    setTagsInput('');
    setImageType('upload');
    setImageUrl('');
    setSelectedFile(null);
    setImagePreview(null);
    setErrorMsg(null);
    setSuccessInfo(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const processSelectedFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('請上傳有效的圖片格式（png, jpg, jpeg, webp 等）。');
      return;
    }
    // Limit file size to 10MB
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('圖片檔案大小不能超過 10MB。');
      return;
    }

    setSelectedFile(file);
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessInfo(null);

    if (!user) {
      setErrorMsg('登入已逾期，請重新登入。');
      return;
    }

    if (!title.trim()) {
      setErrorMsg('請填寫作品名稱。');
      return;
    }

    let finalImageUrl = imageUrl;

    setSubmitting(true);

    try {
      if (imageType === 'upload') {
        if (selectedFile) {
          try {
            // Attempt standard Firebase Storage upload
            const storagePath = `artworks/${user.uid}/${Date.now()}_${selectedFile.name}`;
            const fileRef = ref(storage, storagePath);
            await uploadBytes(fileRef, selectedFile);
            finalImageUrl = await getDownloadURL(fileRef);
          } catch (storageError) {
            console.error('Firebase Storage error, attempting Base64 fallback:', storageError);
            // Fallback to storing Base64 string in Firestore
            if (imagePreview) {
              setSuccessInfo('提示：圖片改以 Base64 編碼上傳。');
              finalImageUrl = imagePreview;
            } else {
              throw new Error('無法處理圖片，請改用「網路圖片連結」輸入方式。');
            }
          }
        } else if (!editingArtwork) {
          setErrorMsg('請選擇或拖曳一件插畫檔案。');
          setSubmitting(false);
          return;
        }
      } else {
        if (!imageUrl.trim()) {
          setErrorMsg('請輸入網路圖片連結。');
          setSubmitting(false);
          return;
        }
        finalImageUrl = imageUrl.trim();
      }

      // Convert tags comma-separated to array
      const tags = tagsInput
        .split(/[,,，、]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.length <= 25)
        .slice(0, 8); // Max 8 tags

      await onSave({
        title: title.trim(),
        description: description.trim(),
        category,
        imageUrl: finalImageUrl,
        tags
      });

      onClose();
      resetForm();
    } catch (err: any) {
      console.error('Save artwork error:', err);
      setErrorMsg(err.message || '儲存作品時發生錯誤，請重試。');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        />

        {/* Modal panel */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: 'spring', duration: 0.4 }}
          className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col z-10 border border-slate-100 max-h-[90vh]"
        >
          {/* Header */}
          <div className="relative p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">
                {editingArtwork ? '編輯您的插畫作品' : '發表我的新作品'}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-50 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
            
            {/* Statuses */}
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
                {errorMsg}
              </div>
            )}
            {successInfo && (
              <div className="p-3 bg-indigo-50 border border-indigo-150 text-indigo-700 text-xs rounded-xl">
                {successInfo}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Column: Image Zone */}
              <div className="space-y-4">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
                  作品圖片 <span className="text-red-500">*</span>
                </label>

                {/* Tab switch input option */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setImageType('upload');
                      if (!selectedFile) setImagePreview(editingArtwork ? editingArtwork.imageUrl : null);
                    }}
                    className={`flex-1 py-1.5 rounded-md transition-all cursor-pointer ${
                      imageType === 'upload' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    上傳圖片檔案
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImageType('url');
                      setImagePreview(imageUrl || (editingArtwork ? editingArtwork.imageUrl : null));
                    }}
                    className={`flex-1 py-1.5 rounded-md transition-all cursor-pointer ${
                      imageType === 'url' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    輸入網路 URL
                  </button>
                </div>

                {imageType === 'upload' ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={triggerFileSelect}
                    className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all aspect-square overflow-hidden group ${
                      dragOver
                        ? 'border-indigo-500 bg-indigo-50/50'
                        : imagePreview
                        ? 'border-slate-200 hover:border-indigo-500'
                        : 'border-slate-200 hover:border-slate-350 bg-slate-50'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileChange}
                    />

                    {imagePreview ? (
                      <>
                        <img
                          src={imagePreview}
                          alt="preview"
                          className="absolute inset-0 w-full h-full object-cover rounded-lg group-hover:brightness-95 transition-all"
                        />
                        <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] font-semibold px-2 py-1 rounded-sm backdrop-blur-xs flex items-center gap-1">
                          <Upload className="h-3 w-3" />
                          更換圖片
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2.5 p-4">
                        <div className="mx-auto w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <Upload className="h-5 w-5" />
                        </div>
                        <div className="text-slate-600 text-xs">
                          <span className="text-indigo-600 font-semibold">點按此處</span> 或拖曳檔案至此
                        </div>
                        <p className="text-[10px] text-slate-400">
                          支援 PNG、JPG、JPEG、WEBP (最大 10MB)
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Link2 className="h-5 w-5" />
                      </div>
                      <input
                        type="url"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        placeholder="請貼上完整的插畫 URL (https://...)"
                        value={imageUrl}
                        onChange={(e) => {
                          setImageUrl(e.target.value);
                          setImagePreview(e.target.value);
                        }}
                      />
                    </div>

                    <div className="relative border border-slate-100 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden aspect-square">
                      {imagePreview ? (
                        <img
                          src={imagePreview}
                          onError={() => setErrorMsg('網路圖片連結無效或不支援跨站讀取 (CORS)。')}
                          alt="preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-slate-400 text-center flex flex-col items-center p-4">
                          <ImageIcon className="h-8 w-8 mb-1.5 opacity-60" />
                          <span className="text-xs">等待貼上圖片預覽連結</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Meta Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5ID">
                    作品名稱 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    placeholder="例如：浮空之城 / 空白筆記"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={100}
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                    插畫類別 <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={submitting}
                  >
                    {CATEGORIES.filter(c => c.id !== 'all').map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 flex items-center justify-between">
                    <span>作品標籤</span>
                    <span className="text-[10px] text-slate-400 font-medium">以逗號區隔，最多 8 個</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Tag className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      placeholder="手繪, 數位板, 奇幻, 2026, 概念設計"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                    靈感與描述
                  </label>
                  <textarea
                    rows={4}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none"
                    placeholder="寫下您的繪製故事、技巧細節、色調規劃，或是給讀者的分享..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={1000}
                    disabled={submitting}
                  />
                </div>
              </div>

            </div>

            {/* Bottom Actions inside Form */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-150 text-slate-600 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                disabled={submitting}
              >
                取消
              </button>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/10 disabled:opacity-50"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    正在發布...
                  </>
                ) : (
                  <>
                    {editingArtwork ? '更新作品內容' : '發布到繪創空間'}
                  </>
                )}
              </button>
            </div>

          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
