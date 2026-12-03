import Link from "next/link";
import { SourcesManager } from "@/components/radar/ops/sources-manager";
import {
  listNewsSources,
  listYoutubeChannels,
  listYoutubeQueries,
} from "@/lib/ops/source-queries";

export default async function OpsSourcesPage() {
  const [channels, queries, news] = await Promise.all([
    listYoutubeChannels(),
    listYoutubeQueries(),
    listNewsSources(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/ops/tools" className="text-sm text-zinc-500 hover:text-signal">
          ← Tools
        </Link>
        <h2 className="mt-2 text-xl font-semibold">Fuentes</h2>
        <p className="mt-1 max-w-2xl text-sm text-zinc-400">
          Canales de YouTube, búsquedas y fuentes de noticias que alimentan el radar. Los cambios se
          aplican en la siguiente ejecución de los colectores.
        </p>
      </div>
      <SourcesManager channels={channels} queries={queries} news={news} />
    </div>
  );
}
