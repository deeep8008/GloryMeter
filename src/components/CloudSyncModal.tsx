"use client";

import { useState } from "react";
import {
  Cloud,
  CloudOff,
  Lock,
  Mail,
  KeyRound,
  RefreshCw,
  LogOut,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Download,
} from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { SyncStatus } from "@/lib/cloudSync";

interface CloudSyncModalProps {
  open: boolean;
  onClose: () => void;
  user: { id: string; email: string } | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  onSyncNow: () => Promise<void>;
  onPullCloud: () => Promise<void>;
  onSignOut: (clearLocal: boolean) => Promise<void>;
}

type AuthTab = "password" | "magic_link";
type PasswordMode = "signin" | "signup";

export default function CloudSyncModal({
  open,
  onClose,
  user,
  syncStatus,
  lastSyncedAt,
  syncError,
  onSyncNow,
  onPullCloud,
  onSignOut,
}: CloudSyncModalProps) {
  const [authTab, setAuthTab] = useState<AuthTab>("password");
  const [passwordMode, setPasswordMode] = useState<PasswordMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  if (!open) return null;

  const configured = isSupabaseConfigured();

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setNotice({ type: "err", text: "Enter both email and password." });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      if (passwordMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo:
              typeof window !== "undefined" ? window.location.origin : undefined,
          },
        });
        if (error) throw error;
        if (data.session) {
          setNotice({
            type: "ok",
            text: "Account created & Cloud Sync enabled.",
          });
        } else {
          setNotice({
            type: "ok",
            text: "Confirmation email sent. Open the link in your inbox to complete sign up.",
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        setNotice({
          type: "ok",
          text: "Signed in! Syncing your vault...",
        });
      }
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Authentication failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setNotice({ type: "err", text: "Enter your email address." });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          emailRedirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (error) throw error;
      setNotice({
        type: "ok",
        text: "Magic link sent! Click the link in your email to sign in automatically.",
      });
    } catch (err) {
      setNotice({
        type: "err",
        text:
          err instanceof Error ? err.message : "Failed to send magic link.",
      });
    } finally {
      setBusy(false);
    }
  };

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString()
    : "Not synced yet";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030508]/80 backdrop-blur-sm fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#0E151F] border border-[#1B2838] shadow-[0_0_32px_rgba(0,240,255,0.1)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#070B10] border-b border-[#1B2838]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center">
              {user ? (
                <Cloud className="w-4 h-4 text-[#00FF9D]" />
              ) : (
                <Lock className="w-4 h-4 text-[#00F0FF]" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {user ? "Cloud Sync Active" : "Optional Cloud Sync"}
              </h2>
              <p className="text-[11px] text-[#8B9EB3]">
                {user
                  ? user.email
                  : "Local-first by default · Browser-only unless you sign in"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8B9EB3] hover:text-[#F8FAFC] hover:bg-[#141E2B] cursor-pointer transition-colors"
            aria-label="Close Cloud Sync dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Privacy Reassurance Banner */}
          <div className="rounded-xl bg-[#070B10] border border-[#1B2838] p-3 text-xs text-[#8B9EB3] leading-relaxed flex items-start gap-2.5">
            <CloudOff className="w-4 h-4 text-[#00F0FF] flex-shrink-0 mt-0.5" />
            <div>
              <span className="text-[#F8FAFC] font-semibold">
                Privacy-first guarantee:
              </span>{" "}
              You never have to create an account. Stay in{" "}
              <span className="text-[#00FF9D] font-medium">Local Mode</span>{" "}
              forever with JSON backup, or sign in only when you want
              multi-device sync.
            </div>
          </div>

          {!configured ? (
            /* Case 1: Supabase env vars not configured yet */
            <div className="space-y-3">
              <div className="rounded-xl bg-[#070B10] border border-[#00F0FF]/30 p-3.5 space-y-2 text-xs">
                <p className="font-semibold text-[#00F0FF]">
                  Running in Local-Only Mode
                </p>
                <p className="text-[#8B9EB3] leading-relaxed">
                  Cloud Sync backend credentials aren&apos;t connected on this
                  deployment yet, so everything stays strictly in your
                  browser&apos;s <code className="text-[#F8FAFC]">localStorage</code>.
                </p>
                <div className="pt-1 text-[11px] text-[#8B9EB3] space-y-1 font-mono">
                  <p className="text-[#F8FAFC] font-sans font-semibold">
                    To enable Supabase sync (free tier):
                  </p>
                  <p>1. Run supabase/schema.sql in Supabase SQL Editor</p>
                  <p>2. Set NEXT_PUBLIC_SUPABASE_URL</p>
                  <p>3. Set NEXT_PUBLIC_SUPABASE_ANON_KEY</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] font-bold text-xs cursor-pointer transition-colors"
              >
                Continue in Local Mode
              </button>
            </div>
          ) : user ? (
            /* Case 2: Signed In */
            <div className="space-y-4">
              <div className="rounded-xl bg-[#070B10] border border-[#1B2838] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#8B9EB3]">Sync Status</span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      syncStatus === "synced"
                        ? "text-[#00FF9D]"
                        : syncStatus === "syncing"
                        ? "text-[#00F0FF]"
                        : "text-danger"
                    }`}
                  >
                    {syncStatus === "synced" && (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Synced
                      </>
                    )}
                    {syncStatus === "syncing" && (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Syncing...
                      </>
                    )}
                    {syncStatus === "error" && (
                      <>
                        <AlertCircle className="w-3.5 h-3.5" />
                        Sync Error
                      </>
                    )}
                    {(syncStatus === "local_only" ||
                      syncStatus === "not_configured") &&
                      "Ready"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8B9EB3]">Last Synced</span>
                  <span className="text-[#F8FAFC] font-mono text-[11px]">
                    {formattedLastSync}
                  </span>
                </div>
                {syncError && (
                  <p className="text-[11px] text-danger pt-1">{syncError}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    setBusy(true);
                    setNotice(null);
                    try {
                      await onSyncNow();
                      setNotice({ type: "ok", text: "Vault synced to cloud." });
                    } catch (err) {
                      setNotice({
                        type: "err",
                        text:
                          err instanceof Error ? err.message : "Sync failed.",
                      });
                    } finally {
                      setBusy(false);
                    }
                  }}
                  disabled={busy}
                  className="py-2.5 px-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-50 text-[#070B10] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`}
                  />
                  Sync Now
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setBusy(true);
                    setNotice(null);
                    try {
                      await onPullCloud();
                      setNotice({
                        type: "ok",
                        text: "Latest cloud snapshot loaded.",
                      });
                    } catch (err) {
                      setNotice({
                        type: "err",
                        text:
                          err instanceof Error ? err.message : "Pull failed.",
                      });
                    } finally {
                      setBusy(false);
                    }
                  }}
                  disabled={busy}
                  className="py-2.5 px-3 rounded-xl bg-[#070B10] hover:bg-[#141E2B] border border-[#1B2838] hover:border-[#00FF9D]/50 text-[#F8FAFC] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#00FF9D]" />
                  Pull Cloud
                </button>
              </div>

              {notice && (
                <p
                  className={`text-xs font-medium ${
                    notice.type === "ok" ? "text-[#00FF9D]" : "text-danger"
                  }`}
                >
                  {notice.text}
                </p>
              )}

              <div className="pt-2 border-t border-[#1B2838] space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    setBusy(true);
                    await onSignOut(false);
                    setBusy(false);
                  }}
                  disabled={busy}
                  className="w-full py-2 px-3 rounded-xl bg-[#070B10] hover:bg-[#141E2B] border border-[#1B2838] text-[#8B9EB3] hover:text-[#F8FAFC] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out (Keep Local Browser Data)
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setBusy(true);
                    await onSignOut(true);
                    setBusy(false);
                  }}
                  disabled={busy}
                  className="w-full py-2 px-3 rounded-xl bg-[#070B10] hover:bg-danger/10 border border-[#1B2838] hover:border-danger/40 text-[#5E7187] hover:text-danger text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Sign Out &amp; Clear Local Copy (Shared PC)
                </button>
              </div>
            </div>
          ) : (
            /* Case 3: Configured, Not Signed In */
            <div className="space-y-4">
              {/* Auth Method Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#070B10] border border-[#1B2838]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("password");
                    setNotice(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    authTab === "password"
                      ? "bg-[#0E151F] text-[#00F0FF] border border-[#1B2838]"
                      : "text-[#8B9EB3] hover:text-[#F8FAFC]"
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Email &amp; Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("magic_link");
                    setNotice(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    authTab === "magic_link"
                      ? "bg-[#0E151F] text-[#00F0FF] border border-[#1B2838]"
                      : "text-[#8B9EB3] hover:text-[#F8FAFC]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Magic Link
                </button>
              </div>

              {authTab === "password" ? (
                <form onSubmit={handlePasswordSubmit} className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8B9EB3]">
                      {passwordMode === "signin"
                        ? "Sign in to your cloud vault"
                        : "Create a free sync account"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordMode(
                          passwordMode === "signin" ? "signup" : "signin"
                        );
                        setNotice(null);
                      }}
                      className="text-[#00F0FF] hover:text-[#00FF9D] font-semibold cursor-pointer"
                    >
                      {passwordMode === "signin"
                        ? "Need an account?"
                        : "Already have one?"}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#5E7187] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                      />
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#5E7187] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password (min 6 chars)"
                        minLength={6}
                        required
                        className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-50 text-[#070B10] font-bold text-xs cursor-pointer transition-colors"
                  >
                    {busy
                      ? "Please wait..."
                      : passwordMode === "signin"
                      ? "Sign In & Sync"
                      : "Create Account & Sync"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleMagicLinkSubmit} className="space-y-3">
                  <p className="text-xs text-[#8B9EB3]">
                    Enter your email and we&apos;ll send a one-click login link—no
                    password needed.
                  </p>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5E7187] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-50 text-[#070B10] font-bold text-xs cursor-pointer transition-colors"
                  >
                    {busy ? "Sending link..." : "Send Magic Link"}
                  </button>
                </form>
              )}

              {notice && (
                <p
                  className={`text-xs font-medium ${
                    notice.type === "ok" ? "text-[#00FF9D]" : "text-danger"
                  }`}
                >
                  {notice.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
