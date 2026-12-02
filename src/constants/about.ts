import type { UsersRecord } from '../types/users';
interface AboutContent {
  title: string;
  teamBlockTitle: string;
  description: string;
}

export const ABOUT_CONTENT: AboutContent = {
  title: 'About Berlin Guardians',
  teamBlockTitle: 'Our Team',
  description:
    'Berlin Guardians is a shop of play sessions for browser mini-games. Pick a game, buy a session with coins and get a link to play. The games come from our RS School projects, plus a few imaginary ones to show the idea.',
};

export const FALLBACK_CONTRIBUTORS: readonly Partial<UsersRecord>[] = [
  {
    username: `YaroslavaGD`,
    logo_img: `frontront-end-contributor.png`,
    full_name: `Yaroslava`,
    bio: `Frontend | Game Developer`,
    contributions: 'Catalog, Game details, Games data, UI kit',
    linkedin_link: `https://www.linkedin.com/in/yaroslava-hryzadubova-7725a4147/`,
    github_link: `https://github.com/yaroslavagd`,
    discord_link: `https://discord.com/channels/@me/1570529260131721286`,
  },
  {
    username: `htochko`,
    logo_img: `full-stack-contributor.png`,
    full_name: `Helen`,
    bio: `Fullstack Developer`,
    contributions: 'SPA router, Firebase, Auth & profile, Cart',
    linkedin_link: `https://www.linkedin.com/in/htochko-webdev/`,
    github_link: `https://github.com/htochko`,
    discord_link: `https://discord.com/users/1052706421684322356`,
  },
];
