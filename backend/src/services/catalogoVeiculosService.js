const API_URL = 'https://api.api-ninjas.com/v2/carfacets';

function extrairValores(resposta, faceta) {
  const valores = Array.isArray(resposta?.[faceta])
    ? resposta[faceta]
    : Array.isArray(resposta?.facets?.[faceta])
      ? resposta.facets[faceta]
      : [];

  return valores
    .map((item) => (typeof item === 'object' && item !== null ? item.value : item))
    .filter((valor) => valor !== undefined && valor !== null && String(valor).trim() !== '');
}

async function consultarFacetas(facetas, filtros = {}) {
  const parametros = new URLSearchParams({ facets: facetas, ...filtros });
  const resposta = await fetch(`${API_URL}?${parametros}`, {
    headers: { 'X-Api-Key': process.env.API_NINJAS_KEY },
  });

  if (!resposta.ok) {
    throw new Error(`API Ninjas respondeu com status ${resposta.status}.`);
  }

  return resposta.json();
}

module.exports = { consultarFacetas, extrairValores };
