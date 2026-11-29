(() => {
  const selector = document.querySelector("#porciones");
  const porcionesValor = document.querySelector("#porciones-valor");
  const pesoSeco = document.querySelector("#peso-seco");
  const pesoHidratado = document.querySelector("#peso-hidratado");
  const factorHidratacion = 10;
  const resultados = document.querySelector("#nutricion-resultados");
  const estado = document.querySelector("#nutricion-estado");
  const plantilla = document.querySelector("#nutricion-fila");
  const formatoCantidad = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 4 });
  const formatoPorcentaje = new Intl.NumberFormat("es-CO", {
    style: "percent",
    maximumFractionDigits: 2,
  });

  function crearFila(nutriente) {
    const fila = plantilla.content.firstElementChild.cloneNode(true);
    fila.querySelector(".nutricion-nombre").textContent = nutriente.name;

    const fuente = fila.querySelector(".nutricion-doi");
    fuente.href = `https://doi.org/${nutriente.doi}`;
    fuente.setAttribute("aria-label", `Fuente (DOI) de ${nutriente.name}`);

    resultados.querySelector(`[data-categoria="${nutriente.category}"]`).append(fila);

    return {
      nutriente,
      cantidad: fila.querySelector(".nutricion-cantidad"),
      porcentaje: fila.querySelector(".nutricion-porcentaje"),
      barra: fila.querySelector(".nutricion-barra"),
    };
  }

  async function iniciar() {
    estado.textContent = "Cargando los datos nutricionales…";
    const respuesta = await fetch("./nutrition-data.json");
    if (!respuesta.ok) {
      throw new Error(`Error al cargar nutrition-data.json (${respuesta.status})`);
    }

    const { product, nutrients } = await respuesta.json();
    const filas = nutrients.map(crearFila);

    function actualizar() {
      const porciones = selector.valueAsNumber;
      const peso = porciones * product.servingSize;
      porcionesValor.textContent = formatoCantidad.format(porciones);
      pesoSeco.textContent = `${formatoCantidad.format(peso)} ${product.servingUnit}`;
      pesoHidratado.textContent = `${formatoCantidad.format(peso * factorHidratacion)} ${product.servingUnit}`;

      for (const { nutriente, cantidad, porcentaje, barra } of filas) {
        const aporte = nutriente.per100g * peso / product.referenceWeight;
        const fraccionDiaria = aporte / nutriente.dailyValue;
        cantidad.textContent = `${formatoCantidad.format(aporte)} ${nutriente.unit}`;
        porcentaje.textContent = `${formatoPorcentaje.format(fraccionDiaria)} VD`;
        barra.value = Math.min(fraccionDiaria * 100, 100);
      }
    }

    selector.addEventListener("input", actualizar);
    actualizar();
    resultados.hidden = false;
    selector.disabled = false;
    estado.textContent = "";
  }

  iniciar().catch(() => {
    estado.textContent = "No se pudieron cargar los datos nutricionales. Intenta recargar la página.";
  });
})();
