import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const mediaPrefix = '/blog-media/';
const filenamePattern = /^[a-f0-9]{64}\.(jpg|png|gif|webp|avif)$/;
const maxImageBytes = 20_000_000;
const contentTypes = {
	jpg: 'image/jpeg',
	png: 'image/png',
	gif: 'image/gif',
	webp: 'image/webp',
	avif: 'image/avif',
};
const mediaFields = ['image_url', 'content_markdown', 'content_html'];
const providerUrls = /https:\/\/(?:growthscout\.io\/api\/media\/images\/|cdnimg\.co\/1e613088-9bca-4cd8-9876-6d7b7db9b748\/)[^\s"'<>()[\]]+/g;
const scoutImagePath = /^\/api\/media\/images\/([0-9A-HJKMNP-TV-Z]{26})(?:\.[a-z0-9]+)?$/i;

/**
 * Resolves the mounted db3 volume reserved for public article images.
 * @returns {string | undefined} The absolute storage root, when available.
 */
function mediaDirectory() {
	const disks = JSON.parse(process.env.DB3_STORAGE_DISKS || '{}');
	const root = disks['blog-media']?.root;
	return typeof root === 'string' && path.isAbsolute(root) ? root : undefined;
}

/**
 * Serves content-addressed raster files from the blog's dedicated storage volume.
 * @param {import('express').Express} app Express application.
 * @returns {void}
 */
export function installBlogMediaRoute(app) {
	app.get(`${mediaPrefix}:filename`, (req, res, next) => {
		const root = mediaDirectory();
		const filename = req.params.filename;
		if (!root || !filenamePattern.test(filename)) return res.sendStatus(404);
		return res.sendFile(filename, {
			root,
			etag: true,
			maxAge: '1y',
			immutable: true,
			headers: {
				'Content-Type': contentTypes[path.extname(filename).slice(1)],
				'X-Content-Type-Options': 'nosniff',
				'Content-Security-Policy': "default-src 'none'; sandbox",
			},
		}, (error) => {
			if (error?.status === 404) res.sendStatus(404);
			else if (error) next(error);
		});
	});
}

/**
 * Stores approved publishing-provider images before making an article visible.
 * @param {Record<string, unknown>} article Validated publishing webhook article.
 * @returns {Promise<Record<string, unknown>>} Article fields referencing local files.
 */
export async function archiveBlogMedia(article) {
	const root = mediaDirectory();
	if (!root) return article;

	const replacements = new Map();
	const files = new Map();
	const archived = { ...article };
	for (const field of mediaFields) {
		if (typeof article[field] !== 'string') continue;
		for (const [reference] of article[field].matchAll(providerUrls)) {
			const url = providerImageUrl(reference);
			if (!url || replacements.has(reference)) continue;
			const key = url.href;
			if (!files.has(key)) files.set(key, await archiveImage(root, url));
			replacements.set(reference, mediaPrefix + files.get(key));
		}
		archived[field] = article[field].replace(providerUrls, (reference) => replacements.get(reference) ?? reference);
	}
	return archived;
}

/**
 * Restricts outbound media requests to the publishing providers and their image paths.
 * @param {string} reference Absolute URL extracted from a publishing payload.
 * @returns {URL | undefined} Approved source URL.
 */
function providerImageUrl(reference) {
	const url = URL.parse(reference.replaceAll('&amp;', '&'));
	if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return;
	if (url.hostname === 'growthscout.io') {
		const image = scoutImagePath.exec(url.pathname);
		if (image) return new URL(`https://growthscout.io/api/media/images/${image[1].toUpperCase()}.webp`);
	}
	if (url.hostname === 'cdnimg.co' && url.pathname.startsWith('/1e613088-9bca-4cd8-9876-6d7b7db9b748/')) return url;
}

/**
 * Downloads a bounded raster image and atomically stores it under its content hash.
 * @param {string} root Managed volume mount path.
 * @param {URL} url Approved media source URL.
 * @returns {Promise<string>} Immutable public filename.
 */
async function archiveImage(root, url) {
	const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12_000) });
	const declaredType = response.headers.get('content-type')?.split(';')[0]?.trim();
	const extension = Object.keys(contentTypes).find((entry) => contentTypes[entry] === declaredType);
	if (!response.ok || !extension || !response.body || Number(response.headers.get('content-length')) > maxImageBytes) {
		await response.body?.cancel();
		throw new Error(`Blog image could not be archived from ${url.hostname}`);
	}

	const chunks = [];
	let bytes = 0;
	for await (const chunk of response.body) {
		bytes += chunk.byteLength;
		if (bytes > maxImageBytes) throw new Error('Blog image exceeds the 20 MB size limit');
		chunks.push(chunk);
	}
	const image = Buffer.concat(chunks, bytes);
	if (!hasRasterSignature(image, extension)) throw new Error('Blog image bytes do not match its declared format');

	const filename = `${createHash('sha256').update(image).digest('hex')}.${extension}`;
	const directory = await fs.mkdtemp(path.join(root, '.incoming-'));
	try {
		const staged = path.join(directory, filename);
		await fs.writeFile(staged, image);
		await fs.rename(staged, path.join(root, filename));
	} finally {
		await fs.rm(directory, { recursive: true, force: true });
	}
	return filename;
}

/**
 * Checks raster format signatures before serving bytes on the public site origin.
 * @param {Buffer} image Downloaded image data.
 * @param {string} extension Filename extension matching the response media type.
 * @returns {boolean} Whether the bytes have the expected format signature.
 */
function hasRasterSignature(image, extension) {
	switch (extension) {
		case 'jpg': return image.length > 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
		case 'png': return image.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
		case 'gif': return /^(GIF87a|GIF89a)$/.test(image.subarray(0, 6).toString('ascii'));
		case 'webp': return image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP';
		case 'avif': return image.toString('ascii', 4, 8) === 'ftyp' && /^(avif|avis)$/.test(image.toString('ascii', 8, 12));
		default: return false;
	}
}
