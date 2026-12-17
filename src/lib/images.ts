// Cloudinary can resize and re-encode images on the fly from URL parameters.
// Uploaded images are full-size PNGs (~350 KB); asking for the displayed width
// in WebP/AVIF (f_auto) at automatic quality (q_auto) is often 10-20x smaller.

const UPLOAD_SEGMENT = "/image/upload/";

const isCloudinary = (url: string) => url.includes("res.cloudinary.com") && url.includes(UPLOAD_SEGMENT);

/** `url` resized to at most `width` px wide, in the best format the browser supports. Non-Cloudinary URLs are returned unchanged. */
export const optimizedImageUrl = (url: string, width: number): string => {
  if (!isCloudinary(url)) return url;

  const index = url.indexOf(UPLOAD_SEGMENT) + UPLOAD_SEGMENT.length;
  const rest = url.slice(index);

  // Already has transformations (e.g. "w_400,c_fill/..."): leave it alone.
  if (/^[a-z]{1,3}_[^/]+\//.test(rest)) return url;

  return `${url.slice(0, index)}f_auto,q_auto,c_limit,w_${width}/${rest}`;
};

/** A srcset for responsive images, or undefined for non-Cloudinary URLs. */
export const optimizedImageSrcSet = (url: string, widths: number[]): string | undefined => {
  if (optimizedImageUrl(url, widths[0]) === url) return undefined;
  return widths.map((width) => `${optimizedImageUrl(url, width)} ${width}w`).join(", ");
};
