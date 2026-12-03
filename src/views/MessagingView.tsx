import React, { useState } from 'react';
import {
  Send,
  Paperclip,
  CheckCheck,
  ExternalLink,
  FileText,
  X,
  Search,
  ArrowLeft,
} from 'lucide-react';
import type { ConversationSummary, Message, UserRole, UserAccount } from '../types';

const generateMsgId = () => `msg_${Date.now()}`;
const getMsgTimestamp = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

interface Props {
  messages: Message[];
  conversations?: ConversationSummary[];
  activeConversationId?: string;
  onSelectConversation?: (conversationId: string) => void;
  onSendMessage: (
    text: string,
    targetProjectId?: string,
    conversationId?: string,
    attachmentFile?: File
  ) => Promise<void> | void;
  onNavigate?: (view: string, extra?: any) => void;
  currentRole?: UserRole;
  currentAccount?: UserAccount;
  businessName?: string;
}

interface ThreadContact {
  id: string;
  name: string;
  role: string;
  avatar: string;
  status: 'online' | 'offline';
  unreadCount: number;
  lastMessageSnippet: string;
  projectId?: string;
  projectTitle?: string;
}

export const MessagingView: React.FC<Props> = ({
  messages,
  conversations,
  activeConversationId,
  onSelectConversation,
  onSendMessage,
  onNavigate,
  currentRole = 'business',
  currentAccount,
  businessName = 'AuraCraft Organics',
}) => {
  const isFreelancerView = currentRole === 'freelancer';
  const hasRealConversations = Boolean(conversations);
  const [selectedContactId, setSelectedContactId] = useState<string>(
    activeConversationId || conversations?.[0]?.id || 'free_1'
  );
  const [mobileView, setMobileView] = useState<'conversations' | 'chat'>('conversations');
  const [text, setText] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; size: string; file?: File } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [prevActiveConvProp, setPrevActiveConvProp] = useState(activeConversationId);
  if (prevActiveConvProp !== activeConversationId && activeConversationId) {
    setPrevActiveConvProp(activeConversationId);
    setSelectedContactId(activeConversationId);
  }

  const contacts: ThreadContact[] = hasRealConversations
    ? (conversations || []).map((c) => ({
        id: c.id,
        name: c.counterpartyName,
        role: c.counterpartyRole,
        avatar: c.counterpartyAvatar,
        status: 'online',
        unreadCount: c.unreadCount,
        lastMessageSnippet: c.lastMessageSnippet,
        projectId: c.projectId,
        projectTitle: c.projectTitle,
      }))
    : isFreelancerView
    ? [
        {
          id: 'free_1',
          name: 'Ali Hussain',
          role: `${businessName} • Business Owner`,
          avatar:
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
          status: 'online',
          unreadCount: 0,
          lastMessageSnippet: 'Reviewing the layout file now — the mobile product page looks clear.',
          projectId: 'proj_1',
          projectTitle: 'AuraCraft Online Store',
        },
        {
          id: 'coord_1',
          name: 'Dr. Ramesh Nair',
          role: 'AIZDIGI Growth Expert',
          avatar:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
          status: 'online',
          unreadCount: 1,
          lastMessageSnippet: 'Coordinating Step 1 feedback ahead of Thursday’s check-in.',
          projectId: 'master_1',
          projectTitle: 'Master Plan Support',
        },
      ]
    : [
        {
          id: 'free_1',
          name: 'Priya Sharma',
          role: 'Website Designer & Developer',
          avatar:
            'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
          status: 'online',
          unreadCount: 0,
          lastMessageSnippet: 'Reviewing the layout file now — the mobile product page looks clear.',
          projectId: 'proj_1',
          projectTitle: 'AuraCraft Online Store',
        },
        {
          id: 'coord_1',
          name: 'Dr. Ramesh Nair',
          role: 'AIZDIGI Growth Expert',
          avatar:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
          status: 'online',
          unreadCount: 1,
          lastMessageSnippet: 'Scheduled your Master Plan check-in call for Thursday.',
          projectId: 'master_1',
          projectTitle: 'Master Plan Support',
        },
        {
          id: 'free_2',
          name: 'Rohan Verma',
          role: 'Brand & Packaging Designer',
          avatar:
            'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
          status: 'offline',
          unreadCount: 0,
          lastMessageSnippet: 'Happy to review your skincare packaging details anytime.',
          projectId: 'proj_rohan',
          projectTitle: 'AuraCraft Brand Style & Packaging Guide',
        },
      ];

  const [secondaryMessages, setSecondaryMessages] = useState<Record<string, Message[]>>({
    coord_1: [
      {
        id: 'msg_coord_1',
        projectId: 'master_1',
        senderId: 'coord_1',
        senderName: 'Dr. Ramesh Nair',
        senderRole: 'expert',
        text: 'Hi Ali, I am your assigned AIZDIGI Growth Expert. I reviewed your AuraCraft profile and prepared notes for our kickoff call.',
        timestamp: '09:30 AM',
      },
      {
        id: 'msg_coord_2',
        projectId: 'master_1',
        senderId: 'coord_1',
        senderName: 'Dr. Ramesh Nair',
        text: 'Our next progress check-in is set for Thursday at 3:30 PM.',
        senderRole: 'expert',
        timestamp: '09:32 AM',
      },
    ],
    free_2: [
      {
        id: 'msg_free2_1',
        projectId: 'proj_rohan',
        senderId: 'free_2',
        senderName: 'Rohan Verma',
        senderRole: 'freelancer',
        text: 'Hi Ali! Thanks for sending the packaging request. Do you already have logo files or should we start fresh?',
        timestamp: 'Yesterday',
      },
    ],
  });

  const activeContact = contacts.find((c) => c.id === selectedContactId) || contacts[0];

  const currentDisplayMessages = hasRealConversations
    ? messages.filter((m) => !activeContact || m.conversationId === activeContact.id || m.projectId === activeContact.projectId)
    : selectedContactId === 'free_1'
      ? messages
      : secondaryMessages[selectedContactId] || [];

  const handleSelectContact = (contactId: string) => {
    setSelectedContactId(contactId);
    setMobileView('chat');
    if (onSelectConversation) {
      onSelectConversation(contactId);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() && !attachedFile) return;

    const targetProjId =
      activeContact?.projectId || (selectedContactId === 'free_1' ? 'proj_1' : undefined);

    if (hasRealConversations && activeContact) {
      await onSendMessage(
        text.trim() || (attachedFile ? `Shared attachment: ${attachedFile.name}` : ''),
        targetProjId,
        activeContact.id,
        attachedFile?.file
      );
      setText('');
      setAttachedFile(null);
      return;
    }

    const messageText = attachedFile
      ? `${text.trim()} [Attachment: ${attachedFile.name} (${attachedFile.size})]`
      : text.trim();

    if (selectedContactId === 'free_1') {
      await onSendMessage(messageText, targetProjId);
    } else {
      const newMsg: Message = {
        id: generateMsgId(),
        projectId: targetProjId || 'proj_misc',
        senderId: currentAccount?.id || (isFreelancerView ? 'free_1' : 'bus_101'),
        senderName: currentAccount?.name || (isFreelancerView ? 'Priya Sharma' : 'Ali Hussain (Owner)'),
        senderRole: currentRole === 'guest' ? 'business' : currentRole,
        text: messageText,
        timestamp: getMsgTimestamp(),
      };
      setSecondaryMessages((prev) => ({
        ...prev,
        [selectedContactId]: [...(prev[selectedContactId] || []), newMsg],
      }));
    }

    setText('');
    setAttachedFile(null);
  };

  const quickReplies = [
    'Reviewed Step 1 layouts — looks clear!',
    'Can we schedule a quick 15-minute call?',
    'When will the next step be ready to review?',
  ];

  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.projectTitle && c.projectTitle.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div
      data-screen-id="MSG-01"
      className="max-w-7xl mx-auto py-4 px-3 sm:px-6 h-[calc(100vh-4.5rem)] flex flex-col"
    >
      <div className="bg-surface rounded-xl border border-line shadow-subtle flex-1 flex overflow-hidden min-h-0">
        {/* Left Conversation List */}
        <div
          className={`w-full lg:w-80 xl:w-96 border-r border-line flex flex-col shrink-0 min-h-0 ${
            mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-line space-y-3">
            <h1 className="text-lg font-semibold text-bodytext">Messages</h1>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext" />
              <input
                type="search"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-9 pr-3 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-line">
            {filteredContacts.map((c) => {
              const isSelected = c.id === selectedContactId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectContact(c.id)}
                  className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                    isSelected ? 'bg-status-infotint/50 border-l-4 border-brand' : 'hover:bg-page'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={c.avatar}
                      alt={c.name}
                      className="w-10 h-10 rounded-full object-cover border border-line"
                    />
                    <span
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-surface ${
                        c.status === 'online' ? 'bg-status-success' : 'bg-lineinput'
                      }`}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bodytext truncate">{c.name}</span>
                      {c.unreadCount > 0 && (
                        <span className="w-5 h-5 rounded-full bg-brand text-white text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-brand font-medium block truncate">{c.role}</span>
                    {c.projectTitle && (
                      <span className="text-[11px] text-sectext block truncate mt-0.5">
                        {c.projectTitle}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Active Thread */}
        <div
          className={`flex-1 flex flex-col bg-page min-h-0 ${
            mobileView === 'conversations' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Thread Header */}
          {!activeContact ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-sectext">
              No active project conversations yet. Conversations open automatically once a hiring proposal is accepted by both parties.
            </div>
          ) : (
          <>
          <div className="px-4 py-3 bg-surface border-b border-line flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileView('conversations')}
                className="lg:hidden p-2 -ml-1 text-sectext hover:text-bodytext rounded-lg hover:bg-secbg"
                aria-label="Back to conversations"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <img
                src={activeContact.avatar}
                alt={activeContact.name}
                className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <strong className="text-sm font-semibold text-bodytext truncate">
                    {activeContact.name}
                  </strong>
                </div>
                <span className="text-xs text-sectext block truncate">
                  {activeContact.role}
                  {activeContact.projectTitle ? ` • ${activeContact.projectTitle}` : ''}
                </span>
              </div>
            </div>

            {onNavigate && activeContact.projectId && (
              <button
                type="button"
                onClick={() => onNavigate('project', { params: { id: activeContact.projectId } })}
                className="px-3 h-9 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Open project</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {currentDisplayMessages.map((m) => {
              const isOwnMessage = m.senderRole === currentRole;
              return (
                <div key={m.id} className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
                  <span className="text-xs text-sectext mb-1">
                    {isOwnMessage ? 'You' : m.senderName} • {m.timestamp}
                  </span>

                  <div
                    className={`max-w-[85%] sm:max-w-[70%] rounded-xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                      isOwnMessage
                        ? 'bg-brand text-white rounded-br-none'
                        : 'bg-surface text-bodytext border border-line rounded-bl-none shadow-subtle'
                    }`}
                  >
                    <div>{m.text}</div>
                    {m.attachment && (
                      <a
                        href={m.attachment.downloadUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 text-xs underline ${
                          isOwnMessage ? 'text-blue-100' : 'text-brand'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>
                          {m.attachment.name} ({m.attachment.size})
                        </span>
                      </a>
                    )}
                  </div>

                  {isOwnMessage && (
                    <span className="text-[11px] text-sectext flex items-center gap-1 mt-1">
                      <CheckCheck className="w-3 h-3 text-brand" />
                      Sent
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Replies */}
          <div className="px-4 py-2 bg-surface border-t border-line flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
            <span className="text-xs text-sectext font-medium shrink-0">Quick reply:</span>
            {quickReplies.map((qr) => (
              <button
                key={qr}
                type="button"
                onClick={() => setText(qr)}
                className="text-xs text-bodytext bg-page hover:bg-secbg border border-line px-3 py-1 rounded-full shrink-0 transition-colors whitespace-nowrap"
              >
                {qr}
              </button>
            ))}
          </div>

          {/* Attached File Preview */}
          {attachedFile && (
            <div className="px-4 py-2 bg-status-warningtint border-t border-status-warning/25 flex items-center justify-between text-xs text-bodytext shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-status-warning shrink-0" />
                <span className="font-medium truncate">
                  {attachedFile.name} ({attachedFile.size})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                className="p-1 hover:bg-amber-100 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-surface border-t border-line flex items-center gap-2 shrink-0"
          >
            <label
              title="Attach file"
              className="p-2.5 text-sectext hover:text-bodytext hover:bg-page rounded-lg border border-line transition-colors shrink-0 cursor-pointer"
            >
              <Paperclip className="w-4 h-4" />
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setAttachedFile({
                      name: file.name,
                      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                      file,
                    });
                  }
                }}
              />
            </label>

            <input
              type="text"
              placeholder={`Message ${activeContact.name}...`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 min-w-0 h-10 px-3.5 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
            />

            <button
              type="submit"
              disabled={!text.trim() && !attachedFile}
              className="px-4 h-10 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold disabled:opacity-40 transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              <span className="hidden sm:inline">Send</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
          </>
          )}
        </div>
      </div>
    </div>
  );
};
