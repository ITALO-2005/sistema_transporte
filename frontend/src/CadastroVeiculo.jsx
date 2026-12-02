import { useEffect, useState } from 'react';
import axios from 'axios';
import { FiAlertCircle, FiCheckCircle, FiTruck } from 'react-icons/fi';
import PageHeader from './components/PageHeader';
import './CadastroPaciente.css';
import './CadastroVeiculo.css';

const formularioInicial = {
  placa: '',
  tipo: '',
  marca: '',
  modelo: '',
  ano: '',
  capacidade: '',
  situacao: 'Ativo',
};

export default function CadastroVeiculo() {
  const [form, setForm] = useState(formularioInicial);
  const [veiculos, setVeiculos] = useState([]);
  const [mensagem, setMensagem] = useState(null);
  const [marcas, setMarcas] = useState([]);
  const [modelos, setModelos] = useState([]);
  const [facetas, setFacetas] = useState({ carrocerias: [], anos: [] });
  const [marcaSelecionada, setMarcaSelecionada] = useState('');
  const [modeloSelecionado, setModeloSelecionado] = useState('');
  const [catalogoCarregando, setCatalogoCarregando] = useState(false);
  const [erroCatalogo, setErroCatalogo] = useState('');
  const [consultandoPlaca, setConsultandoPlaca] = useState(false);
  const [mensagemPlaca, setMensagemPlaca] = useState(null);

  useEffect(() => {
    axios.get('http://localhost:3333/api/veiculos/catalogo/marcas')
      .then((resposta) => setMarcas(resposta.data))
      .catch(() => setErroCatalogo('Catálogo indisponível. Você pode preencher os dados manualmente.'));
  }, []);

  async function carregarVeiculos() {
    try {
      const resposta = await axios.get('http://localhost:3333/api/veiculos');
      setVeiculos(resposta.data);
    } catch {
      setMensagem({ texto: 'Não foi possível carregar os veículos cadastrados.', tipo: 'erro' });
    }
  }

  useEffect(() => {
    carregarVeiculos();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === 'placa' ? value.toUpperCase() : value });
    if (name === 'placa') setMensagemPlaca(null);
  }

  async function buscarPlaca() {
    setMensagemPlaca(null);
    setConsultandoPlaca(true);
    try {
      const resposta = await axios.get(
        `http://localhost:3333/api/veiculos/placa/${encodeURIComponent(form.placa)}`,
      );
      setForm((atual) => ({
        ...atual,
        ...(resposta.data.marca ? { marca: resposta.data.marca } : {}),
        ...(resposta.data.modelo ? { modelo: resposta.data.modelo } : {}),
        ...(resposta.data.ano ? { ano: String(resposta.data.ano) } : {}),
      }));
      setMensagemPlaca({ tipo: 'sucesso', texto: 'Dados do veículo preenchidos pela placa.' });
    } catch (err) {
      setMensagemPlaca({
        tipo: 'erro',
        texto: err.response?.data?.erro || 'Não foi possível consultar a placa. Você pode preencher os dados manualmente.',
      });
    } finally {
      setConsultandoPlaca(false);
    }
  }

  async function selecionarMarca(e) {
    const make = e.target.value;
    setMarcaSelecionada(make);
    setModeloSelecionado('');
    setModelos([]);
    setFacetas({ carrocerias: [], anos: [] });
    setErroCatalogo('');
    if (!make) return;

    setForm((atual) => ({ ...atual, marca: make }));
    setCatalogoCarregando(true);
    try {
      const resposta = await axios.get('http://localhost:3333/api/veiculos/catalogo/modelos', { params: { make } });
      setModelos(resposta.data.modelos || []);
      setFacetas({ carrocerias: resposta.data.carrocerias || [], anos: resposta.data.anos || [] });
    } catch {
      setErroCatalogo('Não foi possível carregar os modelos. Você pode preencher os dados manualmente.');
    } finally {
      setCatalogoCarregando(false);
    }
  }

  async function selecionarModelo(e) {
    const model = e.target.value;
    setModeloSelecionado(model);
    if (!model) return;

    setForm((atual) => ({ ...atual, marca: marcaSelecionada, modelo: model }));
    setCatalogoCarregando(true);
    setErroCatalogo('');
    try {
      const resposta = await axios.get('http://localhost:3333/api/veiculos/catalogo/detalhes', {
        params: { make: marcaSelecionada, model },
      });
      const carrocerias = resposta.data.carrocerias || facetas.carrocerias;
      const anos = resposta.data.anos || facetas.anos;
      const carroceria = String(carrocerias[0] || '').toLowerCase();
      const tipo = carroceria.includes('van') ? 'Van'
        : carroceria.includes('mini') && carroceria.includes('bus') ? 'Micro-ônibus'
          : carroceria.includes('bus') || carroceria.includes('ônibus') || carroceria.includes('onibus') ? 'Ônibus'
          : carroceria.includes('ambulance') || carroceria.includes('ambulância') ? 'Ambulância'
            : carroceria.includes('truck') || carroceria.includes('pickup') ? 'Outro'
              : ['car', 'sedan', 'coupe', 'hatchback', 'wagon', 'suv'].some((tipoCarro) => carroceria.includes(tipoCarro)) ? 'Carro' : '';
      const ano = [...anos].sort((a, b) => Number(b) - Number(a))[0];
      setForm((atual) => ({
        ...atual,
        marca: marcaSelecionada,
        modelo: model,
        ...(tipo ? { tipo } : {}),
        ...(ano ? { ano: String(ano) } : {}),
      }));
      setFacetas({ carrocerias, anos });
    } catch {
      setErroCatalogo('Modelo selecionado; não foi possível sugerir tipo e ano. Você pode informá-los manualmente.');
    } finally {
      setCatalogoCarregando(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMensagem(null);
    try {
      const resposta = await axios.post('http://localhost:3333/api/veiculos', form);
      setVeiculos((atuais) => [resposta.data, ...atuais]);
      setForm(formularioInicial);
      setMensagem({ texto: 'Veículo cadastrado com sucesso!', tipo: 'sucesso' });
    } catch (err) {
      setMensagem({ texto: err.response?.data?.erro || 'Erro ao cadastrar veículo.', tipo: 'erro' });
    }
  }

  return (
    <div>
      <PageHeader titulo="Cadastrar Veículo" subtitulo="Registre os veículos utilizados no transporte sanitário." />

      <form onSubmit={handleSubmit} className="form-card">
        <div className="form-section">
          <span className="section-label">Identificação do veículo</span>
          <div className="catalogo-veiculos">
            <p>Busca assistida no catálogo <span>(opcional)</span></p>
            <div className="catalogo-veiculos-grid">
              <div>
                <label htmlFor="catalogoMarca">Marca do catálogo</label>
                <select id="catalogoMarca" value={marcaSelecionada} onChange={selecionarMarca}>
                  <option value="">Selecione uma marca</option>
                  {marcas.map((marca) => <option key={marca} value={marca}>{marca}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="catalogoModelo">Modelo do catálogo</label>
                <select id="catalogoModelo" value={modeloSelecionado} onChange={selecionarModelo} disabled={!marcaSelecionada || catalogoCarregando}>
                  <option value="">{catalogoCarregando ? 'Carregando...' : 'Selecione um modelo'}</option>
                  {modelos.map((modelo) => <option key={modelo} value={modelo}>{modelo}</option>)}
                </select>
              </div>
            </div>
            {erroCatalogo && <p className="catalogo-veiculos-aviso" role="status">{erroCatalogo}</p>}
            {!!facetas.anos.length && <small>O catálogo informa anos e carrocerias disponíveis; os campos abaixo continuam editáveis.</small>}
          </div>
          <div className="form-grid">
            <div>
              <label htmlFor="placa">Placa *</label>
              <div className="placa-consulta">
                <input id="placa" name="placa" value={form.placa} onChange={handleChange} required maxLength="7" placeholder="ABC1D23" />
                <button type="button" onClick={buscarPlaca} disabled={consultandoPlaca || !form.placa.trim()}>
                  {consultandoPlaca ? 'Buscando...' : 'Buscar placa'}
                </button>
              </div>
              {mensagemPlaca && (
                <p className={`placa-consulta-mensagem ${mensagemPlaca.tipo}`} role="status">
                  {mensagemPlaca.texto}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="tipo">Tipo de veículo *</label>
              <select id="tipo" name="tipo" value={form.tipo} onChange={handleChange} required>
                <option value="">Selecione</option>
                <option value="Carro">Carro</option>
                <option value="Van">Van</option>
                <option value="Micro-ônibus">Micro-ônibus</option>
                <option value="Ônibus">Ônibus</option>
                <option value="Ambulância">Ambulância</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div>
              <label htmlFor="marca">Marca *</label>
              <input id="marca" name="marca" value={form.marca} onChange={handleChange} required placeholder="Ex.: Fiat" />
            </div>
            <div>
              <label htmlFor="modelo">Modelo *</label>
              <input id="modelo" name="modelo" value={form.modelo} onChange={handleChange} required placeholder="Ex.: Ducato" />
            </div>
            <div>
              <label htmlFor="ano">Ano *</label>
              <input id="ano" name="ano" type="number" min="1900" max={new Date().getFullYear() + 1} value={form.ano} onChange={handleChange} required placeholder="2024" />
            </div>
            <div>
              <label htmlFor="capacidade">Capacidade de passageiros *</label>
              <input id="capacidade" name="capacidade" type="number" min="1" value={form.capacidade} onChange={handleChange} required placeholder="Ex.: 15" />
            </div>
            <div>
              <label htmlFor="situacao">Situação</label>
              <select id="situacao" name="situacao" value={form.situacao} onChange={handleChange}>
                <option value="Ativo">Ativo</option>
                <option value="Em manutenção">Em manutenção</option>
                <option value="Inativo">Inativo</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-footer">
          {mensagem && (
            <div className={`alert ${mensagem.tipo}`} role="status">
              {mensagem.tipo === 'sucesso' ? <FiCheckCircle /> : <FiAlertCircle />}
              {mensagem.texto}
            </div>
          )}
          <button type="submit">Cadastrar Veículo</button>
        </div>
      </form>

      <section className="veiculos-section" aria-labelledby="veiculos-titulo">
        <div className="veiculos-heading">
          <h3 id="veiculos-titulo">Veículos cadastrados</h3>
          <span>{veiculos.length} {veiculos.length === 1 ? 'veículo' : 'veículos'}</span>
        </div>
        {veiculos.length ? (
          <div className="veiculos-table-wrap">
            <table className="veiculos-table">
              <thead>
                <tr>
                  <th>Veículo</th>
                  <th>Placa</th>
                  <th>Tipo</th>
                  <th>Ano</th>
                  <th>Capacidade</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {veiculos.map((veiculo) => (
                  <tr key={veiculo.id}>
                    <td><strong>{veiculo.marca} {veiculo.modelo}</strong></td>
                    <td className="veiculo-placa">{veiculo.placa}</td>
                    <td>{veiculo.tipo}</td>
                    <td>{veiculo.ano}</td>
                    <td>{veiculo.capacidade} passageiros</td>
                    <td><span className={`situacao-badge ${veiculo.situacao.toLowerCase().replaceAll(' ', '-')}`}>{veiculo.situacao}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="veiculos-empty">
            <FiTruck aria-hidden="true" />
            <p>Nenhum veículo cadastrado.</p>
          </div>
        )}
      </section>
    </div>
  );
}