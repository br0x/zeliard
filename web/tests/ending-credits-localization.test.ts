// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { EndingDemo } from '../src/scenes/ending-demo.js';
import { setLocale } from '../src/locale/index.js';

function makeCtx(texts: string[]): CanvasRenderingContext2D {
    return {
        save() {}, restore() {},
        fillRect() {}, clearRect() {}, drawImage() {},
        fillText: (text: string) => { texts.push(text); },
        beginPath() {}, rect() {}, clip() {}, arc() {},
        measureText: (text: string) => ({ width: text.length * 10 }),
        imageSmoothingEnabled: false,
        fillStyle: '', font: '', globalAlpha: 1, textAlign: '', textBaseline: '',
    } as unknown as CanvasRenderingContext2D;
}

function makeDemo(texts: string[]) {
    const screen = document.createElement('div');
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 400;
    canvas.getContext = (() => makeCtx(texts)) as never;
    return new EndingDemo({
        screen,
        canvas,
        onComplete: vi.fn(),
        soundManager: { stopMusic: vi.fn(), playMusic: vi.fn() },
    });
}

describe('ending credits localization', () => {
    it('localizes staff, thanks and copyright credits', async () => {
        setLocale('ru');
        const texts: string[] = [];
        const demo = makeDemo(texts);
        (demo as unknown as { _loadAssets: () => Promise<void> })._loadAssets = async () => {};
        (demo as unknown as { _enterStep: (index: number) => void })._enterStep = () => {};
        const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
        await demo.start();

        const helpers = demo as unknown as Record<string, (...args: never[]) => unknown>;
        const step = { horseImage: {}, image: {} } as never;
        const state: Record<string, unknown> = { phase: 'horseFade', startTime: 0 };
        helpers._drawCreditsScene!(step, state as never, 100000 as never);
        const staff = state.screens as Array<{ rows: Array<string | { left: string; right: string }> }>;
        expect(staff[0]!.rows[0]).toBe('ПЕРСОНАЛ');

        state.phase = 'balconyFade';
        state.phaseStart = 0;
        helpers._drawCreditsScene!(step, state as never, 100000 as never);
        const thanks = state.screens as Array<{ rows: Array<string | { left: string; right: string }> }>;
        expect(thanks[0]!.rows[0]).toBe('ОСОБАЯ БЛАГОДАРНОСТЬ');
        expect(thanks[6]!.rows[0]).toEqual({ left: 'Пещера Малисия', right: 'КРАБ' });

        helpers._drawFinCopyright!();
        expect(texts[0]).toBe('Авт. право (C)1987,1990 GAME ARTS');

        rafSpy.mockRestore();
    });
});
