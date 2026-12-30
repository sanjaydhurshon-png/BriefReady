export interface SampleRequest {
  id: string;
  label: string;
  description: string;
  suggestedTitle: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'vague-website',
    label: 'Vague website request',
    description: 'Short message with unclear adjectives and no scope or dates.',
    suggestedTitle: 'Website inquiry',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'detailed-request',
    label: 'Detailed request',
    description: 'Explicit page count, features, exclusions, ownership, and dates.',
    suggestedTitle: 'Northwind Studio site',
    text: `Hi team,

We need a 5-page marketing website: Home, Services, About, Case Studies, and Contact.

Required features:
- Contact form with email notifications
- Downloadable PDF brochure on the Services page
- Mobile-responsive layout

Exclusions:
No login required and no online payments.

Content and timeline:
We will supply all copy, brand guidelines, and photography by October 10.
Target launch date is November 15.

Acceptance criteria:
The site is ready for approval once tested on mobile and desktop with zero broken links.

Thanks,
Maya`,
  },
  {
    id: 'conflicting-deadlines',
    label: 'Conflicting deadlines',
    description: 'Two incompatible dates plus an exclusion and vague visual terms.',
    suggestedTitle: 'Trade show microsite',
    text: `Quick note before the call — we need a sleek landing page with a signup form for our upcoming trade show.

Can we launch by Friday, June 12 so the sales team can review it?

No blog needed, and keep it simple for visitors.

Actually, we need everything live before June 5 because the printed QR flyers go out that morning. Let me know how fast we can move.`,
  },
];
