import React, { useEffect, useId, useRef, useState } from 'react';
import { trackAdSlotViewed } from '../utils/analytics';
import { hasAdConsent, onConsentUpdated } from '../utils/consent';
import {
  allocateAdSlot,
  normalizeAdRouteKey,
  releaseAdSlot,
} from '../utils/adSlotRegistry';

export type AdSlotPosition = 'below-result' | 'sidebar' | 'in-content' | 'footer';

export interface AdSlotProps {
  position: AdSlotPosition;
  pagePath?: string;
  slotId?: string;
  className?: string;
}

export const AD_SLOT_MIN_HEIGHT_CLASS: Record<AdSlotPosition, string> = {
  'below-result': 'min-h-[100px]',
  sidebar: 'min-h-[250px]',
  'in-content': 'min-h-[250px]',
  footer: 'min-h-[90px]',
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function getAdSenseClientId(): string {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="adsense-client-id"]');
  return meta?.getAttribute('content')?.trim() || '';
}

function isEmbedContext(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('embed') === 'true' || window.location.pathname.startsWith('/embed/');
  } catch {
    return false;
  }
}

export function ensureAdSenseScriptLoaded(clientId: string): boolean {
  if (typeof document === 'undefined' || !clientId) return false;
  const selector = `script[data-adsense-client-id="${clientId}"]`;
  if (document.querySelector(selector)) return true;

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
  script.setAttribute('data-adsense-client-id', clientId);
  document.head.appendChild(script);
  return true;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  position,
  pagePath,
  slotId,
  className = '',
}) => {
  const reactId = useId();
  const instanceKey = `${position}:${reactId}`;
  const routeKey = normalizeAdRouteKey(pagePath);

  const [clientId, setClientId] = useState<string>(() => getAdSenseClientId());
  const [consented, setConsented] = useState<boolean>(() => hasAdConsent());
  const [embedBlocked, setEmbedBlocked] = useState<boolean>(() => isEmbedContext());

  const containerRef = useRef<HTMLElement | null>(null);
  const viewTrackedRef = useRef(false);
  const pushedRef = useRef(false);

  useEffect(() => {
    setClientId(getAdSenseClientId());
    setConsented(hasAdConsent());
    setEmbedBlocked(isEmbedContext());
    return onConsentUpdated(() => {
      setConsented(hasAdConsent());
    });
  }, [routeKey]);

  const isActive = Boolean(clientId) && consented && !embedBlocked;
  const isWithinCap = isActive ? allocateAdSlot(routeKey, instanceKey) : false;
  const shouldRender = isActive && isWithinCap;

  useEffect(() => {
    if (!shouldRender) return;
    allocateAdSlot(routeKey, instanceKey);
    return () => {
      releaseAdSlot(routeKey, instanceKey);
    };
  }, [shouldRender, routeKey, instanceKey]);

  useEffect(() => {
    viewTrackedRef.current = false;
    pushedRef.current = false;
  }, [routeKey, position]);

  useEffect(() => {
    if (!shouldRender || !clientId) return;
    ensureAdSenseScriptLoaded(clientId);

    if (!pushedRef.current) {
      pushedRef.current = true;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ignore AdSense queue push errors before network script settles
      }
    }

    const node = containerRef.current;
    if (!node || viewTrackedRef.current) return;

    if (typeof IntersectionObserver === 'undefined') {
      viewTrackedRef.current = true;
      trackAdSlotViewed(position, routeKey);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !viewTrackedRef.current) {
          viewTrackedRef.current = true;
          trackAdSlotViewed(position, routeKey);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [shouldRender, clientId, position, routeKey]);

  if (!shouldRender) {
    return null;
  }

  return (
    <aside
      ref={containerRef}
      aria-label="Advertisement"
      data-ad-slot-position={position}
      className={`w-full rounded-xl border border-border bg-surface-2/60 flex flex-col items-center justify-center overflow-hidden ${AD_SLOT_MIN_HEIGHT_CLASS[position]} ${className}`}
    >
      <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted pt-1.5">
        Advertisement
      </span>
      <ins
        className="adsbygoogle block w-full"
        style={{ display: 'block' }}
        data-ad-client={clientId}
        {...(slotId ? { 'data-ad-slot': slotId } : {})}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
};
