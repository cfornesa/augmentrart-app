import { PostgresDownloadStore } from './db/downloadStore.js';
import { PostgresThumbnailStore } from './db/thumbnailStore.js';
import { createDatabasePool } from './db/pool.js';
import { createPostgresFeedStore } from './db/feedStore.js';
import { createPostgresReactionStore } from './db/reactionStore.js';
import { createPostgresPostStore } from './db/postStore.js';
import { createApp } from './app';
import { clerkClient, getAuth } from '@clerk/express';
import { createPostgresIdentityStore } from './db/identityStore.js';
import { createPostgresOwnerLookup } from './db/ownerLookup.js';
import { createPostgresWorkspaceStore } from './db/workspaceStore.js';
import { createPostgresStore } from './db/store.js';
import { createPostgresEditorStore } from './db/editorStore.js';
import { createPostgresPublishingStore } from './db/publishingStore.js';
import { createPostgresAdminStore } from './db/adminStore.js';
import { PostgresSkyThemeStore } from './db/skyThemeStore.js';
import { createPostgresDirectoryStore } from './db/directoryStore.js';
import { createPostgresFileStore } from './db/fileStore.js';
import { createFileStorage } from './storage/appStorage.js';
import { createAiGenerator } from './ai/generate.js';
import { createPostgresAiStore } from './db/aiStore.js';

const port = Number(process.env.PORT) || 3000;

const identityReaders = {
  readUserId: (request: unknown) => getAuth(request as import('express').Request).userId,
  async readClerkProfile(userId: string) {
    const user = await clerkClient.users.getUser(userId);
    return {
      fullName: [user.firstName, user.lastName].filter(Boolean).join(' ') || null,
      username: user.username,
      hasImage: user.hasImage,
      imageUrl: user.imageUrl || null,
    };
  },
};
const pool = createDatabasePool();
const ownerLookup = createPostgresOwnerLookup(pool);
const workspaceStore = createPostgresWorkspaceStore(pool);
const aiProvider = process.env.AI_PROVIDER || 'mistral';
const aiModel = process.env.AI_MODEL || 'mistral-medium-latest';
const aiStub = aiProvider === 'mistral' && Boolean(process.env.AI_STUB && !process.env.MISTRAL_API_KEY);
const aiConfigured = aiProvider === 'mistral' && Boolean(process.env.MISTRAL_API_KEY || process.env.AI_STUB) && !Boolean(process.env.MISTRAL_API_KEY && process.env.AI_STUB);

createApp(createPostgresStore(pool), {
  store: createPostgresIdentityStore(pool),
  readers: identityReaders,
  publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY,
  configured: Boolean(process.env.VITE_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY),
}, {
  store: workspaceStore,
  lookup: ownerLookup,
}, {
  store: createPostgresEditorStore(pool),
  lookup: ownerLookup,
}, {
  store: createPostgresPublishingStore(pool),
  lookup: ownerLookup,
}, {
  store: createPostgresAdminStore(pool),
  adminUserId: process.env.ADMIN_CLERK_USER_ID,
  sky: new PostgresSkyThemeStore(pool),
}, createPostgresDirectoryStore(pool), {
  store: createPostgresFileStore(pool),
  storage: createFileStorage(),
  lookup: ownerLookup,
}, {
  aiStore: createPostgresAiStore(pool),
  workspaceStore,
  generator: createAiGenerator(),
  provider: aiProvider,
  model: aiModel,
  configured: aiConfigured,
  stub: aiStub,
}, { store: createPostgresPostStore(pool), lookup: ownerLookup },
{ store: createPostgresReactionStore(pool), lookup: ownerLookup }, createPostgresFeedStore(pool), new PostgresThumbnailStore(pool), new PostgresDownloadStore(pool)).listen(port, () => {
  console.log(`AugmentrART listening on port ${port}`);
});
