// src/pages/home/sections/developer-cta.ts
import { createButton } from '../../../components/ui/button/button';
import { createPicture } from '../../../components/ui/picture/picture';
import { DEVELOPER_CTA_CONTENT } from '../../../constants/developer-cta';
import { createElement } from '../../../utils/dom';
import './developer-cta.css';

const TITLE_ID = 'developer-cta-title';

export function createDeveloperCtaSection(): HTMLElement {
  const picture: HTMLPictureElement = createPicture(
    {
      alt: '',
      width: 320,
      height: 180,
      sources: [],
      fallback: '/assets/images/developer-cta.svg',
    },
    {
      className: 'developer-cta__picture',
      imageClassName: 'developer-cta__image',
      loading: 'lazy', // the block is far below the first screen
    },
  );

  const text: HTMLDivElement = createElement('div', {
    className: 'developer-cta__text',
    children: [
      createElement('h2', {
        className: 'developer-cta__title',
        text: DEVELOPER_CTA_CONTENT.title,
        attributes: { id: TITLE_ID },
      }),
      createElement('p', {
        className: 'developer-cta__description',
        text: DEVELOPER_CTA_CONTENT.description,
      }),
    ],
  });

  const link: HTMLAnchorElement = createButton({
    text: DEVELOPER_CTA_CONTENT.linkLabel,
    size: 'large',
    href: DEVELOPER_CTA_CONTENT.href,
    external: true,
  });

  return createElement('section', {
    className: 'section container',
    attributes: { 'aria-labelledby': TITLE_ID },
    children: [
      createElement('div', { className: 'developer-cta', children: [picture, text, link] }),
    ],
  });
}
