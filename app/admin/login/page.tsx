"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "../../components/i18n/LanguageProvider";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";

export default function AdminLoginPage() {
  const { copy } = useLanguage();
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const supabase = createSupabaseBrowserClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError || !data.user) {
      setError(process.env.NODE_ENV === "development" && signInError ? signInError.message : copy.admin.invalidCredentials);
      setLoading(false);
      return;
    }

    const { data: admin } = await supabase.from("admin_users").select("active").eq("id", data.user.id).eq("active", true).maybeSingle();
    if (!admin) {
      await supabase.auth.signOut();
      setError(copy.admin.accessDenied);
      setLoading(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <Link className="brand-mark" href="/"><span className="brand-mark__dot" aria-hidden="true" /><span>Snack <b>Delicias</b> MyA</span></Link>
        <p className="eyebrow">{copy.admin.dashboard}</p>
        <h1>{copy.admin.loginTitle}</h1>
        <p className="admin-muted">{copy.admin.loginDescription}</p>
        <form className="admin-form" onSubmit={handleSubmit}>
          <label>{copy.admin.email}<input autoComplete="email" name="email" required type="email" /></label>
          <label>{copy.admin.password}<input autoComplete="current-password" name="password" required type="password" /></label>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          <button className="button-primary" disabled={loading} type="submit">{loading ? copy.admin.loggingIn : copy.admin.login}</button>
          <Link className="admin-text-link" href="/auth/forgot-password">{copy.admin.forgotPassword}</Link>
        </form>
      </div>
    </main>
  );
}
