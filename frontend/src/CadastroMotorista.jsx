import { useEffect, useState } from 'react';
import axios from 'axios';
import { FiAlertCircle, FiCheckCircle, FiUserCheck } from 'react-icons/fi';
import PageHeader from './components/PageHeader';
import './CadastroPaciente.css';
import './CadastroVeiculo.css';
import './CadastroMotorista.css';

const formularioInicial = {
  nome: '',
  cpf: '',
  cnh: '',
  categoriaCnh: '',
  telefone: '',
  situacao: 'Ativo',
};

export default function CadastroMotorista() {
  const [form, setForm] = useState(formularioInicial);
  const [motoristas, setMotoristas] = useState([]);
  const [mensagem, setMensagem] = useState(null);

  async function carregarMotoristas() {
    try {
      const resposta = await axios.get('http://localhost:3333/api/motoristas');
      setMotoristas(resposta.data);
    } catch {
      setMensagem({ texto: 'Não foi possível carregar os motoristas cadastrados.', tipo: 'erro' });
    }
  }

  useEffect(() => {
    carregarMotoristas();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((atual) => ({ ...atual, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMensagem(null);
    try {
      const resposta = await axios.post('http://localhost:3333/api/motoristas', form);
      setMotoristas((atuais) => [resposta.data, ...atuais]);
      setForm(formularioInicial);
      setMensagem({ texto: 'Motorista cadastrado com sucesso!', tipo: 'sucesso' });
    } catch (err) {
      setMensagem({ texto: err.response?.data?.erro || 'Erro ao cadastrar motorista.', tipo: 'erro' });
    }
  }

  return (
    <div>
      <PageHeader titulo="Cadastrar Motorista" subtitulo="Registre os motoristas responsáveis pelo transporte." />

      <form onSubmit={handleSubmit} className="form-card">
        <div className="form-section">
          <span className="section-label">Identificação do motorista</span>
          <div className="form-grid">
            <div>
              <label htmlFor="nome">Nome *</label>
              <input id="nome" name="nome" value={form.nome} onChange={handleChange} required placeholder="Nome completo" />
            </div>
            <div>
              <label htmlFor="cnh">CNH *</label>
              <input id="cnh" name="cnh" value={form.cnh} onChange={handleChange} required placeholder="Número da CNH" />
            </div>
            <div>
              <label htmlFor="categoriaCnh">Categoria da CNH</label>
              <select id="categoriaCnh" name="categoriaCnh" value={form.categoriaCnh} onChange={handleChange}>
                <option value="">Selecione</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
                <option value="E">E</option>
              </select>
            </div>
            <div>
              <label htmlFor="cpf">CPF</label>
              <input id="cpf" name="cpf" value={form.cpf} onChange={handleChange} placeholder="000.000.000-00" />
            </div>
            <div>
              <label htmlFor="telefone">Telefone</label>
              <input id="telefone" name="telefone" type="tel" value={form.telefone} onChange={handleChange} placeholder="(00) 00000-0000" />
            </div>
            <div>
              <label htmlFor="situacao">Situação</label>
              <select id="situacao" name="situacao" value={form.situacao} onChange={handleChange}>
                <option value="Ativo">Ativo</option>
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
          <button type="submit">Cadastrar Motorista</button>
        </div>
      </form>

      <section className="motoristas-section" aria-labelledby="motoristas-titulo">
        <div className="motoristas-heading">
          <h3 id="motoristas-titulo">Motoristas cadastrados</h3>
          <span>{motoristas.length} {motoristas.length === 1 ? 'motorista' : 'motoristas'}</span>
        </div>
        {motoristas.length ? (
          <div className="motoristas-table-wrap">
            <table className="motoristas-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>CNH</th>
                  <th>Categoria</th>
                  <th>Telefone</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {motoristas.map((motorista) => (
                  <tr key={motorista.id}>
                    <td><strong>{motorista.nome}</strong></td>
                    <td className="motorista-cnh">{motorista.cnh}</td>
                    <td>{motorista.categoriaCnh || '—'}</td>
                    <td>{motorista.telefone || '—'}</td>
                    <td><span className={`situacao-badge ${motorista.situacao.toLowerCase()}`}>{motorista.situacao}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="motoristas-empty">
            <FiUserCheck aria-hidden="true" />
            <p>Nenhum motorista cadastrado.</p>
          </div>
        )}
      </section>
    </div>
  );
}
