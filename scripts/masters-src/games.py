# Partidas famosas (PGN). Comentários entre chaves nos lances-chave.
# Cada partida: white, black, year, event, result, why, pgn.
G = {}

G['opera'] = dict(white='Paul Morphy', black='Duque de Brunswick e Conde Isouard', year=1858, event='Paris (Ópera)', result='1-0',
  why='A partida mais ensinada do xadrez: desenvolvimento rápido, colunas abertas e mate com sacrifícios.',
  pgn='1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 {Desenvolve com ameaça a f7. [%cal Gc4f7,Gf3f7]} Nf6 7. Qb3 {Ataque duplo: f7 e b7.} Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 {Sacrifica o cavalo para abrir linhas contra o rei preso no centro.} cxb5 11. Bxb5+ Nbd7 12. O-O-O {Todas as peças entram no ataque. [%cal Gd1d7]} Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ {Sacrifício da dama!} Nxb8 17. Rd8# {Mate com torre e bispo.}')

G['steinitz-bardeleben'] = dict(white='Wilhelm Steinitz', black='Curt von Bardeleben', year=1895, event='Hastings', result='1-0',
  why='Steinitz mantém o rei adversário no centro e termina com uma série famosa de xeques de torre.',
  pgn='1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Nc3 d5 8. exd5 Nxd5 9. O-O Be6 10. Bg5 Be7 11. Bxd5 Bxd5 12. Nxd5 Qxd5 13. Bxe7 Nxe7 14. Re1 {O rei preto ainda está no centro. [%csl Te8]} f6 15. Qe2 Qd7 16. Rac1 c6 17. d5 {Ruptura que abre a coluna e. [%cal Gd4d5]} cxd5 18. Nd4 Kf7 19. Ne6 Rhc8 20. Qg4 g6 21. Ng5+ Ke8 22. Rxe7+ {A torre não pode ser capturada sem perder material.} Kf8 23. Rf7+ Kg8 24. Rg7+ Kh8 25. Rxh7+ {Von Bardeleben abandonou o torneio; o mate é forçado.}')

G['lasker-bauer'] = dict(white='Emanuel Lasker', black='Johann Bauer', year=1889, event='Amsterdã', result='1-0',
  why='O primeiro sacrifício duplo de bispos famoso: os dois bispos são entregues para abrir o rei.',
  pgn='1. f4 d5 2. e3 Nf6 3. b3 e6 4. Bb2 Be7 5. Bd3 b6 6. Nc3 Bb7 7. Nf3 Nbd7 8. O-O O-O 9. Ne2 c5 10. Ng3 Qc7 11. Ne5 Nxe5 12. Bxe5 Qc6 13. Qe2 a6 14. Nh5 Nxh5 15. Bxh7+ {Primeiro bispo. [%cal Gd3h7]} Kxh7 16. Qxh5+ Kg8 17. Bxg7 {Segundo bispo: o rei fica nu.} Kxg7 18. Qg4+ Kh7 19. Rf3 {A torre entra no ataque. [%cal Gf3h3]} e5 20. Rh3+ Qh6 21. Rxh6+ Kxh6 22. Qd7 {Garfo: ganha um bispo e o material volta com sobra.} Bf6 23. Qxb7 Kg7 24. Rf1 Rab8 25. Qd7 Rfd8 26. Qg4+ Kf8 27. fxe5 Bg7 28. e6 Rb7 29. Qg6 f6 30. Rxf6+ Bxf6 31. Qxf6+ Ke8 32. Qh8+ Ke7 33. Qg7+ 1-0')

G['seculo'] = dict(white='Donald Byrne', black='Bobby Fischer', year=1956, event='Nova York (Rosenwald)', result='0-1',
  why='"A Partida do Século": Fischer, com 13 anos, entrega a dama e coordena as peças menores até o mate.',
  pgn='1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 {Golpe surpreendente: se Cxa4, Cxe4 com ganho.} 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 {O famoso sacrifício da dama. [%cal Ge6c4]} 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ {Moinho: o cavalo coleta material com xeques descobertos.} 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2# 0-1')

G['fischer-spassky-6'] = dict(white='Bobby Fischer', black='Boris Spassky', year=1972, event='Reykjavík, partida 6 do Mundial', result='1-0',
  why='Fischer abre com 1.c4 pela primeira vez e vence com controle posicional perfeito; Spassky aplaudiu.',
  pgn='1. c4 e6 2. Nf3 d5 3. d4 Nf6 4. Nc3 Be7 5. Bg5 O-O 6. e3 h6 7. Bh4 b6 8. cxd5 Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6 12. Qa4 c5 13. Qa3 Rc8 14. Bb5 a6 15. dxc5 bxc5 {Peões pendentes em c5 e d5: alvos.} 16. O-O Ra7 17. Be2 Nd7 18. Nd4 Qf8 19. Nxe6 fxe6 20. e4 {Ataca a cadeia central.} d4 21. f4 Qe7 22. e5 {Fixa a estrutura; agora o ataque vai à ala do rei. [%csl Ge5]} Rb8 23. Bc4 Kh8 24. Qh3 Nf8 25. b3 a5 26. f5 exf5 27. Rxf5 Nh7 28. Rcf1 Qd8 29. Qg3 Re7 30. h4 Rbb7 31. e6 Rbc7 32. Qe5 Qe8 33. a4 Qd8 34. R1f2 Qe8 35. R2f3 Qd8 36. Bd3 Qe8 37. Qe4 Nf6 38. Rxf6 {Sacrifício de qualidade que encerra a partida.} gxf6 39. Rxf6 Kg8 40. Bc4 Kh8 41. Qf4 1-0')

G['kasparov-topalov'] = dict(white='Garry Kasparov', black='Veselin Topalov', year=1999, event='Wijk aan Zee', result='1-0',
  why='"A Imortal de Kasparov": um sacrifício de torre (24.Txd4!!) leva o rei preto numa caçada pelo tabuleiro.',
  pgn='1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 {O sacrifício famoso: abre caminho para o rei preto. [%cal Gd4d6]} cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7 1-0')

G['carlsen-ernst'] = dict(white='Magnus Carlsen', black='Sipke Ernst', year=2004, event='Wijk aan Zee (grupo C)', result='1-0',
  why='Carlsen, com 13 anos, sacrifica peças contra a Caro-Kann e dá mate com a dama e a torre.',
  pgn='1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bf4 Ngf6 12. O-O-O Be7 13. Ne4 Qa5 14. Kb1 O-O 15. Nxf6+ Nxf6 16. Ne5 Rad8 17. Qe2 c5 18. Ng6 {Sacrifício de cavalo para abrir a coluna f e o rei.} fxg6 19. Qxe6+ Kh8 20. hxg6 Ng8 21. Bxh6 {Mais um sacrifício: abre a coluna h. [%cal Gh1h8]} gxh6 22. Rxh6+ Nxh6 23. Qxe7 Nf7 24. gxf7 Kg7 25. Rd3 Rd6 26. Rg3+ Rg6 27. Qe5+ Kxf7 28. Qf5+ Rf6 29. Qd7# 1-0')

G['botvinnik-capablanca'] = dict(white='Mikhail Botvinnik', black='José Raúl Capablanca', year=1938, event='AVRO (Holanda)', result='1-0',
  why='Plano estratégico claro (centro e4-e5, f4-f5) coroado por um sacrifício de bispo (30.Ba3!).',
  pgn='1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 d5 5. a3 Bxc3+ 6. bxc3 c5 7. cxd5 exd5 8. Bd3 O-O 9. Ne2 b6 10. O-O Ba6 11. Bxa6 Nxa6 12. Bb2 Qd7 13. a4 Rfe8 14. Qd3 c4 {As pretas ganham a ala da dama; as brancas jogarão no centro e na ala do rei.} 15. Qc2 Nb8 16. Rae1 Nc6 17. Ng3 Na5 18. f3 Nb3 19. e4 {A ruptura planejada. [%cal Ge3e4]} Qxa4 20. e5 Nd7 21. Qf2 g6 22. f4 f5 23. exf6 Nxf6 24. f5 Rxe1 25. Rxe1 Re8 26. Re6 Rxe6 27. fxe6 Kg7 28. Qf4 Qe8 29. Qe5 Qe7 30. Ba3 {Sacrifício que desvia a dama da defesa. [%cal Gb2a3]} Qxa3 31. Nh5+ gxh5 32. Qg5+ Kf8 33. Qxf6+ Kg8 34. e7 Qc1+ 35. Kf2 Qc2+ 36. Kg3 Qd3+ 37. Kh4 Qe4+ 38. Kxh5 Qe2+ 39. Kh4 Qe4+ 40. g4 Qe1+ 41. Kh5 1-0')

G['karpov-kasparov-16'] = dict(white='Anatoly Karpov', black='Garry Kasparov', year=1985, event='Moscou, partida 16 do Mundial', result='0-1',
  why='O "polvo" de Kasparov: um cavalo em d3 paralisa as peças brancas. Partida-chave do título de 1985.',
  pgn='1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nb5 d6 6. c4 Nf6 7. N1c3 a6 8. Na3 d5 {Gambito para ganhar atividade.} 9. cxd5 exd5 10. exd5 Nb4 11. Be2 Bc5 12. O-O O-O 13. Bf3 Bf5 14. Bg5 Re8 15. Qd2 b5 16. Rad1 Nd3 {O "polvo" em d3. [%csl Gd3]} 17. Nab1 h6 18. Bh4 b4 19. Na4 Bd6 20. Bg3 Rc8 21. b3 g5 22. Bxd6 Qxd6 23. g3 Nd7 24. Bg2 Qf6 25. a3 a5 26. axb4 axb4 27. Qa2 Bg6 28. d6 g4 29. Qd2 Kg7 30. f3 Qxd6 31. fxg4 Qd4+ 32. Kh1 Nf6 33. Rf4 Ne4 34. Qxd3 Nf2+ 35. Rxf2 Bxd3 36. Rfd2 Qe3 37. Rxd3 Rc1 38. Nb2 Qf2 39. Nd2 Rxd1+ 40. Nxd1 Re1+ 0-1')

G['tal-larsen'] = dict(white='Mikhail Tal', black='Bent Larsen', year=1965, event='Bled, Torneio de Candidatos (partida 10)', result='1-0',
  why='Sacrifício de cavalo em d5 numa Siciliana: Tal troca material por linhas abertas e iniciativa duradoura.',
  pgn='1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 e6 5. Nc3 d6 6. Be3 Nf6 7. f4 Be7 8. Qf3 O-O 9. O-O-O Qc7 10. Ndb5 Qb8 11. g4 a6 12. Nd4 Nxd4 13. Bxd4 b5 14. g5 Nd7 15. Bd3 b4 16. Nd5 {O sacrifício típico de Tal: abre a coluna e e as linhas rumo ao rei preto. [%cal Gc3d5]} exd5 17. exd5 f5 18. Rde1 Rf7 19. h4 Bb7 20. Bxf5 Rxf5 21. Rxe7 Ne5 22. Qe4 Qf8 23. fxe5 Rf4 24. Qe3 Rf3 25. Qe2 Qxe7 26. Qxf3 dxe5 27. Re1 Rd8 28. Rxe5 Qd6 29. Qf4 Rf8 30. Qe4 b3 31. axb3 Rf1+ 32. Kd2 Qb4+ 33. c3 Qd6 34. Bc5 Qxc5 35. Re8+ Rf8 36. Qe6+ Kh8 37. Qf7 1-0')

G['spassky-bronstein'] = dict(white='Boris Spassky', black='David Bronstein', year=1960, event='Campeonato Soviético, Leningrado', result='1-0',
  why='Um Gambito do Rei brilhante, com sacrifício de torre; a posição final aparece no filme "Moscou contra 007".',
  pgn='1. e4 e5 2. f4 {Gambito do Rei.} exf4 3. Nf3 d5 4. exd5 Bd6 5. Nc3 Ne7 6. d4 O-O 7. Bd3 Nd7 8. O-O h6 9. Ne4 Nxd5 10. c4 Ne3 11. Bxe3 fxe3 12. c5 Be7 13. Bc2 Re8 14. Qd3 e2 15. Nd6 {Spassky ignora a ameaça de promoção e ataca. [%cal Gd3h7]} Nf8 16. Nxf7 exf1=Q+ 17. Rxf1 Bf5 18. Qxf5 Qd7 19. Qf4 Bf6 20. N3e5 Qe7 21. Bb3 Bxe5 22. Nxe5+ Kh7 23. Qe4+ 1-0')

G['polgar-kasparov'] = dict(white='Judit Polgár', black='Garry Kasparov', year=2002, event='Moscou, Rússia x Resto do Mundo (rápida)', result='1-0',
  why='Judit vence o número 1 do mundo no final da Berlinense, com técnica paciente e torres ativas.',
  pgn='1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8 {O final da Berlinense: as pretas têm o par de bispos, as brancas a maioria na ala do rei.} 9. Nc3 h6 10. Rd1+ Ke8 11. h3 Be7 12. Ne2 Nh4 13. Nxh4 Bxh4 14. Be3 Bf5 15. Nd4 Bh7 16. g4 Be7 17. Kg2 h5 18. Nf5 Bf8 19. Kf3 Bg6 20. Rd2 hxg4+ 21. hxg4 Rh3+ 22. Kg2 Rh7 23. Kg3 f6 24. Bf4 Bxf5 25. gxf5 fxe5 26. Re1 Bd6 27. Bxe5 Kd7 28. c4 c5 29. Bxd6 cxd6 30. Re6 {Torre ativa contra o peão fraco de d6.} Rah8 31. Rexd6+ Kc8 32. R2d5 Rh3+ 33. Kg2 Rh2+ 34. Kf3 R2h3+ 35. Ke4 b6 36. Rc6+ Kb8 37. Rd7 Rh2 38. Ke3 Rf8 39. Rcc7 Rxf5 40. Rb7+ Kc8 41. Rdc7+ Kd8 42. Rxg7 Kc8 1-0')
