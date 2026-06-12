import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './firebase';
import { collection, onSnapshot, query, orderBy, setDoc, doc, updateDoc, deleteDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { CATEGORIES, Artwork, CategoryType } from './types';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Card } from './components/Card';
import { AuthModal } from './components/AuthModal';
import { ArtworkModal } from './components/ArtworkModal';
import { ArtworkDetailModal } from './components/ArtworkDetailModal';
import { Loader2, Plus, Sparkles, AlertTriangle, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function MainAppInner() {
  const { user } = useAuth();

  // Navigation and Filter States
  const [activeCategory, setActiveCategory] = useState<CategoryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Data States
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loadingArtworks, setLoadingArtworks] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // UI Control States
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  // Firestore Reactive Snapshot Binder
  useEffect(() => {
    const collectionPath = 'artworks';
    setLoadingArtworks(true);
    setDbError(null);

    // Fetch the artworks collection sorted by time descending
    const q = query(collection(db, collectionPath), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: Artwork[] = [];
        snapshot.forEach((snap) => {
          list.push({ id: snap.id, ...snap.data() } as Artwork);
        });
        setArtworks(list);
        setLoadingArtworks(false);
      },
      (error) => {
        console.error('Firestore subscription error:', error);
        setDbError('無法與 Firebase 資料庫連線，請確認安全規則 (firestore.rules) 已完成部署，且具備讀寫權限。');
        setLoadingArtworks(false);
        // Do not crash the app, fallback to empty array
        setArtworks([]);
        try {
          handleFirestoreError(error, OperationType.LIST, collectionPath);
        } catch (_) {}
      }
    );

    return () => unsubscribe();
  }, []);

  // Compute stats for Sidebar
  const totalCount = artworks.length;
  const artworkCountMap = artworks.reduce<Record<string, number>>((acc, art) => {
    const cat = art.category;
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  // Search and Category Filter computation
  const filteredArtworks = artworks.filter((art) => {
    const matchesCategory = activeCategory === 'all' || art.category === activeCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      art.title.toLowerCase().includes(q) ||
      art.description.toLowerCase().includes(q) ||
      art.userName.toLowerCase().includes(q) ||
      art.tags.some((tag) => tag.toLowerCase().includes(q));

    return matchesCategory && matchesSearch;
  });

  // Actions
  const handleOpenAuth = (tab: 'login' | 'register') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleOpenUpload = () => {
    if (!user) {
      handleOpenAuth('login');
      return;
    }
    setEditingArtwork(null);
    setUploadModalOpen(true);
  };

  const handleOpenEdit = (artwork: Artwork) => {
    if (!user || user.uid !== artwork.userId) return;
    setEditingArtwork(artwork);
    setUploadModalOpen(true);
  };

  const handleLikeArtwork = async (artwork: Artwork) => {
    if (!user) {
      handleOpenAuth('login');
      return;
    }
    const isLiked = artwork.likes?.includes(user.uid);
    const collectionPath = `artworks/${artwork.id}`;
    
    try {
      const docRef = doc(db, 'artworks', artwork.id);
      await updateDoc(docRef, {
        likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });

      // Synchronize in-view details reactively
      if (selectedArtwork && selectedArtwork.id === artwork.id) {
        setSelectedArtwork((prev) => {
          if (!prev) return null;
          const currentLikes = prev.likes || [];
          return {
            ...prev,
            likes: isLiked
              ? currentLikes.filter((id) => id !== user.uid)
              : [...currentLikes, user.uid]
          };
        });
      }
    } catch (err) {
      console.error('Like action fails:', err);
      handleFirestoreError(err, OperationType.UPDATE, collectionPath);
    }
  };

  const handleDeleteArtwork = async (artwork: Artwork) => {
    if (!user || user.uid !== artwork.userId) return;
    if (!window.confirm(`確定要永久刪除插畫《${artwork.title}》嗎？`)) return;

    const collectionPath = `artworks/${artwork.id}`;
    try {
      await deleteDoc(doc(db, 'artworks', artwork.id));
      if (selectedArtwork?.id === artwork.id) {
        setSelectedArtwork(null);
      }
    } catch (err) {
      console.error('Delete action fails:', err);
      handleFirestoreError(err, OperationType.DELETE, collectionPath);
    }
  };

  const handleSaveArtwork = async (data: Omit<Artwork, 'id' | 'likes' | 'createdAt' | 'userId' | 'userName' | 'userEmail' | 'userPhoto'>) => {
    if (!user) return;
    const collectionPath = 'artworks';

    try {
      if (editingArtwork) {
        // Edit Action
        const docRef = doc(db, 'artworks', editingArtwork.id);
        await updateDoc(docRef, {
          title: data.title,
          description: data.description,
          category: data.category,
          imageUrl: data.imageUrl,
          tags: data.tags,
          updatedAt: new Date().toISOString()
        });
      } else {
        // Create Action
        const newDocRef = doc(collection(db, 'artworks'));
        const newArtwork: Omit<Artwork, 'id'> = {
          title: data.title,
          description: data.description,
          category: data.category,
          imageUrl: data.imageUrl,
          tags: data.tags,
          userId: user.uid,
          userName: user.displayName || user.email?.split('@')[0] || '匿名創作者',
          userEmail: user.email || '',
          userPhoto: user.photoURL || '',
          createdAt: new Date().toISOString(),
          likes: []
        };
        await setDoc(newDocRef, newArtwork);
      }
    } catch (err) {
      console.error('Save action fails:', err);
      handleFirestoreError(err, editingArtwork ? OperationType.UPDATE : OperationType.CREATE, collectionPath);
    }
  };

  // Helper function to seed beautiful dummy artworks for easy and robust initial viewing
  const handleSeedSample = async () => {
    if (!user) {
      handleOpenAuth('login');
      return;
    }
    setLoadingArtworks(true);
    try {
      const sampleSeeds = [
        {
          title: "浮空島的星光祭典",
          description: "手繪風格的概念插畫。在一個漂浮於無邊雲海邊緣的荒古島嶼，每隔百年便會舉行一次點亮星輝石棺的隆重祭典。運用了深邃的群青色與微醺的暖金光亮構成強烈明暗。希望傳達出寂靜且帶神秘奇幻的視覺意境。",
          category: "fantasy",
          imageUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=800",
          tags: ["概念美術", "奇幻故事", "星光", "場景設計"]
        },
        {
          title: "塞博極光 - 行星探索者",
          description: "科幻未來世界裡，極限環境地質勘查員漫步在充滿活性水晶礦脈、被電離子粉色極光籠罩著的未知冰凍衛星上。重點在於科技服反光與極光的環境遮蔽光演繹。",
          category: "scifi",
          imageUrl: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=800",
          tags: ["太空", "科幻太空", "極光", "防護服設計"]
        },
        {
          title: "精靈旅社的午後暖陽",
          description: "Q版溫暖插畫，在幽靜的精靈村莊中，精靈們精心經營的一台微型流浪餐車在林蔭深處迎接著第一位松鼠古怪客。暖橘色系的調配描繪出懶洋洋且十分舒適、富有生活感的情景。",
          category: "cute",
          imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800",
          tags: ["溫馨", "Q版", "繪本插畫", "自然森林"]
        }
      ];

      for (const item of sampleSeeds) {
        const newDocRef = doc(collection(db, 'artworks'));
        await setDoc(newDocRef, {
          ...item,
          userId: user.uid,
          userName: user.displayName || user.email?.split('@')[0] || '創作者',
          userEmail: user.email || '',
          userPhoto: user.photoURL || '',
          createdAt: new Date().toISOString(),
          likes: []
        });
      }
    } catch (err) {
      console.error('Failed to seed sample artworks:', err);
      alert('發布範例作品時發生錯誤：' + (err as Error).message);
    } finally {
      setLoadingArtworks(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fdfbfb] via-[#ebedee] to-[#d8e3e9] flex flex-col font-sans selection:bg-purple-100 selection:text-purple-800 relative overflow-x-hidden">
      
      {/* Absolute Frosted Glass Soft Pastel Glows */}
      <div className="absolute inset-0 opacity-40 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-200 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-200 rounded-full blur-[150px]"></div>
      </div>

      <div className="relative z-10 flex flex-col flex-grow">
        {/* Navbar view */}
        <Navbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenAuth={handleOpenAuth}
          onOpenUpload={handleOpenUpload}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        {/* Main Structural Frame */}
        <div className="flex-1 flex max-w-7xl w-full mx-auto relative px-4 sm:px-6 lg:px-8">
          
          {/* Left Sidebar view */}
          <Sidebar
            activeCategory={activeCategory}
            onCategorySelect={setActiveCategory}
            artworkCountMap={artworkCountMap}
            totalCount={totalCount}
            mobileMenuOpen={mobileMenuOpen}
            setMobileMenuOpen={setMobileMenuOpen}
            onOpenAuth={handleOpenAuth}
            onOpenUpload={handleOpenUpload}
          />

          {/* Right content view area */}
          <main className="flex-1 py-6 overflow-hidden">
            
            {/* Permission Warnings */}
            {dbError && (
              <div className="mb-6 p-4 bg-amber-50/70 backdrop-blur-md border border-amber-200/60 rounded-2xl flex gap-3 text-amber-800 text-sm shadow-xs">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-bold">連線狀態提示</p>
                  <p className="text-amber-700 font-medium leading-relaxed">{dbError}</p>
                </div>
              </div>
            )}

            {/* Banner greeting */}
            <div className="mb-6 bg-gradient-to-r from-purple-650/40 to-indigo-600/30 backdrop-blur-md rounded-2xl p-6 sm:p-8 text-slate-800 relative overflow-hidden shadow-xs border border-white/60">
              <div className="absolute top-[-40px] right-[-40px] w-32 h-32 bg-purple-300/30 rounded-full blur-2xl"></div>
              <div className="relative z-10 max-w-lg space-y-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-700 to-indigo-800">
                  探索無限靈感，遇見精采創作。
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  歡迎蒞臨繪創空間。這裡匯集了世界各地創作者的角色設計、場景空間、奇幻魔法概念圖。登入即可發布屬於您的插畫、累積喜愛！
                </p>
                {user && artworks.length === 0 && (
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      onClick={handleSeedSample}
                      className="inline-flex items-center gap-1.5 bg-white/75 hover:bg-white border border-white/60 text-purple-900 font-semibold text-xs px-3.5 py-1.5 rounded-lg active:scale-95 shadow-sm transition-all cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      一鍵載入 3 款精美範例
                    </button>
                  </div>
                )}
              </div>
              {/* Absolute side illustration glow */}
              <div className="absolute top-1/2 right-6 -translate-y-1/2 opacity-15 hidden md:block text-purple-650">
                <ImageIcon className="h-32 w-32 animate-pulse" />
              </div>
            </div>

            {/* Selection title and filter view */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800 sm:text-xl flex items-center gap-2">
                  {CATEGORIES.find((c) => c.id === activeCategory)?.name || '全部作品'}
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-white/40 border border-white/50 text-slate-600 font-medium whitespace-nowrap">
                    {filteredArtworks.length} 件作品
                  </span>
                </h2>
                {searchQuery && (
                  <p className="text-xs text-slate-500 mt-1">
                    正在搜尋關鍵字：<span className="text-purple-600 font-semibold">"{searchQuery}"</span>
                  </p>
                )}
              </div>

              {/* Quick Upload action floating / action row */}
              {user && (
                <button
                  onClick={handleOpenUpload}
                  className="self-start md:hidden bg-gradient-to-r from-purple-600 to-blue-600 hover:brightness-105 text-white font-bold p-2.5 rounded-full shadow-lg fixed bottom-6 right-6 z-35 flex items-center justify-center cursor-pointer"
                  title="快速上傳插畫"
                >
                  <Plus className="h-6 w-6" />
                </button>
              )}
            </div>

            {/* Artworks List Grid */}
            {loadingArtworks ? (
              <div className="py-24 text-center space-y-3 flex flex-col items-center">
                <Loader2 className="h-8 w-8 text-purple-600 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">正在為您探索精彩插畫...</p>
              </div>
            ) : filteredArtworks.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                <AnimatePresence>
                  {filteredArtworks.map((art) => (
                    <Card
                      key={art.id}
                      artwork={art}
                      onView={setSelectedArtwork}
                      onEdit={handleOpenEdit}
                      onDelete={handleDeleteArtwork}
                      onLike={handleLikeArtwork}
                    />
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="text-center py-24 rounded-2xl bg-white/40 border border-white/60 backdrop-blur-md p-8 space-y-4 shadow-xs">
                <div className="mx-auto w-12 h-12 bg-white/50 border border-white/55 text-purple-400 rounded-full flex items-center justify-center">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <div className="space-y-1.5 max-w-sm mx-auto">
                  <h4 className="font-bold text-slate-800 text-sm">未能尋得符合的作品</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    目前分類中尚未見到作品，或是篩選條件尚未發布。立即創作第一幅精美插畫發布吧！
                  </p>
                </div>
                <div className="pt-2">
                  {user ? (
                    <div className="flex justify-center gap-3">
                      <button
                        onClick={handleOpenUpload}
                        className="inline-flex items-center gap-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-105 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        立即上傳
                      </button>
                      <button
                        onClick={handleSeedSample}
                        className="inline-flex items-center gap-1 bg-white/50 hover:bg-white/70 border border-white/60 text-slate-700 font-semibold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        載入測試範例
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleOpenAuth('login')}
                      className="inline-flex items-center gap-1 bg-white/50 hover:bg-indigo-50/55 text-purple-700 border border-white/70 font-semibold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer backdrop-blur-xs"
                    >
                      登入開始創作
                    </button>
                  )}
                </div>
              </div>
            )}

          </main>
          
        </div>

        {/* Global Footer element */}
        <footer className="h-10 px-8 border-t border-white/30 bg-white/10 backdrop-blur-xs flex items-center justify-between text-[10px] text-slate-500 font-medium mt-auto z-10 shrink-0">
          <div>繪創線上 &bull; Firestore 已連線 &bull; 插畫平台託管中</div>
          <div className="flex gap-4">
            <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div> 服務運作正常</span>
            <span>v2.1.0</span>
          </div>
        </footer>

      </div>

      {/* Auth Modal Register/Login */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab={authModalTab}
      />

      {/* Upload/Editor Modal */}
      <ArtworkModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onSave={handleSaveArtwork}
        editingArtwork={editingArtwork}
      />

      {/* Lightbox Detail Modal */}
      <ArtworkDetailModal
        artwork={selectedArtwork}
        isOpen={selectedArtwork !== null}
        onClose={() => setSelectedArtwork(null)}
        onLike={handleLikeArtwork}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteArtwork}
      />

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppInner />
    </AuthProvider>
  );
}
