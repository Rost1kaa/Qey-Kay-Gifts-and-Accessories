export default function ProductDetailLoading() {
  return (
    <div className="space-y-14">
      <div className="grid gap-10 border border-neutral-200 bg-white p-6 lg:grid-cols-[1fr_0.9fr] lg:p-10">
        <div className="aspect-[4/5] animate-pulse bg-neutral-100" />
        <div className="space-y-4">
          <div className="h-3 w-40 animate-pulse bg-neutral-100" />
          <div className="h-14 w-3/4 animate-pulse bg-neutral-200" />
          <div className="h-8 w-28 animate-pulse bg-neutral-200" />
          <div className="h-24 w-full animate-pulse bg-neutral-100" />
          <div className="h-12 w-full animate-pulse bg-neutral-100" />
          <div className="h-11 w-56 animate-pulse bg-neutral-200" />
        </div>
      </div>

      <section className="space-y-6">
        <div className="h-10 w-72 animate-pulse bg-neutral-200" />
        <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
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
      </section>
    </div>
  );
}
