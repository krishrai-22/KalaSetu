// KalaSetu API Helper — shared across all pages
const API_BASE = '/api';

const KalaSetu = {
  getToken() {
    return localStorage.getItem('kalasetu_token');
  },
  setToken(token) {
    localStorage.setItem('kalasetu_token', token);
  },
  clearToken() {
    localStorage.removeItem('kalasetu_token');
    localStorage.removeItem('kalasetu_user');
    localStorage.removeItem('kalasetu_profile');
  },
  getUser() {
    try { return JSON.parse(localStorage.getItem('kalasetu_user')); } catch { return null; }
  },
  setUser(user) {
    localStorage.setItem('kalasetu_user', JSON.stringify(user));
  },
  getProfile() {
    try { return JSON.parse(localStorage.getItem('kalasetu_profile')); } catch { return null; }
  },
  setProfile(profile) {
    if (profile) localStorage.setItem('kalasetu_profile', JSON.stringify(profile));
  },
  isLoggedIn() {
    return !!this.getToken();
  },

  async request(method, path, body) {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    const token = this.getToken();
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API_BASE + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  get(path) { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body) { return this.request('PUT', path, body); },
  del(path) { return this.request('DELETE', path); },

  async uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(API_BASE + '/upload', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + this.getToken() },
      body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data.url;
  },

  async uploadMultipleImages(files) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }
    const res = await fetch(API_BASE + '/upload/multiple', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + this.getToken() },
      body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data.urls || [];
  },

  async login(email, password) {
    const data = await this.post('/auth/login', { email, password });
    this.setToken(data.token);
    this.setUser(data.user);
    if (data.profile) this.setProfile(data.profile);
    return data;
  },
  async register(userData) {
    const data = await this.post('/auth/register', userData);
    this.setToken(data.token);
    this.setUser(data.user);
    return data;
  },
  async me() {
    return this.get('/auth/me');
  },
  logout(redirect = '/index.html') {
    this.clearToken();
    window.location.href = redirect;
  },

  async getArtworks(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get('/artworks' + (qs ? '?' + qs : ''));
  },
  async getArtwork(id) { return this.get('/artworks/' + id); },

  async getCart() { return this.get('/cart'); },
  async addToCart(artwork_id, quantity = 1) { return this.post('/cart', { artwork_id, quantity }); },
  async updateCartItem(id, quantity) { return this.put('/cart/' + id, { quantity }); },
  async removeFromCart(id) { return this.del('/cart/' + id); },

  async getWishlist() { return this.get('/wishlist'); },
  async addToWishlist(artwork_id) { return this.post('/wishlist', { artwork_id }); },
  async removeFromWishlist(artwork_id) { return this.del('/wishlist/' + artwork_id); },

  async getOrders() { return this.get('/orders'); },
  async getOrder(orderNumber) { return this.get('/orders/' + orderNumber); },
  async placeOrder(shippingData) { return this.post('/orders', shippingData); },

  // --- Buyer Custom Requests & Chat ---
  async getBuyerRequests() { return this.get('/requests'); },
  async createCustomRequest(data) { return this.post('/requests', data); },
  async getRequestMessages(requestId) { return this.get('/requests/' + requestId + '/messages'); },
  async sendRequestMessage(requestId, message) { return this.post('/requests/' + requestId + '/messages', { message }); },

  // --- Seller Studio ---
  async getSellerDashboard() { return this.get('/seller/dashboard'); },
  async getSellerListings() { return this.get('/seller/listings'); },
  async createArtwork(data) { return this.post('/seller/artworks', data); },
  async updateArtwork(id, data) { return this.put('/seller/artworks/' + id, data); },
  async getArtworkImages(id) { return this.get('/seller/artworks/' + id + '/images'); },
  async addArtworkImages(id, image_urls) { return this.post('/seller/artworks/' + id + '/images', { image_urls }); },
  async deleteArtworkImage(id, imageId) { return this.del('/seller/artworks/' + id + '/images/' + imageId); },
  async getSellerOrders() { return this.get('/seller/orders'); },
  async updateOrderStatus(orderNumber, status) { return this.put('/seller/orders/' + orderNumber + '/status', { status }); },
  async getSellerRequests() { return this.get('/seller/requests'); },
  async getSellerRequestMessages(id) { return this.get('/seller/requests/' + id + '/messages'); },
  async replyToRequest(id, message, status) { return this.post('/seller/requests/' + id + '/reply', { message, status }); },
  async updateRequestStatus(id, status) { return this.put('/seller/requests/' + id, { status }); },
  async getSellerPayouts() { return this.get('/seller/payouts'); },
  async updateSellerProfile(data) { return this.put('/seller/profile', data); },

  // --- Cloudflare Workers AI (Vision, Text, Search & Voice) ---
  async getAiStatus() { return this.get('/ai/status'); },
  async aiGenerateListing(task, current, variant = 0) {
    return this.post('/ai/generate-listing', { task, current, variant });
  },
  async aiEnhancePhotos(image_url, context = {}) {
    return this.post('/ai/enhance-photos', { image_url, context });
  },
  async aiStudioChat(message, currentForm, language = 'en') {
    return this.post('/ai/studio-chat', { message, currentForm, language });
  },
  async aiVoice(audioBase64, mimeType, language = 'hi', currentForm = {}, mode = 'studio') {
    return this.post('/ai/voice', { audioBase64, mimeType, language, currentForm, mode });
  },
  async aiBuyerSearch(query) {
    return this.post('/ai/buyer-search', { query });
  },
  blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  formatPrice(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  },

  async syncBuyerHeader() {
    const user = this.getUser();
    const authLink = document.getElementById('header-auth-link');
    if (authLink && user && user.role === 'buyer') {
      const span = authLink.querySelector('span');
      if (span) span.textContent = user.name.split(' ')[0];
    }
    const cartEl = document.getElementById('cart-count');
    const wishEl = document.getElementById('wishlist-count');
    const msgEl = document.getElementById('messages-count');

    if (!this.isLoggedIn() || !user || user.role !== 'buyer') {
      if (cartEl) cartEl.textContent = '0';
      if (wishEl) wishEl.textContent = '0';
      if (msgEl) msgEl.textContent = '0';
      return;
    }
    try {
      const [cartData, wishData, reqData] = await Promise.all([
        this.getCart(),
        this.getWishlist(),
        this.getBuyerRequests().catch(() => ({ count: 0, replied_count: 0, requests: [] }))
      ]);
      if (cartEl) cartEl.textContent = String(cartData.count || 0);
      if (wishEl) wishEl.textContent = String(wishData.count || 0);
      if (msgEl) {
        msgEl.textContent = String(reqData.count || 0);
        const hasNewReply = (reqData.requests || []).some(r => r.last_sender_role === 'seller');
        if (hasNewReply) {
          msgEl.classList.remove('bg-light-surface-container-high', 'text-light-on-surface');
          msgEl.classList.add('bg-light-tertiary', 'text-light-on-tertiary');
        }
      }
    } catch {}
  },

  async syncSellerHeader() {
    const user = this.getUser();
    if (!this.isLoggedIn() || !user || user.role !== 'seller') {
      return;
    }
    const listingsCountEl = document.getElementById('nav-listings-count');
    const ordersCountEl = document.getElementById('nav-orders-count');
    const requestsCountEl = document.getElementById('nav-requests-count');
    const sellerNameEl = document.getElementById('menu-seller-name');
    const studioNameEl = document.getElementById('menu-studio-name');
    const avatarEl = document.getElementById('menu-seller-avatar');

    if (sellerNameEl && user.name) sellerNameEl.textContent = user.name;

    try {
      const dash = await this.getSellerDashboard();
      if (dash.profile && studioNameEl && dash.profile.studio_name) {
        studioNameEl.textContent = dash.profile.studio_name;
      }
      if (avatarEl && dash.profile && dash.profile.avatar_url) {
        avatarEl.src = dash.profile.avatar_url;
        if (user.name) avatarEl.alt = user.name;
      }
      if (dash.stats) {
        if (listingsCountEl) listingsCountEl.textContent = String(dash.stats.active_listings ?? 0);
        if (ordersCountEl) ordersCountEl.textContent = String(dash.stats.pending_orders ?? 0);
        if (requestsCountEl) requestsCountEl.textContent = String(dash.stats.pending_requests ?? 0);
      }
      return dash;
    } catch {}
  },

  isAiEnhancedImage(url) {
    return /\/uploads\/ai-studio-/i.test(String(url || ''));
  }
};
