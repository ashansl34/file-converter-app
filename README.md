# Easy2Convert

Easy2Convert is a browser-based collection of file conversion tools, PDF utilities, and developer calculators built with Next.js and React. Many tools process files locally in your browser; check each tool's behavior before using it with sensitive documents.

## Features

- Convert common image formats, including HEIC, WebP, PNG, and JPEG
- Work with PDFs using tools such as merge, split, rotate, compression, and page editing
- Convert between DOCX and PDF, and use additional text and data utilities
- Use calculators for common design and development tasks
- Browse technical articles stored as Markdown in `content/posts`

## Requirements

- Node.js 20.9 or later
- npm

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. To create and run a production build:

```bash
npm run build
npm start
```

Run the linter with `npm run lint`.

## Project structure

- `src/app` — Next.js pages and layouts
- `src/components` — shared interface components
- `src/lib` — shared application logic
- `content/posts` — Markdown articles
- `public` — static assets

## Contributing

Issues and pull requests are welcome. Please describe what changed and how you checked it. Avoid committing credentials, private documents, generated build output, or local environment files.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
