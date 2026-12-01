const motoristasStore = require('../models/motoristasStore');

exports.cadastrar = (req, res) => {
  const { nome, cpf, cnh, categoriaCnh, telefone, situacao } = req.body;

  if (typeof nome !== 'string' || !nome.trim() || typeof cnh !== 'string' || !cnh.trim()) {
    return res.status(400).json({ erro: 'Nome e CNH são obrigatórios.' });
  }

  if (motoristasStore.buscarPorCnh(cnh)) {
    return res.status(409).json({ erro: 'Já existe um motorista cadastrado com essa CNH.' });
  }

  if (situacao && !['Ativo', 'Inativo'].includes(situacao)) {
    return res.status(400).json({ erro: 'A situação deve ser “Ativo” ou “Inativo”.' });
  }

  const motorista = motoristasStore.criar({
    nome,
    cpf: typeof cpf === 'string' ? cpf.trim() : '',
    cnh,
    categoriaCnh: typeof categoriaCnh === 'string' ? categoriaCnh.trim() : '',
    telefone: typeof telefone === 'string' ? telefone.trim() : '',
    situacao: situacao || 'Ativo',
  });

  return res.status(201).json(motorista);
};

exports.listar = (req, res) => {
  const motoristas = req.query.ativos === 'true'
    ? motoristasStore.listarAtivos()
    : motoristasStore.listar();
  return res.json(motoristas);
};
