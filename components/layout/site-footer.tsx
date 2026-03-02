import { AppLink } from "@/components/ui/AppLink";

export function SiteFooter() {
  return (
    <footer id="contact" className="mt-28 border-t border-[#ececec] bg-[#fafafa]">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <h3 className="font-editorial text-2xl tracking-[0.18em] text-[#111111]">QEY</h3>
            <p className="text-sm leading-7 text-[#555555]">
              პრემიუმ მინიმალისტური საჩუქრები და აქსესუარები თანამედროვე ქართული ესთეტიკით.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#111111]">ნავიგაცია</h4>
            <ul className="mt-4 space-y-3 text-sm text-[#555555]">
              <li>
                <AppLink href="/" className="no-underline hover:text-[#111111]">
                  მთავარი
                </AppLink>
              </li>
              <li>
                <AppLink href="/products" className="no-underline hover:text-[#111111]">
                  პროდუქტები
                </AppLink>
              </li>
              <li>
                <AppLink href="/modern-tech" className="no-underline hover:text-[#111111]">
                  ტექნოლოგიები
                </AppLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#111111]">კატეგორიები</h4>
            <ul className="mt-4 space-y-3 text-sm text-[#555555]">
              <li>
                <AppLink href="/category/sakopatsxovrebo-nivtebi" className="no-underline hover:text-[#111111]">
                  საყოფაცხოვრებო ნივთები
                </AppLink>
              </li>
              <li>
                <AppLink href="/category/aqsesuarebi" className="no-underline hover:text-[#111111]">
                  აქსესუარები
                </AppLink>
              </li>
              <li>
                <AppLink
                  href="/category/xelnaketi-suvenirebi-da-naxatebi"
                  className="no-underline hover:text-[#111111]"
                >
                  ხელნაკეთი სუვენირები და ნახატები
                </AppLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#111111]">კონტაქტი</h4>
            <ul className="mt-4 space-y-3 text-sm text-[#555555]">
              <li>თბილისი, საქართველო</li>
              <li>hello@qey.ge</li>
              <li>+995 599 00 00 00</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-[#e8e8e8] pt-6 text-xs uppercase tracking-[0.12em] text-[#777777]">
          © {new Date().getFullYear()} Qey ბუტიკი
        </div>
      </div>
    </footer>
  );
}

