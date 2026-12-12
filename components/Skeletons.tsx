// Sayfa şeklinde yükleme iskeletleri: dokunur dokunmaz görünür, içerik gelince yerine oturur.

function Header({ wide = 56 }: { wide?: number }) {
  return (
    <div className="space-y-2">
      <div className="skeleton h-8" style={{ width: `${wide * 4}px`, maxWidth: "80%" }} />
      <div className="skeleton h-4 w-72 max-w-full" />
    </div>
  );
}

const wrap = "space-y-6";
const busy = { "aria-busy": true, "aria-label": "Yükleniyor" } as const;

/** Bugün */
export function TodaySkeleton() {
  return (
    <div className={wrap} {...busy}>
      <div className="space-y-2">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-8 w-56" />
        <div className="skeleton h-4 w-72 max-w-full" />
      </div>
      <div className="card space-y-4 p-5">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-6 w-48" />
        <div className="skeleton h-4 w-40" />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="flex items-center gap-3">
            <div className="skeleton size-10 rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-3 w-1/3" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="skeleton h-10 w-24 rounded-[10px]" />
            <div className="skeleton h-10 w-28 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Program: haftalık takvim */
export function ProgramSkeleton() {
  return (
    <div className={wrap} {...busy}>
      <div className="flex items-end justify-between gap-3">
        <Header wide={44} />
        <div className="skeleton hidden h-10 w-32 rounded-[10px] sm:block" />
      </div>
      <div className="card overflow-hidden p-3">
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((d) => (
            <div key={d} className="space-y-2">
              <div className="skeleton mx-auto h-4 w-10" />
              {Array.from({ length: (d % 3) + 2 }, (_, i) => (
                <div key={i} className="skeleton rounded-lg" style={{ height: 56 + ((d + i) % 3) * 22 }} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="card space-y-3 p-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="skeleton h-9 w-1.5 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-1/2" />
              <div className="skeleton h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Devamsızlık: sayılar ve ders kartları */
export function AbsenceSkeleton() {
  return (
    <div className={wrap} {...busy}>
      <Header wide={40} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card space-y-2 p-4">
            <div className="skeleton h-3 w-20" />
            <div className="skeleton h-7 w-12" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card space-y-3 p-5">
            <div className="flex justify-between">
              <div className="skeleton h-4 w-1/2" />
              <div className="skeleton h-5 w-14 rounded-full" />
            </div>
            <div className="skeleton h-2 w-full rounded-full" />
            <div className="skeleton h-3 w-2/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Profil ve form sayfaları */
export function FormSkeleton() {
  return (
    <div className={wrap} {...busy}>
      <Header wide={36} />
      {[0, 1].map((i) => (
        <div key={i} className="card space-y-4 p-5">
          <div className="skeleton h-5 w-40" />
          {[0, 1, 2].map((j) => (
            <div key={j} className="space-y-1.5">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-11 w-full rounded-[10px]" />
            </div>
          ))}
          <div className="skeleton h-10 w-28 rounded-[10px]" />
        </div>
      ))}
    </div>
  );
}
