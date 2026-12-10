import { ToolSeoContent } from './types';

export const imageCompressorContent: ToolSeoContent = {
  toolName: 'Browser Image Compressor',
  path: '/image-compressor',
  whatIs: {
    heading: 'What is the Browser Image Compressor?',
    paragraphs: [
      'The Browser Image Compressor reduces PNG, JPEG, and WebP file sizes dramatically inside your browser using background Web Worker compression—keeping all photos on your computer while boosting website page speed and Core Web Vitals.',
      'Large uncompressed images are the single biggest cause of slow Largest Contentful Paint (LCP) scores, bloated mobile data transfers, and rejected email attachments. Rather than uploading private client assets or uncompressed DSLR shots to third-party servers, this tool lets you adjust target visual quality (10%–100%), cap maximum pixel dimensions (such as 1920px or 1280px), and even transcode output directly into modern WebP.',
      'Batch-compress up to 20 images at once, inspect original vs. compressed kilobytes and exact percentage savings per file, preview compressed downloads individually, or export the entire batch cleanly in one ZIP archive.',
      'Stripping bloated camera EXIF GPS coordinates and oversized RGB bloat also protects publisher privacy before screenshots or smartphone photos ever go live on a website, CMS, or client presentation.',
    ],
  },
  howToUse: {
    heading: 'How to use the Image Compressor',
    steps: [
      {
        step: 1,
        title: 'Add up to 20 PNG, JPEG, or WebP files',
        description:
          'Drag images into the dropzone, browse from disk, or paste screenshots directly with Ctrl+V.',
      },
      {
        step: 2,
        title: 'Adjust target quality and optional max width',
        description:
          'Set the quality slider (75%–85% preserves near-lossless web clarity) and optionally constrain huge 4000px photos down to 1920px or 1280px.',
      },
      {
        step: 3,
        title: 'Select output format (Keep Original or WebP)',
        description:
          'Keep your original format or switch to WebP for maximum Core Web Vitals compression savings across photographs and transparent graphics.',
      },
      {
        step: 4,
        title: 'Compress and download files or ZIP',
        description:
          'Inspect exact KB/MB savings per image, download individual compressed files, or click Download All (ZIP) for the complete batch.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A web developer optimizes 12 oversized 2.8 MB hero and product images before deploying a landing page update.',
    input: {
      'Image Batch': '12 PNG & JPEG photos totaling 33.6 MB',
      Settings: '80% Quality • Max 1920px • Output WebP',
    },
    output: {
      'Compressed Total': '3.9 MB across 12 crisp WebP files (88.4% reduction)',
      Export: 'Instant ZIP download packaged locally in browser memory.',
    },
    explanation:
      'Combining a 1920px dimension ceiling with 80% WebP encoding trims megabytes of redundant pixels without visible compression artifacts.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Convert heavy PNG photographs into WebP or JPEG: Lossless PNG screenshots of real-world photography often weigh 5–10x more than WebP at identical visual clarity.',
      'Start around 80% quality for web blogs and product cards—dropping below 55% introduces visible banding in gradients and skies.',
      'Pair quality tuning with a 1920px or 1280px max width cap so smartphone 12MP photos aren’t served unscaled inside 800px article columns.',
      'Strip unnecessary EXIF camera GPS metadata automatically during compression to protect privacy and save extra kilobytes.',
      'Always compare compressed results visually on crisp UI text screenshots, where overly aggressive JPEG compression blurs small characters.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does the compressor upload my photos to a remote server?',
        answer:
          'No, compression executes locally inside your browser using HTML5 Canvas and background Web Workers with zero network file transfers. Your product shots, family portraits, screenshots, and private client assets remain strictly on your own computer or phone throughout every step.',
      },
      {
        question: 'How much file size reduction can I expect without losing visible clarity?',
        answer:
          'Converting raw PNG screenshots or high-bitrate DSLR JPEGs at 75% to 82% quality or encoding as modern WebP typically reduces file sizes by 55% to 85% while remaining visually crisp and virtually identical to human eyes across desktop and mobile displays.',
      },
      {
        question: 'How many images can I compress at one time?',
        answer:
          'You can queue and compress up to 20 PNG, JPEG, or WebP images—up to 10 MB per file—in a single browser batch, inspect exact kilobyte savings per image, and download individual compressed assets or export everything together in one clean ZIP archive.',
      },
      {
        question: 'Does WebP preserve transparent PNG backgrounds?',
        answer:
          'Yes, converting transparent PNG icons, stickers, brand logos, or UI overlays into modern WebP preserves full 8-bit alpha transparency with smooth crisp edges at a small fraction of the original PNG file weight, giving you noticeably faster loading web pages across desktop and mobile.',
      },
      {
        question: 'Will compressing my website images help SEO?',
        answer:
          'Yes, lighter image payloads accelerate Largest Contentful Paint (LCP), speed up mobile page rendering, reduce bandwidth usage, lower visitor bounce rates, and strengthen Google Core Web Vitals signals across content blogs, landing pages, and high-resolution e-commerce storefronts without compromising visual clarity.',
      },
      {
        question: 'What does capping Max Width / Height do during compression?',
        answer:
          'Modern smartphones shoot 4000-pixel-wide photos even though most web articles display images around 800 to 1200 pixels wide. Capping max width at 1920 px or 1280 px eliminates millions of redundant invisible pixels cleanly while preserving sharp on-screen detail for visitors.',
      },
      {
        question: 'Why do screenshots sometimes turn slightly larger if re-encoded as PNG?',
        answer:
          'PNG uses strictly lossless compression, so an already-compressed JPEG photograph re-encoded back into PNG cannot discard photographic sensor texture data cleanly and expands in file size. Switching the Output Format selector to WebP or JPEG unlocks dramatic file-weight savings right away.',
      },
      {
        question: 'Can I compress an image under an exact KB target like 20KB, 50KB, or 100KB?',
        answer:
          'Yes, if you are uploading a signature, headshot, or passport portrait to an application portal enforcing a strict byte ceiling, use our dedicated Compress Image to 20KB, 50KB, or 100KB preset pages for automated iterative target compression inside your browser.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Image Resizer',
        path: '/image-resizer',
        description: 'Resize images to exact pixel dimensions or social media aspect ratios.',
      },
      {
        name: 'PNG to WebP Converter',
        path: '/png-to-webp',
        description: 'Convert heavy PNG graphics directly into fast-loading WebP format.',
      },
      {
        name: 'Image Alt Text Generator',
        path: '/image-alt-text-generator',
        description: 'Write descriptive alt attributes for compressed website images.',
      },
      {
        name: 'Compress Image to 50KB',
        path: '/compress-image-to-50kb',
        description: 'Hit strict 50KB portal upload ceilings automatically in your browser.',
      },
    ],
  },
};

export const imageResizerContent: ToolSeoContent = {
  toolName: 'Image Resizer & Social Size Tool',
  path: '/image-resizer',
  whatIs: {
    heading: 'What is the Browser Image Resizer?',
    paragraphs: [
      'The Browser Image Resizer scales single photos or batches of up to 20 PNG, JPEG, and WebP images inside your browser by exact pixel width and height, proportional percentage scaling, or one-click social media and Open Graph presets.',
      'Publishing images at native 4000×3000 camera dimensions wastes bandwidth and triggers distorted aspect crops on Facebook, X, LinkedIn, and YouTube. Using high-quality HTML5 Canvas smoothing, this utility lets you lock aspect ratios automatically—so changing width updates height proportionally—or specify exact target containers such as 1200×630 for Open Graph cards or 1280×720 for YouTube thumbnails.',
      'All resizing runs locally in your browser memory with zero remote uploads, supporting output format selection (PNG, JPEG, or WebP), quality tuning, individual downloads, and batch ZIP export.',
      'Unlike basic online resizers that crop off important edges unpredictably or leave jagged pixel stair-stepping on crisp logos, the Canvas pipeline enables high-quality bicubic image smoothing and reports exact final dimensions and byte sizes immediately.',
    ],
  },
  howToUse: {
    heading: 'How to use the Image Resizer',
    steps: [
      {
        step: 1,
        title: 'Add up to 20 PNG, JPEG, or WebP images',
        description:
          'Drop files into the dropzone, pick images from disk, or paste screenshots via Ctrl+V.',
      },
      {
        step: 2,
        title: 'Choose Exact Pixels, Percentage, or Social Preset',
        description:
          'Enter target width/height (with Lock Aspect Ratio enabled by default), pick a quick scale percentage (25%–200%), or click presets like Open Graph 1200×630 or YouTube 1280×720.',
      },
      {
        step: 3,
        title: 'Pick output format and quality',
        description:
          'Select PNG, JPEG, or WebP and set compression quality for JPEG/WebP exports.',
      },
      {
        step: 4,
        title: 'Resize and download single images or ZIP',
        description:
          'Inspect exact before-and-after dimensions and file weights, then download individually or export the full batch as a ZIP.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A social media manager needs five 3000×2000 blog graphics sized cleanly for 1200×630 Open Graph link previews.',
    input: {
      'Files Added': '5 blog header images (3000×2000)',
      'Selected Preset': 'Open Graph / Blog Share (1200×630)',
    },
    output: {
      Result: '5 crisp 1200×630 WebP images ready for Open Graph tags and social feeds.',
      Time: 'Processed in under 2 seconds completely offline.',
    },
    explanation:
      'Standardizing blog shares at 1200×630 satisfies Facebook, LinkedIn, X, and WhatsApp minimum large-card requirements without server storage.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Keep Lock Aspect Ratio enabled whenever scaling photos vertically/horizontally to avoid stretching portraits or logos.',
      'Avoid upscaling tiny 300px thumbnails up to 1920px—enlarging raster pixels creates softness rather than true detail.',
      'Use 1200×630 Open Graph sizing as your default blog cover dimension across social platforms.',
      'Verify final Open Graph previews after publishing using our Open Graph Checker.',
      'Prefer percentage scaling (such as 50%) when batch-resizing images that mix both landscape and portrait orientations.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does batch resizing stretch mixed portrait and landscape photos?',
        answer:
          'No, when scaling by Percentage or entering a target Width with Lock Aspect Ratio active, every image automatically preserves its own natural portrait or landscape aspect ratio. Choosing Exact Width and Height mode resizes directly to your chosen target box.',
      },
      {
        question: 'What social media dimension presets are built in?',
        answer:
          'Built-in one-click presets cover Open Graph (1200×630), YouTube Thumbnail (1280×720), Instagram Square (1080×1080), Instagram Portrait (1080×1350), X Header (1500×500), and LinkedIn Share (1200×627). You can also switch directly to our Passport Size Photo Resizer for official 300 DPI ID and visa presets.',
      },
      {
        question: 'Do my resized photos get uploaded anywhere?',
        answer:
          'No, all image resizing, EXIF orientation correction, and pixel encoding execute strictly locally inside your browser using HTML5 Canvas and background Web Workers. Your personal portraits, product renders, client assets, and private screenshots remain on your device and never touch any external server.',
      },
      {
        question: 'Can I change image format while resizing?',
        answer:
          'Yes, choose PNG, JPEG, or WebP output right inside the export panel while configuring your exact target dimensions. This lets you scale down oversized 4000-pixel camera photos and convert directly into lightweight WebP for faster web performance in one streamlined combined step.',
      },
      {
        question: 'How many files can I batch-resize together?',
        answer:
          'You can queue up to 20 verified PNG, JPEG, or WebP images per batch—up to 10 MB per file—inspect exact before-and-after pixel dimensions and file weights per image, and download files individually or bundle the entire resized set into one compressed ZIP archive.',
      },
      {
        question: 'What happens if I paste a screenshot straight from my clipboard?',
        answer:
          'Pressing Ctrl+V or Cmd+V loads your pasted screenshot immediately into the dropzone, inspects its real natural pixel dimensions via file magic bytes, and pre-fills exact Width and Height inputs so you can lock aspect ratio and resize cleanly in seconds.',
      },
      {
        question: 'When should I use Percentage scaling instead of exact pixels?',
        answer:
          'Percentage scaling—such as 25%, 50%, or 75%—is ideal when shrinking a mixed folder containing wide horizontal charts alongside tall vertical mobile screenshots simultaneously. Every queued image scales down proportionally in one click without altering or stretching its original aspect proportions.',
      },
      {
        question: 'Should I choose PNG, JPEG, or WebP after resizing social cards?',
        answer:
          'Choose modern WebP or high-quality JPEG (85% to 90% slider setting) for fast-loading Open Graph link previews, landing page banners, and blog header photos. Choose lossless PNG whenever exporting ultra-crisp UI screenshots, software interfaces, brand logos, or crisp graphics that require alpha transparency.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Image Compressor',
        path: '/image-compressor',
        description: 'Compress large PNG, JPEG, and WebP photos further for maximum web speed.',
      },
      {
        name: 'Open Graph Checker',
        path: '/open-graph-checker',
        description: 'Preview live URL social cards on Facebook, LinkedIn, X, and WhatsApp.',
      },
      {
        name: 'Image Converter',
        path: '/image-converter',
        description: 'Batch-convert between PNG, JPEG, and WebP with transparency background control.',
      },
      {
        name: 'Passport Size Photo Resizer',
        path: '/passport-size-photo-resizer',
        description: 'Resize portraits to US, UK, Pakistan, and India official 300 DPI presets.',
      },
    ],
  },
};

function createConverterGuide(
  path: string,
  toolName: string,
  sourceDesc: string,
  targetDesc: string,
  benefit: string
): ToolSeoContent {
  return {
    toolName,
    path,
    whatIs: {
      heading: `What is the ${toolName}?`,
      paragraphs: [
        `The ${toolName} is a 100% browser-based format conversion utility that transforms ${sourceDesc} directly into clean ${targetDesc} without uploading any file to external servers.`,
        `${benefit} Modern browsers support native high-speed decoding and Canvas encoding across PNG, JPEG, and WebP, allowing you to inspect real magic-byte file signatures, tune visual quality sliders, and apply a clean custom background color whenever converting transparent alpha channels into flat JPEG files.`,
        `Whether you need a single screenshot converted in one click or want to batch-convert up to 20 images at once and export a neat ZIP archive, every pixel stays strictly on your own device.`,
        `Matching image formats properly to each publishing channel avoids unnecessary mobile data usage on modern sites, fixes unsupported-format errors in legacy desktop tools and print portals, and eliminates unsightly black cutout boxes behind transparent brand assets.`,
      ],
    },
    howToUse: {
      heading: `How to use the ${toolName}`,
      steps: [
        {
          step: 1,
          title: 'Add up to 20 source images',
          description:
            'Drag and drop files, click to browse from your computer, or paste clipboard screenshots with Ctrl+V.',
        },
        {
          step: 2,
          title: 'Verify target output format and quality',
          description:
            'Confirm your target format (PNG, JPEG, or WebP) and adjust the quality slider if outputting compressed JPEG or WebP files.',
        },
        {
          step: 3,
          title: 'Set transparency background fill if outputting JPEG',
          description:
            'Because JPEG does not support alpha transparency, pick white (#FFFFFF) or a custom hex color to fill transparent pixels cleanly instead of defaulting to black.',
        },
        {
          step: 4,
          title: 'Convert and download individually or as ZIP',
          description:
            'Click Convert Images to review output sizes and savings, then download single files or all 20 converted files inside one ZIP.',
        },
      ],
    },
    example: {
      heading: 'Example',
      scenario: `A designer converts a batch of ${sourceDesc} into ${targetDesc} for publishing and sharing cleanly across platforms.`,
      input: {
        'Files Added': '6 validated raster images',
        'Output Format': targetDesc,
      },
      output: {
        Converted: '6 crisp files generated in local browser memory',
        Download: 'Individual download buttons plus 1-click ZIP bundle.',
      },
      explanation:
        'Browser Canvas conversion avoids slow server queues while ensuring transparent edges and color profiles translate accurately.',
    },
    tipsAndMistakes: {
      heading: 'Tips & common mistakes',
      items: [
        'Choose PNG when crisp lossless pixel edges, UI text, logos, or transparent stickers are essential.',
        'Choose WebP for almost all modern website embeds—it preserves transparency like PNG while compressing like JPEG.',
        'Choose JPEG when sending photos to legacy CMS systems, printers, or older email clients that lack WebP support.',
        'Always select a clean white or brand-matched fill color when converting transparent PNG logos into JPG so cutouts do not turn black.',
        'Avoid repeatedly re-converting between lossy JPG and lossy WebP multiple times from an already-compressed copy; convert from the highest-quality source file once.',
      ],
    },
    faqs: {
      heading: 'Frequently Asked Questions',
      items: [
        {
          question: 'Are my images uploaded to any server during format conversion?',
          answer:
            'No, image decoding and format re-encoding execute 100% locally inside your web browser using HTML5 Canvas and background Web Workers with zero network uploads. Your product shots, brand logos, ID scans, and personal photos remain strictly on your computer or phone.',
        },
        {
          question: 'What happens to transparent backgrounds when converting PNG to JPG?',
          answer:
            'Standard JPG files do not support alpha transparency, so naive conversions turn transparent cutouts into solid black boxes. Our converter fills transparent regions cleanly with your chosen background color (defaulting to crisp white #FFFFFF) so icons and logos stay sharp.',
        },
        {
          question: 'Does converting to WebP preserve transparency?',
          answer:
            'Yes, modern WebP natively supports full 8-bit alpha transparency while producing dramatically smaller file sizes than lossless PNG. That lets web publishers display crisp transparent logos, icons, stickers, and UI badges that load substantially faster across both desktop and mobile web browsers.',
        },
        {
          question: 'How many files can I convert in one batch?',
          answer:
            'You can batch-convert up to 20 verified PNG, JPEG, or WebP images—up to 10 MB per individual file—simultaneously inside local browser memory, inspect exact before-and-after kilobyte savings per item, and download converted assets individually or packaged together inside one convenient ZIP archive.',
        },
        {
          question: 'Can I verify a file’s real format if an extension was misnamed?',
          answer:
            'Yes, our upload dropzone inspects real binary magic-byte file headers inside every image before running HTML5 Canvas conversion. This catches misnamed file extensions, truncated corrupted downloads, or disguised non-image payloads automatically before they can stall or break your conversion queue.',
        },
        {
          question: 'Why does file size sometimes shrink 70%+ when converting from PNG to WebP or JPG?',
          answer:
            'PNG stores lossless pixel grids that balloon dramatically in byte weight when applied to camera photos or rich photographic color gradients. Converting to perceptual WebP or JPEG discards imperceptible camera sensor noise while keeping visual sharpness crisp and clear for human eyes.',
        },
        {
          question: 'Can I convert images pasted directly from my clipboard without saving them first?',
          answer:
            'Yes, press Ctrl+V or Cmd+V anywhere on the page right after snapping a screenshot or copying an image from another document. The browser decodes the pasted clipboard image instantaneously into memory and lets you download the converted file without desktop clutter.',
        },
        {
          question: 'Are smartphone EXIF rotation tags preserved accurately when converting formats?',
          answer:
            'Yes, portrait photos shot sideways on mobile phones are automatically rotated upright according to their embedded EXIF orientation tags before HTML5 Canvas export so every converted PNG, JPG, and WebP file always appears properly upright across every browser and image viewer.',
        },
      ],
    },
    relatedTools: {
      heading: 'Related tools',
      items: [
        {
          name: 'Image Compressor',
          path: '/image-compressor',
          description: 'Shrink PNG, JPEG, and WebP weights even further for fast websites.',
        },
        {
          name: 'Image Resizer',
          path: '/image-resizer',
          description: 'Resize photos to exact pixel dimensions or social media presets.',
        },
        {
          name: 'Image to PDF',
          path: '/image-to-pdf',
          description: 'Bundle up to 20 converted images into a printable multi-page PDF.',
        },
        {
          name: 'Image Alt Text Generator',
          path: '/image-alt-text-generator',
          description: 'Write descriptive accessibility and SEO alt tags for converted web images.',
        },
      ],
    },
  };
}

export const imageConverterContent = createConverterGuide(
  '/image-converter',
  'Image Format Converter (PNG, JPG, WebP)',
  'PNG, JPEG, or WebP images',
  'PNG, JPEG, or WebP files',
  'Having the right image encoding prevents oversized downloads on the web and avoids compatibility headaches in desktop apps.'
);

export const jpgToPngContent = createConverterGuide(
  '/jpg-to-png',
  'JPG to PNG Converter',
  'JPG and JPEG photos',
  'lossless PNG images',
  'Converting JPG to lossless PNG is essential when bringing photographs into design editors or adding overlays without compounding JPEG artifacts.'
);

export const pngToJpgContent = createConverterGuide(
  '/png-to-jpg',
  'PNG to JPG Converter',
  'large PNG files and screenshots',
  'lightweight JPG photos',
  'Converting bulky PNG captures into lightweight JPG photos shrinks attachment sizes dramatically for email, print forms, and legacy software.'
);

export const pngToWebpContent = createConverterGuide(
  '/png-to-webp',
  'PNG to WebP Converter',
  'PNG graphics and transparent icons',
  'next-gen WebP images',
  'Switching website PNG assets to WebP slashes file weights by 30% to 80% while preserving full alpha transparency for faster Core Web Vitals.'
);

export const webpToJpgContent = createConverterGuide(
  '/webp-to-jpg',
  'WebP to JPG Converter',
  'downloaded WebP images',
  'universally compatible JPG files',
  'Converting WebP downloads into standard JPG files resolves upload errors in older CMS tools, desktop viewers, and document editors.'
);
