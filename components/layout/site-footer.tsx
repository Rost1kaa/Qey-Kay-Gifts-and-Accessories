import { SITE_FULL_NAME } from "@/lib/brand";

import { AppLink } from "@/components/ui/AppLink";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer id="contact" className="mt-28 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <h3 className="text-2xl text-black">ქეი</h3>
            <p className="text-base leading-7 text-neutral-600">
              კომპანია ქეი შეიქმნა 2020 წელს, რადგან გავალამაზოთ ადამიანების ყოველდღიურობა.
            </p>
          </div>

          <div>
            <h4 className="footer-heading text-base text-black">პირობები</h4>
            <ul className="mt-4 space-y-3 text-base text-neutral-600">
              <li>
                <AppLink href="/about" className="no-underline hover:text-black">
                  ჩვენს შესახებ
                </AppLink>
              </li>
              <li>
                <AppLink href="/terms" className="no-underline hover:text-black">
                  ვადები და პირობები
                </AppLink>
              </li>
              <li>
                <AppLink href="/privacy-policy" className="no-underline hover:text-black">
                  კონფიდენციალურობის პოლიტიკა
                </AppLink>
              </li>
              <li>
                <AppLink href="/rules" className="no-underline hover:text-black">
                  წესები და პირობები
                </AppLink>
              </li>
              <li>
                <AppLink href="/privacy" className="no-underline hover:text-black">
                  ინფორმაციის კონფიდენციალურობა
                </AppLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading text-base text-black">კატეგორიები</h4>
            <ul className="mt-4 space-y-3 text-base text-neutral-600">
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
            <h4 className="footer-heading text-base text-black">კონტაქტი</h4>
            <ul className="mt-4 space-y-3 text-base text-neutral-600">
              <li>თბილისი, საქართველო</li>
              <li>contact@qey.ge</li>
              <li>+995 599 551 441</li>
              <li>ვმუშაობთ 24/7</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-neutral-200 pt-6 text-base text-neutral-500">
          © {year} {SITE_FULL_NAME}
        </div>
      </div>
    </footer>
  );
}
