export const metadata = {
  metadataBase: new URL("https://easy2convert.xyz"),
  title: "Base64 Encoder & Decoder Tool | Easy2Convert",
  description: "Instantly encode text to Base64 or decode Base64 strings. Convert images into CSS/HTML Data URIs locally in your browser.",
  keywords: "base64 encoder, base64 decoder, image to data uri, text to base64, base64 string decoder, css data uri generator, base64 image converter, local base64 encoder, offline base64 tool, base64 to image, base64 to text, fast base64 encode decode, html base64 image, svg to base64, base64 utility",
  alternates: {
    canonical: "https://easy2convert.xyz/base64-converter",
  },
  openGraph: {
    title: "Base64 Encoder & Decoder Tool | Easy2Convert",
    description: "Instantly encode text to Base64 or decode Base64 strings. Convert images into CSS/HTML Data URIs locally in your browser.",
    url: "https://easy2convert.xyz/base64-converter",
    type: "website",
  }
};

export default function Layout({ children }) {
  return <>{children}</>;
}
