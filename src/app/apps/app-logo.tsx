import Image from "next/image";

export function AppLogo({ id, size }: { id: string; size: number }) {
  return (
    <Image
      src={`/app-logos/${id}.webp`}
      alt=""
      width={size}
      height={size}
      unoptimized
      draggable={false}
      className="shrink-0 object-contain"
    />
  );
}
