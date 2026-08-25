import { SectionHeader } from "@/components/radar/section-header";
import { EmptyRadarSection } from "@/components/radar/empty-radar-section";
import { VideoRadarCard } from "@/components/radar/videos/VideoRadarCard";
import type { RadarVideo } from "@/lib/youtube/types";

export function VideoSection({
  kicker,
  title,
  empty,
  items,
}: {
  kicker: string;
  title: string;
  empty?: string;
  items: RadarVideo[];
}) {
  return (
    <section className="mt-12">
      <SectionHeader kicker={kicker} title={title} as="h2" />
      {items.length ? (
        <div className="space-y-4">
          {items.map((item) => (
            <VideoRadarCard key={item.video_id} item={item} />
          ))}
        </div>
      ) : empty ? (
        <EmptyRadarSection message={empty} />
      ) : null}
    </section>
  );
}
