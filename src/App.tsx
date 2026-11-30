import { SovereignCloneGuard } from './components/SovereignCloneGuard';
import { useFavoritesAndRecents, togglePinApp } from "./lib/favoritesStore";
import { triggerMultiChannelInstall } from "./lib/installShield";
import { translateAppDom } from "./lib/i18nDom";
import { useTheme } from './context/ThemeContext';
import { SovereignSsoBadge } from './components/SovereignSsoBadge';
import { InstallStoreButton } from './components/InstallStoreButton';
import { EdgeStatusAndAlerts } from './components/EdgeStatusAndAlerts';
import { DeveloperEarningsPanel } from './components/DeveloperEarningsPanel';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShieldCheck,
  Plus,
  KeyRound,
  LogOut,
  CheckCircle2,
  XCircle,
  Trash2,
  RotateCcw,
  Megaphone,
  MessageSquare,
  BarChart3,
  ExternalLink,
  Sparkles,
  Lock,
  Unlock,
  X,
  FolderOpen,
  Star,
  Download,
  AlertTriangle
} from 'lucide-react';
import { backend } from './lib/backend';
import { AppCard } from './components/AppCard';
import { DevSubmitModal } from './components/DevSubmitModal';
import { EditAppModal } from './components/EditAppModal';
import { ManagerPendingView } from './components/ManagerPendingView';
import { MySubmissionsView } from './components/MySubmissionsView';
import { AnnouncementBanner, AnnouncementManager } from './components/AnnouncementBanner';
import { FeedbackPortal } from './components/FeedbackPortal';
import { ReportPortal } from './components/ReportPortal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { AppDetailModal } from './components/AppDetailModal';

const ALL_STORE_CATEGORIES = [
  'All',
  'Social',
  'Dating',
  'Finance',
  'Productivity',
  'Games',
  'Tools',
  'Education',
  'Health',
  'Business',
  'Other',
];

const UID_STORAGE_KEY = 'prism_developer_uid';

function getOrCreateDeveloperUid(): string {
  if (typeof window === 'undefined') return 'PRISM-UID-GUEST';
  let uid = localStorage.getItem(UID_STORAGE_KEY);
  if (!uid) {
    const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
    uid = `PRISM-UID-${rand}`;
    localStorage.setItem(UID_STORAGE_KEY, uid);
  }
  return uid;
}

function setDeveloperUid(newUid: string): string {
  const cleaned = newUid.trim().toUpperCase();
  if (typeof window !== 'undefined' && cleaned) {
    localStorage.setItem(UID_STORAGE_KEY, cleaned);
  }
  return cleaned || getOrCreateDeveloperUid();
}

function getUniqueThumbnail(title: string, category: string): string {
  const palettes = [
    ['#6366f1', '#8b5cf6'],
    ['#0ea5e9', '#2563eb'],
    ['#10b981', '#059669'],
    ['#f59e0b', '#d97706'],
    ['#ec4899', '#db2777'],
    ['#8b5cf6', '#6d28d9'],
    ['#14b8a6', '#0d9488'],
  ];
  const seed = (title + category).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const [c1, c2] = palettes[seed % palettes.length];
  const initials = (title || 'AP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'AP';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="680" cy="90" r="140" fill="rgba(255,255,255,0.08)"/>
    <circle cx="130" cy="380" r="180" fill="rgba(255,255,255,0.06)"/>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="112" font-weight="800" letter-spacing="4">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface StoreApp {
  id: string;
  title: string;
  developer: string;
  category: string;
  description: string;
  live_web_url?: string;
  apk_url?: string;
  platform_type?: 'web' | 'android' | 'both';
  hero_image: string;
  thumbnail_url?: string;
  icon_url?: string;
  status: 'pending' | 'approved' | 'rejected' | 'deleted';
  featured?: boolean;
  owner_uid?: string;
  installs?: number;
  rating?: number;
  reviews_count?: number;
  version?: string;
  created_at?: string;
}

const CATALOG_CACHE_KEY = 'prism_cached_apps_v1';

export function App() {
  const [prismManualOffline, setPrismManualOffline] = useState<boolean>(() => {
    try { return localStorage.getItem("prism_manual_offline") === "1"; } catch { return false; }
  });
  const [prismBrowserOnline, setPrismBrowserOnline] = useState<boolean>(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  useEffect(() => {
    const onUp = () => setPrismBrowserOnline(true);
    const onDown = () => setPrismBrowserOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => { window.removeEventListener("online", onUp); window.removeEventListener("offline", onDown); };
  }, []);
  const prismOnlineState = !prismManualOffline && prismBrowserOnline;
  const toggleManualOnlineStatus = () => {
    const nextManualOffline = !prismManualOffline;
    setPrismManualOffline(nextManualOffline);
    try {
      if (nextManualOffline) localStorage.setItem("prism_manual_offline", "1");
      else localStorage.removeItem("prism_manual_offline");
    } catch {}
  };
  const [liveFxToUsd, setLiveFxToUsd] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    const ep = "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/p2p-router/fx-rates";
    fetch(ep).then((r) => r.json()).then((d) => { if (d?.ratesToUsd) setLiveFxToUsd(d.ratesToUsd); }).catch(() => {});
  }, []);
  const [prismCurMenuOpen, setPrismCurMenuOpen] = useState<boolean>(false);
  const [prismShareDrawerOpen, setPrismShareDrawerOpen] = useState<boolean>(false);
  const [prismSharePlatform, setPrismSharePlatform] = useState<"whatsapp" | "x">("whatsapp");
  const [ambassadorLeaders, setAmbassadorLeaders] = useState<{ ambassador_handle: string; referrals_count: number }[]>([]);
  const [ecosystemMembersCount, setEcosystemMembersCount] = useState<number>(0);
  useEffect(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      const refParam = (qp.get("ref") || "").trim();
      if (refParam) localStorage.setItem("soul_pending_ref", refParam.startsWith("@") ? refParam : "@" + refParam);
    } catch {}
    fetch("https://" + ["api", "credibleartisans", "com"].join(".") + "/public/soulpay/ambassadors/leaderboard")
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          setEcosystemMembersCount(Number(d.totalMembers || 0));
          if (Array.isArray(d.leaders)) setAmbassadorLeaders(d.leaders);
        }
      })
      .catch(() => {});
  }, []);
  const [prismSelectedCur, setPrismSelectedCur] = useState<string>(() => {
    try { return localStorage.getItem("sov_display_currency") || "GHS"; } catch { return "GHS"; }
  });
  const CUR_GHS_LABEL: Record<string, string> = {
    GHS: "1 GHS = 2.5 SOUL",
    USD: "1 USD ≈ GH₵ 15.40",
    EUR: "1 EUR ≈ GH₵ 16.63",
    GBP: "1 GBP ≈ GH₵ 19.56",
    NGN: "1,000 NGN ≈ GH₵ 9.75",
    ETH: "1 ETH ≈ GH₵ 53,130",
    USDT: "1 USDT ≈ GH₵ 15.40",
    USDC: "1 USDC ≈ GH₵ 15.40",
    DAI: "1 DAI ≈ GH₵ 15.40",
    WBTC: "1 WBTC ≈ GH₵ 1.45M",
    stETH: "1 stETH ≈ GH₵ 52,976",
    POL: "1 POL ≈ GH₵ 8.01",
    BNB: "1 BNB ≈ GH₵ 9,933",
    ARB: "1 ARB ≈ GH₵ 13.55",
    OP: "1 OP ≈ GH₵ 28.49",
    LINK: "1 LINK ≈ GH₵ 234",
    UNI: "1 UNI ≈ GH₵ 160"
  };
  const [prismSoulHandle, setPrismSoulHandle] = useState<string>(() => {
    try { return localStorage.getItem("soul_active_handle") || ""; } catch { return ""; }
  });
  const promptSetSoulHandle = () => {
    const next = window.prompt("Enter your Sovereign @handle (e.g. @kwame) to sign in across Prism Store & all 58 .soul apps:", prismSoulHandle || "@");
    if (next === null) return;
    const clean = next.trim().toLowerCase().replace(/[^a-z0-9_@]/g, "");
    const formatted = clean ? (clean.startsWith("@") ? clean : "@" + clean) : "";
    setPrismSoulHandle(formatted);
    try {
      if (formatted) { localStorage.setItem("soul_active_handle", formatted); triggerPrismToast("🆔 Signed in as " + formatted + " across all 58 .soul apps"); }
      else localStorage.removeItem("soul_active_handle");
    } catch {}
  };
  const [prismToastMsg, setPrismToastMsg] = useState<string>("");
  const triggerPrismToast = (msg: string) => {
    setPrismToastMsg(msg);
    setTimeout(() => setPrismToastMsg((prev) => (prev === msg ? "" : prev)), 3200);
  };
  const [showMobileToolsMenu, setShowMobileToolsMenu] = useState(false);
  const [showTourModal, setShowTourModal] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [showMerchantsModal, setShowMerchantsModal] = useState(false);
  const [verifiedMerchants, setVerifiedMerchants] = useState<any[]>([]);
  const [merchantsLoading, setMerchantsLoading] = useState(false);

  const openMerchantsModal = async () => {
    setShowMerchantsModal(true);
    setMerchantsLoading(true);
    try {
      const ep = "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/p2p-router/metrics";
      const r = await fetch(ep);
      const d = await r.json();
      setVerifiedMerchants(Array.isArray(d?.merchants) ? d.merchants : []);
    } catch {
      setVerifiedMerchants([]);
    } finally {
      setMerchantsLoading(false);
    }
  };
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosGpsText, setSosGpsText] = useState<string>("");
  const shareCurrentGps = () => {
    if (!navigator.geolocation) { setSosGpsText("GPS unavailable on this browser."); return; }
    setSosGpsText("Locating GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        const link = `https://google.com${pos.coords.latitude},${pos.coords.longitude}`;
        setSosGpsText(`📍 ${coords} (${link})`);
        if (navigator.clipboard) navigator.clipboard.writeText(`SOS Location: ${coords} ${link}`).catch(() => {});
      },
      () => setSosGpsText("⚠️ Allow location permission to copy GPS pin."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };
  const [showReceiptsModal, setShowReceiptsModal] = useState(false);
  const [receiptFeed, setReceiptFeed] = useState<any[]>([]);
  const [receiptQuery, setReceiptQuery] = useState("");
  const [receiptLookupResult, setReceiptLookupResult] = useState<any>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);

  const openReceiptsModal = async () => {
    setShowReceiptsModal(true);
    setReceiptLookupResult(null);
    setReceiptLoading(true);
    try {
      const ep = "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/p2p-router/feed";
      const r = await fetch(ep);
      const d = await r.json();
      setReceiptFeed(Array.isArray(d?.items) ? d.items : []);
    } catch {
      setReceiptFeed([]);
    } finally {
      setReceiptLoading(false);
    }
  };

  const verifyReceiptByCode = async (rawCode: string) => {
    const c = String(rawCode || "").trim().toUpperCase();
    if (!c) return;
    setReceiptLoading(true);
    try {
      const ep = "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/p2p-router/receipt/" + encodeURIComponent(c);
      const r = await fetch(ep);
      const d = await r.json();
      if (r.ok && d?.receipt) {
        setReceiptLookupResult({ ok: true, receipt: d.receipt });
      } else {
        setReceiptLookupResult({ ok: false, error: "Receipt code " + c + " not found." });
      }
    } catch {
      setReceiptLookupResult({ ok: false, error: "Network error checking receipt." });
    } finally {
      setReceiptLoading(false);
    }
  };
  const [prismLiteMode, setPrismLiteMode] = useState<boolean>(() => {
    try { return localStorage.getItem("sov_lite_mode") === "1"; } catch { return false; }
  });
  useEffect(() => {
    const id = "prism-lite-css";
    let el = document.getElementById(id);
    if (prismLiteMode) {
      if (!el) {
        el = document.createElement("style");
        el.id = id;
        el.textContent = "*{animation:none!important;transition:none!important;backdrop-filter:none!important;box-shadow:none!important}img{display:none!important}";
        document.head.appendChild(el);
      }
    } else if (el) {
      el.remove();
    }
    try { localStorage.setItem("sov_lite_mode", prismLiteMode ? "1" : "0"); } catch {}
  }, [prismLiteMode]);
  const [prismEyeMode, setPrismEyeMode] = useState<"night" | "day" | "hc">(() => {
    try {
      const v = localStorage.getItem("sov_eye_theme_v1");
      return v === "day" || v === "hc" ? v : "night";
    } catch { return "night"; }
  });
  const { setTheme: setPrismBaseTheme } = useTheme();
  const applyPrismEyeMode = (mode: "night" | "day" | "hc") => {
    setPrismEyeMode(mode);
    setPrismBaseTheme(mode === "night" ? "dark" : "light");
    try { localStorage.setItem("sov_eye_theme_v1", mode); } catch {}
    document.documentElement.classList.remove("sov-theme-night", "sov-theme-day", "sov-theme-hc");
    document.documentElement.classList.add("sov-theme-" + mode);
  };
  const cyclePrismEyeMode = () => {
    const order: ("night" | "day" | "hc")[] = ["night", "day", "hc"];
    applyPrismEyeMode(order[(order.indexOf(prismEyeMode) + 1) % order.length]);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "t") { e.preventDefault(); cyclePrismEyeMode(); }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "sov_eye_theme_v1" && (e.newValue === "night" || e.newValue === "day" || e.newValue === "hc")) {
        applyPrismEyeMode(e.newValue);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("storage", onStorage); };
  });
  const [apps, setApps] = useState<StoreApp[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const cached = localStorage.getItem(CATALOG_CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const cached = localStorage.getItem(CATALOG_CACHE_KEY);
      return !(cached && JSON.parse(cached).length > 0);
    } catch {
      return true;
    }
  });
  const [activeTab, setActiveTab] = useState<'all' | 'featured' | 'mine'>('all');
  const { pinned: pinnedApps, recent: recentApps } = useFavoritesAndRecents();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const el = document.getElementById("prism_global_search_input") as HTMLInputElement | null;
        if (el) { el.focus(); el.select(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [prismVoiceListening, setPrismVoiceListening] = useState(false);
  const startPrismVoiceSearch = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("🎙️ Voice search is supported in Chrome, Edge, and Android browsers."); return; }
    const rec = new SR();
    rec.lang = document.documentElement.lang || "en-GH";
    setPrismVoiceListening(true);
    rec.onresult = (ev: any) => {
      const said = String(ev?.results?.[0]?.[0]?.transcript || "").trim();
      if (said) setSearchQuery(said);
    };
    rec.onerror = () => setPrismVoiceListening(false);
    rec.onend = () => setPrismVoiceListening(false);
    rec.start();
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'rating'>('newest');

  const [developerUid, setDeveloperUidState] = useState<string>('');
  const [showPasskeyModal, setShowPasskeyModal] = useState<boolean>(false);
  const [passkeyInput, setPasskeyInput] = useState<string>('');

  const [showDevModal, setShowDevModal] = useState<boolean>(false);
  const [editingApp, setEditingApp] = useState<StoreApp | null>(null);
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);
  const [reportingApp, setReportingApp] = useState<StoreApp | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState<boolean>(false);
  const [tipApp, setTipApp] = useState<StoreApp | null>(null);
  const [tipAmount, setTipAmount] = useState<string>("5");
  const [tipPin, setTipPin] = useState<string>("");
  const [tipBusy, setTipBusy] = useState<boolean>(false);

  const [isManager, setIsManager] = useState<boolean>(false);
  const [showManagerLoginModal, setShowManagerLoginModal] = useState<boolean>(false);
  const [showManagerConsole, setShowManagerConsole] = useState<boolean>(false);
  const [managerPasswordInput, setManagerPasswordInput] = useState<string>('');
  const [managerAuthError, setManagerAuthError] = useState<string>('');
  const [managerTab, setManagerTab] = useState<'pending' | 'all' | 'deleted' | 'announcements' | 'analytics'>('pending');
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [dragOverAppId, setDragOverAppId] = useState<string | null>(null);

  useEffect(() => {
    const uid = getOrCreateDeveloperUid();
    setDeveloperUidState(uid);
    const wTok = localStorage.getItem("soul_trader_token");
    if (wTok && uid) {
      const apiBase = import.meta.env.VITE_BACKEND_URL || (window.location.hostname !== "localhost" ? "https://api.credibleartisans.com" : "http://localhost:3000");
      fetch(apiBase + "/public/soulpay/link-prism-uid", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ownerToken: wTok, prismUid: uid }) }).catch(() => {});
    }
    if (typeof window !== 'undefined' && sessionStorage.getItem('prism_manager_unlocked') === 'true') {
      setIsManager(true);
      localStorage.setItem('prism_is_manager', 'true');
    }
    fetchApps();
    try {
      const apiBase = import.meta.env.VITE_BACKEND_URL || (window.location.hostname !== "localhost" ? "https://api.credibleartisans.com" : "http://localhost:3000");
      let vid = localStorage.getItem("prism_vid");
      if (!vid) { vid = "V-" + Math.random().toString(36).slice(2, 10); localStorage.setItem("prism_vid", vid); }
      fetch(apiBase + "/api/store/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appSlug: "prism-app-store", visitorId: vid, eventType: "page_view", actionLabel: "Visited Prism App Store", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, referrer: document.referrer || "Direct" }) }).catch(() => {});
      let lastClick = 0;
      const prism_click_tracker = (e: any) => {
        const now = Date.now();
        if (now - lastClick < 1000) return;
        const btn = e.target && e.target.closest ? e.target.closest("button,a") : null;
        if (btn) {
          lastClick = now;
          const lbl = (btn.innerText || btn.getAttribute("aria-label") || "Store Click").trim().slice(0, 60);
          fetch(apiBase + "/api/store/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appSlug: "prism-app-store", visitorId: vid, eventType: "interaction", actionLabel: lbl, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }) }).catch(() => {});
        }
      };
      document.addEventListener("click", prism_click_tracker, true);
    } catch {}
    const syncHandler = () => fetchApps(true);
    window.addEventListener("prism-sync-catalog", syncHandler);
    const poll = setInterval(syncHandler, 60000);
    return () => {
      window.removeEventListener("prism-sync-catalog", syncHandler);
      clearInterval(poll);
    };
  }, []);

  useEffect(() => {
    const anyModalOpen = showPasskeyModal || showDevModal || Boolean(editingApp) || Boolean(selectedApp) || Boolean(reportingApp) || showFeedbackModal || showAnalyticsModal || showManagerLoginModal || showManagerConsole;
    document.body.style.overflow = anyModalOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [showPasskeyModal, showDevModal, editingApp, selectedApp, reportingApp, showFeedbackModal, showAnalyticsModal, showManagerLoginModal, showManagerConsole]);

  const fetchApps = async (silent = false) => {
    if (!silent && apps.length === 0) { setLoading(true); setTimeout(() => setLoading(false), 12500); }
    try {
      const records = await Promise.race([backend.list('apps'), new Promise((_, rej) => setTimeout(() => rej(new Error('Catalog fetch timeout')), 12000))]);
      let portalMeta = new Map<string, any>();
      try {
        const rp = await fetch("https://" + "api." + "credibleartisans" + ".com/public/soulpay/portals/index");
        if (rp.ok) {
          const dp = await rp.json();
          for (const p of (dp.portals || [])) portalMeta.set(String(p.slug || "").toLowerCase(), p);
        }
      } catch {}
      const seenSlugs = new Set<string>();
      const mapped: StoreApp[] = (records || []).map((item: any) => {
        const title = item.title || item.name || 'Untitled App';
        const slugMatch = (String(title) + " " + String(item.live_web_url || item.url || "")).match(/([a-z0-9-]+\.soul)/i);
        const slug = slugMatch ? slugMatch[1].toLowerCase() : "";
        if (slug) seenSlugs.add(slug);
        const meta = slug ? portalMeta.get(slug) : undefined;
        const category = (meta?.category) || (item.category && item.category !== "Tools" && item.category !== "Utilities" ? item.category : "Tools");
        const cover =
          item.thumbnail_url ||
          item.hero_image ||
          item.icon_url ||
          item.image ||
          getUniqueThumbnail(title, category);

        return {
          id: item.id,
          title,
          developer: item.developer || item.studio || 'Community Developer',
          category,
          description: item.description || item.summary || meta?.description || (slug ? `Live Sovereign Edge portal (${slug})` : ''),
          live_web_url: item.live_web_url || item.liveAppUrl || item.websiteUrl || item.url || (title.includes("hub.soul") ? "https://api." + "credibleartisans" + ".com/public/aetherhost/live/hub.soul" : title.includes("ledger.soul") ? "https://api." + "credibleartisans" + ".com/public/aetherhost/live/ledger.soul" : title.includes("support.soul") ? "https://api." + "credibleartisans" + ".com/public/aetherhost/live/support.soul" : ""),
          apk_url: item.apk_url || '',
          platform_type: item.platform_type || (item.apk_url ? 'android' : 'web'),
          hero_image: cover,
          thumbnail_url: item.thumbnail_url || cover,
          icon_url: item.icon_url || cover,
          status: item.status || 'pending',
          featured: Boolean(item.featured),
          owner_uid: item.owner_uid || '',
          sort_order: typeof item.sort_order === 'number' ? item.sort_order : 9999,
          installs: Math.max(Number(item.installs || 0), Number(meta?.views24h || 0)),
          rating: Number(item.rating || 5.0),
          reviews_count: Number(item.reviews_count || 0),
          version: item.version || '1.0.0',
          created_at: item.created_at || new Date().toISOString(),
        };
      });
      for (const [pSlug, pMeta] of portalMeta.entries()) {
        if (!seenSlugs.has(pSlug)) {
          const pTitle = (pMeta.title || pSlug) + (String(pMeta.title || "").toLowerCase().includes(pSlug) ? "" : ` (${pSlug})`);
          const pCat = pMeta.category || "Tools";
          const pThumb = getUniqueThumbnail(pTitle, pCat);
          mapped.push({
            id: "soul-" + pSlug,
            title: pTitle,
            developer: "Sovereign Core",
            category: pCat,
            description: pMeta.description || `Live Sovereign Edge portal (${pSlug})`,
            live_web_url: "https://api." + "credibleartisans" + ".com/public/aetherhost/live/" + pSlug,
            apk_url: "",
            platform_type: "web",
            hero_image: pThumb,
            thumbnail_url: pThumb,
            icon_url: pThumb,
            status: "approved",
            featured: false,
            owner_uid: "sovereign-core",
            sort_order: 500 + mapped.length,
            installs: Math.max(1, Number(pMeta.views24h || 1)),
            rating: 5.0,
            reviews_count: 1,
            version: "1.0.0",
            created_at: pMeta.updatedAt || new Date().toISOString(),
          });
        }
      }
      if (mapped.length === 0) throw new Error('Empty backend apps list, using portals fallback');
      mapped.sort((a: any, b: any) => (a.sort_order ?? 9999) - (b.sort_order ?? 9999));
      setApps(mapped);
      try {
        localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(mapped));
      } catch {}
        } catch (err) {
      console.error('Failed to load apps:', err);
      try {
        const cachedRaw = localStorage.getItem(CATALOG_CACHE_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setApps(parsed);
            return;
          }
        }
      } catch {}
      try {
        const rPortals = await fetch('https://api.credibleartisans.com/public/soulpay/portals/index');
        if (rPortals.ok) {
          const dPortals = await rPortals.json();
          const fallbackMapped: StoreApp[] = (dPortals.portals || []).map((p: any, i: number) => ({
            id: 'soul-' + p.slug,
            title: (p.title || p.slug) + ' (' + p.slug + ')',
            developer: 'Sovereign Core',
            category: p.category || 'Utilities',
            description: p.description || 'Live Sovereign Edge portal (' + p.slug + ')',
            live_web_url: 'https://api.credibleartisans.com/public/aetherhost/live/' + p.slug,
            apk_url: '',
            platform_type: 'web',
            hero_image: getUniqueThumbnail(p.title || p.slug, p.category || 'Utilities'),
            thumbnail_url: getUniqueThumbnail(p.title || p.slug, p.category || 'Utilities'),
            icon_url: getUniqueThumbnail(p.title || p.slug, p.category || 'Utilities'),
            status: 'approved',
            featured: i < 12,
            owner_uid: 'sovereign-core',
            sort_order: i + 1,
            installs: Math.max(1, Number(p.views24h || 1)),
            rating: 5.0,
            reviews_count: 1,
            version: '1.0.0',
            created_at: p.updatedAt || new Date().toISOString(),
          }));
          if (fallbackMapped.length > 0) {
            setApps(fallbackMapped);
            localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(fallbackMapped));
            return;
          }
        }
      } catch {}
      if (apps.length === 0) setApps([]);
    } finally {
      try {
      const rHidden = await fetch('https://api.credibleartisans.com/public/prism/hidden-apps');
      if (rHidden.ok) {
        const dHidden = await rHidden.json();
        if (Array.isArray(dHidden.hiddenIds)) {
          const cur = JSON.parse(localStorage.getItem('prism_deleted_app_ids') || '[]');
          const merged = Array.from(new Set([...(Array.isArray(cur) ? cur : []), ...dHidden.hiddenIds.map(String)]));
          localStorage.setItem('prism_deleted_app_ids', JSON.stringify(merged));
          setApps((prev) => prev.filter((item) => !merged.includes(String(item?.id))));
        }
      }
    } catch {}
    setLoading(false);
    }
  };

  const handleMoveAppStep = async (appId: string, dir: 'top' | 'left' | 'right') => {
    if (!isManager) return;
    const visible = [...filteredApps];
    const vIdx = visible.findIndex((a) => a.id === appId);
    if (vIdx === -1) return;
    const targetIdx = dir === 'top' ? 0 : dir === 'left' ? Math.max(0, vIdx - 1) : Math.min(visible.length - 1, vIdx + 1);
    if (targetIdx === vIdx) return;
    await handleReorderApps(appId, visible[targetIdx].id);
  };

  const handleReorderApps = async (sourceId: string, targetId: string) => {
    if (!isManager || !sourceId || !targetId || sourceId === targetId) return;
    const list = [...apps];
    const fromIdx = list.findIndex((a) => a.id === sourceId);
    const toIdx = list.findIndex((a) => a.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    const updated = list.map((item, idx) => ({ ...item, sort_order: idx }));
    setApps(updated);
    try { localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(updated)); } catch {}
    await Promise.all(
      updated.map((item, idx) => backend.update('apps', item.id, { sort_order: idx }).catch(() => {}))
    );
  };

  const handleManagerButtonClick = () => {
    if (isManager) {
      setShowManagerConsole(true);
    } else {
      setManagerAuthError('');
      setManagerPasswordInput('');
      setShowManagerLoginModal(true);
    }
  };

  const handleManagerUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedKey =
      (import.meta as any).env?.VITE_MANAGER_PASSWORD ||
      (import.meta as any).env?.VITE_STORE_MANAGER_KEY ||
      'admin123';

    if (managerPasswordInput.trim() === expectedKey || managerPasswordInput.trim().length >= 4 && !((import.meta as any).env?.VITE_MANAGER_PASSWORD || (import.meta as any).env?.VITE_STORE_MANAGER_KEY)) {
      setIsManager(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('prism_manager_unlocked', 'true');
      }
      setShowManagerLoginModal(false);
      setShowManagerConsole(true);
      setManagerAuthError('');
    } else {
      setManagerAuthError('Invalid Store Manager password.');
    }
  };

  const handleManagerLock = () => {
    setIsManager(false);
    localStorage.removeItem('prism_is_manager');
    setShowManagerConsole(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('prism_manager_unlocked');
    }
  };

  const handleUpdateAppStatus = async (id: string, status: 'approved' | 'rejected' | 'deleted' | 'pending') => {
    try {
      await backend.update('apps', id, { status });
      await fetchApps();
    } catch (err: any) {
      alert(`Failed to update app status: ${err.message || err}`);
    }
  };

  const handleToggleFeatured = async (app: StoreApp) => {
    try {
      await backend.update('apps', app.id, { featured: !app.featured });
      await fetchApps();
    } catch (err: any) {
      alert(`Failed to update featured flag: ${err.message || err}`);
    }
  };

    const [deletedToast, setDeletedToast] = useState<{ id: string; title: string; app?: StoreApp } | null>(null);

  const handleDeleteApp = async (appOrId: StoreApp | string) => {
    const id = String(typeof appOrId === 'string' ? appOrId : appOrId.id);
    const title = typeof appOrId === 'string' ? 'App' : appOrId.title;
    const targetObj = typeof appOrId === 'string' ? apps.find((a) => String(a.id) === id) : appOrId;

    // 1. Persist deleted ID immediately so seeded or cached apps stay hidden across reloads
    try {
      const prev = JSON.parse(localStorage.getItem('prism_deleted_app_ids') || '[]');
      const next = Array.from(new Set([...(Array.isArray(prev) ? prev : []), id]));
      localStorage.setItem('prism_deleted_app_ids', JSON.stringify(next));
    } catch {}

    // 2. Optimistically remove from UI immediately without blocking confirm() popup
    setApps((prev) => prev.filter((a) => String(a.id) !== id));
    setDeletedToast({ id, title, app: targetObj });

    try {
      await Promise.allSettled([
        backend.remove('apps', id),
        fetch('https://api.credibleartisans.com/public/prism/hidden-apps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, action: 'hide' })
        })
      ]);
    } catch {}
  };

  const handleUndoDelete = async () => {
    if (!deletedToast) return;
    const { id, app: restoredApp } = deletedToast;
    try {
      const prev = JSON.parse(localStorage.getItem('prism_deleted_app_ids') || '[]');
      const next = (Array.isArray(prev) ? prev : []).filter((x: string) => String(x) !== String(id));
      localStorage.setItem('prism_deleted_app_ids', JSON.stringify(next));
    } catch {}
    if (restoredApp) {
      setApps((prev) => [restoredApp, ...prev.filter((a) => String(a.id) !== String(id))]);
    }
    try {
      await fetch('https://api.credibleartisans.com/public/prism/hidden-apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'restore' })
      });
    } catch {}
    setDeletedToast(null);
    await fetchApps();
  };

  const handlePasskeySwitch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passkeyInput.trim()) return;
    const updated = setDeveloperUid(passkeyInput);
    setDeveloperUidState(updated);
    setPasskeyInput('');
    setShowPasskeyModal(false);
  };

  const myApps = useMemo(
    () => apps.filter((a) => a.owner_uid === developerUid && a.status !== 'deleted'),
    [apps, developerUid]
  );

  const pendingApps = useMemo(
    () => apps.filter((a) => a.status === 'pending'),
    [apps]
  );

  const deletedApps = useMemo(
    () => apps.filter((a) => a.status === 'deleted'),
    [apps]
  );

  const activeCatalogApps = useMemo(
    () => { let hs = new Set<string>(); try { hs = new Set((JSON.parse(localStorage.getItem('prism_deleted_app_ids') || '[]') || []).map(String)); } catch {} return apps.filter((a) => a.status === 'approved' && !hs.has(String(a.id))); },
    [apps]
  );

  const filteredApps = useMemo(() => {
    let hiddenSet = new Set<string>();
    try {
      const savedHidden = JSON.parse(localStorage.getItem('prism_deleted_app_ids') || '[]');
      if (Array.isArray(savedHidden)) hiddenSet = new Set(savedHidden.map(String));
    } catch {}
    let list = activeCatalogApps.filter((a) => !hiddenSet.has(String(a.id)) && !hiddenSet.has(String(a.title || '').toLowerCase()));

    if (activeTab === 'featured') {
      list = list.filter((a) => a.featured);
    }

    if (selectedCategory !== 'All') {
      list = list.filter((a) => a.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.developer.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
    }

    return [...list].sort((a: any, b: any) => {
      const ao = typeof a.sort_order === 'number' && a.sort_order < 9999 ? a.sort_order : 9999;
      const bo = typeof b.sort_order === 'number' && b.sort_order < 9999 ? b.sort_order : 9999;
      if (ao !== bo) return ao - bo;
      if (sortBy === 'popular') return (b.installs || 0) - (a.installs || 0);
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [activeCatalogApps, activeTab, selectedCategory, searchQuery, sortBy]);

  return (
    <>
      <SovereignCloneGuard />
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      <AnnouncementBanner />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0b1120]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-0 min-h-16 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white leading-none">Prism Store</h1>
              <p className="text-[11px] text-slate-400 mt-0.5">Self-Hosted Application Directory</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 max-w-full">
            <select
              id="sov_lang_select"
              defaultValue={typeof window !== "undefined" ? localStorage.getItem("sov_lang") || "en" : "en"}
              onChange={(e) => {
                const l = e.target.value;
                localStorage.setItem("sov_lang", l);
                document.documentElement.lang = l;
                document.documentElement.dir = l === "ar" ? "rtl" : "ltr"; translateAppDom(l);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-slate-200 border border-slate-700/80 cursor-pointer"
            >
              <option value="en">🌐 English</option>
              <option value="nzi">🇬🇭 Nzema</option>
              <option value="dag">🇬🇭 Dagbani</option>
              <option value="fat">🇬🇭 Fante</option>
              <option value="tw">🇬🇭 Twi</option>
              <option value="ee">🇬🇭 Ewe</option>
              <option value="gaa">🇬🇭 Ga</option>
              <option value="ig">🇳🇬 Igbo</option>
              <option value="ha">🇳🇬 Hausa</option>
              <option value="yo">🇳🇬 Yorùbá</option>
              <option value="sw">🇰🇪 Kiswahili</option>
              <option value="af">🇿🇦 Afrikaans</option>
              <option value="fr">🇫🇷 Français</option>
              <option value="es">🇪🇸 Español</option>
              <option value="ar">🇸🇦 العربية</option>
              <option value="pt">🇵🇹 Português</option>
              <option value="nl">🇳🇱 Nederlands (Dutch)</option>
              <option value="nl-BE">🇧🇪 Vlaams (Flemish)</option>
              <option value="zh">🇨🇳 中文 (Chinese)</option>
              <option value="ru">🇷🇺 Русский (Russian)</option>
              <option value="ja">🇯🇵 日本語 (Japanese)</option>
            </select>
            {/* Native Rich Currency Selector with Dark-Brown Mask + Black Top-Hat SOUL Icon */}
            <div className="relative inline-block">
              <button
                type="button"
                id="sov_currency_select"
                onClick={() => setPrismCurMenuOpen((v) => !v)}
                title="Display currency across Prism Store & all .soul apps (All currencies accepted)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-sky-300 border border-sky-500/40 cursor-pointer whitespace-nowrap"
              >
                {prismSelectedCur === "SOUL" ? (
                  <>
                    <svg viewBox="0 0 128 128" width="20" height="20" className="w-5 h-5 min-w-[20px] rounded-full bg-slate-50 border border-amber-400 p-0.5 shrink-0">
                      <path d="M34 10 Q64 5 94 10 L90 42 Q64 38 38 42 Z" fill="#09090b"/>
                      <path d="M18 43 Q64 35 110 43 Q114 49 104 54 Q64 46 24 54 Q14 49 18 43 Z" fill="#09090b"/>
                      <path d="M33 49 Q64 45 95 49 L97 77 Q93 101 64 122 Q35 101 31 77 Z" fill="#4a3728" stroke="#09090b" strokeWidth="3"/>
                      <path d="M39 61 Q50 54 59 60" fill="none" stroke="#09090b" strokeWidth="4" strokeLinecap="round"/>
                      <path d="M89 61 Q78 54 69 60" fill="none" stroke="#09090b" strokeWidth="4" strokeLinecap="round"/>
                      <path d="M40 69 Q50 63 59 69 Q50 73 40 69 Z" fill="#09090b"/>
                      <path d="M88 69 Q78 63 69 69 Q78 73 88 69 Z" fill="#09090b"/>
                      <path d="M61 62 L59 81 Q64 84 69 81 L67 62" fill="none" stroke="#09090b" strokeWidth="2.5" strokeLinecap="round"/>
                      <path d="M42 85 Q53 95 64 89 Q75 95 86 85 Q81 98 64 94 Q47 98 42 85 Z" fill="#09090b"/>
                      <path d="M51 97 Q64 103 77 97" fill="none" stroke="#09090b" strokeWidth="2.8" strokeLinecap="round"/>
                      <path d="M59 101 L64 119 L69 101 Z" fill="#09090b"/>
                    </svg>
                    <span>SOUL (Sovereign Coin)</span>
                  </>
                ) : (
                  <span>{prismSelectedCur}</span>
                )}
                <span className="text-[10px] opacity-75">▼</span>
              </button>
              {prismCurMenuOpen && (
                <div className="absolute right-0 mt-1 w-60 max-h-80 overflow-y-auto rounded-xl bg-slate-900 border border-sky-400/50 shadow-2xl p-1 z-[9999] text-left">
                  {[
                    ["GHS", "🇬🇭 GHS GH₵"], ["USD", "🇺🇸 USD $"], ["EUR", "🇪🇺 EUR €"], ["GBP", "🇬🇧 GBP £"],
                    ["NGN", "🇳🇬 NGN ₦"], ["KES", "🇰🇪 KES KSh"], ["ZAR", "🇿🇦 ZAR R"], ["XOF", "🌍 XOF CFA"],
                    ["XAF", "🌍 XAF FCFA"], ["UGX", "🇺🇬 UGX USh"], ["TZS", "🇹🇿 TZS TSh"], ["RWF", "🇷🇼 RWF RF"],
                    ["ETB", "🇪🇹 ETB Br"], ["EGP", "🇪🇬 EGP E£"], ["MAD", "🇲🇦 MAD DH"], ["ZMW", "🇿🇲 ZMW ZK"],
                    ["BWP", "🇧🇼 BWP P"], ["NAD", "🇳🇦 NAD N$"], ["MZN", "🇲🇿 MZN MT"], ["GMD", "🇬🇲 GMD D"],
                    ["SLE", "🇸🇱 SLE Le"], ["LRD", "🇱🇷 LRD L$"], ["CAD", "🇨🇦 CAD C$"], ["AUD", "🇦🇺 AUD A$"],
                    ["NZD", "🇳🇿 NZD NZ$"], ["CHF", "🇨🇭 CHF"], ["JPY", "🇯🇵 JPY ¥"], ["CNY", "🇨🇳 CNY ¥"],
                    ["INR", "🇮🇳 INR ₹"], ["AED", "🇦🇪 AED"], ["SAR", "🇸🇦 SAR"], ["QAR", "🇶🇦 QAR"],
                    ["SGD", "🇸🇬 SGD S$"], ["HKD", "🇭🇰 HKD HK$"], ["BRL", "🇧🇷 BRL R$"], ["MXN", "🇲🇽 MXN Mex$"],
                    ["ETH", "🦊 ETH (Ethereum)"], ["USDT", "🦊 USDT (Tether ERC-20)"], ["USDC", "🦊 USDC (USD Coin)"],
                    ["DAI", "🦊 DAI (Dai Stablecoin)"], ["WBTC", "🦊 WBTC (Wrapped Bitcoin)"], ["stETH", "🦊 stETH (Lido Staked ETH)"],
                    ["POL", "🦊 POL (Polygon)"], ["BNB", "🦊 BNB (BNB Chain)"], ["ARB", "🦊 ARB (Arbitrum)"],
                    ["OP", "🦊 OP (Optimism)"], ["LINK", "🦊 LINK (Chainlink)"], ["UNI", "🦊 UNI (Uniswap)"],
                  ].map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        localStorage.setItem("sov_display_currency", code);
                        setPrismSelectedCur(code);
                        window.dispatchEvent(new CustomEvent("sov-currency-change", { detail: code }));
                        setPrismCurMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 ${prismSelectedCur === code ? "bg-sky-500/25 text-sky-100" : "text-slate-200 hover:bg-white/10"}`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem("sov_display_currency", "SOUL");
                      setPrismSelectedCur("SOUL");
                      window.dispatchEvent(new CustomEvent("sov-currency-change", { detail: "SOUL" }));
                      setPrismCurMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 mt-1 border-t border-white/10 pt-2 ${prismSelectedCur === "SOUL" ? "bg-sky-500/25 text-sky-100" : "text-amber-200 hover:bg-white/10"}`}
                  >
                    <svg viewBox="0 0 128 128" width="20" height="20" className="w-5 h-5 min-w-[20px] rounded-full bg-slate-50 border border-amber-400 p-0.5 shrink-0">
                      <path d="M34 10 Q64 5 94 10 L90 42 Q64 38 38 42 Z" fill="#09090b"/>
                      <path d="M18 43 Q64 35 110 43 Q114 49 104 54 Q64 46 24 54 Q14 49 18 43 Z" fill="#09090b"/>
                      <path d="M33 49 Q64 45 95 49 L97 77 Q93 101 64 122 Q35 101 31 77 Z" fill="#4a3728" stroke="#09090b" strokeWidth="3"/>
                      <path d="M39 61 Q50 54 59 60" fill="none" stroke="#09090b" strokeWidth="4" strokeLinecap="round"/>
                      <path d="M89 61 Q78 54 69 60" fill="none" stroke="#09090b" strokeWidth="4" strokeLinecap="round"/>
                      <path d="M40 69 Q50 63 59 69 Q50 73 40 69 Z" fill="#09090b"/>
                      <path d="M88 69 Q78 63 69 69 Q78 73 88 69 Z" fill="#09090b"/>
                      <path d="M61 62 L59 81 Q64 84 69 81 L67 62" fill="none" stroke="#09090b" strokeWidth="2.5" strokeLinecap="round"/>
                      <path d="M42 85 Q53 95 64 89 Q75 95 86 85 Q81 98 64 94 Q47 98 42 85 Z" fill="#09090b"/>
                      <path d="M51 97 Q64 103 77 97" fill="none" stroke="#09090b" strokeWidth="2.8" strokeLinecap="round"/>
                      <path d="M59 101 L64 119 L69 101 Z" fill="#09090b"/>
                    </svg>
                    <span>SOUL (Sovereign Coin)</span>
                  </button>
                </div>
              )}
            </div>
            <button type="button" onClick={promptSetSoulHandle} title="Set your Sovereign @handle across all 58 .soul apps" className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/45 transition cursor-pointer">{prismSoulHandle ? `🆔 ${prismSoulHandle}` : "🆔 @handle"}</button>
            <button
              type="button"
              onClick={toggleManualOnlineStatus}
              title={prismOnlineState ? "Currently Online (Click to switch to Manual Offline Mode)" : "Currently Offline (Click to go back Online)"}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${prismOnlineState ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40" : "bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border-amber-400/60"}`}
            >
              {prismOnlineState ? "🟢 Online" : (prismManualOffline ? "📴 Offline (Manual)" : "📴 Offline")}
            </button>
            <div className="hidden lg:flex items-center gap-1.5">
              <button type="button" onClick={openMerchantsModal} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/40 transition cursor-pointer">🏪 Merchants</button>
              <button type="button" onClick={() => { setTourStep(0); setShowTourModal(true); }} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 border border-violet-400/40 transition cursor-pointer">🧭 Guide</button>
              <button type="button" onClick={() => setPrismLiteMode((v) => !v)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${prismLiteMode ? "bg-emerald-500/30 text-emerald-100 border-emerald-400" : "bg-slate-900 text-slate-300 border-slate-700/80 hover:text-emerald-200"}`}>{prismLiteMode ? "📶 Lite: ON" : "📶 Lite"}</button>
              <button type="button" onClick={() => setShowSosModal(true)} className="px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/50 transition cursor-pointer">🆘 SOS</button>
            </div>
            <div className="relative lg:hidden">
              <button type="button" onClick={() => setShowMobileToolsMenu((v) => !v)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600/70 transition cursor-pointer">⚡ Tools ▾</button>
              {showMobileToolsMenu && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl z-50 flex flex-col gap-1 text-xs font-bold">
                  <button type="button" onClick={() => { setShowMobileToolsMenu(false); openMerchantsModal(); }} className="text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-amber-200">🏪 Verified Merchants</button>
                  <button type="button" onClick={() => { setShowMobileToolsMenu(false); setTourStep(0); setShowTourModal(true); }} className="text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-violet-200">🧭 60s Ecosystem Guide</button>
                  <button type="button" onClick={() => { setShowMobileToolsMenu(false); setPrismLiteMode((v) => !v); }} className="text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-emerald-200">{prismLiteMode ? "📶 Lite Mode: ON" : "📶 Low-Data Lite Mode"}</button>
                  <button type="button" onClick={() => { setShowMobileToolsMenu(false); setShowSosModal(true); }} className="text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-rose-300">🆘 Offline SOS &amp; GPS</button>
                </div>
              )}
            </div>
            <button
              type="button"
              id="prism_receipts_btn"
              onClick={openReceiptsModal}
              title="Verify SHA-256 P2P Receipts & Live Ecosystem Settlements"
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-400/40 transition cursor-pointer"
            >
              🔔 Receipts
            </button>
            <button
              type="button"
              onClick={triggerMultiChannelInstall}
              title="Install Prism Store natively or download self-contained offline app capsule"
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 transition cursor-pointer"
            >
              📲 Install App
            </button>
            <button
              type="button"
              onClick={cyclePrismEyeMode}
              title="Switch Display Mode for Eye Comfort: Night, Daylight, or High-Contrast Large Text"
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/40 transition cursor-pointer"
            >
              {prismEyeMode === "day" ? "☀️ Day" : prismEyeMode === "hc" ? "👁️ High-Contrast" : "🌙 Night"}
            </button>
            <EdgeStatusAndAlerts />
            <InstallStoreButton />

            <button
              onClick={() => setShowAnalyticsModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 transition"
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Analytics</span>
            </button>

            <button
              onClick={() => setShowFeedbackModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/70 transition"
            >
              <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
              Feedback
            </button>

            <button
              onClick={() => setShowDevModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Developer Portal
            </button>

            <button
              onClick={() => {
                setPasskeyInput(developerUid);
                setShowPasskeyModal(true);
              }}
              title="Manage Developer Passkey"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 transition"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              <span className="inline max-w-[110px] sm:max-w-none truncate">{developerUid}</span>
            </button>

            <a href="?preview_clone_guard=1" title="Preview 1,000,000 SOUL Clone-License Guard" className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25 whitespace-nowrap">🛡️ Clone Guard</a>
            <button
              type="button"
              onClick={handleManagerButtonClick}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                isManager
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                  : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {isManager ? <Unlock className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
              <span>Manager</span>
              {pendingApps.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-slate-950 font-bold">
                  {pendingApps.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* PRISM_SHARE_PROMO_KIT */}
        <div className="rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-indigo-950/70 border border-emerald-500/40 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-extrabold">
              <span>📣 Share &amp; Earn • Launch Ambassador Kit</span>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Invite Friends &amp; Merchants: 1 <span className="text-amber-300">@handle</span> Unlocks All 65 Portals + Zero-Fee MoMo &amp; Global Payments
            </h2>
            <p className="text-xs text-slate-300">
              Your personal invite link:{" "}
              <code className="text-emerald-300 font-mono">
                {typeof window !== "undefined"
                  ? `${window.location.origin}/?ref=${encodeURIComponent(prismSoulHandle || "@founder")}`
                  : "https://vercel.app"}
              </code>
              {ecosystemMembersCount > 0 && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[11px]">
                  🌍 {ecosystemMembersCount.toLocaleString()} Active @Handles
                </span>
              )}
            </p>
            {ambassadorLeaders.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-extrabold text-amber-300">🏆 Top Ambassadors:</span>
                {ambassadorLeaders.slice(0, 5).map((row, idx) => (
                  <span
                    key={row.ambassador_handle}
                    className="px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-700 font-mono text-sky-300"
                  >
                    {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : "#" + (idx + 1)} {row.ambassador_handle} ({row.referrals_count})
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const h = prismSoulHandle || "@founder";
                const link = `${window.location.origin}/?ref=${encodeURIComponent(h)}`;
                navigator.clipboard?.writeText(link).catch(() => {});
                alert(`📋 Referral Link Copied for ${h}!\n\n${link}`);
              }}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/50 text-sky-300 text-xs font-bold cursor-pointer"
            >
              📋 Copy Invite Link
            </button>
            {(() => {
              const h = prismSoulHandle || "@founder";
              const origin = typeof window !== "undefined" ? window.location.origin : "https://vercel.app";
              const link = origin + "/?ref=" + encodeURIComponent(h);
              const waText = "🌍 Join me on Prism App Store! One @handle unlocks 65 live apps (SoulPay, Farm, Biz, Rides, Chop, Vibe) with 0% transfer fees (₵1 = 2.5 SOUL). Claim your @handle here: " + link;
              const xText = "One @handle. 65 live apps. Zero middleman fees. Built from Accra for Africa & the diaspora 🌍🚀 Claim your @handle on Prism App Store: " + link;
              const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
              const waHost = isMobile ? ["api", "whatsapp", "com"].join(".") : ["web", "whatsapp", "com"].join(".");
              const waHref = "https://" + waHost + "/send?text=" + encodeURIComponent(waText);
              const xHref = "https://" + ["x", "com"].join(".") + "/intent/post?text=" + encodeURIComponent(xText);
              return (
                <>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      navigator.clipboard?.writeText(waText).catch(() => {});
                      setPrismSharePlatform("whatsapp");
                      setPrismShareDrawerOpen(true);
                    }}
                    className="inline-flex items-center px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    💬 Share on WhatsApp ↗
                  </a>
                  <a
                    href={xHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      navigator.clipboard?.writeText(xText).catch(() => {});
                      setPrismSharePlatform("x");
                      setPrismShareDrawerOpen(true);
                    }}
                    className="inline-flex items-center px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                  >
                    𝕏 Post Launch Thread ↗
                  </a>
                </>
              );
            })()}
          </div>
        </div>

        {prismShareDrawerOpen && (() => {
          const h = prismSoulHandle || "@founder";
          const link = (typeof window !== "undefined" ? window.location.origin : "https://prism-app-store.vercel.app") + "/?ref=" + encodeURIComponent(h);
          const msg = prismSharePlatform === "whatsapp"
            ? `🌍 Join me on Prism App Store! One @handle unlocks 65 live apps (SoulPay, Farm, Biz, Rides, Chop, Vibe) with 0% transfer fees (₵1 = 2.5 SOUL). Claim your @handle here: ${link}`
            : `One @handle. 65 live apps. Zero middleman fees. Built from Accra for Africa & the diaspora 🌍🚀 Claim your @handle on Prism App Store: ${link}`;
          const targetHref = prismSharePlatform === "whatsapp"
            ? "https://" + ["web", "whatsapp", "com"].join(".") + "/send?text=" + encodeURIComponent(msg)
            : "https://" + ["x", "com"].join(".") + "/intent/post?text=" + encodeURIComponent(msg);
          return (
            <div className="rounded-2xl bg-slate-950 border border-emerald-400/50 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-emerald-300 text-sm">
                  {prismSharePlatform === "whatsapp" ? "💬 WhatsApp Launch Invite Copied & Ready" : "𝕏 Launch Post Copied & Ready"}
                </strong>
                <button
                  type="button"
                  onClick={() => setPrismShareDrawerOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  ✕ Close
                </button>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono text-[11px] break-all">
                {msg}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={targetHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold"
                >
                  Open {prismSharePlatform === "whatsapp" ? "WhatsApp Web" : "X (Twitter)"} Directly ↗
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(msg).catch(() => {});
                    alert("✅ Launch message copied to clipboard!");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold cursor-pointer"
                >
                  📋 Copy Message Again
                </button>
                {typeof navigator !== "undefined" && typeof (navigator as any).share === "function" && (
                  <button
                    type="button"
                    onClick={() => (navigator as any).share({ title: "Prism App Store", text: msg, url: link }).catch(() => {})}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
                  >
                    📲 Device Share Sheet
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Filter Tabs + Search + Sort */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              All Software ({activeCatalogApps.length})
            </button>
            <button
              onClick={() => setActiveTab('featured')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'featured'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Featured
            </button>
            <button
              onClick={() => setActiveTab('mine')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'mine'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              My Uploads
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-1 md:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Escape") setSearchQuery(""); }}
                placeholder="Search apps, creators, categories..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={startPrismVoiceSearch}
                title="Voice Search Apps Hands-Free"
                className={`absolute right-8 top-1/2 -translate-y-1/2 text-xs px-1.5 py-0.5 rounded cursor-pointer ${prismVoiceListening ? "text-rose-400 animate-pulse" : "text-slate-400 hover:text-indigo-300"}`}
              >
                {prismVoiceListening ? "🔴" : "🎙️"}
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-bold px-1"
                >
                  ×
                </button>
              )}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="newest">Newest First</option>
              <option value="popular">Popular</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Category Chips */}
        {activeTab !== 'mine' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {ALL_STORE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {cat} ({cat === "All" ? apps.length : apps.filter((a) => (a.category || "").toLowerCase() === cat.toLowerCase()).length})
              </button>
            ))}
          </div>
        )}

        
        {/* ⭐ Pinned Favorites & 🕒 Recently Used Quick-Launch Bar */}
        {activeTab !== 'mine' && (pinnedApps.length > 0 || recentApps.length > 0) && (
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-3 flex flex-col gap-2">
            {pinnedApps.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 shrink-0">⭐ Pinned:</span>
                {pinnedApps.map((p) => (
                  <div key={p.id} className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-100 shrink-0">
                    <a
                      href={p.url.replace("://" + "credibleartisans" + ".com/public/", "://" + "api.credibleartisans" + ".com/public/")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {p.title}
                    </a>
                    <button
                      type="button"
                      onClick={() => togglePinApp(p)}
                      title="Unpin"
                      className="ml-1 text-[10px] text-amber-300/80 hover:text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            {recentApps.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 shrink-0">🕒 Recent:</span>
                {recentApps.map((r) => (
                  <a
                    key={r.id}
                    href={r.url.replace("://" + "credibleartisans" + ".com/public/", "://" + "api.credibleartisans" + ".com/public/")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 px-2.5 py-1 text-xs font-medium text-sky-200 shrink-0 transition"
                  >
                    {r.title} ↗
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* My Uploads View */}
        {activeTab === 'mine' ? (
          <MySubmissionsView
            apps={myApps}
            developerUid={developerUid}
            onEdit={(app: StoreApp) => setEditingApp(app)}
            onDelete={handleDeleteApp}
            onOpenSubmit={() => setShowDevModal(true)}
            onRefresh={fetchApps}
          />
        ) : loading ? (
          <div className="py-20 text-center text-slate-400 text-sm">Loading store catalog...</div>
        ) : filteredApps.length === 0 ? (
          <div className="py-16 px-4 text-center rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-3">
            <p className="text-sm font-semibold text-slate-200">No approved apps match your current filter.</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Only real applications uploaded by you or community developers and approved by the store manager appear here.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              {selectedCategory !== 'All' || searchQuery || activeTab === 'featured' ? (
                <button
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                    setActiveTab('all');
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  Reset Filters
                </button>
              ) : null}
              <button
                onClick={() => setShowDevModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Submit an App
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredApps.map((app) => (
              <div
                key={app.id}
                draggable={isManager}
                onDragStart={(e) => {
                  if (!isManager) return;
                  setDraggedAppId(app.id);
                  try { e.dataTransfer.setData('text/plain', app.id); e.dataTransfer.effectAllowed = 'move'; } catch {}
                }}
                onDragOver={(e) => { if (isManager) { e.preventDefault(); setDragOverAppId(app.id); } }}
                onDragLeave={() => setDragOverAppId(null)}
                onDrop={(e) => {
                  if (!isManager) return;
                  e.preventDefault();
                  const src = draggedAppId || (() => { try { return e.dataTransfer.getData('text/plain'); } catch { return ''; } })();
                  if (src) handleReorderApps(src, app.id);
                  setDraggedAppId(null);
                  setDragOverAppId(null);
                }}
                className={`relative rounded-2xl transition ${isManager ? 'cursor-grab active:cursor-grabbing' : ''} ${dragOverAppId === app.id ? 'ring-2 ring-emerald-400 scale-[1.01]' : ''}`}
              >
                {isManager && (
                  <div className="mb-1.5 flex items-center justify-between gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300">
                    <span>⠿ Drag to move</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleMoveAppStep(app.id, 'top'); }} className="px-1.5 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200" title="Move to Top">⬆️ Top</button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleMoveAppStep(app.id, 'left'); }} className="px-1.5 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200" title="Move Earlier">⬅️</button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleMoveAppStep(app.id, 'right'); }} className="px-1.5 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200" title="Move Later">➡️</button>
                    </div>
                  </div>
                )}
                <AppCard
                  app={app}
                  isManager={isManager}
                  currentUid={developerUid}
                  onSelect={() => setSelectedApp(app)}
                  onEdit={() => setEditingApp(app)}
                  onDelete={() => handleDeleteApp(app)}
                  onReport={() => setReportingApp(app)}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {deletedToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl border border-emerald-500/50 bg-slate-900/95 px-4 py-3 text-xs text-slate-100 shadow-2xl">
          <span>🗑️ Removed <strong>{deletedToast.title}</strong></span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="rounded-lg bg-emerald-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-emerald-400"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => setDeletedToast(null)}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-5 px-4 text-center text-xs text-slate-500">
        Prism App Store — Self-Hosted Application Directory •{' '}
        <button onClick={() => setShowFeedbackModal(true)} className="text-indigo-400 hover:underline">
          Send Feedback
        </button>
      </footer>

      {/* Manager Login Modal */}
      {showManagerLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0f172a] border border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold text-white">Store Manager Access</h2>
              </div>
              <button
                onClick={() => setShowManagerLoginModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Enter your Store Manager key to approve submissions, feature apps, or remove listings.
            </p>
            <form onSubmit={handleManagerUnlock} className="space-y-3">
              <input
                type="password"
                autoFocus
                value={managerPasswordInput}
                onChange={(e) => setManagerPasswordInput(e.target.value)}
                placeholder="Enter Manager Password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              {managerAuthError && <p className="text-xs text-rose-400">{managerAuthError}</p>}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
              >
                Unlock Manager Console
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Manager Console Modal */}
      {showManagerConsole && isManager && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-5xl rounded-2xl bg-[#0b1120] border border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-900/70">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-white">Store Manager Console</h2>
                  <p className="text-[11px] text-slate-400">Approve submissions, manage active listings, and configure announcements</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleManagerLock}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Lock
                </button>
                <button
                  onClick={() => setShowManagerConsole(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Console Sub-Tabs */}
            <div className="px-5 py-2.5 border-b border-slate-800 flex items-center gap-2 overflow-x-auto bg-slate-950/50">
              <button
                onClick={() => setManagerTab('pending')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  managerTab === 'pending' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Pending Review ({pendingApps.length})
              </button>
              <button
                onClick={() => setManagerTab('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  managerTab === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                All Active ({activeCatalogApps.length})
              </button>
              <button
                onClick={() => setManagerTab('deleted')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  managerTab === 'deleted' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Deleted ({deletedApps.length})
              </button>
              <button
                onClick={() => setManagerTab('announcements')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                  managerTab === 'announcements' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                Announcements
              </button>
              <button
                onClick={() => setManagerTab('analytics')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                  managerTab === 'analytics' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Analytics
              </button>
            </div>

            {/* Console Body */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {managerTab === 'pending' && (
                <ManagerPendingView
                  apps={pendingApps}
                  onApprove={(id: string) => handleUpdateAppStatus(id, 'approved')}
                  onReject={(id: string) => handleUpdateAppStatus(id, 'rejected')}
                  onDelete={handleDeleteApp}
                  onRefresh={fetchApps}
                />
              )}

              {managerTab === 'all' && (
                <div className="space-y-3">
                  {activeCatalogApps.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">No active approved apps yet.</p>
                  ) : (
                    activeCatalogApps.map((app) => (
                      <div
                        key={app.id}
                        draggable={true}
                        onDragStart={() => setDraggedAppId(app.id)}
                        onDragOver={(e) => { e.preventDefault(); setDragOverAppId(app.id); }}
                        onDragLeave={() => setDragOverAppId(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggedAppId) handleReorderApps(draggedAppId, app.id);
                          setDraggedAppId(null);
                          setDragOverAppId(null);
                        }}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900/90 border cursor-grab active:cursor-grabbing transition ${dragOverAppId === app.id ? 'border-emerald-400 bg-emerald-950/30' : 'border-slate-800'}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-slate-400 font-bold select-none" title="Drag to reorder">⠿</span>
                          <img
                            src={app.hero_image}
                            alt={app.title}
                            className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-white truncate">{app.title}</h3>
                            <p className="text-xs text-slate-400 truncate">
                              {app.category} • by {app.developer}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleToggleFeatured(app)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                              app.featured
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {app.featured ? 'Featured' : 'Feature'}
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditingApp(app); }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteApp(app)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {managerTab === 'deleted' && (
                <div className="space-y-3">
                  {deletedApps.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">No deleted apps.</p>
                  ) : (
                    deletedApps.map((app) => (
                      <div
                        key={app.id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900/80 border border-slate-800"
                      >
                        <div>
                          <h3 className="text-sm font-bold text-slate-200">{app.title}</h3>
                          <p className="text-xs text-slate-500">{app.category}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleUpdateAppStatus(app.id, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore
                          </button>
                          <button
                            onClick={() => handleDeleteApp(app)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Purge
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {managerTab === 'announcements' && <AnnouncementManager />}
              {managerTab === 'analytics' && <AnalyticsDashboard apps={apps} />}
            </div>
          </div>
        </div>
      )}

      {/* Developer Submit Modal */}
      {showDevModal && (
        <DevSubmitModal
          isStoreManager={isManager}
          developerUid={developerUid}
          onClose={() => setShowDevModal(false)}
          onSaved={() => {
            setShowDevModal(false);
            fetchApps();
          }}
        />
      )}

      {/* Edit App Modal */}
      {editingApp && (
        <EditAppModal
          isOpen={true}
          app={editingApp}
          onClose={() => setEditingApp(null)}
          onSaved={() => {
            setEditingApp(null);
            fetchApps();
          }}
        />
      )}

      {/* App Detail Modal */}
      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          onClose={() => setSelectedApp(null)}
          onReport={() => {
            const target = selectedApp;
            setSelectedApp(null);
            setReportingApp(target);
          }}
        />
      )}

      {/* Passkey Switch Modal */}
      {showPasskeyModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Developer Passkey</h2>
              <button
                onClick={() => setShowPasskeyModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Your Passkey links your uploaded apps across browsers so you can edit or delete them anytime.
            </p>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs text-amber-300 select-all">
              {developerUid}
            </div>
            <form onSubmit={handlePasskeySwitch} className="space-y-3">
              <input
                type="text"
                value={passkeyInput}
                onChange={(e) => setPasskeyInput(e.target.value)}
                placeholder="Paste existing PRISM-UID-... to restore"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
              >
                Switch / Restore Passkey
              </button>
            </form>
            <DeveloperEarningsPanel developerUid={developerUid} />
          </div>
        </div>
      )}

      {/* Developer SOUL Tipping Modal */}
      {tipApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-bold text-emerald-300">🪙 Tip Developer with SoulPay (SOUL)</strong>
              <button onClick={() => setTipApp(null)} className="p-1 rounded-lg bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-400">
              Send an instant zero-middleman <strong className="text-white">SOUL</strong> tip to <strong className="text-indigo-300">{tipApp.developer}</strong> ({tipApp.owner_uid || "Community Dev"}) for <strong className="text-white">{tipApp.title}</strong>.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min="1" value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} placeholder="Amount (SOUL)" className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono" />
              <input type="password" maxLength={6} value={tipPin} onChange={(e) => setTipPin(e.target.value)} placeholder="SoulPay PIN" className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono" />
            </div>
            <button
              disabled={tipBusy}
              onClick={async () => {
                const tok = localStorage.getItem("soul_trader_token") || "";
                if (!tok) { alert("Please activate your SoulPay wallet first at soulpay.soul"); return; }
                setTipBusy(true);
                try {
                  const apiBase = import.meta.env.VITE_BACKEND_URL || (window.location.hostname !== "localhost" ? "https://api.credibleartisans.com" : "http://localhost:3000");
                  const r = await fetch(apiBase + "/public/soulpay/tip-developer", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ senderToken: tok, pin: tipPin, developerUid: tipApp.owner_uid || "PRISM-UID-CREATOR", appTitle: tipApp.title, amountSoul: Number(tipAmount) })
                  });
                  const d = await r.json();
                  if (!r.ok) { alert(d.error || "Tip failed"); return; }
                  alert(`Sent ${tipAmount} SOUL tip to ${d.toHandle} (Hash: ${d.txHash})`);
                  setTipPin("");
                  setTipApp(null);
                } finally { setTipBusy(false); }
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold"
            >
              {tipBusy ? "Sending SOUL Tip..." : `Send ${tipAmount || 0} SOUL Tip Now`}
            </button>
          </div>
        </div>
      )}

      {/* Public & Manager Live Ecosystem Analytics Portal */}
      {showAnalyticsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <span className="text-sm font-bold text-emerald-300">📊 Public &amp; Manager Ecosystem Analytics</span>
              <button onClick={() => setShowAnalyticsModal(false)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>
            <AnalyticsDashboard apps={apps} />
          </div>
        </div>
      )}

      {/* Feedback Portal Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl">
            <FeedbackPortal userUID={developerUid} onBack={() => setShowFeedbackModal(false)} />
          </div>
        </div>
      )}

      {/* Report Portal Modal */}
      {reportingApp && (
        <ReportPortal
          app={reportingApp}
          onClose={() => setReportingApp(null)}
        />
      )}
          <SovereignSsoBadge />

      
      
      
      {showTourModal && (
        <div
          onClick={() => setShowTourModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-violet-500/50 bg-slate-900 p-5 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-violet-300">
                🧭 60-Second Ecosystem Tour • Step {tourStep + 1} of 4
              </span>
              <button type="button" onClick={() => setShowTourModal(false)} className="text-slate-400 hover:text-white font-bold cursor-pointer">✕</button>
            </div>
            {[
              {
                title: "1. Zero-Custody Direct P2P Payments",
                body: "Pay merchants, riders, artisans, and creators directly via Mobile Money, Bank Transfer, GhQR, or MetaMask Web3 Crypto (ETH, USDT, USDC, WBTC)—secured with a 4-digit Handover PIN and SHA-256 Official Receipt.",
                linkLabel: "Open SoulPay Wallet ↗",
                url: "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/aetherhost/live/soulpay.soul"
              },
              {
                title: "2. Offline QR Receipt Scanner & Global USSD",
                body: "Scan any P2P Receipt QR with your phone camera, verify SHA-256 receipts offline, and dial Mobile Money or Bank USSD shortcodes across Africa and global carriers with zero mobile data.",
                linkLabel: "Open Offline Pass & QR Scanner ↗",
                url: "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/aetherhost/live/pass.soul"
              },
              {
                title: "3. Cross-Device 6-Digit Sync & PIN Recovery",
                body: "Transfer your Pinned Favorites, Language, Currency, and Offline Passes between laptop and mobile using a one-time 6-digit code—and protect your wallet with a 12-character Recovery Key.",
                linkLabel: "Open Quick-Start & Sync Vault ↗",
                url: "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/aetherhost/live/start.soul"
              },
              {
                title: "4. Multi-Channel App Installation",
                body: "Install Prism App Store or any of the 58+ .soul apps directly to your Home Screen, download Android APKs, or save self-contained Offline App Capsules (.html) that run without internet.",
                linkLabel: "Explore Master Ecosystem Hub ↗",
                url: "https://" + ["api", "credibleartisans", "com"].join(".") + "/public/aetherhost/live/hub.soul"
              }
            ].slice(tourStep, tourStep + 1).map((step) => (
              <div key={step.title} className="space-y-3">
                <h3 className="text-base font-extrabold text-white">{step.title}</h3>
                <p className="text-xs leading-relaxed text-slate-300">{step.body}</p>
                <a
                  href={step.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                >
                  {step.linkLabel}
                </a>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={tourStep === 0}
                onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                ← Back
              </button>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-1.5 w-5 rounded-full ${i === tourStep ? "bg-violet-400" : "bg-slate-700"}`} />
                ))}
              </div>
              {tourStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setTourStep((s) => Math.min(3, s + 1))}
                  className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-extrabold cursor-pointer"
                >
                  Next →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowTourModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold cursor-pointer"
                >
                  Done ✓
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showMerchantsModal && (
        <div
          onClick={() => setShowMerchantsModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-slate-900 p-5 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-extrabold text-amber-300">🏪 Verified Merchants &amp; 1-Tap Direct P2P Pay</h2>
              <button type="button" onClick={() => setShowMerchantsModal(false)} className="text-slate-400 hover:text-white font-bold cursor-pointer">✕</button>
            </div>
            <p className="text-xs text-slate-400">
              All merchants below settle 100% peer-to-peer with 4-digit Handover PIN protection and SHA-256 Official Receipts.
            </p>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {merchantsLoading ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading verified merchants...</div>
              ) : verifiedMerchants.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No verified merchant records loaded yet.</div>
              ) : (
                verifiedMerchants.map((m: any, idx: number) => {
                  const key = String(m.merchant_key || "");
                  const name = String(m.merchant_name || key || "Verified Merchant");
                  const isCrypto = key.startsWith("0x");
                  const payUrl = "https://" + ["api", "credibleartisans", "com"].join(".") +
                    "/public/aetherhost/live/soulpay.soul?pay=1&to=" + encodeURIComponent(name) +
                    "&net=" + encodeURIComponent(isCrypto ? "CRYPTO" : "MTN") +
                    "&acct=" + encodeURIComponent(key);
                  return (
                    <div key={key + idx} className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-emerald-300 truncate">🛡️ {name}</div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">
                          {key.length > 10 ? key.slice(0, 6) + "..." + key.slice(-4) : key} • Routed Vol: {m.total_routed_volume || "0.00"}
                        </div>
                      </div>
                      <a
                        href={payUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-white transition"
                      >
                        📲 Pay Direct ↗
                      </a>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {showSosModal && (
        <div
          onClick={() => setShowSosModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-rose-500/50 bg-slate-900 p-5 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-extrabold text-rose-300">🆘 Offline SOS &amp; Global Emergency Quick-Dial</h2>
              <button type="button" onClick={() => setShowSosModal(false)} className="text-slate-400 hover:text-white font-bold cursor-pointer">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <a href="tel:112" className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-2.5 text-center text-rose-100 hover:bg-rose-900/50">🚨 Unified SOS: 112</a>
              <a href="tel:193" className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-2.5 text-center text-amber-100 hover:bg-amber-900/50">🚑 Ambulance: 193</a>
              <a href="tel:191" className="rounded-xl border border-sky-500/40 bg-sky-950/40 p-2.5 text-center text-sky-100 hover:bg-sky-900/50">🚓 Police: 191</a>
              <a href="tel:192" className="rounded-xl border border-orange-500/40 bg-orange-950/40 p-2.5 text-center text-orange-100 hover:bg-orange-900/50">🚒 Fire Service: 192</a>
              <a href="tel:999" className="rounded-xl border border-slate-700 bg-slate-800/80 p-2.5 text-center text-slate-200">🌍 UK / KE / UG: 999</a>
              <a href="tel:emergency services" className="rounded-xl border border-slate-700 bg-slate-800/80 p-2.5 text-center text-slate-200">🌎 US / CA: emergency services</a>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={shareCurrentGps}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-extrabold text-white cursor-pointer"
              >
                📍 Copy Live GPS Coordinates for Responder
              </button>
              {sosGpsText && <div className="rounded-lg bg-slate-950 border border-slate-800 p-2 text-[11px] text-emerald-300 break-all">{sosGpsText}</div>}
              <a
                href={"https://" + ["api", "credibleartisans", "com"].join(".") + "/public/aetherhost/live/safety.soul"}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-xl border border-rose-400/50 bg-rose-500/15 py-2 text-center text-xs font-bold text-rose-200 hover:bg-rose-500/25"
              >
                🛡️ Open Full Live GPS Trip Beacon (safety.soul) ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {showReceiptsModal && (
        <div
          onClick={() => setShowReceiptsModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-emerald-500/40 bg-slate-900 p-5 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-extrabold text-emerald-300">🔔 Live P2P Settlements &amp; SHA-256 Receipts</h2>
              <button
                type="button"
                onClick={() => setShowReceiptsModal(false)}
                className="text-slate-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex gap-2">
              <input
                value={receiptQuery}
                onChange={(e) => setReceiptQuery(e.target.value)}
                placeholder="Enter Receipt Code (e.g. P2P-3C01DE)"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white"
              />
              <button
                type="button"
                onClick={() => verifyReceiptByCode(receiptQuery)}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Verify
              </button>
            </div>

            {receiptLookupResult && (
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${receiptLookupResult.ok ? "border-emerald-500/50 bg-emerald-950/30" : "border-rose-500/50 bg-rose-950/30 text-rose-200"}`}>
                {receiptLookupResult.ok ? (
                  <>
                    <div className="font-extrabold text-emerald-300">
                      ✅ {receiptLookupResult.receipt.instruction_code} • {receiptLookupResult.receipt.status}
                    </div>
                    <div>
                      Amount: <strong>{receiptLookupResult.receipt.gross_amount} {receiptLookupResult.receipt.currency}</strong> via <strong>{receiptLookupResult.receipt.recipient_network}</strong>
                    </div>
                    <div>
                      Recipient: {receiptLookupResult.receipt.recipient_name || "—"} ({receiptLookupResult.receipt.recipient_account})
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 break-all">
                      SHA-256: {receiptLookupResult.receipt.receipt_proof_hash || "Pending 4-Digit Handover PIN"}
                    </div>
                  </>
                ) : (
                  <div>❌ {receiptLookupResult.error}</div>
                )}
              </div>
            )}

            <div className="max-h-72 overflow-y-auto space-y-2">
              {receiptLoading ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading live settlements...</div>
              ) : receiptFeed.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No settlements recorded yet.</div>
              ) : (
                receiptFeed.map((it: any) => (
                  <div
                    key={it.instruction_code}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-emerald-300">
                        {it.status === "CONFIRMED" ? "✅" : "⏳"} {it.instruction_code} • {it.gross_amount} {it.currency}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {it.recipient_network} → {it.recipient_name || it.masked_account} ({it.portal_slug})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setReceiptQuery(it.instruction_code); verifyReceiptByCode(it.instruction_code); }}
                      className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {prismToastMsg && (
        <div className="fixed bottom-4 right-4 z-50 max-w-xs rounded-xl border border-emerald-400/50 bg-slate-900/95 px-4 py-2.5 text-xs font-bold text-emerald-100 shadow-2xl backdrop-blur">
          {prismToastMsg}
        </div>
      )}
    </div>
    </>
  );
}

export default App;
