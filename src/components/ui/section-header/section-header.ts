import { createElement } from '../../../utils/dom';
import './section-header.css';

export interface SectionHeaderOptions {
  readonly id: string;
  readonly title: string;
  readonly link?: {
    readonly text: string;
    readonly href: string;
  };
}

export function createSectionHeader(options: SectionHeaderOptions): HTMLElement {
  const children: HTMLElement[] = [
    createElement('h2', {
      className: 'section__title',
      text: options.title,
      attributes: { id: options.id },
    }),
  ];

  if (options.link !== undefined) {
    children.push(
      createElement('a', {
        className: 'text-link section-header__link',
        text: options.link.text,
        attributes: { href: options.link.href },
      }),
    );
  }

  return createElement('header', {
    className: 'section-header',
    children,
  });
}
