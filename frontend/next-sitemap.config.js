/** @type {import('next-sitemap').IConfig} */
const config = {
  siteUrl: 'https://cardaroo.shop',
  generateRobotsTxt: true,
  outDir: 'out',
  exclude: ['/ecards/*', '/success', '/cancel'],
};

module.exports = config;
