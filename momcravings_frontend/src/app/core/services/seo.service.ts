import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';

export interface SeoTags {
  /** Full document title, already formatted (e.g. "Paneer Thali | MomCravings"). */
  title: string;
  description: string;
  /** App-relative path such as `/menu/paneer-thali`; query strings are dropped from the canonical URL. */
  path: string;
  /** App-relative or absolute image URL for social previews. */
  image?: string;
  type?: 'website' | 'product' | 'article';
  /** Keep the page out of search results (cart, login, account, admin…). */
  noindex?: boolean;
}

export const DEFAULT_SEO_IMAGE = 'images/brand/logo-full.webp';
const JSON_LD_ID = 'mc-jsonld';

/**
 * Writes per-page SEO tags (description, canonical, Open Graph, Twitter, robots, JSON-LD).
 * Uses Angular's DOCUMENT/Meta so it works identically during SSR, prerendering and in the browser.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  apply(tags: SeoTags): void {
    const url = this.absoluteUrl(tags.path.split(/[?#]/)[0]);
    const image = this.absoluteUrl(tags.image ?? DEFAULT_SEO_IMAGE);

    this.setName('description', tags.description);
    this.setName('robots', tags.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    this.setProperty('og:title', tags.title);
    this.setProperty('og:description', tags.description);
    this.setProperty('og:type', tags.type ?? 'website');
    this.setProperty('og:url', url);
    this.setProperty('og:image', image);
    this.setProperty('og:image:alt', tags.title);
    this.setProperty('og:site_name', 'MomCravings');
    this.setProperty('og:locale', 'en_IN');
    this.setName('twitter:card', 'summary_large_image');
    this.setName('twitter:title', tags.title);
    this.setName('twitter:description', tags.description);
    this.setName('twitter:image', image);
    this.setCanonical(tags.noindex ? null : url);
  }

  /** Replaces the page's structured data. Pass null to remove it. */
  setJsonLd(data: object | object[] | null): void {
    this.doc.getElementById(JSON_LD_ID)?.remove();
    if (!data) {
      return;
    }
    const script = this.doc.createElement('script');
    script.id = JSON_LD_ID;
    script.type = 'application/ld+json';
    // Escape "<" so data can never close the script tag.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.doc.head.appendChild(script);
  }

  /**
   * Turns an app-relative path into an absolute URL. Uses `environment.siteUrl` when set
   * (needed for correct URLs in build-time prerendered pages), otherwise the document's base URI.
   */
  absoluteUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    return new URL(path.replace(/^\//, ''), this.siteRoot()).toString();
  }

  /** Absolute URL of the app root, ending in "/". (`document.baseURI` is not available during SSR.) */
  private siteRoot(): string {
    if (environment.siteUrl) {
      return environment.siteUrl.replace(/\/?$/, '/');
    }
    const baseHref = this.doc.querySelector('base')?.getAttribute('href') ?? '/';
    return new URL(baseHref, this.doc.location?.href || 'http://localhost/').toString();
  }

  private setName(name: string, content: string): void {
    this.meta.updateTag({ name, content });
  }

  private setProperty(property: string, content: string): void {
    this.meta.updateTag({ property, content });
  }

  private setCanonical(url: string | null): void {
    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;
  }
}
