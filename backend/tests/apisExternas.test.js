const { request, novoApp, criarPaciente, criarVeiculo, agendar } = require('./ajuda');

describe('APIs externas', () => {
  const fetchOriginal = global.fetch;
  const apiNinjasOriginal = process.env.API_NINJAS_KEY;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = fetchOriginal;
    if (apiNinjasOriginal === undefined) delete process.env.API_NINJAS_KEY;
    else process.env.API_NINJAS_KEY = apiNinjasOriginal;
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
