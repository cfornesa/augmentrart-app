import { createApp } from './app';
import { clerkClient, getAuth } from '@clerk/express';
import { createPostgresIdentityStore } from './db/identityStore.js';
import { createPostgresOwnerLookup } from './db/ownerLookup.js';
import { createPostgresWorkspaceStore } from './db/workspaceStore.js';
import { createPostgresStore } from './db/store.js';
import { createPostgresEditorStore } from './db/editorStore.js';
import { createPostgresPublishingStore } from './db/publishingStore.js';
import { createPostgresAdminStore } from './db/adminStore.js';
import { createPostgresDirectoryStore } from './db/directoryStore.js';
import { createPostgresFileStore } from './db/fileStore.js';
import { createFileStorage } from './storage/appStorage.js';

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
const ownerLookup = createPostgresOwnerLookup();

createApp(createPostgresStore(), {
  store: createPostgresIdentityStore(),
  readers: identityReaders,
  publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY,
  configured: Boolean(process.env.VITE_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY),
}, {
  store: createPostgresWorkspaceStore(),
  lookup: ownerLookup,
}, {
  store: createPostgresEditorStore(),
  lookup: ownerLookup,
}, {
  store: createPostgresPublishingStore(),
  lookup: ownerLookup,
}, {
  store: createPostgresAdminStore(),
  adminUserId: process.env.ADMIN_CLERK_USER_ID,
}, createPostgresDirectoryStore(), {
  store: createPostgresFileStore(),
  storage: createFileStorage(),
  lookup: ownerLookup,
}).listen(port, () => {
  console.log(`AugmentrART listening on port ${port}`);
});
