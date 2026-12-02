const { consultarPorPlaca } = require('../services/consultaPlacaService');

const PLACA_PATTERN = /^(?:[A-Z]{3}[0-9]{4}|[A-Z]{3}[0-9][A-Z][0-9]{2})$/;

exports.consultar = async (req, res) => {
  const placa = String(req.params.placa || '').replace(/[\s-]/g, '').toUpperCase();
  if (!PLACA_PATTERN.test(placa)) {
    return res.status(400).json({ erro: 'Placa inválida. Use o formato ABC1234 ou ABC1D23.' });
  }

  if (!process.env.SIMPLES_API_KEY) {
    return res.status(503).json({ erro: 'API de consulta de placas não configurada no servidor.' });
  }

  try {
    return res.json(await consultarPorPlaca(placa));
  } catch (erro) {
    if (erro.status === 400) {
      return res.status(400).json({ erro: 'Placa inválida. Verifique o formato e tente novamente.' });
    }
    if (erro.status === 401 || erro.status === 403) {
      return res.status(502).json({ erro: 'Chave da Simples API inválida ou não autorizada.' });
    }
    if (erro.status === 402) {
      return res.status(402).json({ erro: 'Saldo insuficiente na conta da Simples API.' });
    }
    if (erro.status === 404) {
      return res.status(404).json({ erro: 'Nenhum veículo encontrado para a placa informada.' });
    }
    if (erro.status === 500 || erro.status === 503 || erro.status === undefined) {
      return res.status(503).json({ erro: 'Serviço de consulta de placas temporariamente indisponível.' });
    }
    return res.status(502).json({ erro: 'Não foi possível consultar a placa informada.' });
  }
};
