import Script from "next/script";
import "./globals.css";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata = {
  metadataBase: new URL("https://easy2convert.xyz"),
  title: "Easy2Convert - Free PDF Converter, PDF to Word, PDF to JPG & PDF Merge",
  description: "Fast, 100% free client-side PDF converter: PDF to Word, PDF to JPG, PDF to Excel, PDF Merge, PDF Compressor, and PDF Editor Free with zero server uploads.",
  keywords: "pdf converter, online file converter, pdf to word, pdf to jpg, pdf merge, pdf compressor, pdf editor, client-side converter, heic to jpg, webp to png",
  alternates: {
    canonical: "https://easy2convert.xyz",
  },
  openGraph: {
    title: "Easy2Convert - Free PDF Converter, PDF to Word, PDF to JPG & PDF Merge",
    description: "Fast, 100% free client-side PDF converter: PDF to Word, PDF to JPG, PDF to Excel, PDF Merge, PDF Compressor, and PDF Editor Free.",
    url: "https://easy2convert.xyz",
    siteName: "Easy2Convert",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Easy2Convert - Free PDF Converter, PDF to Word, PDF to JPG & PDF Merge",
    description: "Fast, 100% free client-side PDF converter: PDF to Word, PDF to JPG, PDF Compressor, PDF Merge, PDF Editor Free.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Easy2Convert",
    "operatingSystem": "Web Browser",
    "applicationCategory": "UtilitiesApplication",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Fast, 100% client-side online file converter for PDF, WebP, HEIC, and a powerful online calculator suite for developers, designers, and students.",
    "url": "https://easy2convert.xyz"
  };

  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-white text-gray-800">
        {children}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3495501252331334"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
