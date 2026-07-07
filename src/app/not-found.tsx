"use client";

import Link from "next/link";
import { useSession } from "@/store/session";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const { lang } = useSession();

  return (
    <div className="mx-auto max-w-[600px] px-4 py-20 text-center">
      <h1 className="text-6xl font-bold text-[var(--saffron-strong)]">404</h1>
      <h2 className="mt-4 text-2xl font-bold text-[var(--ink)]">
        {t(lang, "common.notFound") || "Page Not Found"}
      </h2>
      <p className="mt-2 text-[var(--muted)]">
        The page you are looking for does not exist.
      </p>
      <div className="mt-6">
        <Link href="/" passHref legacyBehavior>
          <Button asChild size="lg" className="min-w-[200px]">
            <a>{t(lang, "nav.home") || "Back to Home"}</a>
          </Button>
        </Link>
      </div>
    </div>
  );
}
