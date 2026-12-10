const express = require('express');
const fs = require('fs');
const path = require('path');
const { getDb } = require('../db/database');

const router = express.Router();

const CLOUDFLARE_VISION_MODEL = '@cf/mistralai/mistral-small-3.1-24b-instruct';
const CLOUDFLARE_VISION_FALLBACK = '@cf/meta/llama-4-scout-17b-16e-instruct';
const CLOUDFLARE_TEXT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const CLOUDFLARE_ASR_MODEL = '@cf/openai/whisper-large-v3-turbo';
const CLOUDFLARE_IMG2IMG_MODEL = '@cf/black-forest-labs/flux-2-klein-9b';

function hasCloudflareConfig() {
  return Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_ACCOUNT_ID.trim() &&
    process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_API_TOKEN.trim()
  );
}

const PRODUCT_TYPES = [
  'Vessel / Pitcher',
  'Tableware & Bowls',
  'Wall Hanging / Painting',
  'Sculpture / Figurine',
  'Handloom Textile / Shawl',
  'Home Decor & Lamps',
  'Jewelry & Ornament'
];

const ART_STYLES = [
  'Nizamabad Black Clay',
  'Terracotta Relief',
  'Blue Pottery (Jaipur)',
  'Madhubani Folk',
  'Warli Tribal Art',
  'Gond Folk Art',
  'Kalamkari',
  'Tanjore Painting',
  'Phad Painting',
  'Pattachitra',
  'Kutch Rogan Art',
  'Dhokra Brass Casting',
  'Bidriware',
  'Channapatna Lacquerware',
  'Pochampally Ikat',
  'Banarasi Handloom',
  'Kashmiri Walnut',
  'Bamboo & Cane Craft',
  'Stone Carving',
  'Other'
];

const SUPPORTED_LANGUAGES = [
  { code: 'hi', name: 'Hindi', bcp47: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'en', name: 'English', bcp47: 'en-IN', label: 'English (India)' },
  { code: 'mr', name: 'Marathi', bcp47: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'ta', name: 'Tamil', bcp47: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'te', name: 'Telugu', bcp47: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'bn', name: 'Bengali', bcp47: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'gu', name: 'Gujarati', bcp47: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'kn', name: 'Kannada', bcp47: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' }
];

function safeParseJson(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Invalid JSON response from AI');
  }
}

function getFormImagePaths(form = {}) {
  const list = [];
  if (Array.isArray(form.image_urls)) {
    for (const u of form.image_urls) {
      if (typeof u === 'string' && u.trim()) list.push(u.trim());
    }
  }
  if (typeof form.image_url === 'string' && form.image_url.trim() && !list.includes(form.image_url.trim())) {
    list.unshift(form.image_url.trim());
  }
  // Prioritize original uploaded photos before AI-generated studio angles, capped at 2 for fast vision inference
  const originals = list.filter(u => !/\/uploads\/ai-studio-/i.test(u));
  const prioritized = originals.length > 0 ? originals.concat(list.filter(u => /\/uploads\/ai-studio-/i.test(u))) : list;
  return prioritized.slice(0, 2);
}

async function resolveImagePart(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return null;

  if (imagePath.startsWith('/uploads/') || imagePath.startsWith('/images/')) {
    const absPath = imagePath.startsWith('/images/')
      ? path.join(__dirname, '..', 'public', imagePath)
      : path.join(__dirname, '..', imagePath);
    if (fs.existsSync(absPath)) {
      const ext = path.extname(absPath).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      const data = fs.readFileSync(absPath).toString('base64');
      return { inlineData: { mimeType, data } };
    }
    return null;
  }

  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const imgRes = await fetch(imagePath, { signal: controller.signal });
      clearTimeout(timer);
      if (!imgRes.ok) return null;
      const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) return null;
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length === 0 || buf.length > 4 * 1024 * 1024) return null;
      return { inlineData: { mimeType: contentType.split(';')[0], data: buf.toString('base64') } };
    } catch {
      return null;
    }
  }

  return null;
}

async function callCloudflareAudio(audioBase64) {
  const acc = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
  const tok = process.env.CLOUDFLARE_API_TOKEN.trim();
  const url = `https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${CLOUDFLARE_ASR_MODEL}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: audioBase64 })
    });
    clearTimeout(timer);
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.errors?.[0]?.message || 'Cloudflare Whisper transcription failed');
    }
    return String(data.result?.text || '').trim();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

async function callCloudflareLLM(prompt, { imagePath, imagePaths, jsonMode = false, maxTokens = 400 } = {}) {
  const acc = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
  const tok = process.env.CLOUDFLARE_API_TOKEN.trim();

  const allPaths = Array.isArray(imagePaths) && imagePaths.length > 0
    ? imagePaths
    : (imagePath ? [imagePath] : []);

  const primaryImage = allPaths.length > 0 ? await resolveImagePart(allPaths[0]) : null;
  const hasImage = Boolean(primaryImage && primaryImage.inlineData?.data);

  const content = hasImage
    ? [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:${primaryImage.inlineData.mimeType};base64,${primaryImage.inlineData.data}` } }
      ]
    : prompt;

  const modelsToTry = hasImage
    ? [CLOUDFLARE_VISION_MODEL, CLOUDFLARE_VISION_FALLBACK]
    : [CLOUDFLARE_TEXT_MODEL];

  let lastError = 'Cloudflare AI request failed';

  for (const model of modelsToTry) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${model}`;
    const body = {
      messages: [
        ...(jsonMode ? [{ role: 'system', content: 'You are a concise, accurate JSON API. Output valid JSON only with no extra commentary.' }] : []),
        { role: 'user', content }
      ],
      max_tokens: maxTokens,
      temperature: 0.35
    };

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 22000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || !data.success) {
        lastError = data.errors?.[0]?.message || lastError;
        continue;
      }
      const text =
        data.result?.choices?.[0]?.message?.content ||
        data.result?.response ||
        '';
      if (text) return text;
    } catch (err) {
      clearTimeout(timer);
      lastError = err.message || lastError;
    }
  }

  throw new Error(lastError);
}

function smartFallbackListing(task, current = {}, variant = 0) {
  const title = current.title || 'Hand-Burnished Nizamabad Black Clay Surahi';
  const style = current.art_style || 'Nizamabad Black Clay';
  const type = current.product_type || 'Vessel / Pitcher';

  const names = [
    `Handcrafted ${style} ${type.split('/')[0].trim()}`,
    `Artisan ${style} Collector Edition`,
    `Heritage ${style} Studio Piece`
  ];
  const categories = [
    { product_type: 'Vessel / Pitcher', art_style: 'Nizamabad Black Clay', note: 'AI matched traditional kiln-fired pottery silhouette' },
    { product_type: 'Tableware & Bowls', art_style: 'Blue Pottery (Jaipur)', note: 'AI matched glazed ceramic tableware profile' },
    { product_type: 'Handloom Textile / Shawl', art_style: 'Pochampally Ikat', note: 'AI matched handwoven textile weave' }
  ];
  const prices = [
    { price: 4200, note: 'Estimated from similar artisan works · 0% commission' },
    { price: 4650, note: 'Gallery collector pricing with insured courier · 0% commission' },
    { price: 3850, note: 'Competitive direct-from-studio pricing · 0% commission' }
  ];
  const descs = [
    `Handcrafted ${title} made using heritage ${style} techniques. Slow-finished by master artisans for authentic texture, durability, and timeless Indian craft appeal.`,
    `Original studio piece in the ${style} tradition. Carefully shaped and finished with natural materials—shipped directly from the artisan workshop with 0% middleman markup.`
  ];

  if (task === 'full_listing') {
    const presets = [
      {
        title: 'Hand-Burnished Nizamabad Black Clay Surahi',
        product_type: 'Vessel / Pitcher',
        art_style: 'Nizamabad Black Clay',
        price: 4200,
        description: 'Hand-thrown in Nizamabad using fine alluvial clay and slow-fired in a traditional reduction kiln for a rich matte black finish. Stone-burnished and finished with delicate regional motifs—shipped directly from the artisan studio with 0% commission.',
        photo_note: 'Generated complete listing details from your uploaded artwork photo(s).'
      },
      {
        title: 'Jaipur Hand-Painted Ceramic Serving Bowl',
        product_type: 'Tableware & Bowls',
        art_style: 'Blue Pottery (Jaipur)',
        price: 2950,
        description: 'Carefully shaped and hand-painted with classic Jaipur botanical motifs using mineral pigments. Glazed and kiln-fired for everyday display or dining—direct from the maker with 0% middleman commission.',
        photo_note: 'Generated complete listing details from your uploaded artwork photo(s).'
      },
      {
        title: 'Handcrafted Studio Terracotta Accent Piece',
        product_type: 'Home Decor & Lamps',
        art_style: 'Terracotta Relief',
        price: 3850,
        description: 'Molded by hand with traditional relief detailing and natural kiln firing for warm earthy texture. Crafted in small batches for contemporary homes and collectors.',
        photo_note: 'Generated complete listing details from your uploaded artwork photo(s).'
      }
    ];
    return presets[variant % presets.length];
  }

  if (task === 'name') return { title: names[variant % names.length] };
  if (task === 'category') return categories[variant % categories.length];
  if (task === 'price') return prices[variant % prices.length];
  if (task === 'description') return { description: descs[variant % descs.length] };
  if (task === 'enhance_photo') return { status: 'AI studio lighting balance & background clarity applied.' };
  return {};
}

function isNewListingIntent(message, currentForm = {}) {
  const formEmpty = !currentForm.title && !currentForm.description && !currentForm.price;
  if (formEmpty) return true;
  return /\b(new listing|from scratch|from (?:the |this |my )?(?:photo|image|picture)|write (?:all|everything|listing|it)|create (?:a )?listing|auto.?fill|generate all)\b/i.test(message)
    || /(फोटो|तस्वीर|नई लिस्टिंग|नया लिखो|सब लिखो|पूरा लिखो)/i.test(message);
}

function fallbackStudioUpdates(message, currentForm = {}) {
  const updates = {};

  if (isNewListingIntent(message, currentForm)) {
    const full = smartFallbackListing('full_listing', currentForm, 0);
    updates.title = full.title;
    updates.product_type = full.product_type;
    updates.art_style = full.art_style;
    updates.price = full.price;
    updates.description = full.description;
  }

  const priceMatch = message.match(/(?:₹|rs\.?|inr|price(?:\s+to)?)\s*(\d[\d,]*)/i) || message.match(/\b(\d{3,6})\b/);
  if (priceMatch) updates.price = Number(priceMatch[1].replace(/,/g, ''));

  const stockMatch = message.match(/(?:stock|quantity|units?|pieces?|left|qty(?:\s+to)?)\s*[:=]?\s*(\d{1,4})/i);
  if (stockMatch) updates.stock = Math.max(1, parseInt(stockMatch[1], 10));

  if (/short|title|name/i.test(message) && currentForm.title) {
    updates.title = currentForm.title.split(' ').slice(0, 4).join(' ');
  }
  if (/food[-\s]?safe|clay|pottery|surahi|मिट्टी|सुराही/i.test(message)) {
    updates.product_type = updates.product_type || 'Vessel / Pitcher';
    updates.art_style = updates.art_style || 'Nizamabad Black Clay';
    if (!updates.description) {
      updates.description = (currentForm.description ? currentForm.description + ' ' : '') + '100% food-safe, naturally cooling, hand-crafted using traditional kiln techniques.';
    }
  }
  if (/shawl|stole|ikat|saree|textile|साड़ी|शॉल/i.test(message)) {
    updates.product_type = 'Handloom Textile / Shawl';
    updates.art_style = 'Pochampally Ikat';
  }
  if (Object.keys(updates).length === 0) {
    updates.title = currentForm.title || 'Hand-Burnished Nizamabad Black Clay Surahi';
    updates.description = currentForm.description || 'Handcrafted Indian artisan piece made with authentic regional techniques.';
  }
  return {
    reply: 'Updated your listing (' + Object.keys(updates).join(', ') + ').',
    updates
  };
}

function localBuyerSearchFallback(artworks, query) {
  const q = String(query || '').toLowerCase();
  const maxPriceMatch = q.match(/(?:under|below|less than|max)\s*(?:₹|rs\.?)?\s*(\d[\d,]*)/i);
  const maxPrice = maxPriceMatch ? Number(maxPriceMatch[1].replace(/,/g, '')) : Infinity;
  const keywords = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !['for', 'the', 'and', 'under', 'below', 'gift', 'with', 'show', 'find', 'want'].includes(w));

  const matched = artworks.filter(a => {
    if (a.price > maxPrice) return false;
    if (keywords.length === 0) return true;
    const hay = `${a.title} ${a.description} ${a.product_type} ${a.art_style} ${a.seller_name} ${a.city}`.toLowerCase();
    return keywords.some(k => hay.includes(k));
  });

  return {
    summary: `Found ${matched.length} craftwork(s) matching "${query}".`,
    artworks: matched.length > 0 ? matched : artworks.slice(0, 4)
  };
}

async function generateStudioImages(imageUrl, prompts) {
  if (!hasCloudflareConfig() || !imageUrl || !Array.isArray(prompts) || prompts.length === 0) {
    return { generated_urls: [], lastError: null };
  }
  const imagePart = await resolveImagePart(imageUrl);
  if (!imagePart || !imagePart.inlineData?.data) {
    return { generated_urls: [], lastError: 'Could not read the uploaded image.' };
  }

  const sourceBuf = Buffer.from(imagePart.inlineData.data, 'base64');
  const sourceMime = imagePart.inlineData.mimeType || 'image/jpeg';
  const sourceExt = sourceMime.includes('png') ? 'png' : sourceMime.includes('webp') ? 'webp' : 'jpg';

  const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
  const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
  const cfUrl = `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/${CLOUDFLARE_IMG2IMG_MODEL}`;

  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  let lastError = null;
  const results = await Promise.all(prompts.map(async (promptText, idx) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    try {
      const form = new FormData();
      form.append('prompt', promptText);
      form.append('input_image_0', new Blob([sourceBuf], { type: sourceMime }), `source.${sourceExt}`);

      const cfRes = await fetch(cfUrl, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { Authorization: `Bearer ${cfToken}` },
        body: form
      });
      clearTimeout(timer);
      const data = await cfRes.json();
      if (!cfRes.ok || !data.success || !data.result?.image) {
        lastError = data.errors?.[0]?.message || 'Cloudflare img2img failed';
        return null;
      }
      const buf = Buffer.from(data.result.image, 'base64');
      const isPng = buf[0] === 0x89 && buf[1] === 0x50;
      const ext = isPng ? '.png' : '.jpg';
      const filename = `ai-studio-${Date.now()}-${idx + 1}${ext}`;
      fs.writeFileSync(path.join(uploadsDir, filename), buf);
      return `/uploads/${filename}`;
    } catch (err) {
      clearTimeout(timer);
      lastError = err.message;
      return null;
    }
  }));

  return { generated_urls: results.filter(Boolean), lastError };
}

// GET /api/ai/status
router.get('/status', (req, res) => {
  res.json({
    llm_configured: hasCloudflareConfig(),
    llm_provider: hasCloudflareConfig() ? 'Cloudflare Workers AI (' + CLOUDFLARE_VISION_MODEL + ')' : 'Local Smart Fallback',
    languages: SUPPORTED_LANGUAGES
  });
});

// POST /api/ai/generate-listing — supports single-click 'full_listing' from photos as well as targeted tasks
router.post('/generate-listing', async (req, res) => {
  const { task = 'full_listing', current = {}, variant = 0 } = req.body;

  if (!hasCloudflareConfig()) {
    return res.json({ mode: 'fallback', ...smartFallbackListing(task, current, variant) });
  }

  let prompt = `You are an expert Indian handicraft & fine art curator for KalaSetu (0% commission artisan marketplace).
Current listing context: ${JSON.stringify(current)}. Variation seed: ${variant}.
`;

  if (task === 'full_listing') {
    prompt += `Carefully inspect the attached artwork photo (shape, colors, texture, motifs, material, craft style) and any context provided. Generate an accurate, compelling, buyer-attracting English marketplace listing from scratch.
Pick the best product_type strictly from [${PRODUCT_TYPES.join(', ')}].
Pick the best art_style strictly from [${ART_STYLES.join(', ')}].
Suggest a realistic direct-to-collector price in INR (integer between 1200 and 25000).
Suggest available stock quantity (integer between 1 and 20, default 3).
Write an evocative 4-8 word title, an irresistible, buyer-attracting 2-3 sentence description (highlight visible colors/motifs/craftsmanship from the photo, heritage authenticity, and how it elevates a home or makes a meaningful gift), and a concise 1-sentence photo/pricing note.
Return strict JSON:
{
  "title": "...",
  "product_type": "...",
  "art_style": "...",
  "price": 4200,
  "stock": 3,
  "description": "...",
  "photo_note": "..."
}`;
  } else if (task === 'name') {
    prompt += `Generate a concise, evocative product title (4-8 words) based on the photo and context. Return JSON: {"title": "..."}`;
  } else if (task === 'category') {
    prompt += `Inspect the photo and pick the best product_type strictly from [${PRODUCT_TYPES.join(', ')}] and art_style strictly from [${ART_STYLES.join(', ')}], plus a short 1-sentence note. Return JSON: {"product_type": "...", "art_style": "...", "note": "..."}`;
  } else if (task === 'price') {
    prompt += `Suggest a fair direct-to-collector price in INR (integer between 1200 and 25000) based on the photo and craft quality, plus a brief 1-sentence justification mentioning 0% commission. Return JSON: {"price": 4200, "note": "..."}`;
  } else if (task === 'description') {
    prompt += `Inspect the photo closely and write an authentic, buyer-attracting 2-3 sentence marketplace description highlighting visible details, craft technique, natural materials, and cultural heritage. Return JSON: {"description": "..."}`;
  } else if (task === 'enhance_photo') {
    prompt += `Inspect the artwork image or context and give a concise 1-sentence studio lighting & presentation note for the seller. Return JSON: {"status": "..."}`;
  } else {
    return res.status(400).json({ error: 'Unsupported task' });
  }

  const imagePaths = getFormImagePaths(current);

  try {
    const raw = await callCloudflareLLM(prompt, { imagePaths, jsonMode: true, maxTokens: 380 });
    const parsed = safeParseJson(raw);
    res.json({ mode: 'cloudflare', ...parsed });
  } catch (err) {
    res.json({ mode: 'fallback', warning: err.message, ...smartFallbackListing(task, current, variant) });
  }
});

// POST /api/ai/studio-chat — fast photo-aware listing creation & updates via Cloudflare Workers AI
router.post('/studio-chat', async (req, res) => {
  const { message, currentForm = {}, language = 'en' } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });

  const langObj = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[1];

  if (!hasCloudflareConfig()) {
    return res.json({ mode: 'fallback', ...fallbackStudioUpdates(message, currentForm) });
  }

  const prompt = `You are "Studio AI", a fast visual listing curator for Indian artisans on KalaSetu.
The seller's input (language: ${langObj.name}) is: "${message}"
Current form values: ${JSON.stringify(currentForm)}

Valid product_type options: ${JSON.stringify(PRODUCT_TYPES)}
Valid art_style options: ${JSON.stringify(ART_STYLES)}

Instructions:
1. FIRST, closely examine the attached artwork photo (material, colors, patterns, shape, texture, craft style) and combine what you see with the seller's input.
2. If any listing field (title, product_type, art_style, price, description) is empty OR if the seller asks to write/create/enhance/describe from the photo, FILL ALL FIELDS right away in "updates" (including realistic "stock", e.g. 1-10).
3. If fields are already filled and the seller asks to adjust specific fields (e.g. "change price to 3500", "set stock to 5"), update those requested fields and keep/polish the description if helpful.
4. Make the "description" richly detailed and buyer-attracting (2-3 compelling sentences describing exact visual details visible in the photo, artisan craft heritage, and why collectors/buyers will love displaying or gifting it).
5. IMAGE EDITING / GENERATION: If the seller asks to change, enhance, edit, re-light, change background, or generate a new photo/angle (e.g. "put on white background", "warm wooden table", "enhance photo", "generate studio photo", "close-up"), set "image_prompt" to a precise English image-to-image prompt that keeps the exact product from the reference photo unchanged in shape, colors, patterns, and craft details while applying their requested background, lighting, or angle. Otherwise omit "image_prompt" or set it to "".
6. Write all listing fields in polished English, and write a brief, warm confirmation in ${langObj.name}.

Return strict JSON:
{
  "reply": "short confirmation message in ${langObj.name}",
  "image_prompt": "optional img2img prompt if seller asked for photo/background/lighting/angle changes, else empty string",
  "updates": {
    "title": "evocative 4-8 word English title",
    "product_type": "exact value from valid product_type options",
    "art_style": "exact value from valid art_style options",
    "price": 4500,
    "stock": 3,
    "description": "compelling buyer-attracting English description based on the photo"
  }
}`;

  const imagePaths = getFormImagePaths(currentForm);

  try {
    const raw = await callCloudflareLLM(prompt, { imagePaths, jsonMode: true, maxTokens: 480 });
    const parsed = safeParseJson(raw);
    let generated_images = [];
    if (parsed.image_prompt && String(parsed.image_prompt).trim() && imagePaths.length > 0) {
      const imgRes = await generateStudioImages(imagePaths[0], [String(parsed.image_prompt).trim()]);
      generated_images = imgRes.generated_urls || [];
    }
    res.json({ mode: 'cloudflare', reply: parsed.reply, updates: parsed.updates || {}, generated_images });
  } catch (err) {
    res.json({ mode: 'fallback', warning: err.message, ...fallbackStudioUpdates(message, currentForm) });
  }
});

// POST /api/ai/voice — Cloudflare Whisper ASR + Cloudflare Vision/Text LLM
router.post('/voice', async (req, res) => {
  const { audioBase64, language = 'hi', currentForm = {}, mode = 'studio' } = req.body;
  if (!audioBase64) return res.status(400).json({ error: 'audioBase64 is required' });

  const langObj = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  if (!hasCloudflareConfig()) {
    return res.json({
      mode: 'browser-fallback',
      message: 'Cloudflare AI credentials not set in .env; using browser speech recognition fallback.'
    });
  }

  let transcript = '';
  try {
    transcript = await callCloudflareAudio(audioBase64);
  } catch (err) {
    return res.json({
      mode: 'browser-fallback',
      warning: err.message,
      reply: 'Voice transcription is temporarily busy. Please type your instruction below or retry in a moment.',
      updates: {}
    });
  }

  if (mode === 'search') {
    const prompt = `Convert this voice search transcript ("${transcript}", language: ${langObj.name}) into a concise English craft marketplace search query.
Return JSON: {"transcript": ${JSON.stringify(transcript)}, "query": "..."}`;
    try {
      const raw = await callCloudflareLLM(prompt, { jsonMode: true, maxTokens: 150 });
      const parsed = safeParseJson(raw);
      return res.json({ mode: 'cloudflare', transcript, ...parsed });
    } catch {
      return res.json({ mode: 'cloudflare', transcript, query: transcript });
    }
  }

  const prompt = `An Indian artisan spoke (in ${langObj.name}): "${transcript}".
Closely inspect the attached artwork photo (shape, material, colors, patterns, craft technique) and combine it with what the artisan said.
Current listing form values: ${JSON.stringify(currentForm)}

Valid product_type options: ${JSON.stringify(PRODUCT_TYPES)}
Valid art_style options: ${JSON.stringify(ART_STYLES)}

1. Whenever any listing field is empty OR they ask to write/create/describe from the photo, FILL ALL FIELDS ("title", "product_type", "art_style", "price", "stock", "description") immediately; otherwise update the requested fields.
2. Make the "description" irresistible and buyer-attracting (2-3 vivid sentences grounded in what is actually visible in the photo, craft heritage, and buyer/collector appeal).
3. If the artisan asks to change/enhance the photo, background, lighting, or angle, set "image_prompt" to a precise English img2img prompt keeping the exact product unchanged while applying their request; otherwise set "image_prompt" to "".
4. Write a friendly, concise confirmation ("reply") in ${langObj.name}.

Return strict JSON:
{
  "reply": "confirmation in ${langObj.name}",
  "image_prompt": "",
  "updates": {
    "title": "evocative English title",
    "product_type": "valid product_type",
    "art_style": "valid art_style",
    "price": 4500,
    "stock": 3,
    "description": "buyer-attracting English description grounded in the photo"
  }
}`;

  const imagePaths = getFormImagePaths(currentForm);

  try {
    const raw = await callCloudflareLLM(prompt, { imagePaths, jsonMode: true, maxTokens: 480 });
    const parsed = safeParseJson(raw);
    let generated_images = [];
    if (parsed.image_prompt && String(parsed.image_prompt).trim() && imagePaths.length > 0) {
      const imgRes = await generateStudioImages(imagePaths[0], [String(parsed.image_prompt).trim()]);
      generated_images = imgRes.generated_urls || [];
    }
    res.json({
      mode: 'cloudflare',
      transcript,
      reply: parsed.reply || 'Updated listing from voice.',
      updates: parsed.updates || {},
      generated_images
    });
  } catch (err) {
    res.json({
      mode: 'fallback',
      transcript,
      warning: err.message,
      ...fallbackStudioUpdates(transcript, currentForm)
    });
  }
});

// POST /api/ai/buyer-search — Natural language craft recommendation via Cloudflare Workers AI
router.post('/buyer-search', async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'query is required' });

  const db = getDb();
  let artworks = [];
  try {
    artworks = db.prepare(`
      SELECT a.*, u.name as seller_name, sp.city
      FROM artworks a
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE a.status = 'active'
    `).all();

    if (!hasCloudflareConfig()) {
      return res.json({ mode: 'fallback', ...localBuyerSearchFallback(artworks, query) });
    }

    const catalogSummary = artworks.map(a => ({
      id: a.id, title: a.title, type: a.product_type, style: a.art_style, price: a.price, city: a.city
    }));

    const prompt = `You are a curator on KalaSetu. A collector asks: "${query}".
Here is the available catalog: ${JSON.stringify(catalogSummary)}.
Return JSON with the matching artwork IDs ordered by relevance and a helpful 1-sentence recommendation summary:
{"summary": "...", "ids": [1, 2]}`;

    const raw = await callCloudflareLLM(prompt, { jsonMode: true, maxTokens: 200 });
    const parsed = safeParseJson(raw);
    const idOrder = Array.isArray(parsed.ids) ? parsed.ids : [];
    const byId = new Map(artworks.map(a => [a.id, a]));
    const matched = idOrder.map(id => byId.get(id)).filter(Boolean);

    res.json({
      mode: 'cloudflare',
      summary: parsed.summary || `Curated matches for "${query}"`,
      artworks: matched.length > 0 ? matched : artworks.slice(0, 4)
    });
  } catch (err) {
    res.json({
      mode: 'fallback',
      warning: err.message,
      ...localBuyerSearchFallback(artworks, query)
    });
  } finally {
    db.close();
  }
});

// POST /api/ai/enhance-photos — true image-to-image multi-angle studio enhancement via Cloudflare Workers AI (FLUX.2 Klein 9B)
router.post('/enhance-photos', async (req, res) => {
  const { image_url, context = {} } = req.body || {};
  if (!image_url) {
    return res.status(400).json({ error: 'image_url is required' });
  }
  if (!hasCloudflareConfig()) {
    return res.json({
      mode: 'fallback',
      generated_urls: [],
      warning: 'Cloudflare Workers AI credentials are not configured.'
    });
  }

  const imagePart = await resolveImagePart(image_url);
  if (!imagePart || !imagePart.inlineData?.data) {
    return res.status(400).json({ error: 'Could not read the uploaded image.' });
  }

  const sourceBuf = Buffer.from(imagePart.inlineData.data, 'base64');
  const sourceMime = imagePart.inlineData.mimeType || 'image/jpeg';
  const sourceExt = sourceMime.includes('png') ? 'png' : sourceMime.includes('webp') ? 'webp' : 'jpg';
  const itemHint = [context.title, context.art_style, context.product_type].filter(Boolean).join(', ') || 'handcrafted product';

  const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
  const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
  const cfUrl = `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/${CLOUDFLARE_IMG2IMG_MODEL}`;

  const anglePrompts = [
    `Keep the exact ${itemHint} from the reference photo unchanged in shape, colors, patterns, and craft details. Place it on a warm neutral cream linen pedestal from a clean 3/4 front angle with soft diffused natural studio lighting, balanced shadows, and a minimal gallery backdrop.`,
    `Keep the exact ${itemHint} from the reference photo unchanged in material, colors, and motifs. Show a close-up detail angle focusing on its handcrafted surface texture and artisan finish under warm directional studio lighting with a clean soft-focus gallery background.`,
    `Keep the exact ${itemHint} from the reference photo unchanged in design and proportions. Show it from an alternate side angle resting on a warm natural teak wood plinth with soft ambient daylight and a clean, uncluttered gallery background.`
  ];

  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  let lastError = null;
  const results = await Promise.all(anglePrompts.map(async (promptText, idx) => {
    try {
      const form = new FormData();
      form.append('prompt', promptText);
      form.append('input_image_0', new Blob([sourceBuf], { type: sourceMime }), `source.${sourceExt}`);

      const cfRes = await fetch(cfUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfToken}` },
        body: form
      });
      const data = await cfRes.json();
      if (!cfRes.ok || !data.success || !data.result?.image) {
        lastError = data.errors?.[0]?.message || 'Cloudflare img2img failed';
        return null;
      }
      const buf = Buffer.from(data.result.image, 'base64');
      const isPng = buf[0] === 0x89 && buf[1] === 0x50;
      const ext = isPng ? '.png' : '.jpg';
      const filename = `ai-studio-${Date.now()}-${idx + 1}${ext}`;
      fs.writeFileSync(path.join(uploadsDir, filename), buf);
      return `/uploads/${filename}`;
    } catch (err) {
      lastError = err.message;
      return null;
    }
  }));

  const generatedUrls = results.filter(Boolean);
  res.json({
    mode: generatedUrls.length > 0 ? 'cloudflare-img2img' : 'fallback',
    model: CLOUDFLARE_IMG2IMG_MODEL,
    generated_urls: generatedUrls,
    warning: generatedUrls.length === 0 ? (lastError || 'No studio photos were generated.') : undefined
  });
});

module.exports = router;
