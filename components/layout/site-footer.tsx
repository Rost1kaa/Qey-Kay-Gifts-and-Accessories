import { AppLink } from "@/components/ui/AppLink";

export function SiteFooter() {
  return (
    <footer id="contact" className="mt-28 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <h3 className="font-editorial text-2xl tracking-[0.18em] text-black">QEY</h3>
            <p className="text-sm leading-7 text-neutral-600">
              პრემიუმ მინიმალისტური საჩუქრები და აქსესუარები თანამედროვე ქართული ესთეტიკით.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-black">ნავიგაცია</h4>
            <ul className="mt-4 space-y-3 text-sm text-neutral-600">
              <li>
                <AppLink href="/" className="no-underline hover:text-black">
                  მთავარი
                </AppLink>
              </li>
              <li>
                <AppLink href="/products" className="no-underline hover:text-black">
                  პროდუქტები
                </AppLink>
              </li>
              <li>
                <AppLink href="/modern-tech" className="no-underline hover:text-black">
                  ტექნოლოგიები
                </AppLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-black">კატეგორიები</h4>
            <ul className="mt-4 space-y-3 text-sm text-neutral-600">
              <li>
                <AppLink href="/category/sakopatsxovrebo-nivtebi" className="no-underline hover:text-black">
                  საყოფაცხოვრებო ნივთები
                </AppLink>
              </li>
              <li>
                <AppLink href="/category/aqsesuarebi" className="no-underline hover:text-black">
                  აქსესუარები
                </AppLink>
              </li>
              <li>
                <AppLink href="/category/xelnaketi-suvenirebi-da-naxatebi" className="no-underline hover:text-black">
                  ხელნაკეთი სუვენირები და ნახატები
                </AppLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-black">კონტაქტი</h4>
            <ul className="mt-4 space-y-3 text-sm text-neutral-600">
              <li>თბილისი, საქართველო</li>
              <li>hello@qey.ge</li>
              <li>+995 599 00 00 00</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-neutral-200 pt-6 text-xs uppercase tracking-[0.12em] text-neutral-500">
          © {new Date().getFullYear()} Qey ბუტიკი
        </div>
      </div>
    </footer>
  );
}
