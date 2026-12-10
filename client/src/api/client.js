const API_BASE = '/api';

export const api = {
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
    try {
      return JSON.parse(localStorage.getItem('kalasetu_user'));
    } catch {
      return null;
    }
  },
  setUser(user) {
    localStorage.setItem('kalasetu_user', JSON.stringify(user));
  },
  getProfile() {
    try {
      return JSON.parse(localStorage.getItem('kalasetu_profile'));
    } catch {
      return null;
    }
  },
  setProfile(profile) {
    if (profile) localStorage.setItem('kalasetu_profile', JSON.stringify(profile));
  },
  isLoggedIn() {
    return Boolean(this.getToken());
  },

  async request(method, path, body) {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    const token = this.getToken();
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API_BASE + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  get(path) {
    return this.request('GET', path);
  },
  post(path, body) {
    return this.request('POST', path, body);
  },
  put(path, body) {
    return this.request('PUT', path, body);
  },
  del(path) {
    return this.request('DELETE', path);
  },

  async uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(API_BASE + '/upload', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + this.getToken() },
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
      headers: { Authorization: 'Bearer ' + this.getToken() },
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
  me() {
    return this.get('/auth/me');
  },

  getArtworks(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get('/artworks' + (qs ? '?' + qs : ''));
  },
  getArtwork(id) {
    return this.get('/artworks/' + id);
  },

  getCart() {
    return this.get('/cart');
  },
  addToCart(artwork_id, quantity = 1) {
    return this.post('/cart', { artwork_id, quantity });
  },
  updateCartItem(id, quantity) {
    return this.put('/cart/' + id, { quantity });
  },
  removeFromCart(id) {
    return this.del('/cart/' + id);
  },

  getWishlist() {
    return this.get('/wishlist');
  },
  addToWishlist(artwork_id) {
    return this.post('/wishlist', { artwork_id });
  },
  removeFromWishlist(artwork_id) {
    return this.del('/wishlist/' + artwork_id);
  },

  getOrders() {
    return this.get('/orders');
  },
  getOrder(orderNumber) {
    return this.get('/orders/' + encodeURIComponent(orderNumber));
  },
  placeOrder(shippingData) {
    return this.post('/orders', shippingData);
  },

  getBuyerRequests() {
    return this.get('/requests');
  },
  createCustomRequest(data) {
    return this.post('/requests', data);
  },
  getRequestMessages(requestId) {
    return this.get('/requests/' + requestId + '/messages');
  },
  sendRequestMessage(requestId, message) {
    return this.post('/requests/' + requestId + '/messages', { message });
  },

  getSellerDashboard() {
    return this.get('/seller/dashboard');
  },
  getSellerListings() {
    return this.get('/seller/listings');
  },
  createArtwork(data) {
    return this.post('/seller/artworks', data);
  },
  updateArtwork(id, data) {
    return this.put('/seller/artworks/' + id, data);
  },
  getSellerOrders() {
    return this.get('/seller/orders');
  },
  updateOrderStatus(orderNumber, status) {
    return this.put('/seller/orders/' + encodeURIComponent(orderNumber) + '/status', { status });
  },
  getSellerRequests() {
    return this.get('/seller/requests');
  },
  replyToRequest(id, message, status) {
    return this.post('/seller/requests/' + id + '/reply', { message, status });
  },
  updateRequestStatus(id, status) {
    return this.put('/seller/requests/' + id, { status });
  },
  getSellerPayouts() {
    return this.get('/seller/payouts');
  },
  updateSellerProfile(data) {
    return this.put('/seller/profile', data);
  },

  getAiStatus() {
    return this.get('/ai/status');
  },
  aiGenerateListing(task, current, variant = 0) {
    return this.post('/ai/generate-listing', { task, current, variant });
  },
  aiEnhancePhotos(image_url, context = {}) {
    return this.post('/ai/enhance-photos', { image_url, context });
  },
  aiStudioChat(message, currentForm, language = 'en') {
    return this.post('/ai/studio-chat', { message, currentForm, language });
  },
  aiVoice(audioBase64, mimeType, language = 'hi', currentForm = {}, mode = 'studio') {
    return this.post('/ai/voice', { audioBase64, mimeType, language, currentForm, mode });
  },
  aiBuyerSearch(query) {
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

  isAiEnhancedImage(url) {
    return /\/uploads\/ai-studio-/i.test(String(url || ''));
  }
};

export function parseDbDate(ts) {
  if (!ts) return null;
  let s = String(ts).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    s = s.replace(' ', 'T') + 'Z';
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatMsgTime(ts) {
  const d = parseDbDate(ts);
  if (!d) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}
