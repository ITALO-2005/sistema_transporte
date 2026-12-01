const viagensStore = require('../models/viagensStore');
const filaEsperaStore = require('../models/filaEsperaStore');
const pacientesStore = require('../models/pacientesStore');
const veiculosStore = require('../models/veiculosStore');
const motoristasStore = require('../models/motoristasStore');
const historicoStore = require('../models/historicoStore');
const filaService = require('../services/filaService');

const STATUS = ['Agendada', 'Em andamento', 'Concluída', 'Cancelada'];
const TRANSICOES = {
  Agendada: ['Em andamento', 'Cancelada'],
  'Em andamento': ['Concluída'],
  Concluída: [],
  Cancelada: [],
};
const DESCRICAO = { 'Em andamento': 'iniciada', Concluída: 'concluída', Cancelada: 'cancelada' };

function formatarData(data) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(data);
}

function formatarViagem(viagem) {
  const paciente = pacientesStore.buscarPorId(viagem.pacienteId);
  const veiculo = veiculosStore
    .listar()
    .find((item) => item.id === viagem.veiculoId);

  return {
    ...viagem,
    pacienteNome: paciente?.nome || 'Paciente não encontrado',
    veiculoDescricao: veiculo
      ? `${veiculo.marca} ${veiculo.modelo} — ${veiculo.placa}`
      : 'Veículo não encontrado',
    capacidade: veiculo?.capacidade || 0,
  };
}

exports.listar = (_req, res) => {
  return res.json(viagensStore.listar().map(formatarViagem));
};

exports.agendar = (req, res) => {
  const pacienteId = Number(req.body.pacienteId);
  const veiculoId = Number(req.body.veiculoId);
  const passageiros = Number(req.body.passageiros);
  const { data, hora, destino, motivo } = req.body;
  const motoristaInformado =
    typeof req.body.motorista === 'string'
      ? req.body.motorista.trim()
      : '';
  const motoristaIdInformado =
    req.body.motoristaId !== undefined &&
    req.body.motoristaId !== null &&
    req.body.motoristaId !== '';

  if (
    !Number.isInteger(pacienteId) ||
    pacienteId <= 0 ||
    !Number.isInteger(veiculoId) ||
    veiculoId <= 0 ||
    !Number.isInteger(passageiros) ||
    passageiros < 1 ||
    !data ||
    !hora ||
    typeof destino !== 'string' ||
    !destino.trim() ||
    typeof motivo !== 'string' ||
    !motivo.trim()
  ) {
    return res.status(400).json({ erro: 'Preencha os dados da viagem corretamente.' });
  }

  let motorista = motoristaInformado;
  let motoristaId;
  if (motoristaIdInformado) {
    motoristaId = Number(req.body.motoristaId);
    if (!Number.isInteger(motoristaId) || motoristaId <= 0) {
      return res.status(400).json({ erro: 'O motorista selecionado é inválido.' });
    }

    const motoristaCadastrado = motoristasStore.buscarPorId(motoristaId);
    if (!motoristaCadastrado || motoristaCadastrado.situacao !== 'Ativo') {
      return res.status(400).json({ erro: 'O motorista selecionado não existe ou não está ativo.' });
    }
    motorista = motoristaCadastrado.nome;
  }

  const paciente = pacientesStore.buscarPorId(pacienteId);
  if (!paciente) {
    return res.status(404).json({ erro: 'Paciente não encontrado.' });
  }

  const veiculo = veiculosStore
    .listar()
    .find((item) => item.id === veiculoId);

  if (!veiculo) {
    return res.status(404).json({ erro: 'Veículo não encontrado.' });
  }

  if (veiculo.situacao !== 'Ativo') {
    return res.status(400).json({ erro: 'O veículo selecionado não está ativo.' });
  }

  if (passageiros > veiculo.capacidade) {
    return res.status(400).json({
      erro: 'O número de passageiros supera a capacidade total do veículo.',
    });
  }

  const ocupados = viagensStore.passageirosAgendados(veiculoId, data, hora);
  const vagasDisponiveis = veiculo.capacidade - ocupados;

  if (passageiros > vagasDisponiveis) {
    const solicitacao = filaEsperaStore.adicionar({
      pacienteId,
      veiculoId,
      data,
      hora,
      destino: destino.trim(),
      motivo: motivo.trim(),
      passageiros,
      motorista,
      ...(motoristaId !== undefined && { motoristaId }),
    });

    historicoStore.registrar({
      pacienteId,
      tipo: 'agendamento',
      descricao: `Solicitação de viagem para ${destino.trim()} em ${formatarData(data)} às ${hora} enviada à fila de espera`,
    });

    return res.status(202).json({
      status: 'fila_espera',
      mensagem: 'Não há vagas disponíveis. A solicitação foi enviada à fila de espera.',
      solicitacao,
    });
  }

  const viagem = viagensStore.criar({
    pacienteId,
    veiculoId,
    data,
    hora,
    destino: destino.trim(),
    motivo: motivo.trim(),
    passageiros,
    motorista,
    ...(motoristaId !== undefined && { motoristaId }),
  });

  historicoStore.registrar({
    pacienteId,
    tipo: 'viagem',
    descricao: `Viagem agendada para ${destino.trim()} em ${formatarData(data)} às ${hora}. Motivo: ${motivo.trim()}`,
  });

  return res.status(201).json(formatarViagem(viagem));
};

// PATCH /api/viagens/:id/status  { status }
// Iniciar e concluir valem para a saída inteira; cancelar vale só para o paciente da viagem.
exports.atualizarStatus = (req, res) => {
  const viagemId = Number(req.params.id);
  const { status } = req.body;

  if (!STATUS.includes(status)) {
    return res.status(400).json({ erro: 'Status inválido.' });
  }

  const viagem = viagensStore.buscarPorId(viagemId);
  if (!viagem) {
    return res.status(404).json({ erro: 'Viagem não encontrada.' });
  }

  if (!TRANSICOES[viagem.status].includes(status)) {
    return res.status(409).json({
      erro: `Não é possível mudar a viagem de “${viagem.status}” para “${status}”.`,
    });
  }

  const alvo =
    status === 'Cancelada'
      ? [viagem]
      : viagensStore.daSaida(viagem).filter((item) => item.status === viagem.status);

  alvo.forEach((item) => {
    viagensStore.atualizarStatus(item, status);
    historicoStore.registrar({
      pacienteId: item.pacienteId,
      tipo: 'viagem',
      descricao: `Viagem para ${item.destino} em ${formatarData(item.data)} às ${item.hora} ${DESCRICAO[status]}`,
    });
  });

  // Ao cancelar, vê se alguém da fila de espera já pode ocupar a vaga liberada
  let filaOferta = null;
  if (status === 'Cancelada') {
    const proxima = filaService.proximaElegivel(viagem.veiculoId, viagem.data, viagem.hora);
    if (proxima) {
      filaOferta = {
        solicitacaoId: proxima.id,
        pacienteNome: pacientesStore.buscarPorId(proxima.pacienteId)?.nome || 'Paciente',
        passageiros: proxima.passageiros,
        vagasLivres: filaService.vagasDisponiveis(viagem.veiculoId, viagem.data, viagem.hora),
      };
    }
  }

  return res.json({ atualizadas: alvo.map(formatarViagem), filaOferta });
};
