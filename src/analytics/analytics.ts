import { hentVeilederOgEnheter } from '../api/modiacontextholder';

const timeoutMs = 5000;
const waitForUmamiToAppearOnWindow = new Promise<void>((resolve, reject) => {
	if (window.umami) return resolve();

	let interval: ReturnType<typeof setInterval> | undefined;
	let timeout: ReturnType<typeof setTimeout> | undefined;

	timeout = setTimeout(() => {
		clearInterval(interval);
		clearTimeout(timeout);
		reject(new Error(`Fant ikke Umami på window innen ${timeoutMs} ms`));
	}, timeoutMs);
	interval = setInterval(() => {
		if (window.umami) {
			clearInterval(interval);
			clearTimeout(timeout);
			resolve();
		}
	});
});

declare global {
	interface Window {
		umami: {
			track: (eventName: string, data: Record<string, any>) => Promise<void>;
		} | null;
	}
}

let track: (eventName: string, eventData: Record<string, any>) => void | undefined;

async function hentVeilederHash(): Promise<string | undefined> {
	try {
		const { ident } = await hentVeilederOgEnheter();
		const input = new TextEncoder().encode(`veilarbpersonflatefs:${ident}`);
		const hash = await crypto.subtle.digest('SHA-256', input);
		return Array.from(new Uint8Array(hash), b => ('0' + b.toString(16)).slice(-2)).join('');
	} catch {
		return undefined;
	}
}

async function loggSkjermstorrelse() {
	logAnalyticsEvent('skjermstorrelse', {
		veilederHash: await hentVeilederHash(),
		skjermbredde: window.screen.width,
		skjermhoyde: window.screen.height,
		vindusbredde: window.innerWidth,
		vindushoyde: window.innerHeight,
		ytreVindusbredde: window.outerWidth,
		ytreVindushoyde: window.outerHeight,
		pikselratio: window.devicePixelRatio
	});
}

export async function initAnalytics() {
	waitForUmamiToAppearOnWindow
		.then(() => {
			track = (eventName: string, eventData: Record<string, any>) => {
				window.umami!.track(eventName, eventData);
			};
			loggSkjermstorrelse();
		})
		.catch((e: Error) => {
			// tslint:disable-next-line:no-console
			console.error(`Unexpected error when initializing Umami: ${e.message}`, e);
		});
}

export async function logAnalyticsEvent(
	eventName: string,
	eventData?: Record<string, unknown>,
	origin = 'veilarbpersonflatefs'
): Promise<void> {
	try {
		track(eventName, { ...eventData, app: origin });
	} catch (e) {
		return Promise.reject(`Unexpected Umami error: ${e}`);
	}
}
