import { ToolSeoContent } from './types';

export const youtubeTagGeneratorContent: ToolSeoContent = {
  toolName: 'YouTube Tag Generator',
  path: '/youtube-tag-generator',
  whatIs: {
    heading: 'What is our YouTube Tag Generator & Free Tag Generator?',
    paragraphs: [
      'Our YouTube tag generator is a fast keyword metadata builder that creates up to 30 targeted YouTube tags from any video title or topic while keeping total length strictly under YouTube Studio’s 500-character limit. Whether you need long-form video metadata or a dedicated YouTube tag generator for Shorts, this free tag generator formats comma-separated tags cleanly alongside titles, descriptions, and spoken transcripts.',
      'Unlike plain brainstormers that output oversized blocks you have to trim manually inside YouTube Studio, this utility measures every tag against the 500-character combined budget after generation. If an AI draft runs long, excess trailing tags are automatically pruned on word boundaries so your final comma-separated string pastes cleanly in one action with zero truncation warnings.',
    ],
  },
  howToUse: {
    heading: 'How to use our Tag Generator for YouTube Tags & Shorts',
    steps: [
      {
        step: 1,
        title: 'Enter your working video title or topic',
        description:
          'Describe the subject of your upload clearly (for example, "How to Color Grade Sony S-Log3 Footage in DaVinci Resolve").',
      },
      {
        step: 2,
        title: 'Add an optional primary focus keyword',
        description:
          'Provide the exact target phrase viewers type when searching for your video so the generator prioritizes tight exact-match and long-tail variants.',
      },
      {
        step: 3,
        title: 'Click Generate Tags or Regenerate',
        description:
          'Run the generator to produce up to 30 concise tags calibrated under 500 characters. Click Regenerate anytime to explore fresh keyword angles.',
      },
      {
        step: 4,
        title: 'Inspect the live 500-character counter',
        description:
          'Review each individual tag badge and watch the live counter. You can remove individual tags that do not fit your exact video angle.',
      },
      {
        step: 5,
        title: 'Copy as comma-separated text',
        description:
          'Click "Copy Comma-Separated" and paste directly into the Tags box inside YouTube Studio under Show More settings.',
      },
    ],
  },
  example: {
    heading: 'YouTube Tags Generation Example',
    scenario:
      'A photography creator is uploading a beginner tutorial comparing mirrorless camera autofocus modes for street photography.',
    input: {
      'Video Title': 'Sony vs Fujifilm Autofocus Test for Street Photography',
      'Focus Keyword': 'street photography autofocus',
    },
    output: {
      'Tags Count': '26 verified tags',
      'Total Character Length': '468 / 500 chars',
      'Top Exact Tags': 'street photography autofocus, sony vs fujifilm autofocus, mirrorless camera autofocus',
      'Supporting Long-Tail Tags': 'best autofocus mode street photography, continuous af settings, eye tracking test',
    },
    explanation:
      'Leading with the core topic phrase and pairing brand names with descriptive long-tail variants ensures YouTube captures both search variations and spelling differences within the 500-character envelope.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when picking YouTube tags',
    items: [
      'Put your primary exact-match phrase first: Lead with 2 to 3 tags matching the core subject of your video, followed by close synonyms and helpful sub-topics.',
      'Stay strictly under 500 characters total: YouTube Studio rejects saves when comma-separated tags cross 500 characters. Always confirm the counter stays green below 500 before pasting.',
      'Include common misspellings or acronyms only if relevant: Tags are especially helpful when viewers frequently misspell technical software names, model numbers, or abbreviations.',
      'Never stuff unrelated trending topics or competitor channel names: Misleading metadata violates YouTube spam policies and harms viewer retention if mismatched viewers click away.',
      'Remember that title, thumbnail, and spoken transcript carry the heaviest discovery weight: Use clean tags to reinforce clear relevance after crafting a strong title and opening description.',
    ],
  },
  faqs: {
    heading: 'YouTube Tag Generator Frequently Asked Questions',
    items: [
      {
        question: 'How many characters does YouTube allow for video tags?',
        answer:
          'YouTube Studio enforces a strict 500-character limit across your entire comma-separated list of YouTube tags on every upload. If you exceed 500 characters, the save button fails until you trim excess terms, which is why our tag generator measures character count automatically and prunes trailing items cleanly before copying.',
      },
      {
        question: 'Can I use this YouTube tag generator for Shorts as well as long videos?',
        answer:
          'Yes, vertical Shorts uploaded in YouTube Studio share the exact same 500-character hidden tag box as standard horizontal uploads, and we also offer a dedicated YouTube tag generator for Shorts preset. Combine concise topic tags with a focused vertical hook in your Shorts title and two or three clear hashtags in the description.',
      },
      {
        question: 'Should I use spaces or commas when pasting tags into YouTube Studio?',
        answer:
          'Use comma-separated values when pasting your generated tag set into YouTube Studio. Once you paste a comma-separated string into the Tags input under Show More settings, YouTube automatically splits each phrase at the commas into individual rounded tag chips, saving you from typing every keyword one by one.',
      },
      {
        question: 'Do YouTube tags still matter for video discovery and search?',
        answer:
          'YouTube confirms that titles, thumbnails, descriptions, and viewer watch satisfaction drive most discovery, yet YouTube tags remain helpful whenever viewers misspell brand names, technical acronyms, or product model numbers. Adding clean synonyms and spelling variants helps recommendation classifiers connect niche uploads to relevant search queries.',
      },
      {
        question: 'How many YouTube tags should a single video include?',
        answer:
          'Most successful creators include between 12 and 28 tightly focused YouTube tags totaling roughly 350 to 490 characters rather than forcing unrelated broad terms. Leading with your exact primary topic phrase followed by specific long-tail modifiers keeps metadata relevant and avoids diluting topic signals.',
      },
      {
        question: 'Are YouTube tags the same thing as YouTube hashtags?',
        answer:
          'No, YouTube tags are hidden metadata entered inside YouTube Studio settings that viewers never see above the player, whereas hashtags use the hash symbol inside your title or description and appear as clickable blue links. Use our tag generator for hidden metadata and pair it with up to three clean hashtags.',
      },
      {
        question: 'Can I edit or remove generated tags before copying them?',
        answer:
          'Yes, you can click to remove any individual tag chip right inside the results panel and watch the 500-character meter recalculate instantaneously. You can also click Regenerate to explore fresh long-tail keyword angles without hitting cached suggestions, ensuring your final list matches the exact video angle.',
      },
      {
        question: 'Is this tag generator completely free and does it store my video titles?',
        answer:
          'Yes, our free YouTube tag generator requires zero registration, zero monthly credits, and zero browser extensions. Your working video titles and focus keywords are sent securely to our server only to generate the tag suggestions and are never stored permanently in a user account or public database.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'YouTube Tag Generator for Shorts',
        path: '/youtube-tag-generator-for-shorts',
        description: 'Generate focused vertical Shorts discovery tags and #Shorts variants under 500 characters.',
      },
      {
        name: 'YouTube Title Generator',
        path: '/youtube-title-generator',
        description: 'Craft clickable video titles under 70 characters with your main keyword near the start.',
      },
      {
        name: 'YouTube Description Generator',
        path: '/youtube-description-generator',
        description: 'Draft complete video descriptions with hooks, summaries, timestamps, and links.',
      },
      {
        name: 'YouTube Hashtag Generator',
        path: '/youtube-hashtag-generator',
        description: 'Generate 15 relevant #hashtags formatted cleanly for video descriptions and Shorts.',
      },
    ],
  },
};
