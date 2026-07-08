import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Ban, CreditCard, Database, DollarSign, ImagePlus, RefreshCw, Users } from 'lucide-react';
import './styles.css';

const API_URL = import.meta.env.VITE_API_URL || 'https://crietec-filter-api.onrender.com';

function App() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newFilter, setNewFilter] = useState({ name: '', category: 'Geral', prompt: '', isPremium: false });
  const [adminKey, setAdminKey] = useState(() => window.localStorage.getItem('crietec_admin_key') || '');
  const [adminError, setAdminError] = useState('');

  function adminHeaders(extraHeaders = {}) {
    return { 'x-admin-key': adminKey, ...extraHeaders };
  }

  async function loadOverview() {
    if (!adminKey.trim()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setAdminError('');
    try {
      const response = await fetch(`${API_URL}/admin/overview`, { headers: adminHeaders() });
      const data = await response.json();
      if (!response.ok) {
        setAdminError(data?.error || 'Nao foi possivel acessar o painel.');
        setOverview(null);
        return;
      }
      window.localStorage.setItem('crietec_admin_key', adminKey);
      setOverview(data);
    } finally {
      setLoading(false);
    }
  }

  async function updateUserCredits(userId, amount) {
    await fetch(`${API_URL}/admin/users/${userId}/credits`, {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ amount })
    });
    await loadOverview();
  }

  async function toggleUserBlock(user) {
    await fetch(`${API_URL}/admin/users/${user.id}/block`, {
      method: 'PATCH',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ isBlocked: !user.isBlocked })
    });
    await loadOverview();
  }

  async function createFilter(event) {
    event.preventDefault();
    if (!newFilter.name.trim() || !newFilter.prompt.trim()) return;
    await fetch(`${API_URL}/admin/filters`, {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...newFilter, isActive: true })
    });
    setNewFilter({ name: '', category: 'Geral', prompt: '', isPremium: false });
    await loadOverview();
  }

  async function updateFilter(filterId, patch) {
    await fetch(`${API_URL}/admin/filters/${filterId}`, {
      method: 'PATCH',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(patch)
    });
    await loadOverview();
  }

  function submitAdminKey(event) {
    event.preventDefault();
    window.localStorage.setItem('crietec_admin_key', adminKey);
    loadOverview();
  }

  useEffect(() => {
    loadOverview();
  }, []);

  const stats = overview?.stats || {};
  const users = overview?.users || [];
  const generations = overview?.generations || [];
  const payments = overview?.payments || [];
  const filters = overview?.filters || [];
  const adminLogs = overview?.adminLogs || [];
  const reports = overview?.reports || {};
  const productionChecklist = overview?.productionChecklist || { items: [] };
  const providerReport = Object.entries(reports.generationsByProvider || {})
    .map(([provider, total]) => provider + ': ' + total)
    .join(' | ') || 'Sem geracoes';

  if (!overview && !loading) {
    return (
      <main className="admin-login">
        <form className="login-panel" onSubmit={submitAdminKey}>
          <img className="login-logo" src="/logo.png" alt="CrieteC Filter" />
          <h1>Acesso administrativo</h1>
          <input
            type="password"
            placeholder="Chave ADMIN_API_KEY"
            value={adminKey}
            onChange={(event) => setAdminKey(event.target.value)}
          />
          {adminError && <p className="error-text">{adminError}</p>}
          <button type="submit">Entrar</button>
        </form>
      </main>
    );
  }

  return (
    <main className="page">
      <aside className="sidebar">
        <img className="brand-logo" src="/logo.png" alt="CrieteC Filter" />
        <strong>CrieteC Filter</strong>
        <span>Admin</span>
        <nav>
          <a>Usuarios</a>
          <a>Geracoes</a>
          <a>Uso gratuito</a>
          <a>Filtros prontos</a>
        </nav>
      </aside>
      <section className="workspace">
        <header className="topbar">
          <div>
            <h1>Painel administrativo</h1>
            <p>Controle operacional do MVP.</p>
          </div>
          <button onClick={loadOverview}><RefreshCw size={18} /> Atualizar</button>
        </header>

        <section className="stats">
          <Metric icon={<Users />} label="Usuarios" value={stats.totalUsers || 0} />
          <Metric icon={<Ban />} label="Bloqueados" value={stats.blockedUsers || 0} />
          <Metric icon={<ImagePlus />} label="Filtros gerados" value={stats.totalGenerations || 0} />
          <Metric icon={<CreditCard />} label="Modo" value="Gratis" />
          <Metric icon={<DollarSign />} label="Receita" value="R$ 0,00" />
          <Metric icon={<Database />} label="Dados" value={stats.storageMode || 'local'} />
        </section>

        {loading ? <p>Carregando...</p> : (
          <div className="grid">
            <Panel title="Usuarios cadastrados">
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  onToggleBlock={() => toggleUserBlock(user)}
                />
              ))}
            </Panel>
            <Panel title="Geracoes">
              {generations.length === 0 && <p className="muted">Nenhuma geracao ainda.</p>}
              {generations.map((item) => (
                <Row key={item.id} title={item.prompt} detail={`${item.status} - gratis - ${item.provider}`} />
              ))}
            </Panel>
            <Panel title="Filtros prontos">
              <form className="filter-form" onSubmit={createFilter}>
                <input placeholder="Nome" value={newFilter.name} onChange={(event) => setNewFilter({ ...newFilter, name: event.target.value })} />
                <input placeholder="Categoria" value={newFilter.category} onChange={(event) => setNewFilter({ ...newFilter, category: event.target.value })} />
                <textarea placeholder="Prompt base" value={newFilter.prompt} onChange={(event) => setNewFilter({ ...newFilter, prompt: event.target.value })} />
                <button type="submit" className="small-button">Criar filtro</button>
              </form>
              {filters.map((filter) => (
                <FilterRow
                  key={filter.id}
                  filter={filter}
                  onToggleActive={() => updateFilter(filter.id, { isActive: filter.isActive === false })}
                />
              ))}
            </Panel>
            <Panel title="Relatorios">
              <Row title="Receita" detail="R$ 0,00" />
              <Row title="Modo do app" detail="Gratuito" />
              <Row title="Geracoes" detail={reports.totalGenerations || 0} />
              <Row title="Custo IA estimado" detail={`R$ ${Number(reports.estimatedAiCost || 0).toFixed(2)}`} />

              <Row title="Provedores" detail={providerReport} />
            </Panel>
            <Panel title="Auditoria">
              {adminLogs.length === 0 && <p className="muted">Nenhuma acao registrada ainda.</p>}
              {adminLogs.slice(0, 12).map((log) => (
                <Row key={log.id} title={log.action} detail={`${new Date(log.createdAt).toLocaleString()} - ${JSON.stringify(log.metadata || {})}`} />
              ))}
            </Panel>
            <Panel title="Custos e limites">
              <Row title="Acesso" detail="Gratuito para todos os usuarios" />
              <Row title="Consumo" detail="Sem cobranca por filtro" />
              <Row title="Modo IA" detail={stats.aiCostMode || 'carregando'} />
              <Row title="Seguranca" detail="Chaves secretas somente no backend" />
            </Panel>
            <Panel title="Publicacao">
              <Row title="Progresso producao" detail={`${productionChecklist.completed || 0}/${productionChecklist.total || 0} itens - ${productionChecklist.percent || 0}%`} />
              <Row title="Modo de dados" detail={productionChecklist.mode || 'local'} />
              {(productionChecklist.items || []).map((item) => (
                <Row key={item.id} title={`${item.ok ? 'OK' : 'Pendente'} - ${item.label}`} detail={item.detail} />
              ))}
            </Panel>
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({ icon, label, value }) {
  return <article className="metric">{icon}<span>{label}</span><strong>{value}</strong></article>;
}

function Panel({ title, children }) {
  return <section className="panel"><h2>{title}</h2>{children}</section>;
}

function UserRow({ user, onToggleBlock }) {
  return (
    <div className="row user-row">
      <div>
        <strong>{user.name}</strong>
        <span>{user.email} - plano gratuito {user.isBlocked ? '- bloqueado' : ''}</span>
      </div>
      <div className="actions">
        <button className={user.isBlocked ? 'small-button' : 'small-button danger-button'} onClick={onToggleBlock}>
          {user.isBlocked ? 'Desbloquear' : 'Bloquear'}
        </button>
      </div>
    </div>
  );
}

function FilterRow({ filter, onToggleActive }) {
  return (
    <div className="row user-row">
      <div>
        <strong>{filter.name}</strong>
        <span>{filter.category} - gratis - {filter.isActive === false ? 'inativo' : 'ativo'}</span>
      </div>
      <div className="actions">
        <button className={filter.isActive === false ? 'small-button' : 'small-button muted-button'} onClick={onToggleActive}>
          {filter.isActive === false ? 'Ativar' : 'Desativar'}
        </button>
      </div>
    </div>
  );
}

function Row({ title, detail }) {
  return <div className="row"><strong>{title}</strong><span>{detail}</span></div>;
}

createRoot(document.getElementById('root')).render(<App />);