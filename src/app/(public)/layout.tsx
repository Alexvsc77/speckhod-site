import { MapPreferences } from "@/components/forms/map-preferences";
import { mapsCapabilities } from "@/modules/maps/capabilities";

import { PublicEvents } from "@/components/layout/public-events";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        К содержимому
      </a>
      <PublicEvents />
      <SiteHeader
        phone={process.env.CONTACT_PHONE}
        email={process.env.CONTACT_EMAIL}
      />
      <main id="main-content" tabIndex={-1}>
        <MapPreferences value={mapsCapabilities()}>{children}</MapPreferences>
      </main>
      <SiteFooter />
    </>
  );
}
