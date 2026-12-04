import { sql } from 'drizzle-orm';
import {
  foreignKey,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type { PgTableExtraConfigValue } from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true });
export const progressStatus = pgEnum('progress_status', [
  'locked',
  'available',
  'in_progress',
  'completed',
  'mastered',
]);
export const medalTier = pgEnum('medal_tier', ['bronze', 'silver', 'gold']);
export const museumVisibility = pgEnum('museum_visibility', [
  'private',
  'public',
]);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  createdAt: instant('created_at').defaultNow().notNull(),
});

const owner = () =>
  uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

export const progress = pgTable(
  'progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: owner(),
    nodeId: text('node_id').notNull(),
    status: progressStatus('status').notNull(),
    startedAt: instant('started_at'),
    completedAt: instant('completed_at'),
  },
  (table) => [
    unique('progress_user_node_unique').on(table.userId, table.nodeId),
  ],
);

export const medals = pgTable(
  'medals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: owner(),
    experimentId: text('experiment_id').notNull(),
    tier: medalTier('tier').notNull(),
    awardedAt: instant('awarded_at').defaultNow().notNull(),
  },
  (table) => [
    unique('medals_user_experiment_tier_unique').on(
      table.userId,
      table.experimentId,
      table.tier,
    ),
  ],
);

export const rewardEvents = pgTable(
  'reward_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: owner(),
    rewardKey: text('reward_key').notNull(),
    xpDelta: integer('xp_delta').notNull(),
    sourceId: text('source_id').notNull(),
    createdAt: instant('created_at').defaultNow().notNull(),
  },
  (table) => [
    unique('reward_events_user_key_unique').on(table.userId, table.rewardKey),
  ],
);

export const researchNotes = pgTable('research_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: owner(),
  experimentId: text('experiment_id'),
  title: text('title').notNull(),
  bodyMd: text('body_md').notNull(),
  updatedAt: instant('updated_at').defaultNow().notNull(),
});

export const museumItems = pgTable(
  'museum_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: owner(),
    experimentId: text('experiment_id'),
    title: text('title').notNull(),
    description: text('description').default('').notNull(),
    createdAt: instant('created_at').defaultNow().notNull(),
    visibility: museumVisibility('visibility').default('private').notNull(),
    tags: text('tags')
      .array()
      .default(sql`ARRAY[]::text[]`)
      .notNull(),
    publishedVersionId: uuid('published_version_id'),
  },
  (table): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'museum_items_own_published_version_fk',
      columns: [table.id, table.publishedVersionId],
      foreignColumns: [museumVersions.itemId, museumVersions.id],
    }),
  ],
);

export const museumVersions = pgTable(
  'museum_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    itemId: uuid('item_id')
      .notNull()
      .references(() => museumItems.id, { onDelete: 'cascade' }),
    sequence: integer('sequence').default(1).notNull(),
    createdAt: instant('created_at').defaultNow().notNull(),
    previewAsset: text('preview_asset'),
    artifactRef: text('artifact_ref'),
    metadataJson: jsonb('metadata_json')
      .$type<Record<string, unknown>>()
      .notNull(),
  },
  (table) => [
    unique('museum_versions_sequence_unique').on(table.itemId, table.sequence),
    unique('museum_versions_item_id_unique').on(table.itemId, table.id),
  ],
);

export const museumShares = pgTable(
  'museum_shares',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    itemId: uuid('item_id').notNull(),
    versionId: uuid('version_id').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: instant('created_at').defaultNow().notNull(),
    expiresAt: instant('expires_at').notNull(),
    revokedAt: instant('revoked_at'),
  },
  (table) => [
    foreignKey({
      name: 'museum_shares_own_version_fk',
      columns: [table.itemId, table.versionId],
      foreignColumns: [museumVersions.itemId, museumVersions.id],
    }).onDelete('cascade'),
  ],
);

export const credentials = pgTable('credentials', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  passwordHash: text('password_hash').notNull(),
});

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: owner(),
  expiresAt: instant('expires_at').notNull(),
});

export const githubConnections = pgTable('github_connections', {
  userId: owner().primaryKey(),
  githubUserId: text('github_user_id').notNull(),
  login: text('login').notNull(),
});

export const githubAuthorizations = pgTable('github_authorizations', {
  userId: owner().primaryKey(),
  sessionHash: text('session_hash')
    .notNull()
    .references(() => sessions.tokenHash, { onDelete: 'cascade' }),
  stateHash: text('state_hash').notNull(),
  verifier: text('verifier').notNull(),
  expiresAt: instant('expires_at').notNull(),
});

export const commitProofState = pgEnum('commit_proof_state', [
  'confirmed',
  'missing',
]);

export const commitProofs = pgTable(
  'commit_proofs',
  {
    userId: owner(),
    nodeId: text('node_id').notNull(),
    sha: text('sha').notNull(),
    projectPath: text('project_path'),
    githubState: commitProofState('github_state')
      .default('confirmed')
      .notNull(),
  },
  (table) => [
    unique('commit_proofs_user_node_unique').on(table.userId, table.nodeId),
  ],
);
