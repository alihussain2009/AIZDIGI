import React, { useState } from 'react';
import { ShieldCheck, Info, CheckCircle2 } from 'lucide-react';

interface Props {
  verifiedBadges?: {
    identity: boolean;
    workSamples: boolean;
    certifications: boolean;
  };
  showDetails?: boolean;
}

export const VerificationBadge: React.FC<Props> = ({ verifiedBadges, showDetails = false }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setShowTooltip((prev) => !prev)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onBlur={() => setShowTooltip(false)}
        aria-expanded={showTooltip}
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-verify-tint text-verify border border-verify/25 cursor-pointer transition-colors hover:bg-verify/15 focus:outline-none"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-verify shrink-0" />
        <span>Verified</span>
        {showDetails && <Info className="w-3 h-3 text-verify/70" />}
      </button>

      {showDetails && verifiedBadges && (
        <div className="hidden sm:inline-flex items-center gap-1.5 text-xs text-sectext">
          {verifiedBadges.identity && (
            <span className="inline-flex items-center gap-1 text-verify bg-verify-tint px-2 py-0.5 rounded-md border border-verify/20 font-medium">
              <CheckCircle2 className="w-3 h-3" /> ID checked
            </span>
          )}
          {verifiedBadges.workSamples && (
            <span className="inline-flex items-center gap-1 text-verify bg-verify-tint px-2 py-0.5 rounded-md border border-verify/20 font-medium">
              <CheckCircle2 className="w-3 h-3" /> Work samples
            </span>
          )}
          {verifiedBadges.certifications && (
            <span className="inline-flex items-center gap-1 text-verify bg-verify-tint px-2 py-0.5 rounded-md border border-verify/20 font-medium">
              <CheckCircle2 className="w-3 h-3" /> Credentials
            </span>
          )}
        </div>
      )}

      {showTooltip && (
        <div className="absolute bottom-full left-0 mb-2 w-64 p-3.5 bg-brand-dark text-white text-xs rounded-lg shadow-elevated z-50">
          <p className="font-semibold mb-2 text-white flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
            Verification summary
          </p>
          <ul className="space-y-1.5 text-white/80">
            <li className="flex items-center gap-2">
              <span className={verifiedBadges?.identity ? 'text-emerald-400 font-bold' : 'text-white/40'}>
                {verifiedBadges?.identity ? '✓' : '—'}
              </span>
              <span>Identity checked</span>
            </li>
            <li className="flex items-center gap-2">
              <span className={verifiedBadges?.workSamples ? 'text-emerald-400 font-bold' : 'text-white/40'}>
                {verifiedBadges?.workSamples ? '✓' : '—'}
              </span>
              <span>Work samples reviewed</span>
            </li>
            <li className="flex items-center gap-2">
              <span className={verifiedBadges?.certifications ? 'text-emerald-400 font-bold' : 'text-white/40'}>
                {verifiedBadges?.certifications ? '✓' : '—'}
              </span>
              <span>Credentials checked</span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
};
