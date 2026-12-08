(() => {
  const selector = document.querySelector("#porciones");
  const porcionesValor = document.querySelector("#porciones-valor");
  const pesoSeco = document.querySelector("#peso-seco");
  const pesoHidratado = document.querySelector("#peso-hidratado");
  const factorHidratacion = 10;
  const resultados = document.querySelector("#nutricion-resultados");
  const estado = document.querySelector("#nutricion-estado");
  const plantilla = document.querySelector("#nutricion-fila");
  const fuentes = resultados.querySelector(".nutricion-fuentes ul");
  const gramosPorUnidad = { g: 1, mg: 0.001, "µg": 0.000001 };
  const formatoCantidad = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 8 });
  const formatoVitaminas = new Intl.NumberFormat("es-CO", {
    minimumSignificantDigits: 3,
    maximumSignificantDigits: 3,
  });
  const formatoPorcentaje = new Intl.NumberFormat("es-CO", {
    style: "percent",
    maximumFractionDigits: 2,
  });

  function crearFila(nutriente) {
    const fila = plantilla.content.firstElementChild.cloneNode(true);
    fila.querySelector(".nutricion-nombre").textContent = nutriente.name;

    resultados.querySelector(`[data-categoria="${nutriente.category}"]`).append(fila);

    return {
      nutriente,
      cantidad: fila.querySelector(".nutricion-cantidad"),
      porcentaje: fila.querySelector(".nutricion-porcentaje"),
      circulo: fila.querySelector(".nutricion-circulo"),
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
    for (const doi of new Set(nutrients.map(nutriente => nutriente.doi))) {
      const item = document.createElement("li");
      const enlace = document.createElement("a");
      enlace.href = `https://doi.org/${doi}`;
      enlace.textContent = doi;
      item.append(enlace);
      fuentes.append(item);
    }

    function actualizar() {
      const porciones = selector.valueAsNumber;
      const peso = porciones * product.servingSize;
      porcionesValor.textContent = formatoCantidad.format(porciones);
      pesoSeco.textContent = `${formatoCantidad.format(peso)} ${product.servingUnit}`;
      pesoHidratado.textContent = `${formatoCantidad.format(peso * factorHidratacion)} ${product.servingUnit}`;

      for (const { nutriente, cantidad, porcentaje, circulo } of filas) {
        const aporte = nutriente.per100g * peso / product.referenceWeight;
        const fraccionDiaria = aporte / nutriente.dailyValue;
        const esVitamina = nutriente.category === "vitamins";
        const unidad = esVitamina ? "mg" : "g";
        const formato = esVitamina ? formatoVitaminas : formatoCantidad;
        const cantidadMostrada = aporte * gramosPorUnidad[nutriente.unit] / gramosPorUnidad[unidad];
        cantidad.textContent = `${formato.format(cantidadMostrada)} ${unidad}`;
        porcentaje.textContent = `${formatoPorcentaje.format(fraccionDiaria)} VD`;
        circulo.style.setProperty("--nutricion-avance", `${Math.min(fraccionDiaria, 1) * 100}%`);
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
