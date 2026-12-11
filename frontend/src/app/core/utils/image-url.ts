const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!.*\b[fqw]_)(.+)$/;

/**
 * Returns an address for the image at roughly the requested width.
 *
 * Cloudinary images are resized and converted to a modern format on
 * delivery, so a phone never downloads a full-size photo. Any other
 * address is returned unchanged.
 */
export function sizedImageUrl(url: string, width: number): string {
  if (!url) return '';
  const match = CLOUDINARY_UPLOAD.exec(url);
  if (!match) return url;
  return match[1] + 'f_auto,q_auto,c_limit,w_' + Math.round(width) + '/' + match[2];
}
