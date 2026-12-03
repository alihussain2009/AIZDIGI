import React, { useState } from 'react';
import {
  MessageSquare,
  FileText,
  Search,
  ChevronRight,
  Plus,
  Send,
  LifeBuoy,
} from 'lucide-react';
import type { SupportTicket, UserAccount, UserRole } from '../types';
import { PageHeader, StatusBadge, EmptyState, ModalShell } from '../components/ui';

interface Props {
  currentRole?: UserRole;
  currentAccount?: UserAccount;
  tickets?: SupportTicket[];
  onCreateTicket?: (payload: {
    subject: string;
    category: string;
    message: string;
  }) => Promise<void>;
  onReplyTicket?: (ticketId: string, body: string) => Promise<void>;
  onNavigate?: (view: string) => void;
}

export const HelpSupportView: React.FC<Props> = ({
  currentRole = 'business',
  currentAccount,
  tickets: propTickets,
  onCreateTicket,
  onReplyTicket,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'hub' | 'tickets'>('hub');
  const [searchQuery, setSearchQuery] = useState('');
  const [localTickets, setLocalTickets] = useState<SupportTicket[]>(propTickets ?? []);
  const tickets = propTickets ?? localTickets;
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const activeTicket = tickets.find((t) => t.id === activeTicketId) ?? null;
  const [replyText, setReplyText] = useState('');

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Projects & Milestones');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketError, setTicketError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const faqs = [
    {
      q: 'How do hiring agreements work before a project starts?',
      a: 'A project starts only after both you and the freelancer accept the exact same proposal terms. If either side suggests a change, a new version is shared for both to review.',
      category: 'Hiring',
    },
    {
      q: 'What if a file needs changes before I approve it?',
      a: 'Open your project, click Request changes on the current step, and write clear notes about what should be adjusted. The freelancer is notified right away.',
      category: 'Projects',
    },
    {
      q: 'How does the AI Advisor know about my business?',
      a: 'It reads your saved business summary — your stage, goals, budget, and main challenges — so suggestions stay relevant to your situation.',
      category: 'AI Advisor',
    },
    {
      q: 'Are freelancers in the marketplace verified?',
      a: 'Yes. Freelancers only appear in search results after our team checks their identity and portfolio work samples.',
      category: 'Marketplace',
    },
  ];

  const filteredFaqs = searchQuery.trim()
    ? faqs.filter(
        (f) =>
          f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
          f.a.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : faqs;

  const senderName = currentAccount?.name || 'Workspace Member';

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    setTicketError('');
    setIsSubmitting(true);
    try {
      if (onCreateTicket) {
        await onCreateTicket({
          subject: ticketSubject.trim(),
          category: ticketCategory,
          message: ticketMessage.trim(),
        });
      } else {
        const newTicket: SupportTicket = {
          id: `tkt_${Date.now()}`,
          subject: ticketSubject.trim(),
          userEmail: currentAccount?.email || '',
          userName: senderName,
          role: currentRole,
          category: ticketCategory,
          status: 'Open',
          priority: 'Medium',
          createdAt: 'Just now',
          messages: [
            {
              sender: senderName,
              text: ticketMessage.trim(),
              time: 'Just now',
            },
          ],
        };
        setLocalTickets([newTicket, ...localTickets]);
      }
      setShowCreateModal(false);
      setTicketSubject('');
      setTicketMessage('');
      setActiveTab('tickets');
    } catch (err) {
      setTicketError(err instanceof Error ? err.message : 'Unable to send support request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeTicket) return;
    setTicketError('');
    setIsSubmitting(true);
    try {
      if (onReplyTicket) {
        await onReplyTicket(activeTicket.id, replyText.trim());
      } else {
        const updated: SupportTicket = {
          ...activeTicket,
          messages: [
            ...activeTicket.messages,
            {
              sender: senderName,
              text: replyText.trim(),
              time: 'Just now',
            },
          ],
        };
        setLocalTickets(localTickets.map((t) => (t.id === activeTicket.id ? updated : t)));
      }
      setReplyText('');
    } catch (err) {
      setTicketError(err instanceof Error ? err.message : 'Unable to send reply.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div data-screen-id="SUP-01" className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Support"
        title="Help & Support"
        subtitle="Find answers to common questions or send a support request to our team."
        screenId="SUP-01"
        actions={
          <>
            {onNavigate && currentRole === 'business' && (
              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs text-ai font-semibold px-3 h-9 rounded-lg bg-ai-tint"
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                <span>Ask AI Advisor</span>
              </button>
            )}
            <div className="bg-surface p-1 rounded-lg flex items-center border border-line text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('hub');
                  setActiveTicketId(null);
                }}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  activeTab === 'hub'
                    ? 'bg-status-infotint text-brand font-semibold'
                    : 'text-sectext hover:text-bodytext'
                }`}
              >
                Help articles
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tickets')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  activeTab === 'tickets'
                    ? 'bg-status-infotint text-brand font-semibold'
                    : 'text-sectext hover:text-bodytext'
                }`}
              >
                My requests ({tickets.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Contact support</span>
            </button>
          </>
        }
      />

      {activeTab === 'hub' && (
        <div className="space-y-6">
          <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-3">
            <h2 className="text-base font-semibold text-bodytext">Search help topics</h2>
            <div className="relative max-w-xl">
              <Search className="w-4 h-4 text-sectext absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="Search by topic (e.g. hiring, files, verification)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-4 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              />
            </div>
          </section>

          <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-4">
            <h3 className="text-sm font-semibold text-bodytext flex items-center gap-2 border-b border-line pb-3">
              <FileText className="w-4 h-4 text-brand" />
              <span>Common questions</span>
            </h3>

            {filteredFaqs.length === 0 ? (
              <p className="text-sm text-sectext py-4">
                No matching help articles found. Try contacting support directly.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {filteredFaqs.map((faq, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-sm font-semibold text-bodytext">{faq.q}</strong>
                      <span className="text-xs text-brand bg-status-infotint px-2.5 py-0.5 rounded-full font-medium shrink-0">
                        {faq.category}
                      </span>
                    </div>
                    <p className="text-sm text-sectext leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-5">
          {activeTicket ? (
            <div className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveTicketId(null)}
                    className="text-xs text-brand font-semibold hover:underline mb-1 block"
                  >
                    ← Back to all requests
                  </button>
                  <h2 className="text-lg font-semibold text-bodytext">{activeTicket.subject}</h2>
                  <span className="text-xs text-sectext">
                    {activeTicket.category} • Sent {activeTicket.createdAt}
                  </span>
                </div>
                <StatusBadge
                  label={activeTicket.status}
                  tone={activeTicket.status === 'Resolved' ? 'success' : 'info'}
                />
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto">
                {activeTicket.messages.map((m, idx) => (
                  <div key={idx} className="p-3.5 bg-page rounded-lg border border-line text-sm space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-bodytext">
                      <span>{m.sender}</span>
                      <span className="text-sectext font-normal">{m.time}</span>
                    </div>
                    <p className="text-sectext leading-relaxed">{m.text}</p>
                  </div>
                ))}
              </div>

              {activeTicket.status !== 'Resolved' && (
                <form
                  onSubmit={handleSendReply}
                  className="pt-3 border-t border-line space-y-2"
                >
                  {ticketError && (
                    <p className="text-xs text-status-error">{ticketError}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="flex-1 h-10 px-3.5 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
                    />
                    <button
                      type="submit"
                      disabled={!replyText.trim() || isSubmitting}
                      className="px-4 h-10 bg-brand text-white rounded-lg text-xs font-semibold hover:bg-brand-hover disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Sending...' : 'Send'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="w-5 h-5" />}
              title="No support requests yet"
              description="If you need assistance with a project or account, create a request and our team will help."
            />
          ) : (
            <div className="bg-surface rounded-xl border border-line divide-y divide-line overflow-hidden shadow-subtle">
              {tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTicketId(t.id)}
                  className="w-full text-left p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-page transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm font-semibold text-bodytext">{t.subject}</strong>
                      <span className="text-xs text-sectext bg-page px-2 py-0.5 rounded border border-line">
                        {t.category}
                      </span>
                    </div>
                    <p className="text-xs text-sectext truncate mt-0.5">{t.messages[0]?.text}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge
                      label={t.status}
                      tone={t.status === 'Resolved' ? 'success' : 'info'}
                    />
                    <ChevronRight className="w-4 h-4 text-sectext" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {showCreateModal && (
        <ModalShell
          title="Contact support"
          subtitle="Tell us what you need help with"
          onClose={() => setShowCreateModal(false)}
          maxWidth="md"
        >
          <form onSubmit={handleCreateTicket} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Subject <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="e.g. Question about milestone files"
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Topic</label>
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                <option value="Projects & Milestones">Projects & files</option>
                <option value="Hiring & Terms">Hiring & terms</option>
                <option value="AI Advisor & Growth Plan">AI Advisor & Growth Plan</option>
                <option value="Plans & Billing">Plans & billing</option>
                <option value="Account & Access">Account & security</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                How can we help? <span className="text-status-error">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Describe what happened..."
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            {ticketError && (
              <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25">
                {ticketError}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
              >
                {isSubmitting ? 'Sending...' : 'Send request'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
