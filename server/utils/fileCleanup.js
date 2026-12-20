const fs = require('node:fs/promises');
const path = require('node:path');
const Listing = require('../models/Listing');

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

const UPLOADS_DIR = IS_VERCEL
  ? path.resolve('/tmp', 'uploads')
  : path.resolve(__dirname, '..', 'uploads');

async function deleteUnreferencedUploads(imageUrls = [], excludeListingIds = []) {
  if (!Array.isArray(imageUrls) || imageUrls.length === 0) return;

  const localPaths = imageUrls
    .filter((url) => typeof url === 'string' && url.startsWith('/uploads/'))
    .map((url) => url.trim());

  if (localPaths.length === 0) return;

  const excluded = Array.isArray(excludeListingIds)
    ? excludeListingIds
    : [excludeListingIds].filter(Boolean);

  for (const relUrl of localPaths) {
    const fileName = path.basename(relUrl);
    if (!fileName || fileName === '.gitkeep') continue;

    const stillUsed = await Listing.exists({
      _id: { $nin: excluded },
      images: relUrl
    });
    if (stillUsed) continue;

    const diskPath = path.resolve(UPLOADS_DIR, fileName);
    if (!diskPath.startsWith(UPLOADS_DIR + path.sep)) continue;

    try {
      await fs.unlink(diskPath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.warn(`Could not delete upload ${fileName}:`, err.message);
      }
    }
  }
}

module.exports = {
  IS_VERCEL,
  UPLOADS_DIR,
  deleteUnreferencedUploads
};
