import {
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Flag,
  MapPin,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { getWilayaLabel } from '../data/wilayas';
import type { Language, Listing } from '../types';

export interface AdminStatsSummary {
  visitsTotal: number;
  visitsToday: number;
  visitsLast7Days: number;
  installsTotal: number;
  installsLast7Days: number;
  dailyVisits: Array<{ dateKey: string; label: string; count: number }>;
  approvedTotal: number;
  pendingTotal: number;
  rejectedTotal: number;
}

interface AdminAnalyticsSummaryProps {
  lang: Language;
  stats: AdminStatsSummary;
  listings: Listing[];
  openReportsCount: number;
  loading: boolean;
  lastUpdated: Date | null;
  onRefresh: () => void;
  onJumpToPending: () => void;
  onJumpToApproved: () => void;
  onJumpToReports: () => void;
}

export function AdminAnalyticsSummary({
  lang,
  stats,
  listings,
  openReportsCount,
  loading,
  lastUpdated,
  onRefresh,
  onJumpToPending,
  onJumpToApproved,
  onJumpToReports,
}: AdminAnalyticsSummaryProps) {
  const isAr = lang === 'ar';
  const totalListings = stats.approvedTotal + stats.pendingTotal + stats.rejectedTotal;
  const vipCount = listings.filter((l) => l.isVip && l.status === 'approved').length;

  const approvedPct = totalListings > 0 ? Math.round((stats.approvedTotal / totalListings) * 100) : 0;
  const pendingPct = totalListings > 0 ? Math.round((stats.pendingTotal / totalListings) * 100) : 0;
  const rejectedPct =
    totalListings > 0 ? Math.max(0, 100 - approvedPct - pendingPct) : 0;

  const installRate =
    stats.visitsTotal > 0 ? Math.round((stats.installsTotal / stats.visitsTotal) * 100) : 0;

  const maxDailyVisits = Math.max(1, ...stats.dailyVisits.map((d) => d.count));

  // Top 5 wilayas from loaded real listings
  const wilayaCounts = new Map<string, number>();
  for (const item of listings) {
    wilayaCounts.set(item.wilayaCode, (wilayaCounts.get(item.wilayaCode) ?? 0) + 1);
  }
  const topWilayas = Array.from(wilayaCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxWilayaCount = Math.max(1, ...topWilayas.map(([, c]) => c));

  const updatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString(isAr ? 'ar-DZ' : 'fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <section
      aria-label={isAr ? 'ملخص الإحصائيات' : 'Résumé analytique'}
      className="space-y-4"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold font-display text-[#0F172A]">
            {isAr ? 'ملخص الإحصائيات' : 'Tableau de bord analytique'}
          </h2>
          <p className="text-xs text-[#5B6779] mt-0.5 tabular-nums">
            {isAr
              ? updatedLabel
                ? `آخر تحديث ${updatedLabel} · بيانات مباشرة من قاعدة البيانات`
                : 'بيانات مباشرة من قاعدة البيانات'
              : updatedLabel
                ? `Mis à jour à ${updatedLabel} · données en direct`
                : 'Données en direct de la base'}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-white border border-[#E6EBF0] hover:border-[#0A58CA] text-xs font-semibold text-[#0F172A] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#0A58CA] ${loading ? 'animate-spin' : ''}`} />
          <span>{isAr ? 'تحديث الأرقام' : 'Actualiser'}</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Approved Listings */}
        <button
          type="button"
          onClick={onJumpToApproved}
          className="text-start bg-white border border-[#E6EBF0] hover:border-[#16A34A]/60 rounded-2xl p-4 md:p-5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#5B6779]">
            <span className="text-xs font-semibold">
              {isAr ? 'الإعلانات المقبولة' : 'Annonces approuvées'}
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          </div>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums leading-none">
            {loading ? '—' : stats.approvedTotal}
          </p>
          <p className="text-[11px] text-[#5B6779] tabular-nums flex items-center gap-1.5">
            <Crown className="w-3 h-3 text-[#D97706]" />
            <span>
              {isAr ? `${vipCount} إعلان VIP نشط` : `${vipCount} annonce(s) VIP`}
            </span>
          </p>
        </button>

        {/* Pending Review */}
        <button
          type="button"
          onClick={onJumpToPending}
          className={`text-start bg-white border rounded-2xl p-4 md:p-5 space-y-2 transition-colors cursor-pointer ${
            stats.pendingTotal > 0
              ? 'border-[#D97706]/60 hover:border-[#D97706]'
              : 'border-[#E6EBF0] hover:border-[#0A58CA]'
          }`}
        >
          <div className="flex items-center justify-between text-[#5B6779]">
            <span className="text-xs font-semibold">
              {isAr ? 'بانتظار المراجعة' : 'En attente'}
            </span>
            <Clock className="w-4 h-4 text-[#D97706] shrink-0" />
          </div>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums leading-none">
            {loading ? '—' : stats.pendingTotal}
          </p>
          <p
            className={`text-[11px] font-medium tabular-nums ${
              stats.pendingTotal > 0 ? 'text-[#B45309]' : 'text-[#5B6779]'
            }`}
          >
            {stats.pendingTotal > 0
              ? isAr
                ? 'اضغط للمراجعة والقبول أو الرفض'
                : 'Cliquer pour valider ou refuser'
              : isAr
                ? 'لا توجد طلبات معلّقة حالياً'
                : 'Aucune demande en attente'}
          </p>
        </button>

        {/* Visitor Statistics */}
        <div className="bg-white border border-[#E6EBF0] rounded-2xl p-4 md:p-5 space-y-2">
          <div className="flex items-center justify-between text-[#5B6779]">
            <span className="text-xs font-semibold">
              {isAr ? 'إجمالي الزيارات' : 'Total visiteurs'}
            </span>
            <Users className="w-4 h-4 text-[#0A58CA] shrink-0" />
          </div>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums leading-none">
            {loading ? '—' : stats.visitsTotal}
          </p>
          <p className="text-[11px] text-[#5B6779] tabular-nums flex items-center gap-1.5">
            <TrendingUp className="w-3 h-3 text-[#0A58CA]" />
            <span>
              {isAr
                ? `${stats.visitsToday} اليوم · ${stats.visitsLast7Days} آخر 7 أيام`
                : `${stats.visitsToday} auj. · ${stats.visitsLast7Days} / 7j`}
            </span>
          </p>
        </div>

        {/* PWA Installs + Open Reports */}
        <div className="bg-white border border-[#E6EBF0] rounded-2xl p-4 md:p-5 space-y-2">
          <div className="flex items-center justify-between text-[#5B6779]">
            <span className="text-xs font-semibold">
              {isAr ? 'تثبيتات التطبيق' : 'Installations PWA'}
            </span>
            <Download className="w-4 h-4 text-[#0A58CA] shrink-0" />
          </div>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums leading-none">
            {loading ? '—' : stats.installsTotal}
          </p>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6779] tabular-nums">
            <span>
              {isAr ? `نسبة التثبيت ${installRate}%` : `Conversion ${installRate}%`}
            </span>
            {openReportsCount > 0 && (
              <button
                type="button"
                onClick={onJumpToReports}
                className="inline-flex items-center gap-1 font-semibold text-[#BE123C] hover:underline cursor-pointer"
              >
                <Flag className="w-3 h-3" />
                <span>{openReportsCount}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 7-day Visitor Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-[#E6EBF0] rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                {isAr ? 'نشاط الزوار خلال آخر 7 أيام' : 'Visites des 7 derniers jours'}
              </h3>
              <p className="text-xs text-[#5B6779] mt-0.5 tabular-nums">
                {isAr
                  ? `${stats.visitsLast7Days} زيارة مسجلة · ${stats.installsLast7Days} تثبيت`
                  : `${stats.visitsLast7Days} visites · ${stats.installsLast7Days} installations`}
              </p>
            </div>
          </div>

          {stats.visitsLast7Days === 0 ? (
            <div className="h-36 rounded-xl bg-[#F7F9FB] border border-[#E6EBF0] flex items-center justify-center text-xs text-[#5B6779] text-center px-4">
              {isAr
                ? 'لا توجد زيارات مسجلة خلال آخر 7 أيام بعد. ستظهر هنا تلقائياً فور تصفح الزوار.'
                : 'Aucune visite enregistrée sur les 7 derniers jours pour le moment.'}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-5">
              {stats.dailyVisits.map((day) => {
                const heightPct = day.count > 0 ? Math.max(10, Math.round((day.count / maxDailyVisits) * 100)) : 4;
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                    title={`${day.dateKey}: ${day.count}`}
                  >
                    <span className="text-[11px] font-semibold text-[#0F172A] tabular-nums leading-none">
                      {day.count > 0 ? day.count : ''}
                    </span>
                    <div className="w-full max-w-[38px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          day.count > 0 ? 'bg-[#0A58CA]' : 'bg-[#E6EBF0]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-[#5B6779] whitespace-nowrap leading-none">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Listings Distribution & Top Wilayas */}
        <div className="lg:col-span-5 bg-white border border-[#E6EBF0] rounded-2xl p-5 space-y-5">
          {/* Status Distribution */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {isAr ? 'توزيع حالة الإعلانات' : 'Répartition des annonces'}
              </h3>
              <span className="text-[#5B6779] tabular-nums">
                {isAr ? `${totalListings} إجمالي` : `${totalListings} total`}
              </span>
            </div>

            {totalListings === 0 ? (
              <p className="text-xs text-[#5B6779] bg-[#F7F9FB] rounded-xl p-3">
                {isAr
                  ? 'لم تُضف إعلانات حقيقية بعد.'
                  : 'Aucune annonce réelle enregistrée.'}
              </p>
            ) : (
              <>
                <div className="h-2.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden flex">
                  {approvedPct > 0 && (
                    <div
                      className="h-full bg-[#16A34A]"
                      style={{ width: `${approvedPct}%` }}
                      aria-label={`Approved ${approvedPct}%`}
                    />
                  )}
                  {pendingPct > 0 && (
                    <div
                      className="h-full bg-[#D97706]"
                      style={{ width: `${pendingPct}%` }}
                      aria-label={`Pending ${pendingPct}%`}
                    />
                  )}
                  {rejectedPct > 0 && (
                    <div
                      className="h-full bg-[#BE123C]"
                      style={{ width: `${rejectedPct}%` }}
                      aria-label={`Rejected ${rejectedPct}%`}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#475569] tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
                    {isAr ? `مقبول: ${stats.approvedTotal}` : `Approuvé : ${stats.approvedTotal}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#D97706]" aria-hidden="true" />
                    {isAr ? `معلّق: ${stats.pendingTotal}` : `En attente : ${stats.pendingTotal}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#BE123C]" aria-hidden="true" />
                    {isAr ? `مرفوض: ${stats.rejectedTotal}` : `Refusé : ${stats.rejectedTotal}`}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Top Wilayas */}
          <div className="pt-4 border-t border-[#E6EBF0] space-y-2.5">
            <h3 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0A58CA]" />
              <span>{isAr ? 'أكثر الولايات نشاطاً' : 'Wilayas les plus actives'}</span>
            </h3>
            {topWilayas.length === 0 ? (
              <p className="text-xs text-[#5B6779]">
                {isAr ? 'سيظهر الترتيب بعد نشر أول إعلان.' : 'Visible après votre première annonce.'}
              </p>
            ) : (
              <ul className="space-y-2">
                {topWilayas.map(([code, count]) => (
                  <li key={code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#0F172A] font-medium truncate">
                        {getWilayaLabel(code, lang)}
                      </span>
                      <span className="text-[#5B6779] font-semibold tabular-nums">{count}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0A58CA]"
                        style={{ width: `${Math.round((count / maxWilayaCount) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
