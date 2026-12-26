// Makes the Word (.docx) file from the outline that src/wordoutline.js reads from the slides. Words only, no pictures.
const D = require('docx');

const NAVY = '1B2236', GOLD = '9A6F22', INK = '1F2430';
async function wordFile(title, blocks) {
  const pt = (n) => n * 2, sp = (before, after) => ({ before: before * 20, after: after * 20, line: 300 });
  const lists = new Map();
  blocks.forEach(b => { if (b.t === 'item' && !lists.has(b.list)) lists.set(b.list, !!b.bullet); });
  const runs = (b, base = {}) => b.runs.map(r => new D.TextRun({ text: r.text, ...base, bold: r.b || base.bold || undefined, italics: r.i || base.italics || undefined, underline: r.u ? {} : undefined }));
  const make = (b, i) => {
    const next = blocks[i + 1];
    switch (b.t) {
      case 'title': return new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: runs(b) });
      case 'h1': return new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: runs(b) });
      case 'h2': return new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: runs(b) });
      case 'h3': return new D.Paragraph({ heading: D.HeadingLevel.HEADING_3, children: runs(b) });
      case 'label': return new D.Paragraph({ spacing: sp(12, 0), keepNext: true, children: runs(b, { color: GOLD, bold: true, size: pt(10) }) });
      case 'sub': return new D.Paragraph({ spacing: sp(0, 4), children: runs(b, { color: '5B6070', italics: true }) });
      case 'strong': return new D.Paragraph({ spacing: sp(6, 8), children: runs(b, { bold: true, size: pt(13) }) });
      case 'quote': return new D.Paragraph({ spacing: sp(6, 4), indent: { left: 500, right: 400 }, keepNext: !!next && next.t === 'ref', border: { left: { style: D.BorderStyle.SINGLE, size: 18, color: 'C49A4A', space: 10 } }, children: runs(b, { italics: true, font: 'Georgia' }) });
      case 'ref': return new D.Paragraph({ spacing: sp(0, 8), indent: { left: 500 }, children: runs(b, { bold: true, color: GOLD }) });
      case 'item': return new D.Paragraph({ spacing: sp(0, 4), numbering: { reference: 'list-' + b.list, level: 0 }, children: runs(b) });
      case 'note': return new D.Paragraph({ spacing: sp(4, 6), children: runs(b, { size: pt(10), color: '5B6070' }) });
      default: return new D.Paragraph({ spacing: sp(0, 8), children: runs(b) });
    }
  };
  const head = (size, color, before, after) => ({ run: { font: 'Georgia', size: pt(size), bold: true, color }, paragraph: { spacing: { before: before * 20, after: after * 20 }, keepNext: true } });
  const doc = new D.Document({
    title, creator: 'Praisenter',
    styles: { default: { document: { run: { font: 'Calibri', size: pt(12), color: INK } }, title: head(26, NAVY, 0, 6), heading1: head(18, NAVY, 20, 6), heading2: head(14, GOLD, 14, 4), heading3: head(12, NAVY, 8, 2) } },
    numbering: { config: [...lists].map(([n, bullet]) => ({ reference: 'list-' + n, levels: [{ level: 0, format: bullet ? D.LevelFormat.BULLET : D.LevelFormat.DECIMAL, text: bullet ? '•' : '%1.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 360 } } } }] })) },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1200, left: 1300, right: 1300 } } },
      footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ children: [D.PageNumber.CURRENT], size: pt(9), color: '808080' })] })] }) },
      children: blocks.map(make),
    }],
  });
  return D.Packer.toBuffer(doc);
}
module.exports = { wordFile };
