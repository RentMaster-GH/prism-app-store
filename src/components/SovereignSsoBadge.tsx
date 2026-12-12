import React, { useEffect, useState } from "react";

interface SsoProfile {
  authenticated: boolean;
  handle?: string;
  displayName?: string;
  soulBalance?: number;
  kycVerified?: boolean;
}

export const SovereignSsoBadge: React.FC = () => {
  const [profile, setProfile] = useState<SsoProfile | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [mode, setMode] = useState<"create" | "unlock">("create");
  const [handleInput, setHandleInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [checkMsg, setCheckMsg] = useState<string>("");
  const [handleAvailable, setHandleAvailable] = useState<boolean | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [curPin, setCurPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinMsg, setPinMsg] = useState("");
  const [pinSaving, setPinSaving] = useState(false);
  const [showForgotPin, setShowForgotPin] = useState(false);
  const [resetPhoneOrKey, setResetPhoneOrKey] = useState("");
  const [resetNewPin, setResetNewPin] = useState("");
  const [resettingUserPin, setResettingUserPin] = useState(false);
  const [resetUserMsg, setResetUserMsg] = useState("");
  const [claimPhoneInput, setClaimPhoneInput] = useState("");
  const [phoneCountryCode, setPhoneCountryCode] = useState("+233");
  const formatIntlPhone = (raw: string) => {
    const v = raw.trim();
    if (!v || /^SOV-/i.test(v)) return v;
    if (v.startsWith("+") || v.startsWith("00")) return v;
    const d = v.replace(/\D/g, "").replace(/^0+/, "");
    return d ? phoneCountryCode + d : "";
  };
  const COUNTRY_CODES = [
    ["+233","🇬🇭 +233"],["+234","🇳🇬 +234"],["+44","🇬🇧 +44"],["+1","🇺🇸 +1"],
    ["+27","🇿🇦 +27"],["+254","🇰🇪 +254"],["+225","🇨🇮 +225"],["+228","🇹🇬 +228"],
    ["+49","🇩🇪 +49"],["+33","🇫🇷 +33"],["+971","🇦🇪 +971"]
  ];
  const [claimOtpInput, setClaimOtpInput] = useState("");
  const [claimOtpSent, setClaimOtpSent] = useState(false);
  const [claimOtpHint, setClaimOtpHint] = useState("");
  const [resetOtpInput, setResetOtpInput] = useState("");
  const [resetOtpSent, setResetOtpSent] = useState(false);

  const sendOwnerPhoneOtp = async (purpose: "claim" | "reset") => {
    const ph = formatIntlPhone(purpose === "claim" ? claimPhoneInput : resetPhoneOrKey);
    const h = handleInput.trim();
    if (!ph || ph.replace(/\D/g, "").length < 9) {
      const msg = "⚠️ Enter a valid mobile number (e.g. +23324XXXXXXX) first.";
      purpose === "claim" ? setClaimOtpHint(msg) : setResetUserMsg(msg);
      return;
    }
    try {
      const r = await fetch(`${apiBase}/public/soulpay/wallet/phone-otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose, handle: h, phone: ph }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        const err = "❌ " + (d.error || "Could not send verification code.");
        purpose === "claim" ? setClaimOtpHint(err) : setResetUserMsg(err);
        return;
      }
      const codeNote = d.verificationCode ? ` (Code: ${d.verificationCode})` : "";
      if (purpose === "claim") {
        setClaimOtpSent(true);
        setClaimOtpHint("✅ Code sent to " + d.maskedPhone + codeNote);
      } else {
        setResetOtpSent(true);
        setResetUserMsg("✅ Verification code sent to " + d.maskedPhone + codeNote);
      }
    } catch {
      const err = "❌ Network error sending verification code.";
      purpose === "claim" ? setClaimOtpHint(err) : setResetUserMsg(err);
    }
  };

  const handleUserForgotPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = handleInput.trim();
    const proof = resetPhoneOrKey.trim();
    const np = resetNewPin.trim();
    if (!h || !proof || np.length < 4) {
      setResetUserMsg("⚠️ Enter your @handle, registered phone (or Recovery Key), and a 4–6 digit new PIN.");
      return;
    }
    setResettingUserPin(true);
    setResetUserMsg("");
    try {
      const isKey = /^SOV-/i.test(proof);
      const r = await fetch(`${apiBase}/public/soulpay/wallet/reset-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: h,
          phone: isKey ? "" : formatIntlPhone(proof),
          recoveryKey: isKey ? proof : "",
          otpCode: resetOtpInput.trim(),
          newPin: np,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        setResetUserMsg("❌ " + (d.error || "Could not verify phone number or Recovery Key."));
        return;
      }
      setResetUserMsg("✅ PIN reset! Unlocking your @handle...");
      setPinInput(np);
      setResetPhoneOrKey("");
      setResetNewPin("");
      setTimeout(() => { setShowForgotPin(false); setResetUserMsg(""); }, 1500);
    } catch {
      setResetUserMsg("❌ Network error resetting PIN.");
    } finally {
      setResettingUserPin(false);
    }
  };
  const [showVerifyApplyModal, setShowVerifyApplyModal] = useState(false);
  const [verifyRole, setVerifyRole] = useState("Individual Creator");
  const [verifyNote, setVerifyNote] = useState("");
  const [verifyFile, setVerifyFile] = useState<File | null>(null);
  const [verifyAppStatus, setVerifyAppStatus] = useState<any>(null);
  const [verifySubmitting, setVerifySubmitting] = useState(false);
  const [showRecModal, setShowRecModal] = useState(false);
  const [recTarget, setRecTarget] = useState("");
  const [recRecipient, setRecRecipient] = useState("");
  const [recCategory, setRecCategory] = useState("Trusted & Reliable");
  const [recOpinion, setRecOpinion] = useState("");
  const [recInbox, setRecInbox] = useState<any[]>([]);
  const [recSending, setRecSending] = useState(false);
  const [showOnline, setShowOnline] = useState<boolean>(() => typeof window !== "undefined" && localStorage.getItem("sov_show_online_status") === "true");

  const apiBase = "https://" + "api." + "credibleartisans" + ".com";
  const hubUrl = apiBase + "/public/aetherhost/live/id.soul";

  useEffect(() => {
    let active = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const incoming = params.get("soul_sso");
      if (incoming) {
        localStorage.setItem("soul_trader_token", incoming);
        params.delete("soul_sso");
        const clean = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (clean ? "?" + clean : "") + window.location.hash);
      }
    } catch {}

    const token = typeof window !== "undefined" ? localStorage.getItem("soul_trader_token") : null;
    if (!token) return;

    fetch(`${apiBase}/public/soulpay/sso/verify?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d || !d.authenticated) return;
        setProfile(d);
        try {
          localStorage.setItem("soul_active_handle", d.handle || "");
        } catch {}
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!showAuthModal) return;
    const clean = handleInput.trim().toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9_]/g, "");
    if (clean.length < 2) {
      setCheckMsg("");
      setHandleAvailable(null);
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const tok = localStorage.getItem("soul_trader_token") || "";
        const r = await fetch(`${apiBase}/public/soulpay/handle-check?handle=${encodeURIComponent("@" + clean)}&ownerToken=${encodeURIComponent(tok)}`);
        const d = await r.json();
        if (d && d.ok) {
          setHandleAvailable(Boolean(d.available));
          setCheckMsg(d.message || "");
          setSuggestions(Array.isArray(d.suggestions) ? d.suggestions : []);
        }
      } catch {}
    }, 280);
    return () => clearTimeout(timer);
  }, [handleInput, showAuthModal]);

  
  useEffect(() => {
    if (!profile?.authenticated) return;
    const ping = async (explicit?: boolean) => {
      const activeOptIn = typeof explicit === "boolean" ? explicit : showOnline;
      if (!activeOptIn && typeof explicit !== "boolean") return;
      const tok = localStorage.getItem("soul_trader_token") || "";
      try {
        const body: any = { ownerToken: tok, handle: profile.handle || "" };
        if (typeof explicit === "boolean") body.showOnline = explicit;
        await fetch(`${apiBase}/public/soulpay/presence/ping`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch {}
    };
    ping();
    const iv = setInterval(() => { if (!document.hidden) ping(); }, 45000);
    return () => clearInterval(iv);
  }, [profile?.authenticated, profile?.handle, showOnline]);

  const toggleOnlineVisibility = async () => {
    const next = !showOnline;
    setShowOnline(next);
    localStorage.setItem("sov_show_online_status", next ? "true" : "false");
    const tok = localStorage.getItem("soul_trader_token") || "";
    try {
      await fetch(`${apiBase}/public/soulpay/presence/ping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerToken: tok, handle: profile?.handle || "", showOnline: next }),
      });
    } catch {}
  };

  
  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newPin.trim())) {
      setPinMsg("New PIN must be 4–6 numeric digits.");
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setPinMsg("New PIN and confirmation do not match.");
      return;
    }
    setPinSaving(true);
    setPinMsg("");
    try {
      const tok = localStorage.getItem("soul_trader_token") || "";
      const r = await fetch(`${apiBase}/public/soulpay/wallet/change-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerToken: tok,
          handle: profile?.handle || "",
          currentPin: curPin.trim(),
          newPin: newPin.trim(),
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setPinMsg(d.error || "Could not update PIN");
        return;
      }
      setCurPin("");
      setNewPin("");
      setConfirmPin("");
      setShowPinModal(false);
      alert("🔑 " + (d.message || "Security PIN updated across the ecosystem!"));
    } catch {
      setPinMsg("Network error updating PIN.");
    } finally {
      setPinSaving(false);
    }
  };

  
  const openVerifyApplyModal = async () => {
    setShowVerifyApplyModal(true);
    try {
      const r = await fetch(`${apiBase}/public/soulpay/handle-verify/status?handle=${encodeURIComponent(profile?.handle || "")}`);
      const d = await r.json();
      if (d && d.ok) setVerifyAppStatus(d);
    } catch {}
  };

  const submitVerifyApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifySubmitting(true);
    try {
      let evidenceUrl = "";
      if (verifyFile) {
        const fd = new FormData();
        fd.append("file", verifyFile);
        const up = await fetch(`${apiBase}/public/soulmarket/upload`, { method: "POST", body: fd }).then((r) => r.json()).catch(() => ({}));
        if (up && up.mediaUrl) evidenceUrl = up.mediaUrl;
      }
      const tok = localStorage.getItem("soul_trader_token") || "";
      const r = await fetch(`${apiBase}/public/soulpay/handle-verify/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerToken: tok,
          handle: profile?.handle || "",
          roleCategory: verifyRole,
          evidenceUrl,
          note: verifyNote.trim(),
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        alert(d.error || "Could not submit verification application");
        return;
      }
      setShowVerifyApplyModal(false);
      setVerifyNote("");
      setVerifyFile(null);
      alert("✅ " + (d.message || "Verification application submitted for Store Manager review!"));
    } catch {
      alert("Network error submitting verification application.");
    } finally {
      setVerifySubmitting(false);
    }
  };

  
  const openRecommendModal = async () => {
    setShowRecModal(true);
    try {
      const tok = localStorage.getItem("soul_trader_token") || "";
      const r = await fetch(`${apiBase}/public/soulpay/recommendations/inbox?token=${encodeURIComponent(tok)}&handle=${encodeURIComponent(profile?.handle || "")}`);
      const d = await r.json();
      if (d && d.ok) {
        const merged = [...(d.forMe || []), ...(d.communityFeed || []).filter((x: any) => !(d.forMe || []).some((y: any) => y.id === x.id))];
        setRecInbox(merged.slice(0, 12));
      }
    } catch {}
  };

  const submitRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recTarget.trim() || !recRecipient.trim() || !recOpinion.trim()) {
      alert("Enter the @handle you are recommending, the recipient @handle (or public), and your opinion.");
      return;
    }
    setRecSending(true);
    try {
      const tok = localStorage.getItem("soul_trader_token") || "";
      const r = await fetch(`${apiBase}/public/soulpay/recommendations/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerToken: tok,
          fromHandle: profile?.handle || "",
          recommendedHandle: recTarget.trim(),
          recipientHandle: recRecipient.trim(),
          category: recCategory,
          opinion: recOpinion.trim(),
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        alert(d.error || "Could not send recommendation");
        return;
      }
      setRecTarget("");
      setRecRecipient("");
      setRecOpinion("");
      openRecommendModal();
    } catch {
      alert("Network error sending recommendation.");
    } finally {
      setRecSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = handleInput.trim().toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9_]/g, "");
    if (clean.length < 2 || pinInput.trim().length < 4) {
      setCheckMsg("Enter a valid @handle (2+ characters) and 4–6 digit PIN.");
      return;
    }
    if (mode === "create" && handleAvailable === false) {
      setCheckMsg(`@${clean} is already taken. Pick one of the available suggestions below or add a number/character.`);
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = mode === "create" ? "/public/soulpay/wallet/create" : "/public/soulpay/wallet/unlock";
      const r = await fetch(`${apiBase}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: clean, pin: pinInput.trim(), fullName: clean, phone: formatIntlPhone(claimPhoneInput), phoneOtp: claimOtpInput.trim() }),
      });
      const d = await r.json();
      if (!r.ok) {
        setCheckMsg(d.error || "Unable to complete request");
        if (Array.isArray(d.suggestions)) setSuggestions(d.suggestions);
        setHandleAvailable(false);
        return;
      }
      if (d.ownerToken) localStorage.setItem("soul_trader_token", d.ownerToken);
      const finalHandle = d.handle || `@${clean}`;
      localStorage.setItem("soul_active_handle", finalHandle);
      setProfile({
        authenticated: true,
        handle: finalHandle,
        soulBalance: Number(d.wallet?.soul_balance || 0),
        kycVerified: Boolean(d.wallet?.kyc_verified),
      });
      setShowAuthModal(false);
      setPinInput("");
    } catch {
      setCheckMsg("Network error connecting to Sovereign Identity server.");
    } finally {
      setSubmitting(false);
    }
  };

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        title="Expand Sovereign SSO Badge"
        style={{ position: "fixed", bottom: 14, right: 14, zIndex: 9990 }}
        className="px-2.5 py-1.5 rounded-full bg-slate-950/90 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-lg backdrop-blur"
      >
        {profile?.kycVerified ? "✅" : "🔐"}
      </button>
    );
  }

  return (
    <>
      <div
        style={{ position: "fixed", bottom: 14, right: 14, zIndex: 9990 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/90 border border-emerald-500/40 text-xs font-semibold text-slate-100 shadow-xl backdrop-blur"
      >
        {profile?.authenticated ? (
          <>
            <a href={hubUrl} target="_blank" rel="noreferrer" className="text-emerald-300 hover:text-emerald-200 font-mono">
              {showOnline ? "🟢" : "⚫"} {profile.kycVerified ? "✅" : "🪙"} {profile.handle} • {Number(profile.soulBalance || 0).toLocaleString()} SOUL
            </a>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("soul_trader_token");
                localStorage.removeItem("soul_active_handle");
                setProfile(null);
              }}
              className="text-[10px] text-slate-400 hover:text-rose-300 border-l border-slate-700 pl-2"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={toggleOnlineVisibility}
              title="Optional: Toggle whether the public can see you are online"
              className={`text-[10px] border-l border-slate-700 pl-2 cursor-pointer ${showOnline ? "text-emerald-300 font-bold" : "text-slate-400 hover:text-slate-200"}`}
            >
              {showOnline ? "🟢 Online" : "⚫ Stealth"}
            </button>
            <button
              type="button"
              onClick={() => { setPinMsg(""); setShowPinModal(true); }}
              title="Change your @handle Security PIN"
              className="text-[10px] text-sky-300 hover:text-sky-200 border-l border-slate-700 pl-2 cursor-pointer"
            >
              🔑 PIN
            </button>
            <button
              type="button"
              onClick={openRecommendModal}
              title="Recommend a @handle owner to another @handle owner"
              className="text-[10px] text-amber-300 hover:text-amber-200 border-l border-slate-700 pl-2 font-bold cursor-pointer"
            >
              🌟 Recs
            </button>
            {!profile.kycVerified && (
              <button
                type="button"
                onClick={openVerifyApplyModal}
                title="Apply for Official Verified Handle Badge"
                className="text-[10px] text-emerald-300 hover:text-emerald-200 border-l border-slate-700 pl-2 font-bold cursor-pointer"
              >
                ✓ Verify
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setShowAuthModal(true);
            }}
            className="text-sky-300 hover:text-sky-200 cursor-pointer"
          >
            🔐 Claim Unique @Handle / SSO
          </button>
        )}
        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Minimize SSO badge"
          className="text-slate-400 hover:text-white border-l border-slate-700 pl-1.5 font-mono"
        >
          −
        </button>
      </div>

      {showAuthModal && (
        <div className="fixed inset-0 z- flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 text-slate-100 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-300">🔐 Sovereign Unique @Handle</h3>
              <button type="button" onClick={() => setShowAuthModal(false)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => setMode("create")} className={`flex-1 py-1.5 rounded-lg font-bold ${mode === "create" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                Create New @Handle
              </button>
              <button type="button" onClick={() => setMode("unlock")} className={`flex-1 py-1.5 rounded-lg font-bold ${mode === "unlock" ? "bg-sky-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                Unlock Existing
              </button>
            </div>
            <div>
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                placeholder="Choose unique handle (e.g. @anon1)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-emerald-300 focus:outline-none focus:border-emerald-400"
              />
              {checkMsg && (
                <p className={`mt-1.5 text-[11px] font-semibold ${handleAvailable === false && mode === "create" ? "text-amber-300" : "text-emerald-300"}`}>
                  {handleAvailable === false && mode === "create" ? "⚠️ " : "✅ "}
                  {checkMsg}
                </p>
              )}
              {mode === "create" && handleAvailable === false && suggestions.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setHandleInput(sug)}
                      className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-mono hover:bg-emerald-500/30"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {mode === "create" && (
              <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-sky-300">📱 Recovery Phone (Optional — OTP Verified)</span>
                  <span className="text-[10px] text-slate-400">Prevents spoofing</span>
                </div>
                <div className="flex gap-1.5">
                  <select value={phoneCountryCode} onChange={(e) => setPhoneCountryCode(e.target.value)} className="px-1.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-bold cursor-pointer">{COUNTRY_CODES.map(([code, label]) => (<option key={code} value={code}>{label}</option>))}</select>
                  <input type="tel" value={claimPhoneInput} onChange={(e) => { setClaimPhoneInput(e.target.value); setClaimOtpSent(false); }} placeholder="+233 24 XXX XXXX" className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400" />
                  <button type="button" onClick={() => sendOwnerPhoneOtp("claim")} className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap">{claimOtpSent ? "Resend" : "Verify #"}</button>
                </div>
                {claimOtpSent && (<input type="text" inputMode="numeric" maxLength={6} value={claimOtpInput} onChange={(e) => setClaimOtpInput(e.target.value)} placeholder="Enter 6-digit verification code" className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/50 text-xs text-white focus:outline-none" />)}
                {claimOtpHint && <p className="text-[11px] text-emerald-300">{claimOtpHint}</p>}
              </div>
            )}
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="4–6 Digit Security PIN"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={submitting || (mode === "create" && handleAvailable === false)}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {submitting ? "⏳ Verifying..." : mode === "create" ? "✅ Claim Unique @Handle" : "🔓 Unlock @Handle"}
            </button>
            {mode !== "create" && (
              <div className="pt-1 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => { setShowForgotPin(!showForgotPin); setResetUserMsg(""); }}
                  className="w-full py-1.5 rounded-lg bg-amber-950/50 hover:bg-amber-900/60 border border-amber-500/40 text-amber-200 font-bold text-[11px] cursor-pointer"
                >
                  {showForgotPin ? "▲ Hide PIN Reset" : "🔑 Forgot PIN? Reset with Phone or Recovery Key"}
                </button>
                {showForgotPin && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
                    <p className="text-[11px] text-slate-300 leading-snug">
                      Enter your <strong>registered phone number</strong> (or 12-char Recovery Key) and choose a new PIN:
                    </p>
                    <div className="flex gap-1.5">
                      <select value={phoneCountryCode} onChange={(e) => setPhoneCountryCode(e.target.value)} className="px-1.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-bold cursor-pointer">{COUNTRY_CODES.map(([code, label]) => (<option key={code} value={code}>{label}</option>))}</select>
                      <input type="text" value={resetPhoneOrKey} onChange={(e) => { setResetPhoneOrKey(e.target.value); setResetOtpSent(false); }} placeholder="Registered Phone (+233...) or SOV-XXXX-..." className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400" />
                      {!/^SOV-/i.test(resetPhoneOrKey.trim()) && (<button type="button" onClick={() => sendOwnerPhoneOtp("reset")} className="px-2.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-extrabold text-[11px] cursor-pointer whitespace-nowrap">{resetOtpSent ? "Resend" : "Send Code"}</button>)}
                    </div>
                    {resetOtpSent && !/^SOV-/i.test(resetPhoneOrKey.trim()) && (<input type="text" inputMode="numeric" maxLength={6} value={resetOtpInput} onChange={(e) => setResetOtpInput(e.target.value)} placeholder="Enter 6-digit OTP sent to owner's phone" className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-sky-500/50 text-xs text-white focus:outline-none" />)}
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={resetNewPin}
                      onChange={(e) => setResetNewPin(e.target.value)}
                      placeholder="New 4–6 Digit PIN"
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-emerald-500/50 text-xs text-white focus:outline-none focus:border-emerald-400"
                    />
                    {resetUserMsg && (
                      <p className="text-[11px] font-semibold text-amber-300 break-words">{resetUserMsg}</p>
                    )}
                    <button
                      type="button"
                      disabled={resettingUserPin}
                      onClick={handleUserForgotPinSubmit}
                      className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs cursor-pointer"
                    >
                      {resettingUserPin ? "⏳ Resetting..." : "✅ Reset My PIN Now"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>
        </div>
      )}

      {showPinModal && profile?.authenticated && (
        <div className="fixed inset-0 z- flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form onSubmit={handleChangePinSubmit} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-sky-500/40 p-5 text-slate-100 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-sky-300">🔑 Change PIN ({profile.handle})</h3>
              <button type="button" onClick={() => setShowPinModal(false)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={curPin}
              onChange={(e) => setCurPin(e.target.value)}
              placeholder="Current 4–6 Digit PIN"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="New 4–6 Digit PIN"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="Confirm New 4–6 Digit PIN"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
            />
            {pinMsg && <p className="text-[11px] font-semibold text-rose-300">⚠️ {pinMsg}</p>}
            <button
              type="submit"
              disabled={pinSaving}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {pinSaving ? "⏳ Updating PIN..." : "✅ Update Security PIN"}
            </button>
          </form>
        </div>
      )}

      {showVerifyApplyModal && profile?.authenticated && (
        <div className="fixed inset-0 z- flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form onSubmit={submitVerifyApplication} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 text-slate-100 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-300">✓ Apply for Verified Handle ({profile.handle})</h3>
              <button type="button" onClick={() => setShowVerifyApplyModal(false)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            {verifyAppStatus?.latestApplication?.status === "PENDING" && (
              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px]">
                ⏳ Application currently pending Store Manager review.
              </div>
            )}
            {verifyAppStatus?.latestApplication?.status === "REJECTED" && (
              <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-200 text-[11px]">
                ❌ Returned: {verifyAppStatus.latestApplication.manager_reason}
                {verifyAppStatus.latestApplication.manager_guidance && (
                  <div className="mt-1 text-amber-200">💡 {verifyAppStatus.latestApplication.manager_guidance}</div>
                )}
              </div>
            )}
            <select
              value={verifyRole}
              onChange={(e) => setVerifyRole(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            >
              <option value="Individual Creator">🎨 Individual Creator / Developer</option>
              <option value="Clinic / Hospital">🏥 Clinic, Hospital or Health Worker</option>
              <option value="School / NGO">🎓 School, Church or Community NGO</option>
              <option value="Verified Merchant / Artisan">🛠️ Verified Merchant or Artisan</option>
              <option value="Community Leader">🤝 Community Elder / Organizer</option>
            </select>
            <input
              type="file"
              accept="image/*,video/*,.pdf"
              onChange={(e) => setVerifyFile(e.target.files?.item(0) || null)}
              className="w-full text-xs text-slate-300"
            />
            <textarea
              rows={2}
              value={verifyNote}
              onChange={(e) => setVerifyNote(e.target.value)}
              placeholder="Optional verification note (redact any sensitive personal details you feel uncomfortable sharing)"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              disabled={verifySubmitting}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {verifySubmitting ? "⏳ Submitting..." : "📤 Submit Verification Application"}
            </button>
          </form>
        </div>
      )}

      {showRecModal && profile?.authenticated && (
        <div className="fixed inset-0 z- flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl bg-slate-900 border border-amber-500/40 p-5 text-slate-100 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300">🌟 Recommend a @Handle Owner</h3>
              <button type="button" onClick={() => setShowRecModal(false)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            <form onSubmit={submitRecommendation} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={recTarget}
                  onChange={(e) => setRecTarget(e.target.value)}
                  placeholder="Recommend @handle"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-emerald-300"
                />
                <input
                  type="text"
                  value={recRecipient}
                  onChange={(e) => setRecRecipient(e.target.value)}
                  placeholder="To (@friend or public)"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-sky-300"
                />
              </div>
              <select
                value={recCategory}
                onChange={(e) => setRecCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="Trusted & Reliable">🤝 Trusted &amp; Reliable Soul</option>
                <option value="Skilled Artisan / Pro">🛠️ Skilled Artisan / Service Pro</option>
                <option value="Great Developer / Creator">💻 Great Developer / Creator</option>
                <option value="Verified Relief / Care">🏥 Helpful Care / Community Relief</option>
                <option value="Honest Merchant">🏪 Honest Merchant / Seller</option>
              </select>
              <textarea
                rows={2}
                value={recOpinion}
                onChange={(e) => setRecOpinion(e.target.value)}
                placeholder="Your personal feeling or opinion on why you recommend them..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                disabled={recSending}
                className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                {recSending ? "⏳ Sending..." : "🌟 Send Personal Recommendation"}
              </button>
            </form>
            <div className="border-t border-slate-800 pt-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-sky-300">📬 Recommendations Sent to You ({profile.handle})</div>
              {recInbox.length === 0 ? (
                <p className="text-[11px] text-slate-400">No recommendations yet.</p>
              ) : (
                recInbox.map((r) => (
                  <div key={r.id} className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px]">
                    <div className="flex justify-between gap-1">
                      <span>
                        <strong className="text-amber-300">{r.from_handle}</strong> → <strong className="text-emerald-300">{r.recommended_handle}</strong>
                      </span>
                      <span className="text-[10px] text-slate-400">{r.category}</span>
                    </div>
                    <p className="text-slate-200 mt-0.5">“{r.opinion}”</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
