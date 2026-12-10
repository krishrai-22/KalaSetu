import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, formatMsgTime } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

const STATUS_LABELS = {
  pending: 'Awaiting Reply',
  accepted: 'Artisan Replied',
  declined: 'Declined',
  completed: 'Completed'
};

const STATUS_PILLS = {
  pending: 'bg-light-surface-variant text-light-on-surface-variant',
  accepted: 'bg-light-tertiary-container text-light-on-tertiary-container',
  declined: 'bg-light-error-container text-light-on-error-container',
  completed: 'bg-light-surface-container-high text-light-on-surface'
};

export default function BuyerMessagesPage() {
  const [searchParams] = useSearchParams();
  const urlReqId = Number(searchParams.get('request'));
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();
  const isBuyer = isLoggedIn && user?.role === 'buyer';

  const [chats, setChats] = useState([]);
  const [filter, setFilter] = useState('all');
  const [activeId, setActiveId] = useState(null);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  const loadChats = useCallback(
    async (silent = false) => {
      if (!silent) await syncBuyerHeader();
      if (!isBuyer) {
        setChats([]);
        setLoading(false);
        return;
      }
      try {
        const data = await api.getBuyerRequests();
        const list = data.requests || [];
        setChats(list);
        if (list.length > 0) {
          setActiveId((prev) => {
            if (prev && list.some((c) => c.id === prev)) return prev;
            if (urlReqId && list.some((c) => c.id === urlReqId)) return urlReqId;
            return list[0].id;
          });
        }
      } catch {
        // silent poll retry
      } finally {
        setLoading(false);
      }
    },
    [isBuyer, syncBuyerHeader, urlReqId]
  );

  useEffect(() => {
    loadChats(false);
    const timer = setInterval(() => {
      if (!document.hidden && isBuyer) loadChats(true);
    }, 8000);
    return () => clearInterval(timer);
  }, [loadChats, isBuyer]);

  const activeChat = chats.find((c) => c.id === activeId) || null;
  const visibleChats = filter === 'replied' ? chats.filter((c) => c.seller_replied) : chats;
  const repliedCount = chats.filter((c) => c.seller_replied).length;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages?.length, activeId]);

  async function handleSend(e) {
    e.preventDefault();
    if (!activeId || !msgText.trim()) return;
    setSending(true);
    try {
      const res = await api.sendRequestMessage(activeId, msgText.trim());
      setMsgText('');
      setChats((prev) =>
        prev.map((c) => {
          if (c.id !== activeId || !res.message) return c;
          const nextMsgs = [...(c.messages || []), res.message];
          return {
            ...c,
            messages: nextMsgs,
            last_message: res.message.message,
            last_message_at: res.message.created_at,
            last_sender_role: 'buyer',
            message_count: nextMsgs.length
          };
        })
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                Collector Studio Inbox
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Artisan Messages
              </h1>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {!isBuyer
                ? 'Sign in required'
                : `${chats.length} ${chats.length === 1 ? 'conversation' : 'conversations'} · ${repliedCount} ${
                    repliedCount === 1 ? 'studio reply' : 'studio replies'
                  }`}
            </span>
          </div>

          {!isBuyer ? (
            <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Sign in to view your studio messages
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Access responses and custom quotes from KalaSetu artisans in your collector account.
              </p>
              <Link
                to="/buyer-login.html?next=messages"
                className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
              >
                Sign in
              </Link>
            </div>
          ) : loading ? (
            <p className="font-body text-body-md text-light-on-surface-variant">Loading conversations...</p>
          ) : chats.length === 0 ? (
            <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">No messages yet</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Visit any craftwork and click &ldquo;Request Custom Piece&rdquo; to start a direct chat with an artisan.
              </p>
              <Link
                to="/marketplace.html"
                className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
              >
                Explore Craftworks
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-start">
              <aside className="lg:col-span-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden">
                <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">Chats ({chats.length})</span>
                  <div className="flex items-center gap-1">
                    {['all', 'replied'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFilter(f)}
                        className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                          filter === f
                            ? 'bg-light-primary text-light-on-primary'
                            : 'text-light-on-surface-variant hover:bg-light-surface-container'
                        }`}
                      >
                        {f === 'all' ? 'All' : 'Replied'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col divide-y divide-light-outline-variant max-h-[560px] overflow-y-auto">
                  {visibleChats.map((r) => {
                    const selected = r.id === activeId;
                    const prefix = r.last_sender_role === 'seller' ? 'Artisan: ' : 'You: ';
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setActiveId(r.id)}
                        className={`flex flex-col gap-gutter-xs p-gutter-md text-left transition-colors ${
                          selected
                            ? 'bg-light-surface-container-low border-l-4 border-light-primary'
                            : 'bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-gutter-sm">
                          <span className="font-title text-title-lg text-light-on-surface truncate">
                            {r.studio_name || r.seller_name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 font-label text-label-sm ${
                              STATUS_PILLS[r.status] || STATUS_PILLS.pending
                            }`}
                          >
                            {STATUS_LABELS[r.status] || r.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-primary truncate">
                            {r.artwork_title || 'Custom Craft Inquiry'}
                          </span>
                          {r.last_sender_role === 'seller' && (
                            <span className="shrink-0 font-mono text-mono-sm text-light-tertiary">New reply</span>
                          )}
                        </div>
                        <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
                          {prefix + (r.last_message || r.message)}
                        </p>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {formatMsgTime(r.last_message_at || r.created_at)} · {r.message_count || 1} msg
                        </span>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {activeChat && (
                <section className="lg:col-span-8 flex flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden min-h-[540px]">
                  <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-center sm:justify-between border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md">
                    <div className="flex items-center gap-gutter-md">
                      <img
                        src={activeChat.seller_avatar || '/images/artisans/meera-devi.jpg'}
                        alt="Artisan Studio"
                        className="h-11 w-11 rounded-full object-cover border border-light-outline-variant shrink-0"
                      />
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <h2 className="font-headline text-headline-md text-light-on-surface">
                            {(activeChat.studio_name || activeChat.seller_name) + ' · ' + activeChat.seller_name}
                          </h2>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                              STATUS_PILLS[activeChat.status] || STATUS_PILLS.pending
                            }`}
                          >
                            {STATUS_LABELS[activeChat.status] || activeChat.status}
                          </span>
                        </div>
                        <span className="font-body text-body-md text-light-on-surface-variant">
                          {activeChat.artwork_title ? `Artwork: ${activeChat.artwork_title}` : 'Custom Commission Request'}
                          {activeChat.city ? ` · ${activeChat.city}` : ''}
                        </span>
                      </div>
                    </div>

                    {activeChat.artwork_id && (
                      <Link
                        to={`/artwork.html?id=${activeChat.artwork_id}`}
                        className="inline-flex w-fit items-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-sm text-light-primary hover:bg-light-surface-container"
                      >
                        <span className="material-symbols-outlined text-body-md">open_in_new</span>
                        <span>View Artwork</span>
                      </Link>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-gutter-md p-gutter-lg max-h-[380px] overflow-y-auto">
                    {(activeChat.messages || []).map((m, idx) => {
                      const isBuyerMsg = m.sender_role === 'buyer';
                      return (
                        <div
                          key={m.id || idx}
                          className={
                            isBuyerMsg
                              ? 'flex flex-col items-end gap-gutter-xs self-end max-w-xl'
                              : 'flex flex-col items-start gap-gutter-xs max-w-xl'
                          }
                        >
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            {(isBuyerMsg
                              ? 'You'
                              : m.sender_name + (activeChat.studio_name ? ` · ${activeChat.studio_name}` : '')) +
                              (m.created_at ? ` · ${formatMsgTime(m.created_at)}` : '')}
                          </span>
                          <div
                            className={
                              isBuyerMsg
                                ? 'rounded-lg rounded-tr-sm bg-light-primary p-gutter-md text-light-on-primary'
                                : 'rounded-lg rounded-tl-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-md text-light-on-surface'
                            }
                          >
                            <p className="font-body text-body-md text-pretty">{m.message}</p>
                          </div>
                        </div>
                      );
                    })}
                    {!activeChat.seller_replied && (
                      <div className="rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-center font-body text-label-sm text-light-on-surface-variant">
                        Sent to {activeChat.studio_name || activeChat.seller_name}. Their reply will appear right here as
                        soon as they respond.
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <form
                    onSubmit={handleSend}
                    className="flex items-center gap-gutter-sm border-t border-light-outline-variant bg-light-surface p-gutter-md"
                  >
                    <input
                      type="text"
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      placeholder="Write a follow-up message to the artisan..."
                      className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container disabled:opacity-60"
                    >
                      <span>Send</span>
                      <span className="material-symbols-outlined text-body-md">send</span>
                    </button>
                  </form>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
