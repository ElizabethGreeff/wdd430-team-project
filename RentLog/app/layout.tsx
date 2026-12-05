import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {

  title: {
    default: "RentLog | Rental Property Management",
    template: "%s | RentLog",
  },
  description:
    "Document rental property conditions, manage inspections, and track maintenance expenses with RentLog.",
  openGraph: {
    title: "RentLog | Rental Property Management",
    description:
      "Keep track of rental property conditions, inspections, and maintenance expenses.",
    siteName: "RentLog",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
