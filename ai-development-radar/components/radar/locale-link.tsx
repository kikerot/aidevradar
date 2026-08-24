"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useI18n } from "@/components/radar/language-provider";
import { withLocalePath } from "@/lib/i18n/routing";

type Props = ComponentProps<typeof Link>;

export function LocaleLink({ href, ...props }: Props) {
  const { locale } = useI18n();
  const nextHref =
    typeof href === "string" && href.startsWith("/") && !href.startsWith("//")
      ? withLocalePath(href, locale)
      : href;
  return <Link href={nextHref} {...props} />;
}
