import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Sparkles,
  ShieldCheck,
  Minus,
  X,
} from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  screenId?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  screenId,
  actions,
}) => {
  return (
    <div
      data-screen-id={screenId}
      className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line"
    >
      <div className="space-y-1 min-w-0">
        {eyebrow && (
          <p className="text-xs font-medium text-sectext">{eyebrow}</p>
        )}
        <h1 className="text-2xl sm:text-[1.75rem] font-semibold text-bodytext tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-sectext max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};

export type StatusTone =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'neutral'
  | 'ai'
  | 'verify';

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  size = 'sm',
}) => {
  const styles: Record<StatusTone, string> = {
    info: 'bg-status-infotint text-brand border-brand/20',
    success: 'bg-status-successtint text-status-success border-status-success/20',
    warning: 'bg-status-warningtint text-status-warning border-status-warning/20',
    error: 'bg-status-errortint text-status-error border-status-error/20',
    neutral: 'bg-secbg text-sectext border-line',
    ai: 'bg-ai-tint text-ai border-ai/20',
    verify: 'bg-verify-tint text-verify border-verify/20',
  };

  const renderIcon = () => {
    const cls = size === 'sm' ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0';
    switch (tone) {
      case 'success':
        return <CheckCircle2 className={cls} />;
      case 'warning':
        return <AlertTriangle className={cls} />;
      case 'error':
        return <XCircle className={cls} />;
      case 'ai':
        return <Sparkles className={cls} />;
      case 'verify':
        return <ShieldCheck className={cls} />;
      case 'info':
        return <Clock className={cls} />;
      default:
        return <Minus className={cls} />;
    }
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${styles[tone]}`}
    >
      {renderIcon()}
      <span>{label}</span>
    </span>
  );
};

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="bg-surface rounded-xl border border-line px-6 py-12 text-center space-y-3 shadow-subtle">
      <div className="w-11 h-11 rounded-xl bg-secbg text-sectext flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-base font-semibold text-bodytext">{title}</h3>
        <p className="text-sm text-sectext leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
};

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  maxWidth = 'lg',
  children,
  footer,
}) => {
  const widthMap = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '4xl': 'max-w-4xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`bg-surface w-full ${widthMap[maxWidth]} rounded-t-2xl sm:rounded-xl border border-line shadow-elevated max-h-[92vh] flex flex-col overflow-hidden animate-modal-panel`}
      >
        <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-bodytext leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-sectext mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-line bg-page flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
