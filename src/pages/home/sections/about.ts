// src/pages/home/sections/about.s
import { createSectionHeader } from '../../../components/ui/section-header/section-header';
import { createElement } from '../../../utils/dom';
import { createContributorsList } from './../../../components/contributors/contributors';
import { ABOUT_CONTENT } from '../../../constants/about';
import { fetchContributors } from '../../../api/contributors-api';
import { FALLBACK_CONTRIBUTORS } from '../../../constants/about';
import './about.css';

export function createAboutSection(): HTMLElement {
  const introBlock = createElement('div', {
    className: 'about-section__intro',
    children: [
      createSectionHeader({
        id: 'about-title',
        title: 'About Berlin Guardians',
      }),
      createElement('p', {
        className: 'about-section__description',
        text: ABOUT_CONTENT.description,
      }),
    ],
  });

  let list: HTMLElement = createContributorsList(FALLBACK_CONTRIBUTORS);

  const teamBlock = createElement('div', {
    className: 'about-section__team',
    children: [
      createElement('h3', {
        className: 'about-section__team-title',
        text: ABOUT_CONTENT.teamBlockTitle,
      }),
      list,
    ],
  });

  fetchContributors()
    .then((contributors) => {
      if (contributors.length === 0) {
        return;
      }
      const next: HTMLElement = createContributorsList(contributors);
      list.replaceWith(next);
      list = next;
    })
    .catch((error: unknown): void => {
      console.error('Failed to load contributors:', error);
    });

  const container = createElement('div', {
    className: 'about-section__container',
    children: [introBlock, teamBlock],
  });

  return createElement('section', {
    className: 'section container about-section',
    attributes: { 'aria-labelledby': 'about-title' },
    children: [container],
  });
}
