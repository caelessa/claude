import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const emptyForm = {
  plate: '', renavam: '', chassi: '', brand: '', model: '',
  manufacture_year: '', model_year: '', color: '', category: '', owner_name: '',
};

export default function VehicleForm() {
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
      const { data: result } = await api.post('/vehicles/ocr', data);
      setDocPath(result.document_url);
      setRawText(result.raw_text);
      setForm((f) => ({
        ...f,
        plate: result.plate || f.plate,
        renavam: result.renavam || f.renavam,
        chassi: result.chassi || f.chassi,
        manufacture_year: result.manufacture_year || f.manufacture_year,
        model_year: result.model_year || f.model_year,
        color: result.color || f.color,
        category: result.category || f.category,
      }));
      if (!result.plate && !result.renavam && !result.chassi) {
        setError('O documento foi lido, mas nenhum campo foi reconhecido com confiança. Preencha manualmente.');
      }
    } catch (err) {
      console.error(err);
      const base = err.response?.data?.error || 'Não foi possível ler o CRLV automaticamente.';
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
      await api.post('/vehicles', { ...form, document_url: docPath, raw_text: rawText });
      navigate('/veiculos');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao salvar veículo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <header className="mb-8">
        <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">02 · FROTA</p>
        <h2 className="font-display font-bold text-2xl text-asphalt-950">Cadastrar veículo</h2>
      </header>

      <div className="card p-6 mb-6">
        <label className="label">Foto do CRLV</label>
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
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Placa *</label>
            <input required className="input font-mono uppercase" value={form.plate} onChange={(e) => update('plate', e.target.value.toUpperCase())} />
          </div>
          <div>
            <label className="label">RENAVAM</label>
            <input className="input font-mono" value={form.renavam} onChange={(e) => update('renavam', e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Chassi</label>
          <input className="input font-mono" value={form.chassi} onChange={(e) => update('chassi', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Marca</label>
            <input className="input" value={form.brand} onChange={(e) => update('brand', e.target.value)} />
          </div>
          <div>
            <label className="label">Modelo</label>
            <input className="input" value={form.model} onChange={(e) => update('model', e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Ano fabricação</label>
            <input className="input font-mono" value={form.manufacture_year} onChange={(e) => update('manufacture_year', e.target.value)} />
          </div>
          <div>
            <label className="label">Ano modelo</label>
            <input className="input font-mono" value={form.model_year} onChange={(e) => update('model_year', e.target.value)} />
          </div>
          <div>
            <label className="label">Cor</label>
            <input className="input" value={form.color} onChange={(e) => update('color', e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Categoria</label>
            <input className="input" value={form.category} onChange={(e) => update('category', e.target.value)} />
          </div>
          <div>
            <label className="label">Proprietário</label>
            <input className="input" value={form.owner_name} onChange={(e) => update('owner_name', e.target.value)} />
          </div>
        </div>

        {error && <p className="text-route-red text-sm">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-signal">
            {saving ? 'Salvando...' : 'Salvar veículo'}
          </button>
          <button type="button" onClick={() => navigate('/veiculos')} className="btn-ghost">Cancelar</button>
        </div>
      </form>
    </div>
  );
}
