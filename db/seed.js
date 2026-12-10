const { getDb, initDb } = require('./database');
const bcrypt = require('bcryptjs');

const IMG = {
  meeraAvatar: '/images/artisans/meera-devi.jpg',
  raghavAvatar: '/images/artisans/raghavendra-rao.jpg',
  faridaAvatar: '/images/artisans/farida-begum.jpg',
  surahi: '/images/products/black-clay-surahi.jpg',
  etchedSurahi: '/images/products/etched-black-clay-surahi.jpg',
  pitcher: '/images/products/dark-terracotta-pitcher.jpg',
  planter: '/images/products/terracotta-temple-planter.jpg',
  ikatStole: '/images/products/madder-ikat-stole.jpg',
  ikatDupatta: '/images/products/indigo-ikat-dupatta.jpg',
  walnutPanel: '/images/products/walnut-carved-panel.jpg',
  khatamband: '/images/products/khatamband-ceiling-tile.jpg',
  bowl: '/images/products/red-clay-bowl.jpg'
};

function seed() {
  const db = getDb();

  db.exec(`
    DELETE FROM request_messages;
    DELETE FROM custom_requests;
    DELETE FROM order_items;
    DELETE FROM orders;
    DELETE FROM wishlist;
    DELETE FROM cart_items;
    DELETE FROM artwork_images;
    DELETE FROM artworks;
    DELETE FROM seller_profiles;
    DELETE FROM users;
    DELETE FROM sqlite_sequence;
  `);

  const hash = bcrypt.hashSync('password123', 10);

  // --- BUYERS ---
  const insertUser = db.prepare(`INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`);
  insertUser.run('Aarav Sharma', 'aarav@example.com', '+91 98450 11223', hash, 'buyer');
  insertUser.run('Ananya Patel', 'ananya@example.com', '+91 98765 44321', hash, 'buyer');

  // --- SELLERS ---
  insertUser.run('Meera Devi', 'meera@kalasetu.in', '+91 94155 67890', hash, 'seller');
  insertUser.run('Raghavendra Rao', 'raghav@kalasetu.in', '+91 87654 32109', hash, 'seller');
  insertUser.run('Farida Begum', 'farida@kalasetu.in', '+91 76543 21098', hash, 'seller');
  insertUser.run('Studio Kumbhar', 'kumbhar@kalasetu.in', '+91 65432 10987', hash, 'seller');

  // --- SELLER PROFILES ---
  const insertProfile = db.prepare(`INSERT INTO seller_profiles (user_id, studio_name, craft_category, bio, address, city, state, pincode, pan, bank_account, ifsc, avatar_url, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  insertProfile.run(3, 'Azamgarh Black Clay Studio', 'pottery', 'Third-generation artisan specializing in Nizamabad black clay pottery with silver inlay.', 'Nizamabad Craft Cluster, Azamgarh', 'Azamgarh', 'Uttar Pradesh', '276001', 'ABCDE1234F', '12345678904912', 'SBIN0001234', IMG.meeraAvatar, 4.9);
  insertProfile.run(4, 'Pochampally Handloom', 'textiles', 'Master weaver preserving the double ikat tie-dye tradition of Pochampally village.', 'Weavers Colony, Main Road', 'Pochampally', 'Telangana', '508284', 'FGHIJ5678K', '23456789012345', 'HDFC0002345', IMG.raghavAvatar, 4.8);
  insertProfile.run(5, 'Kashmir Walnut Workshop', 'woodcraft', 'Award-winning walnut wood carver keeping alive the 600-year-old Khatamband tradition.', 'Dal Gate, Boulevard Road', 'Srinagar', 'Jammu & Kashmir', '190001', 'KLMNO9012P', '34567890123456', 'JKBK0003456', IMG.faridaAvatar, 4.7);
  insertProfile.run(6, 'Studio Kumbhar', 'pottery', 'Contemporary blue pottery and hand-painted terracotta for modern Indian homes.', 'Jaipur Pottery Cluster', 'Jaipur', 'Rajasthan', '302001', 'QRSTU3456V', '45678901234567', 'ICIC0004567', IMG.bowl, 4.6);

  // --- ARTWORKS ---
  const insertArtwork = db.prepare(`INSERT INTO artworks (seller_id, title, description, product_type, art_style, price, stock, image_url, material, dimensions, care_instructions, views) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertImage = db.prepare(`INSERT INTO artwork_images (artwork_id, image_url, sort_order) VALUES (?, ?, ?)`);

  function addArtworkWithImages(args, extraImages = []) {
    const res = insertArtwork.run(...args);
    const id = res.lastInsertRowid;
    const allImgs = [args[7], ...extraImages].filter(Boolean);
    allImgs.forEach((url, idx) => insertImage.run(id, url, idx));
    return id;
  }

  addArtworkWithImages([3, 'Black Clay Surahi', 'Hand-thrown in Nizamabad using fine alluvial clay and slow-fired in a traditional reduction kiln for its signature matte black finish. Stone-burnished and inlaid with delicate silver motifs.', 'Vessel / Pitcher', 'Nizamabad Black Clay', 4200, 6, IMG.surahi, 'Alluvial Clay & Silver', '32 cm H × 16 cm Ø', 'Food-safe, hand wash', 412], [IMG.etchedSurahi]);
  addArtworkWithImages([3, 'Etched Black Clay Surahi', 'Artisan hand-etched surahi with geometric patterns inspired by Mughal jali work. Reduction-fired for deep matte black finish.', 'Vessel / Pitcher', 'Nizamabad Black Clay', 4800, 4, IMG.etchedSurahi, 'Black Clay', '34 cm H × 15 cm Ø', 'Hand wash only', 265], [IMG.surahi]);
  addArtworkWithImages([3, 'Hand-Burnished Water Pitcher', 'Classic water pitcher shape with natural stone burnishing. Keeps water naturally cool.', 'Vessel / Pitcher', 'Nizamabad Black Clay', 3200, 8, IMG.pitcher, 'Alluvial Clay', '28 cm H × 14 cm Ø', 'Food-safe, hand wash', 194]);
  addArtworkWithImages([3, 'Silver-Inlaid Black Clay Vase', 'Decorative vase with intricate silver wire inlay work on matte black clay body.', 'Home Decor & Lamps', 'Nizamabad Black Clay', 8500, 2, IMG.surahi, 'Black Clay & Silver Wire', '38 cm H × 18 cm Ø', 'Decorative, dust with soft cloth', 189]);
  addArtworkWithImages([3, 'Terracotta Temple Planter Pair', 'Pair of ornamental planters with temple relief motifs. Unglazed terracotta.', 'Home Decor & Lamps', 'Terracotta Relief', 6800, 3, IMG.planter, 'Terracotta', '22 cm H × 20 cm Ø each', 'Outdoor safe, drain holes included', 245]);

  addArtworkWithImages([4, 'Madder Ikat Stole', 'Hand-woven Pochampally double ikat stole dyed with natural madder root for rich crimson tones.', 'Handloom Textile / Shawl', 'Pochampally Ikat', 5400, 5, IMG.ikatStole, 'Pure Silk', '200 cm × 70 cm', 'Dry clean only', 310]);
  addArtworkWithImages([4, 'Indigo Ikat Dupatta', 'Deep indigo double ikat dupatta with traditional diamond motifs woven on pit loom.', 'Handloom Textile / Shawl', 'Pochampally Ikat', 3800, 7, IMG.ikatDupatta, 'Cotton-Silk Blend', '250 cm × 90 cm', 'Hand wash in cold water', 175]);

  addArtworkWithImages([5, 'Walnut Carved Panel', 'Intricately hand-carved walnut wood panel featuring the tree of life motif from Kashmiri tradition.', 'Wall Hanging / Painting', 'Kashmiri Walnut', 9800, 2, IMG.walnutPanel, 'Juglans Regia Walnut', '60 cm × 45 cm × 3 cm', 'Polish with walnut oil annually', 228]);
  addArtworkWithImages([5, 'Khatamband Ceiling Tile', 'Traditional geometric interlocking ceiling tile carved from seasoned walnut wood.', 'Home Decor & Lamps', 'Kashmiri Walnut', 12500, 1, IMG.khatamband, 'Walnut Wood', '90 cm × 90 cm', 'Indoor use, wax finish', 142]);

  addArtworkWithImages([6, 'Painted Clay Bowl', 'Hand-painted blue pottery bowl with floral motifs inspired by Persian tile art.', 'Tableware & Bowls', 'Blue Pottery (Jaipur)', 2950, 10, IMG.bowl, 'Quartz Clay & Oxide Paint', '18 cm Ø × 8 cm H', 'Food-safe, hand wash', 298]);
  addArtworkWithImages([6, 'Terracotta Serving Platter', 'Large hand-molded terracotta platter with hand-painted leaf motifs.', 'Tableware & Bowls', 'Terracotta Relief', 1850, 12, IMG.bowl, 'Terracotta', '30 cm Ø × 4 cm H', 'Food-safe, hand wash', 164]);

  // --- SAMPLE ORDERS ---
  const insertOrder = db.prepare(`INSERT INTO orders (order_number, buyer_id, total, status, ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  insertOrder.run('KS-4821', 1, 4200, 'ready_for_pickup', 'Aarav Sharma', '+91 98450 11223', '14B, 100 Feet Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'UPI');
  insertOrder.run('KS-4819', 2, 6800, 'ready_for_pickup', 'Ananya Patel', '+91 98765 44321', '42, MG Road', 'Kochi', 'Kerala', '682016', 'Card');
  insertOrder.run('KS-4812', 1, 3200, 'in_transit', 'Aarav Sharma', '+91 98450 11223', '14B, 100 Feet Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'UPI');
  insertOrder.run('KS-4798', 2, 8500, 'delivered', 'Ananya Patel', '+91 98765 44321', '42, MG Road', 'Pune', 'Maharashtra', '411001', 'NetBanking');

  const insertOrderItem = db.prepare(`INSERT INTO order_items (order_id, artwork_id, seller_id, quantity, unit_price, status) VALUES (?, ?, ?, ?, ?, ?)`);

  insertOrderItem.run(1, 2, 3, 1, 4200, 'ready_for_pickup');
  insertOrderItem.run(2, 5, 3, 1, 6800, 'ready_for_pickup');
  insertOrderItem.run(3, 3, 3, 1, 3200, 'in_transit');
  insertOrderItem.run(4, 4, 3, 1, 8500, 'delivered');

  // --- SAMPLE CART (Aarav has 2 items) ---
  const insertCart = db.prepare(`INSERT INTO cart_items (user_id, artwork_id, quantity) VALUES (?, ?, ?)`);
  insertCart.run(1, 1, 1);
  insertCart.run(1, 10, 1);

  // --- SAMPLE WISHLIST ---
  const insertWish = db.prepare(`INSERT INTO wishlist (user_id, artwork_id) VALUES (?, ?)`);
  insertWish.run(1, 6);
  insertWish.run(1, 8);

  // --- SAMPLE CUSTOM REQUESTS & THREAD MESSAGES ---
  const insertReq = db.prepare(`INSERT INTO custom_requests (buyer_id, seller_id, artwork_id, message, status) VALUES (?, ?, ?, ?, ?)`);
  const insertReqMsg = db.prepare(`INSERT INTO request_messages (request_id, sender_id, message) VALUES (?, ?, ?)`);

  const req1 = insertReq.run(1, 3, 1, 'Namaste Meera ji, can you make a matching pair of black clay tumblers to go with the Surahi?', 'accepted').lastInsertRowid;
  insertReqMsg.run(req1, 1, 'Namaste Meera ji, can you make a matching pair of black clay tumblers to go with the Surahi?');
  insertReqMsg.run(req1, 3, 'Namaste Aarav! Yes, I can hand-throw a matching pair of black clay tumblers with silver inlay. Custom quote: ₹1,800 including insured delivery (7-day studio lead time).');

  const req2 = insertReq.run(2, 3, null, 'I am looking for a custom black clay dinner set for 6. Could you share a quote?', 'pending').lastInsertRowid;
  insertReqMsg.run(req2, 2, 'I am looking for a custom black clay dinner set for 6. Could you share a quote?');

  const req3 = insertReq.run(1, 4, 6, 'Namaste Raghavendra ji, can you weave the Madder Ikat Stole with a slightly wider zari border for a family gift?', 'pending').lastInsertRowid;
  insertReqMsg.run(req3, 1, 'Namaste Raghavendra ji, can you weave the Madder Ikat Stole with a slightly wider zari border for a family gift?');

  db.close();
  console.log('Database seeded with sample data, multi-photo gallery, and request chat messages!');
}

initDb();
seed();
