import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

const MAX_PHOTOS = 8;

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

const LANGUAGES = [
  { code: 'hi', bcp: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'en', bcp: 'en-IN', label: 'English (India)' },
  { code: 'mr', bcp: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'ta', bcp: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'te', bcp: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'bn', bcp: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'gu', bcp: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'kn', bcp: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' }
];

export default function SellerAddArtworkPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editArtworkId = searchParams.get('id');
  const { user, isLoggedIn, syncSellerHeader } = useAuth();

  const [images, setImages] = useState([]);
  const [title, setTitle] = useState('');
  const [productType, setProductType] = useState('');
  const [artStyle, setArtStyle] = useState('');
  const [customArtStyle, setCustomArtStyle] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [description, setDescription] = useState('');

  const [photoStatus, setPhotoStatus] = useState('Select one or more files or drag & drop photos here (up to 8).');
  const [dragActive, setDragActive] = useState(false);
  const [aiEnhancing, setAiEnhancing] = useState(false);
  const [variant, setVariant] = useState(0);
  const [aiStatusInfo, setAiStatusInfo] = useState({ llm_configured: false });
  const [publishNotice, setPublishNotice] = useState('');

  // Studio AI Chat + Voice state
  const [voiceLang, setVoiceLang] = useState('hi');
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState([
    {
      from: 'ai',
      text: 'Upload your photo(s), then tell me or tap the mic to write a brand-new listing from your photo (e.g. "Write a complete listing from this photo")—or ask me to change any detail or background/lighting.'
    }
  ]);

  // Camera capture modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraFacing, setCameraFacing] = useState('environment');
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraStreamRef = useRef(null);

  const fileInputRef = useRef(null);
  const cameraFileRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const speechRecRef = useRef(null);
  const chatLogRef = useRef(null);

  const applyStyleValue = useCallback((val) => {
    if (!val) {
      setArtStyle('');
      setCustomArtStyle('');
      return;
    }
    if (ART_STYLES.includes(val)) {
      setArtStyle(val);
      setCustomArtStyle('');
    } else {
      setArtStyle('Other');
      setCustomArtStyle(val);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn || user?.role !== 'seller') {
      navigate('/seller-login.html');
      return;
    }
    syncSellerHeader();
    api
      .getAiStatus()
      .then((info) => setAiStatusInfo(info))
      .catch(() => {});

    if (editArtworkId) {
      api
        .getArtwork(editArtworkId)
        .then((data) => {
          const art = data.artwork;
          document.title = `KalaSetu Seller — Edit ${art.title}`;
          setTitle(art.title || '');
          setProductType(art.product_type || '');
          applyStyleValue(art.art_style || '');
          setPrice(art.price ?? '');
          setStock(art.stock !== undefined && art.stock !== null ? String(art.stock) : '1');
          setDescription(art.description || '');
          const imgs = art.images?.length ? art.images : art.image_url ? [art.image_url] : [];
          setImages(imgs.slice(0, MAX_PHOTOS));
        })
        .catch((err) => setPhotoStatus('Could not load artwork: ' + err.message));
    }
  }, [isLoggedIn, user, editArtworkId, navigate, syncSellerHeader, applyStyleValue]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function getSelectedArtStyle() {
    if (artStyle === 'Other' && customArtStyle.trim()) return customArtStyle.trim();
    return artStyle;
  }

  function getFormContext(overrideImages) {
    const imgs = overrideImages || images;
    return {
      title: title.trim(),
      product_type: productType,
      art_style: getSelectedArtStyle(),
      price,
      stock,
      description: description.trim(),
      image_url: imgs[0] || null,
      image_urls: imgs
    };
  }

  function applyUpdates(u) {
    if (!u) return;
    if (u.title) setTitle(u.title);
    if (u.product_type) setProductType(u.product_type);
    if (u.art_style) applyStyleValue(u.art_style);
    if (u.price) setPrice(String(u.price));
    if (u.stock !== undefined && u.stock !== null) setStock(String(u.stock));
    if (u.description) setDescription(u.description);
  }

  async function uploadFiles(fileList) {
    const valid = Array.from(fileList || []).filter((f) => f.type && f.type.startsWith('image/'));
    if (valid.length === 0) return;
    const slots = MAX_PHOTOS - images.length;
    if (slots <= 0) {
      setPhotoStatus(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }
    const batch = valid.slice(0, slots);
    setPhotoStatus(`Uploading ${batch.length} photo(s)...`);
    try {
      const urls = await api.uploadMultipleImages(batch);
      setImages((prev) => [...prev, ...urls].slice(0, MAX_PHOTOS));
      setPhotoStatus(`Uploaded ${urls.length} photo(s). Click "Enhance with AI" or chat with Studio AI!`);
    } catch (err) {
      setPhotoStatus('Upload failed: ' + err.message);
    }
  }

  // Camera capture handlers
  function stopCamera() {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  async function startCamera(facing) {
    setCameraError('');
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        cameraStreamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err2) {
        closeCamera();
        setPhotoStatus(`Camera unavailable (${err2.message}). Opening file/camera picker...`);
        cameraFileRef.current?.click();
      }
    }
  }

  async function openCamera() {
    if (images.length >= MAX_PHOTOS) {
      setPhotoStatus(`Maximum ${MAX_PHOTOS} photos reached.`);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraFileRef.current?.click();
      return;
    }
    setCameraOpen(true);
    setTimeout(() => startCamera(cameraFacing), 50);
  }

  function closeCamera() {
    stopCamera();
    setCameraOpen(false);
  }

  async function switchCamera() {
    const next = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(next);
    await startCamera(next);
  }

  function captureSnapshot() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera is still warming up—please wait a moment.');
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        closeCamera();
        const file = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        await uploadFiles([file]);
      },
      'image/jpeg',
      0.92
    );
  }

  async function runEnhanceWithAi() {
    if (images.length === 0) {
      setPhotoStatus('Please upload at least one photo first.');
      return;
    }
    setAiEnhancing(true);
    setPhotoStatus('AI is inspecting your photo to generate studio angles, lighting, and listing details...');
    try {
      const ctx = getFormContext();
      const v = variant;
      setVariant((n) => n + 1);

      const photoPromise = api.aiEnhancePhotos(images[0], ctx).catch((err) => ({ generated_urls: [], warning: err.message }));
      const res = await api.aiGenerateListing('full_listing', ctx, v);
      applyUpdates(res);
      setPhotoStatus('Listing details filled from photo! Finishing AI studio angle photos...');

      const photoRes = await photoPromise;
      let addedCount = 0;
      if (Array.isArray(photoRes?.generated_urls) && photoRes.generated_urls.length > 0) {
        setImages((prev) => {
          const remaining = Math.max(0, MAX_PHOTOS - prev.length);
          const toAdd = photoRes.generated_urls.slice(0, remaining);
          addedCount = toAdd.length;
          return [...prev, ...toAdd];
        });
      }
      if (addedCount > 0) {
        setPhotoStatus(`Added ${addedCount} AI studio-lit angle photo(s) and auto-filled listing details!`);
        setMessages((m) => [
          ...m,
          { from: 'ai', text: `I generated ${addedCount} studio-lit multi-angle photo(s) with clean gallery lighting and drafted your complete listing!` }
        ]);
      } else {
        setPhotoStatus(res.photo_note || 'Listing auto-filled from your photo! Feel free to tweak or ask Studio AI.');
        setMessages((m) => [
          ...m,
          { from: 'ai', text: 'I generated a full listing from your uploaded photo(s). You can ask me to change any field or rewrite it anytime!' }
        ]);
      }
    } catch (err) {
      setPhotoStatus('AI generation failed: ' + err.message);
    } finally {
      setAiEnhancing(false);
    }
  }

  function speakConfirmation(text, bcp) {
    if ('speechSynthesis' in window && text) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = bcp || 'en-IN';
      window.speechSynthesis.speak(u);
    }
  }

  async function processStudioPrompt(text, displayText) {
    const langObj = LANGUAGES.find((l) => l.code === voiceLang) || LANGUAGES[1];
    setMessages((m) => [
      ...m,
      { from: 'seller', text: displayText || text },
      { from: 'ai', pending: true, text: images.length > 0 ? 'Inspecting your photo & updating listing...' : 'Drafting listing details...' }
    ]);
    setChatBusy(true);
    try {
      const res = await api.aiStudioChat(text, getFormContext(), voiceLang);
      applyUpdates(res.updates);
      if (Array.isArray(res.generated_images) && res.generated_images.length > 0) {
        setImages((prev) => {
          const remaining = Math.max(0, MAX_PHOTOS - prev.length);
          return [...prev, ...res.generated_images.slice(0, remaining)];
        });
        setPhotoStatus(`Added ${res.generated_images.length} AI-enhanced photo(s) from your Studio AI request!`);
      }
      const replyText = res.reply || 'Updated your artwork listing.';
      setMessages((m) => [...m.filter((b) => !b.pending), { from: 'ai', text: replyText }]);
      speakConfirmation(replyText, langObj.bcp);
    } catch (err) {
      setMessages((m) => [...m.filter((b) => !b.pending), { from: 'ai', text: 'Could not apply instruction: ' + err.message }]);
    } finally {
      setChatBusy(false);
    }
  }

  function handleChatSubmit(e) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatBusy) return;
    setChatInput('');
    processStudioPrompt(trimmed, trimmed);
  }

  async function toggleVoice() {
    const langObj = LANGUAGES.find((l) => l.code === voiceLang) || LANGUAGES[0];
    if (isRecording) {
      setIsRecording(false);
      if (speechRecRef.current) {
        try {
          speechRecRef.current.stop();
        } catch {}
        speechRecRef.current = null;
        return;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (aiStatusInfo.llm_configured && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const mr = new MediaRecorder(stream);
        mediaRecorderRef.current = mr;
        mr.ondataavailable = (ev) => {
          if (ev.data?.size > 0) audioChunksRef.current.push(ev.data);
        };
        mr.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
          setMessages((m) => [...m, { from: 'ai', pending: true, text: 'Listening to your voice & inspecting photo...' }]);
          try {
            const b64 = await api.blobToBase64(blob);
            const res = await api.aiVoice(b64, blob.type || 'audio/webm', voiceLang, getFormContext(), 'studio');
            applyUpdates(res.updates);
            if (Array.isArray(res.generated_images) && res.generated_images.length > 0) {
              setImages((prev) => [...prev, ...res.generated_images.slice(0, Math.max(0, MAX_PHOTOS - prev.length))]);
              setPhotoStatus(`Added ${res.generated_images.length} AI-enhanced photo(s) from your voice request!`);
            }
            const replyText = res.reply || 'Updated listing from voice.';
            setMessages((m) => [
              ...m.filter((b) => !b.pending),
              ...(res.transcript ? [{ from: 'seller', text: `[${voiceLang.toUpperCase()}] ${res.transcript}` }] : []),
              { from: 'ai', text: replyText }
            ]);
            speakConfirmation(replyText, langObj.bcp);
          } catch (err) {
            setMessages((m) => [...m.filter((b) => !b.pending), { from: 'ai', text: 'Voice error: ' + err.message }]);
          }
        };
        setIsRecording(true);
        mr.start();
        return;
      } catch {}
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setChatInput('Write a complete new listing from my uploaded photo.');
      setMessages((m) => [...m, { from: 'ai', text: 'Mic unavailable here—loaded a sample prompt. Click Apply!' }]);
      return;
    }
    const rec = new SpeechRecognition();
    speechRecRef.current = rec;
    rec.lang = langObj.bcp;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setIsRecording(false);
      speechRecRef.current = null;
      processStudioPrompt(spoken, `[${voiceLang.toUpperCase()}] ${spoken}`);
    };
    rec.onerror = () => {
      setIsRecording(false);
      speechRecRef.current = null;
    };
    rec.onend = () => {
      setIsRecording(false);
      speechRecRef.current = null;
    };
    setIsRecording(true);
    rec.start();
  }

  async function submitArtwork(status) {
    if (!title.trim() || !price) {
      alert('Please enter at least a Product Name and Price.');
      return;
    }
    const payload = {
      title: title.trim(),
      product_type: productType,
      art_style: getSelectedArtStyle(),
      price: Number(price),
      stock: stock ? Math.max(1, parseInt(stock, 10)) : 1,
      description: description.trim(),
      image_url: images[0] || '',
      image_urls: images,
      status
    };
    try {
      if (editArtworkId) {
        await api.updateArtwork(editArtworkId, payload);
      } else {
        await api.createArtwork(payload);
      }
      setPublishNotice(
        status === 'draft'
          ? 'Draft saved! Redirecting to your Listings...'
          : editArtworkId
            ? 'Artwork changes saved! Redirecting to Listings...'
            : 'Artwork published to KalaSetu marketplace with 0% commission! Redirecting...'
      );
      setTimeout(() => navigate('/seller-listings.html'), 900);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs border-b border-light-outline-variant pb-gutter-lg">
            <Link to="/seller-listings.html" className="inline-flex w-fit items-center gap-gutter-xs font-label text-label-sm text-light-primary hover:underline">
              <span className="material-symbols-outlined text-body-md">arrow_back</span>
              <span>Back to Listings</span>
            </Link>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
              {editArtworkId ? 'Edit Artwork' : 'Add New Artwork'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Upload photos or speak in your own language—KalaSetu AI helps fill every detail accurately in seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitArtwork('active');
              }}
              className="lg:col-span-7 flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm"
            >
              {/* 1. Photo Upload & Capture */}
              <section className="flex flex-col gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-lg text-light-on-surface">Artwork Photos</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {images.length} / {MAX_PHOTOS} photos
                    </span>
                  </div>
                  <p className="font-body text-label-sm text-light-on-surface-variant">
                    Upload multiple photos (angles, close-ups, lifestyle shots). The first photo is your cover image.
                  </p>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (e.dataTransfer?.files) uploadFiles(e.dataTransfer.files);
                  }}
                  className={`flex flex-col gap-gutter-md rounded-md border border-dashed p-gutter-md transition-colors ${
                    dragActive ? 'border-light-primary bg-light-surface-container' : 'border-light-outline-variant bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center gap-gutter-md">
                    <div className="relative flex h-36 w-full sm:w-44 shrink-0 items-center justify-center overflow-hidden rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
                      {images.length === 0 ? (
                        <div className="flex flex-col items-center gap-gutter-xs text-light-on-surface-variant p-gutter-sm text-center">
                          <span className="material-symbols-outlined text-headline-md">add_photo_alternate</span>
                          <span className="font-label text-label-sm">No photos yet</span>
                        </div>
                      ) : (
                        <>
                          <img src={images[0]} alt="Cover preview" className="h-full w-full object-contain" />
                          <span className="absolute left-2 top-2 rounded-full bg-light-primary px-2 py-0.5 font-mono text-mono-sm text-light-on-primary">
                            Cover
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            uploadFiles(e.target.files);
                            e.target.value = '';
                          }}
                        />
                        <input
                          ref={cameraFileRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={(e) => {
                            uploadFiles(e.target.files);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary px-gutter-md py-2 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                        >
                          <span className="material-symbols-outlined text-body-md">upload</span>
                          <span>Upload Photos</span>
                        </button>
                        <button
                          type="button"
                          id="capture-photo-btn"
                          onClick={openCamera}
                          className="inline-flex items-center gap-gutter-xs rounded-full border border-light-primary bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-sm text-light-primary hover:bg-light-primary hover:text-light-on-primary transition-colors"
                        >
                          <span className="material-symbols-outlined text-body-md">photo_camera</span>
                          <span>Capture Photo</span>
                        </button>
                      </div>
                      <p className="font-body text-label-sm text-light-on-surface-variant">{photoStatus}</p>
                    </div>
                  </div>

                  {images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                      {images.map((url, idx) => {
                        const isAi = api.isAiEnhancedImage(url);
                        return (
                          <div
                            key={url + idx}
                            className={`relative flex flex-col gap-1 rounded-md p-1.5 bg-light-surface-container-lowest ${
                              idx === 0 ? 'border-2 border-light-primary' : 'border border-light-outline-variant'
                            }`}
                          >
                            <div className="relative h-24 w-full overflow-hidden rounded-sm bg-light-surface-container-low">
                              <img src={url} alt={`Photo ${idx + 1}`} className="h-full w-full object-contain" />
                              <span
                                className={`absolute left-1 bottom-1 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium shadow-sm ${
                                  isAi
                                    ? 'bg-light-secondary-container/95 text-light-on-secondary-container'
                                    : 'bg-light-surface/95 text-light-on-surface border border-light-outline-variant'
                                }`}
                              >
                                {isAi ? 'AI Enhanced' : 'Original'}
                              </span>
                              <button
                                type="button"
                                aria-label="Remove photo"
                                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                                className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-light-on-surface/75 text-light-surface hover:bg-light-error"
                              >
                                <span className="material-symbols-outlined text-label-sm">close</span>
                              </button>
                            </div>
                            <div className="flex items-center justify-between gap-1 px-0.5">
                              {idx === 0 ? (
                                <span className="font-mono text-mono-sm text-light-primary">Cover</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setImages((prev) => {
                                      const copy = [...prev];
                                      const [picked] = copy.splice(idx, 1);
                                      return [picked, ...copy];
                                    })
                                  }
                                  className="font-label text-label-sm text-light-secondary hover:underline"
                                >
                                  Set cover
                                </button>
                              )}
                              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                                #{idx + 1}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm">
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Auto-fill title, category, price &amp; description from your photos
                  </span>
                  <button
                    type="button"
                    disabled={aiEnhancing}
                    onClick={runEnhanceWithAi}
                    className="inline-flex items-center gap-gutter-xs rounded-full border border-light-primary bg-light-surface-container-lowest px-gutter-lg py-2 font-label text-label-sm text-light-primary hover:bg-light-primary hover:text-light-on-primary transition-colors shrink-0 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-body-md">auto_awesome</span>
                    <span>{aiEnhancing ? 'Enhancing Photos & Listing...' : 'Enhance with AI'}</span>
                  </button>
                </div>
              </section>

              {/* 2. Product Name */}
              <section className="flex flex-col gap-gutter-xs">
                <label htmlFor="artwork-name" className="font-label text-label-lg text-light-on-surface">
                  Product Name
                </label>
                <input
                  id="artwork-name"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter artwork title or let AI fill from your photo"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                />
              </section>

              {/* 3. Product Type & Art Style */}
              <section className="flex flex-col gap-gutter-sm">
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-light-on-surface">Product Type &amp; Art Style</span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Choose manually or auto-fill from your uploaded artwork photo
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="artwork-product-type" className="font-label text-label-sm text-light-on-surface-variant">
                      Product Type
                    </label>
                    <select
                      id="artwork-product-type"
                      required
                      value={productType}
                      onChange={(e) => setProductType(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                    >
                      <option value="">Select product type</option>
                      {PRODUCT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="artwork-artstyle" className="font-label text-label-sm text-light-on-surface-variant">
                      Art Style
                    </label>
                    <select
                      id="artwork-artstyle"
                      required
                      value={artStyle}
                      onChange={(e) => setArtStyle(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                    >
                      <option value="">Select art style</option>
                      {ART_STYLES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {artStyle === 'Other' && (
                      <input
                        id="artwork-artstyle-other"
                        type="text"
                        value={customArtStyle}
                        onChange={(e) => setCustomArtStyle(e.target.value)}
                        placeholder="Specify your art style (optional)"
                        className="mt-1 w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-body text-body-md"
                      />
                    )}
                  </div>
                </div>
              </section>

              {/* 4. Price & Available Stock */}
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <section className="flex flex-col gap-gutter-xs">
                  <label htmlFor="artwork-price" className="font-label text-label-lg text-light-on-surface">
                    Price (INR ₹)
                  </label>
                  <input
                    id="artwork-price"
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 4200 (0% commission deducted)"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-body-md tabular-nums"
                  />
                </section>

                <section className="flex flex-col gap-gutter-xs">
                  <label htmlFor="artwork-stock" className="font-label text-label-lg text-light-on-surface">
                    Available Stock / Quantity
                  </label>
                  <input
                    id="artwork-stock"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="e.g. 5 units in studio"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-body-md tabular-nums"
                  />
                </section>
              </div>

              {/* 5. Description */}
              <section className="flex flex-col gap-gutter-xs">
                <label htmlFor="artwork-description" className="font-label text-label-lg text-light-on-surface">
                  Description
                </label>
                <textarea
                  id="artwork-description"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe materials, craft technique, and dimensions—or ask Studio AI to write it from your photo"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                />
              </section>

              {publishNotice && (
                <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                  <p className="font-body text-body-md text-light-primary">{publishNotice}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
                <button
                  type="button"
                  onClick={() => submitArtwork('draft')}
                  className="inline-flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-3 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Save Draft
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 text-light-on-primary hover:bg-light-primary-container"
                >
                  <span className="font-label text-label-lg">{editArtworkId ? 'Save Changes' : 'Publish Listing'}</span>
                  <span className="material-symbols-outlined text-body-lg">arrow_forward</span>
                </button>
              </div>
            </form>

            {/* Right Column: Talk to Studio AI */}
            <aside className="lg:col-span-5 flex flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden">
              <div className="flex flex-col gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-lg text-light-primary">record_voice_over</span>
                    <div className="flex flex-col">
                      <h2 className="font-headline text-title-lg text-light-on-surface">Talk to Studio AI</h2>
                      <span className="font-mono text-mono-sm text-light-secondary">
                        {aiStatusInfo.llm_configured
                          ? 'Cloudflare AI · Photo + Voice Live'
                          : 'Studio AI · Configure Cloudflare AI in .env'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={toggleVoice}
                    aria-label="Speak in your language"
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors ${
                      isRecording ? 'animate-pulse ring-4 ring-light-primary-container' : ''
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-lg">{isRecording ? 'stop' : 'mic'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm">
                  <label htmlFor="voice-lang" className="font-label text-label-sm text-light-on-surface-variant">
                    Voice Language:
                  </label>
                  <select
                    id="voice-lang"
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value)}
                    className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-1 font-label text-label-sm text-light-on-surface"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div ref={chatLogRef} className="flex flex-col gap-gutter-md p-gutter-lg min-h-80 max-h-96 overflow-y-auto">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={
                      m.from === 'seller'
                        ? 'flex flex-col items-end gap-gutter-xs self-end max-w-md'
                        : 'flex flex-col items-start gap-gutter-xs max-w-md'
                    }
                  >
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {m.from === 'seller' ? 'You (Voice/Text)' : 'Studio AI'}
                    </span>
                    <div
                      className={
                        m.from === 'seller'
                          ? 'rounded-lg rounded-tr-sm bg-light-primary p-gutter-md text-light-on-primary'
                          : 'rounded-lg rounded-tl-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-md'
                      }
                    >
                      <p className="font-body text-body-md text-pretty">{m.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleChatSubmit} className="flex flex-col gap-gutter-sm border-t border-light-outline-variant bg-light-surface p-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <input
                    id="ai-talk-input"
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Write from photo, or tell AI what to change..."
                    className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md"
                  />
                  <button
                    type="submit"
                    disabled={chatBusy}
                    className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-primary px-gutter-md py-2.5 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container disabled:opacity-60"
                  >
                    <span>Apply</span>
                    <span className="material-symbols-outlined text-body-lg">send</span>
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </div>
      </main>

      {/* Camera Capture Modal */}
      {cameraOpen && (
        <div
          id="camera-capture-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-gutter-md backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-modal-title"
        >
          <div className="flex w-full max-w-xl flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-lg">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-primary">photo_camera</span>
                <h3 id="camera-modal-title" className="font-headline text-title-lg text-light-on-surface">
                  Capture Artwork Photo
                </h3>
              </div>
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Close camera"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-body-lg">close</span>
              </button>
            </div>

            <div className="relative flex items-center justify-center overflow-hidden rounded-md border border-light-outline-variant bg-black/90">
              <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-[58vh] object-contain" />
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {cameraError && <p className="font-body text-label-sm text-light-error">{cameraError}</p>}

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={switchCamera}
                className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-body-md">cameraswitch</span>
                <span>Switch Camera</span>
              </button>

              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={closeCamera}
                  className="inline-flex items-center justify-center rounded-full border border-light-outline-variant px-gutter-md py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={captureSnapshot}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary px-gutter-lg py-2 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                >
                  <span className="material-symbols-outlined text-body-md">camera</span>
                  <span>Take Photo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
