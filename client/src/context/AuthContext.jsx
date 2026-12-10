import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => api.getUser());
  const [profile, setProfile] = useState(() => api.getProfile());
  const [buyerCounts, setBuyerCounts] = useState({ cart: 0, wishlist: 0, messages: 0, hasNewReply: false });
  const [sellerMeta, setSellerMeta] = useState({
    listings: 0,
    orders: 0,
    requests: 0,
    studioName: 'Verified Studio',
    avatarUrl: '/images/artisans/meera-devi.jpg'
  });

  const syncBuyerHeader = useCallback(async () => {
    const u = api.getUser();
    if (!api.isLoggedIn() || !u || u.role !== 'buyer') {
      setBuyerCounts({ cart: 0, wishlist: 0, messages: 0, hasNewReply: false });
      return;
    }
    try {
      const [cartData, wishData, reqData] = await Promise.all([
        api.getCart(),
        api.getWishlist(),
        api.getBuyerRequests().catch(() => ({ count: 0, requests: [] }))
      ]);
      const hasNewReply = (reqData.requests || []).some((r) => r.last_sender_role === 'seller');
      setBuyerCounts({
        cart: cartData.count || 0,
        wishlist: wishData.count || 0,
        messages: reqData.count || 0,
        hasNewReply
      });
    } catch {
      // keep existing counts if transient network failure
    }
  }, []);

  const syncSellerHeader = useCallback(async () => {
    const u = api.getUser();
    if (!api.isLoggedIn() || !u || u.role !== 'seller') return null;
    try {
      const dash = await api.getSellerDashboard();
      if (dash.profile) {
        api.setProfile(dash.profile);
        setProfile(dash.profile);
      }
      setSellerMeta({
        listings: dash.stats?.active_listings ?? 0,
        orders: dash.stats?.pending_orders ?? 0,
        requests: dash.stats?.pending_requests ?? 0,
        studioName: dash.profile?.studio_name || 'Verified Studio',
        avatarUrl: dash.profile?.avatar_url || '/images/artisans/meera-devi.jpg'
      });
      return dash;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!api.isLoggedIn() || !user) return;
    if (user.role === 'buyer') syncBuyerHeader();
    if (user.role === 'seller') syncSellerHeader();
  }, [user, syncBuyerHeader, syncSellerHeader]);

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    setUser(data.user);
    if (data.profile) setProfile(data.profile);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.register(payload);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    api.clearToken();
    setUser(null);
    setProfile(null);
    setBuyerCounts({ cart: 0, wishlist: 0, messages: 0, hasNewReply: false });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoggedIn: Boolean(api.getToken() && user),
        buyerCounts,
        sellerMeta,
        syncBuyerHeader,
        syncSellerHeader,
        login,
        register,
        logout,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
