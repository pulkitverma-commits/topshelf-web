import Image from "next/image";
import type { MacApp } from "@/config/mac-apps";

export function MacAppLogo({ app, size }: { app: MacApp; size: number }) {
  return (
    <Image
      src={`/mac-app-icons/${app.id}.webp`}
      alt=""
      width={size}
      height={size}
      unoptimized
      className="shrink-0 drop-shadow-[0_7px_12px_rgba(36,26,52,0.16)]"
    />
  );
}
