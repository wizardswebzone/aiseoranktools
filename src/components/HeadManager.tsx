import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getPageConfig, getCanonicalUrl } from '../seo/pages';
import { SITE_NAME, SITE_URL } from '../config';

/**
 * HeadManager dynamically updates the document's head tags on client navigation:
 * - document.title
 * - meta description
 * - canonical link (<link rel="canonical" href="...">)
 * - OpenGraph & Twitter Card tags
 * - JSON-LD Structured Data aligned with server.ts (loaded only on client navigation when SSR tags already exist)
 */
export const HeadManager: React.FC = () => {
  const location = useLocation();
  const isInitialMount = useRef(true);

  useEffect(() => {
    let cancelled = false;
    const initialLoad = isInitialMount.current;
    isInitialMount.current = false;

    const page = getPageConfig(location.pathname);
    const title = page?.title || `Page Not Found | ${SITE_NAME}`;
    const description =
      page?.metaDescription ||
      'The requested page could not be found. Explore our suite of 100% free Google SEO, keyword research, and on-page optimization tools.';
    const canonical = getCanonicalUrl(location.pathname);
    const ogImage = `${SITE_URL}/og-image.png`;

    // Helper to set or create meta tag
    const setMeta = (nameOrProperty: string, value: string, isProperty = false) => {
      const selector = isProperty
        ? `meta[property="${nameOrProperty}"]`
        : `meta[name="${nameOrProperty}"]`;
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        if (isProperty) {
          element.setAttribute('property', nameOrProperty);
        } else {
          element.setAttribute('name', nameOrProperty);
        }
        document.head.appendChild(element);
      }
      element.setAttribute('content', value);
    };

    const applyHeadMetadata = (
      title: string,
      description: string,
      canonical: string,
      ogType: 'website' | 'article' = 'website'
    ) => {
      document.title = title;
      setMeta('description', description);

      let canonicalTag = document.querySelector('link[rel="canonical"]');
      if (!canonicalTag) {
        canonicalTag = document.createElement('link');
        canonicalTag.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalTag);
      }
      canonicalTag.setAttribute('href', canonical);

      setMeta('og:title', title, true);
      setMeta('og:description', description, true);
      setMeta('og:url', canonical, true);
      setMeta('og:image', ogImage, true);
      setMeta('og:type', ogType, true);
      setMeta('og:site_name', SITE_NAME, true);

      setMeta('twitter:card', 'summary_large_image');
      setMeta('twitter:title', title);
      setMeta('twitter:description', description);
      setMeta('twitter:image', ogImage);
    };

    const ensureDynamicJsonLdTag = (): HTMLScriptElement => {
      const SCRIPT_ID = 'dynamic-page-jsonld';
      let scriptTag = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = SCRIPT_ID;
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      return scriptTag;
    };

    const hasServerJsonLd = Boolean(document.head.querySelector('script[type="application/ld+json"]'));
    const canonicalHref = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
    const hasServerHead = hasServerJsonLd && Boolean(canonicalHref && canonicalHref !== '#');

    if (initialLoad && hasServerHead) {
      return () => {
        cancelled = true;
      };
    }

    const normalizedPath = location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '');
    const isGuideArticle = !page && normalizedPath.startsWith('/guides/');

    if (isGuideArticle) {
      const slug = normalizedPath.replace(/^\/guides\//, '');
      Promise.all([import('../guides/loadGuidesBrowser'), import('../guides/parser')])
        .then(([{ getGuideBySlugBrowser }, { buildArticleJsonLd, buildGuideBreadcrumbJsonLd, buildGuideFaqJsonLd }]) => {
          if (cancelled) return;
          const guide = slug ? getGuideBySlugBrowser(slug) : undefined;
          if (!guide) {
            applyHeadMetadata(
              `Page Not Found | ${SITE_NAME}`,
              'The requested guide could not be found.',
              canonical,
              'website'
            );
            if (!initialLoad || !hasServerJsonLd) {
              ensureDynamicJsonLdTag().textContent = '';
            }
            return;
          }

          const formattedTitle =
            guide.title.length >= 45 ? guide.title : `${guide.title} | ${SITE_NAME}`;
          applyHeadMetadata(
            formattedTitle,
            guide.description,
            canonical,
            'article'
          );

          if (!initialLoad || !hasServerJsonLd) {
            const blocks: Record<string, unknown>[] = [
              buildArticleJsonLd(guide),
              buildGuideBreadcrumbJsonLd(guide),
            ];
            const faqBlock = buildGuideFaqJsonLd(guide);
            if (faqBlock) blocks.push(faqBlock);
            ensureDynamicJsonLdTag().textContent = JSON.stringify(blocks);
          }
        })
        .catch(() => {});
    } else {
      applyHeadMetadata(title, description, canonical, 'website');

      if (!initialLoad || !hasServerJsonLd) {
        const scriptTag = ensureDynamicJsonLdTag();
        if (page) {
          import('../seo/structuredData')
            .then(({ getJsonLdBlocksForPage }) => {
              if (cancelled) return;
              const blocks = getJsonLdBlocksForPage(page).map((b) => b.data);
              scriptTag.textContent = blocks.length > 0 ? JSON.stringify(blocks) : '';
            })
            .catch(() => {});
        } else {
          scriptTag.textContent = '';
        }
      }
    }

    // Scroll to top on navigation (skip on initial mount)
    if (!initialLoad) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }

    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  return null;
};
