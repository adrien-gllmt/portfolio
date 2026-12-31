// The settings of Umami's own script, which follows this one in the page
window.umamiConfig = {
  hostUrl: '/stats',
  // The filters and the picture viewer change the end of the address: still the same page
  excludeSearch: true,
  excludeHash: true,
  doNotTrack: true,
  performance: true,
  errors: true,
  // The site a visitor comes from, not the page
  beforeSend: (_type, sent) => ({ ...sent, referrer: sent.referrer?.replace(/^(https?:\/\/[^/]+).*/, '$1') }),
};
