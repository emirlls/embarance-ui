/** The welcome page's sections, in page order; each id is both the anchor and its navigation label key. */
export const welcomeSections = ['journey', 'screens', 'trust', 'guide'] as const;

/** What happens to every claim file, in order. */
export const journeySteps = ['open', 'upload', 'read', 'flag', 'decide'] as const;

/** Screens shown in the showcase; each has a light and a dark screenshot under /public/welcome. */
export const showcaseScreens = ['review', 'analysis', 'dashboard', 'queue'] as const;
export type ShowcaseScreen = (typeof showcaseScreens)[number];
export const screenshotOf = (screen: ShowcaseScreen, dark: boolean) => `/welcome/${screen}-${dark ? 'dark' : 'light'}.jpg`;

/** What a reader can rely on. Not a sequence, so not numbered. */
export const trustPoints = ['local', 'masked', 'human', 'audit'] as const;

/** The quick guide, in the order a new organization does it. */
export const guideSteps = ['signUp', 'team', 'requirements', 'claim', 'review', 'close'] as const;
