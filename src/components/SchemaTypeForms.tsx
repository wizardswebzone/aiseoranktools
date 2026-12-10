import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { SchemaType } from '../types';
import {
  AllSchemaFormState,
  ARTICLE_SUBTYPES,
  AVAILABILITY_OPTIONS,
  LOCAL_BUSINESS_SUBTYPES,
  ORG_SUBTYPES,
  SOFTWARE_CATEGORIES,
} from '../utils/schemaBuilders';

interface SchemaTypeFormsProps {
  schemaType: SchemaType;
  state: AllSchemaFormState;
  onChange: (updater: (prev: AllSchemaFormState) => AllSchemaFormState) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-1.5 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus';
const LABEL_CLASS = 'block text-xs font-semibold text-text mb-1';

export const SchemaTypeForms: React.FC<SchemaTypeFormsProps> = ({
  schemaType,
  state,
  onChange,
}) => {
  if (schemaType === 'Article') {
    const a = state.article;
    const setA = (patch: Partial<AllSchemaFormState['article']>) =>
      onChange((prev) => ({ ...prev, article: { ...prev.article, ...patch } }));

    return (
      <div className="space-y-3">
        <div>
          <label htmlFor="schema-article-type" className={LABEL_CLASS}>
            Article Subtype
          </label>
          <select
            id="schema-article-type"
            value={a.articleType}
            onChange={(e) => setA({ articleType: e.target.value as 'Article' | 'BlogPosting' | 'NewsArticle' })}
            className={INPUT_CLASS}
          >
            {ARTICLE_SUBTYPES.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="schema-article-headline" className={LABEL_CLASS}>
            Headline * (max 110 chars recommended)
          </label>
          <input
            id="schema-article-headline"
            type="text"
            value={a.headline}
            onChange={(e) => setA({ headline: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="schema-article-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-article-desc"
            rows={2}
            value={a.description}
            onChange={(e) => setA({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-article-url" className={LABEL_CLASS}>
              Canonical Article URL
            </label>
            <input
              id="schema-article-url"
              type="url"
              value={a.url}
              onChange={(e) => setA({ url: e.target.value })}
              placeholder="https://example.com/blog/post"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-article-image" className={LABEL_CLASS}>
              Featured Image URL (absolute)
            </label>
            <input
              id="schema-article-image"
              type="url"
              value={a.imageUrl}
              onChange={(e) => setA({ imageUrl: e.target.value })}
              placeholder="https://example.com/images/cover.jpg"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-article-author" className={LABEL_CLASS}>
              Author Name
            </label>
            <input
              id="schema-article-author"
              type="text"
              value={a.authorName}
              onChange={(e) => setA({ authorName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-article-author-url" className={LABEL_CLASS}>
              Author Profile URL
            </label>
            <input
              id="schema-article-author-url"
              type="url"
              value={a.authorUrl}
              onChange={(e) => setA({ authorUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-article-pub" className={LABEL_CLASS}>
              Publisher Name
            </label>
            <input
              id="schema-article-pub"
              type="text"
              value={a.publisherName}
              onChange={(e) => setA({ publisherName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-article-pub-logo" className={LABEL_CLASS}>
              Publisher Logo URL
            </label>
            <input
              id="schema-article-pub-logo"
              type="url"
              value={a.publisherLogoUrl}
              onChange={(e) => setA({ publisherLogoUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-article-datepub" className={LABEL_CLASS}>
              Date Published (ISO 8601)
            </label>
            <input
              id="schema-article-datepub"
              type="text"
              value={a.datePublished}
              onChange={(e) => setA({ datePublished: e.target.value })}
              placeholder="2026-11-14"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-article-datemod" className={LABEL_CLASS}>
              Date Modified (ISO 8601)
            </label>
            <input
              id="schema-article-datemod"
              type="text"
              value={a.dateModified}
              onChange={(e) => setA({ dateModified: e.target.value })}
              placeholder="2026-11-14"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'Product') {
    const p = state.product;
    const setP = (patch: Partial<AllSchemaFormState['product']>) =>
      onChange((prev) => ({ ...prev, product: { ...prev.product, ...patch } }));

    return (
      <div className="space-y-3">
        <div>
          <label htmlFor="schema-prod-name" className={LABEL_CLASS}>
            Product Name *
          </label>
          <input
            id="schema-prod-name"
            type="text"
            value={p.name}
            onChange={(e) => setP({ name: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-prod-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-prod-desc"
            rows={2}
            value={p.description}
            onChange={(e) => setP({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-prod-brand" className={LABEL_CLASS}>
              Brand Name
            </label>
            <input
              id="schema-prod-brand"
              type="text"
              value={p.brand}
              onChange={(e) => setP({ brand: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-prod-image" className={LABEL_CLASS}>
              Product Image URL (absolute)
            </label>
            <input
              id="schema-prod-image"
              type="url"
              value={p.imageUrl}
              onChange={(e) => setP({ imageUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-prod-sku" className={LABEL_CLASS}>
              SKU
            </label>
            <input
              id="schema-prod-sku"
              type="text"
              value={p.sku}
              onChange={(e) => setP({ sku: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-prod-mpn" className={LABEL_CLASS}>
              MPN
            </label>
            <input
              id="schema-prod-mpn"
              type="text"
              value={p.mpn}
              onChange={(e) => setP({ mpn: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Offer Fields */}
        <div className="p-3 bg-surface-2 border border-border rounded-lg space-y-2.5">
          <div className="text-xs font-bold text-text">Offer Details</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="schema-prod-price" className={LABEL_CLASS}>
                Price (number) *
              </label>
              <input
                id="schema-prod-price"
                type="text"
                value={p.price}
                onChange={(e) => setP({ price: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-prod-currency" className={LABEL_CLASS}>
                Currency (ISO) *
              </label>
              <input
                id="schema-prod-currency"
                type="text"
                maxLength={3}
                value={p.currency}
                onChange={(e) => setP({ currency: e.target.value.toUpperCase() })}
                placeholder="USD"
                className={INPUT_CLASS}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="schema-prod-avail" className={LABEL_CLASS}>
                Availability
              </label>
              <select
                id="schema-prod-avail"
                value={p.availability}
                onChange={(e) => setP({ availability: e.target.value })}
                className={INPUT_CLASS}
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="schema-prod-offerurl" className={LABEL_CLASS}>
                Offer URL
              </label>
              <input
                id="schema-prod-offerurl"
                type="url"
                value={p.offerUrl}
                onChange={(e) => setP({ offerUrl: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-prod-valid" className={LABEL_CLASS}>
                Price Valid Until (YYYY-MM-DD)
              </label>
              <input
                id="schema-prod-valid"
                type="text"
                value={p.priceValidUntil}
                onChange={(e) => setP({ priceValidUntil: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* AggregateRating */}
        <div className="p-3 bg-surface-2 border border-border rounded-lg space-y-2">
          <label className="flex items-center gap-2 text-xs font-bold text-text cursor-pointer">
            <input
              type="checkbox"
              checked={p.includeRating}
              onChange={(e) => setP({ includeRating: e.target.checked })}
              className="rounded border-border text-blue-600 dark:text-blue-400 focus:ring-blue-500"
            />
            <span>Include AggregateRating</span>
          </label>
          {p.includeRating && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="schema-prod-rating" className={LABEL_CLASS}>
                  Rating Value (1–5)
                </label>
                <input
                  id="schema-prod-rating"
                  type="text"
                  value={p.ratingValue}
                  onChange={(e) => setP({ ratingValue: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="schema-prod-revcount" className={LABEL_CLASS}>
                  Review Count
                </label>
                <input
                  id="schema-prod-revcount"
                  type="text"
                  value={p.reviewCount}
                  onChange={(e) => setP({ reviewCount: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}
        </div>

        {/* Review */}
        <div className="p-3 bg-surface-2 border border-border rounded-lg space-y-2">
          <label className="flex items-center gap-2 text-xs font-bold text-text cursor-pointer">
            <input
              type="checkbox"
              checked={p.includeReview}
              onChange={(e) => setP({ includeReview: e.target.checked })}
              className="rounded border-border text-blue-600 dark:text-blue-400 focus:ring-blue-500"
            />
            <span>Include Featured Customer Review</span>
          </label>
          {p.includeReview && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="schema-prod-rev-author" className={LABEL_CLASS}>
                    Reviewer Name
                  </label>
                  <input
                    id="schema-prod-rev-author"
                    type="text"
                    value={p.reviewAuthor}
                    onChange={(e) => setP({ reviewAuthor: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="schema-prod-rev-score" className={LABEL_CLASS}>
                    Review Rating (1–5)
                  </label>
                  <input
                    id="schema-prod-rev-score"
                    type="text"
                    value={p.reviewRating}
                    onChange={(e) => setP({ reviewRating: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="schema-prod-rev-body" className={LABEL_CLASS}>
                  Review Text
                </label>
                <input
                  id="schema-prod-rev-body"
                  type="text"
                  value={p.reviewBody}
                  onChange={(e) => setP({ reviewBody: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (schemaType === 'LocalBusiness') {
    const lb = state.localBusiness;
    const setLb = (patch: Partial<AllSchemaFormState['localBusiness']>) =>
      onChange((prev) => ({ ...prev, localBusiness: { ...prev.localBusiness, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-lb-subtype" className={LABEL_CLASS}>
              Business Subtype *
            </label>
            <select
              id="schema-lb-subtype"
              value={lb.businessType}
              onChange={(e) => setLb({ businessType: e.target.value })}
              className={INPUT_CLASS}
            >
              {LOCAL_BUSINESS_SUBTYPES.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="schema-lb-name" className={LABEL_CLASS}>
              Business Name *
            </label>
            <input
              id="schema-lb-name"
              type="text"
              value={lb.name}
              onChange={(e) => setLb({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="schema-lb-desc" className={LABEL_CLASS}>
            Business Description
          </label>
          <textarea
            id="schema-lb-desc"
            rows={2}
            value={lb.description}
            onChange={(e) => setLb({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-lb-url" className={LABEL_CLASS}>
              Website URL (absolute)
            </label>
            <input
              id="schema-lb-url"
              type="url"
              value={lb.url}
              onChange={(e) => setLb({ url: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-lb-image" className={LABEL_CLASS}>
              Storefront / Logo Image URL
            </label>
            <input
              id="schema-lb-image"
              type="url"
              value={lb.imageUrl}
              onChange={(e) => setLb({ imageUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-lb-phone" className={LABEL_CLASS}>
              Telephone
            </label>
            <input
              id="schema-lb-phone"
              type="text"
              value={lb.telephone}
              onChange={(e) => setLb({ telephone: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-lb-pricerange" className={LABEL_CLASS}>
              Price Range (e.g. $$)
            </label>
            <input
              id="schema-lb-pricerange"
              type="text"
              value={lb.priceRange}
              onChange={(e) => setLb({ priceRange: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="p-3 bg-surface-2 border border-border rounded-lg space-y-2.5">
          <div className="text-xs font-bold text-text">Street Address (PostalAddress)</div>
          <div>
            <label htmlFor="schema-lb-street" className={LABEL_CLASS}>
              Street Address *
            </label>
            <input
              id="schema-lb-street"
              type="text"
              value={lb.streetAddress}
              onChange={(e) => setLb({ streetAddress: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label htmlFor="schema-lb-city" className={LABEL_CLASS}>
                City *
              </label>
              <input
                id="schema-lb-city"
                type="text"
                value={lb.addressLocality}
                onChange={(e) => setLb({ addressLocality: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-lb-state" className={LABEL_CLASS}>
                State / Region
              </label>
              <input
                id="schema-lb-state"
                type="text"
                value={lb.addressRegion}
                onChange={(e) => setLb({ addressRegion: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-lb-zip" className={LABEL_CLASS}>
                Postal Code
              </label>
              <input
                id="schema-lb-zip"
                type="text"
                value={lb.postalCode}
                onChange={(e) => setLb({ postalCode: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-lb-country" className={LABEL_CLASS}>
                Country *
              </label>
              <input
                id="schema-lb-country"
                type="text"
                value={lb.addressCountry}
                onChange={(e) => setLb({ addressCountry: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-1">
            <label htmlFor="schema-lb-days" className={LABEL_CLASS}>
              Open Days (comma-sep)
            </label>
            <input
              id="schema-lb-days"
              type="text"
              value={lb.daysOfWeek}
              onChange={(e) => setLb({ daysOfWeek: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-lb-opens" className={LABEL_CLASS}>
              Opens (HH:MM)
            </label>
            <input
              id="schema-lb-opens"
              type="text"
              value={lb.opens}
              onChange={(e) => setLb({ opens: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-lb-closes" className={LABEL_CLASS}>
              Closes (HH:MM)
            </label>
            <input
              id="schema-lb-closes"
              type="text"
              value={lb.closes}
              onChange={(e) => setLb({ closes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-lb-lat" className={LABEL_CLASS}>
              Latitude (optional)
            </label>
            <input
              id="schema-lb-lat"
              type="text"
              value={lb.latitude}
              onChange={(e) => setLb({ latitude: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-lb-lng" className={LABEL_CLASS}>
              Longitude (optional)
            </label>
            <input
              id="schema-lb-lng"
              type="text"
              value={lb.longitude}
              onChange={(e) => setLb({ longitude: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="schema-lb-sameas" className={LABEL_CLASS}>
            Social / Map Profile URLs (one per line)
          </label>
          <textarea
            id="schema-lb-sameas"
            rows={2}
            value={lb.sameAs}
            onChange={(e) => setLb({ sameAs: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    );
  }

  if (schemaType === 'Organization') {
    const o = state.organization;
    const setO = (patch: Partial<AllSchemaFormState['organization']>) =>
      onChange((prev) => ({ ...prev, organization: { ...prev.organization, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-org-type" className={LABEL_CLASS}>
              Organization Subtype
            </label>
            <select
              id="schema-org-type"
              value={o.orgType}
              onChange={(e) => setO({ orgType: e.target.value })}
              className={INPUT_CLASS}
            >
              {ORG_SUBTYPES.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="schema-org-name" className={LABEL_CLASS}>
              Organization Name *
            </label>
            <input
              id="schema-org-name"
              type="text"
              value={o.name}
              onChange={(e) => setO({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-org-legal" className={LABEL_CLASS}>
              Legal Name
            </label>
            <input
              id="schema-org-legal"
              type="text"
              value={o.legalName}
              onChange={(e) => setO({ legalName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-org-founding" className={LABEL_CLASS}>
              Founding Date (ISO 8601)
            </label>
            <input
              id="schema-org-founding"
              type="text"
              value={o.foundingDate}
              onChange={(e) => setO({ foundingDate: e.target.value })}
              placeholder="2022-03-10"
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-org-url" className={LABEL_CLASS}>
              Official Website URL *
            </label>
            <input
              id="schema-org-url"
              type="url"
              value={o.url}
              onChange={(e) => setO({ url: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-org-logo" className={LABEL_CLASS}>
              Logo URL (absolute)
            </label>
            <input
              id="schema-org-logo"
              type="url"
              value={o.logoUrl}
              onChange={(e) => setO({ logoUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-org-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-org-desc"
            rows={2}
            value={o.description}
            onChange={(e) => setO({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-org-email" className={LABEL_CLASS}>
              Contact Email
            </label>
            <input
              id="schema-org-email"
              type="email"
              value={o.email}
              onChange={(e) => setO({ email: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-org-phone" className={LABEL_CLASS}>
              Telephone
            </label>
            <input
              id="schema-org-phone"
              type="text"
              value={o.telephone}
              onChange={(e) => setO({ telephone: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-org-sameas" className={LABEL_CLASS}>
            sameAs Social / Wikipedia URLs (one per line)
          </label>
          <textarea
            id="schema-org-sameas"
            rows={2}
            value={o.sameAs}
            onChange={(e) => setO({ sameAs: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    );
  }

  if (schemaType === 'Person') {
    const p = state.person;
    const setP = (patch: Partial<AllSchemaFormState['person']>) =>
      onChange((prev) => ({ ...prev, person: { ...prev.person, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-person-name" className={LABEL_CLASS}>
              Full Name *
            </label>
            <input
              id="schema-person-name"
              type="text"
              value={p.name}
              onChange={(e) => setP({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-person-title" className={LABEL_CLASS}>
              Job Title / Role
            </label>
            <input
              id="schema-person-title"
              type="text"
              value={p.jobTitle}
              onChange={(e) => setP({ jobTitle: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-person-worksfor" className={LABEL_CLASS}>
              Employer / Organization
            </label>
            <input
              id="schema-person-worksfor"
              type="text"
              value={p.worksFor}
              onChange={(e) => setP({ worksFor: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-person-email" className={LABEL_CLASS}>
              Email (optional)
            </label>
            <input
              id="schema-person-email"
              type="email"
              value={p.email}
              onChange={(e) => setP({ email: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-person-url" className={LABEL_CLASS}>
              Profile URL (absolute)
            </label>
            <input
              id="schema-person-url"
              type="url"
              value={p.url}
              onChange={(e) => setP({ url: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-person-image" className={LABEL_CLASS}>
              Headshot Image URL
            </label>
            <input
              id="schema-person-image"
              type="url"
              value={p.imageUrl}
              onChange={(e) => setP({ imageUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-person-desc" className={LABEL_CLASS}>
            Short Bio
          </label>
          <textarea
            id="schema-person-desc"
            rows={2}
            value={p.description}
            onChange={(e) => setP({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-person-sameas" className={LABEL_CLASS}>
            sameAs Social URLs (one per line)
          </label>
          <textarea
            id="schema-person-sameas"
            rows={2}
            value={p.sameAs}
            onChange={(e) => setP({ sameAs: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    );
  }

  if (schemaType === 'BreadcrumbList') {
    const items = state.breadcrumbs;
    const updateItem = (idx: number, field: 'name' | 'item', val: string) =>
      onChange((prev) => ({
        ...prev,
        breadcrumbs: prev.breadcrumbs.map((b, i) => (i === idx ? { ...b, [field]: val } : b)),
      }));
    const moveItem = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= items.length) return;
      onChange((prev) => {
        const next = [...prev.breadcrumbs];
        [next[idx], next[target]] = [next[target], next[idx]];
        return { ...prev, breadcrumbs: next };
      });
    };

    return (
      <div className="space-y-3">
        {items.map((b, idx) => (
          <div key={b.id} className="p-3 bg-surface-2 border border-border rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text">Position #{idx + 1}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move breadcrumb up"
                  className="p-1 text-text-muted hover:text-text disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label="Move breadcrumb down"
                  className="p-1 text-text-muted hover:text-text disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        breadcrumbs: prev.breadcrumbs.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label="Remove breadcrumb item"
                    className="p-1 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label htmlFor={`schema-bc-name-${b.id}`} className={LABEL_CLASS}>
                  Label Name *
                </label>
                <input
                  id={`schema-bc-name-${b.id}`}
                  type="text"
                  value={b.name}
                  onChange={(e) => updateItem(idx, 'name', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor={`schema-bc-url-${b.id}`} className={LABEL_CLASS}>
                  Page URL (absolute) *
                </label>
                <input
                  id={`schema-bc-url-${b.id}`}
                  type="url"
                  value={b.item}
                  onChange={(e) => updateItem(idx, 'item', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange((prev) => ({
              ...prev,
              breadcrumbs: [
                ...prev.breadcrumbs,
                { id: Date.now().toString(), name: '', item: 'https://example.com/' },
              ],
            }))
          }
          className="w-full py-2 border-2 border-dashed border-border hover:border-blue-400 text-text-muted hover:text-blue-600 dark:hover:text-blue-400 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Breadcrumb Level
        </button>
      </div>
    );
  }

  if (schemaType === 'Event') {
    const ev = state.event;
    const setEv = (patch: Partial<AllSchemaFormState['event']>) =>
      onChange((prev) => ({ ...prev, event: { ...prev.event, ...patch } }));

    return (
      <div className="space-y-3">
        <div>
          <label htmlFor="schema-event-name" className={LABEL_CLASS}>
            Event Name *
          </label>
          <input
            id="schema-event-name"
            type="text"
            value={ev.name}
            onChange={(e) => setEv({ name: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-event-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-event-desc"
            rows={2}
            value={ev.description}
            onChange={(e) => setEv({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-event-start" className={LABEL_CLASS}>
              Start Date (ISO 8601) *
            </label>
            <input
              id="schema-event-start"
              type="text"
              value={ev.startDate}
              onChange={(e) => setEv({ startDate: e.target.value })}
              placeholder="2027-04-15T09:00:00-07:00"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-event-end" className={LABEL_CLASS}>
              End Date (ISO 8601)
            </label>
            <input
              id="schema-event-end"
              type="text"
              value={ev.endDate}
              onChange={(e) => setEv({ endDate: e.target.value })}
              placeholder="2027-04-16T17:00:00-07:00"
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-event-mode" className={LABEL_CLASS}>
              Attendance Mode
            </label>
            <select
              id="schema-event-mode"
              value={ev.eventAttendanceMode}
              onChange={(e) => setEv({ eventAttendanceMode: e.target.value })}
              className={INPUT_CLASS}
            >
              <option value="https://schema.org/OfflineEventAttendanceMode">In-Person (Offline)</option>
              <option value="https://schema.org/OnlineEventAttendanceMode">Online Only</option>
              <option value="https://schema.org/MixedEventAttendanceMode">Hybrid (Mixed)</option>
            </select>
          </div>
          <div>
            <label htmlFor="schema-event-status" className={LABEL_CLASS}>
              Event Status
            </label>
            <select
              id="schema-event-status"
              value={ev.eventStatus}
              onChange={(e) => setEv({ eventStatus: e.target.value })}
              className={INPUT_CLASS}
            >
              <option value="https://schema.org/EventScheduled">Scheduled</option>
              <option value="https://schema.org/EventPostponed">Postponed</option>
              <option value="https://schema.org/EventCancelled">Cancelled</option>
              <option value="https://schema.org/EventRescheduled">Rescheduled</option>
            </select>
          </div>
        </div>

        {!ev.eventAttendanceMode.includes('OnlineEventAttendanceMode') && (
          <div className="p-3 bg-surface-2 border border-border rounded-lg space-y-2">
            <div className="text-xs font-bold text-text">Physical Venue</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label htmlFor="schema-event-venue" className={LABEL_CLASS}>
                  Venue Name *
                </label>
                <input
                  id="schema-event-venue"
                  type="text"
                  value={ev.locationName}
                  onChange={(e) => setEv({ locationName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="schema-event-street" className={LABEL_CLASS}>
                  Street Address
                </label>
                <input
                  id="schema-event-street"
                  type="text"
                  value={ev.streetAddress}
                  onChange={(e) => setEv({ streetAddress: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="schema-event-city" className={LABEL_CLASS}>
                  City
                </label>
                <input
                  id="schema-event-city"
                  type="text"
                  value={ev.addressLocality}
                  onChange={(e) => setEv({ addressLocality: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="schema-event-state" className={LABEL_CLASS}>
                  State
                </label>
                <input
                  id="schema-event-state"
                  type="text"
                  value={ev.addressRegion}
                  onChange={(e) => setEv({ addressRegion: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="schema-event-country" className={LABEL_CLASS}>
                  Country
                </label>
                <input
                  id="schema-event-country"
                  type="text"
                  value={ev.addressCountry}
                  onChange={(e) => setEv({ addressCountry: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        )}

        {!ev.eventAttendanceMode.includes('OfflineEventAttendanceMode') && (
          <div>
            <label htmlFor="schema-event-virtualurl" className={LABEL_CLASS}>
              Livestream / Virtual Location URL *
            </label>
            <input
              id="schema-event-virtualurl"
              type="url"
              value={ev.virtualUrl}
              onChange={(e) => setEv({ virtualUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="schema-event-price" className={LABEL_CLASS}>
              Ticket Price
            </label>
            <input
              id="schema-event-price"
              type="text"
              value={ev.price}
              onChange={(e) => setEv({ price: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-event-curr" className={LABEL_CLASS}>
              Currency
            </label>
            <input
              id="schema-event-curr"
              type="text"
              maxLength={3}
              value={ev.currency}
              onChange={(e) => setEv({ currency: e.target.value.toUpperCase() })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="schema-event-org" className={LABEL_CLASS}>
              Organizer Name
            </label>
            <input
              id="schema-event-org"
              type="text"
              value={ev.organizerName}
              onChange={(e) => setEv({ organizerName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-event-url" className={LABEL_CLASS}>
              Event Page URL
            </label>
            <input
              id="schema-event-url"
              type="url"
              value={ev.url}
              onChange={(e) => setEv({ url: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-event-image" className={LABEL_CLASS}>
              Banner Image URL
            </label>
            <input
              id="schema-event-image"
              type="url"
              value={ev.imageUrl}
              onChange={(e) => setEv({ imageUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'Recipe') {
    const r = state.recipe;
    const setR = (patch: Partial<AllSchemaFormState['recipe']>) =>
      onChange((prev) => ({ ...prev, recipe: { ...prev.recipe, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-recipe-name" className={LABEL_CLASS}>
              Recipe Name *
            </label>
            <input
              id="schema-recipe-name"
              type="text"
              value={r.name}
              onChange={(e) => setR({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-recipe-author" className={LABEL_CLASS}>
              Author Name
            </label>
            <input
              id="schema-recipe-author"
              type="text"
              value={r.authorName}
              onChange={(e) => setR({ authorName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-recipe-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-recipe-desc"
            rows={2}
            value={r.description}
            onChange={(e) => setR({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-recipe-image" className={LABEL_CLASS}>
            Recipe Photo URL (absolute) *
          </label>
          <input
            id="schema-recipe-image"
            type="url"
            value={r.imageUrl}
            onChange={(e) => setR({ imageUrl: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="schema-recipe-prep" className={LABEL_CLASS}>
              Prep (ISO, PT15M)
            </label>
            <input
              id="schema-recipe-prep"
              type="text"
              value={r.prepTime}
              onChange={(e) => setR({ prepTime: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-recipe-cook" className={LABEL_CLASS}>
              Cook (ISO, PT30M)
            </label>
            <input
              id="schema-recipe-cook"
              type="text"
              value={r.cookTime}
              onChange={(e) => setR({ cookTime: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-recipe-yield" className={LABEL_CLASS}>
              Yield / Servings
            </label>
            <input
              id="schema-recipe-yield"
              type="text"
              value={r.recipeYield}
              onChange={(e) => setR({ recipeYield: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="schema-recipe-cat" className={LABEL_CLASS}>
              Category
            </label>
            <input
              id="schema-recipe-cat"
              type="text"
              value={r.recipeCategory}
              onChange={(e) => setR({ recipeCategory: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-recipe-cuisine" className={LABEL_CLASS}>
              Cuisine
            </label>
            <input
              id="schema-recipe-cuisine"
              type="text"
              value={r.recipeCuisine}
              onChange={(e) => setR({ recipeCuisine: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-recipe-cal" className={LABEL_CLASS}>
              Calories
            </label>
            <input
              id="schema-recipe-cal"
              type="text"
              value={r.calories}
              onChange={(e) => setR({ calories: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-recipe-ing" className={LABEL_CLASS}>
            Ingredients (one per line)
          </label>
          <textarea
            id="schema-recipe-ing"
            rows={3}
            value={r.ingredientsText}
            onChange={(e) => setR({ ingredientsText: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-bold text-text">Instruction Steps</div>
          {r.steps.map((st, idx) => (
            <div key={st.id} className="p-2.5 bg-surface-2 border border-border rounded-lg space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-text">Step #{idx + 1}</span>
                {r.steps.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove instruction step ${idx + 1}`}
                    onClick={() => setR({ steps: r.steps.filter((_, i) => i !== idx) })}
                    className="text-text-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Step title"
                value={st.name}
                onChange={(e) =>
                  setR({ steps: r.steps.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)) })
                }
                className={INPUT_CLASS}
              />
              <textarea
                rows={2}
                placeholder="Step instructions"
                value={st.text}
                onChange={(e) =>
                  setR({ steps: r.steps.map((s, i) => (i === idx ? { ...s, text: e.target.value } : s)) })
                }
                className={INPUT_CLASS}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setR({ steps: [...r.steps, { id: Date.now().toString(), name: '', text: '' }] })
            }
            className="w-full py-1.5 border border-dashed border-border hover:border-blue-400 text-text-muted hover:text-blue-600 dark:hover:text-blue-400 text-xs font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Recipe Step
          </button>
        </div>
      </div>
    );
  }

  if (schemaType === 'VideoObject') {
    const v = state.video;
    const setV = (patch: Partial<AllSchemaFormState['video']>) =>
      onChange((prev) => ({ ...prev, video: { ...prev.video, ...patch } }));

    return (
      <div className="space-y-3">
        <div>
          <label htmlFor="schema-vid-name" className={LABEL_CLASS}>
            Video Title *
          </label>
          <input
            id="schema-vid-name"
            type="text"
            value={v.name}
            onChange={(e) => setV({ name: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-vid-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-vid-desc"
            rows={2}
            value={v.description}
            onChange={(e) => setV({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-vid-thumb" className={LABEL_CLASS}>
            Thumbnail URL (absolute) *
          </label>
          <input
            id="schema-vid-thumb"
            type="url"
            value={v.thumbnailUrl}
            onChange={(e) => setV({ thumbnailUrl: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-vid-upload" className={LABEL_CLASS}>
              Upload Date (ISO 8601) *
            </label>
            <input
              id="schema-vid-upload"
              type="text"
              value={v.uploadDate}
              onChange={(e) => setV({ uploadDate: e.target.value })}
              placeholder="2026-10-08T10:00:00Z"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-vid-dur" className={LABEL_CLASS}>
              Duration (ISO 8601, e.g. PT5M30S)
            </label>
            <input
              id="schema-vid-dur"
              type="text"
              value={v.duration}
              onChange={(e) => setV({ duration: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-vid-content" className={LABEL_CLASS}>
              Video File URL (contentUrl)
            </label>
            <input
              id="schema-vid-content"
              type="url"
              value={v.contentUrl}
              onChange={(e) => setV({ contentUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-vid-embed" className={LABEL_CLASS}>
              Embed Player URL (embedUrl)
            </label>
            <input
              id="schema-vid-embed"
              type="url"
              value={v.embedUrl}
              onChange={(e) => setV({ embedUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-vid-pub" className={LABEL_CLASS}>
              Publisher Organization
            </label>
            <input
              id="schema-vid-pub"
              type="text"
              value={v.publisherName}
              onChange={(e) => setV({ publisherName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-vid-publogo" className={LABEL_CLASS}>
              Publisher Logo URL
            </label>
            <input
              id="schema-vid-publogo"
              type="url"
              value={v.publisherLogoUrl}
              onChange={(e) => setV({ publisherLogoUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'JobPosting') {
    const j = state.jobPosting;
    const setJ = (patch: Partial<AllSchemaFormState['jobPosting']>) =>
      onChange((prev) => ({ ...prev, jobPosting: { ...prev.jobPosting, ...patch } }));

    return (
      <div className="space-y-3">
        <div>
          <label htmlFor="schema-job-title" className={LABEL_CLASS}>
            Job Title *
          </label>
          <input
            id="schema-job-title"
            type="text"
            value={j.title}
            onChange={(e) => setJ({ title: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-job-desc" className={LABEL_CLASS}>
            Job Description *
          </label>
          <textarea
            id="schema-job-desc"
            rows={2}
            value={j.description}
            onChange={(e) => setJ({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="schema-job-posted" className={LABEL_CLASS}>
              Date Posted *
            </label>
            <input
              id="schema-job-posted"
              type="text"
              value={j.datePosted}
              onChange={(e) => setJ({ datePosted: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-job-valid" className={LABEL_CLASS}>
              Valid Through
            </label>
            <input
              id="schema-job-valid"
              type="text"
              value={j.validThrough}
              onChange={(e) => setJ({ validThrough: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-job-type" className={LABEL_CLASS}>
              Employment Type
            </label>
            <select
              id="schema-job-type"
              value={j.employmentType}
              onChange={(e) => setJ({ employmentType: e.target.value })}
              className={INPUT_CLASS}
            >
              <option value="FULL_TIME">FULL_TIME</option>
              <option value="PART_TIME">PART_TIME</option>
              <option value="CONTRACTOR">CONTRACTOR</option>
              <option value="TEMPORARY">TEMPORARY</option>
              <option value="INTERN">INTERN</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-job-org" className={LABEL_CLASS}>
              Hiring Organization *
            </label>
            <input
              id="schema-job-org"
              type="text"
              value={j.hiringOrgName}
              onChange={(e) => setJ({ hiringOrgName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-job-orgurl" className={LABEL_CLASS}>
              Company Website URL
            </label>
            <input
              id="schema-job-orgurl"
              type="url"
              value={j.hiringOrgUrl}
              onChange={(e) => setJ({ hiringOrgUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-text cursor-pointer">
          <input
            type="checkbox"
            checked={j.isRemote}
            onChange={(e) => setJ({ isRemote: e.target.checked })}
            className="rounded border-border text-blue-600 dark:text-blue-400 focus:ring-blue-500"
          />
          <span>100% Remote Role (TELECOMMUTE)</span>
        </label>

        {j.isRemote ? (
          <div>
            <label htmlFor="schema-job-remotecountry" className={LABEL_CLASS}>
              Applicant Location Requirement (Country)
            </label>
            <input
              id="schema-job-remotecountry"
              type="text"
              value={j.applicantCountry}
              onChange={(e) => setJ({ applicantCountry: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label htmlFor="schema-job-street" className={LABEL_CLASS}>
                Street
              </label>
              <input
                id="schema-job-street"
                type="text"
                value={j.streetAddress}
                onChange={(e) => setJ({ streetAddress: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-job-city" className={LABEL_CLASS}>
                City
              </label>
              <input
                id="schema-job-city"
                type="text"
                value={j.addressLocality}
                onChange={(e) => setJ({ addressLocality: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-job-state" className={LABEL_CLASS}>
                State
              </label>
              <input
                id="schema-job-state"
                type="text"
                value={j.addressRegion}
                onChange={(e) => setJ({ addressRegion: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="schema-job-country" className={LABEL_CLASS}>
                Country *
              </label>
              <input
                id="schema-job-country"
                type="text"
                value={j.addressCountry}
                onChange={(e) => setJ({ addressCountry: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          <div>
            <label htmlFor="schema-job-salcurr" className={LABEL_CLASS}>
              Currency
            </label>
            <input
              id="schema-job-salcurr"
              type="text"
              maxLength={3}
              value={j.salaryCurrency}
              onChange={(e) => setJ({ salaryCurrency: e.target.value.toUpperCase() })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-job-salmin" className={LABEL_CLASS}>
              Min Salary
            </label>
            <input
              id="schema-job-salmin"
              type="text"
              value={j.salaryMin}
              onChange={(e) => setJ({ salaryMin: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-job-salmax" className={LABEL_CLASS}>
              Max Salary
            </label>
            <input
              id="schema-job-salmax"
              type="text"
              value={j.salaryMax}
              onChange={(e) => setJ({ salaryMax: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-job-salunit" className={LABEL_CLASS}>
              Unit
            </label>
            <select
              id="schema-job-salunit"
              value={j.salaryUnit}
              onChange={(e) => setJ({ salaryUnit: e.target.value as 'YEAR' | 'MONTH' | 'HOUR' })}
              className={INPUT_CLASS}
            >
              <option value="YEAR">YEAR</option>
              <option value="MONTH">MONTH</option>
              <option value="HOUR">HOUR</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'SoftwareApplication') {
    const s = state.softwareApp;
    const setS = (patch: Partial<AllSchemaFormState['softwareApp']>) =>
      onChange((prev) => ({ ...prev, softwareApp: { ...prev.softwareApp, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-soft-name" className={LABEL_CLASS}>
              Application Name *
            </label>
            <input
              id="schema-soft-name"
              type="text"
              value={s.name}
              onChange={(e) => setS({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-soft-cat" className={LABEL_CLASS}>
              Application Category
            </label>
            <select
              id="schema-soft-cat"
              value={s.applicationCategory}
              onChange={(e) => setS({ applicationCategory: e.target.value })}
              className={INPUT_CLASS}
            >
              {SOFTWARE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="schema-soft-desc" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="schema-soft-desc"
            rows={2}
            value={s.description}
            onChange={(e) => setS({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-soft-os" className={LABEL_CLASS}>
              Operating System
            </label>
            <input
              id="schema-soft-os"
              type="text"
              value={s.operatingSystem}
              onChange={(e) => setS({ operatingSystem: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-soft-ver" className={LABEL_CLASS}>
              Version
            </label>
            <input
              id="schema-soft-ver"
              type="text"
              value={s.softwareVersion}
              onChange={(e) => setS({ softwareVersion: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="schema-soft-price" className={LABEL_CLASS}>
              Price (0 if free) *
            </label>
            <input
              id="schema-soft-price"
              type="text"
              value={s.price}
              onChange={(e) => setS({ price: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-soft-curr" className={LABEL_CLASS}>
              Currency *
            </label>
            <input
              id="schema-soft-curr"
              type="text"
              maxLength={3}
              value={s.currency}
              onChange={(e) => setS({ currency: e.target.value.toUpperCase() })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-soft-url" className={LABEL_CLASS}>
              Download / App URL
            </label>
            <input
              id="schema-soft-url"
              type="url"
              value={s.url}
              onChange={(e) => setS({ url: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-soft-rating" className={LABEL_CLASS}>
              Rating Value (1–5)
            </label>
            <input
              id="schema-soft-rating"
              type="text"
              value={s.ratingValue}
              onChange={(e) => setS({ ratingValue: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-soft-revcount" className={LABEL_CLASS}>
              Review Count
            </label>
            <input
              id="schema-soft-revcount"
              type="text"
              value={s.reviewCount}
              onChange={(e) => setS({ reviewCount: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'Course') {
    const c = state.course;
    const setC = (patch: Partial<AllSchemaFormState['course']>) =>
      onChange((prev) => ({ ...prev, course: { ...prev.course, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-course-name" className={LABEL_CLASS}>
              Course Name *
            </label>
            <input
              id="schema-course-name"
              type="text"
              value={c.name}
              onChange={(e) => setC({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-course-code" className={LABEL_CLASS}>
              Course Code
            </label>
            <input
              id="schema-course-code"
              type="text"
              value={c.courseCode}
              onChange={(e) => setC({ courseCode: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-course-desc" className={LABEL_CLASS}>
            Course Description *
          </label>
          <textarea
            id="schema-course-desc"
            rows={2}
            value={c.description}
            onChange={(e) => setC({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-course-prov" className={LABEL_CLASS}>
              Provider Organization *
            </label>
            <input
              id="schema-course-prov"
              type="text"
              value={c.providerName}
              onChange={(e) => setC({ providerName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-course-provurl" className={LABEL_CLASS}>
              Provider URL
            </label>
            <input
              id="schema-course-provurl"
              type="url"
              value={c.providerUrl}
              onChange={(e) => setC({ providerUrl: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="schema-course-mode" className={LABEL_CLASS}>
              Course Mode
            </label>
            <select
              id="schema-course-mode"
              value={c.courseMode}
              onChange={(e) => setC({ courseMode: e.target.value as 'online' | 'onsite' | 'blended' })}
              className={INPUT_CLASS}
            >
              <option value="online">online</option>
              <option value="onsite">onsite</option>
              <option value="blended">blended</option>
            </select>
          </div>
          <div>
            <label htmlFor="schema-course-price" className={LABEL_CLASS}>
              Price
            </label>
            <input
              id="schema-course-price"
              type="text"
              value={c.price}
              onChange={(e) => setC({ price: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-course-curr" className={LABEL_CLASS}>
              Currency
            </label>
            <input
              id="schema-course-curr"
              type="text"
              maxLength={3}
              value={c.currency}
              onChange={(e) => setC({ currency: e.target.value.toUpperCase() })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'WebSite') {
    const w = state.website;
    const setW = (patch: Partial<AllSchemaFormState['website']>) =>
      onChange((prev) => ({ ...prev, website: { ...prev.website, ...patch } }));

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="schema-ws-name" className={LABEL_CLASS}>
              Website Name *
            </label>
            <input
              id="schema-ws-name"
              type="text"
              value={w.name}
              onChange={(e) => setW({ name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-ws-altname" className={LABEL_CLASS}>
              Alternate Name
            </label>
            <input
              id="schema-ws-altname"
              type="text"
              value={w.alternateName}
              onChange={(e) => setW({ alternateName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor="schema-ws-url" className={LABEL_CLASS}>
            Homepage URL (absolute) *
          </label>
          <input
            id="schema-ws-url"
            type="url"
            value={w.url}
            onChange={(e) => setW({ url: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-ws-desc" className={LABEL_CLASS}>
            Website Description
          </label>
          <textarea
            id="schema-ws-desc"
            rows={2}
            value={w.description}
            onChange={(e) => setW({ description: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div className="p-3 bg-surface-2 border border-border rounded-lg space-y-2">
          <div className="text-xs font-bold text-text">SearchAction (Site Search)</div>
          <div>
            <label htmlFor="schema-ws-target" className={LABEL_CLASS}>
              Search URL Template * (include {'{search_term_string}'})
            </label>
            <input
              id="schema-ws-target"
              type="url"
              value={w.searchTargetTemplate}
              onChange={(e) => setW({ searchTargetTemplate: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="schema-ws-qinput" className={LABEL_CLASS}>
              query-input Parameter
            </label>
            <input
              id="schema-ws-qinput"
              type="text"
              value={w.queryInput}
              onChange={(e) => setW({ queryInput: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
    );
  }

  if (schemaType === 'FAQPage') {
    const faqs = state.faqs;
    return (
      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <div key={faq.id} className="p-3.5 bg-surface-2 border border-border rounded-lg space-y-2 relative">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text">FAQ #{index + 1}</span>
              {faqs.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove FAQ item ${index + 1}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      faqs: prev.faqs.filter((f) => f.id !== faq.id),
                    }))
                  }
                  className="text-text-muted hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <input
              type="text"
              value={faq.question}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  faqs: prev.faqs.map((f) => (f.id === faq.id ? { ...f, question: e.target.value } : f)),
                }))
              }
              placeholder="e.g. How do I add JSON-LD schema markup?"
              className={INPUT_CLASS}
            />
            <textarea
              rows={2}
              value={faq.answer}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  faqs: prev.faqs.map((f) => (f.id === faq.id ? { ...f, answer: e.target.value } : f)),
                }))
              }
              placeholder="Direct, helpful answer visible to page visitors..."
              className={INPUT_CLASS}
            />
          </div>
        ))}

        <button
          type="button"
          onClick={() =>
            onChange((prev) => ({
              ...prev,
              faqs: [...prev.faqs, { id: Date.now().toString(), question: '', answer: '' }],
            }))
          }
          className="w-full py-2 border-2 border-dashed border-border hover:border-blue-400 text-text-muted hover:text-blue-600 dark:hover:text-blue-400 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Another FAQ Question
        </button>
      </div>
    );
  }

  // HowTo
  const h = state.howTo;
  const setH = (patch: Partial<AllSchemaFormState['howTo']>) =>
    onChange((prev) => ({ ...prev, howTo: { ...prev.howTo, ...patch } }));

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="schema-howto-name" className={LABEL_CLASS}>
          Task Title *
        </label>
        <input
          id="schema-howto-name"
          type="text"
          value={h.name}
          onChange={(e) => setH({ name: e.target.value })}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor="schema-howto-desc" className={LABEL_CLASS}>
          Overview Description
        </label>
        <textarea
          id="schema-howto-desc"
          rows={2}
          value={h.description}
          onChange={(e) => setH({ description: e.target.value })}
          className={INPUT_CLASS}
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label htmlFor="schema-howto-time" className={LABEL_CLASS}>
            Total Time (ISO, PT10M)
          </label>
          <input
            id="schema-howto-time"
            type="text"
            value={h.totalTime}
            onChange={(e) => setH({ totalTime: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-howto-cost" className={LABEL_CLASS}>
            Cost (number)
          </label>
          <input
            id="schema-howto-cost"
            type="text"
            value={h.estimatedCostValue}
            onChange={(e) => setH({ estimatedCostValue: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="schema-howto-curr" className={LABEL_CLASS}>
            Currency
          </label>
          <input
            id="schema-howto-curr"
            type="text"
            maxLength={3}
            value={h.estimatedCostCurrency}
            onChange={(e) => setH({ estimatedCostCurrency: e.target.value.toUpperCase() })}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold text-text">How-To Steps</div>
        {h.steps.map((step, idx) => (
          <div key={step.id} className="p-2.5 bg-surface-2 border border-border rounded-lg space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-text">Step #{idx + 1}</span>
              {h.steps.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove step ${idx + 1}`}
                  onClick={() => setH({ steps: h.steps.filter((_, i) => i !== idx) })}
                  className="text-text-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder="Step heading"
              value={step.name}
              onChange={(e) =>
                setH({ steps: h.steps.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)) })
              }
              className={INPUT_CLASS}
            />
            <textarea
              rows={2}
              placeholder="Detailed step instruction"
              value={step.text}
              onChange={(e) =>
                setH({ steps: h.steps.map((s, i) => (i === idx ? { ...s, text: e.target.value } : s)) })
              }
              className={INPUT_CLASS}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setH({ steps: [...h.steps, { id: Date.now().toString(), name: '', text: '', url: '' }] })
          }
          className="w-full py-1.5 border border-dashed border-border hover:border-blue-400 text-text-muted hover:text-blue-600 dark:hover:text-blue-400 text-xs font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Step
        </button>
      </div>
    </div>
  );
};
