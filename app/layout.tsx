import type { Metadata } from "next";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://formtosheet.in";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "FormToSheet — Turn Any Google Sheet into a Live Form, Mobile App & Dashboard",
    template: "%s | FormToSheet",
  },
  description:
    "Build custom data-entry forms with dropdowns, sync entries directly to Google Sheets in real time, edit rows inline, and view Area × Status pivoted reports. Start free today.",
  keywords: [
    "Google Sheets form builder",
    "Google Sheets CRM",
    "no-code database",
    "field service tracker Google Sheets",
    "expense tracker Google Sheets",
    "lead capture to Google Sheets",
    "Google Apps Script form",
  ],
  openGraph: {
    type: "website",
    url: appUrl,
    title: "FormToSheet — Turn Google Sheets into Live Forms & Dashboards",
    description:
      "Manage sales leads, field service tickets, daily expenses, and registrations directly on top of your Google Sheets.",
    siteName: "FormToSheet",
    images: [
      {
        url: "/images/hero-banner.png",
        width: 1200,
        height: 630,
        alt: "FormToSheet Mobile Form to Google Sheet Dashboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FormToSheet — Turn Google Sheets into Live Forms & Dashboards",
    description:
      "Sync custom forms, dropdowns, and pivoted analytics straight to your Google Sheets.",
    images: ["/images/hero-banner.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "FormToSheet",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "Turn any Google Sheet into a live data-entry form, mobile operations tracker, and pivoted analytics dashboard.",
    offers: [
      {
        "@type": "Offer",
        name: "Free Starter",
        price: "0",
        priceCurrency: "INR",
      },
      {
        "@type": "Offer",
        name: "PRO Unlimited",
        price: "499",
        priceCurrency: "INR",
      },
    ],
  };

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
