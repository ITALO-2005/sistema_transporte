const fs = require('node:fs');
const path = require('node:path');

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

function carregarSeedLocal() {
  const arquivo = path.join(__dirname, '../data/motoristas.local.json');
  if (!fs.existsSync(arquivo)) {
    return;
  }

  try {
    const conteudo = fs.readFileSync(arquivo, 'utf8');
    if (!conteudo.trim()) {
      return;
    }

    const dados = JSON.parse(conteudo);
    const cnhs = new Set();
    const invalido =
      !Array.isArray(dados) ||
      dados.some((motorista) => {
        if (
          !motorista ||
          typeof motorista !== 'object' ||
          Array.isArray(motorista) ||
          typeof motorista.nome !== 'string' ||
          !motorista.nome.trim() ||
          typeof motorista.cnh !== 'string' ||
          !motorista.cnh.trim() ||
          (motorista.situacao !== undefined &&
            !['Ativo', 'Inativo'].includes(motorista.situacao)) ||
          (motorista.cpf !== undefined && typeof motorista.cpf !== 'string') ||
          (motorista.categoriaCnh !== undefined &&
            typeof motorista.categoriaCnh !== 'string') ||
          (motorista.telefone !== undefined && typeof motorista.telefone !== 'string')
        ) {
          return true;
        }

        const cnhNormalizada = normalizarCnh(motorista.cnh);
        if (cnhs.has(cnhNormalizada)) {
          return true;
        }
        cnhs.add(cnhNormalizada);
        return false;
      });

    if (invalido) {
      throw new Error('Formato inválido');
    }

    dados.forEach((motorista) => {
      criar({
        nome: motorista.nome,
        cpf: typeof motorista.cpf === 'string' ? motorista.cpf : '',
        cnh: motorista.cnh,
        categoriaCnh: typeof motorista.categoriaCnh === 'string' ? motorista.categoriaCnh : '',
        telefone: typeof motorista.telefone === 'string' ? motorista.telefone : '',
        situacao: motorista.situacao || 'Ativo',
      });
    });
  } catch {
    console.warn('Não foi possível carregar backend/src/data/motoristas.local.json; arquivo ignorado.');
  }
}

if (process.env.NODE_ENV !== 'test') {
  carregarSeedLocal();
}

module.exports = { listar, listarAtivos, buscarPorId, buscarPorCnh, criar, limpar };
