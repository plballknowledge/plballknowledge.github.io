// The address put in everything people share. Always written out in full, never taken from the page they happen to be on, which
// may have been opened as http, with www or with extra words on the end.
export const SITE = 'https://ball-knowledge.pl';
const local = place => ['localhost', '127.0.0.1'].includes(place.hostname);
// What Copy result ends with. Nothing while the site is being worked on.
export const siteLink = (place = location) => local(place) ? '' : SITE;
// An invite to a friends' table.
export const tableLink = (code, place = location, extra = '') => `${local(place) ? place.origin + place.pathname + extra : SITE + '/'}#join=${code}`;
