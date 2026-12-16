import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PersonflatePage } from './personflate';

const personflateLifecycle = vi.hoisted(() => ({
	aktivBrukerFnr: '11111111111',
	mounted: [] as string[],
	unmounted: [] as string[]
}));

vi.mock('../component/side-innhold', async () => {
	const React = await import('react');

	return {
		default: () => {
			const [initialFnr] = React.useState(() => personflateLifecycle.aktivBrukerFnr);
			React.useEffect(() => {
				personflateLifecycle.mounted.push(initialFnr);
				return () => {
					personflateLifecycle.unmounted.push(initialFnr);
				};
			}, []);

			return <div data-testid="side-innhold">{initialFnr}</div>;
		}
	};
});

vi.mock('../component/internflate-decorator/internflate-decorator', () => ({
	InternflateDecorator: () => null
}));

vi.mock('../hooks/use-sesjon-status', () => ({
	SesjonStatus: { AKTIV: 0, UTLOPT: 1, UINITIALISERT: 2 },
	useSesjonStatus: () => ({ sesjonStatus: 0 })
}));

vi.mock('../store/flyttet-bruker-store', () => ({
	useSlettUtlopteInnslagAvFlyttetBrukerTilEgetKontorOnMount: vi.fn()
}));

vi.mock('../store/modia-context-store', () => ({
	useModiaContext: () => ({ aktivBrukerFnr: personflateLifecycle.aktivBrukerFnr })
}));

vi.mock('../api/veilarbperson', () => ({
	useFetchTilgangTilBruker: () => ({ data: true, loading: false, error: undefined, fetch: vi.fn() })
}));

describe('PersonflatePage', () => {
	afterEach(() => {
		cleanup();
		personflateLifecycle.aktivBrukerFnr = '11111111111';
		personflateLifecycle.mounted = [];
		personflateLifecycle.unmounted = [];
	});

	it('remounts SideInnhold when the active user changes without showing a spinner', () => {
		const { rerender } = render(<PersonflatePage />);
		expect(screen.getByTestId('side-innhold').textContent).toBe('11111111111');

		personflateLifecycle.aktivBrukerFnr = '22222222222';
		rerender(<PersonflatePage />);
		expect(screen.getByTestId('side-innhold').textContent).toBe('22222222222');

		personflateLifecycle.aktivBrukerFnr = '11111111111';
		rerender(<PersonflatePage />);
		expect(screen.getByTestId('side-innhold').textContent).toBe('11111111111');
		expect(personflateLifecycle.mounted).toEqual(['11111111111', '22222222222', '11111111111']);
		expect(personflateLifecycle.unmounted).toEqual(['11111111111', '22222222222']);
	});
});
