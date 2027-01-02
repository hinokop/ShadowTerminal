/* Gemeinsames Zustandsmodell des Terminals (T7a, docs/terminal-dienste-konzept.md).
   Klassisches Skript nach terminal-sys.js und vor profil-modul.js; die Werte der Shell (TERMINAL_ZUSTAND, TERMINAL_BENUTZER) werden erst
   zur Laufzeit gelesen.
   Grundsatz: Es gibt keine zweite Buchführung. Ob etwas läuft, steht allein im Zustand des Terminals (TERMINAL_ZUSTAND); dieses Modul liest ihn
   und gibt ihm die Gestalt von Prozessen. Selbst führt es nur, was dort fehlt: Prozessnummer, Startzeit und Pseudoterminal je Träger. Endet der
   Träger, ist der Prozess fort, ohne dass jemand ihn abmelden muss.
   Keine Prozesse des Rechners: Auch nmap erscheint nur als Aufruf dieser Shell, mit einer Nummer dieses Modells. */
const SYS_ZUSTAND = (function () {
  const akten = new WeakMap();            /* Träger (Objekt im Terminalzustand) -> Map(Rolle -> { pid, seit, pts }) */
  const EINGEBAUT = new Set(['echo', 'pwd', 'history']);
  const START = Date.now();               /* Start des Systems: das Laden der Anwendung */
  const zufall = function (n) { return crypto.getRandomValues(new Uint32Array(1))[0] % n; };
  let letzte = 780 + zufall(400), shell = null;

  /* Nummern steigen wie beim Kernel. Die Lücken stehen für kurzlebige Befehle, die nicht geführt werden. */
  function nummer() { letzte += 1 + zufall(6); return letzte; }
  /* Beginn von Prozessen eines Trägers; eine Rolle, die schon bestand, beginnt neu (chat je Wählversuch). Ergebnis: Nummer der ersten Rolle */
  function beginn(traeger, rollen, pts) {
    let m = akten.get(traeger);
    if (!m) akten.set(traeger, m = new Map());
    const seit = Date.now();
    rollen.forEach(function (r, i) { m.set(r, { pid: i ? ++letzte : nummer(), seit: seit, pts: pts === undefined ? null : pts }); });
    return m.get(rollen[0]).pid;
  }
  function akte(traeger, rolle) {
    const m = akten.get(traeger);
    if (!m || !m.has(rolle)) beginn(traeger, [rolle]);
    return akten.get(traeger).get(rolle);
  }
  function anmelden() { if (!shell) { shell = {}; beginn(shell, ['login', 'bash']); } return shell; }
  function abmelden() { shell = null; }
  /* Kleinste freie Nummer unter /dev/pts; 0 gehört der Shell in tmux */
  function freiesPts(panes) {
    const belegt = new Set((panes || []).map(function (b) { return akten.has(b) ? Array.from(akten.get(b).values())[0].pts : null; }));
    let n = 1;
    while (belegt.has(n)) n++;
    return n;
  }

  /* Alle laufenden Prozesse nach Nummer. Felder: pid, ppid, user (effektiv), ruser (real), tty ('tty1', 'pts/n' oder null), comm, args, stat,
     seit (ms), art (für Signale) und der Träger. mit.stufen: Wörter je Stufe der laufenden Pipeline, in der ps selbst steht. */
  function prozesse(mit) {
    const t = TERMINAL_ZUSTAND, ich = TERMINAL_BENUTZER, aus = [];
    const neu = function (art, traeger, rolle, x) {
      const a = akte(traeger, rolle), p = Object.assign({ pid: a.pid, seit: a.seit, user: ich, tty: null, art: art, traeger: traeger }, x);
      if (!p.ruser) p.ruser = p.user;
      aus.push(p);
      return p;
    };
    const skript = function (art, traeger, eltern, tty, aufruf, leiter) {   /* plog: sh-Skript mit tail und grep */
      const sh = neu(art, traeger, 'sh', { ppid: eltern, tty: tty, comm: 'plog', args: '/bin/sh /usr/bin/' + aufruf, stat: leiter ? 'Ss+' : 'S+' });
      neu(art, traeger, 'tail', { ppid: sh.pid, tty: tty, comm: 'tail', args: 'tail' + aufruf.slice(4) + ' /var/log/syslog', stat: 'S+' });
      neu(art, traeger, 'grep', { ppid: sh.pid, tty: tty, comm: 'grep', args: 'grep  \\(pppd\\|chat\\)\\[', stat: 'S+' });
    };
    aus.push({ pid: 1, ppid: 0, user: 'root', ruser: 'root', tty: null, comm: 'systemd', args: '/sbin/init', stat: 'Ss', seit: START, art: 'init', traeger: null });
    const s = anmelden();
    const login = neu('login', s, 'login', { ppid: 1, user: 'root', tty: 'tty1', comm: 'login', args: '/bin/login -p --', stat: 'Ss' });
    let bash = neu('shell', s, 'bash', { ppid: login.pid, tty: 'tty1', comm: 'bash', args: '-bash', stat: 'S+' });
    if (t.tmux) {
      bash.stat = 'S';
      neu('tmux-client', t.tmux, 'client', { ppid: bash.pid, tty: 'tty1', comm: 'tmux: client', args: 'tmux', stat: 'S+' });
      const server = neu('tmux-server', t.tmux, 'server', { ppid: 1, comm: 'tmux: server', args: 'tmux', stat: 'Ss' });
      bash = neu('tmux-shell', t.tmux, 'bash', { ppid: server.pid, tty: 'pts/0', comm: 'bash', args: '-bash', stat: 'Ss+' });
      t.tmux.panes.forEach(function (b) {
        const tty = 'pts/' + akte(b, b.art === 'plog' ? 'sh' : 'predict').pts;
        if (b.art === 'plog') skript('tmux-pane', b, server.pid, tty, b.aufruf, true);
        else neu('tmux-pane', b, 'predict', { ppid: server.pid, tty: tty, comm: 'predict', args: b.aufruf, stat: 'Ss+' });
      });
    }
    /* Vordergrund der Shell */
    const vorne = function (x) { bash.stat = bash.stat.replace('+', ''); return Object.assign({ ppid: bash.pid, tty: bash.tty, stat: 'S+' }, x); };
    if (t.orbitLive) neu('vordergrund', t.orbitLive, 'predict', vorne({ comm: 'predict', args: t.orbitLive.aufruf }));
    if (t.plogFolgen) { vorne({}); skript('vordergrund', t.plogFolgen, bash.pid, bash.tty, t.plogFolgen.aufruf, false); }
    if (t.nmap) neu('vordergrund', t.nmap, 'nmap', vorne({ comm: 'nmap', args: t.nmap.aufruf }));
    if (t.wgSat && !t.wgSat.bereit) neu('vordergrund', t.wgSat, 'wg-quick', vorne({ user: 'root', comm: 'wg-quick', args: '/bin/bash /usr/bin/wg-quick up ' + t.wgSat.name }));
    if (t.kanal) neu('vordergrund', t.kanal, 'profanity', vorne({ comm: 'profanity', args: 'profanity', stat: 'Sl+' }));
    /* pppd ist setuid root (real der Benutzer, main.c: uid = getuid()). Mit updetach hängt es bis zur Verbindung an der Shell, sonst ist es ein
       Dienst ohne Terminal. chat läuft nur während der Wahl, mit der realen Kennung (device_script: setuid(uid)); sh -c ersetzt sich durch chat. */
    const m = t.modem;
    if (m) {
      const vor = m.vordergrund && !m.bereit, lage = vor ? vorne({}) : { ppid: 1, tty: null, stat: 'Ss' };
      const pppd = neu('pppd', m, 'pppd', Object.assign(lage, { user: 'root', ruser: ich, comm: 'pppd', args: m.aufruf }));
      if (m.phase === 'chat' && m.konfig.chat.woerter) {
        neu('chat', m, 'chat', { ppid: pppd.pid, tty: pppd.tty, comm: 'chat', args: m.konfig.k.connect || '/usr/sbin/chat -v -f /etc/chatscripts/' + m.konfig.peer, stat: vor ? 'S+' : 'S' });
      }
    }
    /* Pipeline mit ps: Ihre Programme beginnen miteinander; eingebaute Befehle sind mit ihrer Ausgabe schon fertig */
    (mit && mit.stufen || []).forEach(function (w) {
      if (EINGEBAUT.has(w[0])) return;
      letzte++;
      const x = vorne({ pid: letzte, seit: Date.now(), user: ich, ruser: ich, comm: w[0], args: w.join(' '), art: w[0] === 'ps' ? 'ps' : 'stufe', traeger: null });
      if (w[0] === 'ps') x.stat = 'R+';
      aus.push(x);
    });
    return aus.sort(function (a, b) { return a.pid - b.pid; });
  }
  return { START: START, beginn: beginn, anmelden: anmelden, abmelden: abmelden, freiesPts: freiesPts, prozesse: prozesse };
})();
