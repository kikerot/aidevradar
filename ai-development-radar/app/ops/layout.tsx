import type { Metadata } from "next";
import { requireOperatorOrRedirect } from "@/lib/ops/require-operator";

export const metadata: Metadata = {
  title: "Ops · Tools",
  robots: { index: false, follow: false },
};

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  await requireOperatorOrRedirect();
  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8 text-zinc-100">
      <header className="mb-8 border-b border-white/10 pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">Ops</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tools panel</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Fuentes de precios, categorías y publicación. Sin precios a mano.
        </p>
      </header>
      {children}
    </div>
  );
}
