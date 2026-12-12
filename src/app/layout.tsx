import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { extensionAttributeCleanupScript } from "@/lib/ui/extension-attributes";
import "./globals.css";

// The Unisonex families (DESIGN.md, section 3): Inter for everything, Plus Jakarta Sans for headings.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Unisonex console",
    template: "%s · Unisonex console",
  },
  description: "Run Unisonex: companies, products, investors, wallets and payouts.",
  applicationName: "Unisonex",
  manifest: "/site.webmanifest",
  // Staff-only: keep every page out of search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b1f3a",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} antialiased`} suppressHydrationWarning>
      {process.env.NODE_ENV === "development" ? (
        <head>
          {/* Browser extensions (e.g. Bitdefender) mark the HTML before React hydrates it: lib/ui/extension-attributes. */}
          <script dangerouslySetInnerHTML={{ __html: extensionAttributeCleanupScript() }} />
        </head>
      ) : null}
      <body className="flex min-h-dvh flex-col" suppressHydrationWarning>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-xl focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
