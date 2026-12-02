// src/pages/profile/profile-page.ts
import { onAuthStateChanged, type User } from 'firebase/auth';
import { toUsersRecordMapper } from '../../api/users-adapter';
import { getFirebaseAuth, FIREBASE_ENDPOINT_QUERY } from '../../services/firebase';
import { codesService } from '../../services/codes';
import { AuthMode } from '../../types/auth';
import { DialogParameter, Route, type PageView } from '../../types/routes';
import { createButton } from '../../components/ui/button/button';
import { createElement } from '../../utils/dom';
import { getRouteHref } from '../../utils/url';
import { type UsersRecord } from '../../types/users';
import { type RunQueryResponseItem } from '../../api/firestore-rest';
import { type CodesRecord } from '../../types/codes';
import { createTokensPanel } from './token-panel';
import './profile-page.css';

const USER_DB_NAME = 'users';

export interface ProfilePageOptions {
  readonly onOpenAuth?: (mode: AuthMode) => void;
}

export async function fetchPublicUserByUid(
  uid: string,
  idToken: string,
): Promise<Partial<UsersRecord> | null> {
  const url = FIREBASE_ENDPOINT_QUERY;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: USER_DB_NAME }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'uid' },
            op: 'EQUAL',
            value: { stringValue: uid },
          },
        },
        limit: 1,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const rows: RunQueryResponseItem[] = await response.json();
  return toUsersRecordMapper(rows as unknown as RunQueryResponseItem[]);
}

export interface ProfileSummaryItem {
  readonly label: string;
  readonly value: string;
}

export function buildProfileItems(user: UsersRecord): ProfileSummaryItem[] {
  const roleLabel = user.is_admin ? 'Admin' : user.is_contributor ? 'Contributor' : 'Player';

  return [
    { label: 'Username', value: `@${user.username}` },
    { label: 'Role', value: roleLabel },
    {
      label: 'Available Balance',
      value: `${user.currency} ${(user.balance_cents / 100).toFixed(2)}`,
    },
    { label: 'Bio', value: user.bio?.trim() || 'No bio added yet.' },
  ];
}

export function createProfilePanel(user: UsersRecord): HTMLElement {
  const displayName = user.full_name?.trim() || user.username;
  const items = buildProfileItems(user);

  const header = createElement('div', {
    className: 'profile-panel__header',
    children: [
      createElement('h2', {
        className: 'profile-panel__name',
        text: displayName,
      }),
    ],
  });

  const list = createElement('ul', {
    className: 'profile-items',
    children: items.map((entry) =>
      createElement('li', {
        className: 'profile-item',
        children: [
          createElement('span', {
            className: 'profile-item__label',
            text: entry.label,
          }),
          createElement('span', {
            className: 'profile-item__value',
            text: entry.value,
          }),
        ],
      }),
    ),
  });

  return createElement('section', {
    className: 'profile-panel',
    attributes: { 'aria-label': 'User profile data' },
    children: [header, list],
  });
}

export function renderProfilePage(options: ProfilePageOptions = {}): PageView {
  let isDestroyed = false;
  let authSeq = 0;

  const heading: HTMLHeadingElement = createElement('h1', {
    className: 'profile-page__title',
    text: 'Profile',
  });

  const statusText: HTMLParagraphElement = createElement('p', {
    className: 'profile-page__status',
    text: 'Checking session...',
  });

  const containerIntro: HTMLElement = createElement('section', {
    className: 'server container',
    children: [heading, statusText],
  });

  const loginButton = createButton({
    text: 'Log in',
    onClick: (): void => {
      if (options.onOpenAuth) {
        options.onOpenAuth(AuthMode.Login);
        return;
      }

      const url: URL = new URL(window.location.href);
      url.searchParams.set(DialogParameter.Auth, AuthMode.Login);
      window.history.pushState({}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
    },
  });

  const homeLink = createButton({
    text: 'Back to Home',
    variant: 'outline',
    href: getRouteHref(Route.Home),
  });

  const guestActions: HTMLElement = createElement('div', {
    className: 'profile-page__actions',
    children: [loginButton, homeLink],
  });

  const profileDetails: HTMLElement = createElement('div', {
    className: 'profile-page__details',
  });

  guestActions.hidden = true;
  profileDetails.hidden = true;

  const renderProfileSections = async (
    currentProfile: UsersRecord,
    uid: string,
    seq: number,
  ): Promise<void> => {
    const codes: readonly CodesRecord[] = await codesService.loadActiveUserCodes(uid);
    if (isDestroyed || seq !== authSeq) {
      return;
    }

    const tokensPanel = createTokensPanel({
      codes,
      actions: {
        onCopyCode: (record: Partial<CodesRecord>) => {
          console.log('Copied code:', record.code);
        },
        onLaunchGame: async (record: CodesRecord) => {
          await codesService.redeemCode(record, uid);
          await renderProfileSections(currentProfile, uid, authSeq);
        },
      },
    });

    profileDetails.replaceChildren(createProfilePanel(currentProfile), tokensPanel);
  };

  const auth = getFirebaseAuth();

  const unsubscribe = onAuthStateChanged(auth, (user: User | null): void => {
    const currentSeq = ++authSeq;

    if (isDestroyed) {
      return;
    }

    if (!user) {
      profileDetails.hidden = true;
      profileDetails.replaceChildren();
      statusText.textContent = 'You are not signed in. Log in to view your profile.';
      guestActions.hidden = false;
      return;
    }

    guestActions.hidden = true;
    profileDetails.hidden = true;
    statusText.textContent = `Signed in as ${user.email ?? user.uid}. Loading profile...`;

    void (async (): Promise<void> => {
      try {
        const token = await user.getIdToken();
        const profile = await fetchPublicUserByUid(user.uid, token);
        if (isDestroyed || currentSeq !== authSeq) {
          return;
        }
        if (!profile) {
          statusText.textContent = 'User was not found in Firestore.';
          return;
        }

        statusText.textContent = `Signed in as @${profile.username}`;
        await renderProfileSections(profile as UsersRecord, user.uid, currentSeq);
        if (isDestroyed || currentSeq !== authSeq) {
          return;
        }
        profileDetails.hidden = false;
      } catch (error: unknown) {
        if (isDestroyed || currentSeq !== authSeq) {
          return;
        }
        console.error('Failed to load profile from Firestore:', error);
        statusText.textContent = 'Failed to load profile data.';
      }
    })();
  });

  return {
    elements: [containerIntro, guestActions, profileDetails],
    destroy: (): void => {
      isDestroyed = true;
      unsubscribe();
    },
  };
}
