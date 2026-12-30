import { CATEGORIAS, CIDADE } from "./busca";
import imobiliarias from "./imobiliarias";
import { semAcento } from "./normalizar";
import coletores from "./plataformas";

/**
 * A Cloudflare da Simob devolve 403 para os IPs da Vercel, mas a API aceita
 * CORS de qualquer origem: essas imobiliárias são consultadas pelo navegador.
 */
const PLATAFORMAS_NO_NAVEGADOR = ["simob"];

export const imobiliariasNoServidor = imobiliarias.filter(
  (i) => !PLATAFORMAS_NO_NAVEGADOR.includes(i.plataforma),
);
export const imobiliariasNoNavegador = imobiliarias.filter((i) =>
  PLATAFORMAS_NO_NAVEGADOR.includes(i.plataforma),
);

const cidadeBuscada = semAcento(CIDADE);
const naBusca = (imovel) =>
  CATEGORIAS.includes(imovel.categoria) &&
  semAcento(imovel.cidade ?? "") === cidadeBuscada;

/** Consulta as imobiliárias da lista; a falha de uma vira item de `erros`. */
export async function coletar(lista, finalidade) {
  const imoveis = [];
  const erros = [];

  await Promise.all(
    lista.map(async (imobiliaria) => {
      try {
        const coletarDaPlataforma = coletores[imobiliaria.plataforma];
        const encontrados = await coletarDaPlataforma(imobiliaria, finalidade);
        imoveis.push(...encontrados.filter(naBusca));
      } catch (erro) {
        erros.push({
          imobiliariaId: imobiliaria.id,
          imobiliaria: imobiliaria.nome,
          mensagem: erro instanceof Error ? erro.message : String(erro),
        });
      }
    }),
  );

  return { finalidade, coletadoEm: new Date().toISOString(), imoveis, erros };
}
