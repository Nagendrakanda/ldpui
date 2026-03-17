"use client";

import { useRouter } from "next/navigation";

export default function BackLink({
  label,
  className,
}: Readonly<{
  label: string;
  className?: string;
}>) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className={className}
    >
      {label}
    </button>
  );
}
