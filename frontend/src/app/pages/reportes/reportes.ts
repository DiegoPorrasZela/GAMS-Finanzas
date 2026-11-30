import { Component } from '@angular/core';

// Panel de reportes del negocio (roles con el permiso REPORTES_VER, como ANALISTA y ADMIN).
// Por ahora solo el encabezado: los indicadores se agregan en la fase de reportes.
@Component({
  selector: 'app-reportes',
  template: `
    <section>
      <h1 class="text-3xl font-bold text-gray-900">Reportes del negocio</h1>
      <p class="text-gray-500">
        Indicadores agregados y anónimos para tomar decisiones: usuarios, actividad, ahorro y gasto.
      </p>
    </section>
    <div
      class="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center"
    >
      <p class="font-medium text-gray-900">El panel de reportes está en construcción.</p>
      <p class="mt-1 text-sm text-gray-500">Muy pronto verás aquí los indicadores del negocio.</p>
    </div>
  `,
})
export class Reportes {}
