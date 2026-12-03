import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  PanelLeftOpen,
  Building2,
  Send,
  Lightbulb,
  Megaphone,
  Calculator,
  TrendingUp,
  Briefcase,
  FileText,
  ArrowRight,
  X,
  Plus,
  AlertCircle,
  Loader2,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import type {
  AdvisorGuidanceResponse,
  AIRecommendation,
  BusinessProfile,
} from '../types';
import { ADVISOR_CATEGORIES, findCategoryById } from '../advisor/catalog';
import { processAdvisorUserInput } from '../advisor/engine';
import type {
  AdvisorActionItem,
  AdvisorCategoryId,
  AdvisorConversationSession,
  AdvisorMessage,
} from '../advisor/types';
import { AdvisorSidebar } from '../components/advisor/AdvisorSidebar';
import { AdvisorMessageBubble } from '../components/advisor/AdvisorMessageBubble';
import {
  AdvisorContextModal,
  AdvisorSuggestionsModal,
} from '../components/advisor/AdvisorContextModal';
import { LockedFeaturePanel } from '../components/LockedFeaturePanel';

interface Props {
  accountId?: string;
  profile: BusinessProfile;
  recommendations: AIRecommendation[];
  guidance?: AdvisorGuidanceResponse | null;
  activeSubView?: string;
  selectedRecommendationId?: string;
  onAcceptRecommendation: (rec: AIRecommendation) => void;
  onCreateGrowthAction?: (payload: {
    title: string;
    reason: string;
    priority: 'High' | 'Medium' | 'Low';
    serviceCategoryName?: string;
  }) => Promise<void>;
  onConsumeUsage?: () => Promise<{ aiUsageCount: number; aiUsageLimit: number }>;
  onFindProfessionals: (serviceCategoryId?: string) => void;
  onNavigate: (view: string, extra?: Record<string, unknown>) => void;
  onSaveProfile?: (profile: BusinessProfile) => void;
  aiUsageCount?: number;
  aiUsageLimit?: number;
}

const STORAGE_KEY_PREFIX = 'aizdigi_advisor_sessions_v1_';
const MAX_STORED_SESSIONS = 20;
const MAX_MESSAGES_PER_SESSION = 40;

function createBlankSession(): AdvisorConversationSession {
  const now = new Date().toISOString();
  return {
    id: `adv_chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'New Conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
    pendingFlow: null,
  };
}

function createUserMessage(
  content: string,
  categoryId?: AdvisorCategoryId
): { message: AdvisorMessage; now: string } {
  const now = new Date().toISOString();
  return {
    now,
    message: {
      id: `usr_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      content,
      timestamp: now,
      categoryId,
    },
  };
}

function resolveStorageKey(accountId?: string, profileId?: string): string | null {
  if (!accountId || accountId === 'guest') return null;
  return `${STORAGE_KEY_PREFIX}${accountId}_${profileId || 'default'}`;
}

function loadSessionsFromStorage(storageKey: string | null): AdvisorConversationSession[] {
  if (!storageKey || typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AdvisorConversationSession =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as AdvisorConversationSession).id === 'string' &&
              typeof (item as AdvisorConversationSession).title === 'string' &&
              Array.isArray((item as AdvisorConversationSession).messages)
          )
      )
      .slice(0, MAX_STORED_SESSIONS);
  } catch {
    return [];
  }
}

function initSessionState(storageKey: string | null): {
  sessions: AdvisorConversationSession[];
  activeId: string;
} {
  const stored = loadSessionsFromStorage(storageKey);
  if (stored.length > 0) {
    return { sessions: stored, activeId: stored[0].id };
  }
  const blank = createBlankSession();
  return { sessions: [blank], activeId: blank.id };
}

function renderCategoryIcon(categoryId: AdvisorCategoryId): React.ReactNode {
  switch (categoryId) {
    case 'business-ideas':
      return <Lightbulb className="w-4 h-4 text-ai" />;
    case 'marketing':
      return <Megaphone className="w-4 h-4 text-brand" />;
    case 'finance-pricing':
      return <Calculator className="w-4 h-4 text-status-success" />;
    case 'business-growth':
      return <TrendingUp className="w-4 h-4 text-brand" />;
    case 'freelancer-help':
      return <Briefcase className="w-4 h-4 text-verify" />;
    case 'business-plans':
      return <FileText className="w-4 h-4 text-ai" />;
  }
}

export const AdvisorView: React.FC<Props> = ({
  accountId,
  profile,
  recommendations,
  guidance,
  activeSubView,
  selectedRecommendationId,
  onAcceptRecommendation,
  onCreateGrowthAction,
  onConsumeUsage,
  onFindProfessionals,
  onNavigate,
  onSaveProfile,
  aiUsageCount = 0,
  aiUsageLimit = 10,
}) => {
  const storageKey = resolveStorageKey(accountId, profile.id);

  const [sessionState, setSessionState] = useState<{
    sessions: AdvisorConversationSession[];
    activeId: string;
  }>(() => initSessionState(storageKey));
  const sessions = sessionState.sessions;
  const activeSessionId = sessionState.activeId;

  const [prevStorageKey, setPrevStorageKey] = useState(storageKey);
  if (prevStorageKey !== storageKey) {
    setPrevStorageKey(storageKey);
    setSessionState(initSessionState(storageKey));
  }

  useEffect(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      const nonEmpty = sessions
        .filter((s) => s.messages.length > 0)
        .slice(0, MAX_STORED_SESSIONS)
        .map((s) => ({
          ...s,
          messages: s.messages.slice(-MAX_MESSAGES_PER_SESSION),
        }));
      if (nonEmpty.length === 0) {
        window.sessionStorage.removeItem(storageKey);
      } else {
        window.sessionStorage.setItem(storageKey, JSON.stringify(nonEmpty));
      }
    } catch {
      // Ignore storage quota errors safely
    }
  }, [sessions, storageKey]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<AdvisorCategoryId | null>(null);
  const [composerText, setComposerText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [composerError, setComposerError] = useState('');
  const [showContextModal, setShowContextModal] = useState(
    activeSubView === 'advisor-context'
  );
  const [showSuggestionsModal, setShowSuggestionsModal] = useState(
    activeSubView === 'advisor-recommendations' ||
      activeSubView === 'advisor-recommendation-detail' ||
      Boolean(selectedRecommendationId)
  );

  const [prevSubView, setPrevSubView] = useState(activeSubView);
  if (prevSubView !== activeSubView) {
    setPrevSubView(activeSubView);
    if (activeSubView === 'advisor-context') {
      setShowContextModal(true);
    } else if (
      activeSubView === 'advisor-recommendations' ||
      activeSubView === 'advisor-recommendation-detail'
    ) {
      setShowSuggestionsModal(true);
    } else if (activeSubView === 'advisor-history') {
      setIsSidebarCollapsed(false);
    }
  }

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const categoryPanelRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const sendingLockRef = useRef(false);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const effectiveRecommendations = guidance?.recommendations?.length
    ? guidance.recommendations
    : recommendations;
  const newRecommendationsCount = effectiveRecommendations.filter(
    (r) => r.status === 'New'
  ).length;

  const isAtFreeLimit = aiUsageCount >= aiUsageLimit;
  const hasMessages = Boolean(activeSession && activeSession.messages.length > 0);
  const selectedCategory = selectedCategoryId ? findCategoryById(selectedCategoryId) : null;

  const visibleSidebarSessions = useMemo(
    () => sessions.filter((s) => s.messages.length > 0 || s.id === activeSession?.id),
    [sessions, activeSession?.id]
  );

  useEffect(() => {
    if (hasMessages && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [activeSession?.messages.length, hasMessages]);

  useEffect(() => {
    if (selectedCategoryId && categoryPanelRef.current && chatScrollRef.current) {
      const container = chatScrollRef.current;
      const panel = categoryPanelRef.current;
      const targetBottom = panel.offsetTop + panel.offsetHeight + 16;
      if (targetBottom > container.scrollTop + container.clientHeight) {
        container.scrollTo({
          top: Math.max(0, targetBottom - container.clientHeight),
          behavior: 'smooth',
        });
      }
    }
  }, [selectedCategoryId]);

  const resizeComposer = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 152)}px`;
  };

  const handleNewChat = () => {
    setComposerError('');
    setSelectedCategoryId(null);
    setComposerText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    if (activeSession && activeSession.messages.length === 0) {
      textareaRef.current?.focus();
      return;
    }
    const fresh = createBlankSession();
    setSessionState((prev) => ({
      sessions: [fresh, ...prev.sessions].slice(0, MAX_STORED_SESSIONS),
      activeId: fresh.id,
    }));
    textareaRef.current?.focus();
  };

  const handleSelectSession = (sessionId: string) => {
    setComposerError('');
    setSelectedCategoryId(null);
    setSessionState((prev) => ({ ...prev, activeId: sessionId }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessionState((prev) => {
      const remaining = prev.sessions.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createBlankSession();
        return { sessions: [fresh], activeId: fresh.id };
      }
      const nextActiveId =
        sessionId === activeSession?.id ? remaining[0].id : prev.activeId;
      return { sessions: remaining, activeId: nextActiveId };
    });
  };

  const handleClearPendingFlow = () => {
    if (!activeSession?.pendingFlow) return;
    setSessionState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === activeSession.id ? { ...s, pendingFlow: null } : s
      ),
    }));
  };

  const sendMessage = async (rawText: string, explicitTopicId?: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending || sendingLockRef.current) return;

    setComposerError('');

    if (isAtFreeLimit) {
      setComposerError(
        `Monthly allowance reached (${aiUsageCount}/${aiUsageLimit}). Upgrade your plan to continue.`
      );
      return;
    }

    sendingLockRef.current = true;
    setIsSending(true);

    const currentSession = activeSession || createBlankSession();
    const result = processAdvisorUserInput({
      userText: trimmed,
      profile,
      pendingFlow: currentSession.pendingFlow || null,
      explicitTopicId,
    });

    try {
      if (result.shouldConsumeUsage && onConsumeUsage) {
        await onConsumeUsage();
      }

      const { message: userMessage, now } = createUserMessage(
        trimmed,
        result.assistantMessage.categoryId
      );
      const updatedTitle =
        currentSession.messages.length === 0
          ? trimmed.length > 44
            ? `${trimmed.slice(0, 42)}…`
            : trimmed
          : currentSession.title;

      setSessionState((prev) => {
        const exists = prev.sessions.some((s) => s.id === currentSession.id);
        const nextList = exists ? prev.sessions : [currentSession, ...prev.sessions];
        return {
          sessions: nextList.map((s) =>
            s.id === currentSession.id
              ? {
                  ...s,
                  title: updatedTitle,
                  categoryId: result.assistantMessage.categoryId || s.categoryId,
                  updatedAt: now,
                  pendingFlow: result.nextPendingFlow,
                  messages: [...s.messages, userMessage, result.assistantMessage].slice(
                    -MAX_MESSAGES_PER_SESSION
                  ),
                }
              : s
          ),
          activeId: currentSession.id,
        };
      });

      setComposerText('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      setSelectedCategoryId(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete this request right now. Please try again.';
      setComposerError(msg);
    } finally {
      sendingLockRef.current = false;
      setIsSending(false);
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(composerText);
    }
  };

  const handleSaveActionToGrowthPlan = async (action: AdvisorActionItem) => {
    if (onCreateGrowthAction) {
      await onCreateGrowthAction({
        title: action.growthTitle || action.label,
        reason: action.growthReason || 'Added from AIZDIGI AI Advisor conversation.',
        priority: action.growthPriority || 'Medium',
        serviceCategoryName: action.serviceCategoryName,
      });
      return;
    }
    if (effectiveRecommendations[0]) {
      onAcceptRecommendation(effectiveRecommendations[0]);
    }
  };

  const latestAssistantId = useMemo(() => {
    const msgs = activeSession?.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'assistant') return msgs[i].id;
    }
    return null;
  }, [activeSession?.messages]);

  return (
    <div
      data-screen-id="AI-01"
      className="flex-1 min-h-0 h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-4rem)] bg-page flex overflow-hidden"
    >
      {/* A. Compact Collapsible Left Sidebar */}
      <AdvisorSidebar
        sessions={visibleSidebarSessions}
        activeSessionId={activeSession?.id || ''}
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        aiUsageCount={aiUsageCount}
        aiUsageLimit={aiUsageLimit}
        onToggleCollapse={() => setIsSidebarCollapsed(true)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onNavigate={onNavigate}
      />

      {/* B. Main Chat Conversation Workspace */}
      <div className="flex-1 min-w-0 flex flex-col bg-surface">
        {/* Refined Header Identity & Context Bar */}
        <header className="px-3.5 sm:px-6 min-h-[60px] py-2 border-b border-line flex items-center justify-between gap-2 sm:gap-3 shrink-0 bg-surface">
          <div className="flex items-center gap-2.5 min-w-0">
            {isSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand Advisor sidebar"
                className="hidden lg:inline-flex w-8 h-8 rounded-lg border border-line text-sectext hover:text-bodytext hover:bg-secbg items-center justify-center shrink-0 transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open conversation history"
              className="lg:hidden w-8 h-8 rounded-lg border border-line text-sectext hover:text-bodytext hover:bg-secbg inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>

            <div className="w-8 h-8 rounded-xl bg-brand-dark text-white flex items-center justify-center shrink-0 shadow-subtle">
              <Sparkles className="w-4 h-4 text-indigo-200" />
            </div>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-[15px] font-semibold text-bodytext truncate leading-tight">
                AIZDIGI AI Advisor
              </h1>
              <p className="hidden sm:block text-[11px] text-sectext truncate">
                Guided business strategy, financial calculators &amp; planning
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Refined Business Profile Context Pill */}
            <button
              type="button"
              onClick={() => setShowContextModal(true)}
              className="h-8 px-2.5 sm:px-3 rounded-full bg-page hover:bg-secbg border border-line text-xs font-medium text-bodytext inline-flex items-center gap-1.5 transition-colors max-w-[175px] sm:max-w-[260px]"
              title="Inspect or quick-edit saved business profile context"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-verify shrink-0" />
              <Building2 className="w-3.5 h-3.5 text-brand shrink-0 hidden sm:inline" />
              <span className="truncate">
                {profile.name ? `Profile: ${profile.name}` : 'Using your business profile'}
              </span>
              <ChevronDown className="w-3 h-3 text-sectext shrink-0" />
            </button>

            {effectiveRecommendations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSuggestionsModal(true)}
                className="hidden md:inline-flex h-8 px-2.5 rounded-full bg-ai-tint hover:bg-ai/15 border border-ai/20 text-xs font-semibold text-ai items-center gap-1.5 transition-colors tabular-nums"
              >
                <span>Suggestions</span>
                {newRecommendationsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-ai text-white text-[10px] leading-none">
                    {newRecommendationsCount}
                  </span>
                )}
              </button>
            )}

            <span className="hidden xl:inline-flex h-8 px-2.5 rounded-full bg-page border border-line text-[11px] font-medium text-sectext items-center tabular-nums">
              {aiUsageCount}/{aiUsageLimit} used
            </span>

            {hasMessages && (
              <button
                type="button"
                onClick={handleNewChat}
                className="sm:hidden h-8 px-2.5 rounded-lg bg-brand-dark text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Conversation / Welcome Area */}
        <div ref={chatScrollRef} className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-6">
          {!hasMessages ? (
            /* Refined Executive Welcome Experience */
            <div className="max-w-3xl mx-auto py-6 sm:py-10 space-y-7">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-dark text-white flex items-center justify-center mx-auto shadow-card">
                  <Sparkles className="w-5 h-5 text-indigo-200" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-[28px] font-semibold text-bodytext tracking-tight leading-snug">
                    {profile.name
                      ? `How can I help ${profile.name} today?`
                      : 'How can I help your business today?'}
                  </h2>
                  <p className="text-xs sm:text-sm text-sectext max-w-xl mx-auto leading-relaxed">
                    Choose a topic below to explore tailored questions, run instant INR profit and pricing calculations, or draft a structured plan.
                  </p>
                </div>

                {/* Subtle Profile Context Summary Strip */}
                {(profile.industry || profile.monthlyBudget || profile.stage) && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px] text-sectext">
                    {profile.stage && (
                      <span className="px-2.5 py-0.5 rounded-full bg-page border border-line font-medium">
                        {profile.stage}
                      </span>
                    )}
                    {profile.industry && (
                      <span className="px-2.5 py-0.5 rounded-full bg-page border border-line font-medium">
                        {profile.industry}
                      </span>
                    )}
                    {profile.monthlyBudget && (
                      <span className="px-2.5 py-0.5 rounded-full bg-page border border-line font-medium tabular-nums">
                        Budget: {profile.monthlyBudget}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Six Topic Category Shortcuts */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {ADVISOR_CATEGORIES.map((category) => {
                    const isSelected = selectedCategoryId === category.id;
                    const dimmed = selectedCategoryId !== null && !isSelected;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryId((prev) =>
                            prev === category.id ? null : category.id
                          )
                        }
                        className={`text-left p-4 rounded-xl border transition-all duration-150 group flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-status-infotint/50 border-brand ring-1 ring-brand/30 shadow-card'
                            : dimmed
                              ? 'bg-surface border-line/80 opacity-85 hover:opacity-100 hover:border-brand/40 shadow-subtle'
                              : 'bg-surface border-line hover:border-brand/45 hover:shadow-card shadow-subtle'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="w-9 h-9 rounded-xl bg-page border border-line flex items-center justify-center shrink-0">
                              {renderCategoryIcon(category.id)}
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-sectext">
                              {category.accentLabel}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-bodytext group-hover:text-brand transition-colors">
                              {category.title}
                            </h3>
                            <p className="text-xs text-sectext mt-0.5 leading-relaxed">
                              {category.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-medium text-sectext pt-1 border-t border-line/60">
                          <span>{category.questions.length} guided questions</span>
                          <ChevronRight
                            className={`w-3.5 h-3.5 transition-transform ${
                              isSelected
                                ? 'rotate-90 text-brand'
                                : 'text-sectext/60 group-hover:text-brand group-hover:translate-x-0.5'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Category Questions Panel */}
                {selectedCategory && (
                  <div
                    ref={categoryPanelRef}
                    className="rounded-2xl border border-brand/25 bg-page/90 p-4 sm:p-5 space-y-3.5 shadow-subtle"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-surface border border-line flex items-center justify-center shrink-0">
                          {renderCategoryIcon(selectedCategory.id)}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-xs font-semibold text-bodytext truncate">
                            {selectedCategory.title}
                          </h3>
                          <p className="text-[11px] text-sectext truncate">
                            Select a prompt below to begin
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryId(null)}
                        aria-label="Close topic suggestions"
                        className="w-7 h-7 rounded-lg text-sectext hover:text-bodytext hover:bg-surface inline-flex items-center justify-center transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedCategory.questions.map((question) => (
                        <button
                          key={question.id}
                          type="button"
                          disabled={isSending || isAtFreeLimit}
                          onClick={() => void sendMessage(question.text, question.id)}
                          className="min-h-[42px] text-left px-3.5 py-2.5 rounded-xl bg-surface hover:bg-status-infotint/50 border border-line hover:border-brand/45 text-xs font-medium text-bodytext hover:text-brand flex items-center justify-between gap-2.5 transition-all shadow-subtle disabled:opacity-50"
                        >
                          <span className="leading-snug">{question.text}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-65" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Active Conversation Thread */
            <div className="max-w-3xl mx-auto py-6 space-y-6">
              {activeSession.messages.map((msg) => (
                <AdvisorMessageBubble
                  key={msg.id}
                  message={msg}
                  isLatestAssistant={msg.id === latestAssistantId}
                  onSelectFollowUp={(q) => void sendMessage(q)}
                  onSaveToGrowthPlan={handleSaveActionToGrowthPlan}
                  onFindProfessionals={(catId) => onFindProfessionals(catId)}
                  onNavigate={(view) => onNavigate(view)}
                />
              ))}

              {isSending && (
                <div className="flex items-center gap-2.5 text-xs text-sectext pl-11">
                  <Loader2 className="w-4 h-4 animate-spin text-brand" />
                  <span>Preparing structured guidance...</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Elevated Composer Dock */}
        <div className="px-3.5 sm:px-6 py-3 sm:py-3.5 border-t border-line bg-page/60 shrink-0">
          <div className="max-w-3xl mx-auto space-y-2">
            {composerError && (
              <div className="px-3.5 py-2 rounded-xl bg-status-errortint border border-status-error/25 text-xs text-status-error flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="break-words">{composerError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setComposerError('')}
                  aria-label="Dismiss error"
                  className="p-1 hover:opacity-75 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {activeSession?.pendingFlow && !isAtFreeLimit && (
              <div className="px-3 py-1.5 rounded-lg bg-status-infotint/70 border border-brand/20 text-[11px] text-bodytext flex items-center justify-between gap-2">
                <span className="truncate">
                  <strong className="font-semibold text-brand">Follow-up input:</strong>{' '}
                  {activeSession.pendingFlow.promptHint}
                </span>
                <button
                  type="button"
                  onClick={handleClearPendingFlow}
                  className="font-semibold text-brand hover:underline shrink-0"
                >
                  Cancel
                </button>
              </div>
            )}

            {isAtFreeLimit ? (
              <LockedFeaturePanel
                compact={true}
                featureName={`Monthly AI Advisor allowance reached (${aiUsageCount}/${aiUsageLimit})`}
                requiredPlan="Growth Pro"
                onViewPlans={() => onNavigate('plans')}
              />
            ) : (
              <div className="rounded-2xl border border-line bg-surface shadow-card focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10 transition-all px-3 py-2 flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={composerText}
                  disabled={isSending}
                  onChange={(e) => {
                    setComposerText(e.target.value);
                    resizeComposer(e.target);
                  }}
                  onKeyDown={handleComposerKeyDown}
                  placeholder={
                    activeSession?.pendingFlow
                      ? `${activeSession.pendingFlow.promptHint}...`
                      : 'Ask a business question, request a plan, or enter numbers to calculate...'
                  }
                  className="flex-1 min-w-0 max-h-[152px] overflow-y-auto resize-none bg-transparent px-1.5 py-1.5 text-sm text-bodytext placeholder:text-sectext/70 focus:outline-none disabled:opacity-60 leading-relaxed"
                />
                <button
                  type="button"
                  disabled={!composerText.trim() || isSending}
                  onClick={() => void sendMessage(composerText)}
                  aria-label="Send message"
                  className="h-9 px-3.5 rounded-xl bg-brand-dark hover:bg-slate-900 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  {isSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{isSending ? 'Sending' : 'Send'}</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-sectext px-1">
              <span>
                Enter to send • Shift+Enter for new line
              </span>
              <span className="tabular-nums">
                {aiUsageCount} of {aiUsageLimit} monthly prompts used
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Business Context Inspection & Quick-Edit Modal */}
      {showContextModal && (
        <AdvisorContextModal
          profile={profile}
          onClose={() => setShowContextModal(false)}
          onSaveProfile={onSaveProfile}
          onOpenOnboarding={() => onNavigate('onboarding')}
        />
      )}

      {/* Profile-Derived Recommendations Modal */}
      {showSuggestionsModal && (
        <AdvisorSuggestionsModal
          recommendations={effectiveRecommendations}
          onAcceptRecommendation={onAcceptRecommendation}
          onFindProfessionals={onFindProfessionals}
          onClose={() => setShowSuggestionsModal(false)}
          onNavigateGrowthPlan={() => onNavigate('growth-plan')}
        />
      )}
    </div>
  );
};
