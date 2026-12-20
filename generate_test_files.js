const fs = require('fs');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const { jsPDF } = require('jspdf');

async function createDocs() {
  // Create DOCX
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            children: [
              new TextRun("Hello from Antigravity test file!"),
            ],
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync('test.docx', buffer);
  console.log('test.docx created');

  // Create PDF
  const pdf = new jsPDF();
  pdf.text("Hello from Antigravity test PDF file!", 10, 10);
  const pdfBuffer = pdf.output('arraybuffer');
  fs.writeFileSync('test.pdf', Buffer.from(pdfBuffer));
  console.log('test.pdf created');
}

createDocs().catch(console.error);
