import { useEffect, useState } from 'react';
import axios from 'axios';
import { FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import PageHeader from './components/PageHeader';
import './Abastecimento.css';

const COMBUSTIVEIS = ['Gasolina comum', 'Etanol', 'Diesel comum', 'Diesel S10', 'GNV'];
const FORM_VAZIO = {
  viagemId: '',
  combustivel: '',
  litros: '',
  valorTotal: '',
  kmAbastecimento: '',
  posto: '',
  postoEndereco: '',
  postoLat: '',
  postoLng: '',
};

function formatarData(data) {
  if (!data) return '—';
  const [ano, mes, dia] = String(data).split('-');
  return `${dia}/${mes}/${ano}`;
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarNumero(valor) {
  return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function Abastecimento() {
  const [saidas, setSaidas] = useState([]);
  const [abastecimentos, setAbastecimentos] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [mensagem, setMensagem] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [capturandoLocalizacao, setCapturandoLocalizacao] = useState(false);
  const [erroLocalizacao, setErroLocalizacao] = useState('');
  const [mostrarMapaPosto, setMostrarMapaPosto] = useState(false);

  async function carregar() {
    try {
      const [respSaidas, respLista] = await Promise.all([
        axios.get('http://localhost:3333/api/abastecimentos/saidas'),
        axios.get('http://localhost:3333/api/abastecimentos'),
      ]);
      setSaidas(respSaidas.data);
      setAbastecimentos(respLista.data);
    } catch (err) {
      setMensagem({
        tipo: 'erro',
        texto: 'Não foi possível carregar os dados. Verifique se o backend está rodando.',
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function alterar(e) {
    const { name, value } = e.target;
    setForm((atual) => ({ ...atual, [name]: value }));
    if (name === 'posto') setErroLocalizacao('');
  }

  function usarLocalizacaoAtual() {
    if (!navigator.geolocation) {
      setErroLocalizacao('Este navegador não oferece suporte à geolocalização. Você pode informar o posto manualmente.');
      return;
    }

    setCapturandoLocalizacao(true);
    setErroLocalizacao('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((atual) => ({
          ...atual,
          postoLat: coords.latitude,
          postoLng: coords.longitude,
        }));
        setMostrarMapaPosto(true);
        setCapturandoLocalizacao(false);
      },
      (erro) => {
        setErroLocalizacao(
          erro.code === erro.PERMISSION_DENIED
            ? 'Permissão de localização negada. Você pode informar o posto manualmente.'
            : 'Não foi possível obter sua localização. Verifique as permissões do navegador ou informe o posto manualmente.',
        );
        setCapturandoLocalizacao(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function registrar(e) {
    e.preventDefault();
    setMensagem(null);
    setSalvando(true);
    try {
      await axios.post('http://localhost:3333/api/abastecimentos', form);
      setForm(FORM_VAZIO);
      setMensagem({ tipo: 'sucesso', texto: 'Abastecimento registrado.' });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'erro',
        texto: err.response?.data?.erro || 'Erro ao registrar o abastecimento.',
      });
    } finally {
      setSalvando(false);
    }
  }

  const totalLitros = abastecimentos.reduce((total, a) => total + a.litros, 0);
  const totalValor = abastecimentos.reduce((total, a) => total + a.valorTotal, 0);
  const incompleto = !form.viagemId || !form.combustivel || !form.litros || !form.valorTotal;

  return (
    <div>
      <PageHeader
        titulo="Abastecimento"
        subtitulo="Registre o combustível colocado nos veículos durante as saídas."
      />

      <form className="abast-card" onSubmit={registrar}>
        <span className="abast-secao">Novo abastecimento</span>

        {!carregando && saidas.length === 0 && (
          <div className="abast-aviso">
            Para registrar um abastecimento, agende antes uma viagem em "Agendar viagem".
          </div>
        )}

        <div className="abast-grid">
          <div className="abast-cheio">
            <label htmlFor="viagemId">Saída *</label>
            <select id="viagemId" name="viagemId" value={form.viagemId} onChange={alterar}>
              <option value="">Selecione a saída</option>
              {saidas.map((s) => (
                <option key={s.viagemId} value={s.viagemId}>
                  {formatarData(s.data)} {s.hora} · {s.veiculoDescricao} · {s.destino}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="combustivel">Combustível *</label>
            <select id="combustivel" name="combustivel" value={form.combustivel} onChange={alterar}>
              <option value="">Selecione</option>
              {COMBUSTIVEIS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="litros">Litros *</label>
            <input id="litros" name="litros" type="number" min="0" step="0.01" placeholder="Ex.: 45,50"
              value={form.litros} onChange={alterar} />
          </div>

          <div>
            <label htmlFor="valorTotal">Valor total (R$) *</label>
            <input id="valorTotal" name="valorTotal" type="number" min="0" step="0.01" placeholder="Ex.: 280,00"
              value={form.valorTotal} onChange={alterar} />
          </div>

          <div>
            <label htmlFor="kmAbastecimento">Km no abastecimento (opcional)</label>
            <input id="kmAbastecimento" name="kmAbastecimento" type="number" min="0" step="1" placeholder="Ex.: 45060"
              value={form.kmAbastecimento} onChange={alterar} />
          </div>

          <div className="abast-cheio">
            <label htmlFor="posto">Posto (opcional)</label>
            <input id="posto" name="posto" type="text" maxLength="80" placeholder="Ex.: Posto Central, Frei Martinho - PB"
              value={form.posto} onChange={alterar} />
            <div className="abast-acoes-posto">
              <button type="button" onClick={usarLocalizacaoAtual} disabled={capturandoLocalizacao}>
                {capturandoLocalizacao ? 'Obtendo localização...' : 'Usar localização atual'}
              </button>
              <button
                type="button"
                onClick={() => setMostrarMapaPosto((atual) => !atual)}
                disabled={!form.posto.trim() && (form.postoLat === '' || form.postoLng === '')}
              >
                {mostrarMapaPosto ? 'Ocultar mapa' : 'Ver no mapa'}
              </button>
              {erroLocalizacao && <span role="status">{erroLocalizacao}</span>}
            </div>
            {mostrarMapaPosto && (form.posto.trim() || (form.postoLat !== '' && form.postoLng !== '')) && (
              <div className="abast-posto-selecionado">
                {form.postoEndereco && <p>{form.postoEndereco}</p>}
                <iframe
                  title={`Mapa de ${form.posto || 'posto selecionado'}`}
                  src={form.postoLat !== '' && form.postoLng !== ''
                    ? `https://maps.google.com/maps?q=${form.postoLat},${form.postoLng}&z=15&output=embed`
                    : `https://maps.google.com/maps?q=${encodeURIComponent(`${form.posto} Frei Martinho PB`)}&z=15&output=embed`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>
        </div>

        <div className="abast-rodape">
          {mensagem && (
            <div className={`abast-alerta ${mensagem.tipo}`}>
              {mensagem.tipo === 'sucesso' ? <FiCheckCircle /> : <FiAlertCircle />}
              {mensagem.texto}
            </div>
          )}
          <button type="submit" disabled={incompleto || salvando}>
            {salvando ? 'Salvando...' : 'Registrar abastecimento'}
          </button>
        </div>
      </form>

      <div className="abast-card">
        <div className="abast-titulo-lista">
          <span className="abast-secao">Abastecimentos registrados</span>
          <span className="abast-contador">{abastecimentos.length} registro(s)</span>
        </div>

        {!carregando && abastecimentos.length === 0 && (
          <div className="abast-vazio">Nenhum abastecimento registrado ainda.</div>
        )}

        {abastecimentos.length > 0 && (
          <>
            <div className="abast-tabela-wrapper">
              <table className="abast-tabela">
                <thead>
                  <tr>
                    <th>Saída</th>
                    <th>Veículo</th>
                    <th>Combustível</th>
                    <th>Litros</th>
                    <th>Valor total</th>
                    <th>R$ / litro</th>
                    <th>Km</th>
                    <th>Posto</th>
                  </tr>
                </thead>
                <tbody>
                  {abastecimentos.map((a) => (
                    <tr key={a.id}>
                      <td>
                        {formatarData(a.data)}
                        <small>{a.hora}</small>
                      </td>
                      <td>{a.veiculoDescricao}</td>
                      <td>{a.combustivel}</td>
                      <td>{formatarNumero(a.litros)} L</td>
                      <td>{formatarMoeda(a.valorTotal)}</td>
                      <td>{formatarMoeda(a.precoLitro)}</td>
                      <td>{a.kmAbastecimento !== null ? Number(a.kmAbastecimento).toLocaleString('pt-BR') : '—'}</td>
                      <td>
                        {a.posto || '—'}
                        {a.postoLat !== null && a.postoLat !== undefined && a.postoLat !== ''
                          && a.postoLng !== null && a.postoLng !== undefined && a.postoLng !== '' ? (
                          <a
                            className="abast-link-mapa"
                            href={`https://www.google.com/maps?q=${a.postoLat},${a.postoLng}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Ver no mapa
                          </a>
                        ) : a.posto ? (
                          <a
                            className="abast-link-mapa"
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.posto)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Ver no mapa
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="abast-total">
              Total registrado: {formatarNumero(totalLitros)} L · {formatarMoeda(totalValor)}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
