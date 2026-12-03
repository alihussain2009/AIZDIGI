import React, { useState, useMemo } from 'react';
import {
  Search,
  Star,
  ArrowRight,
  SlidersHorizontal,
  Briefcase,
  X,
  Filter,
  RotateCcw,
  Award,
  CheckCircle2,
  ArrowUpDown,
  AlertTriangle,
  MapPin,
} from 'lucide-react';
import type { FreelancerProfile, ServiceCategory } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { PageHeader, EmptyState, ModalShell } from '../components/ui';

interface Props {
  freelancers: FreelancerProfile[];
  categories: ServiceCategory[];
  selectedCategoryId?: string;
  selectedProfessionalId?: string;
  initialShowCompare?: boolean;
  initialSearchQuery?: string;
  onInitiateHiring: (freelancer: FreelancerProfile) => void;
  onReportListing?: (payload: {
    targetId: string;
    targetLabel: string;
    reason: string;
  }) => Promise<void>;
  onNavigate: (view: string, extra?: any) => void;
}

export const MarketplaceView: React.FC<Props> = ({
  freelancers,
  categories,
  selectedCategoryId,
  selectedProfessionalId,
  initialShowCompare = false,
  initialSearchQuery = '',
  onInitiateHiring,
  onReportListing,
  onNavigate,
}) => {
  // Approved-only marketplace visibility (FS-AC-13)
  const approvedFreelancers = useMemo(() => {
    return freelancers.filter((f) => f.verificationStatus === 'Approved');
  }, [freelancers]);

  const [activeCategory, setActiveCategory] = useState<string>(selectedCategoryId || 'All');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [sortBy, setSortBy] = useState<'relevance' | 'price-low' | 'price-high' | 'experience'>(
    'relevance'
  );
  const [compareList, setCompareList] = useState<FreelancerProfile[]>([]);
  const [showCompareModal, setShowCompareModal] = useState<boolean>(initialShowCompare);
  const [compareWarning, setCompareWarning] = useState<string | null>(null);

  const initialSelectedFreelancer = selectedProfessionalId
    ? approvedFreelancers.find((f) => f.id === selectedProfessionalId) || null
    : null;
  const [detailModalFreelancer, setDetailModalFreelancer] = useState<FreelancerProfile | null>(
    initialSelectedFreelancer
  );

  // Restricted direct URL access check (FS-AC-13)
  const isDirectUrlUnapproved = useMemo(() => {
    if (!selectedProfessionalId) return null;
    const exists = freelancers.find((f) => f.id === selectedProfessionalId);
    if (exists && exists.verificationStatus !== 'Approved') {
      return `This profile (${exists.name}) is currently ${exists.verificationStatus.toLowerCase()} and is not listed in the public marketplace until verification is complete.`;
    }
    if (!exists) {
      return `No verified professional matching ID "${selectedProfessionalId}" was found.`;
    }
    return null;
  }, [selectedProfessionalId, freelancers]);

  const [prevCatId, setPrevCatId] = useState(selectedCategoryId);
  if (prevCatId !== selectedCategoryId) {
    setPrevCatId(selectedCategoryId);
    setActiveCategory(selectedCategoryId || 'All');
  }

  const [prevSearchQuery, setPrevSearchQuery] = useState(initialSearchQuery);
  if (prevSearchQuery !== initialSearchQuery) {
    setPrevSearchQuery(initialSearchQuery);
    setSearchQuery(initialSearchQuery);
  }

  const [prevCompare, setPrevCompare] = useState(initialShowCompare);
  if (prevCompare !== initialShowCompare) {
    setPrevCompare(initialShowCompare);
    setShowCompareModal(Boolean(initialShowCompare));
  }

  const [prevProfId, setPrevProfId] = useState(selectedProfessionalId);
  if (prevProfId !== selectedProfessionalId) {
    setPrevProfId(selectedProfessionalId);
    if (selectedProfessionalId) {
      const match = approvedFreelancers.find((f) => f.id === selectedProfessionalId);
      setDetailModalFreelancer(match || null);
    } else {
      setDetailModalFreelancer(null);
    }
  }

  // Advanced Filters State
  const [showFiltersModal, setShowFiltersModal] = useState<boolean>(false);
  const [filterLocation, setFilterLocation] = useState<string>('All');
  const [filterMinRating, setFilterMinRating] = useState<number>(0);
  const [filterMaxPrice, setFilterMaxPrice] = useState<number>(100000);
  const [filterMinExp, setFilterMinExp] = useState<number>(0);
  const [filterAvailability, setFilterAvailability] = useState<string>('All');

  const activeAdvancedFilterCount =
    (filterLocation !== 'All' ? 1 : 0) +
    (filterMinRating > 0 ? 1 : 0) +
    (filterMaxPrice < 100000 ? 1 : 0) +
    (filterMinExp > 0 ? 1 : 0) +
    (filterAvailability !== 'All' ? 1 : 0);

  const resetAllFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setSortBy('relevance');
    setFilterLocation('All');
    setFilterMinRating(0);
    setFilterMaxPrice(100000);
    setFilterMinExp(0);
    setFilterAvailability('All');
  };

  const filteredAndSortedFreelancers = useMemo(() => {
    const list = approvedFreelancers.filter((f) => {
      if (activeCategory !== 'All') {
        const catObj = categories.find(
          (c) => c.id === activeCategory || c.slug === activeCategory
        );
        if (catObj && !f.categories.includes(catObj.name)) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = f.name.toLowerCase().includes(q);
        const matchHeadline = f.headline.toLowerCase().includes(q);
        const matchBio = f.bio.toLowerCase().includes(q);
        const matchSkills = f.skills.some((s) => s.toLowerCase().includes(q));
        if (!matchName && !matchHeadline && !matchBio && !matchSkills) return false;
      }

      if (
        filterLocation !== 'All' &&
        !f.location.toLowerCase().includes(filterLocation.toLowerCase())
      ) {
        return false;
      }

      if (filterMinRating > 0 && f.rating < filterMinRating) return false;
      if (f.startingPrice > filterMaxPrice) return false;
      if (filterMinExp > 0 && f.experienceYears < filterMinExp) return false;
      if (
        filterAvailability !== 'All' &&
        !f.availability.toLowerCase().includes(filterAvailability.toLowerCase())
      ) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-low') {
      sorted.sort((a, b) => a.startingPrice - b.startingPrice);
    } else if (sortBy === 'price-high') {
      sorted.sort((a, b) => b.startingPrice - a.startingPrice);
    } else if (sortBy === 'experience') {
      sorted.sort((a, b) => b.experienceYears - a.experienceYears);
    } else {
      sorted.sort((a, b) => b.rating - a.rating);
    }

    return sorted;
  }, [
    approvedFreelancers,
    activeCategory,
    categories,
    searchQuery,
    filterLocation,
    filterMinRating,
    filterMaxPrice,
    filterMinExp,
    filterAvailability,
    sortBy,
  ]);

  const toggleCompare = (freelancer: FreelancerProfile) => {
    setCompareWarning(null);
    const exists = compareList.some((item) => item.id === freelancer.id);
    if (exists) {
      setCompareList(compareList.filter((item) => item.id !== freelancer.id));
    } else {
      if (compareList.length >= 3) {
        setCompareWarning('You can compare up to 3 professionals side by side.');
        return;
      }
      setCompareList([...compareList, freelancer]);
    }
  };

  return (
    <div data-screen-id="MARKET-01" className="max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      {isDirectUrlUnapproved && (
        <div className="p-4 bg-status-warningtint border border-status-warning/25 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-bodytext">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-status-warning shrink-0" />
            <div>
              <p className="font-semibold text-status-warning">Profile unavailable</p>
              <p className="text-sectext mt-0.5">{isDirectUrlUnapproved}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-3.5 py-2 bg-surface border border-line rounded-lg font-semibold text-bodytext hover:bg-secbg text-xs shrink-0 self-start sm:self-center"
          >
            Browse verified profiles
          </button>
        </div>
      )}

      <PageHeader
        eyebrow="Verified talent"
        title="Find professionals for your business"
        subtitle="Browse freelancers whose identity and past work have been checked by our team."
        screenId="MARKET-01"
        actions={
          compareList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="px-4 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-subtle"
            >
              <span>Compare ({compareList.length}/3)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )
        }
      />

      {compareWarning && (
        <div className="p-3 bg-status-warningtint text-status-warning text-xs font-medium rounded-lg border border-status-warning/25 flex items-center justify-between">
          <span>{compareWarning}</span>
          <button
            type="button"
            onClick={() => setCompareWarning(null)}
            className="p-1 hover:bg-amber-100 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search, Category Strip & Filter Controls */}
      <section className="bg-surface rounded-xl border border-line p-4 sm:p-5 shadow-subtle space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            id="marketplace-search"
            type="search"
            placeholder="Search by name, service, or skill (e.g. website, branding, ads, SEO)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
          />
        </div>

        {/* Clean Category Quick Pills */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors ${
              activeCategory === 'All'
                ? 'bg-brand text-white'
                : 'bg-page text-sectext hover:text-bodytext border border-line'
            }`}
          >
            All services
          </button>
          {categories.map((c) => {
            const isSel = activeCategory === c.id || activeCategory === c.slug;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors ${
                  isSel
                    ? 'bg-brand text-white'
                    : 'bg-page text-sectext hover:text-bodytext border border-line'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        {/* Filter & Sort Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-page border border-line px-3 h-9 rounded-lg text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-sectext" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-bodytext font-medium focus:outline-none cursor-pointer"
              >
                <option value="relevance">Top rated</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
                <option value="experience">Most experience</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowFiltersModal(true)}
              className={`px-3 h-9 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors ${
                activeAdvancedFilterCount > 0
                  ? 'bg-status-infotint border-brand/30 text-brand'
                  : 'bg-page border-line text-sectext hover:text-bodytext hover:bg-secbg'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>More filters</span>
              {activeAdvancedFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-brand text-white text-[10px] flex items-center justify-center font-semibold tabular-nums">
                  {activeAdvancedFilterCount}
                </span>
              )}
            </button>

            {(activeAdvancedFilterCount > 0 || activeCategory !== 'All' || searchQuery) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs text-brand hover:underline font-medium ml-1"
              >
                Clear filters
              </button>
            )}
          </div>

          <span className="text-xs text-sectext tabular-nums">
            Showing <strong className="text-bodytext">{filteredAndSortedFreelancers.length}</strong>{' '}
            verified professionals
          </span>
        </div>
      </section>

      {/* Results Grid or Empty State */}
      {filteredAndSortedFreelancers.length === 0 ? (
        <EmptyState
          icon={<Filter className="w-5 h-5" />}
          title="No matching professionals found"
          description="Try clearing a filter or searching across all 12 service categories."
          action={
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
            >
              Reset all filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAndSortedFreelancers.map((f) => {
            const isSelectedForCompare = compareList.some((item) => item.id === f.id);

            return (
              <article
                key={f.id}
                className="bg-surface rounded-xl border border-line p-5 shadow-subtle hover:border-brand/40 hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={f.avatar}
                      alt={f.name}
                      className="w-12 h-12 rounded-full object-cover border border-line shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-bodytext truncate">{f.name}</h3>
                        <VerificationBadge verifiedBadges={f.verifiedBadges} />
                      </div>
                      <p className="text-xs font-medium text-brand truncate">{f.headline}</p>
                      <p className="text-xs text-sectext flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>
                          {f.location || 'Remote / Pan-India'} • {f.experienceYears} yrs exp
                        </span>
                      </p>
                    </div>
                  </div>

                  {f.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {f.categories.slice(0, 2).map((cat) => (
                        <span
                          key={cat}
                          className="text-[11px] font-medium bg-status-infotint text-brand px-2 py-0.5 rounded-md"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-sectext leading-relaxed line-clamp-2">
                    {f.bio || 'Verified specialist ready for business engagements.'}
                  </p>

                  {/* Top 3 Skills + Portfolio Count */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {f.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="text-[11px] bg-page text-sectext px-2 py-0.5 rounded border border-line"
                      >
                        {skill}
                      </span>
                    ))}
                    {f.skills.length > 3 && (
                      <span className="text-[11px] text-sectext px-1.5 py-0.5">
                        +{f.skills.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Availability + Proof Summary + Starting Rate */}
                  <div className="pt-3 border-t border-line flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {f.reviewCount > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-bodytext tabular-nums shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{f.rating}</span>
                          <span className="text-sectext font-normal">({f.reviewCount})</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-verify shrink-0">
                          <Briefcase className="w-3 h-3" />
                          <span>{f.portfolio.length} portfolio</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-status-success font-medium truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="truncate">{f.availability}</span>
                      </span>
                    </div>

                    <span className="font-semibold text-bodytext tabular-nums shrink-0">
                      From ₹{f.startingPrice.toLocaleString('en-IN')}
                      <span className="text-[11px] font-normal text-sectext"> / {f.pricingModel}</span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-sectext hover:text-bodytext cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isSelectedForCompare}
                      onChange={() => toggleCompare(f)}
                      className="rounded border-lineinput text-brand"
                    />
                    <span>Compare</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailModalFreelancer(f)}
                      className="px-3 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg transition-colors"
                    >
                      View profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onInitiateHiring(f)}
                      className="px-3.5 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg transition-colors"
                    >
                      Request quote
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Advanced Filters Modal */}
      {showFiltersModal && (
        <ModalShell
          title="Filter professionals"
          onClose={() => setShowFiltersModal(false)}
          maxWidth="md"
          footer={
            <>
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-medium text-sectext hover:text-bodytext inline-flex items-center gap-1 mr-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFiltersModal(false)}
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
              >
                Show {filteredAndSortedFreelancers.length} results
              </button>
            </>
          }
        >
          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">City / Location</label>
              <select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-sm"
              >
                <option value="All">Any location</option>
                {Array.from(
                  new Set([
                    ...approvedFreelancers.map((f) => f.location).filter(Boolean),
                    'Bengaluru',
                    'Mumbai',
                    'Delhi',
                    'Gurugram',
                  ])
                ).map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Minimum rating
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[0, 4.0, 4.5, 4.8].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setFilterMinRating(val)}
                    className={`h-9 rounded-lg border text-xs font-semibold tabular-nums ${
                      filterMinRating === val
                        ? 'bg-brand text-white border-brand'
                        : 'bg-page border-line text-sectext hover:text-bodytext'
                    }`}
                  >
                    {val === 0 ? 'Any' : `${val}+`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-bodytext">Maximum starting rate</label>
                <span className="text-xs font-semibold text-brand tabular-nums">
                  ₹{filterMaxPrice.toLocaleString('en-IN')}
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={2000}
                value={filterMaxPrice}
                onChange={(e) => setFilterMaxPrice(Number(e.target.value))}
                className="w-full accent-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Experience</label>
              <select
                value={filterMinExp}
                onChange={(e) => setFilterMinExp(Number(e.target.value))}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-sm"
              >
                <option value={0}>Any experience</option>
                <option value={5}>5+ years</option>
                <option value={7}>7+ years</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Availability</label>
              <select
                value={filterAvailability}
                onChange={(e) => setFilterAvailability(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-sm"
              >
                <option value="All">Any availability</option>
                <option value="now">Available now</option>
                <option value="1 week">Within 1 week</option>
              </select>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Professional Profile Modal (MARKET-03) */}
      {detailModalFreelancer && (
        <ModalShell
          title={detailModalFreelancer.name}
          subtitle={detailModalFreelancer.headline}
          onClose={() => setDetailModalFreelancer(null)}
          maxWidth="2xl"
          footer={
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-semibold text-bodytext tabular-nums">
                  Starting from ₹{detailModalFreelancer.startingPrice.toLocaleString('en-IN')} (
                  {detailModalFreelancer.pricingModel})
                </span>
                {onReportListing && (
                  <button
                    type="button"
                    onClick={async () => {
                      const reason = window.prompt(
                        `Why are you flagging ${detailModalFreelancer.name} for Admin moderation review?`
                      );
                      if (!reason || !reason.trim()) return;
                      try {
                        await onReportListing({
                          targetId: detailModalFreelancer.id,
                          targetLabel: detailModalFreelancer.name,
                          reason: reason.trim(),
                        });
                        window.alert('Listing flagged for Admin review.');
                      } catch (err) {
                        window.alert(
                          err instanceof Error ? err.message : 'Unable to submit moderation flag.'
                        );
                      }
                    }}
                    className="text-xs font-medium text-status-error hover:underline"
                  >
                    Report listing
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const pro = detailModalFreelancer;
                  setDetailModalFreelancer(null);
                  onInitiateHiring(pro);
                }}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
              >
                Send hiring request
              </button>
            </div>
          }
        >
          <div data-screen-id="MARKET-03" className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start gap-4 pb-4 border-b border-line">
              <img
                src={detailModalFreelancer.avatar}
                alt={detailModalFreelancer.name}
                className="w-20 h-20 rounded-full object-cover border border-line shrink-0"
              />
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <VerificationBadge
                    verifiedBadges={detailModalFreelancer.verifiedBadges}
                    showDetails={true}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-sectext">
                  <span>{detailModalFreelancer.location || 'Remote'}</span>
                  <span>• {detailModalFreelancer.experienceYears} years experience</span>
                  {detailModalFreelancer.reviewCount > 0 ? (
                    <span className="text-bodytext font-semibold tabular-nums">
                      ★ {detailModalFreelancer.rating} ({detailModalFreelancer.reviewCount} reviews)
                    </span>
                  ) : (
                    <span className="text-verify font-semibold">Verified specialist</span>
                  )}
                  <span className="text-status-success font-medium">
                    • {detailModalFreelancer.availability}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-sm font-semibold text-bodytext">About</h4>
              <p className="text-sm text-sectext leading-relaxed">{detailModalFreelancer.bio}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-bodytext">Services & skills</h4>
              <div className="flex flex-wrap gap-1.5">
                {detailModalFreelancer.skills.map((s) => (
                  <span
                    key={s}
                    className="text-xs bg-page text-bodytext px-2.5 py-1 rounded-md border border-line"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-bodytext flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-brand" />
                <span>Portfolio examples</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {detailModalFreelancer.portfolio.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-line overflow-hidden bg-page"
                  >
                    <div className="aspect-[4/3] w-full bg-secbg overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <strong className="text-xs font-semibold text-bodytext block">
                          {item.title}
                        </strong>
                        <span className="text-[11px] text-sectext">{item.category}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px]">
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand font-semibold hover:underline"
                          >
                            View link
                          </a>
                        )}
                        {item.downloadUrl && (
                          <a
                            href={item.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-verify font-semibold hover:underline"
                          >
                            File
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {detailModalFreelancer.certifications.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-sm font-semibold text-bodytext flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-verify" />
                  <span>Credentials</span>
                </h4>
                <div className="space-y-2">
                  {detailModalFreelancer.certifications.map((cert, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-page rounded-lg border border-line flex items-center justify-between text-xs"
                    >
                      <div>
                        <strong className="text-bodytext block">{cert.name}</strong>
                        <span className="text-sectext">
                          {cert.issuer} ({cert.year})
                        </span>
                      </div>
                      {cert.verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-verify bg-verify-tint px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="text-xs text-sectext bg-secbg px-2 py-0.5 rounded">
                          Self-reported
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ModalShell>
      )}

      {/* Side-by-Side Comparison Modal (MARKET-04) */}
      {showCompareModal && (
        <ModalShell
          title="Compare professionals"
          subtitle="Side-by-side comparison of experience, pricing, and skills"
          onClose={() => setShowCompareModal(false)}
          maxWidth="4xl"
        >
          <div data-screen-id="MARKET-04" className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[540px] border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-3 pr-4 text-sectext font-semibold w-36">Details</th>
                  {compareList.map((f) => (
                    <th key={f.id} className="py-3 px-4 align-top">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={f.avatar}
                          alt={f.name}
                          className="w-10 h-10 rounded-full object-cover border border-line"
                        />
                        <div>
                          <div className="text-sm font-semibold text-bodytext">{f.name}</div>
                          <div className="text-xs font-normal text-sectext">{f.headline}</div>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="py-3 pr-4 font-medium text-sectext">Starting rate</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="py-3 px-4 font-semibold text-bodytext tabular-nums">
                      ₹{f.startingPrice.toLocaleString('en-IN')} ({f.pricingModel})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-sectext">Experience</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="py-3 px-4 text-bodytext tabular-nums">
                      {f.experienceYears} years
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-sectext">Rating</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="py-3 px-4 text-bodytext tabular-nums">
                      ★ {f.rating} ({f.reviewCount} reviews)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-sectext">Availability</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="py-3 px-4 text-status-success font-medium">
                      {f.availability}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-sectext">Skills</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="py-3 px-4 text-bodytext">
                      {f.skills.slice(0, 4).join(', ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 pr-4" />
                  {compareList.map((f) => (
                    <td key={f.id} className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCompareList(compareList.filter((x) => x.id !== f.id))}
                          className="px-3 py-1.5 text-xs font-medium text-sectext hover:text-bodytext bg-page border border-line rounded-lg"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCompareModal(false);
                            onInitiateHiring(f);
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
                        >
                          Request quote
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
