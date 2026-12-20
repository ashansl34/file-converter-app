const fs = require('fs');
const path = require('path');

const seoData = {
  'avif-converter': {
    title: 'AVIF to WebP & PNG Converter | Easy2Convert',
    description: 'Convert AVIF images to WebP, PNG, or JPG formats quickly and securely in your browser. 100% client-side conversion, no uploads required.',
    keywords: 'avif converter, avif to webp, avif to png, avif to jpg, avif to jpeg, convert avif online, free avif converter, client side avif conversion, offline avif converter, high quality avif to jpg, fast avif converter, bulk avif converter, avif image converter, browser based avif tool, avif decoder'
  },
  'base64-converter': {
    title: 'Base64 Encoder & Decoder Tool | Easy2Convert',
    description: 'Instantly encode text to Base64 or decode Base64 strings. Convert images into CSS/HTML Data URIs locally in your browser.',
    keywords: 'base64 encoder, base64 decoder, image to data uri, text to base64, base64 string decoder, css data uri generator, base64 image converter, local base64 encoder, offline base64 tool, base64 to image, base64 to text, fast base64 encode decode, html base64 image, svg to base64, base64 utility'
  },
  'case-converter': {
    title: 'Text Case Converter & Word Counter | Easy2Convert',
    description: 'Easily transform text into UPPERCASE, lowercase, Title Case, camelCase, or snake_case instantly. Includes live word count and character count.',
    keywords: 'text case converter, uppercase converter, lowercase converter, title case generator, camelcase generator, snake_case converter, pascalcase converter, kebab-case generator, alternating case, sentence case converter, online word counter, character counter tool, offline case converter, developer text tools, text format converter'
  },
  'svg-converter': {
    title: 'SVG to PNG/JPEG Converter | Easy2Convert',
    description: 'Rasterize vector SVG files into high-definition PNG or JPEG images with 1x to 4x Retina multipliers. 100% offline and secure.',
    keywords: 'svg to png, svg to jpeg, svg to jpg, vector to raster converter, high definition svg converter, local svg conversion, svg renderer, free svg to png, offline svg converter, svg to webp, resize svg online, fast svg converter, client side svg tool, svg rasterizer, browser svg converter'
  },
  'pdf-editor': {
    title: 'Free PDF Editor Online | Edit & Erase PDF Text | Easy2Convert',
    description: 'Free PDF editor to edit PDF files directly in your browser. Erase text, redact confidential data, add text, draw signatures 100% locally and securely.',
    keywords: 'edit pdf document free, pdf to editable pdf free, edit pdf doc free, edit pdf editor free, edit pdf document online, pdf editor free, free pdf editor, pdf editor, edit pdf online, pdf converter, pdf to word converter free, client side pdf editor, remove text from pdf, erase pdf text, pdf privacy tool, edit pdf free online, browser pdf editor, private pdf editor'
  },
  'pdf-tools': {
    title: 'Free PDF Tools & Online PDF Converter Suite | Easy2Convert',
    description: 'Free online PDF converter tools: PDF to Word, PDF to JPG, PDF to Excel, Image into PDF, PDF Merge, PDF Compressor, and PDF Editor Free with 0 server uploads.',
    keywords: 'image into pdf, photos into pdf, pics into pdf, wordto pdfconverter, webp to jpg, webp for jpg, webp format to jpg, jpg to pdf converter, pdf converter, pdf to word, pdf to jpg, pdf to word converter, pdf to excel, pdf merge, pdf editor free, pdf compressor, pdf to word converter free, free pdf tools, convert pdf online, combine pdf, compress pdf online'
  },
  'pdf-tools/merge': {
    title: 'PDF Merge - Combine PDF Files Online Free | Easy2Convert',
    description: 'Merge PDF files online for free into a single document. Fast, client-side PDF merger with zero server uploads and maximum privacy.',
    keywords: 'pdf merge, combine pdf, merge pdf free, pdf joiner, combine pdf files, pdf merger online, free pdf merge, pdf converter, client side pdf merge'
  },
  'pdf-tools/compress': {
    title: 'PDF Compressor - Reduce PDF Size Online Free | Easy2Convert',
    description: 'Free PDF compressor to reduce PDF file size in seconds. Keep maximum layout quality with 100% browser-based compression.',
    keywords: 'pdf compressor, compress pdf, reduce pdf size, shrink pdf, pdf file compressor, free pdf compressor, pdf compressor online, pdf converter'
  },
  'pdf-tools/pdf-to-jpg': {
    title: 'PDF to JPG Converter Free - Extract High Quality Images | Easy2Convert',
    description: 'Convert PDF to JPG online free. Extract every PDF page into high-resolution JPG images directly inside your browser.',
    keywords: 'pdf to jpg, pdf pdf to jpg, pdf t0 jpg, pdf to jpg converter, convert pdf to jpg, pdf to image, pdf to jpeg, pdf to jpg converter free, free pdf to jpg, pdf converter'
  },
  'pdf-tools/split': {
    title: 'Split PDF Online Free - Extract PDF Pages | Easy2Convert',
    description: 'Split PDF documents or extract specific page ranges quickly and securely in your browser.',
    keywords: 'split pdf, extract pdf pages, split pdf free, pdf splitter online, divide pdf, pdf converter'
  },
  'pdf-tools/remove-pages': {
    title: 'Remove PDF Pages Online Free | Easy2Convert',
    description: 'Delete unwanted pages from any PDF document instantly without server uploads.',
    keywords: 'remove pages from pdf, delete pdf pages, remove pdf page free, pdf page remover'
  },
  'pdf-tools/html-to-pdf': {
    title: 'HTML to PDF Converter Online Free | Easy2Convert',
    description: 'Convert HTML web pages or code snippets into clean PDF documents directly in your browser.',
    keywords: 'html to pdf, convert html to pdf, webpage to pdf, html to pdf converter free'
  }
};

const appDir = path.join(__dirname, 'src', 'app');

for (const [folder, data] of Object.entries(seoData)) {
  const folderPath = path.join(appDir, folder);
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }
  const layoutPath = path.join(folderPath, 'layout.js');
  const content = `export const metadata = {
  metadataBase: new URL("https://easy2convert.xyz"),
  title: "${data.title}",
  description: "${data.description}",
  keywords: "${data.keywords}",
  alternates: {
    canonical: "https://easy2convert.xyz/${folder}",
  },
  openGraph: {
    title: "${data.title}",
    description: "${data.description}",
    url: "https://easy2convert.xyz/${folder}",
    type: "website",
  }
};

export default function Layout({ children }) {
  return <>{children}</>;
}
`;
  fs.writeFileSync(layoutPath, content, 'utf8');
  console.log(`Created/Updated layout.js for ${folder} with expanded high volume SEO keywords`);
}
