import { createElement } from '../../../utils/dom';
import './button.css';

export type ButtonVariant = 'primary' | 'outline';
export type ButtonSize = 'large' | 'medium' | 'small' | 'icon';

export interface ButtonOptions {
  // for size 'icon' the text is visually hidden but still read by screen readers
  readonly text: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  // with href the result is a link styled as a button
  readonly href?: string;
  readonly type?: 'button' | 'submit';
  readonly icon?: Element;
  readonly disabled?: boolean;
  readonly onClick?: () => void;

  // link to another site: opens in a new tab and says so to screen readers
  readonly external?: boolean;
}

function getClassName(variant: ButtonVariant, size: ButtonSize): string {
  return `btn btn--${variant} btn--${size}`;
}

function createContent(options: ButtonOptions, size: ButtonSize): (Element | string)[] {
  const label: Element | string =
    size === 'icon'
      ? createElement('span', { className: 'visually-hidden', text: options.text })
      : options.text;

  const externalHint: Element[] =
    options.external === true
      ? [createElement('span', { className: 'visually-hidden', text: ' (opens in a new tab)' })]
      : [];

  return options.icon ? [options.icon, label, ...externalHint] : [label, ...externalHint];
}

export function createButton(options: ButtonOptions & { readonly href: string }): HTMLAnchorElement;
export function createButton(
  options: ButtonOptions & { readonly href?: undefined },
): HTMLButtonElement;
export function createButton(options: ButtonOptions): HTMLButtonElement | HTMLAnchorElement {
  const variant: ButtonVariant = options.variant ?? 'primary';
  const size: ButtonSize = options.size ?? 'medium';
  const className: string = getClassName(variant, size);
  const children: (Element | string)[] = createContent(options, size);

  if (options.href !== undefined) {
    return createElement('a', {
      className,
      attributes: {
        href: options.href,
        ...(options.external === true && { target: '_blank', rel: 'noopener noreferrer' }),
      },
      children,
    });
  }

  const button: HTMLButtonElement = createElement('button', {
    className,
    attributes: { type: options.type ?? 'button' },
    children,
  });

  if (options.onClick !== undefined) {
    button.addEventListener('click', options.onClick);
  }

  if (options.disabled === true) {
    button.disabled = true;
  }

  return button;
}
