import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  JIGSAW_THEMES,
  JigsawImage,
  JigsawTheme,
} from '../../utils/jigsawEngine';
import {
  createJigsawImage,
  deleteJigsawImage,
  prepareUploadImagePair,
  toggleJigsawImageStatus,
  updateJigsawImage,
  validateImageFileClient,
} from '../../utils/jigsawApi';

interface JigsawAdminPanelProps {
  images: JigsawImage[];
  onImagesUpdated: (images: JigsawImage[]) => void;
  onBack: () => void;
}

export function JigsawAdminPanel({
  images,
  onImagesUpdated,
  onBack,
}: JigsawAdminPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [tema, setTema] = useState<JigsawTheme>('Animais');
  const [status, setStatus] = useState<'ativo' | 'inativo'>('ativo');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setNome('');
    setTema('Animais');
    setStatus('ativo');
    setPreviewUrl(null);
    setImageDataUrl(null);
    setThumbnailDataUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    const validationError = validateImageFileClient(file);
    if (validationError) {
      setError(validationError);
      e.target.value = '';
      return;
    }

    try {
      const prepared = await prepareUploadImagePair(file);
      setImageDataUrl(prepared.imageDataUrl);
      setThumbnailDataUrl(prepared.thumbnailDataUrl);
      setPreviewUrl(prepared.imageDataUrl);
      if (!nome.trim()) {
        const cleanBase = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanBase) setNome(cleanBase.slice(0, 64));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao processar arquivo de imagem.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedName = nome.trim();
    if (!trimmedName) {
      setError('Informe o nome da imagem.');
      return;
    }
    if (editingId === null && !imageDataUrl) {
      setError('Selecione um arquivo de imagem (JPG, JPEG, PNG ou WEBP).');
      return;
    }

    setSaving(true);
    try {
      if (editingId === null) {
        const res = await createJigsawImage({
          nome: trimmedName,
          tema,
          status,
          imageDataUrl: imageDataUrl!,
          thumbnailDataUrl: thumbnailDataUrl ?? undefined,
        });
        onImagesUpdated(res.images);
        resetForm();
        setNotice(`Imagem "${res.image.nome}" cadastrada com sucesso!`);
      } else {
        const res = await updateJigsawImage(editingId, {
          nome: trimmedName,
          tema,
          status,
          imageDataUrl: imageDataUrl ?? undefined,
          thumbnailDataUrl: thumbnailDataUrl ?? undefined,
        });
        onImagesUpdated(res.images);
        resetForm();
        setNotice(`Imagem "${res.image.nome}" atualizada com sucesso!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar imagem.');
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (img: JigsawImage) => {
    setEditingId(img.id);
    setNome(img.nome);
    setTema(img.tema);
    setStatus(img.status);
    setPreviewUrl(img.caminhoImagem);
    setImageDataUrl(null);
    setThumbnailDataUrl(null);
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (img: JigsawImage) => {
    setError(null);
    setNotice(null);
    const nextStatus = img.status === 'ativo' ? 'inativo' : 'ativo';
    try {
      const res = await toggleJigsawImageStatus(img.id, nextStatus);
      onImagesUpdated(res.images);
      setNotice(
        `Imagem "${img.nome}" marcada como ${nextStatus === 'ativo' ? 'ativa' : 'inativa'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar status.');
    }
  };

  const handleConfirmDelete = async (id: number) => {
    setError(null);
    setNotice(null);
    try {
      const res = await deleteJigsawImage(id);
      onImagesUpdated(res.images);
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
      setNotice('Imagem excluída com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir imagem.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 mb-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar ao início</span>
        </button>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
          Cadastro e Gestão de Imagens
        </h2>
        <p className="text-sm text-slate-600">
          Adicione novas imagens (JPG, JPEG, PNG ou WEBP), edite dados, ative/desative ou
          remova itens da galeria.
        </p>
      </div>

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            <span>{editingId === null ? 'Cadastrar Nova Imagem' : 'Editar Imagem'}</span>
          </h3>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancelar edição</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="jigsaw-admin-nome"
                className="block text-xs font-semibold text-slate-700"
              >
                Nome da imagem
              </label>
              <input
                id="jigsaw-admin-nome"
                type="text"
                maxLength={64}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Jardim das Borboletas"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="jigsaw-admin-tema"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Tema / Categoria
                </label>
                <select
                  id="jigsaw-admin-tema"
                  value={tema}
                  onChange={(e) => setTema(e.target.value as JigsawTheme)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  {JIGSAW_THEMES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="jigsaw-admin-status"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Status na galeria
                </label>
                <select
                  id="jigsaw-admin-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value === 'inativo' ? 'inativo' : 'ativo')
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  <option value="ativo">Ativo (disponível para jogar)</option>
                  <option value="inativo">Inativo (oculto na galeria)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="jigsaw-admin-file"
                className="block text-xs font-semibold text-slate-700"
              >
                Upload da imagem (JPG, JPEG, PNG ou WEBP · máx. 5 MB)
              </label>
              <label
                htmlFor="jigsaw-admin-file"
                className="flex items-center justify-center gap-2.5 w-full px-4 py-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-indigo-50/40 text-sm font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                <span>
                  {imageDataUrl
                    ? 'Imagem carregada — clique para trocar'
                    : editingId !== null
                      ? 'Clique para enviar uma nova imagem (opcional)'
                      : 'Selecionar arquivo de imagem'}
                </span>
              </label>
              <input
                ref={fileInputRef}
                id="jigsaw-admin-file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{notice}</span>
              </p>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                data-testid="jigsaw-admin-save-btn"
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-display text-sm font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'SALVANDO...' : 'SALVAR'}</span>
              </button>
            </div>
          </div>

          {/* Live Preview */}
          <div className="lg:col-span-5 space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              Pré-visualização
            </span>
            <div className="aspect-[4/3] w-full rounded-xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={nome || 'Pré-visualização da imagem'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-6 text-xs text-slate-500">
                  Selecione um arquivo JPG, PNG ou WEBP para visualizar como ficará no
                  quebra-cabeça.
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Registered Images List */}
      <section aria-label="Imagens cadastradas" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-950">
            Imagens cadastradas ({images.length})
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {images.map((img) => (
            <article
              key={img.id}
              data-testid={`jigsaw-admin-card-${img.id}`}
              className={`bg-white border rounded-2xl overflow-hidden flex flex-col ${
                img.status === 'inativo'
                  ? 'border-slate-200 opacity-75'
                  : 'border-slate-200'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden relative">
                <img
                  src={img.caminhoMiniatura || img.caminhoImagem}
                  alt={img.nome}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${
                    img.status === 'inativo' ? 'grayscale' : ''
                  }`}
                />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-950 truncate">
                    {img.nome}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                    <span>{img.tema}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        img.status === 'ativo'
                          ? 'font-semibold text-emerald-700'
                          : 'font-semibold text-amber-700'
                      }
                    >
                      {img.status === 'ativo' ? 'Ativo' : 'Inativo'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(img.dataCadastro).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>

                {confirmDeleteId === img.id ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <span className="text-xs font-semibold text-red-700">
                      Excluir esta imagem?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Não
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(img.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Sim, excluir
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => startEditing(img)}
                      aria-label={`Editar imagem ${img.nome}`}
                      className="flex-1 py-2 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(img)}
                      aria-label={
                        img.status === 'ativo'
                          ? `Desativar imagem ${img.nome}`
                          : `Ativar imagem ${img.nome}`
                      }
                      className="flex-1 py-2 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {img.status === 'ativo' ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Desativar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ativar</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(img.id)}
                      aria-label={`Excluir imagem ${img.nome}`}
                      className="p-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
