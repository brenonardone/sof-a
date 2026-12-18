# Textos escritos à mão para as partidas famosas.
# ctx: contexto; why: por que é famosa; lessons: lições; notes: comentários por lance ("N.SAN" ou "N...SAN").
# Fatos que não estão no cabeçalho do PGN e que precisam de conferência vão em docs/fontes.md.
H = {
'anderssen-kieseritzky-1851': dict(
 ctx="Partida amistosa jogada em Londres em 1851, durante o primeiro grande torneio internacional. Ficou conhecida como a \"Imortal\".",
 why="Anderssen entrega um bispo, as duas torres e a dama para dar mate com as peças menores.",
 lessons=["Desenvolvimento rápido e peças ativas podem valer mais que material.", "Contra um rei preso no centro, cada tempo conta mais que um peão."],
 notes={"18.Bd6":"O lance que deixa as duas torres para as pretas: o bispo corta a fuga do rei por e7 e prepara o ataque. [%cal Gd6f8]",
        "19.e5":"Fecha a diagonal da dama preta e ameaça Nxg7+. As torres não importam: o rei preto está sem defensores.",
        "22.Qf6+":"O sacrifício final da dama abre a casa e7 para o bispo.",
        "23.Be7#":"Mate com três peças menores contra um exército inteiro. [%csl Rd8]"}),
'anderssen-dufresne-1852': dict(
 ctx="Partida amistosa jogada em Berlim em 1852. O apelido \"Sempre-Viva\" (Evergreen) é atribuído a Steinitz.",
 why="Um Gambito Evans que termina numa das combinações mais bonitas do século XIX.",
 lessons=["No gambito, o material entregue compra tempo e linhas abertas.", "Antes do lance brilhante vem a preparação: Anderssen coloca todas as peças em jogo."],
 notes={"19.Rad1":"Lance calmo no meio do ataque: Anderssen deixa a dama preta tomar o cavalo de f3 e coloca a última peça em jogo.",
        "20.Rxe7+":"Começa a combinação: a torre se entrega para abrir a coluna e e tirar o defensor de d7.",
        "21.Qxd7+":"Sacrifício de dama! O rei é obrigado a tomar e cai numa rede de bispos.",
        "24.Bxe7#":"Mate com dois bispos, apoiados pela torre em d1."}),
'morphy-opera-1858': dict(
 ctx="Morphy jogou esta partida num camarote da Ópera de Paris, em 1858, contra o duque de Brunswick e o conde Isouard, que se consultavam.",
 why="É o exemplo clássico de desenvolvimento rápido punindo um adversário que perde tempo.",
 lessons=["Desenvolva as peças antes de caçar material.", "Linhas abertas contra um rei no centro decidem a partida.", "Cravar peças impede a defesa de funcionar."],
 notes={"10.Nxb5":"Morphy entrega o cavalo para abrir linhas contra o rei preto, que ainda está no centro.",
        "13.Rxd7":"Sacrifício de qualidade: elimina o cavalo cravado e mantém a pressão na coluna d.",
        "16.Qb8+":"Sacrifício de dama que força Nxb8 e libera a casa d8 para a torre.",
        "17.Rd8#":"Mate com torre e bispo: a dama preta e o bispo de f8 assistem sem poder ajudar. [%csl Re8]"}),
'paulsen-morphy-1857': dict(
 ctx="Partida do Primeiro Congresso Americano de Xadrez, Nova York, 1857, torneio que Morphy venceu.",
 why="Morphy entrega a dama em 17...Qxf3 para abrir o rei branco e vence com bispos e torres.",
 lessons=["Um sacrifício de dama só funciona se as outras peças estiverem prontas para atacar.", "O rei sem peões na frente é um alvo permanente."],
 notes={"17...Qxf3":"O famoso sacrifício de dama: as pretas destroem a cobertura do rei branco. [%cal Rd3f3]",
        "18...Rg6+":"As torres e os bispos entram no ataque com xeques: a dama branca, longe em a6, não ajuda na defesa."}),
'mcdonnell-bourdonnais-1834': dict(
 ctx="Partida da série de matches entre Alexander McDonnell e Louis-Charles de La Bourdonnais, em Londres, em 1834.",
 why="A massa de peões centrais das pretas avança até a sétima fileira e paralisa as peças brancas.",
 lessons=["Peões centrais unidos e avançados podem valer mais que uma peça.", "Peões na sétima fileira prendem as peças do adversário na defesa."]),
'steinitz-bardeleben-1895': dict(
 ctx="Partida do torneio de Hastings de 1895, um dos mais fortes do século XIX.",
 why="Steinitz usa a torre em xeques sucessivos (22.Rxe7+) e as pretas não podem tomá-la sem levar mate.",
 lessons=["Peças que não podem tomar porque estão sobrecarregadas são a base das combinações.", "Rei sem roque no centro é alvo de ataques com torres."],
 notes={"17.d5":"Steinitz sacrifica um peão para abrir a coluna d e a diagonal para o cavalo.",
        "22.Rxe7+":"A torre se oferece e não pode ser tomada: se Qxe7 ou Kxe7, as brancas ganham com xeques. [%cal Ge1e7]",
        "25.Rxh7+":"As pretas abandonaram aqui: há mate forçado em poucos lances."}),
'zukertort-blackburne-1883': dict(
 ctx="Partida do torneio de Londres de 1883, vencido por Zukertort.",
 why="Zukertort sacrifica a dama numa combinação longa que termina com um ataque direto ao rei.",
 lessons=["Na posição de peões fechados, o lado que abre linhas primeiro dita o jogo.", "Uma combinação longa começa com uma avaliação correta: as peças brancas estavam mais perto do rei."]),
'lasker-bauer-1889': dict(
 ctx="Partida do torneio de Amsterdã de 1889, com o jovem Emanuel Lasker.",
 why="É o exemplo mais conhecido do sacrifício duplo de bispos (15.Bxh7+ e 17.Bxg7).",
 lessons=["Dois bispos apontando para o roque podem ser sacrificados para destruir os peões do rei.", "Depois do sacrifício, a dama e a torre precisam chegar rápido (Qg4+ e Rf3)."],
 notes={"15.Bxh7+":"Primeiro sacrifício: o bispo destrói o peão h7. [%cal Gd3h7]",
        "17.Bxg7":"Segundo sacrifício: agora o rei fica sem nenhum peão na frente. [%cal Gb2g7]",
        "19.Rf3":"A torre entra no ataque pela terceira fileira e ameaça Rh3+.",
        "23.Qxb7":"Depois do ataque, Lasker recupera o material com um garfo e fica com vantagem decisiva."}),
'pillsbury-lasker-1896': dict(
 ctx="Partida do torneio de São Petersburgo de 1895/96, com Lasker, Steinitz, Pillsbury e Chigorin.",
 why="Lasker entrega material e expõe o rei branco num ataque direto.",
 lessons=["A troca de uma torre por uma peça menor vale se abrir o rei adversário.", "Defender bem é ganhar tempo para o contra-ataque."]),
'rotlewi-rubinstein-1907': dict(
 ctx="Partida jogada em Łódź em 1907. É chamada de \"Imortal de Rubinstein\".",
 why="Rubinstein entrega a dama (22...Rxc3) e as torres para dar mate com os bispos.",
 lessons=["Bispos em diagonais longas e abertas apontando para o roque são uma arma decisiva.", "O momento certo para o sacrifício é quando todas as peças estão prontas."],
 notes={"22...Rxc3":"Primeiro golpe: a torre elimina o defensor de e4 e deixa a dama ser tomada. [%cal Rc8c3]",
        "23...Rd2":"Mais um sacrifício: a torre desvia a dama branca da defesa.",
        "25...Rh3":"Nada mais segura o mate em h2. [%csl Rh2]"}),
'levitsky-marshall-1912': dict(
 ctx="Partida do torneio de Breslau de 1912.",
 why="O lance final 23...Qg3!! deixa a dama ser tomada de três formas, e todas perdem.",
 lessons=["Um lance pode ameaçar duas coisas ao mesmo tempo: mate e captura da dama.", "Procure lances \"impossíveis\": às vezes a dama pode ir para a casa atacada."],
 notes={"23...Qg3":"O lance das \"moedas de ouro\": hxg3 permite Ne2#, fxg3 permite Ne2+ e Qxg3 permite Ne2+ com ganho. [%cal Gc3g3]"}),
'capablanca-marshall-1918': dict(
 ctx="Partida do torneio de Nova York de 1918. Marshall estreou aqui o seu gambito na Ruy López, preparado há anos segundo os relatos.",
 why="Capablanca aceita o gambito, sofre um ataque forte e se defende com precisão até vencer.",
 lessons=["Aceitar um gambito exige saber se defender: troque as peças atacantes.", "Uma defesa sólida transforma a vantagem material em vitória."]),
'capablanca-tartakower-1924': dict(
 ctx="Partida do torneio de Nova York de 1924.",
 why="Um final de torres famoso: Capablanca entrega peões para ativar o rei.",
 lessons=["No final, o rei é uma peça de ataque.", "Torre ativa vale mais que um peão."]),
'reti-bogoljubow-1924': dict(
 ctx="Partida do torneio de Nova York de 1924.",
 why="Réti mostra o seu sistema hipermoderno: controlar o centro de longe com os bispos.",
 lessons=["Não é preciso ocupar o centro com peões: dá para controlá-lo com peças.", "Bispos em fianqueto atuam nas diagonais longas."]),
'reti-alekhine-1925': dict(
 ctx="Partida do torneio de Baden-Baden de 1925, vencido por Alekhine.",
 why="Alekhine calcula uma combinação longa, com a torre em e3 e os cavalos, que termina com ganho de material.",
 lessons=["Cavalos coordenados criam garfos e ameaças difíceis de ver.", "Pressionar uma peça cravada pode desmontar a defesa."]),
'saemisch-nimzowitsch-1923': dict(
 ctx="Partida jogada em Copenhague em 1923. É chamada de \"Imortal do zugzwang\".",
 why="As brancas abandonam com muitas peças no tabuleiro porque qualquer lance piora a posição.",
 lessons=["Zugzwang não é só coisa de final: no meio-jogo também pode faltar lance bom.", "Prender as peças do adversário vale mais que ganhar material."],
 notes={"25...h6":"Lance de espera: as brancas estão em zugzwang. Qualquer lance de peça perde material ou permite um ataque decisivo. [%csl Rg1,Re1]"}),
'bogoljubow-alekhine-1922': dict(
 ctx="Partida do torneio de Hastings de 1922.",
 why="Alekhine sacrifica material e promove um peão numa combinação muito longa.",
 lessons=["Um peão passado avançado pode decidir uma partida cheia de peças.", "Combinações longas são feitas de lances forçados."]),
'alekhine-nimzowitsch-1930': dict(
 ctx="Partida do torneio de San Remo de 1930, que Alekhine venceu com grande vantagem.",
 why="Alekhine forma uma bateria de torres e dama na coluna c e as pretas ficam paralisadas.",
 lessons=["Dobrar as peças pesadas numa coluna aberta cria pressão máxima.", "Às vezes a vitória vem por paralisação: as pretas ficam sem lances úteis."]),
'botvinnik-capablanca-1938': dict(
 ctx="Partida do torneio AVRO, nos Países Baixos, em 1938, que reuniu os oito melhores jogadores do mundo.",
 why="O sacrifício 30.Ba3 desvia a dama preta e permite a combinação Nh5+ com o peão de e7.",
 lessons=["Um peão passado avançado apoiado pela dama obriga a defesa a ficar presa.", "Desviar a peça que defende é um tema clássico de combinação."],
 notes={"30.Ba3":"Sacrifício de desvio: a dama preta abandona a defesa da casa decisiva. [%cal Gb2a3]",
        "31.Nh5+":"Mais um sacrifício: abre o caminho da dama até f6 e o peão e7 chega perto da promoção."}),
'byrne-fischer-1956': dict(
 ctx="Partida do torneio Rosenwald, em Nova York, em 1956. Bobby Fischer tinha 13 anos. Ficou conhecida como a \"Partida do Século\".",
 why="Fischer entrega a dama (17...Be6) e recebe em troca uma avalanche de peças que dão mate.",
 lessons=["Com o rei adversário no centro, desenvolver rápido vale mais que material.", "O \"moinho\" (xeques descobertos repetidos) ganha muito material."],
 notes={"11...Na4":"O lance que começa tudo: o cavalo se oferece para desmontar as peças brancas no centro.",
        "17...Be6":"O famoso sacrifício de dama: Fischer recebe torre, bispos e peões em troca. [%cal Gg4e6]",
        "18...Bxc4+":"Começa o moinho: xeques sucessivos do cavalo e do bispo recolhem material.",
        "41...Rc2#":"Mate com a torre e as peças menores. [%csl Rc1]"}),
'fischer-spassky-1972-6': dict(
 ctx="Sexta partida do match pelo título mundial entre Fischer e Spassky, em Reykjavik, 1972.",
 why="Fischer abriu com 1.c4, algo raro para ele, e venceu de forma tão limpa que, segundo os relatos, Spassky aplaudiu.",
 lessons=["Uma vitória posicional se constrói com pequenas vantagens.", "Trocar no momento certo deixa o adversário sem contrajogo."]),
'spassky-fischer-1972-3': dict(
 ctx="Terceira partida do match pelo título mundial de 1972, em Reykjavik. Foi a primeira vitória de Fischer sobre Spassky.",
 why="Fischer aceita peões dobrados com 11...Nh5 para ganhar atividade e vence.",
 lessons=["Estrutura de peões ruim pode valer a pena se as peças ganham atividade.", "Lances anti-intuitivos funcionam quando bem calculados."]),
'spassky-bronstein-1960': dict(
 ctx="Partida do 27º Campeonato Soviético, em Leningrado, 1960.",
 why="Um Gambito do Rei que lembra o século XIX: Spassky deixa as pretas promoverem e dá mate.",
 lessons=["No ataque, o tempo vale mais que uma dama nova.", "Peças concentradas perto do rei vencem peças distantes."],
 notes={"15.Nd6":"Spassky ignora o peão de e2, que vai promover, e leva as peças ao rei.",
        "16.Nxf7":"O cavalo destrói a cobertura do rei: o peão vira dama em f1 com xeque, mas é tarde."}),
'tal-larsen-1965': dict(
 ctx="Décima partida da semifinal dos Candidatos entre Tal e Larsen, em Bled, 1965.",
 why="O sacrifício 16.Nd5 é o exemplo clássico do estilo de Tal: material em troca de iniciativa duradoura.",
 lessons=["Sacrifícios sem cálculo completo podem ser certos quando dão iniciativa duradoura.", "Abrir linhas contra o rei vale mais que uma peça."],
 notes={"16.Nd5":"O sacrifício típico de Tal: abre a coluna e e as linhas rumo ao rei preto. [%cal Gc3d5]"}),
'botvinnik-tal-1960-6': dict(
 ctx="Sexta partida do match pelo título mundial de 1960, em Moscou.",
 why="O sacrifício de cavalo 21...Nf4 é um dos lances mais discutidos da história do xadrez.",
 lessons=["Na prática, um sacrifício difícil de refutar pode desorientar o adversário.", "Iniciativa é um recurso que se gasta: use-a antes que acabe."]),
'polugaevsky-nezhmetdinov-1958': dict(
 ctx="Partida jogada em Sochi em 1958, por Rashid Nezhmetdinov, famoso por seus ataques.",
 why="Nezhmetdinov sacrifica a dama e caça o rei branco pelo tabuleiro inteiro.",
 lessons=["Um rei que sai de casa pode ser caçado com xeques.", "Peças coordenadas valem mais que a dama."]),
'petrosian-spassky-1966-10': dict(
 ctx="Décima partida do match pelo título mundial de 1966, em Moscou.",
 why="Petrosian, conhecido pela profilaxia, vence com sacrifícios de qualidade e de dama.",
 lessons=["Até jogadores posicionais precisam calcular combinações.", "Sacrifícios de qualidade mudam o equilíbrio das peças."]),
'karpov-kasparov-1985-16': dict(
 ctx="Partida 16 do segundo match Karpov x Kasparov, em Moscou, 1985, que Kasparov venceu para se tornar campeão mundial.",
 why="O cavalo preto em d3 paralisa o jogo das brancas: um \"polvo\" no meio do campo adversário.",
 lessons=["Um posto avançado protegido por peão é ótimo para o cavalo.", "Peça que corta o adversário em dois vale mais que um peão."]),
'kasparov-topalov-1999': dict(
 ctx="Partida do torneio de Wijk aan Zee (Hoogovens), 1999.",
 why="Kasparov sacrifica a torre (24.Rxd4) e caça o rei preto até a primeira fileira das brancas.",
 lessons=["Um rei sem defensores pode ser caçado mesmo no meio do tabuleiro.", "Ataques longos se fazem com xeques e ameaças sucessivas."],
 notes={"24.Rxd4":"O sacrifício de torre que inicia a caça ao rei. [%cal Gd1d4]",
        "25.Re7+":"A segunda torre entra com xeque e o rei preto é empurrado para a frente.",
        "27.b4+":"O rei já está em a4: as brancas o cercam com peões e dama.",
        "33.c3+":"O rei preto continua a fuga e chega até a primeira fileira das brancas."}),
'deepblue-kasparov-1996-1': dict(
 ctx="Primeira partida do match de 1996 entre Kasparov e o computador Deep Blue, da IBM, em Filadélfia.",
 why="Foi a primeira vitória de um computador sobre um campeão mundial numa partida com ritmo de torneio. Kasparov venceu o match.",
 lessons=["Computadores calculam bem as posições abertas e táticas.", "Ganhar material e defender com precisão é o ponto forte das máquinas."]),
'kasparov-deepblue-1997-1': dict(
 ctx="Primeira partida da revanche de 1997 entre Kasparov e o Deep Blue, em Nova York.",
 why="Kasparov vence com jogo posicional, evitando as posições táticas em que a máquina era mais forte.",
 lessons=["Contra um adversário forte em cálculo, busque posições fechadas e planos longos."]),
'deepblue-kasparov-1997-2': dict(
 ctx="Segunda partida da revanche de 1997, em Nova York.",
 why="O Deep Blue joga de forma posicional e Kasparov abandona numa posição que, depois, se viu que poderia ser empatada.",
 lessons=["Abandonar cedo demais pode custar meio ponto: verifique as defesas.", "O lado psicológico conta, até contra uma máquina."]),
'deepblue-kasparov-1997-6': dict(
 ctx="Sexta e última partida da revanche de 1997. Com esta vitória, o Deep Blue venceu o match, o primeiro de um computador contra um campeão mundial.",
 why="Kasparov erra na abertura de uma Caro-Kann e o Deep Blue sacrifica o cavalo em e6 para atacar o rei.",
 lessons=["Na abertura, a ordem dos lances importa: um lance trocado pode perder.", "Um sacrifício conhecido da teoria pode decidir em poucos lances."],
 notes={"7...h6":"O erro: este lance permite o sacrifício conhecido em e6.",
        "8.Nxe6":"O Deep Blue sacrifica o cavalo e o rei preto fica preso no centro. [%cal Gg5e6]"}),
'karpov-unzicker-1974': dict(
 ctx="Partida da Olimpíada de Nice, em 1974.",
 why="Karpov estrangula a posição das pretas numa Ruy López fechada: controle de espaço até não sobrar jogada útil.",
 lessons=["Ganhar espaço tira as casas das peças adversárias.", "Às vezes a vitória vem sem nenhuma combinação."]),
'rbyrne-fischer-1963': dict(
 ctx="Partida do Campeonato dos Estados Unidos de 1963/64, que Fischer venceu com 11 vitórias em 11 partidas.",
 why="Fischer sacrifica o cavalo em f2 e as brancas abandonam quando muitos comentaristas ainda achavam que elas estavam melhor.",
 lessons=["Sacrifício no f2 (ou f7) contra o rei com roque pode abrir as diagonais.", "Antes de comemorar a vantagem, confira os xeques e as ameaças do adversário."],
 notes={"15...Nxf2":"O sacrifício que abre o rei branco. [%cal Rd3f2]",
        "21...Qd7":"As brancas abandonaram: o ataque das pretas na diagonal e na coluna d é decisivo."}),
'fischer-myagmarsuren-1967': dict(
 ctx="Partida do Interzonal de Sousse, 1967.",
 why="Fischer usa o Ataque Índio do Rei e vence com um ataque direto no roque.",
 lessons=["Sistemas fechados com fianqueto levam a ataques de peões contra o rei.", "Quando o centro está fechado, o ataque na ala é o plano natural."]),
'fischer-petrosian-1971-7': dict(
 ctx="Sétima partida da final dos Candidatos de 1971, em Buenos Aires.",
 why="Fischer troca o seu bom bispo por um cavalo e vence o final com o cavalo melhor que o bispo.",
 lessons=["Um cavalo forte contra um bispo ruim é uma vantagem duradoura.", "Saber quando trocar é tão importante quanto atacar."]),
'short-timman-1991': dict(
 ctx="Partida do torneio de Tilburg de 1991.",
 why="Short leva o rei branco de g1 até h6 (Kh2, Kg3, Kf4, Kg5 e Kh6) para dar mate.",
 lessons=["Com as peças adversárias presas, o próprio rei pode participar do ataque.", "Casas escuras enfraquecidas em volta do rei são uma porta de entrada."],
 notes={"31.Kh2":"Começa a famosa marcha do rei: ele vai participar do mate. [%cal Gh2g3,Gg3f4,Gf4g5]",
        "34.Kg5":"As pretas abandonaram: Kh6 e Qg7# é imparável."}),
'kasparov-anand-1995-10': dict(
 ctx="Décima partida do match pelo título mundial da PCA, em Nova York, 1995.",
 why="Kasparov usa uma novidade preparada na Ruy López Aberta e sacrifica uma torre para atacar.",
 lessons=["Preparação de abertura pode decidir uma partida de alto nível.", "Material sacrificado volta quando o ataque é forte."]),
'kramnik-kasparov-2000-2': dict(
 ctx="Segunda partida do match pelo título mundial clássico entre Kramnik e Kasparov, em Londres, 2000.",
 why="Kramnik vence Kasparov e abre caminho para o título. No mesmo match, a Defesa Berlim de Kramnik neutralizou Kasparov.",
 lessons=["Peões passados no final são uma vantagem que cresce com as trocas.", "Jogo sólido também vence campeões."]),
'carlsen-ernst-2004': dict(
 ctx="Partida do grupo C de Wijk aan Zee, 2004. Magnus Carlsen tinha 13 anos.",
 why="Carlsen sacrifica cavalo, bispo e torre contra a Caro-Kann e dá mate.",
 lessons=["Peões avançados na ala do rei (h5) preparam sacrifícios.", "Depois de abrir o rei, a dama e as torres entram com xeques."],
 notes={"18.Ng6":"O primeiro sacrifício: o cavalo não pode ser ignorado. [%cal Ge5g6]",
        "21.Bxh6":"Mais um sacrifício: o bispo destrói a última proteção do rei.",
        "29.Qd7#":"Mate com a dama, apoiada pelo peão de f7 e a torre."}),
'carlsen-anand-2013-5': dict(
 ctx="Quinta partida do match pelo título mundial de 2013, em Chennai, Índia.",
 why="Foi a primeira vitória de Carlsen no match: ele ganha um final de torres aparentemente igual.",
 lessons=["Pressionar em posições iguais força o adversário a acertar sempre.", "Finais de torres pedem torres ativas."]),
'anand-carlsen-2013-6': dict(
 ctx="Sexta partida do match pelo título mundial de 2013, em Chennai.",
 why="Carlsen vence outro final de torres, aproveitando um erro de Anand perto do fim.",
 lessons=["Em finais longos, a precisão até o último lance decide.", "Rei ativo e torre ativa vencem finais."]),
'aronian-anand-2013': dict(
 ctx="Partida do torneio de Wijk aan Zee (Tata Steel), 2013.",
 why="Anand sacrifica peças e torre numa Semi-Eslava e vence em 23 lances.",
 lessons=["Preparação de abertura e cálculo concreto se combinam.", "Peças sacrificadas são devolvidas pela iniciativa."],
 notes={"13...Ng4":"Anand responde ao ataque com sacrifício: o cavalo vai para o rei branco.",
        "23...Be3":"As brancas abandonaram: o bispo corta a defesa e não há como parar as ameaças."}),
'topalov-shirov-1998': dict(
 ctx="Partida do torneio de Linares de 1998.",
 why="O lance 47...Bh3!! sacrifica o bispo para abrir caminho ao rei preto num final de bispos de cores opostas.",
 lessons=["No final, o caminho do rei vale mais que uma peça.", "Bispos de cores opostas nem sempre empatam: peões passados separados decidem."],
 notes={"47...Bh3":"O famoso sacrifício: o bispo se entrega para que o rei preto chegue a f5 e e4. [%cal Gf7f5]"}),
'ivanchuk-jussupow-1991': dict(
 ctx="Quinta partida das quartas de final dos Candidatos, em Bruxelas, 1991.",
 why="Uma partida de ataques mútuos com sacrifícios dos dois lados.",
 lessons=["Em posições de ataques mútuos, a velocidade decide.", "Calcule as ameaças do adversário antes de sacrificar."]),
'botvinnik-portisch-1968': dict(
 ctx="Partida do torneio de Monte Carlo de 1968.",
 why="Botvinnik sacrifica as duas torres e entra com a dama no rei preto.",
 lessons=["A diagonal longa com bispo em fianqueto é uma arma de ataque.", "Torres podem ser entregues se a dama e os bispos chegam ao rei."]),
'geller-euwe-1953': dict(
 ctx="Partida do Torneio de Candidatos de Zurique, 1953.",
 why="Euwe deixa as brancas atacarem na ala do rei e vence com um contra-ataque calculado.",
 lessons=["Enquanto o adversário ataca, prepare o contragolpe.", "Uma torre sacrificada abre o caminho para as outras peças."]),
'averbakh-kotov-1953': dict(
 ctx="Partida do Torneio de Candidatos de Zurique, 1953.",
 why="Kotov sacrifica a dama em h3 e dá mate com torres e cavalo.",
 lessons=["Sacrifício de dama para tirar o rei de casa.", "Peças coordenadas dão mate mesmo sem a dama."]),
'euwe-alekhine-1935-26': dict(
 ctx="Partida 26 do match pelo título mundial de 1935, nos Países Baixos, que Euwe venceu.",
 why="É chamada de \"Pérola de Zandvoort\": Euwe vence uma partida tática contra o campeão.",
 lessons=["Um sacrifício de peça pode render uma iniciativa duradoura.", "Peões centrais avançados empurram as peças adversárias para trás."]),
'lasker-capablanca-1914': dict(
 ctx="Partida da final do torneio de São Petersburgo de 1914, decisiva para a vitória de Lasker no torneio.",
 why="Lasker escolhe a Variante das Trocas da Ruy López, que parecia empatada, e vence com plano claro.",
 lessons=["Uma posição simples também pode ser jogada para ganhar.", "Um cavalo forte em e6 corta a posição adversária."]),
'tal-smyslov-1959': dict(
 ctx="Partida do Torneio de Candidatos de 1959, jogado na Iugoslávia (Bled, Zagreb e Belgrado), que Tal venceu.",
 why="Tal ataca o rei de Smyslov numa Caro-Kann com sacrifícios.",
 lessons=["Ataques com peças contra o rei funcionam quando o centro está estável."]),
'morphy-anderssen-1858': dict(
 ctx="Partida do match entre Morphy e Anderssen, em Paris, 1858, que Morphy venceu com folga.",
 why="Morphy vence o melhor jogador europeu da época com desenvolvimento rápido e ataque.",
 lessons=["Desenvolvimento rápido cria vantagem real contra qualquer adversário."]),
'staunton-saintamant-1843': dict(
 ctx="Partida do match entre Staunton e Saint-Amant, em Paris, 1843, que Staunton venceu.",
 why="O match tornou Staunton o jogador mais forte do mundo naquele momento, segundo os historiadores.",
 lessons=["Jogo posicional sólido já existia antes de Steinitz."]),
'nimzowitsch-tarrasch-1914': dict(
 ctx="Partida da fase preliminar do torneio de São Petersburgo de 1914.",
 why="Tarrasch sacrifica os dois bispos contra o roque branco, um dos exemplos clássicos do tema.",
 lessons=["Dois bispos apontando para o roque podem ser sacrificados juntos.", "Lasker-Bauer 1889 e esta partida mostram o mesmo padrão."]),
'lasker-lawrence-1904': dict(
 ctx="Partida do torneio de Cambridge Springs de 1904.",
 why="Lasker conduz um final longo com técnica.",
 lessons=["No final, ative o rei e crie um peão passado."]),
'polugaevsky-tal-1969': dict(
 ctx="Partida do 37º Campeonato Soviético, 1969.",
 why="Polugaevsky vence Tal numa partida aguda.",
 lessons=["Preparação concreta é decisiva em linhas agudas."]),
'tal-hecht-1962': dict(
 ctx="Partida da Olimpíada de Varna, 1962.",
 why="Tal ataca o rei preto, que fica preso no centro.",
 lessons=["O rei no centro é alvo, mesmo com material a menos."]),
'fischer-benko-1963': dict(
 ctx="Partida do Campeonato dos Estados Unidos de 1963/64.",
 why="O lance 19.Rf6!! de Fischer cria ameaças impossíveis de parar no roque preto.",
 lessons=["Uma torre na sexta fileira, apoiada por peões, quebra o roque.", "Ameaças duplas contra o rei ganham rápido."],
 notes={"19.Rf6":"A torre vai para f6, onde não pode ser tomada sem consequências, e prepara e5. [%cal Gf1f6]"}),
'bronstein-ljubojevic-1973': dict(
 ctx="Partida do Interzonal de Petrópolis, no Brasil, em 1973.",
 why="Bronstein vence com uma combinação conhecida contra a Alekhine.",
 lessons=["Peças ativas criam combinações."]),
'larsen-spassky-1970': dict(
 ctx="Partida do match URSS x Resto do Mundo, em Belgrado, 1970.",
 why="Spassky vence em 17 lances com o sacrifício 14...Rh1!!.",
 lessons=["Peões avançados contra o roque abrem linhas para as torres.", "Um sacrifício de torre pode liberar o caminho do peão."],
 notes={"14...Rh1":"A torre se entrega para o peão de g3 avançar. [%cal Rh8h1]",
        "17...gxf1=Q+":"O peão vira dama com xeque e Larsen abandona."}),
'kasparov-karpov-1990-20': dict(
 ctx="Partida 20 do quinto match entre Kasparov e Karpov, em 1990 (Nova York e Lyon).",
 why="Kasparov vence com ataque direto numa Ruy López.",
 lessons=["Peças concentradas na ala do rei decidem ataques."]),
'karpov-kasparov-1984-27': dict(
 ctx="Partida 27 do primeiro match Karpov x Kasparov, em Moscou, 1984/85, que foi interrompido sem vencedor.",
 why="Karpov vence e chega a 5 vitórias contra 0, antes da recuperação de Kasparov.",
 lessons=["Pequenas vantagens acumuladas decidem partidas longas."]),
'kasparov-portisch-1983': dict(
 ctx="Partida do torneio de Nikšić, 1983.",
 why="Kasparov ataca o rei preto e vence Portisch.",
 lessons=["Bispos na diagonal longa preparam sacrifícios no roque."]),
'kasparov-shirov-1994': dict(
 ctx="Partida do torneio de Horgen, 1994.",
 why="Kasparov vence Shirov com ataque, numa Siciliana.",
 lessons=["Na Siciliana, o sacrifício em d5 ou e6 é um tema recorrente."]),
'kasparov-kramnik-1994': dict(
 ctx="Partida do torneio de Linares, 1994.",
 why="Kramnik vence Kasparov numa partida tática.",
 lessons=["O jogador que calcula melhor vence posições abertas."]),
'kramnik-anand-2008-3': dict(
 ctx="Terceira partida do match pelo título mundial de 2008, em Bonn, Alemanha.",
 why="Anand vence com as pretas numa Semi-Eslava preparada.",
 lessons=["Preparação profunda de abertura é decisiva em matches."]),
'karpov-kasparov-1985-24': dict(
 ctx="Partida 24, a última, do match pelo título mundial de 1985, em Moscou. Kasparov venceu e se tornou campeão mundial.",
 why="Karpov precisava vencer para manter o título; Kasparov defendeu e venceu na Siciliana Scheveningen.",
 lessons=["Em partidas decisivas, o contra-ataque pode ser a melhor defesa."]),
'polgar-kasparov-2002': dict(
 ctx="Partida do match Rússia x Resto do Mundo, em Moscou, 2002.",
 why="Judit Polgár vence Kasparov com as brancas, no final da Defesa Berlim, a mesma linha que Kasparov enfrentou contra Kramnik em 2000.",
 lessons=["No final da Berlim, a estrutura de peões e o rei ativo decidem.", "Torres na sétima fileira são muito fortes."]),
'kramnik-anand-2008-5': dict(
 ctx="Quinta partida do match pelo título mundial de 2008, em Bonn.",
 why="Anand vence de novo com as pretas na Semi-Eslava.",
 lessons=["Repetir uma linha bem preparada pode render mais pontos."]),
'carlsen-karjakin-2016-10': dict(
 ctx="Décima partida do match pelo título mundial de 2016, em Nova York.",
 why="Carlsen empata o match com esta vitória, depois de perder a oitava partida.",
 lessons=["Paciência em posições equilibradas pode dar a vitória."]),
'caruana-carlsen-2014': dict(
 ctx="Partida do Memorial Vugar Gashimov, em Shamkir, Azerbaijão, 2014.",
 why="Caruana vence Carlsen, então campeão mundial.",
 lessons=["Jogo preciso no meio-jogo vence até o campeão."]),
'rubinstein-lasker-1909': dict(
 ctx="Partida do torneio de São Petersburgo de 1909.",
 why="Rubinstein vence o campeão mundial com jogo posicional.",
 lessons=["Pressão constante sobre fraquezas fixas vence."]),
'capablanca-alekhine-1927': dict(
 ctx="Primeira partida do match pelo título mundial de 1927, em Buenos Aires.",
 why="Alekhine vence a primeira partida do match, com as pretas.",
 lessons=["Começar um match com vitória dá confiança e muda a dinâmica."]),
'alekhine-capablanca-1927': dict(
 ctx="Partida 12 do match pelo título mundial de 1927, em Buenos Aires, que Alekhine venceu.",
 why="Alekhine vence com técnica posicional, o estilo de Capablanca.",
 lessons=["Vencer o adversário no estilo dele mostra domínio completo."]),
'marshall-capablanca-1909': dict(
 ctx="Partida do match entre Marshall e Capablanca, nos Estados Unidos, em 1909, que Capablanca venceu.",
 why="Capablanca mostra a técnica de simplificação que marcou sua carreira.",
 lessons=["Trocar peças quando se tem vantagem simplifica a vitória."]),
'pillsbury-tarrasch-1895': dict(
 ctx="Partida do torneio de Hastings de 1895, vencido por Pillsbury.",
 why="Pillsbury ataca na ala do rei enquanto Tarrasch avança na ala da dama.",
 lessons=["Em ataques mútuos, quem chega primeiro ao rei vence."]),
'chigorin-steinitz-1889': dict(
 ctx="Primeira partida do match pelo título mundial de 1889, em Havana.",
 why="Chigorin vence com ataque, o estilo pelo qual era famoso.",
 lessons=["Ataque rápido contra um rei mal protegido."]),
'smyslov-botvinnik-1957': dict(
 ctx="Partida do match pelo título mundial de 1957, em Moscou, que Smyslov venceu.",
 why="Botvinnik vence esta partida, mas Smyslov ganha o match e se torna campeão.",
 lessons=["Jogo sólido nas aberturas leva a meio-jogos favoráveis."]),
'botvinnik-smyslov-1954': dict(
 ctx="Partida do match pelo título mundial de 1954, em Moscou, que terminou empatado (Botvinnik manteve o título).",
 why="Botvinnik vence com um ataque bem preparado.",
 lessons=["Preparação de abertura era o ponto forte de Botvinnik."]),
'petrosian-pachman-1961': dict(
 ctx="Partida do torneio de Bled, 1961.",
 why="Petrosian, conhecido como jogador posicional, sacrifica a dama em f6 e dá mate.",
 lessons=["Jogadores posicionais também calculam combinações.", "Bispo e torre contra o rei sem dama podem dar mate."],
 notes={"19.Qxf6+":"O sacrifício de dama que arrasta o rei para fora. [%cal Gf3f6]",
        "21.Bg7":"As pretas abandonaram: h4# ou Rf4 ameaçam mate."}),
'spassky-petrosian-1969': dict(
 ctx="Primeira partida do match pelo título mundial de 1969, em Moscou, que Spassky venceu.",
 why="Petrosian vence a primeira partida, mas Spassky conquista o título.",
 lessons=["Perder a primeira partida não decide o match."]),
'keres-spassky-1965': dict(
 ctx="Quarta partida das quartas de final dos Candidatos de 1965, em Riga.",
 why="Spassky vence Keres, um dos maiores jogadores que nunca foram campeões mundiais.",
 lessons=["Jogo universal: atacar e defender com a mesma qualidade."]),
'stein-portisch-1962': dict(
 ctx="Partida do Interzonal de Estocolmo, 1962.",
 why="Stein sacrifica o cavalo em g7 e o ataque decide em poucos lances.",
 lessons=["Cavalo em f5 contra o roque prepara sacrifícios em g7.", "Bispo em f6 com dama perto é sinal de mate."],
 notes={"19.Nxg7":"O sacrifício do cavalo destrói a cobertura do rei. [%cal Gf5g7]",
        "21.Qf3":"As pretas abandonaram: a dama vai para g3 ou h3 com ameaça de mate."}),
'portisch-karpov-1977': dict(
 ctx="Partida do Campeonato Europeu por Equipes, em Moscou, 1977.",
 why="Karpov vence com as pretas, num jogo de controle posicional.",
 lessons=["Controle de casas centrais é a base do jogo de Karpov."]),
'karpov-spassky-1974': dict(
 ctx="Primeira partida da semifinal dos Candidatos de 1974, em Leningrado, match que Karpov venceu.",
 why="Spassky vence esta partida, mas Karpov ganha o match.",
 lessons=["Um match se decide no conjunto das partidas."]),
'anand-topalov-2010': dict(
 ctx="Segunda partida do match pelo título mundial de 2010, em Sófia, Bulgária.",
 why="Anand vence com as brancas uma Catalã e empata o match.",
 lessons=["Na Catalã, o bispo em g2 pressiona a ala da dama."]),
'topalov-anand-2010': dict(
 ctx="Primeira partida do match pelo título mundial de 2010, em Sófia.",
 why="Topalov vence com um ataque preparado contra a Grünfeld.",
 lessons=["Preparação agressiva pode surpreender o adversário."]),
'polgar-shirov-1994': dict(
 ctx="Partida do torneio temático de Siciliana em Buenos Aires, 1994.",
 why="Judit Polgár vence Shirov, um dos jogadores mais agressivos da época.",
 lessons=["Na Siciliana, o ataque com peças vence o ataque com peões quando chega antes."]),
'polgar-anand-1999': dict(
 ctx="Partida do torneio de Dos Hermanas, Espanha, 1999.",
 why="Judit Polgár vence Anand com um ataque.",
 lessons=["Ataques bem preparados vencem jogadores do topo."]),
'mecking-tan-1973': dict(
 ctx="Partida do Interzonal de Petrópolis, no Brasil, em 1973. Henrique Mecking, o Mequinho, venceu esse Interzonal.",
 why="Uma vitória de Mequinho no torneio que o levou aos Candidatos.",
 lessons=["Pressão constante e técnica vencem em torneios longos."]),
}
