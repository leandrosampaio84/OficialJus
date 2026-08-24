import { Mandado, Diligencia, User } from '../src/types';

export function gerarMinutaCertidao(
  mandado: Mandado,
  diligencia: Diligencia,
  oficial: User
): { titulo: string; conteudoHtml: string; conteudoTexto: string } {
  const dataDiligenciaFormatada = new Date(diligencia.dataHora).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  const horaDiligenciaFormatada = new Date(diligencia.dataHora).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const destPrincipal: {
    nome: string;
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    municipio: string;
    uf: string;
    cep?: string;
  } = mandado.destinatarios[0] || {
    nome: 'Destinatário',
    logradouro: 'Endereço não informado',
    numero: 's/n',
    bairro: 'Bairro',
    municipio: 'São Paulo',
    uf: 'SP'
  };

  const enderecoCompleto = `${destPrincipal.logradouro}, nº ${destPrincipal.numero}${
    destPrincipal.complemento ? ' - ' + destPrincipal.complemento : ''
  }, Bairro ${destPrincipal.bairro}, ${destPrincipal.municipio}/${destPrincipal.uf}${
    destPrincipal.cep ? ' - CEP: ' + destPrincipal.cep : ''
  }`;

  const isPositiva = diligencia.resultado === 'positiva';
  const tipoUpper = mandado.tipo.toUpperCase().replace('_', ' ');

  let titulo = isPositiva
    ? `CERTIDÃO DE CUMPRIMENTO POSITIVO DE ${tipoUpper}`
    : `CERTIDÃO DE DILIGÊNCIA NEGATIVA (NÃO CUMPRIMENTO) DE ${tipoUpper}`;

  let textoCorpo = '';
  let htmlCorpo = '';

  if (isPositiva) {
    const motivoText = diligencia.motivoPositivo
      ? diligencia.motivoPositivo.replace('_', ' ').toUpperCase()
      : 'CUMPRIDO COM ÊXITO';

    textoCorpo = `CERTIFICO eu, Oficial(a) de Justiça infrafirmado(a), que em cumprimento ao respeitável mandado nº ${mandado.numeroMandado}, expedido nos autos da Ação nº ${mandado.numeroProcesso}, perante a ${mandado.vara} da ${mandado.comarca}, dirigi-me no dia ${dataDiligenciaFormatada}, às ${horaDiligenciaFormatada}, ao endereço constante do mandado sito à ${enderecoCompleto}.\n\nAli estando, procedi à diligência de ${tipoUpper}, tendo ${motivoText} pessoalmente a pessoa de ${diligencia.pessoaRecebeu || destPrincipal.nome}${diligencia.docApresentado ? ` (Documento: ${diligencia.docApresentado})` : ''}, que de todo o conteúdo do mandado tomou conhecimento, recebeu a contrafé que lhe ofertei e exarou sua nota de ciente.\n\nObservações: ${diligencia.observacoes || 'Sem outras ocorrências dignas de nota.'}\n\nO referido é verdade e dou fé.`;

    htmlCorpo = `
      <div style="font-family: 'Times New Roman', serif; line-height: 1.6; color: #111; max-width: 700px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 25px;">
          <h3 style="margin: 0; font-size: 16px; text-transform: uppercase; letter-spacing: 1px;">PODER JUDICIÁRIO DO ESTADO DE ${mandado.comarca.includes('São Paulo') ? 'SÃO PAULO' : 'JUSTIÇA'}</h3>
          <h4 style="margin: 4px 0 0 0; font-size: 14px; font-weight: normal;">${mandado.comarca.toUpperCase()} - ${mandado.vara.toUpperCase()}</h4>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #555;">${mandado.unidadeJudicial || 'Foro Central'}</p>
        </div>

        <div style="text-align: center; margin-bottom: 25px;">
          <h2 style="font-size: 16px; margin: 0; text-decoration: underline; letter-spacing: 0.5px;">${titulo}</h2>
          <p style="margin: 6px 0 0 0; font-size: 13px;"><strong>Processo Digital nº:</strong> ${mandado.numeroProcesso}</p>
          <p style="margin: 2px 0 0 0; font-size: 13px;"><strong>Mandado nº:</strong> ${mandado.numeroMandado}</p>
        </div>

        <div style="text-align: justify; font-size: 14px; text-indent: 40px; margin-bottom: 20px;">
          <p>
            <strong>CERTIFICO</strong> eu, Oficial(a) de Justiça legalmente investido(a), que em cumprimento ao respeitável mandado expedido nos autos supra epigrafados, dirigi-me no dia <strong>${dataDiligenciaFormatada}</strong>, às <strong>${horaDiligenciaFormatada}</strong>, ao endereço indicado: <strong>${enderecoCompleto}</strong>.
          </p>
          <p>
            Ali estando, <strong>CUMPRI INTEGRALMENTE</strong> a ordem judicial referente a <strong>${tipoUpper}</strong>, encontrando <strong>${diligencia.pessoaRecebeu || destPrincipal.nome}</strong>${diligencia.docApresentado ? `, portador(a) do documento <strong>${diligencia.docApresentado}</strong>` : ''}, a quem dei integral conhecimento de todo o teor do mandado e da petição inicial, tendo aceitado a contrafé que lhe ofereci e aposto seu ciente regular.
          </p>
          ${diligencia.observacoes ? `<p><strong>Circunstâncias da Diligência:</strong> ${diligencia.observacoes}</p>` : ''}
          ${diligencia.geolocalizacao ? `<p style="font-size: 11px; color: #666; font-style: italic;">[Coordenadas de Diligência: Lat ${diligencia.geolocalizacao.latitude.toFixed(6)}, Long ${diligencia.geolocalizacao.longitude.toFixed(6)} | Precisão: ${diligencia.geolocalizacao.accuracy || '10'}m]</p>` : ''}
        </div>

        <div style="text-align: right; margin-top: 30px; font-size: 14px;">
          <p>O referido é verdade e dou fé.</p>
          <p>${mandado.comarca}, ${dataDiligenciaFormatada}.</p>
        </div>

        <div style="text-align: center; margin-top: 40px; border-top: 1px dotted #888; padding-top: 15px;">
          <p style="margin: 0; font-weight: bold;">${oficial.nome}</p>
          <p style="margin: 2px 0 0 0; font-size: 12px; color: #444;">Oficial(a) de Justiça Avaliador(a) - Matrícula: ${oficial.matricula}</p>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #777;">Assinatura Digital Certificada ICP-Brasil / PJe</p>
        </div>
      </div>
    `;
  } else {
    // Negativa
    const motivoDesc = diligencia.motivoNegativo
      ? diligencia.motivoNegativo.replace(/_/g, ' ').toUpperCase()
      : 'DESTINATÁRIO NÃO LOCALIZADO';

    textoCorpo = `CERTIFICO eu, Oficial(a) de Justiça infrafirmado(a), que em cumprimento ao respeitável mandado nº ${mandado.numeroMandado}, expedido nos autos da Ação nº ${mandado.numeroProcesso}, perante a ${mandado.vara} da ${mandado.comarca}, dirigi-me no dia ${dataDiligenciaFormatada}, às ${horaDiligenciaFormatada}, ao endereço sito à ${enderecoCompleto}.\n\nAli estando, DEIXEI DE CUMPRIR o respectivo mandado pelo seguinte motivo: ${motivoDesc}.\n\nDetalhes circunstanciados: ${diligencia.detalheMotivo || diligencia.observacoes || 'Destinatário não foi encontrado no local após tentativas.'}\n\nPessoa informante no local: ${diligencia.pessoaEncontrada || 'Não informada'}.\n\nDevolvo o mandado para os devidos fins de direito. O referido é verdade e dou fé.`;

    htmlCorpo = `
      <div style="font-family: 'Times New Roman', serif; line-height: 1.6; color: #111; max-width: 700px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 25px;">
          <h3 style="margin: 0; font-size: 16px; text-transform: uppercase; letter-spacing: 1px;">PODER JUDICIÁRIO DO ESTADO DE ${mandado.comarca.includes('São Paulo') ? 'SÃO PAULO' : 'JUSTIÇA'}</h3>
          <h4 style="margin: 4px 0 0 0; font-size: 14px; font-weight: normal;">${mandado.comarca.toUpperCase()} - ${mandado.vara.toUpperCase()}</h4>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #555;">${mandado.unidadeJudicial || 'Foro Central'}</p>
        </div>

        <div style="text-align: center; margin-bottom: 25px;">
          <h2 style="font-size: 16px; margin: 0; text-decoration: underline; color: #991b1b; letter-spacing: 0.5px;">${titulo}</h2>
          <p style="margin: 6px 0 0 0; font-size: 13px;"><strong>Processo Digital nº:</strong> ${mandado.numeroProcesso}</p>
          <p style="margin: 2px 0 0 0; font-size: 13px;"><strong>Mandado nº:</strong> ${mandado.numeroMandado}</p>
        </div>

        <div style="text-align: justify; font-size: 14px; text-indent: 40px; margin-bottom: 20px;">
          <p>
            <strong>CERTIFICO</strong> eu, Oficial(a) de Justiça infrafirmado(a), que em cumprimento ao respeitável mandado expedido nos autos acima epigrafados, dirigi-me no dia <strong>${dataDiligenciaFormatada}</strong>, às <strong>${horaDiligenciaFormatada}</strong>, ao endereço constante do mandado: <strong>${enderecoCompleto}</strong>.
          </p>
          <p>
            Ali estando, <strong>DEIXEI DE PROCEDER AO CUMPRIMENTO</strong> da ordem judicial em virtude do motivo: <strong style="color: #991b1b;">${motivoDesc}</strong>.
          </p>
          <p>
            <strong>Detalhamento dos fatos:</strong> ${diligencia.detalheMotivo || diligencia.observacoes || 'Não foi possível encontrar a pessoa procurada nem obter dados conclusivos sobre seu paradeiro atual.'}
          </p>
          ${diligencia.pessoaEncontrada ? `<p><strong>Pessoa entrevistada no local:</strong> ${diligencia.pessoaEncontrada}</p>` : ''}
          <p>
            Diante do exposto, devolvo o presente mandado à Secretaria/Cartório para as providências de estilo e manifestação das partes.
          </p>
          ${diligencia.geolocalizacao ? `<p style="font-size: 11px; color: #666; font-style: italic;">[Registro de Geolocalização: Lat ${diligencia.geolocalizacao.latitude.toFixed(6)}, Long ${diligencia.geolocalizacao.longitude.toFixed(6)}]</p>` : ''}
        </div>

        <div style="text-align: right; margin-top: 30px; font-size: 14px;">
          <p>O referido é verdade e dou fé.</p>
          <p>${mandado.comarca}, ${dataDiligenciaFormatada}.</p>
        </div>

        <div style="text-align: center; margin-top: 40px; border-top: 1px dotted #888; padding-top: 15px;">
          <p style="margin: 0; font-weight: bold;">${oficial.nome}</p>
          <p style="margin: 2px 0 0 0; font-size: 12px; color: #444;">Oficial(a) de Justiça Avaliador(a) - Matrícula: ${oficial.matricula}</p>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #777;">Assinatura Digital Certificada ICP-Brasil / PJe</p>
        </div>
      </div>
    `;
  }

  return { titulo, conteudoHtml: htmlCorpo, conteudoTexto: textoCorpo };
}
