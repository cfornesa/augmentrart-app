import { useState } from 'react';

export default function ThumbnailTile({ url, className = '' }: { url?: string | null; className?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const classes = `thumbnail-tile ${className}`;
  return url && failedUrl !== url
    ? <img className={classes} src={url} alt="Current version thumbnail" loading="lazy" onError={() => setFailedUrl(url)} />
    : <span className={`${classes} thumbnail-tile--empty`} role="img" aria-label="No thumbnail">No picture yet</span>;
}
