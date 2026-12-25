import type { Pool } from 'pg';
import type { SkyTheme } from '../../core/skyTheme.js';

export type SkyThemeStore = {
  // The stored value as it is, or undefined when no row stands.
  read(): Promise<unknown>;
  write(theme: SkyTheme): Promise<void>;
  reset(): Promise<void>;
};

export class PostgresSkyThemeStore implements SkyThemeStore {
  constructor(private readonly pool: Pool) {}

  async read(): Promise<unknown> {
    const result = await this.pool.query('SELECT theme FROM platform_sky_theme WHERE id = 1');
    return result.rows[0]?.theme;
  }

  async write(theme: SkyTheme): Promise<void> {
    await this.pool.query(`INSERT INTO platform_sky_theme (id, theme) VALUES (1, $1::jsonb)
      ON CONFLICT (id) DO UPDATE SET theme = EXCLUDED.theme`, [JSON.stringify(theme)]);
  }

  async reset(): Promise<void> {
    await this.pool.query('DELETE FROM platform_sky_theme WHERE id = 1');
  }
}
