"use strict";
// Draws the builds (from builds.js), and runs the report form: recording, listening back, sending.
{
  const $ = id => document.getElementById(id);

  // A tag with some text or other tags in it. Text is only ever text, never HTML.
  const el = (tag, cls, ...inside) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...inside);
    return e;
  };

  // ---- builds ---------------------------------------------------------------

  const PLACES = [["android", "Download for Android"], ["windows", "Download for Windows"]];

  const buttons = build => {
    const row = el("div", "get");
    PLACES.forEach(([key, words], i) => {
      const file = build[key];
      if (build.out && !(file && file.link)) return;      // no such file in this build
      const b = el(build.out ? "a" : "span", "note" + (build.out ? (i ? "" : " dark") : " off"), words);
      if (build.out) {
        b.href = file.link;
        if (file.size) b.append(el("small", "", file.size));
      }
      row.append(b);
    });
    return row;
  };

  const LISTS = [["added", "What's in it"], ["changed", "Changed"], ["fixed", "Fixed"], ["known", "Known problems"], ["try", "Things to look out for"]];

  const sheet = (build, first) => {
    const s = el("article", "sheet build");
    s.append(el("header", "", el("h3", "", build.name), build.out ? el("span", "", build.date) : el("span", "stamp", "Not out yet")));
    if (build.about) s.append(el("p", "", build.about));
    const cols = el("div", "cols");
    for (const [key, words] of LISTS) {
      if (!build[key] || !build[key].length) continue;
      const title = build[key + "Title"] || (key === "added" && !first ? "Added" : words);
      cols.append(el("section", key + (build[key].length > 6 ? " long" : ""), el("h4", "", title), el("ul", "", ...build[key].map(t => el("li", "", t)))));
    }
    s.append(cols);
    return s;
  };

  const newest = BUILDS[0];
  const which = el("p", "which", newest.short || newest.name);
  if (!newest.out) which.append(" ", el("span", "stamp", "Not out yet"));
  $("latest").append(which, buttons(newest));
  if (!newest.out) $("latest").append(el("p", "", "It's nearly ready. The downloads will be here."));

  BUILDS.forEach((build, i) => {
    const s = sheet(build, i === BUILDS.length - 1);
    if (i === 0) return $("list").append(s);
    if (build.out) s.append(buttons(build));
    const d = el("details", "older", el("summary", "", build.name + (build.date ? ", " + build.date : "")), s);
    $("list").append(d);
  });

  $("build").replaceChildren(...BUILDS.map(b => { const o = el("option", "", b.short || b.name); o.value = b.name; return o; }));

  // ---- the voice message ----------------------------------------------------

  const LONGEST = 5 * 60;                    // seconds
  const BIGGEST = 7.5 * 1024 * 1024;         // the whole report can be 8 MB
  const KINDS = [["audio/webm;codecs=opus", "webm"], ["audio/mp4", "m4a"], ["audio/ogg;codecs=opus", "ogg"]];

  let state = "empty";        // empty, asking, recording, done
  let recorder = null, stream = null, sound = null, watching = 0, began = 0;
  let voice = null, seconds = 0, player = null, stopped = null;

  const says = t => { $("tape-says").textContent = t; };
  const time = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  const show = () => {
    const playing = player && !player.paused;
    $("rec").className = "rec" + (state === "recording" ? " on" : state === "done" ? " done" + (playing ? " playing" : "") : "");
    $("rec-word").textContent = state === "recording" ? "Stop" : state === "done" ? (playing ? "Pause" : "Listen") : "Record";
    $("rec").disabled = state === "asking";
    $("again").hidden = state !== "done";
    if (state !== "recording" && !playing) { $("level").style.width = "0"; $("clock").textContent = time(state === "done" ? seconds : 0); }
  };

  const letGo = () => {
    cancelAnimationFrame(watching);
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (sound) sound.close();
    stream = sound = null;
  };

  const forget = () => {
    if (player) { player.pause(); URL.revokeObjectURL(player.src); }
    player = voice = null; seconds = 0; state = "empty"; show();
  };

  const record = async () => {
    state = "asking"; show(); says("Your browser may ask to use the microphone. Choose Allow.");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      state = "empty"; show();
      says(e.name === "NotAllowedError" ? "The microphone is blocked. Allow it for this page in your browser's settings, or choose a recording below."
        : e.name === "NotFoundError" ? "No microphone found. You can choose a recording below, or type it."
        : "The microphone didn't start. Another app may be using it. You can also choose a recording below.");
      return;
    }
    $("voice").value = "";
    const kind = KINDS.find(k => MediaRecorder.isTypeSupported(k[0]));
    const parts = [];
    recorder = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 48000 }, kind && { mimeType: kind[0] }));
    recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    stopped = new Promise(done => {
      recorder.onstop = () => {
        letGo();
        seconds = Math.min(LONGEST, (performance.now() - began) / 1000);
        const type = (recorder.mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(parts, { type });
        if (seconds < 0.7 || !blob.size) { forget(); says("That was too short. Press Record, talk, then press Stop."); return done(); }
        const end = (KINDS.find(k => k[0].startsWith(type)) || ["", "webm"])[1];
        voice = new File([blob], "voice-message." + end, { type });
        player = new Audio(URL.createObjectURL(voice));
        player.onplay = player.onpause = show;
        player.onended = () => { player.currentTime = 0; show(); };
        player.ontimeupdate = () => {
          if (player.paused) return;
          $("clock").textContent = time(player.currentTime);
          $("level").style.width = Math.min(100, player.currentTime / seconds * 100) + "%";
        };
        state = "done"; show();
        says("Recorded. Listen to it, or just send it.");
        done();
      };
    });
    stream.getAudioTracks()[0].onended = () => { if (recorder.state === "recording") recorder.stop(); };   // unplugged, or a phone call
    recorder.start(1000);
    began = performance.now(); state = "recording"; show(); says("Recording. Press Stop when you've finished.");

    // the bar that moves with your voice
    let ear = null, heard = null;
    try {
      sound = new (window.AudioContext || window.webkitAudioContext)();
      ear = sound.createAnalyser(); ear.fftSize = 1024; heard = new Uint8Array(ear.fftSize);
      sound.createMediaStreamSource(stream).connect(ear);
    } catch (e) { ear = null; }
    const watch = () => {
      if (state !== "recording") return;
      const s = (performance.now() - began) / 1000;
      $("clock").textContent = time(s);
      if (ear) {
        ear.getByteTimeDomainData(heard);
        let loud = 0; for (const v of heard) loud = Math.max(loud, Math.abs(v - 128));
        $("level").style.width = Math.min(100, loud / 90 * 100) + "%";
      }
      watching = requestAnimationFrame(watch);
    };
    watch();
    // on a clock of its own: the bar stands still while the page is in the background
    const limit = setInterval(() => {
      if (!recorder || recorder.state !== "recording") return clearInterval(limit);
      if ((performance.now() - began) / 1000 >= LONGEST) recorder.stop();
    }, 500);
  };

  if (canRecord) $("deck").hidden = false;
  else {
    says("This browser can't record here. Open the page in Chrome or Safari, or choose a recording.");
    $("voice-word").textContent = "Choose a recording";
  }

  $("rec").onclick = () => {
    if (state === "empty") record();
    else if (state === "recording") recorder.stop();
    else if (state === "done") { if (player.paused) player.play().catch(() => says("It can't be played here, but it can still be sent.")); else player.pause(); }
  };
  $("again").onclick = () => { forget(); says("Deleted. Press Record to try again."); $("rec").focus(); };
  $("voice").onchange = () => {
    const f = $("voice").files[0];
    if (!f) return;
    if (f.size > BIGGEST) { $("voice").value = ""; return says("That recording is too big. It has to be under 7 MB."); }
    if (state === "recording") { recorder.onstop = letGo; recorder.stop(); }
    forget(); says("This one will be sent: " + f.name);
  };

  // ---- sending --------------------------------------------------------------

  const KEPT = ["message", "device", "where", "name"];
  let sending = false;
  try { for (const k of KEPT) $(k).value = localStorage.getItem("report-" + k) || ""; } catch (e) {}
  $("form").addEventListener("input", e => {
    $("form-says").textContent = "";
    try { if (KEPT.includes(e.target.id)) localStorage.setItem("report-" + e.target.id, e.target.value); } catch (x) {}
  });

  $("form").onsubmit = async e => {
    e.preventDefault();
    if (sending) return;
    const wrong = t => { $("form-says").textContent = t; };
    if (state === "recording") { recorder.stop(); await stopped; }
    const picked = $("voice").files[0];
    if (!voice && !picked && !$("message").value.trim()) return wrong("Record something or type something first.");
    const post = new FormData($("form"));
    post.delete("voice");
    if (voice || picked) post.append("voice", voice || picked, (voice || picked).name);
    sending = true; $("send").disabled = true; $("send").textContent = "Sending..."; wrong("");
    try {
      const answer = await fetch("/report", { method: "POST", body: post });
      if (answer.status === 429) throw new Error("too many");
      if (!answer.ok) throw new Error("answer " + answer.status);
      $("message").value = $("where").value = $("voice").value = "";
      try { localStorage.removeItem("report-message"); localStorage.removeItem("report-where"); } catch (x) {}
      forget(); says("Up to 5 minutes. You can listen to it before you send it.");
      $("form").hidden = true; $("sent").hidden = false; $("sent").focus();
    } catch (x) {
      wrong(x.message === "too many" ? "That's a lot of reports at once. Nothing is lost: wait a minute and press Send again."
        : "It didn't send. Nothing is lost: check your internet and press Send again.");
    }
    sending = false; $("send").disabled = false; $("send").textContent = "Send it";
  };
  $("more").onclick = () => { $("sent").hidden = true; $("form").hidden = false; $(canRecord ? "rec" : "message").focus(); };

  // a recording isn't kept if the page closes, so ask first
  addEventListener("beforeunload", e => { if (state === "recording" || voice) e.preventDefault(); });
  show();
}
