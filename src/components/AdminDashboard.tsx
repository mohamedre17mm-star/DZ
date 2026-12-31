import { useCallback, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BadgeCheck,
  CalendarDays,
  Check,
  Crown,
  Database,
  Eye,
  FileSpreadsheet,
  Flag,
  LogOut,
  MessageCircle,
  Pencil,
  Percent,
  Phone,
  PhoneCall,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { COPY, PROPERTY_TYPE_LABELS, formatPrice } from '../data/i18n';
import { PRESET_IMAGES, STARTER_LISTINGS } from '../data/starterListings';
import { getWilayaByCode, getWilayaLabel, PROPERTY_TYPES, WILAYAS } from '../data/wilayas';
import {
  auth,
  db,
  generateDocId,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { buildTelLink, buildWhatsappLink, isSafeImageUrl, validateListingDraft } from '../lib/validation';
import type {
  Language,
  Listing,
  ListingReport,
  ListingStatus,
  PropertyType,
  ReportReason,
} from '../types';
import { SmartImage } from './SmartImage';
import {
  AdminAnalyticsSummary,
  type AdminStatsSummary,
} from './AdminAnalyticsSummary';

function emptyStatsSummary(lang: Language): AdminStatsSummary {
  const days: AdminStatsSummary['dailyVisits'] = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    const label = d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
      weekday: 'short',
    });
    days.push({ dateKey: key, label, count: 0 });
  }
  return {
    visitsTotal: 0,
    visitsToday: 0,
    visitsLast7Days: 0,
    installsTotal: 0,
    installsLast7Days: 0,
    dailyVisits: days,
    approvedTotal: 0,
    pendingTotal: 0,
    rejectedTotal: 0,
  };
}

const REPORT_REASON_LABELS: Record<ReportReason, { ar: string; fr: string }> = {
  wrong_price: { ar: 'السعر غير صحيح', fr: 'Prix incorrect' },
  fake_scam: { ar: 'إعلان وهمي أو مشبوه', fr: 'Annonce suspecte / arnaque' },
  bad_phone: { ar: 'رقم هاتف لا يرد / خاطئ', fr: 'Numéro injoignable / erroné' },
  mismatch: { ar: 'الصور أو الوصف غير مطابق', fr: 'Photos ou description non conformes' },
  other: { ar: 'سبب آخر', fr: 'Autre motif' },
};

function buildNext21Days(): string[] {
  const out: string[] = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  for (let i = 0; i < 21; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    out.push(`${y}-${m}-${day}`);
  }
  return out;
}

interface AdminDashboardProps {
  lang: Language;
  onExit: () => void;
  onListingsMutated: () => void;
  onNotify: (msg: string) => void;
}

export function AdminDashboard({
  lang,
  onExit,
  onListingsMutated,
  onNotify,
}: AdminDashboardProps) {
  const t = COPY[lang];

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [listings, setListings] = useState<Listing[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<ListingStatus | 'all' | 'reports'>('pending');
  const [stats, setStats] = useState<AdminStatsSummary>(() => emptyStatsSummary(lang));
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewing, setPreviewing] = useState<Listing | null>(null);
  const [showPaymentBox, setShowPaymentBox] = useState(false);
  const [paymentTemplate, setPaymentTemplate] = useState<string>(() => {
    try {
      return (
        localStorage.getItem('dz_booking_admin_pay_tpl_v1') ||
        'السلام عليكم {owner}، بخصوص إعلانك "{title}" على DZ Booking:\nللتفعيل وتثبيت الإعلان في قسم VIP، يرجى إرسال مبلغ الاشتراك عبر BaridiMob أو CCP:\nRIP: 00799999000000000000\nوبعدها أرسل لنا وصل الدفع ليتم التفعيل فوراً.'
      );
    } catch {
      return '';
    }
  });

  const [editing, setEditing] = useState<Listing | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editRooms, setEditRooms] = useState('');
  const [editWilaya, setEditWilaya] = useState('18');
  const [editCommune, setEditCommune] = useState('');
  const [editType, setEditType] = useState<PropertyType>('apartment');
  const [editFamilies, setEditFamilies] = useState(false);
  const [editDiscount, setEditDiscount] = useState('0');
  const [editDesc, setEditDesc] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Availability Calendar Modal (bookedDates)
  const [calendarListing, setCalendarListing] = useState<Listing | null>(null);
  const [calendarDates, setCalendarDates] = useState<string[]>([]);
  const [savingCalendar, setSavingCalendar] = useState(false);

  // Direct Admin Publish Modal (Properties, Hotels, Travel Agencies)
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<PropertyType>('hotel');
  const [newWilaya, setNewWilaya] = useState('16');
  const [newCommune, setNewCommune] = useState('');
  const [newPrice, setNewPrice] = useState('12000');
  const [newDiscount, setNewDiscount] = useState('0');
  const [newRooms, setNewRooms] = useState('1');
  const [newOwner, setNewOwner] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImage, setNewImage] = useState(PRESET_IMAGES[1].url);
  const [newFamilies, setNewFamilies] = useState(false);
  const [newVip, setNewVip] = useState(true);
  const [newVerified, setNewVerified] = useState(true);
  const [newPhoneVerified, setNewPhoneVerified] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewing(null);
        setEditing(null);
        setShowCreate(false);
        setCalendarListing(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDirectCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    const w = getWilayaByCode(newWilaya);
    const chosenImg = isSafeImageUrl(newImage.trim()) ? newImage.trim() : PRESET_IMAGES[1].url;
    const check = validateListingDraft({
      title: newTitle,
      description: newDesc,
      wilayaCode: newWilaya,
      wilayaName: w ? w.nameAr : newWilaya,
      commune: newCommune,
      type: newType,
      pricePerNight: Number(newPrice),
      rooms: Number(newRooms),
      familiesOnly: newFamilies,
      amenities: newType === 'agency' ? ['wifi'] : ['ac', 'wifi', 'parking'],
      phone: newPhone,
      whatsapp: newPhone,
      ownerName: newOwner,
      images: [chosenImg],
    });
    if (!check.valid || !check.sanitized) {
      setCreateError(t.validationError);
      return;
    }
    setCreating(true);
    const newId = generateDocId('adm');
    try {
      const safeDiscount = Math.max(0, Math.min(70, Math.round(Number(newDiscount) || 0)));
      await setDoc(doc(db, 'listings', newId), {
        ...check.sanitized,
        status: 'approved',
        isVip: newVip,
        isVerified: newVerified,
        phoneVerified: newPhoneVerified,
        discountPercent: safeDiscount,
        bookedDates: [],
        rating: 0,
        reviewCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setShowCreate(false);
      setNewTitle('');
      setNewCommune('');
      setNewOwner('');
      setNewPhone('');
      setNewDesc('');
      setNewDiscount('0');
      setNewPhoneVerified(false);
      onNotify(lang === 'ar' ? 'تم نشر الإعلان مباشرة بنجاح' : 'Annonce publiée avec succès');
      await loadDashboardData();
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `listings/${newId}`);
    } finally {
      setCreating(false);
    }
  };

  const savePaymentTemplate = (val: string) => {
    setPaymentTemplate(val);
    try {
      localStorage.setItem('dz_booking_admin_pay_tpl_v1', val);
    } catch {
      // Ignore quota errors
    }
  };

  const csvCell = (raw: string | number | boolean): string => {
    const s = String(raw ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Title',
      'Wilaya',
      'Commune',
      'Type',
      'Price_DZD',
      'Rooms',
      'Families_Only',
      'Status',
      'VIP',
      'Verified',
      'Owner',
      'Phone',
    ];
    const rows = listings.map((l) =>
      [
        l.id,
        l.title,
        `${l.wilayaCode} ${l.wilayaName}`,
        l.commune,
        l.type,
        l.pricePerNight,
        l.rooms,
        l.familiesOnly ? 'Yes' : 'No',
        l.status,
        l.isVip ? 'Yes' : 'No',
        l.isVerified ? 'Yes' : 'No',
        l.ownerName,
        l.phone,
      ]
        .map(csvCell)
        .join(','),
    );
    const csv = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dz-booking-listings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(lang === 'ar' ? 'تم تصدير ملف CSV بنجاح' : 'Export CSV réussi');
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [
        listingsSnap,
        reportsSnap,
        visitsCount,
        installsCount,
        approvedCountSnap,
        pendingCountSnap,
        rejectedCountSnap,
        recentEventsSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'listings'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50))).catch(
          () => null,
        ),
        getCountFromServer(query(collection(db, 'analyticsEvents'), where('type', '==', 'visit'))),
        getCountFromServer(
          query(collection(db, 'analyticsEvents'), where('type', '==', 'pwa_install')),
        ),
        getCountFromServer(query(collection(db, 'listings'), where('status', '==', 'approved'))),
        getCountFromServer(query(collection(db, 'listings'), where('status', '==', 'pending'))),
        getCountFromServer(query(collection(db, 'listings'), where('status', '==', 'rejected'))),
        getDocs(
          query(collection(db, 'analyticsEvents'), orderBy('createdAt', 'desc'), limit(500)),
        ).catch(() => null),
      ]);

      setListings(
        listingsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Listing, 'id'>),
        })),
      );
      if (reportsSnap) {
        setReports(
          reportsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ListingReport, 'id'>),
          })),
        );
      }

      // Compute exact 7-day daily visit & install statistics from real event timestamps
      const buckets = emptyStatsSummary(lang).dailyVisits;
      const bucketMap = new Map(buckets.map((b) => [b.dateKey, b]));
      const todayKey = buckets[buckets.length - 1]?.dateKey ?? '';
      let visitsToday = 0;
      let visitsLast7Days = 0;
      let installsLast7Days = 0;

      if (recentEventsSnap) {
        for (const evDoc of recentEventsSnap.docs) {
          const ev = evDoc.data() as {
            type?: string;
            createdAt?: { toDate?: () => Date; seconds?: number };
          };
          const dt =
            typeof ev.createdAt?.toDate === 'function'
              ? ev.createdAt.toDate()
              : typeof ev.createdAt?.seconds === 'number'
                ? new Date(ev.createdAt.seconds * 1000)
                : null;
          if (!dt) continue;
          const dateKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
            2,
            '0',
          )}-${String(dt.getDate()).padStart(2, '0')}`;
          const bucket = bucketMap.get(dateKey);
          if (!bucket) continue;
          if (ev.type === 'visit') {
            bucket.count += 1;
            visitsLast7Days += 1;
            if (dateKey === todayKey) visitsToday += 1;
          } else if (ev.type === 'pwa_install') {
            installsLast7Days += 1;
          }
        }
      }

      setStats({
        visitsTotal: visitsCount.data().count,
        visitsToday,
        visitsLast7Days,
        installsTotal: installsCount.data().count,
        installsLast7Days,
        dailyVisits: buckets,
        approvedTotal: approvedCountSnap.data().count,
        pendingTotal: pendingCountSnap.data().count,
        rejectedTotal: rejectedCountSnap.data().count,
      });
      setLastUpdated(new Date());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'listings');
    } finally {
      setLoadingData(false);
    }
  }, [lang]);

  const formatAuthError = useCallback(
    (err: unknown): string => {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/popup-blocked') {
        return lang === 'ar'
          ? 'المتصفح منع النافذة المنبثقة. اضغط على زر «تسجيل الدخول في نفس الصفحة» بالأسفل أو افتح الرابط في متصفح عادي.'
          : 'La fenêtre pop-up a été bloquée. Utilisez le bouton « Continuer sur cette page » ci-dessous.';
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return lang === 'ar'
          ? 'تم إغلاق نافذة Google قبل إكمال تسجيل الدخول. جرّب مرة أخرى.'
          : 'La fenêtre Google a été fermée avant la fin. Veuillez réessayer.';
      }
      if (code === 'auth/unauthorized-domain') {
        return lang === 'ar'
          ? `هذا النطاق غير مصرّح به في إعدادات Firebase Authentication. أضف "${host}" إلى Authorized Domains في لوحة Firebase.`
          : `Domaine non autorisé dans Firebase Auth. Ajoutez « ${host} » aux domaines autorisés.`;
      }
      if (code === 'auth/operation-not-allowed') {
        return lang === 'ar'
          ? 'تسجيل الدخول عبر Google غير مفعّل بعد في Firebase Authentication.'
          : 'La connexion Google n’est pas activée dans Firebase Authentication.';
      }
      if (code === 'auth/network-request-failed') {
        return lang === 'ar'
          ? 'تعذّر الاتصال بخادم Google. تحقق من الإنترنت ثم أعد المحاولة.'
          : 'Erreur réseau. Vérifiez votre connexion Internet.';
      }
      const msg = err instanceof Error ? err.message : String(err);
      return lang === 'ar'
        ? `تعذّر تسجيل الدخول (${code || msg}).`
        : `Échec de connexion (${code || msg}).`;
    },
    [lang],
  );

  // Complete redirect sign-in if the user used the same-page fallback
  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      setAuthError(formatAuthError(err));
    });
  }, [formatAuthError]);

  // Verify admin authorization purely via Firestore security rules (no email in client code)
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAuthorized(null);
      setVerifyError(null);
      return;
    }

    let mounted = true;
    const verifyAccess = async () => {
      setVerifyError(null);
      try {
        await getDoc(doc(db, 'stats', 'summary'));
        if (!mounted) return;
        setIsAuthorized(true);
        void loadDashboardData();
      } catch (err) {
        if (!mounted) return;
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        if (code === 'unavailable' || code === 'deadline-exceeded') {
          setVerifyError(
            lang === 'ar'
              ? 'تعذّر الاتصال بقاعدة البيانات حالياً. تحقق من الإنترنت وأعد المحاولة.'
              : 'Impossible de joindre la base de données. Vérifiez votre connexion.',
          );
        } else {
          setVerifyError(code || null);
        }
        setIsAuthorized(false);
      }
    };
    void verifyAccess();
    return () => {
      mounted = false;
    };
  }, [authReady, user, loadDashboardData, lang]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignInRedirect = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAuthorized(null);
    setAuthError(null);
    setVerifyError(null);
    setListings([]);
  };

  const updateStatus = async (item: Listing, status: ListingStatus) => {
    const path = `listings/${item.id}`;
    try {
      await updateDoc(doc(db, 'listings', item.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setListings((prev) => prev.map((l) => (l.id === item.id ? { ...l, status } : l)));
      setStats((prev) => {
        if (item.status === status) return prev;
        const delta = (s: ListingStatus) => (s === status ? 1 : s === item.status ? -1 : 0);
        return {
          ...prev,
          approvedTotal: Math.max(0, prev.approvedTotal + delta('approved')),
          pendingTotal: Math.max(0, prev.pendingTotal + delta('pending')),
          rejectedTotal: Math.max(0, prev.rejectedTotal + delta('rejected')),
        };
      });
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const toggleFlag = async (
    item: Listing,
    field: 'isVip' | 'isVerified' | 'phoneVerified',
  ) => {
    const nextVal = !item[field];
    const path = `listings/${item.id}`;
    try {
      await updateDoc(doc(db, 'listings', item.id), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
      setListings((prev) => prev.map((l) => (l.id === item.id ? { ...l, [field]: nextVal } : l)));
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const openCalendarModal = (item: Listing) => {
    setCalendarListing(item);
    setCalendarDates(Array.isArray(item.bookedDates) ? [...item.bookedDates] : []);
  };

  const toggleCalendarDate = (isoDate: string) => {
    setCalendarDates((prev) => {
      if (prev.includes(isoDate)) return prev.filter((d) => d !== isoDate);
      if (prev.length >= 60) return prev;
      return [...prev, isoDate].sort();
    });
  };

  const handleSaveCalendar = async () => {
    if (!calendarListing) return;
    setSavingCalendar(true);
    const path = `listings/${calendarListing.id}`;
    try {
      await updateDoc(doc(db, 'listings', calendarListing.id), {
        bookedDates: calendarDates,
        updatedAt: serverTimestamp(),
      });
      setListings((prev) =>
        prev.map((l) =>
          l.id === calendarListing.id ? { ...l, bookedDates: calendarDates } : l,
        ),
      );
      setCalendarListing(null);
      onNotify(lang === 'ar' ? 'تم تحديث روزنامة التوفّر' : 'Disponibilités mises à jour');
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingCalendar(false);
    }
  };

  const updateReportStatus = async (
    reportId: string,
    status: 'resolved' | 'dismissed',
  ) => {
    try {
      await updateDoc(doc(db, 'reports', reportId), { status });
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
      onNotify(
        status === 'resolved'
          ? lang === 'ar'
            ? 'تمت معالجة البلاغ'
            : 'Signalement traité'
          : lang === 'ar'
            ? 'تم تجاهل البلاغ'
            : 'Signalement ignoré',
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
    }
  };

  const deleteReport = async (reportId: string) => {
    try {
      await deleteDoc(doc(db, 'reports', reportId));
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reports/${reportId}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    const path = `listings/${id}`;
    try {
      const removed = listings.find((l) => l.id === id);
      await deleteDoc(doc(db, 'listings', id));
      setListings((prev) => prev.filter((l) => l.id !== id));
      if (removed) {
        setStats((prev) => ({
          ...prev,
          approvedTotal:
            removed.status === 'approved' ? Math.max(0, prev.approvedTotal - 1) : prev.approvedTotal,
          pendingTotal:
            removed.status === 'pending' ? Math.max(0, prev.pendingTotal - 1) : prev.pendingTotal,
          rejectedTotal:
            removed.status === 'rejected' ? Math.max(0, prev.rejectedTotal - 1) : prev.rejectedTotal,
        }));
      }
      setConfirmDeleteId(null);
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const openEdit = (item: Listing) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditPrice(String(item.pricePerNight));
    setEditRooms(String(item.rooms));
    setEditWilaya(item.wilayaCode);
    setEditCommune(item.commune);
    setEditType(item.type);
    setEditFamilies(item.familiesOnly);
    setEditDiscount(String(item.discountPercent ?? 0));
    setEditDesc(item.description);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    const w = getWilayaByCode(editWilaya);
    const path = `listings/${editing.id}`;
    const safeDiscount = Math.max(0, Math.min(70, Math.round(Number(editDiscount) || 0)));
    const patch = {
      title: editTitle.trim(),
      pricePerNight: Math.max(1000, Math.min(500000, Math.round(Number(editPrice)))),
      discountPercent: safeDiscount,
      rooms: Math.max(1, Math.min(20, Math.round(Number(editRooms)))),
      wilayaCode: editWilaya,
      wilayaName: w ? w.nameAr : editWilaya,
      commune: editCommune.trim(),
      type: editType,
      familiesOnly: editFamilies,
      description: editDesc.trim(),
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(doc(db, 'listings', editing.id), patch);
      setListings((prev) =>
        prev.map((l) => (l.id === editing.id ? { ...l, ...patch, updatedAt: new Date() } : l)),
      );
      setEditing(null);
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      for (const item of STARTER_LISTINGS) {
        const docId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');
        await setDoc(doc(db, 'listings', docId), {
          title: item.title,
          description: item.description,
          wilayaCode: item.wilayaCode,
          wilayaName: item.wilayaName,
          commune: item.commune,
          type: item.type,
          pricePerNight: item.pricePerNight,
          rooms: item.rooms,
          familiesOnly: item.familiesOnly,
          amenities: item.amenities,
          phone: item.phone,
          whatsapp: item.whatsapp,
          ownerName: item.ownerName,
          images: item.images,
          status: 'approved',
          isVip: item.isVip,
          isVerified: item.isVerified,
          rating: item.rating,
          reviewCount: item.reviewCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      onNotify(t.adminSeedDone);
      await loadDashboardData();
      onListingsMutated();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'listings');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] text-sm text-[#5B6779]">
        ...
      </div>
    );
  }

  // Signed-out gate
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] p-4">
        <div className="w-full max-w-sm bg-white border border-[#E6EBF0] rounded-3xl p-8 text-center space-y-5 shadow-sm">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EEF4FF] text-[#0A58CA] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">{t.adminTitle}</h1>
            <p className="mt-2 text-sm text-[#5B6779] leading-relaxed">{t.adminSignInSub}</p>
          </div>
          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-3 text-xs text-[#991B1B] text-start leading-relaxed"
            >
              {authError}
            </div>
          )}
          {typeof window !== 'undefined' && window.self !== window.top && (
            <div className="rounded-xl bg-[#EEF4FF] border border-[#BFDBFE] px-3.5 py-2.5 text-[11px] text-[#1E3A8A] text-start leading-relaxed space-y-2">
              <p>
                {lang === 'ar'
                  ? 'أنت الآن داخل نافذة المعاينة؛ بعض المتصفحات تمنع نافذة Google هنا. انسخ الرابط وافتحه في نافذة جديدة بالمتصفح.'
                  : 'Dans l’aperçu intégré, les fenêtres Google peuvent être bloquées. Copiez le lien et ouvrez-le dans un nouvel onglet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  const targetUrl = `${window.location.origin}/#/dz-manage`;
                  void navigator.clipboard?.writeText(targetUrl);
                  onNotify(lang === 'ar' ? 'تم نسخ رابط الإدارة' : 'Lien copié');
                }}
                className="font-bold underline underline-offset-2 text-[#0A58CA] cursor-pointer"
              >
                {lang === 'ar' ? 'نسخ رابط لوحة الإدارة' : 'Copier le lien Manager'}
              </button>
            </div>
          )}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleSignIn()}
              className="w-full min-h-[46px] rounded-xl bg-[#0A58CA] hover:bg-[#084298] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {signingIn
                ? lang === 'ar'
                  ? 'جاري تسجيل الدخول...'
                  : 'Connexion...'
                : t.adminSignInBtn}
            </button>
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleSignInRedirect()}
              className="w-full min-h-[42px] rounded-xl border border-[#E6EBF0] hover:border-[#0A58CA] disabled:opacity-60 text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer"
            >
              {lang === 'ar'
                ? 'تسجيل الدخول في نفس الصفحة'
                : 'Continuer sur cette page'}
            </button>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="text-xs font-semibold text-[#5B6779] hover:text-[#0F172A] cursor-pointer"
          >
            {t.back}
          </button>
        </div>
      </div>
    );
  }

  // Checking server authorization
  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] text-sm text-[#5B6779]">
        ...
      </div>
    );
  }

  // Unauthorized Google account
  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] p-4">
        <div className="w-full max-w-sm bg-white border border-[#E6EBF0] rounded-3xl p-8 text-center space-y-5">
          <h1 className="text-lg font-bold text-[#0F172A]">{t.adminUnauthorized}</h1>
          {user.email && (
            <p className="text-xs text-[#5B6779] bg-[#F7F9FB] border border-[#E6EBF0] rounded-xl px-3 py-2 break-all" dir="ltr">
              {user.email}
            </p>
          )}
          {verifyError && verifyError !== 'permission-denied' && (
            <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2 leading-relaxed">
              {verifyError}
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full min-h-[44px] rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'ar' ? 'تغيير حساب Google' : 'Changer de compte Google'}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="w-full min-h-[44px] rounded-xl border border-[#E6EBF0] text-[#0F172A] text-sm font-semibold cursor-pointer"
            >
              {t.back}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = listings.filter((l) => l.status === 'pending').length;
  const approvedCount = listings.filter((l) => l.status === 'approved').length;
  const vipCount = listings.filter((l) => l.isVip).length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const q = searchQuery.trim().toLowerCase();
  const visibleListings = listings.filter((l) => {
    if (activeTab === 'reports') return false;
    if (activeTab !== 'all' && l.status !== activeTab) return false;
    if (!q) return true;
    return [
      l.title,
      l.ownerName,
      l.phone,
      l.commune,
      l.wilayaName,
      getWilayaLabel(l.wilayaCode, 'fr'),
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="min-h-screen bg-[#F7F9FB] pb-16">
      <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#E6EBF0]">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0A58CA]" />
            <h1 className="text-base md:text-lg font-bold text-[#0F172A]">{t.adminTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="px-3.5 py-2 rounded-xl border border-[#E6EBF0] text-xs font-semibold text-[#0F172A] hover:border-[#0A58CA] cursor-pointer"
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.adminSignOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-6">
        {/* Analytics Summary Dashboard */}
        <AdminAnalyticsSummary
          lang={lang}
          stats={stats}
          listings={listings}
          openReportsCount={openReportsCount}
          loading={loadingData}
          lastUpdated={lastUpdated}
          onRefresh={() => void loadDashboardData()}
          onJumpToPending={() => setActiveTab('pending')}
          onJumpToApproved={() => setActiveTab('approved')}
          onJumpToReports={() => setActiveTab('reports')}
        />

        {/* Starter preview auto-hide status note */}
        {!loadingData && approvedCount === 0 && (
          <div className="bg-[#F7F9FB] border border-[#E2E8F0] rounded-2xl px-4 py-3 text-xs text-[#0A58CA] leading-relaxed">
            {lang === 'ar'
              ? 'ملاحظة: حالياً تظهر للزوار إعلانات العرض التجريبية (12 إعلاناً) حتى لا يبقى الموقع فارغاً. بمجرد موافقتك على أول إعلان حقيقي أو نشر فندق/وكالة، ستختفي الإعلانات التجريبية تلقائياً.'
              : 'Note : les 12 annonces de démonstration restent affichées tant qu’aucune annonce réelle n’est approuvée. Elles disparaîtront automatiquement dès votre première publication.'}
          </div>
        )}

        {/* Toolbar: Payment template + Export + Seed */}
        <div className="bg-white border border-[#E6EBF0] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5B6779]">{t.adminSecurityNote}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreateError('');
                  setShowCreate(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {lang === 'ar' ? 'إضافة فندق / وكالة / عقار' : 'Ajouter hôtel / agence / bien'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowPaymentBox((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EEF4FF] border border-[#0A58CA]/30 text-[#0F172A] hover:bg-[#DCE8FF] text-xs font-bold transition-colors cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
                <span>{lang === 'ar' ? 'رسالة دفع BaridiMob / CCP' : 'Modèle paiement VIP'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={listings.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA] disabled:opacity-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#0A58CA]" />
                <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedStarter()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] text-[#0A58CA] hover:bg-[#E6EBF0] text-xs font-bold transition-colors cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>{seeding ? t.submitting : t.adminSeedBtn}</span>
              </button>
            </div>
          </div>

          {showPaymentBox && (
            <div className="pt-3 border-t border-[#E6EBF0] space-y-2 animate-fade-up">
              <label
                htmlFor="admin-pay-tpl"
                className="block text-xs font-bold text-[#0F172A]"
              >
                {lang === 'ar'
                  ? 'قالب رسالة الدفع عبر واتساب (يُحفظ في متصفحك فقط، استخدم {owner} و {title})'
                  : 'Modèle WhatsApp de paiement (local uniquement, variables {owner} et {title})'}
              </label>
              <textarea
                id="admin-pay-tpl"
                rows={4}
                value={paymentTemplate}
                onChange={(e) => savePaymentTemplate(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-xs text-[#0F172A] leading-relaxed focus:bg-white focus:border-[#0A58CA]"
              />
            </div>
          )}
        </div>

        {/* Status Tabs + Quick Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'pending', label: `${t.adminTabPending} (${pendingCount})` },
                { key: 'approved', label: `${t.adminTabApproved} (${approvedCount})` },
                {
                  key: 'rejected',
                  label: `${t.adminTabRejected} (${listings.filter((l) => l.status === 'rejected').length})`,
                },
                { key: 'all', label: `${t.adminTabAll} (${listings.length})` },
                {
                  key: 'reports',
                  label:
                    lang === 'ar'
                      ? `البلاغات (${openReportsCount})`
                      : `Signalements (${openReportsCount})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer min-h-[40px] ${
                  activeTab === tab.key
                    ? tab.key === 'reports'
                      ? 'bg-[#BE123C] border-[#BE123C] text-white'
                      : 'bg-[#0A58CA] border-[#0A58CA] text-white'
                    : 'bg-white border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab !== 'reports' && (
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#5B6779] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'ar' ? 'ابحث باسم المالك، الهاتف، الولاية...' : 'Rechercher propriétaire, tél...'
                }
                className="w-full min-h-[40px] ps-9 pe-3 rounded-xl border border-[#E6EBF0] bg-white text-xs text-[#0F172A]"
              />
            </div>
          )}
        </div>

        {/* Reports Moderation Tab */}
        {activeTab === 'reports' ? (
          reports.length === 0 ? (
            <div className="bg-white border border-[#E6EBF0] rounded-2xl p-10 text-center text-sm text-[#5B6779]">
              {lang === 'ar' ? 'لا توجد بلاغات حالياً.' : 'Aucun signalement pour le moment.'}
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => {
                const targetListing = listings.find((l) => l.id === rep.listingId);
                const statusLabel =
                  rep.status === 'open'
                    ? lang === 'ar'
                      ? 'جديد'
                      : 'Ouvert'
                    : rep.status === 'resolved'
                      ? lang === 'ar'
                        ? 'تمت المعالجة'
                        : 'Traité'
                      : lang === 'ar'
                        ? 'متجاهَل'
                        : 'Ignoré';
                return (
                  <div
                    key={rep.id}
                    className={`bg-white border rounded-2xl p-4 flex flex-col md:flex-row gap-4 md:items-center justify-between ${
                      rep.status === 'open' ? 'border-[#E11D48]/50' : 'border-[#E6EBF0]'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold ${
                            rep.status === 'open'
                              ? 'bg-[#E11D48]/10 text-[#BE123C]'
                              : 'bg-[#EEF4FF] text-[#084298]'
                          }`}
                        >
                          <Flag className="w-3 h-3" />
                          <span>{statusLabel}</span>
                        </span>
                        <span className="font-semibold text-[#0F172A]">
                          {REPORT_REASON_LABELS[rep.reason]?.[lang] ?? rep.reason}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] truncate">
                        {rep.listingTitle}
                      </p>
                      {rep.details && (
                        <p className="text-xs text-[#5B6779] leading-relaxed">{rep.details}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {targetListing && (
                        <button
                          type="button"
                          onClick={() => setPreviewing(targetListing)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-xs font-semibold text-[#0F172A] hover:border-[#0A58CA] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'عرض الإعلان' : 'Voir'}</span>
                        </button>
                      )}
                      {rep.status === 'open' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void updateReportStatus(rep.id, 'resolved')}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0A58CA] text-white text-xs font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'تمت المعالجة' : 'Traiter'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateReportStatus(rep.id, 'dismissed')}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-[#5B6779] text-xs font-semibold cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'تجاهل' : 'Ignorer'}</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteReport(rep.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-[#BE123C] hover:bg-[#E11D48]/10 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : loadingData ? (
          <div className="bg-white border border-[#E6EBF0] rounded-2xl p-10 text-center text-sm text-[#5B6779]">
            ...
          </div>
        ) : visibleListings.length === 0 ? (
          <div className="bg-white border border-[#E6EBF0] rounded-2xl p-10 text-center text-sm text-[#5B6779]">
            {t.adminEmptyTab}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleListings.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E6EBF0] rounded-2xl p-4 flex flex-col lg:flex-row gap-4 lg:items-center justify-between"
              >
                <div className="flex gap-3.5 min-w-0">
                  <SmartImage
                    src={item.images[0]}
                    alt={item.title}
                    className="w-24 h-20 rounded-xl object-cover shrink-0 bg-[#EEF4FF]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5B6779]">
                      <span className="font-semibold text-[#084298]">
                        {getWilayaLabel(item.wilayaCode, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.commune}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PROPERTY_TYPE_LABELS[item.type]?.[lang] ?? item.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[#0F172A] tabular-nums">
                        {formatPrice(item.pricePerNight, lang)} {t.currency}
                      </span>
                      {Boolean(item.discountPercent && item.discountPercent > 0) && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E11D48]/10 text-[#BE123C] font-bold tabular-nums">
                          <Percent className="w-3 h-3" />-{item.discountPercent}%
                        </span>
                      )}
                    </div>
                    <h2 className="text-sm md:text-base font-bold text-[#0F172A] truncate">
                      {item.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-[#5B6779]">{item.ownerName}</span>
                      <a
                        href={buildTelLink(item.phone)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F9FB] border border-[#E6EBF0] hover:border-[#0A58CA] text-[11px] font-semibold text-[#0F172A] tabular-nums"
                        dir="ltr"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{item.phone}</span>
                      </a>
                      <a
                        href={buildWhatsappLink(
                          item.whatsapp || item.phone,
                          lang === 'ar'
                            ? `السلام عليكم ${item.ownerName}، بخصوص إعلانك "${item.title}" على تطبيق DZ Booking. نرجو التواصل لتأكيد التفاصيل قبل النشر.`
                            : `Bonjour ${item.ownerName}, concernant votre annonce "${item.title}" sur DZ Booking. Merci de nous répondre pour confirmer les détails avant publication.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0A58CA]/10 hover:bg-[#0A58CA] text-[#0F172A] hover:text-white text-[11px] font-bold transition-colors"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>{t.whatsappOwner}</span>
                      </a>
                      <a
                        href={buildWhatsappLink(
                          item.whatsapp || item.phone,
                          paymentTemplate
                            .replaceAll('{owner}', item.ownerName)
                            .replaceAll('{title}', item.title),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F9FB] border border-[#E2E8F0] hover:bg-[#0A58CA] text-[#0A58CA] hover:text-white text-[11px] font-bold transition-colors"
                      >
                        <Wallet className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'طلب الدفع' : 'Paiement'}</span>
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewing(item)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA] text-xs font-semibold cursor-pointer min-h-[38px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'معاينة' : 'Aperçu'}</span>
                  </button>
                  {item.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => void updateStatus(item, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0A58CA] text-white text-xs font-bold cursor-pointer min-h-[38px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.adminApprove}</span>
                    </button>
                  )}
                  {item.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => void updateStatus(item, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-[#5B6779] hover:border-[#E11D48] hover:text-[#BE123C] text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t.adminReject}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void toggleFlag(item, 'isVip')}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer min-h-[38px] ${
                      item.isVip
                        ? 'bg-[#F7F9FB] border-[#0A58CA] text-[#0A58CA]'
                        : 'bg-white border-[#E6EBF0] text-[#5B6779]'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>{t.adminToggleVip}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleFlag(item, 'isVerified')}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer min-h-[38px] ${
                      item.isVerified
                        ? 'bg-[#EEF4FF] border-[#0A58CA] text-[#0F172A]'
                        : 'bg-white border-[#E6EBF0] text-[#5B6779]'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>{t.adminToggleVerify}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleFlag(item, 'phoneVerified')}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer min-h-[38px] ${
                      item.phoneVerified
                        ? 'bg-[#EAF5EF] border-[#1F6F50] text-[#17523B]'
                        : 'bg-white border-[#E6EBF0] text-[#5B6779]'
                    }`}
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'هاتف مؤكد' : 'Tél. vérifié'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCalendarModal(item)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA] text-xs font-semibold cursor-pointer min-h-[38px]"
                  >
                    <CalendarDays className="w-3.5 h-3.5 text-[#0A58CA]" />
                    <span>{lang === 'ar' ? 'التوفّر' : 'Calendrier'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA] text-xs font-semibold cursor-pointer min-h-[38px]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t.adminEdit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer min-h-[38px] ${
                      confirmDeleteId === item.id
                        ? 'bg-[#BE123C] border-[#BE123C] text-white'
                        : 'border-[#E6EBF0] text-[#BE123C] hover:bg-[#E11D48]/10'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {confirmDeleteId === item.id ? t.adminConfirmDelete : t.adminDelete}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="w-full max-w-lg bg-white border border-[#E6EBF0] rounded-2xl p-6 space-y-4 animate-fade-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">{t.adminEdit}</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-[#F7F9FB] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={editWilaya}
                onChange={(e) => setEditWilaya(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
              >
                {WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={editCommune}
                onChange={(e) => setEditCommune(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <select
                value={editType}
                onChange={(e) => setEditType(e.target.value as PropertyType)}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
              >
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {PROPERTY_TYPE_LABELS[pt][lang]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1000}
                max={500000}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                placeholder={t.fieldPrice}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={70}
                value={editDiscount}
                onChange={(e) => setEditDiscount(e.target.value)}
                placeholder={lang === 'ar' ? 'تخفيض %' : 'Remise %'}
                title={lang === 'ar' ? 'نسبة التخفيض (0 إلى 70%)' : 'Remise (0 à 70%)'}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
              <input
                type="number"
                required
                min={1}
                max={20}
                value={editRooms}
                onChange={(e) => setEditRooms(e.target.value)}
                placeholder={t.fieldRooms}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
            </div>
            <textarea
              rows={3}
              required
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#E6EBF0] text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-[#0F172A]">
              <input
                type="checkbox"
                checked={editFamilies}
                onChange={(e) => setEditFamilies(e.target.checked)}
                className="accent-[#0A58CA]"
              />
              <span>{t.fieldFamiliesOnly}</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-[#E6EBF0] text-xs font-semibold cursor-pointer"
              >
                {t.adminCancel}
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-[#0A58CA] text-white text-xs font-bold cursor-pointer"
              >
                {savingEdit ? t.submitting : t.adminSave}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Full Preview Modal */}
      {previewing && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white border border-[#E6EBF0] rounded-2xl p-5 md:p-6 space-y-4 animate-fade-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#084298] font-semibold">
                  {getWilayaLabel(previewing.wilayaCode, lang)} — {previewing.commune}
                </p>
                <h2 className="text-lg font-bold text-[#0F172A] mt-0.5">{previewing.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewing(null)}
                className="p-1.5 rounded-lg hover:bg-[#F7F9FB] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {previewing.images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EEF4FF]"
                >
                  <SmartImage src={url} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
            <p className="text-sm text-[#5B6779] leading-relaxed whitespace-pre-line">
              {previewing.description}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6EBF0]">
              <span className="text-base font-bold text-[#0F172A] tabular-nums">
                {formatPrice(previewing.pricePerNight, lang)} {t.currency} {t.perNight}
              </span>
              <div className="flex gap-2">
                {previewing.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      void updateStatus(previewing, 'approved');
                      setPreviewing(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0A58CA] text-white text-xs font-bold cursor-pointer"
                  >
                    {t.adminApprove}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewing(null)}
                  className="px-4 py-2 rounded-xl border border-[#E6EBF0] text-xs font-semibold cursor-pointer"
                >
                  {t.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Direct Admin Publish Modal (Hotels, Travel Agencies, Properties) */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={(e) => void handleDirectCreate(e)}
            className="w-full max-w-xl bg-white border border-[#E6EBF0] rounded-2xl p-6 space-y-4 animate-fade-up my-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {lang === 'ar' ? 'نشر إعلان مباشر (فندق / وكالة / عقار)' : 'Publier directement'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg hover:bg-[#F7F9FB] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {createError && (
              <p className="text-xs font-semibold text-[#8F2A33] bg-[#E11D48]/10 px-3 py-2 rounded-lg">
                {createError}
              </p>
            )}
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'مثال: فندق البحر أو رحلة منظمة مع وكالة...'
                  : 'Ex: Hôtel Azur ou séjour organisé...'
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as PropertyType)}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
              >
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {PROPERTY_TYPE_LABELS[pt][lang]}
                  </option>
                ))}
              </select>
              <select
                value={newWilaya}
                onChange={(e) => setNewWilaya(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
              >
                {WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={newCommune}
                onChange={(e) => setNewCommune(e.target.value)}
                placeholder={lang === 'ar' ? 'البلدية / الحي' : 'Commune'}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                type="number"
                required
                min={1000}
                max={500000}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder={t.fieldPrice}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={70}
                value={newDiscount}
                onChange={(e) => setNewDiscount(e.target.value)}
                placeholder={lang === 'ar' ? 'تخفيض %' : 'Remise %'}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
              <input
                type="number"
                required
                min={1}
                max={20}
                value={newRooms}
                onChange={(e) => setNewRooms(e.target.value)}
                placeholder={t.fieldRooms}
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
              <input
                type="tel"
                required
                dir="ltr"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="0550 00 00 00"
                className="min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm tabular-nums"
              />
            </div>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={newOwner}
              onChange={(e) => setNewOwner(e.target.value)}
              placeholder={
                lang === 'ar' ? 'اسم الفندق / الوكالة / المالك' : 'Nom de l’hôtel / agence / propriétaire'
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] text-sm"
            />
            <textarea
              rows={3}
              required
              minLength={10}
              maxLength={2000}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={t.fieldDescriptionPh}
              className="w-full p-3 rounded-xl border border-[#E6EBF0] text-sm"
            />
            <div className="space-y-2">
              <input
                type="text"
                dir="ltr"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#E6EBF0] text-xs"
              />
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {PRESET_IMAGES.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setNewImage(p.url)}
                    className={`w-14 h-10 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      newImage === p.url ? 'border-[#0A58CA]' : 'border-transparent'
                    }`}
                  >
                    <img src={p.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#0F172A]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newVip}
                  onChange={(e) => setNewVip(e.target.checked)}
                  className="accent-[#0A58CA]"
                />
                <span>VIP</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newVerified}
                  onChange={(e) => setNewVerified(e.target.checked)}
                  className="accent-[#0A58CA]"
                />
                <span>{t.badgeVerified}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPhoneVerified}
                  onChange={(e) => setNewPhoneVerified(e.target.checked)}
                  className="accent-[#1F6F50]"
                />
                <span>{lang === 'ar' ? 'هاتف مؤكد' : 'Tél. vérifié'}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFamilies}
                  onChange={(e) => setNewFamilies(e.target.checked)}
                  className="accent-[#0A58CA]"
                />
                <span>{t.fieldFamiliesOnly}</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl border border-[#E6EBF0] text-xs font-semibold cursor-pointer"
              >
                {t.adminCancel}
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-xl bg-[#0A58CA] text-white text-xs font-bold cursor-pointer"
              >
                {creating ? t.submitting : lang === 'ar' ? 'نشر الآن' : 'Publier'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive 21-day Availability Calendar Modal */}
      {calendarListing && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white border border-[#E6EBF0] rounded-2xl p-5 md:p-6 space-y-4 animate-fade-up">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base md:text-lg font-bold text-[#0F172A]">
                  {lang === 'ar' ? 'روزنامة التوفّر (21 يوماً)' : 'Calendrier (21 jours)'}
                </h2>
                <p className="text-xs text-[#5B6779] mt-0.5 truncate">{calendarListing.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setCalendarListing(null)}
                className="p-1.5 rounded-lg hover:bg-[#F7F9FB] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#5B6779]">
              {lang === 'ar'
                ? 'اضغط على اليوم لتحديده كـ «محجوز» (أحمر) أو «متاح» (أخضر).'
                : 'Cliquez sur un jour pour le marquer comme réservé (rouge) ou disponible (vert).'}
            </p>

            <div className="grid grid-cols-7 gap-1.5">
              {buildNext21Days().map((iso) => {
                const isBooked = calendarDates.includes(iso);
                const d = new Date(`${iso}T12:00:00`);
                const dayNum = d.getDate();
                const weekday = d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
                  weekday: 'short',
                });
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => toggleCalendarDate(iso)}
                    className={`rounded-xl border py-2 px-1 flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isBooked
                        ? 'bg-[#E11D48]/15 border-[#E11D48] text-[#8F2A33]'
                        : 'bg-[#EAF5EF] border-[#1F6F50]/30 text-[#17523B] hover:border-[#0A58CA]'
                    }`}
                  >
                    <span className="text-[10px] font-medium leading-none">{weekday}</span>
                    <span className="text-sm font-bold tabular-nums mt-1">{dayNum}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6EBF0]">
              <button
                type="button"
                onClick={() => setCalendarDates([])}
                className="text-xs font-semibold text-[#5B6779] hover:text-[#BE123C] cursor-pointer"
              >
                {lang === 'ar' ? 'مسح الكل' : 'Tout libérer'}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCalendarListing(null)}
                  className="px-4 py-2 rounded-xl border border-[#E6EBF0] text-xs font-semibold cursor-pointer"
                >
                  {t.adminCancel}
                </button>
                <button
                  type="button"
                  disabled={savingCalendar}
                  onClick={() => void handleSaveCalendar()}
                  className="px-5 py-2 rounded-xl bg-[#0A58CA] text-white text-xs font-bold cursor-pointer"
                >
                  {savingCalendar ? t.submitting : t.adminSave}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
