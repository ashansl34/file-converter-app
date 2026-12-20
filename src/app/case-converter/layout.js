export const metadata = {
  metadataBase: new URL("https://easy2convert.xyz"),
  title: "Text Case Converter & Word Counter | Easy2Convert",
  description: "Easily transform text into UPPERCASE, lowercase, Title Case, camelCase, or snake_case instantly. Includes live word count and character count.",
  keywords: "text case converter, uppercase converter, lowercase converter, title case generator, camelcase generator, snake_case converter, pascalcase converter, kebab-case generator, alternating case, sentence case converter, online word counter, character counter tool, offline case converter, developer text tools, text format converter",
  alternates: {
    canonical: "https://easy2convert.xyz/case-converter",
  },
  openGraph: {
    title: "Text Case Converter & Word Counter | Easy2Convert",
    description: "Easily transform text into UPPERCASE, lowercase, Title Case, camelCase, or snake_case instantly. Includes live word count and character count.",
    url: "https://easy2convert.xyz/case-converter",
    type: "website",
  }
};

export default function Layout({ children }) {
  return <>{children}</>;
}
