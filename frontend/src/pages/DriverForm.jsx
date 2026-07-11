import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const emptyForm = { name: '', cpf: '', cnh_number: '', cnh_category: '', cnh_expiration: '', phone: '', email: '' };

export default function DriverForm() {
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [docPath, setDocPath] = useState(null);
  const [rawText, setRawText] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setError('');
    setOcrLoading(true);

    const data = new FormData();
    data.append('document', f);

    try {
      // Não definir Content-Type manualmente: o navegador precisa gerar o
      // boundary do multipart sozinho. Definir esse header à mão quebra o upload.
      const { data: result } = await api.post('/drivers/ocr', data);
      setDocPath(result.document_url);
      setRawText(result.raw_text);
      setForm((f) => ({
        ...f,
        cpf: result.cpf || f.cpf,
        cnh_number: result.cnh_number || f.cnh_number,
        cnh_category: result.cnh_category || f.cnh_category,
        cnh_expiration: result.cnh_expiration || f.cnh_expiration,
      }));
      if (!result.cpf && !result.cnh_number) {
        setError('O documento foi lido, mas nenhum campo foi reconhecido com confiança. Preencha manualmente.');
      }
    } catch (err) {
      console.error(err);
      const base = err.response?.data?.error || 'Não foi possível ler a CNH automaticamente.';
      const details = err.response?.data?.details;
      setError(details ? `${base} Detalhe: ${details}` : `${base} Preencha os campos manualmente.`);
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/drivers', { ...form, document_url: docPath, raw_text: rawText });
      navigate('/motoristas');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao salvar motorista.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <header className="mb-8">
        <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">03 · EQUIPE</p>
        <h2 className="font-display font-bold text-2xl text-asphalt-950">Cadastrar motorista</h2>
      </header>

      <div className="card p-6 mb-6">
        <label className="label">Foto da CNH</label>
        <p className="text-xs text-slate-450 mb-3">
          Envie uma foto (jpg, png) do documento — arquivos PDF não são aceitos pelo leitor automático.
          Os campos abaixo serão preenchidos automaticamente. Confira e corrija antes de salvar, pois a
          leitura por OCR pode conter erros.
        </p>
        <input
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="text-sm file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-asphalt-900 file:text-white file:text-sm file:font-medium hover:file:bg-asphalt-800"
        />
        {ocrLoading && <p className="text-xs text-signal-dark mt-3">Lendo documento, aguarde...</p>}
        {file && !ocrLoading && <p className="text-xs text-route-green mt-3">Documento processado: {file.name}</p>}
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="label">Nome completo *</label>
          <input required className="input" value={form.name} onChange={(e) => update('name', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">CPF</label>
            <input className="input font-mono" value={form.cpf} onChange={(e) => update('cpf', e.target.value)} />
          </div>
          <div>
            <label className="label">Nº Registro CNH</label>
            <input className="input font-mono" value={form.cnh_number} onChange={(e) => update('cnh_number', e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Categoria</label>
            <input className="input font-mono" value={form.cnh_category} onChange={(e) => update('cnh_category', e.target.value)} />
          </div>
          <div>
            <label className="label">Validade (DD/MM/AAAA)</label>
            <input className="input font-mono" value={form.cnh_expiration} onChange={(e) => update('cnh_expiration', e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Telefone</label>
            <input className="input" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" className="input" value={form.email} onChange={(e) => update('email', e.target.value)} />
          </div>
        </div>

        {error && <p className="text-route-red text-sm">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-signal">
            {saving ? 'Salvando...' : 'Salvar motorista'}
          </button>
          <button type="button" onClick={() => navigate('/motoristas')} className="btn-ghost">Cancelar</button>
        </div>
      </form>
    </div>
  );
}
