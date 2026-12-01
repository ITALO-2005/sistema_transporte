let motoristas = [];
let proximoId = 1;

function normalizarCnh(cnh) {
  return String(cnh).trim().replace(/[\s.-]/g, '').toUpperCase();
}

function listar() {
  return motoristas;
}

function listarAtivos() {
  return motoristas.filter((motorista) => motorista.situacao === 'Ativo');
}

function buscarPorId(id) {
  return motoristas.find((motorista) => motorista.id === Number(id));
}

function buscarPorCnh(cnh) {
  const cnhNormalizada = normalizarCnh(cnh);
  return motoristas.find((motorista) => normalizarCnh(motorista.cnh) === cnhNormalizada);
}

function criar(dados) {
  const motorista = {
    id: proximoId++,
    ...dados,
    nome: dados.nome.trim(),
    cnh: dados.cnh.trim(),
    createdAt: new Date().toISOString(),
  };
  motoristas.push(motorista);
  return motorista;
}

function limpar() {
  motoristas = [];
  proximoId = 1;
}

module.exports = { listar, listarAtivos, buscarPorId, buscarPorCnh, criar, limpar };
