// src/constants/developer-cta.ts
interface DeveloperCtaContent {
  title: string;
  description: string;
  linkLabel: string;
  href: string;
}

export const DEVELOPER_CTA_CONTENT: DeveloperCtaContent = {
  title: 'Building a game? Join the conversation',
  description:
    'Have a question, an idea or a game you would like to see on Berlin Guardians? Read the FAQ, ask the team and join the discussions on GitHub.',
  linkLabel: 'Open discussions',
  href: 'https://github.com/htochko/berlin-guardians/discussions',
};
