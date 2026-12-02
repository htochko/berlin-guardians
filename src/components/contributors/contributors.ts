// src/components/contributors.ts
import type { UsersRecord } from '../../types/users';
import { createElement } from '../../utils/dom';
import { withBase } from '../../utils/url';
import { createBadge } from '../ui/badge/badge';
import { SOCIAL_ICON_SRCS, FALLBACK_AVATAR_SRC } from '../ui/icon/icon';

export interface SocialIconSources {
  readonly linkedin: string;
  readonly github: string;
  readonly discord: string;
}

interface SocialItem {
  readonly label: string;
  readonly url: string;
  readonly iconSrc: string;
}

function buildSocialItems(user: Partial<UsersRecord>, icons: SocialIconSources): SocialItem[] {
  const candidates: Array<{ label: string; url?: string | null; iconSrc: string }> = [
    { label: 'LinkedIn', url: user.linkedin_link, iconSrc: icons.linkedin },
    { label: 'GitHub', url: user.github_link, iconSrc: icons.github },
    { label: 'Discord', url: user.discord_link, iconSrc: icons.discord },
  ];

  return candidates.filter((item): item is SocialItem => Boolean(item.url && item.url.trim()));
}

function createSocialLink(social: SocialItem, displayName: string): HTMLLIElement {
  // the icon is a mask: it takes the link color, so it can turn --primary on hover
  const icon = createElement('span', {
    className: 'contributor-card__social-icon',
    attributes: { 'aria-hidden': 'true', style: `--icon: url("${social.iconSrc}")` },
  });

  const anchor = createElement('a', {
    className: 'contributor-card__social-link',
    attributes: {
      href: social.url,
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': `${displayName} on ${social.label} (opens in a new tab)`,
    },
    children: [icon],
  });

  return createElement('li', {
    children: [anchor],
  });
}
export function parseContributions(value?: string | null): string[] {
  return (value ?? '')
    .split(',')
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item !== '');
}

function createContributions(displayName: string, items: readonly string[]): HTMLUListElement {
  return createElement('ul', {
    className: 'contributor-card__contributions',
    attributes: { role: 'list', 'aria-label': `${displayName}'s contributions` },
    children: items.map((item: string): HTMLLIElement =>
      createElement('li', { children: [createBadge(item, 'meta')] }),
    ),
  });
}

export function createContributorCard(user: Partial<UsersRecord>): HTMLLIElement {
  const displayName = user.full_name?.trim() || user.username || 'Anonymous Contributor';
  const socials = buildSocialItems(user, SOCIAL_ICON_SRCS);
  const contributions: string[] = parseContributions(user.contributions);

  const avatar = createElement('img', {
    className: 'contributor-card__avatar',
    attributes: {
      src: user.logo_img?.trim()
        ? withBase(`assets/images/contributors/${user.logo_img}`)
        : FALLBACK_AVATAR_SRC,
      alt: '',
    },
  });

  const bodyChildren: Array<HTMLElement> = [
    createElement('h4', {
      className: 'contributor-card__name',
      text: displayName,
    }),
  ];

  if (user.bio?.trim()) {
    bodyChildren.push(
      createElement('p', {
        className: 'contributor-card__bio',
        text: user.bio.trim(),
      }),
    );
  }

  if (contributions.length > 0) {
    bodyChildren.push(createContributions(displayName, contributions));
  }

  if (socials.length > 0) {
    bodyChildren.push(
      createElement('ul', {
        className: 'contributor-card__socials',
        attributes: { role: 'list', 'aria-label': `${displayName} social links` },
        children: socials.map((social: SocialItem): HTMLLIElement =>
          createSocialLink(social, displayName),
        ),
      }),
    );
  }

  const body = createElement('div', {
    className: 'contributor-card__body',
    children: bodyChildren,
  });

  return createElement('li', {
    className: 'contributor-card',
    children: [avatar, body],
  });
}

export function createContributorsList(
  contributors: readonly Partial<UsersRecord>[],
): HTMLUListElement {
  return createElement('ul', {
    className: 'contributors-list',
    children: contributors.map((user) => createContributorCard(user)),
  });
}
