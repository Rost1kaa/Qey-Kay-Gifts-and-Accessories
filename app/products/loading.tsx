export default function ProductsLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <div className="h-12 w-52 animate-pulse bg-neutral-200" />
        <div className="h-4 w-full max-w-2xl animate-pulse bg-neutral-100" />
      </div>

      <div className="border border-neutral-200 bg-white p-5">
        <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div className="h-11 animate-pulse bg-neutral-100" />
          <div className="h-11 animate-pulse bg-neutral-100" />
          <div className="h-11 animate-pulse bg-neutral-100" />
          <div className="h-11 animate-pulse bg-neutral-200" />
        </div>
      </div>

      <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="border border-neutral-200 bg-white">
            <div className="aspect-[4/5] animate-pulse bg-neutral-100" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-24 animate-pulse bg-neutral-100" />
              <div className="h-6 w-full animate-pulse bg-neutral-100" />
              <div className="h-4 w-20 animate-pulse bg-neutral-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
