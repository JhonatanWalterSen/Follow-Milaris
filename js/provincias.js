// Provincias del Perú para Shalom
const PROVINCIAS_PERU = [
  "Amazonas","Áncash","Apurímac","Arequipa","Ayacucho",
  "Cajamarca","Callao","Cusco","Huancavelica","Huánuco",
  "Ica","Junín","La Libertad","Lambayeque","Loreto",
  "Madre de Dios","Moquegua","Pasco","Piura","Puno",
  "San Martín","Tacna","Tumbes","Ucayali"
];

function poblarSelectProvincias(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = '<option value="">Selecciona provincia…</option>';
  PROVINCIAS_PERU.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p; opt.textContent = p;
    sel.appendChild(opt);
  });
}
