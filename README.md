# HUMANITY 404

Platform arcade a schermata singola (browser), ispirato alla meccanica di Snow Bros ma originale: i principi **Adam** e **Salomon** entrano nella rete per salvare la principessa **Humanity**, rapita dall'IA **A.I.D.A.**

Gioca: https://dempago.github.io/humanity404/

- Adam: frecce, SU salta, GIÙ due volte scende di un piano, SPAZIO spara/lancia · Salomon: A D, W salta, S due volte scende, F spara/lancia
- Dopo il personaggio si sceglie lo stile, uguale per i due giocatori:
  - **Classica**: il raggio congela e la sfera si lancia (punti doppi e cibo). Con C (G per il secondo giocatore) si lancia la bomba speciale: si parte con 3, ogni bonus ne aggiunge 3 e si accumulano.
  - **Bomb Mode**: Adam usa le bombe, Salomon il disco, una ogni secondo e mezzo.
- Bombe e disco stordiscono al primo colpo e spaccano al secondo (solo punti base).
- Principe oscuro: la sua arma è una mano d'ombra che chiude il nemico in una sfera nera (`?oscuro=1` per provarlo).
- Sei nemici sparsi a caso, diversi a ogni partita: pinza, martellatore (corazzato, colpo a terra), bomba robot (ti rincorre ed esplode), floppy, disco volante e chiavetta USB.
- Nemici corazzati (alone dorato): la corazza regge tre colpi di raggio, oppure una bomba, una passata di disco o una sfera lanciata; solo dopo il nemico si può eliminare.
- Boss e mini-boss hanno una musica tutta loro.
- Se una sfera lanciata elimina 2 o più nemici, cadono piatti romani e italiani da 500 a 8.000 punti.
- I tuoi colpi annullano quelli nemici. Un robot che stai congelando non fa male al contatto.
- Colpisci i robot 3 volte: diventano una sfera. Toccala per raccoglierla, lanciala entro 7 secondi.
- P pausa · M suono · N musica · C/V continua dal quadro salvato
- Musica generata dal codice, un genere per zona: elettronica minimal, jazz, rock, pop, classica.
- Ogni 5.000 punti compare un teletrasporto (ci si entra con SU). Nelle torri due volte su tre riporta alla base, con tutti i piatti; la terza porta al checkpoint successivo o in cima.
- Nei quadri 4, 6 e 9 di ogni zona ci sono buchi e varchi: si esce da un lato e si rientra dall'altro.
- In ogni zona il quadro 2 ha una scala mobile e il quadro 3 uno scivolo.
- Il bonus stage esce una volta per mondo, con il pugno lasciato da un nemico.
- Bonus stage: se elimini tutti esci con tutti i poteri, se vieni colpito esci senza. Ha la sua musica, una bossanova.
- Menù: scegli Adam, Salomon o entrambi, poi la modalità. **Arcade**: continua all'infinito. **20 Coin**: 20 gettoni in tutto (in due il salvadanaio è uno solo). **Time**: di ogni mondo si segnano tempo e gettoni usati. I record restano nel browser.
- Nel primo mondo le lettere B, O, S, S escono ai quadri 2, 4, 6 e 8: con tutte e quattro, dopo l'8 si entra nel giardino di Mister Perbene (con i gemelli Din e Don).
- Pedane speciali (una per quadro, di più nelle torri): il nastro ti trascina, il trampolino ti lancia in alto, quella incrinata si sbriciola e poi ritorna.
- I quadri 2 e 3 di ogni mondo sono un intreccio di scale mobili e scivoli, con pianerottoli piccolissimi.
- Più robot con un colpo solo: ogni modalità ha le sue diciture (Arcade: Doppio crash… Errore 404; 20 Coin: Doppio incasso… Banco sbancato; Time: Doppio sprint… Oltre il tempo).
- Quadro 6: quattro varchi nei muri, collegati a coppie (stesso colore) in modo diverso da un mondo all'altro.
- Menu: la voce CONTINUA riparte dal quadro più avanti raggiunto (i link di prova non contano).
- Quadri ridisegnati: 4-4 a nastri, 5-1 a X, 2-5 con un passaggio dal basso a destra all'alto a sinistra, 3-5 a molle.
- Bonus stage: alla fine compare BONUS COMPLETE (o tempo scaduto) con i punti fatti.
- Quadro 3-7, Posto di blocco: fuciliere (anche granate), assaltatore, bazooka e cecchino.
- Arene dei mini-boss: due varchi in basso e in alto, chi cade rientra dall'alto. Quelle dei boss sono chiuse, con piattaforme solo in basso.
- Vita dei boss, in sfere lanciate addosso: mini-boss 3, boss finale 10, Din e Don 2, Mister Perbene 5 (uno sparo vale un quarto di sfera, una bomba o un lancio di disco uno e mezzo).
- 3 cuori: un colpo a distanza toglie mezzo cuore, un contatto uno intero.
- Nel bonus stage chi ha raccolto il pugno combatte con la principessa Humanity: la sua lancia elimina i robot al primo colpo.
- Cinque nemici di fila fanno cadere il cuore nero: chi lo raccoglie diventa principe oscuro (sfere di oscurità che intrappolano in un colpo, ma ogni colpo subìto vale un cuore intero) finché non finisce i cuori.
- Finiti i cuori: conto alla rovescia di 9 secondi, premi 1 (Adam) o 2 (Salomon) per continuare.
- 5 zone x 10 quadri (X-1…X-10): 6 normali, mini-boss, zombie, torre con porta, tre piani, boss.

Struttura: in `src/` script semplici caricati in ordine da `index.html` (`core`, `levels`, `players`, `enemies`, `bosses`, `bonus`, `teleport`, `draw`, `music`, `main`), `src/sprites.js` (generato), `tools/sheet.py` (ritaglia i fogli sprite in `assets/`), fogli originali in `sprite-progetti/` (non versionati).
Verifica: `node tests/run.js` lancia tutte le prove (i bot giocano tutti i quadri, più boss, droni, piatti, teletrasporti, quadri passanti e musica). GitHub le rilancia a ogni invio.
Test rapidi: `?lvl=2-5` salta al quadro, `?bonus=1` apre il bonus stage, `?auto=1&p=2` bot automatici, `?sim=SECONDI`.

## La storia
Quattro vignette all'inizio (INVIO avanti, ESC salta). Al 5-10 Humanity è libera ma A.I.D.A. scappa nel suo mondo.

**Mondo 6, «La Biblioteca Riscritta»:** dieci quadri con i classici riscritti da A.I.D.A. (Dracula vegano, Sherlock, Pinocchio, il Lupo con l'asma, Frankenstein, Don Chisciotte), tutti corazzati. Al 6-5 il mini-boss, il Bibliotecario Starnazzo, che spara pulcini (congelali e lanciaglieli contro); al 6-8 la torre degli specchi. Al 6-10 la battaglia finale, poi il finale.

## La sfera infuocata
La sfera lanciata si scalda con la strada che fa e con i nemici che travolge. **Calda** corre di piu'; **infuocata** sfonda le corazze, picchia doppio sui boss e raddoppia i punti, ma dopo tre secondi si consuma.

## Per chi tocca il codice
- La versione sta solo in `index.html` (`VERSIONE`): aumentala a ogni pubblicazione.
- Impaginazione con Prettier: `npx prettier@3 --write "src/*.js"` (le tabelle dei quadri restano scritte a mano).
