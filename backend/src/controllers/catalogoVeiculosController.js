const { consultarFacetas, extrairValores } = require('../services/catalogoVeiculosService');

function verificarConfiguracao(res) {
  if (!process.env.API_NINJAS_KEY) {
    res.status(503).json({ erro: 'API de veículos não configurada no servidor.' });
    return false;
  }
  return true;
}

async function consultar(res, facetas, filtros) {
  try {
    return await consultarFacetas(facetas, filtros);
  } catch {
    res.status(502).json({ erro: 'Não foi possível consultar o catálogo de veículos.' });
    return null;
  }
}

exports.marcas = async (_req, res) => {
  if (!verificarConfiguracao(res)) return;
  const dados = await consultar(res, 'make');
  if (dados) return res.json(extrairValores(dados, 'make'));
};

exports.modelos = async (req, res) => {
  if (!verificarConfiguracao(res)) return;
  const make = String(req.query.make || '').trim();
  if (!make) return res.status(400).json({ erro: 'Informe a marca do veículo.' });

  const dados = await consultar(res, 'model,body,year', { make });
  if (dados) {
    return res.json({
      modelos: extrairValores(dados, 'model'),
      carrocerias: extrairValores(dados, 'body'),
      anos: extrairValores(dados, 'year'),
    });
  }
};

exports.detalhes = async (req, res) => {
  if (!verificarConfiguracao(res)) return;
  const make = String(req.query.make || '').trim();
  const model = String(req.query.model || '').trim();
  if (!make || !model) {
    return res.status(400).json({ erro: 'Informe a marca e o modelo do veículo.' });
  }

  const dados = await consultar(res, 'body,year,fuel', { make, model });
  if (dados) {
    return res.json({
      carrocerias: extrairValores(dados, 'body'),
      anos: extrairValores(dados, 'year'),
      combustiveis: extrairValores(dados, 'fuel'),
    });
  }
};
