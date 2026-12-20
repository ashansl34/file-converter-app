const fs = require('fs');
const path = require('path');

const sitemapPath = path.join(__dirname, 'public', 'sitemap.xml');

if (fs.existsSync(sitemapPath)) {
  let content = fs.readFileSync(sitemapPath, 'utf8');
  const today = new Date().toISOString().split('T')[0];
  
  // Replace old dates with today's date
  content = content.replace(/<lastmod>.*?<\/lastmod>/g, `<lastmod>${today}</lastmod>`);
  
  fs.writeFileSync(sitemapPath, content, 'utf8');
  console.log(`Updated all lastmod dates in sitemap.xml to ${today}`);
} else {
  console.log('sitemap.xml not found');
}
