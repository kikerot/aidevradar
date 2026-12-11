import { cn } from "@/lib/utils";

const SYSTEMS = {
  claude: {
    label: "Claude Code",
    icon: "/brands/claude.svg",
    invert: false,
  },
  gemini: {
    label: "Gemini CLI",
    icon: "/brands/googlegemini.svg",
    invert: false,
  },
  grok: {
    label: "Grok / xAI",
    icon: "/brands/xai.svg",
    invert: true,
  },
  opencode: {
    label: "OpenCode",
    icon: "/brands/opencode.svg",
    invert: true,
  },
  codex: {
    label: "OpenAI Codex",
    icon: "/brands/openai.svg",
    invert: true,
  },
  cursor: {
    label: "Cursor",
    icon: "/brands/cursor.svg",
    invert: true,
  },
} as const;

export type SkillSystem = keyof typeof SYSTEMS;

export const SKILL_SYSTEM_ORDER: SkillSystem[] = [
  "claude",
  "gemini",
  "grok",
  "opencode",
  "codex",
  "cursor",
];

export function SystemBadges({
  systems,
  className,
}: {
  systems: readonly string[] | null | undefined;
  className?: string;
}) {
  const known = (systems ?? []).filter((system): system is SkillSystem => system in SYSTEMS);
  const list = known.length ? known : (["claude"] as SkillSystem[]);

  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {SKILL_SYSTEM_ORDER.filter((system) => list.includes(system)).map((system) => {
        const meta = SYSTEMS[system];
        return (
          <li key={system}>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-2.5 py-1 text-[11px] font-medium text-on-surface-variant"
              title={meta.label}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={meta.icon}
                alt=""
                width={14}
                height={14}
                className={cn("h-3.5 w-3.5 shrink-0 object-contain", meta.invert && "dark:invert")}
                loading="lazy"
              />
              {meta.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
