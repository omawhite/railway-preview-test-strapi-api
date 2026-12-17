import type { Core } from '@strapi/strapi';

const PUBLIC_ACTIONS = ['api::article.article.find', 'api::article.article.findOne'];

const SAMPLE_ARTICLES = [
  {
    title: 'Hello from Strapi',
    slug: 'hello-from-strapi',
    summary: 'This article was seeded by the Strapi bootstrap function.',
    body: 'If you can read this in the Next.js UI, the two services are talking to each other.',
  },
  {
    title: 'Testing PR environments',
    slug: 'testing-pr-environments',
    summary: 'When an environment starts with an empty database, it gets its own seeded copy of this.',
    body: 'Edit or add articles in the admin panel to see which environment the UI is pointed at.',
  },
];

/** Let unauthenticated requests read articles, so the UI needs no API token. */
async function grantPublicReadAccess(strapi: Core.Strapi) {
  const publicRole = await strapi
    .db.query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!publicRole) return;

  for (const action of PUBLIC_ACTIONS) {
    const existing = await strapi
      .db.query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: publicRole.id } });
    if (!existing) {
      await strapi
        .db.query('plugin::users-permissions.permission')
        .create({ data: { action, role: publicRole.id } });
      strapi.log.info(`Granted public permission: ${action}`);
    }
  }
}

/** Seed a couple of articles the first time the app starts against an empty database. */
async function seedArticles(strapi: Core.Strapi) {
  if (process.env.SEED_SAMPLE_DATA === 'false') return;
  const count = await strapi.documents('api::article.article').count({});
  if (count > 0) return;
  for (const data of SAMPLE_ARTICLES) {
    await strapi.documents('api::article.article').create({ data });
  }
  strapi.log.info(`Seeded ${SAMPLE_ARTICLES.length} sample articles`);
}

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicReadAccess(strapi);
    await seedArticles(strapi);
  },
};
