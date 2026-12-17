import BeeMascot, { type BeeMood } from "./BeeMascot";

/**
 * Maskot ve konuşma balonu: sayfanın o anki durumunu arının ağzından tek cümleyle söyler.
 * Balon arıya doğru küçük bir kuyrukla bağlanır.
 */
export default function BeeSays({
  mood = "cool",
  children,
  size = 84,
  side = "left",
  animated = false,
  className = "",
}: {
  mood?: BeeMood;
  children: React.ReactNode;
  size?: number;
  side?: "left" | "right";
  animated?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-end gap-2 ${side === "right" ? "flex-row-reverse" : ""} ${className}`}>
      <BeeMascot
        mood={mood}
        size={size}
        animated={animated}
        className="shrink-0 drop-shadow-[2px_3px_0_rgb(28_23_38_/_0.18)]"
      />
      <div className={`bubble mb-3 max-w-[260px] ${side === "right" ? "bubble-r" : "bubble-l"}`}>{children}</div>
    </div>
  );
}
