const { buscarPostos } = require('../services/postosService');

exports.buscar = async (req, res) => {
  if (!process.env.GOOGLE_MAPS_API_KEY) {
    return res.status(503).json({ erro: 'API do Google Maps não configurada no servidor.' });
  }

  try {
    return res.json(await buscarPostos(req.query.busca));
  } catch {
    return res.status(502).json({ erro: 'Não foi possível buscar postos no Google Maps.' });
  }
};
