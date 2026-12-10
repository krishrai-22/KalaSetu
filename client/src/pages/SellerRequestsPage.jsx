import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, formatMsgTime } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

export default function SellerRequestsPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncSellerHeader } = useAuth();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('all');
  const [activeId, setActiveId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [quote, setQuote] = useState({ amount: '1800', days: '7', note: '' });
  const endRef = useRef(null);

  const loadRequests = useCallback(
    async (silent = false) => {
      if (!isLoggedIn || user?.role !== 'seller') {
        navigate('/seller-login.html');
        return;
      }
      if (!silent) syncSellerHeader();
      try {
        const data = await api.getSellerRequests();
        const list = data.requests || [];
        setRequests(list);
        if (list.length > 0) {
          setActiveId((prev) => (prev && list.some((r) => r.id === prev) ? prev : list[0].id));
        }
      } catch (err) {
        console.error(err);
      }
    },
    [isLoggedIn, user, navigate, syncSellerHeader]
  );

  useEffect(() => {
    loadRequests(false);
    const timer = setInterval(() => {
      if (!document.hidden && isLoggedIn) loadRequests(true);
    }, 8000);
    return () => clearInterval(timer);
  }, [loadRequests, isLoggedIn]);

  const activeReq = requests.find((r) => r.id === activeId) || null;
  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const visible = filter === 'pending' ? requests.filter((r) => r.status === 'pending') : requests;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeReq?.messages?.length, activeId]);

  async function persistReply(text, status) {
    if (!activeId || !text) return;
    const res = await api.replyToRequest(activeId, text, status);
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id !== activeId || !res.message) return r;
        const nextMsgs = [...(r.messages || []), res.message];
        return {
          ...r,
          messages: nextMsgs,
          last_message: res.message.message,
          last_message_at: res.message.created_at,
          last_sender_role: 'seller',
          message_count: nextMsgs.length,
          status: res.status || r.status
        };
      })
    );
    syncSellerHeader();
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!replyText.trim() || !activeId) return;
    setSending(true);
    try {
      await persistReply(replyText.trim());
      setReplyText('');
    } catch (err) {
      alert('Failed to send reply: ' + err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleQuoteSubmit(e) {
    e.preventDefault();
    const quoteMsg =
      `Custom Quote Sent: ${api.formatPrice(Number(quote.amount))} (0% commission · ${quote.days}-day studio lead time)` +
      (quote.note.trim() ? ` — ${quote.note.trim()}` : '') +
      '.';
    try {
      await persistReply(quoteMsg, 'accepted');
      setQuote({ amount: '1800', days: '7', note: '' });
      setShowQuote(false);
    } catch (err) {
      alert('Failed to send quote: ' + err.message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                Collector Commissions
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Custom Requests
              </h1>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {pendingCount} {pendingCount === 1 ? 'new buyer inquiry' : 'new buyer inquiries'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 items-start">
            <aside className="lg:col-span-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden">
              <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm">
                <span className="font-label text-label-lg text-light-on-surface">Inbox ({requests.length})</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                      filter === 'all' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('pending')}
                    className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                      filter === 'pending' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                    }`}
                  >
                    New ({pendingCount})
                  </button>
                </div>
              </div>

              <div className="flex flex-col divide-y divide-light-outline-variant max-h-[560px] overflow-y-auto">
                {visible.length === 0 ? (
                  <p className="p-gutter-md font-body text-body-md text-light-on-surface-variant">
                    No inquiries in this view.
                  </p>
                ) : (
                  visible.map((r) => {
                    const selected = r.id === activeId;
                    const prefix = r.last_sender_role === 'seller' ? 'You: ' : '';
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
                          <span className="font-title text-title-lg text-light-on-surface truncate">{r.buyer_name}</span>
                          <span className="shrink-0 rounded-full bg-light-surface-variant px-2 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                            {r.status}
                          </span>
                        </div>
                        <span className="font-label text-label-sm text-light-primary truncate">
                          {r.artwork_title || 'General Custom Inquiry'}
                        </span>
                        <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
                          {prefix + (r.last_message || r.message)}
                        </p>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {formatMsgTime(r.last_message_at || r.created_at)} · {r.message_count || 1} msg
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {activeReq && (
              <section className="lg:col-span-8 flex flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden min-h-[540px]">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <h2 className="font-headline text-headline-md text-light-on-surface">
                        {activeReq.buyer_name} ({activeReq.buyer_email})
                      </h2>
                      <span className="rounded-full bg-light-surface-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                        {activeReq.status}
                      </span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      Regarding: {activeReq.artwork_title || 'Custom Studio Commission'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuote((v) => !v)}
                    className="inline-flex w-fit items-center gap-gutter-xs rounded-full bg-light-secondary px-gutter-md py-2 font-label text-label-sm text-light-on-secondary hover:bg-light-tertiary"
                  >
                    <span className="material-symbols-outlined text-body-md">request_quote</span>
                    <span>Send Custom Quote</span>
                  </button>
                </div>

                {showQuote && (
                  <form
                    onSubmit={handleQuoteSubmit}
                    className="border-b border-light-outline-variant bg-light-surface-container-low p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm"
                  >
                    <input
                      type="number"
                      required
                      value={quote.amount}
                      onChange={(e) => setQuote({ ...quote, amount: e.target.value })}
                      placeholder="Quote ₹"
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-mono text-body-md"
                    />
                    <input
                      type="number"
                      required
                      value={quote.days}
                      onChange={(e) => setQuote({ ...quote, days: e.target.value })}
                      placeholder="Lead days"
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-mono text-body-md"
                    />
                    <button type="submit" className="rounded-full bg-light-primary px-gutter-md py-2 font-label text-label-sm text-light-on-primary">
                      Send Quote
                    </button>
                    <input
                      type="text"
                      value={quote.note}
                      onChange={(e) => setQuote({ ...quote, note: e.target.value })}
                      placeholder="Optional note (packaging, materials, custom sizing)..."
                      className="sm:col-span-3 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-body text-body-md"
                    />
                  </form>
                )}

                <div className="flex-1 flex flex-col gap-gutter-md p-gutter-lg max-h-[380px] overflow-y-auto">
                  {(activeReq.messages?.length
                    ? activeReq.messages
                    : [{ sender_role: 'buyer', sender_name: activeReq.buyer_name, message: activeReq.message, created_at: activeReq.created_at }]
                  ).map((m, idx) => {
                    const isSellerMsg = m.sender_role === 'seller';
                    return (
                      <div
                        key={m.id || idx}
                        className={
                          isSellerMsg
                            ? 'flex flex-col items-end gap-gutter-xs self-end max-w-xl'
                            : 'flex flex-col items-start gap-gutter-xs max-w-xl'
                        }
                      >
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {(isSellerMsg ? `You (${m.sender_name})` : m.sender_name) +
                            (m.created_at ? ` · ${formatMsgTime(m.created_at)}` : '')}
                        </span>
                        <div
                          className={
                            isSellerMsg
                              ? 'rounded-lg rounded-tr-sm bg-light-primary p-gutter-md text-light-on-primary'
                              : 'rounded-lg rounded-tl-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-md'
                          }
                        >
                          <p className="font-body text-body-md text-pretty">{m.message}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-gutter-sm border-t border-light-outline-variant bg-light-surface p-gutter-md"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply directly to collector..."
                    className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
                  >
                    <span>Send</span>
                    <span className="material-symbols-outlined text-body-md">send</span>
                  </button>
                </form>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
