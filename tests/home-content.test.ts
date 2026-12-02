import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';

async function source(file: string): Promise<string> {
  return readFile(path.resolve(file), 'utf8');
}

describe('contenido de la portada y las fichas de carburantes', () => {
  it('resume mínimo y medio de los cinco combustibles en un solo recuadro', async () => {
    const home = await source('src/pages/index.astro');
    for (const token of [
      'FUEL_KEYS.map',
      'FUEL_LABELS[key]',
      'resumen.prices[key].min',
      'resumen.prices[key].avg',
      'resumen.prices[key].max',
      '>Mínimo<',
      '>Medio<',
      '>Máximo<',
      '<table',
    ]) {
      assert.ok(home.includes(token), `falta en el resumen: ${token}`);
    }
    for (const token of ['Gasolina 95 mínima', 'Gasóleo A medio', 'GLP mínimo']) {
      assert.ok(!home.includes(token), `no debe quedar la tarjeta antigua: ${token}`);
    }
  });

  it('no muestra atajos a la localidad ni a la provincia más barata', async () => {
    const home = await source('src/pages/index.astro');
    const panel = await source('src/components/SearchPanel.astro');
    for (const token of [
      'cheapestMunicipality',
      'Ver la localidad más barata',
      'Precio mínimo de gasolina 95 más bajo',
      'chargingProvinceUrl',
      'Explorar una provincia con cargadores',
      'cheapestProvinces',
      'id="provincias"',
      '/#provincias',
      'las provincias con mejores precios',
    ]) {
      assert.ok(!home.includes(token), `no debe quedar en la portada: ${token}`);
      assert.ok(!panel.includes(token), `no debe quedar en el buscador: ${token}`);
    }
  });

  it('cambia el resumen al modo de recarga eléctrica', async () => {
    const home = await source('src/pages/index.astro');
    for (const token of [
      'data-mode-panel="fuel"',
      'data-mode-panel="electric"',
      'Resumen de recarga',
      'cargadores.totals.points',
      'chargingConnectors.map',
      'connectorLabel(connector.type)',
    ]) {
      assert.ok(home.includes(token), `falta en el resumen de recarga: ${token}`);
    }
  });

  it('no deja un hueco vacío entre la cabecera y el contenido', async () => {
    const layout = await source('src/layouts/BaseLayout.astro');
    assert.ok(!layout.includes('ad-slot hidden sm:block'));
    assert.ok(layout.includes('data-ad-slot="cabecera"'));
    assert.match(layout, /<main class="[^"]*\bpt-4\b/);
  });

  it('no duplica el listado de estaciones en las fichas de carburantes', async () => {
    for (const file of [
      'src/pages/gasolineras/[provincia]/index.astro',
      'src/pages/gasolineras/[provincia]/[municipio]/index.astro',
    ]) {
      const page = await source(file);
      assert.ok(!page.includes('Las estaciones más baratas'), `queda el listado en ${file}`);
      assert.ok(!page.includes('StationTable'), `queda la tabla en ${file}`);
      assert.ok(!page.includes('data-ad-slot="contenido"'), `queda el hueco entre bloques en ${file}`);
      assert.ok(page.includes('<Comparador'), `falta el comparador en ${file}`);
    }
  });

  it('no duplica el listado de cargadores en las fichas de recarga', async () => {
    for (const file of [
      'src/pages/recarga-electrica/[provincia]/index.astro',
      'src/pages/recarga-electrica/[provincia]/[municipio]/index.astro',
    ]) {
      const page = await source(file);
      assert.ok(!page.includes('Cargadores de mayor potencia'), `queda el listado en ${file}`);
      assert.ok(!page.includes('ChargingTable'), `queda la tabla en ${file}`);
      assert.ok(!page.includes('data-ad-slot="contenido"'), `queda el hueco entre bloques en ${file}`);
      assert.ok(page.includes('<ChargingComparador'), `falta el comparador en ${file}`);
    }
  });

  it('muestra el ranking de provincias en las fichas de provincia y municipio', async () => {
    const component = await source('src/components/CheapestProvinces.astro');
    assert.ok(component.includes('provincePages'));
    assert.ok(component.includes('item.prices.g95.min'));

    for (const file of [
      'src/pages/gasolineras/[provincia]/index.astro',
      'src/pages/gasolineras/[provincia]/[municipio]/index.astro',
    ]) {
      const page = await source(file);
      assert.ok(page.includes('CheapestProvinces'), `falta el ranking en ${file}`);
      assert.ok(page.includes('<CheapestProvinces />'), `falta renderizar el ranking en ${file}`);
      assert.ok(!page.includes('/#provincias'), `queda un enlace roto en ${file}`);
    }
  });
});
