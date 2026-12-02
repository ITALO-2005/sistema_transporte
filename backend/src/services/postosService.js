const API_URL = 'https://places.googleapis.com/v1/places:searchText';

async function buscarPostos(busca = '') {
  const consulta = String(busca).trim();
  const textQuery = consulta
    ? `${consulta} posto de combustivel`
    : 'posto de combustivel Frei Martinho PB';
  const resposta = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
    },
    body: JSON.stringify({ textQuery }),
  });

  if (!resposta.ok) {
    throw new Error(`Google Places respondeu com status ${resposta.status}.`);
  }

  const dados = await resposta.json();
  return (dados.places || [])
    .filter((posto) => posto.location && Number.isFinite(posto.location.latitude) && Number.isFinite(posto.location.longitude))
    .map((posto) => ({
      id: posto.id,
      nome: posto.displayName?.text || '',
      endereco: posto.formattedAddress || '',
      lat: posto.location.latitude,
      lng: posto.location.longitude,
    }));
}

module.exports = { buscarPostos };
