const { request, novoApp, criarPaciente, criarVeiculo, agendar, mudarStatus } = require('./ajuda');

describe('Cadastro e seleção de motoristas', () => {
  let app;
  beforeEach(() => { app = novoApp(); });

  test('cadastra um motorista com situação ativa por padrão', async () => {
    const resposta = await request(app).post('/api/motoristas').send({
      nome: 'João da Silva',
      cnh: '12345-67890',
      categoriaCnh: 'D',
    });

    expect(resposta.status).toBe(201);
    expect(resposta.body).toMatchObject({
      id: 1,
      nome: 'João da Silva',
      cnh: '12345-67890',
      categoriaCnh: 'D',
      situacao: 'Ativo',
    });
  });

  test('recusa o cadastro de CNH duplicada, inclusive com formatação diferente', async () => {
    await request(app).post('/api/motoristas').send({ nome: 'Motorista 1', cnh: '12345-67890' });
    const resposta = await request(app).post('/api/motoristas').send({
      nome: 'Motorista 2',
      cnh: '12345 67890',
    });

    expect(resposta.status).toBe(409);
    expect(resposta.body.erro).toMatch(/CNH/);
  });

  test('lista todos os motoristas e filtra os ativos', async () => {
    await request(app).post('/api/motoristas').send({ nome: 'Ativo', cnh: '111' });
    await request(app).post('/api/motoristas').send({
      nome: 'Inativo',
      cnh: '222',
      situacao: 'Inativo',
    });

    const todos = await request(app).get('/api/motoristas');
    const ativos = await request(app).get('/api/motoristas?ativos=true');

    expect(todos.body).toHaveLength(2);
    expect(ativos.body.map((motorista) => motorista.nome)).toEqual(['Ativo']);
  });

  test('recusa agendamento com motorista inativo', async () => {
    const paciente = await criarPaciente(app, 'Paciente', '700000000000001');
    const veiculo = await criarVeiculo(app, 'AAA1A11', 4);
    const motorista = await request(app).post('/api/motoristas').send({
      nome: 'Motorista Inativo',
      cnh: '333',
      situacao: 'Inativo',
    });

    const resposta = await agendar(app, paciente.id, veiculo.id, 1, {
      motoristaId: motorista.body.id,
    });

    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toMatch(/motorista/i);
  });

  test('salva o nome cadastrado e o motoristaId na viagem', async () => {
    const paciente = await criarPaciente(app, 'Paciente', '700000000000001');
    const veiculo = await criarVeiculo(app, 'AAA1A11', 4);
    const motorista = await request(app).post('/api/motoristas').send({
      nome: 'Motorista Ativo',
      cnh: '444',
    });

    const resposta = await agendar(app, paciente.id, veiculo.id, 1, {
      motoristaId: motorista.body.id,
    });

    expect(resposta.status).toBe(201);
    expect(resposta.body).toMatchObject({
      motorista: 'Motorista Ativo',
      motoristaId: motorista.body.id,
    });
  });

  test('mantém nome e motoristaId na solicitação da fila e na viagem promovida', async () => {
    const pacienteOcupante = await criarPaciente(app, 'Ocupante', '700000000000001');
    const pacienteFila = await criarPaciente(app, 'Na fila', '700000000000002');
    const veiculo = await criarVeiculo(app, 'AAA1A11', 1);
    const viagemExistente = await agendar(app, pacienteOcupante.id, veiculo.id, 1);
    const motorista = await request(app).post('/api/motoristas').send({
      nome: 'Motorista da Fila',
      cnh: '555',
    });

    const solicitacao = await agendar(app, pacienteFila.id, veiculo.id, 1, {
      motoristaId: motorista.body.id,
    });

    expect(solicitacao.status).toBe(202);
    expect(solicitacao.body.solicitacao).toMatchObject({
      motorista: 'Motorista da Fila',
      motoristaId: motorista.body.id,
    });

    await mudarStatus(app, viagemExistente.body.id, 'Cancelada');
    const promovida = await request(app)
      .post(`/api/fila/${solicitacao.body.solicitacao.id}/agendar`);

    expect(promovida.status).toBe(201);
    expect(promovida.body.viagem).toMatchObject({
      motorista: 'Motorista da Fila',
      motoristaId: motorista.body.id,
    });
  });
});
