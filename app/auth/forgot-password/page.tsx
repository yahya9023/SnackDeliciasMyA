"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../../components/i18n/LanguageProvider";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";

export default function ForgotPasswordPage() {
  const { copy } = useLanguage();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    if (resetError) {
      setError(process.env.NODE_ENV === "development" ? resetError.message : copy.admin.genericAuthError);
    } else {
      setSubmitted(true);
    }
    setLoading(false);
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <Link className="brand-mark" href="/"><span className="brand-mark__dot" aria-hidden="true" /><span>Snack <b>Delicias</b> MyA</span></Link>
        <p className="eyebrow">{copy.admin.dashboard}</p>
        <h1>{copy.admin.forgotPassword}</h1>
        <p className="admin-muted">{copy.admin.forgotPasswordDescription}</p>
        {submitted ? <p className="admin-success" role="status">{copy.admin.emailSent}</p> : <form className="admin-form" onSubmit={handleSubmit}>
          <label>{copy.admin.email}<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          <button className="button-primary" disabled={loading} type="submit">{loading ? copy.admin.loggingIn : copy.admin.sendResetLink}</button>
        </form>}
        <Link className="admin-text-link admin-back-link" href="/admin/login">{copy.admin.backToLogin}</Link>
      </div>
    </main>
  );
}