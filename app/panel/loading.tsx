// Panel sayfaları yüklenirken anında görünen iskelet (dokunur dokunmaz tepki verir).
export default function PanelLoading() {
  return (
    <div className="animate-fade-in space-y-6" aria-busy="true" aria-label="Yükleniyor">
      <div className="space-y-2">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-8 w-56" />
        <div className="skeleton h-4 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card space-y-2 p-4">
            <div className="skeleton h-3 w-20" />
            <div className="skeleton h-7 w-12" />
          </div>
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="skeleton h-5 w-40" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-4/5" />
          <div className="flex gap-2 pt-1">
            <div className="skeleton h-10 w-24 rounded-[10px]" />
            <div className="skeleton h-10 w-24 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
