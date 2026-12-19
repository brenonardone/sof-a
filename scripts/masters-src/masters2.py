# Mestres adicionados na fase 4 de conteúdo. Mesmo formato de masters.py.
# Textos próprios e factuais; datas, títulos e fatos estão em "verify" e em docs/fontes.md.
def Q(q, options, answer, explain): return dict(type='text', q=q, options=options, answer=answer, explain=explain)
def O(id, side): return dict(id=id, side=side)
def P(t, p, d, r): return dict(tatico=t, posicional=p, dinamico=d, pratico=r)

N = []
def add(**k):
    k.setdefault('games', []); k.setdefault('famous', [])
    N.append(k)

# ——— Precursores ———
add(slug='philidor', name='François-André Philidor', born=1726, died=1795, country='França', era='precursores',
  title='Sem título oficial; considerado o melhor jogador do seu tempo.',
  summary=['Músico e compositor de óperas, além de enxadrista.', 'Escreveu "L\'Analyse des échecs" (1749), um dos livros mais influentes da história do xadrez.', 'Foi o primeiro a explicar o papel dos peões no plano de jogo.'],
  style='Posicional', traits=['Estrutura de peões', 'Planejamento', 'Jogo às cegas'],
  profile=P(1, 3, 1, 2),
  openings=[O('philidor', 'black'), O('abertura-do-bispo', 'white')], openingsNote='favoritas',
  lesson=dict(title='Os peões dão o plano', text='Antes de mover as peças, pense nos peões: eles não voltam atrás e decidem quais casas serão fortes e quais serão fracas. Uma boa estrutura de peões é a base de um bom plano.'),
  quiz=[Q('Philidor também ficou famoso em qual outra área?', ['Música', 'Pintura', 'Medicina'], 0, 'Ele compôs óperas e foi um músico respeitado na França.'),
        Q('Qual abertura leva o nome de Philidor?', ['1.e4 e5 2.Nf3 d6', '1.d4 Nf6 2.c4 e6', '1.e4 c5'], 0, 'A Defesa Philidor protege e5 com o peão de d6.'),
        Q('Qual era a grande ideia do livro de Philidor?', ['O papel dos peões no plano', 'Atacar sempre o rei', 'Trocar todas as peças'], 0, 'Ele mostrou que a estrutura de peões guia o jogo.')],
  themes=['pawnEndgame', 'promotion', 'quietMove'], verify=['Datas de nascimento e morte (1726–1795)', 'Ano do livro "L\'Analyse des échecs" (1749)', 'Carreira musical (óperas)'])

add(slug='la-bourdonnais', name='Louis-Charles de La Bourdonnais', born=1795, died=1840, country='França', era='precursores',
  title='Sem título oficial; considerado o melhor jogador do mundo nos anos 1820–1830.',
  summary=['Principal jogador do Café de la Régence, em Paris.', 'Disputou em 1834 uma longa série de matches contra o irlandês Alexander McDonnell.', 'Seu jogo valorizava o centro de peões móvel e a iniciativa.'],
  style='Dinâmico', traits=['Centro de peões', 'Iniciativa', 'Peões passados'],
  profile=P(2, 2, 3, 1),
  openings=[O('siciliana', 'black'), O('gambito-da-dama-aceito', 'white')], openingsNote='estilo',
  lesson=dict(title='Peões unidos avançam juntos', text='Dois ou três peões centrais lado a lado são uma força: eles empurram as peças adversárias e abrem caminho para as suas. Avance-os juntos, com apoio das peças.'),
  quiz=[Q('Contra quem La Bourdonnais jogou a famosa série de matches de 1834?', ['Alexander McDonnell', 'Paul Morphy', 'Wilhelm Steinitz'], 0, 'Foram dezenas de partidas, em Londres.'),
        Q('Onde La Bourdonnais jogava em Paris?', ['Café de la Régence', 'Clube de Xadrez de Londres', 'Torre Eiffel'], 0, 'O café era o centro do xadrez francês.'),
        Q('Qual ideia marcou suas partidas contra McDonnell?', ['Massa de peões centrais avançando', 'Fianqueto duplo', 'Roque grande sempre'], 0, 'Os peões centrais avançados prendiam as peças adversárias.')],
  themes=['promotion', 'pawnEndgame', 'attraction'], verify=['Ano de nascimento (1795 ou 1797, conforme a fonte)', 'Ano da morte (1840)', 'Ano e local dos matches (Londres, 1834)'])

add(slug='staunton', name='Howard Staunton', born=1810, died=1874, country='Inglaterra', era='precursores',
  title='Sem título oficial; considerado o melhor jogador do mundo em meados da década de 1840.',
  summary=['Venceu o francês Saint-Amant em 1843, num match que marcou a época.', 'Organizou o torneio de Londres de 1851, o primeiro grande torneio internacional.', 'As peças "Staunton", padrão até hoje, levam o seu nome.'],
  style='Posicional', traits=['Jogo sólido', 'Fianqueto', 'Organização'],
  profile=P(1, 3, 1, 2),
  openings=[O('inglesa', 'white'), O('gambito-staunton', 'white')], openingsNote='estilo',
  lesson=dict(title='Solidez primeiro', text='Uma posição sem fraquezas é difícil de atacar. Desenvolva as peças com calma, proteja o rei e espere o momento certo para agir.'),
  quiz=[Q('O que leva o nome de Staunton até hoje?', ['O modelo padrão das peças', 'Uma regra do roque', 'Um relógio de xadrez'], 0, 'O desenho "Staunton" é o usado em torneios.'),
        Q('Que torneio Staunton organizou em 1851?', ['O torneio de Londres', 'O de Hastings', 'A primeira Olimpíada'], 0, 'Foi o primeiro grande torneio internacional; Anderssen venceu.'),
        Q('Quem Staunton venceu no match de 1843?', ['Pierre de Saint-Amant', 'Paul Morphy', 'Adolf Anderssen'], 0, 'O match foi jogado em Paris.')],
  themes=['middlegame', 'quietMove', 'pin'], verify=['Datas (1810–1874)', 'Match contra Saint-Amant (Paris, 1843)', 'Organização de Londres 1851', 'Peças Staunton (lançadas em 1849)'])

add(slug='anderssen', name='Adolf Anderssen', born=1818, died=1879, country='Alemanha (Prússia)', era='precursores',
  title='Sem título oficial; venceu o torneio de Londres de 1851 e foi considerado o melhor do mundo antes e depois de Morphy.',
  summary=['Professor de matemática em Breslau (hoje Wrocław).', 'Autor da "Imortal" (1851) e da "Sempre-Viva" (1852).', 'O maior representante do estilo romântico: ataque e sacrifícios.'],
  style='Tático', traits=['Combinações', 'Sacrifícios', 'Ataque ao rei'],
  profile=P(3, 1, 3, 1),
  openings=[O('gambito-do-rei', 'white'), O('gambito-evans', 'white')], openingsNote='favoritas',
  lesson=dict(title='Peças ativas contra o rei', text='Quando as suas peças estão desenvolvidas e o rei adversário está no centro, procure sacrifícios: o material importa menos que o tempo e as linhas abertas.'),
  quiz=[Q('Qual partida famosa Anderssen jogou em 1851?', ['A Imortal', 'A Partida do Século', 'A Pérola de Zandvoort'], 0, 'Contra Kieseritzky, em Londres.'),
        Q('Qual era a profissão de Anderssen?', ['Professor de matemática', 'Músico', 'Advogado'], 0, 'Ele lecionava em Breslau.'),
        Q('Quem Anderssen venceu na "Sempre-Viva"?', ['Jean Dufresne', 'Paul Morphy', 'Howard Staunton'], 0, 'Em Berlim, 1852.')],
  themes=['sacrifice', 'mateIn3', 'attraction', 'exposedKing'], verify=['Datas (1818–1879)', 'Vitória em Londres 1851', 'Profissão (professor de matemática)'])

add(slug='zukertort', name='Johannes Zukertort', born=1842, died=1888, country='Polônia / Alemanha', era='classicos',
  title='Vice-campeão mundial: perdeu o primeiro match oficial pelo título, contra Steinitz, em 1886.',
  summary=['Nasceu em Lublin e viveu na Alemanha e na Inglaterra.', 'Venceu o forte torneio de Londres de 1883, à frente de Steinitz.', 'Combinava preparação e um ataque perigoso.'],
  style='Tático', traits=['Combinações', 'Ataque', 'Memória'],
  profile=P(3, 2, 2, 1),
  openings=[O('reti', 'white'), O('colle', 'white')], openingsNote='estilo',
  lesson=dict(title='Combinação nasce da posição', text='As grandes combinações aparecem quando as peças já estão bem colocadas. Primeiro melhore as peças; depois procure o golpe.'),
  quiz=[Q('Contra quem Zukertort disputou o primeiro match oficial pelo título mundial?', ['Wilhelm Steinitz', 'Emanuel Lasker', 'Mikhail Chigorin'], 0, 'Em 1886, nos Estados Unidos.'),
        Q('Qual torneio Zukertort venceu em 1883?', ['Londres', 'Hastings', 'São Petersburgo'], 0, 'Ele terminou à frente de Steinitz.'),
        Q('Qual abertura também é chamada pelo nome dele?', ['1.Nf3 (Abertura Zukertort)', '1.e4 e5 2.f4', '1.d4 f5'], 0, 'O lance 1.Nf3 às vezes é chamado de Abertura Zukertort.')],
  themes=['sacrifice', 'deflection', 'discoveredAttack'], verify=['Datas (1842–1888)', 'Local de nascimento (Lublin)', 'Londres 1883', 'Match de 1886'])

add(slug='chigorin', name='Mikhail Chigorin', born=1850, died=1908, country='Rússia', era='classicos',
  title='Duas vezes desafiante ao título mundial (1889 e 1892), contra Steinitz.',
  summary=['Considerado o pai da escola russa de xadrez.', 'Jogava de forma criativa e concreta, contra os dogmas da época.', 'A Defesa Chigorin (1.d4 d5 2.c4 Nc6) leva o seu nome.'],
  style='Dinâmico', traits=['Criatividade', 'Cavalos ativos', 'Jogo concreto'],
  profile=P(2, 1, 3, 2),
  openings=[O('chigorin', 'black'), O('gambito-evans', 'white')], openingsNote='favoritas',
  lesson=dict(title='Cada posição é única', text='Regras gerais ajudam, mas não substituem o cálculo. Olhe a posição concreta: às vezes o lance "contra a regra" é o melhor.'),
  quiz=[Q('Contra quem Chigorin disputou o título mundial?', ['Wilhelm Steinitz', 'Emanuel Lasker', 'José Raúl Capablanca'], 0, 'Em 1889 e 1892, em Havana.'),
        Q('Chigorin é chamado de pai de qual escola?', ['Escola russa', 'Escola hipermoderna', 'Escola romântica inglesa'], 0, 'Ele formou uma geração de jogadores russos.'),
        Q('Na Defesa Chigorin, qual peça sai cedo?', ['O cavalo de b8 (Nc6)', 'A dama', 'O bispo de f8'], 0, '1.d4 d5 2.c4 Nc6.')],
  themes=['fork', 'sacrifice', 'kingsideAttack'], verify=['Datas (1850–1908)', 'Matches de 1889 e 1892 em Havana'])

add(slug='tarrasch', name='Siegbert Tarrasch', born=1862, died=1934, country='Alemanha', era='classicos',
  title='Desafiante ao título mundial em 1908, contra Lasker.',
  summary=['Médico e um dos maiores professores de xadrez da história.', 'Organizou as ideias de Steinitz em regras claras sobre espaço e mobilidade.', 'Venceu grandes torneios no fim do século XIX.'],
  style='Posicional', traits=['Espaço', 'Mobilidade das peças', 'Didática'],
  profile=P(2, 3, 1, 1),
  openings=[O('tarrasch', 'black'), O('ruy-lopez', 'white')], openingsNote='favoritas',
  lesson=dict(title='Mobilidade é força', text='Peças com muitas casas são peças fortes. Prefira posições em que suas peças se movem com liberdade, mesmo aceitando um peão isolado.'),
  quiz=[Q('Qual era a profissão de Tarrasch?', ['Médico', 'Engenheiro', 'Músico'], 0, 'Ele era chamado de "Praeceptor Germaniae", o professor da Alemanha.'),
        Q('Na Defesa Tarrasch, as pretas aceitam qual estrutura?', ['Peão isolado na dama em troca de peças ativas', 'Peões dobrados no roque', 'Fianqueto duplo'], 0, '1.d4 d5 2.c4 e6 3.Nc3 c5.'),
        Q('Contra quem Tarrasch disputou o título mundial em 1908?', ['Emanuel Lasker', 'Wilhelm Steinitz', 'Capablanca'], 0, 'Lasker venceu o match.')],
  themes=['middlegame', 'pin', 'fork'], verify=['Datas (1862–1934)', 'Match de 1908 contra Lasker', 'Profissão (médico)'])

add(slug='pillsbury', name='Harry Nelson Pillsbury', born=1872, died=1906, country='Estados Unidos', era='classicos',
  title='Sem título mundial; venceu o torneio de Hastings 1895 na sua estreia internacional.',
  summary=['Venceu Hastings 1895 à frente de Lasker, Steinitz, Tarrasch e Chigorin.', 'Ficou famoso por exibições de partidas simultâneas às cegas.', 'Morreu jovem, aos 33 anos.'],
  style='Dinâmico', traits=['Ataque', 'Memória', 'Energia'],
  profile=P(2, 2, 3, 1),
  openings=[O('gambito-da-dama-recusado', 'white'), O('ruy-lopez', 'white')], openingsNote='favoritas',
  lesson=dict(title='Ataque com o centro fechado', text='Quando o centro está fechado, ataque na ala onde você tem mais espaço. No Gambito da Dama, Pillsbury atacava o roque preto com peças e o peão f.'),
  quiz=[Q('Qual torneio Pillsbury venceu em 1895?', ['Hastings', 'Londres', 'Nova York'], 0, 'Foi a sua estreia num grande torneio internacional.'),
        Q('Pillsbury era famoso por exibições de quê?', ['Simultâneas às cegas', 'Xadrez por correspondência', 'Problemas de xadrez'], 0, 'Ele jogava muitas partidas ao mesmo tempo sem ver os tabuleiros.'),
        Q('De que país era Pillsbury?', ['Estados Unidos', 'Inglaterra', 'Alemanha'], 0, 'Nasceu em Massachusetts.')],
  themes=['kingsideAttack', 'sacrifice', 'mateIn2'], verify=['Datas (1872–1906)', 'Vitória em Hastings 1895', 'Exibições às cegas'])

add(slug='rubinstein', name='Akiba Rubinstein', born=1880, died=1961, country='Polônia', era='classicos',
  title='Sem título mundial; um dos melhores do mundo por volta de 1912.',
  summary=['Em 1912 venceu vários grandes torneios seguidos.', 'Mestre dos finais de torres e da técnica.', 'Deixou contribuições na Nimzo-Índia, no Gambito da Dama e em finais.'],
  style='Posicional', traits=['Finais de torres', 'Técnica', 'Harmonia das peças'],
  profile=P(2, 3, 1, 2),
  openings=[O('gambito-da-dama-recusado', 'white'), O('nimzo-india', 'white'), O('tarrasch', 'white')], openingsNote='estilo',
  lesson=dict(title='Torre ativa no final', text='No final de torres, uma torre ativa (atacando peões, cortando o rei) vale mais que um peão. Antes de defender passivamente, procure atividade.'),
  quiz=[Q('Rubinstein é famoso por qual tipo de final?', ['Finais de torres', 'Finais de dama', 'Finais de cavalos'], 0, 'Seus finais de torres ainda são estudados.'),
        Q('Qual partida é chamada de "Imortal de Rubinstein"?', ['Rotlewi x Rubinstein, 1907', 'Lasker x Bauer, 1889', 'Morphy na Ópera'], 0, 'Ele sacrificou a dama e as torres.'),
        Q('Rubinstein chegou a disputar o título mundial?', ['Não, o match contra Lasker não aconteceu', 'Sim, e venceu', 'Sim, contra Alekhine'], 0, 'A Primeira Guerra Mundial impediu o match planejado.')],
  themes=['rookEndgame', 'pawnEndgame', 'quietMove'], verify=['Datas (1880–1961)', 'Torneios vencidos em 1912', 'Match contra Lasker que não aconteceu'])

add(slug='marshall', name='Frank Marshall', born=1877, died=1944, country='Estados Unidos', era='classicos',
  title='Desafiante ao título mundial em 1907 (perdeu para Lasker); campeão dos Estados Unidos por muitos anos.',
  summary=['Campeão dos Estados Unidos de 1909 a 1936.', 'O Ataque Marshall na Ruy López leva o seu nome.', 'Fundou o Marshall Chess Club, em Nova York.'],
  style='Tático', traits=['Gambitos', 'Golpes táticos', 'Criatividade'],
  profile=P(3, 1, 3, 2),
  openings=[O('ruy-lopez', 'black'), O('gambito-da-dama-recusado', 'white')], openingsNote='favoritas',
  lesson=dict(title='Procure o golpe escondido', text='Às vezes o lance mais forte coloca uma peça numa casa atacada. Antes de descartar um lance "impossível", veja se o adversário pode mesmo capturar.'),
  quiz=[Q('Qual ataque na Ruy López leva o nome de Marshall?', ['Ataque Marshall (8...d5)', 'Ataque Fried Liver', 'Ataque Grand Prix'], 0, 'As pretas sacrificam um peão por iniciativa.'),
        Q('Por quanto tempo Marshall foi campeão dos Estados Unidos?', ['De 1909 a 1936', 'Um ano', 'Nunca foi'], 0, 'Ele defendeu o título poucas vezes ao longo desse período.'),
        Q('Qual lance de Marshall ficou famoso em Breslau 1912?', ['Qg3, deixando a dama ser tomada', 'O roque grande', 'Um peão em a4'], 0, 'Contra Levitsky: qualquer captura da dama perdia.')],
  themes=['sacrifice', 'deflection', 'attraction'], verify=['Datas (1877–1944)', 'Período como campeão dos EUA', 'Match de 1907 contra Lasker'])

# ——— Hipermodernos ———
add(slug='reti', name='Richard Réti', born=1889, died=1929, country='Tchecoslováquia', era='classicos',
  title='Sem título mundial; um dos líderes da escola hipermoderna.',
  summary=['Defendia controlar o centro de longe, com peças e fianquetos.', 'A Abertura Réti (1.Nf3 e 2.c4) leva o seu nome.', 'Também compôs estudos de final famosos.'],
  style='Posicional', traits=['Hipermoderno', 'Fianqueto', 'Estudos de final'],
  profile=P(2, 3, 2, 1),
  openings=[O('reti', 'white'), O('inglesa', 'white')], openingsNote='favoritas',
  lesson=dict(title='Controle o centro de longe', text='Não é obrigatório colocar peões no centro. Bispos em fianqueto e cavalos podem controlá-lo à distância, e os peões centrais do adversário viram alvos.'),
  quiz=[Q('Qual escola Réti ajudou a criar?', ['Hipermoderna', 'Romântica', 'Soviética'], 0, 'Junto com Nimzowitsch e outros.'),
        Q('Qual é o primeiro lance da Abertura Réti?', ['1.Nf3', '1.e4', '1.f4'], 0, 'Seguido normalmente de c4 e g3.'),
        Q('O famoso estudo de Réti mostra o quê?', ['Um rei que persegue dois alvos ao mesmo tempo', 'Um mate com dois cavalos', 'Uma promoção a bispo'], 0, 'O rei branco ameaça o peão e apoia o seu próprio peão.')],
  themes=['quietMove', 'pawnEndgame', 'xRayAttack'], verify=['Datas (1889–1929)', 'Estudo de final de 1921', 'Nacionalidade (nasceu na Áustria-Hungria)'])

add(slug='nimzowitsch', name='Aron Nimzowitsch', born=1886, died=1935, country='Letônia / Dinamarca', era='classicos',
  title='Sem título mundial; um dos melhores do mundo no fim dos anos 1920.',
  summary=['Autor de "Meu Sistema" (1925), um dos livros de estratégia mais lidos.', 'Explicou ideias como profilaxia, bloqueio e posto avançado.', 'A Nimzo-Índia e a Defesa Nimzowitsch levam o seu nome.'],
  style='Posicional', traits=['Profilaxia', 'Bloqueio', 'Hipermoderno'],
  profile=P(1, 3, 2, 2),
  openings=[O('nimzo-india', 'black'), O('nimzowitsch', 'black'), O('francesa-avanco', 'white')], openingsNote='favoritas',
  lesson=dict(title='Bloqueie o peão passado', text='Um peão passado é perigoso quando avança. Coloque uma peça (de preferência o cavalo) na casa da frente: ela bloqueia o peão e fica num ótimo posto.'),
  quiz=[Q('Qual livro de Nimzowitsch é um clássico da estratégia?', ['Meu Sistema', 'A Arte do Sacrifício', 'Xadrez Básico'], 0, 'Publicado em 1925.'),
        Q('O que é profilaxia?', ['Impedir o plano do adversário antes que ele aconteça', 'Atacar sempre o rei', 'Trocar as damas cedo'], 0, 'Nimzowitsch foi quem mais explicou essa ideia.'),
        Q('Qual peça é a melhor para bloquear um peão passado?', ['O cavalo', 'A dama', 'O rei no meio-jogo'], 0, 'O cavalo bloqueador continua ativo.')],
  themes=['quietMove', 'zugzwang', 'trappedPiece'], verify=['Datas (1886–1935)', 'Ano de "Meu Sistema" (1925)', 'Carreira na Dinamarca'])

# ——— Campeões e a escola soviética ———
add(slug='euwe', name='Max Euwe', born=1901, died=1981, country='Países Baixos', era='classicos',
  title='Campeão mundial: 1935–1937. Presidente da FIDE de 1970 a 1978.',
  summary=['Professor de matemática que venceu Alekhine em 1935.', 'Perdeu a revanche em 1937.', 'Como presidente da FIDE, conduziu a época do match Fischer x Spassky.'],
  style='Universal', traits=['Teoria', 'Lógica', 'Didática'],
  profile=P(2, 2, 2, 2),
  openings=[O('gambito-da-dama-recusado', 'white'), O('eslava', 'black')], openingsNote='estilo',
  lesson=dict(title='Estude com método', text='Um plano de estudo organizado (aberturas, finais, partidas comentadas) rende mais do que estudar sem ordem. Euwe era conhecido pela abordagem metódica.'),
  quiz=[Q('Quem Euwe venceu para ser campeão mundial?', ['Alexander Alekhine', 'José Raúl Capablanca', 'Mikhail Botvinnik'], 0, 'Em 1935, nos Países Baixos.'),
        Q('Que cargo Euwe ocupou depois da carreira?', ['Presidente da FIDE', 'Árbitro de futebol', 'Prefeito de Amsterdã'], 0, 'De 1970 a 1978.'),
        Q('Qual era a profissão de Euwe?', ['Professor de matemática', 'Médico', 'Advogado'], 0, 'Ele foi amador por boa parte da carreira.')],
  themes=['middlegame', 'fork', 'pin'], verify=['Datas (1901–1981)', 'Título 1935–1937', 'Presidência da FIDE (1970–1978)'])

add(slug='keres', name='Paul Keres', born=1916, died=1975, country='Estônia', era='moderna',
  title='Sem título mundial; segundo lugar em vários Torneios de Candidatos.',
  summary=['Venceu o torneio AVRO de 1938, empatado em pontos com Fine.', 'Chamado de "o eterno segundo" por terminar em segundo lugar nos Candidatos várias vezes.', 'Herói nacional na Estônia.'],
  style='Universal', traits=['Ataque e técnica', 'Teoria de aberturas', 'Constância'],
  profile=P(2, 2, 2, 2),
  openings=[O('ruy-lopez', 'white'), O('ruy-lopez', 'black'), O('inglesa', 'white')], openingsNote='estilo',
  lesson=dict(title='Seja completo', text='Atacar bem não basta: é preciso saber defender e conduzir finais. Jogadores universais aproveitam qualquer tipo de posição.'),
  quiz=[Q('Qual torneio Keres venceu em 1938?', ['AVRO', 'Hastings', 'Zurique'], 0, 'Junto com Reuben Fine, à frente de Botvinnik, Alekhine e Capablanca.'),
        Q('Por que Keres era chamado de "o eterno segundo"?', ['Terminou em segundo nos Candidatos várias vezes', 'Sempre jogava com as pretas', 'Era o segundo filho da família'], 0, 'Ele nunca disputou um match pelo título.'),
        Q('De que país era Keres?', ['Estônia', 'Letônia', 'Finlândia'], 0, 'Nasceu em Narva.')],
  themes=['kingsideAttack', 'rookEndgame', 'fork'], verify=['Datas (1916–1975)', 'AVRO 1938 (empate com Fine)', 'Segundos lugares nos Candidatos'])

add(slug='bronstein', name='David Bronstein', born=1924, died=2006, country='União Soviética (Ucrânia)', era='moderna',
  title='Desafiante ao título mundial em 1951: empatou o match com Botvinnik (12 x 12), que manteve o título.',
  summary=['Um dos jogadores mais criativos do século XX.', 'Autor de um livro famoso sobre o Torneio de Candidatos de Zurique 1953.', 'Ajudou a popularizar a Índia do Rei.'],
  style='Dinâmico', traits=['Criatividade', 'Iniciativa', 'Ideias novas'],
  profile=P(3, 2, 3, 1),
  openings=[O('india-do-rei', 'black'), O('gambito-do-rei', 'white')], openingsNote='favoritas',
  lesson=dict(title='Busque a iniciativa', text='Quem faz as ameaças obriga o adversário a responder. Procure lances que criem problemas, mesmo que não sejam os mais "seguros".'),
  quiz=[Q('Como terminou o match de Bronstein contra Botvinnik em 1951?', ['Empatado (12 x 12)', 'Vitória de Bronstein', 'Vitória larga de Botvinnik'], 0, 'Com o empate, o campeão manteve o título.'),
        Q('Bronstein escreveu um livro famoso sobre qual torneio?', ['Zurique 1953', 'AVRO 1938', 'Hastings 1895'], 0, 'É um dos livros de torneio mais elogiados.'),
        Q('Qual abertura Bronstein ajudou a popularizar?', ['Índia do Rei', 'Defesa Philidor', 'Abertura Grob'], 0, 'Com as pretas, nos anos 1950.')],
  themes=['sacrifice', 'kingsideAttack', 'intermezzo'], verify=['Datas (1924–2006)', 'Match de 1951 (12 x 12)', 'Livro sobre Zurique 1953'])

add(slug='korchnoi', name='Viktor Korchnoi', born=1931, died=2016, country='União Soviética / Suíça', era='moderna',
  title='Desafiante ao título mundial em 1978 e 1981, contra Karpov.',
  summary=['Deixou a União Soviética em 1976 e passou a jogar pela Suíça.', 'Jogou em alto nível até muito idoso.', 'Famoso pela defesa tenaz e pelo contra-ataque.'],
  style='Defensivo/Prático', traits=['Defesa', 'Contra-ataque', 'Garra'],
  profile=P(2, 2, 2, 3),
  openings=[O('francesa', 'black'), O('inglesa', 'white')], openingsNote='favoritas',
  lesson=dict(title='Material e paciência', text='Aceitar material e se defender com precisão é uma estratégia. Se o ataque do adversário não for suficiente, o material extra decide no final.'),
  quiz=[Q('Contra quem Korchnoi disputou o título mundial?', ['Anatoly Karpov', 'Garry Kasparov', 'Bobby Fischer'], 0, 'Em 1978 (Baguio) e 1981 (Merano).'),
        Q('Por qual país Korchnoi jogou depois de deixar a União Soviética?', ['Suíça', 'Estados Unidos', 'Israel'], 0, 'Ele viveu na Suíça.'),
        Q('Qual abertura com as pretas era uma das favoritas de Korchnoi?', ['Francesa', 'Escandinava', 'Englund'], 0, '1.e4 e6.')],
  themes=['defensiveMove', 'intermezzo', 'rookEndgame'], verify=['Datas (1931–2016)', 'Matches de 1978 e 1981', 'Ano da saída da URSS (1976)'])

add(slug='geller', name='Efim Geller', born=1925, died=1998, country='União Soviética (Ucrânia)', era='moderna',
  title='Sem título mundial; participou de vários Torneios de Candidatos e tinha placar positivo contra vários campeões.',
  summary=['Grande especialista na Índia do Rei.', 'Atacante perigoso e profundo conhecedor de aberturas.', 'Foi treinador de Spassky.'],
  style='Dinâmico', traits=['Teoria de aberturas', 'Ataque', 'Iniciativa'],
  profile=P(3, 2, 3, 1),
  openings=[O('india-do-rei', 'black'), O('ruy-lopez', 'white')], openingsNote='favoritas',
  lesson=dict(title='Conheça as ideias da abertura', text='Saber os planos típicos da sua abertura (onde atacar, quais peças trocar) vale mais que decorar lances. Geller conhecia a Índia do Rei por dentro.'),
  quiz=[Q('Geller foi um grande especialista em qual abertura?', ['Índia do Rei', 'Abertura Grob', 'Defesa Owen'], 0, 'Com as pretas, contra 1.d4.'),
        Q('Geller foi treinador de qual campeão?', ['Boris Spassky', 'Paul Morphy', 'Magnus Carlsen'], 0, 'Ele ajudou Spassky nos anos 1960.'),
        Q('De onde Geller era?', ['Odessa (Ucrânia)', 'Riga (Letônia)', 'Baku (Azerbaijão)'], 0, 'Nasceu em Odessa.')],
  themes=['kingsideAttack', 'sacrifice', 'opening'], verify=['Datas (1925–1998)', 'Trabalho como treinador de Spassky', 'Cidade natal (Odessa)'])

add(slug='stein', name='Leonid Stein', born=1934, died=1973, country='União Soviética (Ucrânia)', era='moderna',
  title='Sem título mundial; três vezes campeão soviético.',
  summary=['Venceu o fortíssimo campeonato soviético três vezes.', 'Jogador de ataque, com cálculo rápido.', 'Morreu jovem, aos 38 anos.'],
  style='Tático', traits=['Ataque', 'Cálculo', 'Iniciativa'],
  profile=P(3, 1, 3, 2),
  openings=[O('siciliana', 'white'), O('india-do-rei', 'black')], openingsNote='estilo',
  lesson=dict(title='Cavalo em f5', text='Contra o roque pequeno, um cavalo em f5 (ou f4 para as pretas) pressiona g7 e h6 e prepara sacrifícios. Leve as peças para perto do rei antes de atacar.'),
  quiz=[Q('Quantas vezes Stein foi campeão soviético?', ['Três', 'Nenhuma', 'Dez'], 0, 'Nos anos 1960.'),
        Q('Qual era o ponto forte de Stein?', ['Ataque e cálculo', 'Finais de bispos', 'Aberturas fechadas'], 0, 'Ele era um atacante perigoso.'),
        Q('Na partida Stein x Portisch (1962), onde foi o sacrifício decisivo?', ['Em g7', 'Em a7', 'Em e1'], 0, 'O cavalo de f5 tomou g7.')],
  themes=['kingsideAttack', 'sacrifice', 'mateIn2'], verify=['Datas (1934–1973)', 'Títulos soviéticos (1963, 1965, 1966)'])

add(slug='nezhmetdinov', name='Rashid Nezhmetdinov', born=1912, died=1974, country='União Soviética (Tartaristão)', era='moderna',
  title='Sem título mundial; mestre internacional famoso pelas combinações.',
  summary=['Cinco vezes campeão da República Russa (RSFSR).', 'Conhecido por sacrifícios espetaculares, como contra Polugaevsky em 1958.', 'Tinha placar positivo contra Mikhail Tal.'],
  style='Tático', traits=['Sacrifícios', 'Imaginação', 'Ataque ao rei'],
  profile=P(3, 1, 3, 1),
  openings=[O('india-do-rei', 'black'), O('siciliana-dragao', 'black')], openingsNote='estilo',
  lesson=dict(title='Imaginação no ataque', text='Às vezes o lance decisivo é um que ninguém espera. Considere todos os xeques, capturas e ameaças, inclusive sacrifícios de dama.'),
  quiz=[Q('Contra quem Nezhmetdinov jogou uma de suas partidas mais famosas, em 1958?', ['Lev Polugaevsky', 'Garry Kasparov', 'Paul Morphy'], 0, 'Ele sacrificou a dama e caçou o rei branco.'),
        Q('Qual título Nezhmetdinov tinha?', ['Mestre Internacional', 'Campeão mundial', 'Grande Mestre honorário da FIDE'], 0, 'Ele nunca chegou a GM, apesar da força.'),
        Q('De qual região Nezhmetdinov era?', ['Tartaristão (Kazan)', 'Geórgia', 'Sibéria'], 0, 'Ele viveu em Kazan.')],
  themes=['sacrifice', 'exposedKing', 'mateIn3'], verify=['Datas (1912–1974)', 'Títulos da RSFSR (cinco)', 'Placar contra Tal'])

add(slug='larsen', name='Bent Larsen', born=1935, died=2010, country='Dinamarca', era='moderna',
  title='Sem título mundial; semifinalista dos Candidatos várias vezes.',
  summary=['O jogador ocidental mais forte dos anos 1960, antes de Fischer.', 'Jogava aberturas pouco comuns, como 1.b3, que leva o seu nome.', 'Venceu muitos torneios internacionais.'],
  style='Dinâmico', traits=['Aberturas originais', 'Otimismo', 'Luta'],
  profile=P(2, 2, 3, 2),
  openings=[O('larsen', 'white'), O('bird', 'white'), O('alekhine', 'black')], openingsNote='favoritas',
  lesson=dict(title='Tire o adversário da teoria', text='Uma abertura menos comum, mas sólida, leva o adversário a pensar por conta própria desde cedo. Conheça bem as ideias dela.'),
  quiz=[Q('Qual abertura leva o nome de Larsen?', ['1.b3', '1.e4 e5 2.f4', '1.d4 d5 2.c4'], 0, 'Abertura Larsen (ou Nimzowitsch-Larsen).'),
        Q('De que país era Larsen?', ['Dinamarca', 'Suécia', 'Noruega'], 0, 'Ele também viveu muitos anos na Argentina.'),
        Q('Qual partida famosa Larsen perdeu em 1970, em 17 lances?', ['Contra Spassky, URSS x Resto do Mundo', 'Contra Morphy', 'Contra Carlsen'], 0, 'Spassky sacrificou a torre em h1.')],
  themes=['quietMove', 'middlegame', 'kingsideAttack'], verify=['Datas (1935–2010)', 'Candidatos (semifinais)', 'Anos na Argentina'])

# ——— Era moderna e atual ———
add(slug='ivanchuk', name='Vassily Ivanchuk', born=1969, died=None, country='Ucrânia', era='contemporaneos',
  title='Sem título mundial clássico; vice-campeão mundial da FIDE em 2002 e campeão mundial de xadrez rápido em 2016.',
  summary=['Um dos jogadores mais talentosos e imprevisíveis das últimas décadas.', 'Conhece uma variedade enorme de aberturas.', 'Esteve entre os primeiros do ranking mundial por muitos anos.'],
  style='Universal', traits=['Versatilidade', 'Criatividade', 'Conhecimento'],
  profile=P(2, 2, 3, 2),
  openings=[O('inglesa', 'white'), O('siciliana', 'black'), O('caro-kann', 'black')], openingsNote='estilo',
  lesson=dict(title='Conheça vários tipos de posição', text='Jogar aberturas diferentes amplia o seu entendimento: cada estrutura ensina planos novos. Varie sem perder a qualidade.'),
  quiz=[Q('De que país é Ivanchuk?', ['Ucrânia', 'Rússia', 'Polônia'], 0, 'Nasceu em 1969.'),
        Q('Qual título mundial Ivanchuk conquistou em 2016?', ['Xadrez rápido', 'Clássico', 'Xadrez por correspondência'], 0, 'Em Doha.'),
        Q('Ivanchuk é conhecido por jogar...', ['Muitas aberturas diferentes', 'Só 1.e4', 'Só gambitos'], 0, 'Ele é um dos mais versáteis.')],
  themes=['quietMove', 'intermezzo', 'kingsideAttack'], verify=['Ano de nascimento (1969)', 'Final da FIDE 2002', 'Mundial de rápidas 2016'])

add(slug='shirov', name='Alexei Shirov', born=1972, died=None, country='Letônia / Espanha', era='contemporaneos',
  title='Sem título mundial; venceu Kramnik num match de candidatos em 1998 e foi finalista do Mundial da FIDE em 2000.',
  summary=['Nascido em Riga, como Tal, e conhecido pelo estilo agressivo.', 'Autor do lance Bh3!! contra Topalov em Linares 1998.', 'Jogou também pela Espanha.'],
  style='Tático', traits=['Ataque', 'Complicações', 'Sacrifícios'],
  profile=P(3, 1, 3, 1),
  openings=[O('ruy-lopez', 'white'), O('siciliana-sveshnikov', 'black'), O('grunfeld', 'black')], openingsNote='estilo',
  lesson=dict(title='Complicar quando necessário', text='Numa posição difícil, criar complicações dá chances práticas. Shirov procurava o fogo no tabuleiro, como Tal.'),
  quiz=[Q('Em qual cidade Shirov nasceu?', ['Riga', 'Moscou', 'Madri'], 0, 'A mesma cidade de Mikhail Tal.'),
        Q('Qual lance famoso Shirov jogou contra Topalov em 1998?', ['Bh3!!, sacrificando o bispo no final', 'Qxh7+', 'O roque grande'], 0, 'Em Linares, num final de bispos de cores opostas.'),
        Q('Quem Shirov venceu no match de 1998?', ['Vladimir Kramnik', 'Garry Kasparov', 'Magnus Carlsen'], 0, 'O match contra Kasparov que viria depois não aconteceu.')],
  themes=['sacrifice', 'kingsideAttack', 'clearance'], verify=['Ano de nascimento (1972)', 'Match contra Kramnik (1998)', 'Final do Mundial FIDE 2000'])

add(slug='topalov', name='Veselin Topalov', born=1975, died=None, country='Bulgária', era='contemporaneos',
  title='Campeão mundial da FIDE em 2005 (San Luis); perdeu o match de unificação para Kramnik em 2006.',
  summary=['Venceu o Mundial da FIDE de 2005, um torneio em San Luis, Argentina.', 'Jogador agressivo, famoso pelos sacrifícios de qualidade.', 'Disputou o título mundial contra Anand em 2010.'],
  style='Dinâmico', traits=['Sacrifício de qualidade', 'Iniciativa', 'Preparação'],
  profile=P(3, 2, 3, 1),
  openings=[O('siciliana-najdorf', 'black'), O('grunfeld', 'black'), O('catala', 'white')], openingsNote='estilo',
  lesson=dict(title='A qualidade pela iniciativa', text='Entregar uma torre por uma peça menor (o "sacrifício de qualidade") pode valer a pena quando as peças que ficam são muito ativas.'),
  quiz=[Q('Onde Topalov conquistou o título mundial da FIDE em 2005?', ['San Luis, Argentina', 'Moscou', 'Nova York'], 0, 'Foi um torneio com oito jogadores.'),
        Q('Contra quem Topalov disputou o título mundial em 2010?', ['Viswanathan Anand', 'Magnus Carlsen', 'Garry Kasparov'], 0, 'Em Sófia; Anand venceu.'),
        Q('Topalov é famoso por qual tipo de sacrifício?', ['De qualidade', 'De dama na abertura', 'De rei'], 0, 'Torre por peça menor.')],
  themes=['sacrifice', 'kingsideAttack', 'deflection'], verify=['Ano de nascimento (1975)', 'San Luis 2005', 'Matches de 2006 e 2010'])

# ——— Mulheres ———
add(slug='chiburdanidze', name='Maia Chiburdanidze', born=1961, died=None, country='Geórgia', era='mulheres',
  title='Campeã mundial feminina: 1978–1991.',
  summary=['Conquistou o título aos 17 anos, vencendo Nona Gaprindashvili.', 'Manteve o título por 13 anos.', 'Liderou a Geórgia e a União Soviética em várias Olimpíadas.'],
  style='Universal', traits=['Técnica', 'Solidez', 'Ataque'],
  profile=P(2, 2, 2, 2),
  openings=[O('siciliana', 'black'), O('ruy-lopez', 'white')], openingsNote='estilo',
  lesson=dict(title='Vença as posições simples', text='Uma vantagem pequena, bem conduzida, vira vitória. Muitas partidas se decidem na técnica, não nas combinações.'),
  quiz=[Q('Quem Chiburdanidze venceu para ser campeã em 1978?', ['Nona Gaprindashvili', 'Xie Jun', 'Judit Polgár'], 0, 'Ela tinha 17 anos.'),
        Q('Por quanto tempo Chiburdanidze foi campeã mundial?', ['13 anos (1978–1991)', 'Um ano', '30 anos'], 0, 'Perdeu o título para Xie Jun.'),
        Q('De que país é Chiburdanidze?', ['Geórgia', 'Armênia', 'Ucrânia'], 0, 'A mesma terra de Gaprindashvili.')],
  themes=['fork', 'rookEndgame', 'pin'], verify=['Ano de nascimento (1961)', 'Título 1978–1991'])

add(slug='xie-jun', name='Xie Jun', born=1970, died=None, country='China', era='mulheres',
  title='Campeã mundial feminina: 1991–1996 e 1999–2001.',
  summary=['A primeira campeã mundial da China.', 'Venceu Maia Chiburdanidze em 1991.', 'Depois da carreira, trabalhou na organização do esporte.'],
  style='Dinâmico', traits=['Iniciativa', 'Ataque', 'Preparação'],
  profile=P(2, 2, 3, 2),
  openings=[O('siciliana', 'black'), O('ruy-lopez', 'white')], openingsNote='estilo',
  lesson=dict(title='Abrir caminho para outros', text='Cada vitória importante inspira quem vem depois. O sucesso de Xie Jun ajudou a criar a forte escola chinesa de xadrez feminino.'),
  quiz=[Q('Xie Jun foi a primeira campeã mundial de qual país?', ['China', 'Índia', 'Japão'], 0, 'Em 1991.'),
        Q('Quem Xie Jun venceu em 1991?', ['Maia Chiburdanidze', 'Hou Yifan', 'Susan Polgar'], 0, 'Encerrando 13 anos de reinado.'),
        Q('Quantas vezes Xie Jun conquistou o título?', ['Duas', 'Uma', 'Cinco'], 0, 'Em 1991 e de novo em 1999.')],
  themes=['fork', 'kingsideAttack', 'sacrifice'], verify=['Ano de nascimento (1970)', 'Períodos de título (1991–1996, 1999–2001)'])

add(slug='ju-wenjun', name='Ju Wenjun', born=1991, died=None, country='China', era='mulheres',
  title='Campeã mundial feminina desde 2018.',
  summary=['Conquistou o título em 2018 e o defendeu em vários matches.', 'Também foi campeã mundial de xadrez rápido.', 'Uma das jogadoras mais fortes do mundo.'],
  style='Universal', traits=['Técnica', 'Defesa', 'Preparação'],
  profile=P(2, 3, 2, 2),
  openings=[O('gambito-da-dama-recusado', 'black'), O('catala', 'white')], openingsNote='estilo',
  lesson=dict(title='Constância', text='Ficar no topo exige jogar bem partida após partida. Evite riscos desnecessários e aproveite os erros do adversário.'),
  quiz=[Q('Desde quando Ju Wenjun é campeã mundial feminina?', ['2018', '1991', '2008'], 0, 'Ela defendeu o título em matches seguintes.'),
        Q('De que país é Ju Wenjun?', ['China', 'Coreia do Sul', 'Vietnã'], 0, 'Nasceu em Xangai.'),
        Q('Ju Wenjun também venceu qual mundial?', ['De xadrez rápido', 'De xadrez 960', 'De problemas'], 0, 'O Mundial de rápidas feminino.')],
  themes=['quietMove', 'pin', 'rookEndgame'], verify=['Ano de nascimento (1991)', 'Título desde 2018 e defesas', 'Mundial de rápidas', 'Cidade natal (Xangai)'])

add(slug='kosteniuk', name='Alexandra Kosteniuk', born=1984, died=None, country='Rússia / Suíça', era='mulheres',
  title='Campeã mundial feminina: 2008–2010.',
  summary=['Grande mestre (título absoluto) desde 2004.', 'Conquistou o Mundial feminino em 2008.', 'Muito ativa na divulgação do xadrez para crianças.'],
  style='Dinâmico', traits=['Ataque', 'Iniciativa', 'Divulgação'],
  profile=P(3, 2, 2, 2),
  openings=[O('siciliana', 'black'), O('ruy-lopez', 'white')], openingsNote='estilo',
  lesson=dict(title='Divulgue o que você ama', text='Ensinar ajuda a aprender. Explicar uma ideia para alguém obriga você a entendê-la melhor.'),
  quiz=[Q('Em que ano Kosteniuk foi campeã mundial feminina?', ['2008', '1978', '2018'], 0, 'O título durou até 2010.'),
        Q('Kosteniuk tem o título de grande mestre absoluto?', ['Sim, desde 2004', 'Não', 'Só o título feminino'], 0, 'O título de GM vale para homens e mulheres.'),
        Q('Além de jogar, Kosteniuk é conhecida por quê?', ['Divulgar o xadrez', 'Criar motores de xadrez', 'Ser árbitra'], 0, 'Especialmente para crianças.')],
  themes=['fork', 'sacrifice', 'mateIn2'], verify=['Ano de nascimento (1984)', 'Título 2008–2010', 'GM em 2004', 'Federação atual (Suíça desde 2023)'])

# ——— Nova geração ———
add(slug='praggnanandhaa', name='Praggnanandhaa Rameshbabu', born=2005, died=None, country='Índia', era='contemporaneos',
  title='Sem título mundial; vice-campeão da Copa do Mundo de 2023.',
  summary=['Tornou-se grande mestre aos 12 anos.', 'Venceu Magnus Carlsen em partidas rápidas ainda adolescente.', 'Parte da geração que tornou a Índia uma potência do xadrez.'],
  style='Universal', traits=['Cálculo', 'Calma', 'Preparação'],
  profile=P(2, 2, 2, 2),
  openings=[O('catala', 'white'), O('gambito-da-dama-recusado', 'black')], openingsNote='estilo',
  lesson=dict(title='Comece cedo, estude sempre', text='Os grandes talentos treinam todos os dias. Resolver táticas e analisar as próprias partidas é o caminho mais curto para melhorar.'),
  quiz=[Q('Com que idade Praggnanandhaa virou grande mestre?', ['12 anos', '25 anos', '40 anos'], 0, 'Em 2018.'),
        Q('Em qual competição Praggnanandhaa foi vice-campeão em 2023?', ['Copa do Mundo da FIDE', 'Olimpíada', 'Mundial júnior'], 0, 'Perdeu a final para Carlsen.'),
        Q('De que país é Praggnanandhaa?', ['Índia', 'Sri Lanka', 'Bangladesh'], 0, 'Nasceu em Chennai.')],
  themes=['fork', 'middlegame', 'intermezzo'], verify=['Ano de nascimento (2005)', 'GM em 2018, aos 12 anos', 'Final da Copa do Mundo 2023'])

add(slug='erigaisi', name='Arjun Erigaisi', born=2003, died=None, country='Índia', era='contemporaneos',
  title='Sem título mundial; chegou ao top 5 do ranking mundial.',
  summary=['Um dos grandes mestres indianos mais fortes da nova geração.', 'Conhecido pelo estilo combativo e por jogar muitas partidas.', 'Passou dos 2.800 pontos de rating.'],
  style='Dinâmico', traits=['Combatividade', 'Iniciativa', 'Ritmo'],
  profile=P(2, 2, 3, 2),
  openings=[O('ruy-lopez', 'white'), O('siciliana', 'black')], openingsNote='estilo',
  lesson=dict(title='Jogue para vencer', text='Evitar empates rápidos e manter a tensão dá ao adversário mais chances de errar. É preciso energia para jogar assim.'),
  quiz=[Q('De que país é Arjun Erigaisi?', ['Índia', 'Nepal', 'Paquistão'], 0, 'Ele é de Telangana.'),
        Q('Qual marca de rating Erigaisi ultrapassou?', ['2.800', '1.500', '3.500'], 0, 'Poucos jogadores na história passaram de 2.800.'),
        Q('O estilo de Erigaisi é descrito como...', ['Combativo', 'Muito passivo', 'Só de finais'], 0, 'Ele joga para vencer.')],
  themes=['kingsideAttack', 'fork', 'sacrifice'], verify=['Ano de nascimento (2003)', 'Rating acima de 2.800 (2024)', 'Melhor posição no ranking'])

add(slug='abdusattorov', name='Nodirbek Abdusattorov', born=2004, died=None, country='Uzbequistão', era='contemporaneos',
  title='Sem título mundial clássico; campeão mundial de xadrez rápido em 2021.',
  summary=['Venceu o Mundial de rápidas de 2021 aos 17 anos.', 'Liderou o Uzbequistão na conquista da Olimpíada de 2022.', 'Um dos jogadores jovens mais fortes do mundo.'],
  style='Universal', traits=['Cálculo', 'Técnica', 'Sangue-frio'],
  profile=P(2, 2, 2, 3),
  openings=[O('catala', 'white'), O('grunfeld', 'black')], openingsNote='estilo',
  lesson=dict(title='Sangue-frio no tempo curto', text='Em partidas rápidas, lances simples e seguros valem mais do que cálculos longos. Guarde tempo para os momentos críticos.'),
  quiz=[Q('Qual título Abdusattorov conquistou em 2021?', ['Campeão mundial de xadrez rápido', 'Campeão mundial clássico', 'Campeão mundial júnior de blitz'], 0, 'Em Varsóvia, aos 17 anos.'),
        Q('Que competição o Uzbequistão venceu em 2022?', ['A Olimpíada de Xadrez', 'A Copa do Mundo', 'O Grand Prix'], 0, 'Em Chennai, Índia.'),
        Q('De que país é Abdusattorov?', ['Uzbequistão', 'Cazaquistão', 'Turquia'], 0, 'Nasceu em Tashkent.')],
  themes=['fork', 'quietMove', 'rookEndgame'], verify=['Ano de nascimento (2004)', 'Mundial de rápidas 2021 (Varsóvia)', 'Olimpíada 2022'])

add(slug='firouzja', name='Alireza Firouzja', born=2003, died=None, country='Irã / França', era='contemporaneos',
  title='Sem título mundial; chegou ao 2º lugar do ranking mundial ainda adolescente.',
  summary=['Passou dos 2.800 pontos aos 18 anos, o mais jovem a conseguir isso até então.', 'Nasceu no Irã e passou a jogar pela França em 2019.', 'Venceu o Grand Swiss da FIDE em 2021.'],
  style='Dinâmico', traits=['Ataque', 'Velocidade', 'Ousadia'],
  profile=P(3, 2, 3, 2),
  openings=[O('ruy-lopez', 'white'), O('siciliana', 'black')], openingsNote='estilo',
  lesson=dict(title='Ousadia com cálculo', text='Jogar de forma ousada funciona quando o cálculo acompanha. Verifique as respostas do adversário antes de arriscar.'),
  quiz=[Q('Por qual país Firouzja joga desde 2019?', ['França', 'Estados Unidos', 'Alemanha'], 0, 'Ele nasceu no Irã.'),
        Q('Qual torneio Firouzja venceu em 2021?', ['O Grand Swiss da FIDE', 'O Mundial clássico', 'A Olimpíada'], 0, 'Isso o classificou para os Candidatos de 2022.'),
        Q('Qual marca Firouzja ultrapassou aos 18 anos?', ['2.800 pontos de rating', '1.000 partidas online', '3.000 pontos'], 0, 'O mais jovem até então.')],
  themes=['kingsideAttack', 'sacrifice', 'fork'], verify=['Ano de nascimento (2003)', 'Mudança para a federação francesa (2019)', 'Grand Swiss 2021', '2.800 aos 18 anos (2021)'])

# ——— Brasil ———
add(slug='vescovi', name='Giovanni Vescovi', born=1978, died=None, country='Brasil', era='brasileiros',
  title='Sem título mundial; grande mestre e várias vezes campeão brasileiro.',
  summary=['Um dos grandes mestres mais fortes da história do Brasil.', 'Representou o país em várias Olimpíadas de Xadrez.', 'Conhecido pela preparação de aberturas e pelo jogo agudo.'],
  style='Dinâmico', traits=['Preparação', 'Iniciativa', 'Jogo agudo'],
  profile=P(2, 2, 3, 2),
  openings=[O('siciliana', 'black'), O('ruy-lopez', 'white')], openingsNote='estilo',
  lesson=dict(title='Prepare-se para o adversário', text='Antes de uma partida importante, veja como o adversário costuma jogar. Ir para posições que você conhece melhor do que ele é uma vantagem real.'),
  quiz=[Q('De que país é Giovanni Vescovi?', ['Brasil', 'Itália', 'Uruguai'], 0, 'Nasceu em Porto Alegre.'),
        Q('Vescovi representou o Brasil em qual competição?', ['Olimpíadas de Xadrez', 'Copa América de futebol', 'Jogos Pan-Americanos de vôlei'], 0, 'Várias vezes.'),
        Q('Qual título Vescovi tem?', ['Grande mestre', 'Campeão mundial', 'Árbitro internacional'], 0, 'Um dos GMs brasileiros mais fortes.')],
  themes=['fork', 'sacrifice', 'kingsideAttack'], verify=['Ano de nascimento (1978)', 'Cidade natal (Porto Alegre)', 'Títulos brasileiros (quantidade e anos)', 'Ano do título de GM'])
