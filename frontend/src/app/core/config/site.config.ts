export interface NavLink {
  label: string;
  path: string;
  /** Section id on the target page, for in-page links. */
  fragment?: string;
  /** Match the route exactly when deciding the active state. */
  exact?: boolean;
}

export const SITE = {
  name: 'Premium Squares',
  /** The PS mark, used in the tab icon, navbar, footer and admin. */
  logo: 'images/logo.jpg',
  tagline: 'Premium Properties. Thoughtfully Presented.',
  description:
    'Premium Squares presents carefully selected properties with a calm, personal and transparent enquiry experience.'
} as const;

export const PRIMARY_NAV: readonly NavLink[] = [
  { label: 'Home', path: '/', exact: true },
  { label: 'Properties', path: '/properties' },
  { label: 'About', path: '/', fragment: 'about' },
  { label: 'Partners', path: '/', fragment: 'partners' },
  { label: 'Contact', path: '/contact' }
];

export const FOOTER_NAV: readonly NavLink[] = [
  { label: 'Properties', path: '/properties' },
  { label: 'About', path: '/', fragment: 'about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Privacy Policy', path: '/privacy' },
  { label: 'Terms', path: '/terms' }
];
