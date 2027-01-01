# Changelog do Dreamer

Histórico de mudanças do Dreamer, desenvolvido por TechnoSerp. As versões anteriores a 0.9.0 são marcos retrospectivos estimados a partir dos commits e relatos de desenvolvimento. As datas dos marcos de dezembro de 2026 seguem os relatos fornecidos.

## [0.14.0] — 28/12/2026

### Adicionado
- Explicações expansíveis sobre dados físicos, energia e nutrientes no painel metabólico.
- Ajustes leves, moderados e personalizados para déficit e superávit.
- Soma dos percentuais de macronutrientes com indicação do que falta ou excede 100%.
- Rostinho Dreamer na aba Início.

### Alterado
- Resumo para consulta organizado por seções, com formatação e emojis para copiar.
- Referências e limites das estimativas metabólicas apresentados no painel.

## [0.13.0] — 28/12/2026

### Adicionado
- Recordes pessoais de carga, volume, 1RM estimado e repetições na mesma carga, com avisos durante o treino e troféus no histórico.
- Resumo de recordes por exercício e maior volume de treino no perfil.
- Dados físicos e antropométricos reunidos com estimativas de TMB, TDEE, meta calórica, macronutrientes, fibras e água.
- Configuração de atividade, objetivo e distribuição de macronutrientes, com opção de copiar o resumo.

### Corrigido
- Treinos rápidos adicionam exercícios diretamente, sem perguntar sobre uma rotina inexistente.
- Reordenação no treino ativo disponível pelo menu de três pontos, com prévia flutuante e rolagem automática durante o arraste.
- Gráfico exibe somente o valor do ponto selecionado.
- Espaço reservado para a barra de treino ativo em todas as páginas.
- Controles de som ficam disponíveis apenas quando as notificações de descanso estão ativadas.

## [0.12.0] — 28/12/2026

### Adicionado
- Escolha entre incluir um exercício somente no treino atual ou também na rotina vinculada.
- Seleção de vários exercícios ao montar uma rotina e reordenação pela alça de toque.
- Cancelamento do descanso ao lado dos controles de pausa e retomada.
- Supino inclinado com barra, tríceps coice bilateral em pé, cadeira abdutora, rosca na polia e remada com apoio no peito.

### Corrigido
- Busca de exercícios sem distinção de acentos ou maiúsculas.
- Navegação de retorno no Android, preservação da posição de rolagem e espaço para a barra do treino em andamento nos detalhes.
- Valores dos pontos do gráfico exibidos junto ao ponto selecionado, com remoção do resumo duplicado.
- Demonstração da remada sentada pronada atualizada para a máquina.

## [0.11.3] — 28/12/2026

### Corrigido
- Associações das demonstrações de ombro, tríceps, remada cavalinho, roscas e stiff.
- Mídias do catálogo instalado são atualizadas ao iniciar, preservando arquivos personalizados.
- Miniaturas estáticas dos vídeos locais acompanham o catálogo para exibição consistente no Android.
- O aplicativo Android deixa de registrar o service worker da versão web.

### Alterado
- Referência de elevação lateral com halteres atualizada.
- Conferência das mídias disponíveis registrada em [MEDIA_PENDENTES.md](MEDIA_PENDENTES.md).

## [0.11.2] — 28/12/2026

### Corrigido
- Importação das mídias locais sem apagar ou substituir os arquivos de origem.
- Associação das demonstrações disponíveis ao catálogo, incluindo a referência de faixa solicitada para a rosca alternada.
- Saída da compilação movida para `dist-web`, preservando `frontend/build`.

### Adicionado
- Levantamento atualizado das demonstrações pendentes em [MEDIA_PENDENTES.md](MEDIA_PENDENTES.md).
- Cadastro de levantamento terra romeno e rosca martelo com as mídias locais.

## [0.11.1] — 28/12/2026

### Corrigido
- Removidas as demonstrações em SVG e os vínculos correspondentes dos exercícios salvos.
- Grupos musculares principais e secundários revisados no catálogo e recuperados nas rotinas e nos treinos salvos quando há correspondência.
- Coice duplo permanece sem referência. O coice unilateral com halter foi cadastrado separadamente.
- Referências da panturrilha no leg press e da rosca com faixa revisadas.

### Alterado
- A compilação associa mídias locais por nomes reconhecidos. A lista de arquivos pendentes está em [MEDIA_PENDENTES.md](MEDIA_PENDENTES.md).

## [0.11.0] — 28/12/2026

### Adicionado
- Demonstrações esquemáticas locais para exercícios sem mídia correspondente no catálogo.
- Panturrilha no leg press 45° com referência própria e cadastro da rosca com faixa elástica.
- Orientações de preparo e execução nos detalhes dos exercícios e no formulário de cadastro.
- Modo print no histórico de treino, com resumo visual e lista de exercícios.
- Valores selecionáveis no gráfico de progresso e detalhe visual na aba Treino.

### Corrigido
- Coice duplo sem link de referência e com demonstração em GIF.
- Mídias da rosca direta com halteres, da puxada supinada e do tríceps unilateral associadas às variações correspondentes.
- Logo do Dreamer exibida em Sobre o App.

### Alterado
- A referência de faixa elástica na rosca alternada é identificada como uma variação do exercício.

## [0.10.0] — 28/12/2026

- Seleção do som de descanso pelo seletor nativo do Android, com indicação do som escolhido e opção de voltar ao canal padrão.
- Menus dos exercícios abrem ao tocar, preservando a rolagem durante a edição de rotinas e treinos.
- Indicador muscular do treino mostra grupos primários. Catálogos antigos usam o primeiro grupo registrado como principal.
- Indicador de treino ativo com pulsação mais visível e suporte à preferência de movimento reduzido.
- Gráfico do perfil permite alternar entre volume, duração, calorias estimadas, séries e repetições.

## [0.9.1] — 28/12/2026

- Confirmação adicional antes da exclusão permanente dos dados selecionados.
- Aviso ao sair de uma nova rotina com alterações, com opções de salvar, descartar ou continuar editando.
- Variante Android Dreamer Teste para validar funcionalidades sem substituir a instalação principal.
- Interruptores de notificações e som com estados visíveis no tema escuro.

## [0.9.0] — 28/12/2026

### Adicionado
- Limpeza seletiva de treinos, rotinas e pastas, medições, perfil e exercícios personalizados ou do catálogo.
- Seleção de todos os dados e confirmação antes da exclusão.
- Versão no Sobre o App e referência de versão compartilhada com o Android.
- Orientações de publicação em [RELEASES.md](RELEASES.md).

### Alterado
- Exportação e importação de backup no Android usam o seletor de documentos do sistema.
- O backup inclui o treino em andamento quando disponível.
- O gerenciador de descanso aguarda o carregamento dos dados locais.
- Créditos do aplicativo foram simplificados.

### Corrigido
- Exercícios do catálogo ficam desmarcados por padrão na limpeza e não são recriados automaticamente após exclusão explícita.
- O aviso de descanso no treino pode tocar quando as notificações nativas estão desativadas.

## [0.8.0] — 26/12/2026

- Treino em andamento salvo localmente e restaurado após reinício do processo.
- Botão voltar minimiza o app nas telas principais e impede iniciar outro treino sobre o atual.
- Cancelamento de treino ativo, links personalizados de exercícios e revisão do catálogo.
- Seletor de descanso compartilhado, notificações de descanso e som dedicado no Android.
- Centralização do timer, agendamento alternativo sem alarmes exatos e datas em dd/mm/yyyy.
- Peso do perfil acompanha a medição mais recente.

## [0.7.0] — 25/12/2026

- Catálogo atualizado com mídias locais e links de referência do RepCount.
- Miniaturas estáticas para vídeos e animações, reprodução automática nos detalhes e correção de cache de vídeos com requisições Range.
- Edição e exclusão de medições, exclusão de registros de treino e estatísticas por período.
- Cadastro de exercícios reorganizado e controles compactos de descanso.
- Preferências de notificações e descanso automático.

## [0.6.0] — 24/12/2026

- Projeto Android com Capacitor e ícone Dreamer.
- Navegação pelo botão voltar, campos de séries editáveis e busca de exercícios por nome, músculo e equipamento.
- Cadastro de mídia e grupo muscular secundário, miniaturas e contador na rotina.
- Foto de perfil, campo de sexo e apresentação de medições por data e peso.
- Importação de parte do catálogo RepDB com mídia local. A prévia fornecida tem licença de uso não comercial. Consulte a licença incluída antes de distribuir.

## [0.5.0] — dezembro de 2025

- Funcionamento independente do Emergent e ajustes na compilação web.
- Aba Sobre o App e ajustes visuais nas configurações.

## [0.1.0] — novembro de 2025

- Início do projeto em 19/11/2025, commit `fa8bb6f`.
- Base do aplicativo de treinos, com rotinas, biblioteca de exercícios, registros, perfil, medições e armazenamento local.

Os números dos marcos históricos foram atribuídos para organizar o histórico. Os commits antigos com mensagens automáticas não permitem identificar cada alteração individualmente.
