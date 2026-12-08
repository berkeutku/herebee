import Link from "next/link";
import BeeMascot from "./BeeMascot";

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="HEREBEE ana sayfa">
      <BeeMascot size={40} animated={false} />
      <span className="font-display text-2xl font-bold tracking-tight text-bee-700">
        HERE<span className="text-honey-500">BEE</span>
      </span>
    </Link>
  );
}
