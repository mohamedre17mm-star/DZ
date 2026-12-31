import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Heart,
  Percent,
  Scale,
  X,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { AddListingPage } from './components/AddListingPage';
import { AdminDashboard } from './components/AdminDashboard';
import { AlgeriaMapModal } from './components/AlgeriaMapModal';
import { BottomNav } from './components/BottomNav';
import { CompareModal } from './components/CompareModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ListingCard } from './components/ListingCard';
import { ListingDetailModal } from './components/ListingDetailModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SearchBar } from './components/SearchBar';
import { SmartImage } from './components/SmartImage';
import { TourismGuidePage } from './components/TourismGuidePage';
import { TravelerToolkitModal } from './components/TravelerToolkitModal';
import { TripPlannerModal } from './components/TripPlannerModal';
import { VipPackagesPage } from './components/VipPackagesPage';
import { COPY, PROPERTY_TYPE_LABELS } from './data/i18n';
import { STARTER_LISTINGS } from './data/starterListings';
import { getWilayaLabel, PROPERTY_TYPES } from './data/wilayas';
import { recordVisitOncePerSession } from './lib/analytics';
import { readFavorites, toggleFavoriteId } from './lib/favorites';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './lib/firebase';
import { pushRecentlyViewed, readRecentlyViewed } from './lib/recentlyViewed';
import type { Language, Listing, RouteView, SearchFilters } from './types';

type SortOption = 'newest' | 'priceAsc' | 'priceDesc' | 'ratingDesc';

const LANG_KEY = 'dz_booking_lang_v1';

const EMPTY_FILTERS: SearchFilters = {
  wilayaCode: '',
  type: '',
  maxPrice: '',
  minRooms: '',
  familiesFilter: 'all',
  amenities: [],
  query: '',
  discountsOnly: false,
};

function getEffectivePrice(item: Listing): number {
  if (item.discountPercent && item.discountPercent > 0) {
    return Math.round(item.pricePerNight * (1 - item.discountPercent / 100));
  }
  return item.pricePerNight;
}

function detectPrivateRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  return path.endsWith('/dz-manage') || hash.startsWith('#/dz-manage');
}

function DZBookingApp() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'fr' ? 'fr' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [route, setRoute] = useState<RouteView>(() =>
    detectPrivateRoute() ? 'manage' : 'home',
  );
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showEuro, setShowEuro] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => readFavorites());
  const [, setRecentIds] = useState<string[]>(() => readRecentlyViewed());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [showPlanner, setShowPlanner] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [toolkitTab, setToolkitTab] = useState<'splitter' | 'checklist' | 'sos' | null>(null);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [firestoreListings, setFirestoreListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [adminPendingCount, setAdminPendingCount] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  useEffect(() => {
    const syncRoute = () => {
      if (detectPrivateRoute()) {
        setRoute('manage');
      } else if (route === 'manage') {
        setRoute('home');
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, [route]);

  useEffect(() => {
    void testConnection();
    void recordVisitOncePerSession();
  }, []);

  // Silently check if the signed-in Google account is verified admin via Firestore rules (zero email in client code)
  const refreshAdminStatus = useCallback(async (signedIn: boolean) => {
    if (!signedIn) {
      setIsAdminSession(false);
      setAdminPendingCount(0);
      return;
    }
    try {
      await getDoc(doc(db, 'stats', 'summary'));
      setIsAdminSession(true);
      const pendingSnap = await getCountFromServer(
        query(collection(db, 'listings'), where('status', '==', 'pending')),
      ).catch(() => null);
      if (pendingSnap) setAdminPendingCount(pendingSnap.data().count);
    } catch {
      setIsAdminSession(false);
      setAdminPendingCount(0);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      void refreshAdminStatus(Boolean(u));
    });
    return unsub;
  }, [refreshAdminStatus]);

  // PC keyboard shortcut: Ctrl+Shift+M or Ctrl+Shift+A opens Manager
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'M' || e.key === 'm' || e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        window.location.hash = '#/dz-manage';
        setRoute('manage');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fetchApprovedListings = useCallback(async () => {
    setLoadingListings(true);
    setLoadFailed(false);
    const path = 'listings';
    try {
      const q = query(
        collection(db, path),
        where('status', '==', 'approved'),
        orderBy('createdAt', 'desc'),
        limit(60),
      );
      const snap = await getDocs(q);
      setFirestoreListings(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Listing, 'id'>),
        })),
      );
    } catch (error) {
      try {
        const fallbackQ = query(
          collection(db, path),
          where('status', '==', 'approved'),
          limit(60),
        );
        const snap = await getDocs(fallbackQ);
        setFirestoreListings(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Listing, 'id'>),
          })),
        );
      } catch (innerError) {
        setLoadFailed(true);
        try {
          handleFirestoreError(innerError, OperationType.LIST, path);
        } catch {
          // Keep UI resilient with starter showcase if offline
        }
        void error;
      }
    } finally {
      setLoadingListings(false);
    }
  }, []);

  useEffect(() => {
    void fetchApprovedListings();
  }, [fetchApprovedListings]);

  const usingStarterPreview = !loadingListings && firestoreListings.length === 0;
  const allListings = useMemo(
    () => (firestoreListings.length > 0 ? firestoreListings : STARTER_LISTINGS),
    [firestoreListings],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const listingId = params.get('listing');
    if (listingId && allListings.length > 0) {
      const match = allListings.find((item) => item.id === listingId);
      if (match) setSelectedListing(match);
    }
  }, [allListings]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => {
        const wasFav = prev.includes(id);
        const next = toggleFavoriteId(prev, id);
        showToast(wasFav ? t.removed : t.saved);
        return next;
      });
    },
    [showToast, t.removed, t.saved],
  );

  const handleSelectListing = useCallback((listing: Listing) => {
    setSelectedListing(listing);
    setRecentIds((prev) => pushRecentlyViewed(prev, listing.id));
  }, []);

  const handleToggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 3) {
          showToast(
            lang === 'ar'
              ? 'يمكنك مقارنة 3 عقارات كحد أقصى'
              : 'Maximum 3 logements à comparer',
          );
          return prev;
        }
        showToast(lang === 'ar' ? 'أُضيف للمقارنة' : 'Ajouté au comparateur');
        return [...prev, id];
      });
    },
    [lang, showToast],
  );

  const handleNavigate = (view: RouteView) => {
    if (view === 'manage') {
      window.location.hash = '#/dz-manage';
    } else if (route === 'manage') {
      window.history.replaceState(null, '', '/');
    }
    setRoute(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFocusSearch = () => {
    setRoute('home');
    setTimeout(() => {
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInputRef.current?.focus();
    }, 80);
  };

  const handleExploreWilaya = (wilayaCode: string) => {
    setFilters({ ...EMPTY_FILTERS, wilayaCode });
    setRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredListings = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = allListings.filter((item) => {
      if (filters.wilayaCode && item.wilayaCode !== filters.wilayaCode) return false;
      if (filters.type && item.type !== filters.type) return false;
      if (filters.discountsOnly && !(item.discountPercent && item.discountPercent > 0)) return false;
      if (filters.maxPrice && getEffectivePrice(item) > Number(filters.maxPrice)) return false;
      if (filters.minRooms && item.rooms < Number(filters.minRooms)) return false;
      if (filters.familiesFilter === 'families' && !item.familiesOnly) return false;
      if (filters.familiesFilter === 'everyone' && item.familiesOnly) return false;
      if (filters.amenities.length > 0) {
        const hasAll = filters.amenities.every((a) => item.amenities.includes(a));
        if (!hasAll) return false;
      }
      if (q) {
        const haystack = [
          item.title,
          item.commune,
          item.wilayaName,
          getWilayaLabel(item.wilayaCode, 'fr'),
          getWilayaLabel(item.wilayaCode, 'ar'),
          item.description,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'priceAsc') {
      return [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'priceDesc') {
      return [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    if (sortBy === 'ratingDesc') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [allListings, filters, sortBy]);

  const vipListings = useMemo(
    () => filteredListings.filter((item) => item.isVip),
    [filteredListings],
  );
  const regularListings = useMemo(
    () => filteredListings.filter((item) => !item.isVip),
    [filteredListings],
  );
  const compareItems = useMemo(
    () => allListings.filter((item) => compareIds.includes(item.id)),
    [allListings, compareIds],
  );
  const selectedWilayaAvgPrice = useMemo(() => {
    if (!selectedListing) return undefined;
    const sameWilaya = allListings.filter(
      (item) => item.wilayaCode === selectedListing.wilayaCode,
    );
    if (sameWilaya.length < 2) return undefined;
    return Math.round(
      sameWilaya.reduce((sum, item) => sum + item.pricePerNight, 0) / sameWilaya.length,
    );
  }, [allListings, selectedListing]);

  const hasAnyFilter = Boolean(
    filters.wilayaCode ||
      filters.type ||
      filters.maxPrice ||
      filters.minRooms ||
      filters.familiesFilter !== 'all' ||
      filters.amenities.length > 0 ||
      filters.discountsOnly ||
      filters.query.trim(),
  );
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const favoriteListings = useMemo(
    () => allListings.filter((item) => favorites.includes(item.id)),
    [allListings, favorites],
  );

  // Private unlinked admin route
  if (route === 'manage') {
    return (
      <AdminDashboard
        lang={lang}
        onExit={() => handleNavigate('home')}
        onListingsMutated={() => {
          void fetchApprovedListings();
          void refreshAdminStatus(true);
        }}
        onNotify={showToast}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Header
        lang={lang}
        route={route}
        favoritesCount={favorites.length}
        isAdmin={isAdminSession}
        pendingCount={adminPendingCount}
        onNavigate={handleNavigate}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'fr' : 'ar'))}
      />

      {route === 'home' && (
        <main className="flex-1">
          {/* Clean Sunlit Mediterranean Hero */}
          <section className="max-w-7xl mx-auto px-4 md:px-6 pt-5 md:pt-7">
            <div className="relative rounded-3xl overflow-hidden bg-[#0B1F3A] h-[250px] sm:h-[300px] md:h-[360px]">
              <SmartImage
                src="/src/assets/images/hero_modern_algeria_med_1798674348258.jpg"
                alt={t.heroTitle}
                loading="eager"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/80 via-[#0B1F3A]/35 to-[#0B1F3A]/15" />
              <div className="relative z-10 h-full p-6 md:p-10 flex flex-col justify-end max-w-2xl">
                <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold font-display text-white leading-[1.18] text-balance">
                  {lang === 'ar'
                    ? 'اكتشف إقامتك القادمة في الجزائر'
                    : 'Trouvez votre séjour idéal en Algérie'}
                </h1>
                <p className="mt-2.5 text-sm md:text-base text-white/90 max-w-lg">
                  {lang === 'ar'
                    ? 'شقق، فيلات، فنادق ووكالات عبر 58 ولاية — تواصل مباشر بدون عمولة.'
                    : 'Appartements, villas, hôtels et agences dans 58 wilayas, sans commission.'}
                </p>
              </div>
            </div>

            {/* Floating Search Bar */}
            <div className="relative z-20 -mt-7 md:-mt-9 mx-1 md:mx-6">
              <SearchBar
                lang={lang}
                filters={filters}
                onChange={setFilters}
                onReset={() => setFilters(EMPTY_FILTERS)}
                resultsCount={filteredListings.length}
                inputRef={searchInputRef}
              />
            </div>
          </section>

          <div className="max-w-7xl mx-auto px-4 md:px-6 mt-8 space-y-12 pb-16">
            {/* Single Clean Category Underline Bar + Currency & Sort */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E6EBF0]">
              <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setFilters(EMPTY_FILTERS)}
                  className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    !hasAnyFilter
                      ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                      : 'border-transparent text-[#5B6779] hover:text-[#0F172A]'
                  }`}
                >
                  {t.allTypes}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, discountsOnly: !prev.discountsOnly }))
                  }
                  className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    filters.discountsOnly
                      ? 'border-[#BE123C] text-[#BE123C] font-semibold'
                      : 'border-transparent text-[#5B6779] hover:text-[#BE123C]'
                  }`}
                >
                  <Percent className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تخفيضات' : 'Promos'}</span>
                </button>
                {PROPERTY_TYPES.map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, type: prev.type === pt ? '' : pt }))
                    }
                    className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      filters.type === pt
                        ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                        : 'border-transparent text-[#5B6779] hover:text-[#0F172A]'
                    }`}
                  >
                    {PROPERTY_TYPE_LABELS[pt][lang]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      familiesFilter: prev.familiesFilter === 'families' ? 'all' : 'families',
                    }))
                  }
                  className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    filters.familiesFilter === 'families'
                      ? 'border-[#0A58CA] text-[#0F172A] font-semibold'
                      : 'border-transparent text-[#5B6779] hover:text-[#0F172A]'
                  }`}
                >
                  {lang === 'ar' ? 'للعائلات' : 'Familles'}
                </button>
              </div>

              <div className="flex items-center gap-2 pb-2.5 shrink-0 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setShowEuro((prev) => !prev)}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    showEuro
                      ? 'bg-[#EEF4FF] border-[#0A58CA]/40 text-[#0A58CA]'
                      : 'bg-white border-[#E6EBF0] text-[#5B6779] hover:border-[#0A58CA]/50'
                  }`}
                >
                  {showEuro ? 'DZD + EUR' : 'DZD / EUR'}
                </button>
                <select
                  aria-label={lang === 'ar' ? 'ترتيب النتائج' : 'Trier'}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="min-h-[34px] px-2.5 rounded-lg border border-[#E6EBF0] bg-white text-xs font-medium text-[#0F172A] cursor-pointer"
                >
                  <option value="newest">{lang === 'ar' ? 'الأحدث' : 'Récents'}</option>
                  <option value="priceAsc">{lang === 'ar' ? 'الأقل سعراً' : 'Prix croissant'}</option>
                  <option value="priceDesc">{lang === 'ar' ? 'الأعلى سعراً' : 'Prix décroissant'}</option>
                  <option value="ratingDesc">{lang === 'ar' ? 'الأعلى تقييماً' : 'Mieux notés'}</option>
                </select>
              </div>
            </div>

            {usingStarterPreview && !loadFailed && (
              <p className="text-xs text-[#5B6779] bg-[#F7F9FB] border border-[#E6EBF0] rounded-xl px-4 py-2.5">
                {t.previewNote}
              </p>
            )}

            {loadingListings ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="space-y-3 animate-pulse">
                    <div className="aspect-[4/3] rounded-2xl bg-[#F1F5F9]" />
                    <div className="h-4 w-2/3 bg-[#F1F5F9] rounded" />
                    <div className="h-4 w-1/3 bg-[#F1F5F9] rounded" />
                  </div>
                ))}
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-[#F7F9FB] rounded-2xl py-16 px-6 text-center space-y-3">
                <h2 className="text-lg font-bold font-display text-[#0F172A]">
                  {t.noResultsTitle}
                </h2>
                <p className="text-sm text-[#5B6779] max-w-md mx-auto">{t.noResultsSub}</p>
                <button
                  type="button"
                  onClick={() => setFilters(EMPTY_FILTERS)}
                  className="mt-2 px-5 py-2.5 rounded-full bg-[#0A58CA] text-white text-xs font-semibold cursor-pointer"
                >
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <>
                {/* VIP Featured Section */}
                {vipListings.length > 0 && (
                  <section className="space-y-5">
                    <div className="flex items-center justify-between gap-4">
                      <h2 className="text-xl md:text-2xl font-bold font-display text-[#0F172A] flex items-center gap-2">
                        <Crown className="w-5 h-5 text-[#B45309] shrink-0" />
                        <span>{t.vipSectionTitle}</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleNavigate('vip')}
                        className="text-xs font-semibold text-[#0A58CA] hover:text-[#084298] whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{lang === 'ar' ? 'اعرض عقارك هنا' : 'Devenir VIP'}</span>
                        <ArrowIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                      {vipListings.map((item) => (
                        <ListingCard
                          key={item.id}
                          listing={item}
                          lang={lang}
                          isFavorite={favorites.includes(item.id)}
                          isCompared={compareIds.includes(item.id)}
                          showEuro={showEuro}
                          onToggleFavorite={handleToggleFavorite}
                          onToggleCompare={handleToggleCompare}
                          onSelect={handleSelectListing}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* All Listings */}
                {regularListings.length > 0 && (
                  <section className="space-y-5">
                    <h2 className="text-xl md:text-2xl font-bold font-display text-[#0F172A]">
                      {t.allListingsTitle}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                      {regularListings.map((item) => (
                        <ListingCard
                          key={item.id}
                          listing={item}
                          lang={lang}
                          isFavorite={favorites.includes(item.id)}
                          isCompared={compareIds.includes(item.id)}
                          showEuro={showEuro}
                          onToggleFavorite={handleToggleFavorite}
                          onToggleCompare={handleToggleCompare}
                          onSelect={handleSelectListing}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* Slim Owner Call-to-Action Strip */}
            <section className="rounded-2xl bg-[#F7F9FB] border border-[#E6EBF0] px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold font-display text-[#0F172A]">
                  {lang === 'ar'
                    ? 'عندك شقة، فيلا، فندق أو وكالة؟'
                    : 'Vous louez un bien ou gérez un hôtel ?'}
                </h2>
                <p className="text-xs md:text-sm text-[#5B6779] mt-1">
                  {lang === 'ar'
                    ? 'انشر إعلانك مجاناً ويُعرض بعد مراجعة الإدارة لحماية المصداقية.'
                    : 'Publiez gratuitement. Chaque annonce est vérifiée avant mise en ligne.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleNavigate('add')}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0A58CA] hover:bg-[#084298] text-white text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {t.navAdd}
              </button>
            </section>
          </div>
        </main>
      )}

      {route === 'favorites' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-10 pb-24 md:pb-12 space-y-6">
          <h1 className="text-2xl md:text-3xl font-bold font-display text-[#0F172A]">
            {t.favoritesTitle}
          </h1>

          {favoriteListings.length === 0 ? (
            <div className="bg-[#F7F9FB] rounded-2xl py-16 px-6 text-center space-y-3">
              <Heart className="w-9 h-9 text-[#94A3B8] mx-auto" strokeWidth={1.6} />
              <h2 className="text-lg font-bold font-display text-[#0F172A]">
                {t.favoritesEmptyTitle}
              </h2>
              <p className="text-sm text-[#5B6779] max-w-md mx-auto">{t.favoritesEmptySub}</p>
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="mt-2 px-5 py-2.5 rounded-full bg-[#0A58CA] text-white text-sm font-semibold cursor-pointer"
              >
                {t.browseListings}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {favoriteListings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  lang={lang}
                  isFavorite={true}
                  isCompared={compareIds.includes(item.id)}
                  showEuro={showEuro}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleCompare={handleToggleCompare}
                  onSelect={handleSelectListing}
                />
              ))}
            </div>
          )}
        </main>
      )}

      {route === 'add' && (
        <div className="flex-1">
          <AddListingPage lang={lang} onBackHome={() => handleNavigate('home')} />
        </div>
      )}

      {route === 'guide' && (
        <div className="flex-1">
          <TourismGuidePage
            lang={lang}
            onExploreWilaya={handleExploreWilaya}
            onOpenPlanner={() => setShowPlanner(true)}
            onOpenMap={() => setShowMap(true)}
            onOpenToolkit={(tab) => setToolkitTab(tab)}
          />
        </div>
      )}

      {route === 'vip' && (
        <div className="flex-1">
          <VipPackagesPage
            lang={lang}
            onAddListing={() => handleNavigate('add')}
            onBackHome={() => handleNavigate('home')}
          />
        </div>
      )}

      <Footer
        lang={lang}
        onNavigate={handleNavigate}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'fr' : 'ar'))}
        onOpenManage={() => handleNavigate('manage')}
      />

      <BottomNav
        lang={lang}
        route={route}
        favoritesCount={favorites.length}
        onNavigate={handleNavigate}
        onFocusSearch={handleFocusSearch}
      />

      <OfflineIndicator lang={lang} />

      {/* Floating Compare Dock */}
      {compareItems.length > 0 && route !== 'add' && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] bg-[#0F172A] text-white rounded-full shadow-xl px-4 py-2 flex items-center gap-3 animate-fade-up">
          <Scale className="w-4 h-4 text-[#93C5FD] shrink-0" />
          <span className="text-xs font-semibold whitespace-nowrap tabular-nums">
            {lang === 'ar'
              ? `مقارنة (${compareItems.length}/3)`
              : `Comparaison (${compareItems.length}/3)`}
          </span>
          <button
            type="button"
            onClick={() => setShowCompare(true)}
            className="px-3 py-1 rounded-full bg-[#0A58CA] hover:bg-[#1D6FE2] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            {lang === 'ar' ? 'قارن' : 'Comparer'}
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label={t.close}
            className="p-1 rounded-full hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          lang={lang}
          isFavorite={favorites.includes(selectedListing.id)}
          isCompared={compareIds.includes(selectedListing.id)}
          showEuro={showEuro}
          wilayaAvgPrice={selectedWilayaAvgPrice}
          onToggleFavorite={handleToggleFavorite}
          onToggleCompare={handleToggleCompare}
          onToggleEuro={() => setShowEuro((prev) => !prev)}
          onClose={() => setSelectedListing(null)}
          onNotify={showToast}
        />
      )}

      {showPlanner && (
        <TripPlannerModal
          lang={lang}
          listings={allListings}
          onClose={() => setShowPlanner(false)}
          onSelectListing={handleSelectListing}
          onExploreWilaya={handleExploreWilaya}
        />
      )}

      {showMap && (
        <AlgeriaMapModal
          lang={lang}
          listings={allListings}
          onClose={() => setShowMap(false)}
          onExploreWilaya={handleExploreWilaya}
        />
      )}

      {toolkitTab && (
        <TravelerToolkitModal
          lang={lang}
          initialTab={toolkitTab}
          onClose={() => setToolkitTab(null)}
        />
      )}

      {showCompare && compareItems.length > 0 && (
        <CompareModal
          lang={lang}
          items={compareItems}
          onRemove={(id) => {
            setCompareIds((prev) => {
              const next = prev.filter((x) => x !== id);
              if (next.length === 0) setShowCompare(false);
              return next;
            });
          }}
          onSelect={handleSelectListing}
          onClose={() => setShowCompare(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-[#0F172A] text-white text-xs font-semibold shadow-lg animate-fade-up whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DZBookingApp />
    </ErrorBoundary>
  );
}
