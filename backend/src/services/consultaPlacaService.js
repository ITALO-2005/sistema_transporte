const API_URL = 'https://api.simplesapi.com.br/v1/vehicle/plate';

async function consultarPorPlaca(placa) {
  const resposta = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.SIMPLES_API_KEY}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ plate: placa }),
  });

  if (!resposta.ok) {
    const erro = new Error('Falha ao consultar placa.');
    erro.status = resposta.status;
    throw erro;
  }

  const respostaJson = await resposta.json();
  const dados = respostaJson?.data?.vehicle
    || respostaJson?.vehicle
    || respostaJson?.data
    || respostaJson;

  return {
    placa: dados.plate || dados.placa || placa,
    marca: dados.brand || dados.marca || dados.make || '',
    modelo: dados.model || dados.modelo || '',
    ano: dados.modelYear || dados.year || dados.anoModelo || dados.ano || '',
    cor: dados.color || dados.cor || '',
    combustivel: dados.fuel || dados.fuelType || dados.combustivel || '',
  };
}

module.exports = { consultarPorPlaca };
