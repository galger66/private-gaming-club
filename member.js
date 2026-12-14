(function () {
  "use strict";

  var START_CHIPS = 5000;
  var CAP = 5000;
  var SEAT_FEE = 25;
  var MEMBER_KEY = "vice-member";
  var BANKS_KEY = "vice-banks";
  var LEDGER_KEY = "vice-ledger";
  var SEATS_KEY = "vice-seats";
  var BUSTS_KEY = "vice-busts";

  var CHARACTERS = [
    { id: "lina", name: "Lina Voss", title: "Night host", img: "assets/characters/lina.jpg" },
    { id: "marco", name: "Marco Hale", title: "Boardwalk regular", img: "assets/characters/marco.jpg" },
    { id: "rio", name: "Rio Sands", title: "Sunset regular", img: "assets/characters/rio.jpg" },
    { id: "vera", name: "Vera Quinn", title: "Marina host", img: "assets/characters/vera.jpg" },
    { id: "sol", name: "Sol Mercer", title: "White-jacket host", img: "assets/characters/sol.jpg" },
    { id: "jax", name: "Jax Nyx", title: "Floor DJ", img: "assets/characters/jax.jpg" }
  ];

  var NAME_A = ["Neon", "Coral", "Palm", "Chrome", "Velvet", "Aqua", "Midnight", "Lotus", "Sunset", "Marina"];
  var NAME_B = ["Fox", "Ray", "Wave", "Drift", "Echo", "Lux", "Jet", "Star", "Vibe", "Rose"];

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function randomUsername() {
    return pick(NAME_A) + pick(NAME_B) + String(10 + Math.floor(Math.random() * 90));
  }

  function readJson(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function banks() {
    return readJson(BANKS_KEY, {});
  }

  function saveBanks(next) {
    window.localStorage.setItem(BANKS_KEY, JSON.stringify(next));
  }

  function member() {
    return readJson(MEMBER_KEY, null);
  }

  function characterById(id) {
    for (var i = 0; i < CHARACTERS.length; i++) {
      if (CHARACTERS[i].id === id) return CHARACTERS[i];
    }
    return CHARACTERS[0];
  }

  function cleanName(value) {
    return String(value || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 16);
  }

  function formatAmount(n) {
    return Number(n || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatChips(n) {
    return formatAmount(n) + " play chips";
  }

  function bustMap() {
    return readJson(BUSTS_KEY, {});
  }

  function bustedIds(username) {
    return bustMap()[username] || [];
  }

  function isBusted(username, id) {
    return !!username && bustedIds(username).indexOf(id) !== -1;
  }

  function markBust(username, id) {
    var all = bustMap();
    var list = all[username] || [];
    if (list.indexOf(id) === -1) list.push(id);
    all[username] = list;
    window.localStorage.setItem(BUSTS_KEY, JSON.stringify(all));
  }

  function availableCharacters(username) {
    var open = [];
    for (var i = 0; i < CHARACTERS.length; i++) {
      if (!isBusted(username, CHARACTERS[i].id)) open.push(CHARACTERS[i]);
    }
    return open;
  }

  function isBroke(username) {
    var all = banks();
    return typeof all[username] === "number" && all[username] <= 0;
  }

  function ensureBank(username) {
    var all = banks();
    if (typeof all[username] !== "number") {
      all[username] = Math.min(START_CHIPS, CAP);
      saveBanks(all);
    } else if (all[username] === 1000 && !lastLedger(username) && !bustedIds(username).length) {
      var seats = seatMap()[username];
      if (!seats || !Object.keys(seats).length) {
        all[username] = Math.min(START_CHIPS, CAP);
        saveBanks(all);
      }
    }
    return all[username];
  }

  function ledgerMap() {
    return readJson(LEDGER_KEY, {});
  }

  function setLedger(username, text) {
    var all = ledgerMap();
    all[username] = text;
    window.localStorage.setItem(LEDGER_KEY, JSON.stringify(all));
  }

  function lastLedger(username) {
    return ledgerMap()[username] || "";
  }

  function seatMap() {
    return readJson(SEATS_KEY, {});
  }

  function hasSeat(username, eventId) {
    var all = seatMap();
    return !!(all[username] && all[username][eventId]);
  }

  function markSeat(username, eventId) {
    var all = seatMap();
    if (!all[username]) all[username] = {};
    all[username][eventId] = true;
    window.localStorage.setItem(SEATS_KEY, JSON.stringify(all));
  }

  function clearSeats(username) {
    var all = seatMap();
    delete all[username];
    window.localStorage.setItem(SEATS_KEY, JSON.stringify(all));
  }

  var selectedId = CHARACTERS[0].id;
  var dialog = null;
  var nameInput = null;
  var statusLine = null;

  function paintCards() {
    var username = cleanName(nameInput.value);
    var cards = dialog.querySelectorAll(".char-card");
    for (var i = 0; i < cards.length; i++) {
      var id = cards[i].getAttribute("data-id");
      var blocked = isBusted(username, id);
      var on = id === selectedId && !blocked;
      cards[i].classList.toggle("is-selected", on);
      cards[i].classList.toggle("is-busted", blocked);
      cards[i].disabled = blocked;
      cards[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function setRandomLook() {
    var choices = availableCharacters(cleanName(nameInput.value));
    if (!choices.length) {
      statusLine.textContent = "Every character for this name is out. Choose a new username.";
      return;
    }
    selectedId = pick(choices).id;
    paintCards();
  }

  function setRandomName() {
    nameInput.value = randomUsername();
    paintCards();
    refreshStatus();
  }

  function refreshStatus() {
    var username = cleanName(nameInput.value);
    var all = banks();
    if (!username) {
      statusLine.textContent = "New names start with " + formatChips(START_CHIPS) + ".";
      return;
    }
    if (isBroke(username)) {
      statusLine.textContent = availableCharacters(username).length
        ? "Out of chips. A different character starts with " + formatChips(START_CHIPS) + "."
        : "Every character for this name is out. Choose a new username.";
      return;
    }
    if (typeof all[username] === "number") {
      statusLine.textContent = username + " already has " + formatChips(all[username]) + ".";
    } else {
      statusLine.textContent = username + " will start with " + formatChips(START_CHIPS) + ".";
    }
  }

  function openDialog() {
    var current = member();
    var broke = current && isBroke(current.username);
    if (broke) markBust(current.username, current.characterId);
    if (broke) {
      var choices = availableCharacters(current.username);
      selectedId = choices.length ? choices[0].id : current.characterId;
    } else {
      selectedId = current ? current.characterId : pick(CHARACTERS).id;
    }
    nameInput.value = current ? current.username : randomUsername();
    var title = document.getElementById("login-title");
    var blurb = document.getElementById("login-blurb");
    var join = document.getElementById("join-floor");
    if (broke) {
      title.textContent = "Out of chips";
      blurb.textContent = "This character is done. Pick a different character to start again with " + formatChips(START_CHIPS) + ". The same look cannot play again under this name. Chips have no cash value.";
      join.textContent = "Restart";
    } else {
      title.textContent = "Take a look and a name";
      blurb.textContent = "Pick a character or roll a random one, then keep or reroll your username. New names start with " + formatChips(START_CHIPS) + ". If that character hits zero, you must restart as a different character. Chips have no cash value and cannot be redeemed.";
      join.textContent = "Start with play chips";
    }
    paintCards();
    refreshStatus();
    dialog.hidden = false;
    nameInput.focus();
  }

  function closeDialog() {
    dialog.hidden = true;
  }

  function confirmJoin() {
    var username = cleanName(nameInput.value);
    if (username.length < 3) {
      statusLine.textContent = "Use at least 3 letters or numbers.";
      nameInput.focus();
      return;
    }
    if (isBusted(username, selectedId)) {
      statusLine.textContent = availableCharacters(username).length
        ? "That character is out. Pick a different one."
        : "Every character for this name is out. Choose a new username.";
      return;
    }
    var existing = banks()[username];
    var balance;
    if (typeof existing === "number" && existing <= 0) {
      var all = banks();
      all[username] = Math.min(START_CHIPS, CAP);
      saveBanks(all);
      clearSeats(username);
      setLedger(username, "new character +" + formatAmount(START_CHIPS));
      balance = all[username];
    } else {
      balance = ensureBank(username);
    }
    window.localStorage.setItem(MEMBER_KEY, JSON.stringify({
      characterId: selectedId,
      username: username
    }));
    closeDialog();
    renderSlot(balance);
    mountSeats();
  }

  function signOut() {
    window.localStorage.removeItem(MEMBER_KEY);
    renderSlot();
    mountSeats();
  }

  function renderSlot(knownBalance) {
    var slot = document.getElementById("member-slot");
    if (!slot) return;
    var current = member();
    if (!current) {
      slot.innerHTML = '<button type="button" class="enter-btn" id="enter-club">Enter club</button>';
      slot.querySelector("#enter-club").addEventListener("click", openDialog);
      return;
    }
    var look = characterById(current.characterId);
    var balance = typeof knownBalance === "number" ? knownBalance : ensureBank(current.username);
    var note = lastLedger(current.username);
    slot.innerHTML =
      '<button type="button" class="member-chip" id="member-chip">' +
      '<img src="' + look.img + '" alt="" width="36" height="36">' +
      '<span><strong></strong><em></em><small class="ledger"></small></span></button>' +
      '<button type="button" class="leave-btn" id="leave-club">Leave</button>';
    slot.querySelector("strong").textContent = current.username;
    slot.querySelector("em").textContent = formatChips(balance);
    slot.querySelector(".ledger").textContent = note;
    slot.querySelector("#member-chip").addEventListener("click", openDialog);
    slot.querySelector("#leave-club").addEventListener("click", signOut);
  }

  function paintSeat(holder, eventId) {
    var current = member();
    holder.innerHTML = "";
    var button = document.createElement("button");
    button.type = "button";
    button.className = "seat-btn";
    if (!current) {
      button.textContent = "Enter club to take a seat";
      button.addEventListener("click", openDialog);
    } else if (isBroke(current.username)) {
      button.textContent = "Out of chips";
      button.addEventListener("click", openDialog);
    } else if (hasSeat(current.username, eventId)) {
      button.textContent = "Seated";
      button.disabled = true;
    } else {
      var balance = banks()[current.username];
      if (typeof balance !== "number") balance = 0;
      if (balance < SEAT_FEE) {
        button.textContent = "Need " + formatAmount(SEAT_FEE) + " play chips";
        button.disabled = true;
      } else {
        button.textContent = "Take a seat · " + formatAmount(SEAT_FEE) + " chips";
        button.addEventListener("click", function () {
          takeSeat(eventId);
        });
      }
    }
    holder.appendChild(button);
  }

  function mountSeats() {
    var cards = document.querySelectorAll("[data-event]");
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var holder = card.querySelector(".seat-slot");
      if (!holder) {
        holder = document.createElement("div");
        holder.className = "seat-slot";
        card.appendChild(holder);
      }
      paintSeat(holder, card.getAttribute("data-event"));
    }
  }

  function takeSeat(eventId) {
    var current = member();
    if (!current || hasSeat(current.username, eventId) || isBroke(current.username)) return;
    var all = banks();
    var balance = all[current.username];
    if (typeof balance !== "number" || balance < SEAT_FEE) return;
    all[current.username] = balance - SEAT_FEE;
    if (all[current.username] <= 0) {
      all[current.username] = 0;
      saveBanks(all);
      markSeat(current.username, eventId);
      markBust(current.username, current.characterId);
      setLedger(current.username, "out of chips");
      renderSlot(0);
      mountSeats();
      openDialog();
      return;
    }
    saveBanks(all);
    markSeat(current.username, eventId);
    setLedger(current.username, "seat fee −" + formatAmount(SEAT_FEE));
    renderSlot(all[current.username]);
    mountSeats();
  }

  function mount() {
    if (document.getElementById("member-slot")) return;
    var nav = document.querySelector("nav");
    if (!nav) return;

    var slot = document.createElement("div");
    slot.id = "member-slot";
    slot.className = "member-slot";
    nav.appendChild(slot);

    dialog = document.createElement("div");
    dialog.className = "login-modal";
    dialog.hidden = true;
    dialog.innerHTML =
      '<div class="login-card" role="dialog" aria-modal="true" aria-labelledby="login-title">' +
      '<h2 id="login-title">Take a look and a name</h2>' +
      '<p class="muted" id="login-blurb"></p>' +
      '<div class="char-grid" id="char-grid"></div>' +
      '<div class="login-actions">' +
      '<button type="button" class="ghost-btn" id="random-look">Random character</button>' +
      "</div>" +
      '<label class="neon-field">Username<input id="username-input" maxlength="16" autocomplete="off" spellcheck="false"></label>' +
      '<div class="login-actions">' +
      '<button type="button" class="ghost-btn" id="random-name">Random name</button>' +
      '<button type="button" class="neon-toggle join-btn" id="join-floor">Start with play chips</button>' +
      "</div>" +
      '<p class="neon-credit" id="bank-status"></p>' +
      '<button type="button" class="leave-btn" id="close-login">Close</button>' +
      "</div>";
    document.body.appendChild(dialog);

    var grid = dialog.querySelector("#char-grid");
    CHARACTERS.forEach(function (character) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "char-card";
      button.setAttribute("data-id", character.id);
      button.innerHTML = '<img alt="" width="120" height="120"><span></span><small></small>';
      button.querySelector("img").src = character.img;
      button.querySelector("img").alt = character.name;
      button.querySelector("span").textContent = character.name;
      button.querySelector("small").textContent = character.title;
      button.addEventListener("click", function () {
        if (button.disabled) return;
        selectedId = character.id;
        paintCards();
      });
      grid.appendChild(button);
    });

    nameInput = dialog.querySelector("#username-input");
    statusLine = dialog.querySelector("#bank-status");
    dialog.querySelector("#random-look").addEventListener("click", setRandomLook);
    dialog.querySelector("#random-name").addEventListener("click", setRandomName);
    dialog.querySelector("#join-floor").addEventListener("click", confirmJoin);
    dialog.querySelector("#close-login").addEventListener("click", closeDialog);
    nameInput.addEventListener("input", function () {
      paintCards();
      refreshStatus();
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeDialog();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !dialog.hidden) closeDialog();
    });

    var current = member();
    if (current) ensureBank(current.username);
    renderSlot();
    mountSeats();
    if (current && isBroke(current.username)) openDialog();
  }

  function roundChips(amount) {
    return Math.round(Number(amount));
  }

  window.ViceClub = {
    member: function () {
      return member();
    },
    balance: function () {
      var current = member();
      if (!current) return null;
      return ensureBank(current.username);
    },
    debit: function (amount, note) {
      var current = member();
      amount = roundChips(amount);
      if (!current || amount <= 0 || isBusted(current.username, current.characterId)) return null;
      var balance = ensureBank(current.username);
      if (balance < amount) return null;
      var all = banks();
      all[current.username] = balance - amount;
      saveBanks(all);
      setLedger(current.username, note);
      renderSlot(all[current.username]);
      return all[current.username];
    },
    credit: function (amount, note) {
      var current = member();
      amount = roundChips(amount);
      if (!current || amount <= 0 || isBusted(current.username, current.characterId)) return null;
      var all = banks();
      var balance = typeof all[current.username] === "number" ? all[current.username] : ensureBank(current.username);
      all[current.username] = balance + amount;
      saveBanks(all);
      setLedger(current.username, note);
      renderSlot(all[current.username]);
      return all[current.username];
    },
    note: function (text) {
      var current = member();
      if (!current || isBusted(current.username, current.characterId)) return;
      setLedger(current.username, text);
      renderSlot();
    },
    finishHand: function () {
      var current = member();
      if (!current || isBusted(current.username, current.characterId)) return;
      var balance = banks()[current.username];
      if (typeof balance === "number" && balance <= 0) {
        markBust(current.username, current.characterId);
        setLedger(current.username, "out of chips");
        renderSlot(0);
        openDialog();
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
