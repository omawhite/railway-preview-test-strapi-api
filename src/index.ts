import type { Core } from '@strapi/strapi';

// Tags need public read access too: Strapi strips populated relations the caller can't read.
const PUBLIC_ACTIONS = [
  'api::article.article.find',
  'api::article.article.findOne',
  'api::tag.tag.find',
  'api::tag.tag.findOne',
];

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

const SAMPLE_TAGS = [
  { name: 'Strapi', slug: 'strapi' },
  { name: 'Railway', slug: 'railway' },
  { name: 'Getting started', slug: 'getting-started' },
];

/** Which sample tags (by slug) go on which sample article (by slug). */
const SAMPLE_ARTICLE_TAGS: Record<string, string[]> = {
  'hello-from-strapi': ['strapi', 'getting-started'],
  'testing-pr-environments': ['railway', 'strapi'],
};

/** Let unauthenticated requests read articles and tags, so the UI needs no API token. */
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

/**
 * Seed sample tags the first time the app starts with an empty tags table, and attach them
 * to any sample articles that exist. This runs separately from `seedArticles` so a database
 * that already has articles (seeded before tags existed) still gets tagged.
 */
async function seedTags(strapi: Core.Strapi) {
  if (process.env.SEED_SAMPLE_DATA === 'false') return;
  const count = await strapi.documents('api::tag.tag').count({});
  if (count > 0) return;

  const tagIdsBySlug = new Map<string, string>();
  for (const data of SAMPLE_TAGS) {
    const tag = await strapi.documents('api::tag.tag').create({ data });
    tagIdsBySlug.set(data.slug, tag.documentId);
  }
  strapi.log.info(`Seeded ${SAMPLE_TAGS.length} sample tags`);

  for (const [articleSlug, tagSlugs] of Object.entries(SAMPLE_ARTICLE_TAGS)) {
    const article = await strapi
      .documents('api::article.article')
      .findFirst({ filters: { slug: articleSlug } });
    if (!article) continue;
    await strapi.documents('api::article.article').update({
      documentId: article.documentId,
      data: { tags: tagSlugs.map((slug) => tagIdsBySlug.get(slug)!) },
    });
  }
}

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicReadAccess(strapi);
    await seedArticles(strapi);
    await seedTags(strapi);
  },
};
