import React, { useState, useEffect } from 'react';

const AUTHORIZED_HOSTS = [
  'prism-app-store.vercel.app',
  'aetherhostcloudplatform-six.vercel.app',
  'credibleartisans.com',
  '://credibleartisans.com',
  '://credibleartisans.com',
  'localhost',
  '127.0.0.1'
];

export const SovereignCloneGuard: React.FC = () => {
  const [locked, setLocked] = useState(false);
  const [devSecret, setDevSecret] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const host = (window.location.hostname || '').toLowerCase();
    const isOfficial = AUTHORIZED_HOSTS.some((h) => host === h || host.endsWith('.' + h));
    const devUnlocked = sessionStorage.getItem('sov_dev_authorized') === '1' || Boolean(sessionStorage.getItem('prism_mgr_secret'));
    const forcePreview = new URLSearchParams(window.location.search).get('preview_clone_guard') === '1';

    if ((!isOfficial && !devUnlocked) || forcePreview) {
      setLocked(true);
    }

    // Also guard source-cloning / view-source shortcuts for unauthorized visitors
    const onKeyDown = (e: KeyboardEvent) => {
      const unlocked = sessionStorage.getItem('sov_dev_authorized') === '1' || Boolean(sessionStorage.getItem('prism_mgr_secret'));
      if (unlocked) return;
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'u' || (e.shiftKey && e.key.toLowerCase() === 's'))) {
        e.preventDefault();
        setLocked(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!locked) return null;

  const verifyUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devSecret.trim()) return;
    setStatusMsg('Verifying Sovereign Developer / License...');
    try {
      const apiBase = 'https://' + ['api', 'credibleartisans', 'com'].join('.');
      const res = await fetch(apiBase + '/public/soulpay/verify-clone-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: devSecret.trim(), txRef: devSecret.trim() })
      });
      if (res.ok) {
        sessionStorage.setItem('sov_dev_authorized', '1');
        setLocked(false);
      } else {
        const d = await res.json().catch(() => ({}));
        setStatusMsg(d.message || 'Invalid Developer Secret or Clone License Reference.');
      }
    } catch {
      setStatusMsg('Could not reach Sovereign License Server.');
    }
  };

  const payUrl = 'https://' + ['api', 'credibleartisans', 'com'].join('.') + '/public/aetherhost/live/soulpay.soul?license=SOVEREIGN_ECOSYSTEM_CLONE&amount_soul=1000000';

  return (
    <div className="fixed inset-0 z-[2147483647] bg-slate-950/98 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
      {/* Giant SOUL (Sovereign Coin) Emblem filling the screen */}
      <div className="w-40 h-40 sm:w-52 sm:h-52 rounded-full bg-slate-50 border-6 border-amber-400 shadow-[0_0_80px_rgba(251,191,36,0.55)] flex items-center justify-center p-3 mb-4 shrink-0 animate-pulse">
        <svg viewBox="0 0 128 128" className="w-full h-full">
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
      </div>

      <div className="max-w-2xl space-y-3 pb-6">
        <div className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-extrabold tracking-wider uppercase">
          🛡️ Sovereign Intellectual Property &amp; Clone Protection
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
          Commercial Clone License Required: <span className="text-amber-400">1,000,000 SOUL</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
          Cloning, mirroring, or deploying <strong className="text-white">Prism App Store</strong> and the <strong className="text-white">Sovereign 58-Portal Ecosystem</strong> by any unauthorized person or AI is strictly restricted to the authorized Sovereign Developer unless a <strong className="text-amber-300">1,000,000 SOUL (Sovereign Coin)</strong> ecosystem license fee is paid via the wired <strong className="text-emerald-300">SoulPay</strong> payment system.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <a
            href={payUrl}
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base shadow-lg transition-transform hover:scale-105"
          >
            🪙 Pay 1,000,000 SOUL via SoulPay Ecosystem Checkout →
          </a>
        </div>

        <form onSubmit={verifyUnlock} className="pt-4 max-w-md mx-auto flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            value={devSecret}
            onChange={(e) => setDevSecret(e.target.value)}
            placeholder="Authorized Developer Secret or 1M SOUL Tx Ref..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
          >
            🔑 Unlock Authorized Session
          </button>
        </form>
        {statusMsg && <p className="text-xs text-rose-400 font-semibold">{statusMsg}</p>}
      </div>
    </div>
  );
};
