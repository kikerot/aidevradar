import type { Metadata } from "next";
import Link from "next/link";
import { requireOperatorOrRedirect } from "@/lib/ops/require-operator";
import { LogoutButton } from "@/components/logout-button";

export const metadata: Metadata = {
  title: "Ops · Tools",
  robots: { index: false, follow: false },
};

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  const op = await requireOperatorOrRedirect();

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8 text-zinc-100">
      <header className="mb-8 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">Ops</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tools panel</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Fuentes de precios, categorías y publicación. Sin precios a mano.
            </p>
            <nav className="mt-3 flex flex-wrap gap-3 text-sm">
              <Link href="/ops/tools" className="text-zinc-300 hover:text-signal">
                Tools
              </Link>
              <Link href="/ops/resources" className="text-zinc-300 hover:text-signal">
                Recursos
              </Link>
              <Link href="/ops/sources" className="text-zinc-300 hover:text-signal">
                Fuentes
              </Link>
              {op.role === "owner" ? (
                <Link href="/ops/users" className="text-zinc-300 hover:text-signal">
                  Operadores
                </Link>
              ) : null}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-zinc-400">
            <span>{op.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
