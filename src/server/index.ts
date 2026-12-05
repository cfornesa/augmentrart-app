import { createApp } from './app';
import { createPostgresStore } from './db/store.js';

const port = Number(process.env.PORT) || 3000;

createApp(createPostgresStore()).listen(port, () => {
  console.log(`AugmentrART listening on port ${port}`);
});
