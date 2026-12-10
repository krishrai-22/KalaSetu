// Fix navigation links and inject api.js into all HTML pages
const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, 'public');

// Map old Stitch relative paths to new clean paths
const linkMap = {
  // Role gate / landing
  '../role-gate/KalaSetuLanding.html': '/index.html',
  '../role-gate-mobile/KalaSetuLandingMobile.html': '/index.html',
  // Buyer pages
  '../buyer-home/BuyerHome.html': '/marketplace.html',
  '../buyer-auth/BuyerAuth.html': '/buyer-login.html',
  '../buyer-auth/BuyerAuth.html?next=cart': '/buyer-login.html?next=cart',
  '../artwork-detail/ArtworkDetail.html': '/artwork.html',
  '../buyer-cart/BuyerCart.html': '/cart.html',
  '../buyer-checkout/BuyerCheckout.html': '/checkout.html',
  '../buyer-wishlist/BuyerWishlist.html': '/wishlist.html',
  '../buyer-orders/BuyerOrders.html': '/orders.html',
  '../buyer-order-detail/BuyerOrderDetail.html': '/order-detail.html',
  // Seller pages
  '../seller-landing/SellerLanding.html': '/seller-landing.html',
  '../seller-login/SellerLogin.html': '/seller-login.html',
  '../seller-register/SellerRegister.html': '/seller-register.html',
  '../seller-dashboard/SellerDashboard.html': '/seller-dashboard.html',
  '../seller-listings/SellerListings.html': '/seller-listings.html',
  '../seller-add-artwork/SellerAddArtwork.html': '/seller-add-artwork.html',
  '../seller-orders/SellerOrders.html': '/seller-orders.html',
  '../seller-requests/SellerRequests.html': '/seller-requests.html',
  '../seller-payouts/SellerPayouts.html': '/seller-payouts.html',
  '../seller-profile/SellerProfile.html': '/seller-profile.html',
  // Page directory
  '../page-directory/PageDirectory.html': '/directory.html',
};

const htmlFiles = fs.readdirSync(publicDir).filter(f => f.endsWith('.html'));

for (const file of htmlFiles) {
  const filePath = path.join(publicDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace all old links
  for (const [oldLink, newLink] of Object.entries(linkMap)) {
    // Handle both regular and HTML-encoded versions
    content = content.split(oldLink).join(newLink);
    content = content.split(oldLink.replace(/&/g, '&amp;')).join(newLink);
  }

  // Inject api.js script before closing </body> if not already present
  if (!content.includes('js/api.js')) {
    content = content.replace('</body>', '<script src="/js/api.js"></script>\n</body>');
  }

  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Fixed:', file);
}

console.log('\nAll navigation links fixed and api.js injected!');
