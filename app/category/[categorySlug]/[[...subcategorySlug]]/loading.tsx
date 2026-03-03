export default function CategoryLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-5 border-b border-neutral-200 pb-6">
        <div className="h-3 w-24 animate-pulse bg-neutral-100" />
        <div className="h-12 w-80 animate-pulse bg-neutral-200" />
        <div className="h-4 w-28 animate-pulse bg-neutral-100" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-9 w-24 animate-pulse bg-neutral-100" />
          ))}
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
