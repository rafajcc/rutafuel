import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';

function buttons(html: string, attribute: string): string[] {
  return [...html.matchAll(new RegExp(`<button\\b[^>]*\\b${attribute}\\b[^>]*>[\\s\\S]*?<\\/button>`, 'g'))].map(
    (match) => match[0],
  );
}

describe('pestañas del buscador de la portada', () => {
  it('colorea la pestaña activa desde aria-selected, no con clases estáticas', async () => {
    const css = await readFile(path.resolve('src/styles/global.css'), 'utf8');
    const panel = await readFile(path.resolve('src/components/SearchPanel.astro'), 'utf8');
    const home = await readFile(path.resolve('src/scripts/home.ts'), 'utf8');

    const base = css.indexOf('[data-mode-tab] {');
    const active = css.indexOf("[data-mode-tab][aria-selected='true']");
    assert.ok(base >= 0, 'falta el estilo base de las pestañas');
    assert.ok(active > base, 'el estilo activo debe ir después del base');
    const block = css.slice(active, css.indexOf('}', active));
    for (const token of [
      '@apply',
      'bg-slate-900',
      'text-white',
      'dark:bg-slate-100',
      'dark:text-slate-900',
    ]) {
      assert.ok(block.includes(token), `falta en el estilo activo: ${token}`);
    }

    const tabs = buttons(panel, 'data-mode-tab');
    assert.equal(tabs.length, 2, 'debe haber dos pestañas');
    for (const tab of tabs) {
      for (const token of ['bg-slate-900', 'text-white', 'dark:bg-slate-100', 'dark:text-slate-900']) {
        assert.ok(!tab.includes(token), `la pestaña no debe fijar ${token} en el HTML`);
      }
    }
    assert.ok(
      home.includes("tab.setAttribute('aria-selected', String(tab.dataset.modeTab === mode))"),
      'home.ts debe actualizar aria-selected al cambiar de pestaña',
    );
  });

  it('usa la misma etiqueta para ambos botones de geolocalización', async () => {
    const panel = await readFile(path.resolve('src/components/SearchPanel.astro'), 'utf8');
    const labels = [...buttons(panel, 'data-geolocate'), ...buttons(panel, 'data-charging-geolocate')].map(
      (button) => button.replace(/^[\s\S]*?>|<\/button>$/g, '').trim(),
    );
    assert.equal(labels.length, 2, 'debe haber dos botones de geolocalización');
    assert.deepEqual(labels, ['Usar mi ubicación', 'Usar mi ubicación']);
  });
});
