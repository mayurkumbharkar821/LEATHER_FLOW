import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { CurrencyProvider } from "@/context/CurrencyContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LeatherFlow — Cross-Border Leather Export Platform",
  description:
    "Direct tannery-to-global B2B and B2C leather goods export platform featuring tiered MOQ pricing, multi-currency landed cost calculation, customs documentation, and export analytics.",
  openGraph: {
    title: "LeatherFlow — Cross-Border Leather Export Platform",
    description:
      "Source full-grain leather bags, outerwear, wallets, and belts directly from verified tanneries with live bulk pricing, customs duties, and commercial invoice PDFs.",
    type: "website",
    siteName: "LeatherFlow",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "LeatherFlow — Cross-Border Leather Export Platform",
    description:
      "Direct tannery-to-global leather goods export with MOQ tier pricing, customs tracking, and multi-currency settlement.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B0908",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen bg-obsidian font-sans text-bone antialiased overflow-x-clip">
        <div className="grain-overlay" aria-hidden="true" />
        <AuthProvider>
          <CurrencyProvider>
            <CartProvider>
              {children}
              <CartDrawer />
            </CartProvider>
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
