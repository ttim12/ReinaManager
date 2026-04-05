import http from "@/api/http";

const SUMMARY_TRANSLATION_CACHE_PREFIX = "reina:summary-translation:";
const LIBRE_STYLE_TRANSLATION_ENDPOINTS = [
	{
		label: "simplytranslate-libre",
		url: "https://simplytranslate.org/api/translate?engine=libre",
	},
	{
		label: "libretranslate-com",
		url: "https://libretranslate.com/translate",
	},
	{
		label: "argosopentech",
		url: "https://translate.argosopentech.com/translate",
	},
	{
		label: "terraprint",
		url: "https://translate.terraprint.co/translate",
	},
];

interface LibreTranslateResponse {
	translatedText?: string;
}

interface MyMemoryResponse {
	responseData?: {
		translatedText?: string;
	};
}

interface VikiTranslationResponse {
	code?: number;
	message?: string;
	data?: {
		target?: {
			text?: string;
		};
	};
}

type GoogleTranslateResponse = Array<
	Array<[string, string, unknown?, unknown?]> | unknown
>;

function createHash(text: string): string {
	let hash = 0;
	for (let index = 0; index < text.length; index += 1) {
		hash = (hash << 5) - hash + text.charCodeAt(index);
		hash |= 0;
	}
	return `${hash}`;
}

function getCacheKey(text: string): string {
	return `${SUMMARY_TRANSLATION_CACHE_PREFIX}${createHash(text)}`;
}

export function containsChinese(text?: string | null): boolean {
	if (!text) {
		return false;
	}

	return /[\u3400-\u9fff]/.test(text);
}

export function shouldAttemptOnlineTranslation(text?: string | null): boolean {
	if (!text?.trim()) {
		return false;
	}

	const hasKana = /[\u3040-\u30ff]/.test(text);
	const hasLatin = /[A-Za-z]/.test(text);
	const hasHan = /[\u3400-\u9fff]/.test(text);

	if (hasKana || hasLatin) {
		return true;
	}

	if (!hasHan) {
		return false;
	}

	const hanChars = text.match(/[\u3400-\u9fff]/g) ?? [];
	const totalMeaningfulChars = text.replace(/\s+/g, "").length;
	if (totalMeaningfulChars === 0) {
		return false;
	}

	return hanChars.length / totalMeaningfulChars < 0.85;
}

export function getCachedSummaryTranslation(
	text?: string | null,
): string | null {
	if (!text) {
		return null;
	}

	try {
		return localStorage.getItem(getCacheKey(text));
	} catch {
		return null;
	}
}

function setCachedSummaryTranslation(source: string, translated: string): void {
	try {
		localStorage.setItem(getCacheKey(source), translated);
	} catch {
		// ignore cache write failures
	}
}

async function requestTranslation(
	endpoint: string,
	text: string,
): Promise<string | null> {
	if (endpoint.includes("simplytranslate.org/api/translate")) {
		const response = await http.get<{ translated_text?: string }>(endpoint, {
			params: {
				from: "auto",
				to: "zh-CN",
				text,
			},
			headers: {
				Accept: "application/json",
			},
		});

		return response.data?.translated_text?.trim() || null;
	}

	const response = await http.post<LibreTranslateResponse>(
		endpoint,
		{
			q: text,
			source: "auto",
			target: "zh",
			format: "text",
		},
		{
			headers: {
				Accept: "application/json",
			},
		},
	);

	return response.data?.translatedText?.trim() || null;
}

async function requestMyMemoryTranslation(
	text: string,
): Promise<string | null> {
	const response = await http.get<MyMemoryResponse>(
		"https://api.mymemory.translated.net/get",
		{
			params: {
				q: text,
				langpair: "auto|zh-CN",
			},
			headers: {
				Accept: "application/json",
			},
		},
	);

	return response.data?.responseData?.translatedText?.trim() || null;
}

async function requestGoogleTranslateFallback(
	text: string,
): Promise<string | null> {
	const response = await http.get<GoogleTranslateResponse>(
		"https://translate.googleapis.com/translate_a/single",
		{
			params: {
				client: "gtx",
				sl: "auto",
				tl: "zh-CN",
				dt: "t",
				q: text,
			},
			headers: {
				Accept: "application/json",
			},
		},
	);

	const translatedSegments = Array.isArray(response.data?.[0])
		? (response.data[0] as Array<[string, string, unknown?, unknown?]>)
				.map((segment) => segment?.[0] || "")
				.join("")
		: "";

	return translatedSegments.trim() || null;
}

async function requestVikiTranslation(text: string): Promise<string | null> {
	const query = new URLSearchParams({
		text,
		from: "auto",
		to: "zh-CHS",
		encoding: "text",
	});
	const response = await fetch(
		`https://60s.viki.moe/v2/fanyi?${query.toString()}`,
		{
			method: "GET",
			headers: {
				Accept: "text/plain, application/json",
			},
		},
	);

	if (!response.ok) {
		throw new Error(`viki translation failed: ${response.status}`);
	}

	const textResponse = (await response.text()).trim();
	if (!textResponse) {
		return null;
	}

	try {
		const parsed = JSON.parse(textResponse) as VikiTranslationResponse;
		return parsed.data?.target?.text?.trim() || null;
	} catch {
		return textResponse;
	}
}

export async function translateSummaryOnline(
	text?: string | null,
): Promise<string | null> {
	if (!text?.trim()) {
		return null;
	}

	if (!shouldAttemptOnlineTranslation(text)) {
		return text;
	}

	const cached = getCachedSummaryTranslation(text);
	if (cached) {
		return cached;
	}

	try {
		const translated = await requestVikiTranslation(text);
		if (translated && translated !== text) {
			setCachedSummaryTranslation(text, translated);
			return translated;
		}
	} catch {
		// continue to other fallbacks
	}

	for (const endpoint of LIBRE_STYLE_TRANSLATION_ENDPOINTS) {
		try {
			const translated = await requestTranslation(endpoint.url, text);
			if (translated && translated !== text) {
				setCachedSummaryTranslation(text, translated);
				return translated;
			}
		} catch {
			// try next endpoint
		}
	}

	try {
		const translated = await requestMyMemoryTranslation(text);
		if (translated && translated !== text) {
			setCachedSummaryTranslation(text, translated);
			return translated;
		}
	} catch {
		// ignore and fallback to null
	}

	try {
		const translated = await requestGoogleTranslateFallback(text);
		if (translated && translated !== text) {
			setCachedSummaryTranslation(text, translated);
			return translated;
		}
	} catch {
		// ignore and fallback to null
	}

	return null;
}

export async function debugTranslateSummaryOnline(
	text?: string | null,
): Promise<{ source: string; translated: string | null }> {
	if (!text?.trim()) {
		return { source: "empty", translated: null };
	}

	if (!shouldAttemptOnlineTranslation(text)) {
		return { source: "skip", translated: text };
	}

	const cached = getCachedSummaryTranslation(text);
	if (cached) {
		return { source: "cache", translated: cached };
	}

	try {
		const translated = await requestVikiTranslation(text);
		if (translated && translated !== text) {
			setCachedSummaryTranslation(text, translated);
			return { source: "viki-60s", translated };
		}
	} catch {
		// continue to fallback chain
	}

	for (const endpoint of LIBRE_STYLE_TRANSLATION_ENDPOINTS) {
		try {
			const translated = await requestTranslation(endpoint.url, text);
			if (translated && translated !== text) {
				setCachedSummaryTranslation(text, translated);
				return { source: endpoint.label, translated };
			}
		} catch {
			// try next endpoint
		}
	}

	try {
		const translated = await requestMyMemoryTranslation(text);
		if (translated && translated !== text) {
			setCachedSummaryTranslation(text, translated);
			return { source: "mymemory", translated };
		}
	} catch {
		// ignore and continue
	}

	try {
		const translated = await requestGoogleTranslateFallback(text);
		if (translated && translated !== text) {
			setCachedSummaryTranslation(text, translated);
			return { source: "google-public", translated };
		}
	} catch {
		// ignore and continue
	}

	return { source: "failed", translated: null };
}
