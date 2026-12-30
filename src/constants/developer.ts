/** The developer's business card. Kept inside the app so it opens without internet. */
export const DEVELOPER = {
  name: 'Code Believer',
  tagline: 'Human craftsmanship. Thoughtful engineering.',
  about:
    'A software studio in Patna and Kanpur. We build custom software, web and mobile apps, and products of our own.',
  place: 'Patna, Bihar and Kanpur, Uttar Pradesh, India',
  phone: '+919113454524',
  phoneLabel: '+91 9113454524',
  email: 'support@codebeliever.com',
  website: 'https://codebeliever.com/',
  websiteLabel: 'codebeliever.com',
  whatsapp: 'https://wa.me/919113454524',
  instagram: 'https://www.instagram.com/code.believer/',
  cardUrl: 'https://businesscard.codebeliever.com/codebeliever',
  products: [
    { name: 'EduBeliever', line: 'Your entire school. One simple system.' },
    { name: 'Wire', line: 'A shared API workspace for frontend and backend teams.' },
    { name: 'ClickMind', line: 'See how your website performs in search and AI answers.' },
  ],
};

/** Scanning this saves the contact directly, so neither phone needs internet. */
export const DEVELOPER_VCARD = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  `N:${DEVELOPER.name};;;;`,
  `FN:${DEVELOPER.name}`,
  `ORG:${DEVELOPER.name}`,
  `TEL;TYPE=WORK:${DEVELOPER.phone}`,
  `EMAIL:${DEVELOPER.email}`,
  `URL:${DEVELOPER.website}`,
  'END:VCARD',
].join('\r\n');
