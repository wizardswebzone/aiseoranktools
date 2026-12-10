import { ToolSeoContent } from './types';

export const pdfToWordContent: ToolSeoContent = {
  toolName: 'PDF to Word (.docx) Converter',
  path: '/pdf-to-word',
  whatIs: {
    heading: 'What is our Free PDF to Word Converter (PDF to DOCX)?',
    paragraphs: [
      'Our free PDF to Word converter transforms digital PDF reports, contracts, whitepapers, and study handouts into editable PDF to DOCX documents directly inside your browser. Whenever you need to convert PDF to Word free without installing office suites or sending private files to remote servers, this browser PDF to Word converter preserves headings, paragraphs, bold and italic styling, bullet lists, and tables cleanly.',
      'Traditional online PDF converters require uploading sensitive tax forms, client proposals, or unreleased manuscripts onto third-party servers before waiting in email queues. Our client-side converter reads binary PDF streams via PDF.js directly inside local browser memory, groups structured blocks by font size and vertical coordinates, and compiles an OOXML (.docx) archive using the open-source docx engine—guaranteeing zero remote file transfer.',
      'Once converted, inspect extracted paragraphs and preserved document elements right inside an interactive preview box, copy plain text with one click for quick edits, or download the complete .docx file ready for Microsoft Word, Google Docs, Apple Pages, or LibreOffice Writer.',
      'Binary file-signature inspection verifies every uploaded file header (%PDF-) locally before parsing, preventing corrupted or misnamed files from stalling conversion.',
    ],
  },
  howToUse: {
    heading: 'How to Convert PDF to Word Free Online in 4 Steps',
    steps: [
      {
        step: 1,
        title: 'Drop or select a PDF document (up to 10 MB)',
        description:
          'Drag your PDF file into the dropzone or click to browse from your computer or phone. File magic bytes are verified locally.',
      },
      {
        step: 2,
        title: 'Choose whether to include Page headings',
        description:
          'Toggle "Include Page Headings" if you want clear Page 1, Page 2 section breaks inserted into the editable Word document.',
      },
      {
        step: 3,
        title: 'Click Convert PDF to Word',
        description:
          'PDF.js extracts headings, paragraphs, lists, and tables sequentially in a browser worker, then builds a clean .docx file locally.',
      },
      {
        step: 4,
        title: 'Copy extracted text or download .docx',
        description:
          'Preview recognized text directly on screen, copy it to your clipboard, or click Download .docx to save the Word file locally.',
      },
    ],
  },
  example: {
    heading: 'PDF to DOCX Conversion Example',
    scenario:
      'A consultant receives a 9-page PDF project proposal from a client and needs to revise the scope clauses cleanly inside Microsoft Word without retyping everything.',
    input: {
      'PDF File': 'q4-statement-of-work.pdf (9 pages, digital text)',
      Option: 'Include Page 1–9 Section Headings',
    },
    output: {
      'Generated File': 'q4-statement-of-work.docx (clean OOXML Word document)',
      Preview: '3,120 extracted words neatly grouped into headings, paragraphs, and lists ready for editing.',
    },
    explanation:
      'Converting PDF to Word free directly in your browser preserves reading hierarchy while eliminating third-party cloud confidentiality risks.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes with PDF to Word converters',
    items: [
      'Digital PDFs vs. scanned image PDFs: PDFs created from Word, Google Docs, or web exports contain selectable text that converts cleanly; pure scanner photos with zero text layer should first be exported via PDF to Image and run through Image to Word OCR.',
      'Turn off Page Headings when converting continuous multi-page manuscripts so paragraphs flow seamlessly without subheaders interrupting sentences.',
      'Check complex multi-column spreadsheets closely in Word after PDF to DOCX conversion to ensure every cell aligned as expected.',
      'Use PDF to Text if you strictly want lightweight plain .txt notes without Word formatting overhead.',
      'Protect confidential client contracts cleanly—your browser never transmits PDF bytes to external servers during conversion.',
    ],
  },
  faqs: {
    heading: 'PDF to Word Frequently Asked Questions',
    items: [
      {
        question: 'Can I convert a scanned PDF to Word?',
        answer:
          'Standard PDF to Word parsing extracts selectable digital text layers, so pure image-only scanner PDFs will not yield editable words automatically. To convert a scanned PDF to Word, first export its pages with our PDF to Image tool, then drop those PNG images into our Image to Word converter powered by OCR.',
      },
      {
        question: 'Are my PDF documents uploaded to convert PDF to Word free?',
        answer:
          'No, both PDF layout parsing via PDF.js and OOXML .docx creation execute 100% locally inside your browser Web Worker. Sensitive resumes, NDAs, tax records, and legal contracts never leave your computer or phone, eliminating cloud upload queues and server storage risks.',
      },
      {
        question: 'Does this PDF to DOCX converter keep headings, bold text, lists, and tables?',
        answer:
          'Yes, our layout parser inspects PDF font weights, vertical gaps, bullet prefixes, and horizontal column alignment to preserve headings, regular paragraphs, bold and italic runs, bulleted lists, and simple tables inside the exported .docx file rather than dumping an unformatted wall of text.',
      },
      {
        question: 'Will the downloaded Word (.docx) file open in Google Docs and LibreOffice?',
        answer:
          'Yes, every generated file follows the standard Office Open XML (.docx) specification supported across Microsoft Word, Google Docs, Apple Pages, and LibreOffice Writer. Once converted, you can edit copy directly, adjust page margins, format headings, or track document changes immediately.',
      },
      {
        question: 'Are there any watermarks, daily limits, or fees to convert PDF to Word free?',
        answer:
          'No, there are zero watermarks, zero registration walls, and zero daily conversion quotas when using this tool. Any unencrypted digital PDF up to 10 MB converts into an editable Word document directly in your browser without paying for desktop office software.',
      },
      {
        question: 'What happens if a PDF document is password-protected or encrypted?',
        answer:
          'Encrypted PDFs that require an opening password cannot be parsed automatically inside a browser without authorization. Unlock the document or print an unrestricted local copy first on your computer, then drop the unlocked PDF back into our free PDF to Word converter.',
      },
      {
        question: 'How do I remove extra Page 1 or Page 2 dividers inside the Word output?',
        answer:
          'Before clicking Convert PDF to Word, simply uncheck the "Include Page Headings" checkbox located directly above the convert button. Disabling automatic page headings lets continuous multi-page manuscripts, academic research reports, and legal agreements flow smoothly without inserted page divider titles.',
      },
      {
        question: 'Can I edit the Word document and convert it back to PDF afterward?',
        answer:
          'Yes, after making revisions inside Microsoft Word or Google Docs, save your document as a .docx file and drop it into our companion browser Word to PDF converter to lock clean A4 or US Letter pagination back into universal PDF format.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Word to PDF Converter',
        path: '/word-to-pdf',
        description: 'Turn edited Microsoft Word (.docx) files back into crisp A4 or Letter PDFs.',
      },
      {
        name: 'PDF to Text Extractor',
        path: '/pdf-to-text',
        description: 'Extract clean plain text and download a .txt transcript across batch PDFs.',
      },
      {
        name: 'Image to Word (OCR)',
        path: '/image-to-word',
        description: 'Run browser OCR on scanned photos and export directly to Word (.docx).',
      },
      {
        name: 'Merge PDF Files',
        path: '/merge-pdf',
        description: 'Combine multiple PDF documents cleanly in browser without watermarks.',
      },
    ],
  },
};

export const wordToPdfContent: ToolSeoContent = {
  toolName: 'Word (.docx) to PDF Converter',
  path: '/word-to-pdf',
  whatIs: {
    heading: 'What is our Free Online Word to PDF Converter?',
    paragraphs: [
      'Our free online Word to PDF converter turns Microsoft Word (.docx) files into crisp, printable A4 or US Letter PDF documents right inside your browser—without installing desktop Office suites or uploading confidential manuscripts to remote servers.',
      'Sending raw .docx drafts to clients, hiring managers, or print shops often causes fonts to reflow unpredictably or layouts to break on different operating systems. By extracting headings, paragraphs, and bullet lists cleanly through mammoth in local memory and typesetting text with crisp margins via pdf-lib, you lock pagination cleanly into universal PDF format.',
      'Before saving, inspect the extracted document preview directly on screen, choose between standard international A4 or US Letter paper dimensions, select Narrow, Normal, or Wide margins, and download your finished PDF with exact total page counts.',
      'Real ZIP/OOXML magic-byte verification ensures uploaded files are genuine .docx archives up to 10 MB before any local parsing begins, keeping confidential resumes, NDAs, and correspondence strictly private on your device.',
    ],
  },
  howToUse: {
    heading: 'How to Convert Word to PDF Free Online',
    steps: [
      {
        step: 1,
        title: 'Drop or pick a .docx file (up to 10 MB)',
        description:
          'Drag your Microsoft Word .docx file into the dropzone or click to browse. Only modern .docx archives are processed cleanly offline.',
      },
      {
        step: 2,
        title: 'Choose Page Size and Margins',
        description:
          'Pick A4 (standard international size) or US Letter (8.5 × 11 in) alongside Narrow (36 pt), Normal (54 pt), or Wide (72 pt) margins.',
      },
      {
        step: 3,
        title: 'Click Convert Word to PDF',
        description:
          'Mammoth reads document structure locally in a Web Worker and pdf-lib typesets headings, paragraphs, and lists neatly across paginated pages.',
      },
      {
        step: 4,
        title: 'Preview text or Download PDF',
        description:
          'Verify final page count and byte size immediately, copy plain text if helpful, and download your clean PDF document.',
      },
    ],
  },
  example: {
    heading: 'Word to PDF Free Online Example',
    scenario:
      'A job applicant prepares a Microsoft Word (.docx) resume for online portals that strictly require universal PDF uploads.',
    input: {
      'Word File': 'product-designer-resume.docx (2 pages)',
      Settings: 'US Letter Page Size • Normal Margins (54 pt)',
    },
    output: {
      'Generated PDF': 'product-designer-resume.pdf (2 paginated pages)',
      Privacy: 'Built strictly in local browser memory with zero remote cloud uploads.',
    },
    explanation:
      'Headings render in clean bold Helvetica hierarchy above wrapped body paragraphs so ATS parsers and hiring recruiters read every line crisply.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when converting Word to PDF online',
    items: [
      'Save legacy .doc files as modern .docx first: Older binary Microsoft Word 97–2003 (.doc) files use a proprietary format—re-save as .docx before uploading.',
      'Pick A4 for European, Asian, UK, and international printing; pick US Letter when submitting applications or contracts to US offices.',
      'Use Normal (54 pt / 0.75 in) or Narrow (36 pt / 0.5 in) margins to keep concise two-page resumes from spilling three extra lines onto page three.',
      'Notice that browser text-reflow PDF generation prioritizes clean, searchable, ATS-readable text hierarchy (headings, paragraphs, and bullet lists).',
      'Need to append scanned signature pages onto your converted PDF? Drop the generated PDF directly into our Merge PDF tool next.',
    ],
  },
  faqs: {
    heading: 'Word to PDF Frequently Asked Questions',
    items: [
      {
        question: 'Does converting Word to PDF online send my .docx file to any server?',
        answer:
          'No, both Microsoft Word .docx parsing via mammoth and vector PDF creation via pdf-lib execute locally inside your browser using client-side JavaScript Web Workers. Confidential resumes, legal agreements, client invoices, and private manuscripts stay completely offline on your computer or phone.',
      },
      {
        question: 'Can I convert older .doc files with this free Word to PDF tool?',
        answer:
          'Our browser validator accepts modern Open XML (.docx) archives to guarantee safe, accurate structure extraction locally. If you have an older binary Word 97–2003 (.doc) file, open it in Microsoft Word, Google Docs, or LibreOffice first and re-save as .docx before converting.',
      },
      {
        question: 'Will text inside the generated PDF stay selectable and ATS-searchable?',
        answer:
          'Yes, our Word to PDF converter writes real embedded PDF font text objects rather than flat rasterized page screenshots. Every heading, paragraph, and bullet point stays selectable, searchable, copyable, and cleanly readable by employer applicant tracking systems and hiring screeners.',
      },
      {
        question: 'Which paper sizes and margin options are included?',
        answer:
          'You can switch freely between international A4 (595 by 842 pt) and North American US Letter (612 by 792 pt) paper sizes, paired with Narrow (36 pt), Normal (54 pt), or Wide (72 pt) margins so page breaks match your regional office printers.',
      },
      {
        question: 'Are smart quotes, em-dashes, and bullet lists converted cleanly?',
        answer:
          'Yes, built-in typography normalization maps curly quotation marks, em-dashes, non-breaking spaces, ellipses, and Unicode bullet glyphs cleanly before encoding fonts inside pdf-lib. This ensures your generated PDF pages remain visually crisp and completely free of missing symbol boxes or garbled punctuation marks.',
      },
      {
        question: 'Is this Word to PDF converter completely free without watermarks?',
        answer:
          'Yes, conversion is 100% free with zero visual watermarks, zero daily file limits, and zero signup forms. Drop any .docx file up to 10 MB directly into the browser dropzone and download a ready-to-share paginated PDF document cleanly in seconds.',
      },
      {
        question: 'Can I combine my converted Word PDF with other PDF files afterward?',
        answer:
          'Yes, download your finished PDF from here and combine cover letters, resumes, or signed attachments into a single unified binder using our free browser Merge PDF online tool, complete with simple drag-and-drop page sequence arrows and zero server file uploads.',
      },
      {
        question: 'How do I convert the PDF back into an editable Word document later?',
        answer:
          'Drop any generated PDF back into our free browser PDF to Word converter to extract structured headings, paragraphs, bold and italic runs, bullet lists, and simple tables directly back into a standard editable Microsoft Word (.docx) archive inside your browser.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'PDF to Word (.docx)',
        path: '/pdf-to-word',
        description: 'Convert PDF documents back into editable Word (.docx) format.',
      },
      {
        name: 'Merge PDF Files',
        path: '/merge-pdf',
        description: 'Combine cover letters, resumes, and appendices into one unified PDF.',
      },
      {
        name: 'Split PDF',
        path: '/split-pdf',
        description: 'Extract specific pages or chapters out of any multi-page PDF locally.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Analyze word count, reading time, and character density of extracted copy.',
      },
    ],
  },
};

export const pdfToImageContent: ToolSeoContent = {
  toolName: 'PDF to Image Converter (PNG & JPG)',
  path: '/pdf-to-image',
  whatIs: {
    heading: 'What is the Browser PDF to Image Converter?',
    paragraphs: [
      'The Browser PDF to Image Converter renders individual pages or complete multi-page PDF documents into crisp, high-resolution PNG or JPEG image files right inside your browser.',
      'Embedding slide previews in blog articles, sharing crisp document snippets over chat apps, or feeding scanned PDF diagrams into OCR and translation workflows often requires clean PNG or JPG files instead of heavyweight PDF attachments. Using Mozilla’s PDF.js rendering engine paired with high-DPI HTML5 Canvas, this tool renders every vector shape, embedded photograph, and page font faithfully.',
      'Control exact export resolution with selectable scaling (1× Screen 72 DPI, 1.5× Crisp 108 DPI, or 2× Print/Retina 144 DPI), restrict conversion to specific page ranges like "1-3, 5" if needed, preview rendered thumbnails right on the page, and download single images or a complete ZIP archive.',
      'Because every page renders strictly inside your local browser Canvas with a bundled same-origin PDF worker, confidential tax statements, wireframes, architectural blueprints, and signed agreements never touch external cloud servers or third-party analytics pipelines at any point during export.',
    ],
  },
  howToUse: {
    heading: 'How to use the PDF to Image Converter',
    steps: [
      {
        step: 1,
        title: 'Drop or select a PDF document (up to 10 MB)',
        description:
          'Add your PDF via drag-and-drop or the file picker. Total page count displays immediately.',
      },
      {
        step: 2,
        title: 'Pick PNG or JPEG, DPI scale, and optional page range',
        description:
          'Select crisp lossless PNG or lightweight JPEG, pick 1×, 1.5×, or 2× sharpness scale, and optionally convert only specific pages (such as 1-3, 6).',
      },
      {
        step: 3,
        title: 'Click Render PDF Pages',
        description:
          'PDF.js renders each chosen page cleanly onto local Canvas memory with live page progress feedback.',
      },
      {
        step: 4,
        title: 'Download images individually or all as ZIP',
        description:
          'Inspect thumbnail previews with exact pixel dimensions and file sizes, then download individual pages or click Download All (ZIP).',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A product marketer wants sharp PNG graphics from pages 2 and 5 of a 14-page quarterly PDF deck for an announcement blog post.',
    input: {
      'PDF File': 'q4-product-deck.pdf (14 pages)',
      Settings: 'PNG • 2× High-Resolution • Page Range: 2, 5',
    },
    output: {
      Rendered: 'q4-product-deck-page-2.png and q4-product-deck-page-5.png',
      Resolution: '2× sharp retina images ready to compress into WebP for blog embeds.',
    },
    explanation:
      'Selective range rendering avoids converting all 14 pages unnecessarily while 2× scaling keeps embedded UI labels razor-sharp.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Choose 2× scale when rendering PDF slides containing small charts, code blocks, or body copy for articles and documentation.',
      'Pick JPEG (white backdrop automatically filled) when file weight matters more than razor-sharp pixel vector text edges.',
      'Use the Page Range box ("1-4" or "3, 7") on huge 40-page brochures so your browser only renders the pages you actually want.',
      'After exporting PNG slide graphics for web pages, run them through our Image Compressor (to WebP) for faster Core Web Vitals.',
      'Need to extract selectable text rather than pictures from a digital PDF? Switch to PDF to Text or PDF to Word instead.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Are PDFs uploaded to external servers when converting pages to PNG or JPG?',
        answer:
          'No, PDF rendering executes locally inside your browser Web Worker and HTML5 Canvas using Mozilla PDF.js with zero remote file uploads. Sensitive tax records, wireframes, architectural blueprints, and signed client contracts remain strictly on your device without touching remote servers.',
      },
      {
        question: 'What scale setting gives the sharpest image quality?',
        answer:
          'Selecting the 2x high-resolution scale doubles standard PDF screen density to 144 DPI equivalent. That keeps small chart labels, financial spreadsheet tables, code snippets, and fine serif typography noticeably sharper across high-DPI retina monitors, presentation slide decks, and printed handouts.',
      },
      {
        question: 'Can I convert only specific pages from a long PDF?',
        answer:
          'Yes, type custom page ranges such as "1-3, 5, 8" inside the Optional Page Range box to render strictly the exact pages you need, or leave the input field completely blank to export every single page in the uploaded PDF automatically.',
      },
      {
        question: 'Why are JPEG exports painted on a white background?',
        answer:
          'PDF pages default to transparent layers unless background rectangles are drawn explicitly, which turns solid black when encoded directly as JPEG. Automatically painting clean white behind every rendered JPEG page guarantees crisp, print-ready document photos without ugly dark background errors.',
      },
      {
        question: 'How do I download all converted page images together?',
        answer:
          'Whenever two or more PDF pages render in a session, clicking Download All (ZIP) packages every sequentially numbered PNG or JPG image cleanly into a single compressed ZIP archive inside local browser memory ready for immediate sharing or local archiving.',
      },
      {
        question: 'Can I turn those exported images back into a merged PDF later?',
        answer:
          'Yes, drop any exported PNG or JPG pages into our browser Image to PDF tool to reassemble them in custom order with A4 or US Letter margins, or extract embedded copy cleanly via our Image to Text OCR converter first.',
      },
      {
        question: 'How can I shrink large rendered PNG pages for faster website loading?',
        answer:
          'Open your exported PNG files inside our browser Image Compressor or PNG to WebP converter to strip bloated byte weight while keeping UI labels, charts, and diagrams razor-sharp for noticeably faster webpage load times and stronger Core Web Vitals scores.',
      },
      {
        question: 'What is the maximum file size supported for browser PDF to Image?',
        answer:
          'PDFs up to 10 MB convert smoothly in browser memory without stalling desktop or mobile tabs. For oversized 50-page reports or manuals, extract the exact chapter pages first with Split PDF before converting them into high-resolution PNG or JPG images.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Image Compressor',
        path: '/image-compressor',
        description: 'Convert rendered PDF PNGs into lightweight WebP files for faster pages.',
      },
      {
        name: 'Image to Text (OCR)',
        path: '/image-to-text',
        description: 'Run local browser OCR on images rendered from scanned-image PDFs.',
      },
      {
        name: 'Split PDF',
        path: '/split-pdf',
        description: 'Extract standalone PDF pages instead of raster images.',
      },
      {
        name: 'Image to Word (.docx)',
        path: '/image-to-word',
        description: 'Convert scanned PDF page images into editable Microsoft Word documents.',
      },
    ],
  },
};

export const pdfToTextContent: ToolSeoContent = {
  toolName: 'PDF to Plain Text (.txt) Extractor',
  path: '/pdf-to-text',
  whatIs: {
    heading: 'What is the Browser PDF to Text (.txt) Extractor?',
    paragraphs: [
      'The Browser PDF to Text Extractor pulls clean, selectable plain text out of single PDF files or batches of up to 20 PDFs completely inside your web browser—requiring zero remote uploads or external processing queues.',
      'Copying text directly out of multi-page PDF viewers frequently breaks every line at rigid margins, pastes strange header/footer gaps, or freezes when grabbing hundreds of paragraphs. Our browser PDF.js parser reconstructs logical line endings from page baseline coordinates cleanly while reporting live word counts, character counts, and per-page structure.',
      'Process a single PDF contract immediately or batch-extract up to 20 research papers at once, toggle optional "--- Page X ---" separators, inspect text live inside a clean editor window, copy everything in one click, or download the combined `.txt` transcript.',
      'All magic-byte checks and text extraction run in client memory so medical records, tax forms, legal discovery packets, and internal SOP manuals never leave your computer or phone, eliminating upload wait times and cloud confidentiality exposure across mobile and desktop browsers alike.',
    ],
  },
  howToUse: {
    heading: 'How to use the PDF to Text Extractor',
    steps: [
      {
        step: 1,
        title: 'Add up to 20 PDF files',
        description:
          'Drop PDF documents into the dropzone or click to select from your device (up to 10 MB per file).',
      },
      {
        step: 2,
        title: 'Toggle Page Header Separators',
        description:
          'Choose whether to insert clean "--- Page 1 ---" headers between pages for easier citation and review.',
      },
      {
        step: 3,
        title: 'Click Extract Plain Text',
        description:
          'PDF.js reads text objects across every page in browser memory and computes total page, word, and character metrics.',
      },
      {
        step: 4,
        title: 'Copy output or download .txt file',
        description:
          'Use the instant Copy button to paste extracted text into AI prompts, documents, or editors, or click Download .txt.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An SEO editor needs plain text from three competitor industry PDF whitepapers to audit recurring topic terminology and word length.',
    input: {
      'PDF Files': '3 whitepapers totaling 42 pages',
      'Page Markers': 'Enabled (--- Page X ---)',
    },
    output: {
      'Extracted Transcript': '11,840 clean words extracted locally in under 3 seconds',
      Export: 'Copied straight into clipboard or saved as a unified .txt file.',
    },
    explanation:
      'Batch local text extraction strips formatting clutter from dozens of PDF pages at once while reporting instant word, page, and character totals ready for immediate editorial analysis or copying.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Digital PDF vs. Scanned Photo PDF: If Extract Text returns "[No extractable text]", your PDF contains scanned images with zero embedded text—render pages in PDF to Image and scan them with Image to Text (OCR).',
      'Disable page separator headers when feeding extracted essays straight into word-count, grammar, or summarization tools.',
      'Batch-extract multiple quarterly PDFs together when compiling research notes for a comprehensive content outline.',
      'Verify columns on tightly formatted academic PDFs since double-column research layouts may interleave left and right lines.',
      'Use PDF to Word (.docx) instead if you want heading hierarchy packaged into Microsoft Word format.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does extracting text from PDFs upload files to a server?',
        answer:
          'Never, because PDF parsing uses Mozilla PDF.js running completely inside your browser tab and local worker with zero server file transmission. Your sensitive contracts, tax forms, medical bills, client NDAs, and internal SOP manuals stay strictly private on your own computer or mobile device.',
      },
      {
        question: 'Can I extract text from multiple PDFs in one batch?',
        answer:
          'Yes, drop up to 20 verified PDF files (up to 10 MB per document) simultaneously into the upload queue, copy the combined plain-text transcript in one click, or save everything cleanly organized by source filename into a single downloadable .txt text file.',
      },
      {
        question: 'Why did a scanned receipt PDF return blank text?',
        answer:
          'Flat scanner PDFs often contain only JPEG photographs of printed paper with zero embedded Unicode text inside the file stream. Export those scanned pages into PNG images via PDF to Image first and read them with our Image to Text OCR tool.',
      },
      {
        question: 'Can I copy only plain text without page divider headers?',
        answer:
          'Yes, simply uncheck the "Include Page Markers" toggle before extracting to remove "--- Page X ---" separators completely so multi-page paragraphs copy smoothly into blog articles, word counters, study guides, research notes, or AI summarization prompts without any manual cleanup.',
      },
      {
        question: 'Does it show word and character statistics automatically?',
        answer:
          'Yes, as soon as local text extraction finishes, the results bar displays total processed pages alongside exact extracted word counts and character counts so you can gauge document length or estimated reading duration immediately without switching tabs or opening separate counters.',
      },
      {
        question: 'What is the maximum file size per PDF?',
        answer:
          'Up to 10 MB per PDF document and 20 files per batch ensures responsive in-browser processing without stalling browser memory on laptops or smartphones. If you hold an oversized 50-page report, trim out only essential chapters first inside our Split PDF tool.',
      },
      {
        question: 'What is the difference between PDF to Text and PDF to Word?',
        answer:
          'PDF to Text outputs lightweight unformatted .txt copy ideal for fast searching, coding, or pasting into plain editors, whereas PDF to Word compiles structured headings, paragraphs, bold and italic runs, bullet lists, and tables into an editable Microsoft Word (.docx) file.',
      },
      {
        question: 'Are right-to-left languages or accented European PDFs supported?',
        answer:
          'Yes, Mozilla PDF.js decodes full UTF-8 Unicode text streams embedded inside PDF fonts, accurately extracting accented Spanish, French, German, Portuguese, Arabic, Urdu, Hindi, and international text copy whenever standard Unicode character maps are embedded properly inside the uploaded source PDF document.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'PDF to Word (.docx)',
        path: '/pdf-to-word',
        description: 'Export extracted PDF pages directly into an editable Word (.docx) file.',
      },
      {
        name: 'Image to Text (OCR)',
        path: '/image-to-text',
        description: 'Extract printed text from photos and scanned pages via browser OCR.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Measure reading time, speaking time, and character density of extracted copy.',
      },
      {
        name: 'Text Summarizer',
        path: '/text-summarizer',
        description: 'Condense long extracted PDF transcripts into crisp bullet takeaways.',
      },
    ],
  },
};
