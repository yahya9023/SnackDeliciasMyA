"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useLanguage } from "../../components/i18n/LanguageProvider";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";

export default function ResetPasswordPage() {
  const { copy } = useLanguage();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let active = true;

    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (active) {
        setReady(Boolean(data.session));
        if (!data.session) setError(copy.admin.invalidResetLink);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session) {
        setReady(true);
        setError("");
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [copy.admin.invalidResetLink]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError(copy.admin.genericAuthError);
      return;
    }
    if (password !== confirmation) {
      setError(copy.admin.passwordMismatch);
      return;
    }
    setLoading(true);
    const { error: updateError } = await createSupabaseBrowserClient().auth.updateUser({ password });
    if (updateError) {
      setError(copy.admin.invalidResetLink);
    } else {
      setSuccess(true);
      window.setTimeout(() => { router.push("/admin/login"); }, 1200);
    }
    setLoading(false);
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <Link className="brand-mark" href="/"><span className="brand-mark__dot" aria-hidden="true" /><span>Snack <b>Delicias</b> MyA</span></Link>
        <p className="eyebrow">{copy.admin.dashboard}</p>
        <h1>{copy.admin.resetPassword}</h1>
        {success ? <p className="admin-success" role="status">{copy.admin.resetSuccessful}</p> : !ready ? <><p className="admin-error" role="alert">{error || copy.admin.linkExpired}</p><Link className="admin-text-link admin-back-link" href="/auth/forgot-password">{copy.admin.forgotPassword}</Link></> : <form className="admin-form" onSubmit={handleSubmit}>
          <label>{copy.admin.newPassword}<input autoComplete="new-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
          <label>{copy.admin.confirmPassword}<input autoComplete="new-password" onChange={(event) => setConfirmation(event.target.value)} required type="password" value={confirmation} /></label>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          <button className="button-primary" disabled={loading} type="submit">{loading ? copy.admin.loggingIn : copy.admin.resetPassword}</button>
        </form>}
        <Link className="admin-text-link admin-back-link" href="/admin/login">{copy.admin.backToLogin}</Link>
      </div>
    </main>
  );
}