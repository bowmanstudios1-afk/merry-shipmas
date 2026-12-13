import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";

// Display: Bricolage Grotesque (loud, a bit rough, built for big headlines).
// Body: Instrument Sans (plain and readable at small sizes, tabular numerals for timers).
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});
const body = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cold-Call Sparring Partner",
  description:
    "Cold-call an AI small-business owner, get pushed back on like a real call, and get a brutally specific scorecard.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0e0d0c",
};

// Merry Shipmas user counter (F4b). Project slug from https://app.merryshipmas.com/ms/project.
// Empty string leaves the counter script out.
const MERRY_SHIPMAS_PROJECT = "ai-cold-call-sparring-partner-f14e43";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        {MERRY_SHIPMAS_PROJECT && (
          <script defer src="https://app.merryshipmas.com/u.js" data-project={MERRY_SHIPMAS_PROJECT}></script>
        )}
      </body>
    </html>
  );
}
