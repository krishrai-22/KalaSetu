import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import HomePage from './pages/HomePage';
import MarketplacePage from './pages/MarketplacePage';
import ArtworkDetailPage from './pages/ArtworkDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import WishlistPage from './pages/WishlistPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import BuyerLoginPage from './pages/BuyerLoginPage';
import BuyerMessagesPage from './pages/BuyerMessagesPage';
import DirectoryPage from './pages/DirectoryPage';
import SellerLandingPage from './pages/SellerLandingPage';
import SellerLoginPage from './pages/SellerLoginPage';
import SellerRegisterPage from './pages/SellerRegisterPage';
import SellerDashboardPage from './pages/SellerDashboardPage';
import SellerListingsPage from './pages/SellerListingsPage';
import SellerAddArtworkPage from './pages/SellerAddArtworkPage';
import SellerOrdersPage from './pages/SellerOrdersPage';
import SellerRequestsPage from './pages/SellerRequestsPage';
import SellerPayoutsPage from './pages/SellerPayoutsPage';
import SellerProfilePage from './pages/SellerProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/index.html" element={<HomePage />} />

          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/marketplace.html" element={<MarketplacePage />} />

          <Route path="/artwork" element={<ArtworkDetailPage />} />
          <Route path="/artwork/:id" element={<ArtworkDetailPage />} />
          <Route path="/artwork.html" element={<ArtworkDetailPage />} />

          <Route path="/cart" element={<CartPage />} />
          <Route path="/cart.html" element={<CartPage />} />

          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout.html" element={<CheckoutPage />} />

          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/wishlist.html" element={<WishlistPage />} />

          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders.html" element={<OrdersPage />} />

          <Route path="/order-detail" element={<OrderDetailPage />} />
          <Route path="/order/:orderNumber" element={<OrderDetailPage />} />
          <Route path="/order-detail.html" element={<OrderDetailPage />} />

          <Route path="/buyer-login" element={<BuyerLoginPage />} />
          <Route path="/buyer-login.html" element={<BuyerLoginPage />} />

          <Route path="/buyer-messages" element={<BuyerMessagesPage />} />
          <Route path="/buyer-messages.html" element={<BuyerMessagesPage />} />

          <Route path="/directory" element={<DirectoryPage />} />
          <Route path="/directory.html" element={<DirectoryPage />} />

          <Route path="/seller-landing" element={<SellerLandingPage />} />
          <Route path="/seller-landing.html" element={<SellerLandingPage />} />

          <Route path="/seller-login" element={<SellerLoginPage />} />
          <Route path="/seller-login.html" element={<SellerLoginPage />} />

          <Route path="/seller-register" element={<SellerRegisterPage />} />
          <Route path="/seller-register.html" element={<SellerRegisterPage />} />

          <Route path="/seller-dashboard" element={<SellerDashboardPage />} />
          <Route path="/seller-dashboard.html" element={<SellerDashboardPage />} />

          <Route path="/seller-listings" element={<SellerListingsPage />} />
          <Route path="/seller-listings.html" element={<SellerListingsPage />} />

          <Route path="/seller-add-artwork" element={<SellerAddArtworkPage />} />
          <Route path="/seller-add-artwork.html" element={<SellerAddArtworkPage />} />

          <Route path="/seller-orders" element={<SellerOrdersPage />} />
          <Route path="/seller-orders.html" element={<SellerOrdersPage />} />

          <Route path="/seller-requests" element={<SellerRequestsPage />} />
          <Route path="/seller-requests.html" element={<SellerRequestsPage />} />

          <Route path="/seller-payouts" element={<SellerPayoutsPage />} />
          <Route path="/seller-payouts.html" element={<SellerPayoutsPage />} />

          <Route path="/seller-profile" element={<SellerProfilePage />} />
          <Route path="/seller-profile.html" element={<SellerProfilePage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
