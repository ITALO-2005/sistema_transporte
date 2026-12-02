const { request, novoApp, criarPaciente, criarVeiculo, agendar } = require('./ajuda');

describe('APIs externas', () => {
  const fetchOriginal = global.fetch;
  const apiNinjasOriginal = process.env.API_NINJAS_KEY;
  const simplesApiOriginal = process.env.SIMPLES_API_KEY;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = fetchOriginal;
    if (apiNinjasOriginal === undefined) delete process.env.API_NINJAS_KEY;
    else process.env.API_NINJAS_KEY = apiNinjasOriginal;
    if (simplesApiOriginal === undefined) delete process.env.SIMPLES_API_KEY;
    else process.env.SIMPLES_API_KEY = simplesApiOriginal;
  });

  test('consulta marcas e modelos com a API Ninjas', async () => {
    process.env.API_NINJAS_KEY = 'chave-teste';
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ make: [{ value: 'Fiat' }, { value: 'Ford' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: [{ value: 'Ducato' }],
          body: [{ value: 'Van' }],
          year: [{ value: 2023 }],
        }),
      });
    const app = novoApp();

    const marcas = await request(app).get('/api/veiculos/catalogo/marcas');
    const modelos = await request(app).get('/api/veiculos/catalogo/modelos?make=Fiat');

    expect(marcas.status).toBe(200);
    expect(marcas.body).toEqual(['Fiat', 'Ford']);
    expect(modelos.status).toBe(200);
    expect(modelos.body).toEqual({ modelos: ['Ducato'], carrocerias: ['Van'], anos: [2023] });
    expect(global.fetch.mock.calls[0][0]).toContain('facets=make');
    expect(global.fetch.mock.calls[0][1].headers['X-Api-Key']).toBe('chave-teste');
    expect(global.fetch.mock.calls[1][0]).toContain('facets=model%2Cbody%2Cyear');
  });

  test('retorna 503 para catálogo sem chave configurada', async () => {
    delete process.env.API_NINJAS_KEY;
    const app = novoApp();

    const marcas = await request(app).get('/api/veiculos/catalogo/marcas');
    const modelos = await request(app).get('/api/veiculos/catalogo/modelos?make=Fiat');

    expect(marcas.status).toBe(503);
    expect(marcas.body).toEqual({ erro: 'API de veículos não configurada no servidor.' });
    expect(modelos.status).toBe(503);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('recusa placa inválida antes de chamar a API externa', async () => {
    process.env.SIMPLES_API_KEY = 'chave-teste';
    const resposta = await request(novoApp()).get('/api/veiculos/placa/ABC12');

    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({ erro: 'Placa inválida. Use o formato ABC1234 ou ABC1D23.' });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('retorna 503 quando a chave da Simples API não está configurada', async () => {
    delete process.env.SIMPLES_API_KEY;
    const resposta = await request(novoApp()).get('/api/veiculos/placa/ABC1D23');

    expect(resposta.status).toBe(503);
    expect(resposta.body).toEqual({ erro: 'API de consulta de placas não configurada no servidor.' });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('consulta placa normalizada e retorna dados do veículo', async () => {
    process.env.SIMPLES_API_KEY = 'chave-teste';
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: { vehicle: { brand: 'Fiat', model: 'Ducato', modelYear: 2023, color: 'Branca', fuel: 'Diesel' } },
      }),
    });

    const resposta = await request(novoApp()).get('/api/veiculos/placa/abc-1d23');

    expect(resposta.status).toBe(200);
    expect(resposta.body).toMatchObject({
      placa: 'ABC1D23',
      marca: 'Fiat',
      modelo: 'Ducato',
      ano: 2023,
      cor: 'Branca',
      combustivel: 'Diesel',
    });
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.simplesapi.com.br/v1/vehicle/plate',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer chave-teste',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ plate: 'ABC1D23' }),
      }),
    );
  });

  test.each([
    [404, 404, 'Nenhum veículo encontrado para a placa informada.'],
    [402, 402, 'Saldo insuficiente na conta da Simples API.'],
  ])('mapeia resposta externa %i para status %i', async (statusExterno, statusEsperado, erroEsperado) => {
    process.env.SIMPLES_API_KEY = 'chave-teste';
    global.fetch.mockResolvedValueOnce({ ok: false, status: statusExterno });

    const resposta = await request(novoApp()).get('/api/veiculos/placa/ABC1234');

    expect(resposta.status).toBe(statusEsperado);
    expect(resposta.body).toEqual({ erro: erroEsperado });
  });

  test('registra os dados opcionais de endereço e coordenadas do posto', async () => {
    const app = novoApp();
    const paciente = await criarPaciente(app, 'Paciente', '700000000000001');
    const veiculo = await criarVeiculo(app, 'AAA1A11', 10);
    const viagem = (await agendar(app, paciente.id, veiculo.id, 1)).body;

    const resposta = await request(app).post('/api/abastecimentos').send({
      viagemId: viagem.id,
      combustivel: 'Diesel S10',
      litros: 40,
      valorTotal: 240,
      posto: 'Posto Central',
      postoEndereco: 'Rua Principal, 10',
      postoLat: -6.45,
      postoLng: -36.18,
    });

    expect(resposta.status).toBe(201);
    expect(resposta.body).toMatchObject({
      posto: 'Posto Central',
      postoEndereco: 'Rua Principal, 10',
      postoLat: -6.45,
      postoLng: -36.18,
    });
  });
});
