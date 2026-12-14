(function () {
  "use strict";

  var SUITS = ["♠", "♥", "♦", "♣"];
  var RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

  function chips(n) {
    return Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function freshDeck() {
    var deck = [];
    var s, r, i, j, tmp;
    for (s = 0; s < 4; s++) {
      for (r = 1; r <= 13; r++) deck.push({ r: r, s: s });
    }
    for (i = deck.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  }

  function cardName(card) {
    return RANKS[card.r] + SUITS[card.s];
  }

  function cardNode(card, faceDown) {
    var el = document.createElement("span");
    el.className = "pcard" + (faceDown ? " back" : (card.s === 1 || card.s === 2 ? " red" : ""));
    el.textContent = faceDown ? "VC" : cardName(card);
    return el;
  }

  function paintCards(host, cards, hideIndex) {
    host.innerHTML = "";
    cards.forEach(function (card, index) {
      host.appendChild(cardNode(card, hideIndex === index));
    });
  }

  function quip(lines) {
    return lines[Math.floor(Math.random() * lines.length)];
  }

  function isSoft(cards) {
    var total = 0;
    var aces = 0;
    cards.forEach(function (card) {
      if (card.r === 1) {
        aces += 1;
        total += 11;
      } else if (card.r >= 10) {
        total += 10;
      } else {
        total += card.r;
      }
    });
    while (total > 21 && aces) {
      total -= 10;
      aces -= 1;
    }
    return aces > 0 && total <= 21;
  }

  function boneName(total, a, b) {
    var hard = a === b;
    if (total === 2) return "Snake eyes";
    if (total === 3) return "Ace-deuce";
    if (total === 4) return hard ? "Little Joe, hard four" : "Easy four";
    if (total === 5) return "Fever five";
    if (total === 6) return hard ? "Hard six" : "Easy six";
    if (total === 8) return hard ? "Square pair, hard eight" : "Easy eight";
    if (total === 9) return "Nina, center field";
    if (total === 10) return hard ? "Hard ten" : "Easy ten";
    if (total === 11) return "Yo-leven";
    if (total === 12) return "Boxcars, midnight";
    return String(total);
  }

  function dealerBanner(id, file, name, role, opening) {
    return '<div class="dealer"><img src="assets/dealers/' + file + '" alt="" width="84" height="84"><div><strong>' + name + '</strong><small>' + role + '</small><p class="dealer-line" id="' + id + '">' + opening + '</p></div></div>';
  }

  function handValue(cards) {
    var total = 0;
    var aces = 0;
    cards.forEach(function (card) {
      if (card.r === 1) {
        aces += 1;
        total += 11;
      } else if (card.r >= 10) {
        total += 10;
      } else {
        total += card.r;
      }
    });
    while (total > 21 && aces) {
      total -= 10;
      aces -= 1;
    }
    return total;
  }

  function isNatural(cards) {
    return cards.length === 2 && handValue(cards) === 21;
  }

  function straightHigh(ranksDesc) {
    var uniq = [];
    ranksDesc.forEach(function (rank) {
      if (uniq.indexOf(rank) < 0) uniq.push(rank);
    });
    uniq.sort(function (a, b) { return b - a; });
    if (uniq.indexOf(14) !== -1) uniq.push(1);
    var i, k, ok;
    for (i = 0; i <= uniq.length - 5; i++) {
      ok = true;
      for (k = 0; k < 4; k++) {
        if (uniq[i + k] - 1 !== uniq[i + k + 1]) ok = false;
      }
      if (ok) return uniq[i];
    }
    return 0;
  }

  function rank5(cards) {
    var ranks = cards.map(function (card) { return card.r === 1 ? 14 : card.r; }).sort(function (a, b) { return b - a; });
    var flush = cards.every(function (card) { return card.s === cards[0].s; });
    var counts = {};
    ranks.forEach(function (rank) { counts[rank] = (counts[rank] || 0) + 1; });
    var groups = Object.keys(counts).map(function (rank) {
      return { r: +rank, n: counts[rank] };
    }).sort(function (a, b) { return b.n - a.n || b.r - a.r; });
    var straight = straightHigh(ranks);
    if (flush && straight) return [8, straight];
    if (groups[0].n === 4) return [7, groups[0].r, groups[1].r];
    if (groups[0].n === 3 && groups[1] && groups[1].n === 2) return [6, groups[0].r, groups[1].r];
    if (flush) return [5].concat(ranks);
    if (straight) return [4, straight];
    if (groups[0].n === 3) return [3, groups[0].r].concat(groups.slice(1).map(function (group) { return group.r; }));
    if (groups[0].n === 2 && groups[1] && groups[1].n === 2) return [2, groups[0].r, groups[1].r, groups[2].r];
    if (groups[0].n === 2) return [1, groups[0].r].concat(groups.slice(1).map(function (group) { return group.r; }));
    return [0].concat(ranks);
  }

  function compareRank(a, b) {
    var i, d;
    for (i = 0; i < Math.max(a.length, b.length); i++) {
      d = (a[i] || 0) - (b[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }

  function bestHand(cards) {
    if (cards.length === 5) return rank5(cards);
    var best = null;
    function visit(start, dropLeft, dropped) {
      var hand, rank;
      if (dropLeft === 0) {
        hand = cards.filter(function (_, index) { return dropped.indexOf(index) < 0; });
        rank = rank5(hand);
        if (!best || compareRank(rank, best) > 0) best = rank;
        return;
      }
      var i;
      for (i = start; i <= cards.length - dropLeft; i++) {
        dropped.push(i);
        visit(i + 1, dropLeft - 1, dropped);
        dropped.pop();
      }
    }
    visit(0, cards.length - 5, []);
    return best;
  }

  function handTitle(rank) {
    var names = ["High card", "Pair", "Two pair", "Three of a kind", "Straight", "Flush", "Full house", "Four of a kind", "Straight flush"];
    return names[rank[0]] || "Hand";
  }

  function mountBlackjack(root) {
    var deck = [];
    var player = [];
    var dealer = [];
    var bet = 0;
    var phase = "bet";
    root.innerHTML =
      dealerBanner("bj-line", "inez.jpg", "Inez Calder", "Blackjack / 21. A snapper pays 3 to 2. She stands on every 17.", "Shoe's live. Bet, or get off my layout.") +
      '<div class="felt">' +
      '<div class="hand-row"><span>Inez</span><div id="bj-dealer"></div><em id="bj-dealer-total"></em></div>' +
      '<div class="hand-row"><span>You</span><div id="bj-player"></div><em id="bj-player-total"></em></div>' +
      '<p id="bj-msg" class="game-msg">Dealer stands on 17. A natural pays 3 to 2. Play chips only.</p>' +
      '<div class="login-actions" id="bj-bets"></div>' +
      '<div class="login-actions" id="bj-play"></div>' +
      "</div>";
    var dealerHost = root.querySelector("#bj-dealer");
    var playerHost = root.querySelector("#bj-player");
    var msg = root.querySelector("#bj-msg");
    var line = root.querySelector("#bj-line");
    var bets = root.querySelector("#bj-bets");
    var play = root.querySelector("#bj-play");

    function draw() {
      paintCards(playerHost, player);
      paintCards(dealerHost, dealer, phase === "play" ? 0 : -1);
      root.querySelector("#bj-player-total").textContent = player.length ? " " + handValue(player) : "";
      root.querySelector("#bj-dealer-total").textContent = phase === "play" || !dealer.length ? "" : " " + handValue(dealer);
    }

    function button(label, host, fn) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "seat-btn";
      el.textContent = label;
      el.addEventListener("click", fn);
      host.appendChild(el);
      return el;
    }

    function showBets() {
      bets.innerHTML = "";
      play.innerHTML = "";
      [50, 100, 250, 500].forEach(function (amount) {
        button(chips(amount), bets, function () { deal(amount); });
      });
    }

    function pay(amount, note) {
      ViceClub.credit(amount, note);
    }

    function finish(text, quote) {
      phase = "bet";
      msg.textContent = text;
      if (quote) line.textContent = quote;
      draw();
      ViceClub.finishHand();
      if (ViceClub.member() && ViceClub.balance() > 0) showBets();
      else {
        bets.innerHTML = "";
        play.innerHTML = "";
      }
    }

    function dealerPlay() {
      while (handValue(dealer) < 17) dealer.push(deck.pop());
    }

    function settle() {
      var playerTotal = handValue(player);
      var dealerTotal;
      if (playerTotal > 21) {
        finish("Bust. The " + chips(bet) + " bet is gone.", quip([
          "Bust. Stiffs die ugly, and that was a stiff.",
          "Over 21. You pay first. That's the whole damn game.",
          "Bust. The shoe does not do sympathy."
        ]));
        return;
      }
      dealerPlay();
      dealerTotal = handValue(dealer);
      draw();
      if (isNatural(player) && !isNatural(dealer)) {
        var natural = bet + Math.floor(bet * 3 / 2);
        pay(natural, "blackjack +" + natural);
        finish("Snapper. Paid " + chips(natural) + ".", quip([
          "Snapper. Two-card 21. Take the 3 to 2 and shut up.",
          "Natural. Snapper pays. Don't make a speech.",
          "Snapper. The only hand at this table I respect."
        ]));
        return;
      }
      if (dealerTotal > 21 || playerTotal > dealerTotal) {
        pay(bet * 2, "blackjack win +" + (bet * 2));
        finish("You win " + chips(bet) + ".", quip([
          "You got me. Don't let it go to your damn head.",
          "Winner. Take it before I change my mind.",
          "You beat the house. Write it down. It will not happen twice."
        ]));
        return;
      }
      if (playerTotal === dealerTotal) {
        pay(bet, "blackjack push");
        finish("Push. Bet returned.", quip([
          "Push. Same total. Your bet stays put.",
          "Push. Nobody wins. Don't clap.",
          "Push. Take it back and try a hand that isn't a tie."
        ]));
        return;
      }
      finish("Inez wins. The " + chips(bet) + " bet is gone.", quip([
        "My hand. The bet stays. Sorry, not sorry.",
        "Dealer takes it. Cry quieter, the shoe can hear you.",
        "That's mine. Better luck on a hand that isn't trash."
      ]));
    }

    function showPlay() {
      bets.innerHTML = "";
      play.innerHTML = "";
      button("Hit", play, function () {
        if (phase !== "play") return;
        player.push(deck.pop());
        draw();
        if (handValue(player) > 21) settle();
      });
      button("Stand", play, function () {
        if (phase !== "play") return;
        settle();
      });
      if (player.length === 2) {
        button("Double", play, function () {
          if (phase !== "play") return;
          if (ViceClub.debit(bet, "blackjack double −" + bet) === null) {
            line.textContent = "You want to double with that bankroll? That's adorable.";
            msg.textContent = "Not enough play chips to double.";
            return;
          }
          bet += bet;
          player.push(deck.pop());
          draw();
          settle();
        });
      }
    }

    function deal(amount) {
      if (!requirePlayer()) {
        line.textContent = "You're not even in the club. I don't deal to ghosts.";
        msg.textContent = "Enter the club before you play. Chips stay in this browser.";
        return;
      }
      if (ViceClub.debit(amount, "blackjack bet −" + amount) === null) {
        line.textContent = "Cute number. Your chips said no.";
        msg.textContent = "Not enough play chips for that bet.";
        return;
      }
      bet = amount;
      deck = freshDeck();
      player = [deck.pop(), deck.pop()];
      dealer = [deck.pop(), deck.pop()];
      phase = "play";
      draw();
      if (isNatural(player) || isNatural(dealer)) {
        settle();
        return;
      }
      line.textContent = isSoft(player)
        ? "Soft " + handValue(player) + ". You can hit. A stiff cannot say that."
        : (handValue(player) >= 12 && handValue(player) <= 16
          ? "Stiff. " + handValue(player) + ". Hit, stand, or double. Don't whine."
          : quip([
            "Cards are out of the shoe. Your action.",
            "Hit, stand, or double. A snapper pays 3 to 2.",
            "Your move. I already know how this stiff ends."
          ]));
      msg.textContent = "Hit, stand, or double.";
      showPlay();
    }

    showBets();
  }

  function mountCraps(root) {
    var point = 0;
    var bet = 0;
    var side = "pass";
    var rolling = false;
    root.innerHTML =
      dealerBanner("craps-line", "benny.jpg", "Benny Quill", "Stickman. Bones, yo-leven, snake eyes, seven-out.", "Bones are in the middle. Bet the line or get off my stick.") +
      '<div class="felt">' +
      '<div class="dice-row" id="craps-dice"><span class="die">–</span><span class="die">–</span></div>' +
      '<p id="craps-point" class="game-msg">No point. Pass wins on 7 or 11, loses on 2, 3, or 12.</p>' +
      '<p id="craps-msg" class="game-msg">Pass line or don\'t pass, then a bet. Play chips only.</p>' +
      '<div class="login-actions" id="craps-side"></div>' +
      '<div class="login-actions" id="craps-bets"></div>' +
      "</div>";
    var dice = root.querySelector("#craps-dice");
    var pointLine = root.querySelector("#craps-point");
    var msg = root.querySelector("#craps-msg");
    var line = root.querySelector("#craps-line");
    var sideHost = root.querySelector("#craps-side");
    var bets = root.querySelector("#craps-bets");

    function button(label, host, fn) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "seat-btn";
      el.textContent = label;
      el.addEventListener("click", fn);
      host.appendChild(el);
    }

    function paintSide() {
      sideHost.innerHTML = "";
      if (point) return;
      button(side === "pass" ? "Pass line · on" : "Pass line", sideHost, function () {
        side = "pass";
        paintSide();
      });
      button(side === "dont" ? "Don't pass · on" : "Don't pass", sideHost, function () {
        side = "dont";
        paintSide();
      });
    }

    function showBets() {
      bets.innerHTML = "";
      if (point) {
        button("Roll", bets, function () { roll(); });
        return;
      }
      [50, 100, 250, 500].forEach(function (amount) {
        button(chips(amount), bets, function () { comeOut(amount); });
      });
    }

    function showDice(a, b) {
      dice.innerHTML = '<span class="die">' + a + "</span><span class=\"die\">" + b + "</span>";
    }

    function resolveWin(text, quote) {
      ViceClub.credit(bet * 2, "craps win +" + (bet * 2));
      bet = 0;
      point = 0;
      msg.textContent = text;
      line.textContent = quote;
      pointLine.textContent = "No point.";
      ViceClub.finishHand();
      paintSide();
      showBets();
    }

    function resolveLoss(text, quote) {
      bet = 0;
      point = 0;
      msg.textContent = text;
      line.textContent = quote;
      pointLine.textContent = "No point.";
      ViceClub.finishHand();
      paintSide();
      showBets();
    }

    function resolvePush(text, quote) {
      ViceClub.credit(bet, "craps push");
      bet = 0;
      point = 0;
      msg.textContent = text;
      line.textContent = quote;
      pointLine.textContent = "No point.";
      ViceClub.finishHand();
      paintSide();
      showBets();
    }

    function comeOut(amount) {
      if (rolling || point) return;
      if (!requirePlayer()) {
        line.textContent = "Sign in first. I don't yell at empty felt. Much.";
        msg.textContent = "Enter the club before you play.";
        return;
      }
      if (ViceClub.balance() < amount) {
        line.textContent = "That bet is bigger than your damn stack. Try again.";
        msg.textContent = "Not enough play chips for that bet.";
        return;
      }
      if (ViceClub.debit(amount, "craps bet −" + amount) === null) return;
      bet = amount;
      line.textContent = "Bones are out. Come-out roll. Do something loud.";
      roll();
    }

    function roll() {
      if (rolling || !bet) return;
      rolling = true;
      var a = 1 + Math.floor(Math.random() * 6);
      var b = 1 + Math.floor(Math.random() * 6);
      var total = a + b;
      var call = boneName(total, a, b);
      showDice(a, b);
      if (!point) {
        if (side === "pass") {
          if (total === 7) {
            resolveWin("Seven, front line winner. Paid " + chips(bet * 2) + ".", "Seven, front line winner! Pay the line. That is not a seven-out.");
          } else if (total === 11) {
            resolveWin("Yo-leven. Pass line wins. Paid " + chips(bet * 2) + ".", "Yo-leven! Six-five, no jive. Front line winner.");
          } else if (total === 2 || total === 3 || total === 12) {
            resolveLoss(call + ". Pass line craps.", call + ". Craps. Line away.");
          } else {
            setPoint(total, call);
          }
        } else if (total === 7) {
          resolveLoss("Seven, front line winner. Don't pass loses.", "Seven, front line winner. The don't just died.");
        } else if (total === 11) {
          resolveLoss("Yo-leven. Don't pass loses.", "Yo-leven. Don't-pass is dead. Eleven is not seven.");
        } else if (total === 12) {
          resolvePush("Boxcars. Midnight. Push on the don't. Bet returned.", "Boxcars. Midnight. Twelve is a push on the don't.");
        } else if (total === 2 || total === 3) {
          resolveWin(call + ". Don't pass wins. Paid " + chips(bet * 2) + ".", call + ". Dark side gets paid.");
        } else {
          setPoint(total, call);
        }
      } else if (total === point) {
        if (side === "pass") resolveWin(call + ". Point made. Paid " + chips(bet * 2) + ".", call + ". Point made. Pay the front line.");
        else resolveLoss(call + ". Don't pass loses.", call + ". Point made. Don't-pass sits down.");
      } else if (total === 7) {
        if (side === "pass") resolveLoss("Seven out, line away.", "Seven out, line away. Big red. Next shooter.");
        else resolveWin("Seven out, line away. Don't pass paid " + chips(bet * 2) + ".", "Seven out, line away. The don'ts get paid.");
      } else {
        line.textContent = call + ". Point is still " + point + ". Roll the bones.";
        msg.textContent = total + ". Point is still " + point + ".";
      }
      rolling = false;
    }

    function setPoint(total, call) {
      point = total;
      pointLine.textContent = "Point is " + point + ". " + (side === "pass" ? "Pass wins if the point rolls again before a seven." : "Don't pass wins if seven rolls before the point.");
      line.textContent = (call || point) + " is the point. Mark it. Don't say seven unless you want big red.";
      msg.textContent = "Come-out was " + total + ".";
      sideHost.innerHTML = "";
      showBets();
    }

    paintSide();
    showBets();
  }

  function mountHoldem(root) {
    var buttonSeat = 0;
    var hand = null;
    root.innerHTML =
      dealerBanner("he-line", "cass.jpg", "Cass Morrow", "Hold'em. Your action, then the muck. Blinds 25 / 50.", "Your action when it's your turn. Blinds are 25 and 50.") +
      '<div class="felt">' +
      '<div class="hand-row"><span>Board</span><div id="he-board"></div></div>' +
      '<div class="hand-row"><span id="he-opp-a">Rae</span><div id="he-a"></div></div>' +
      '<div class="hand-row"><span id="he-opp-b">Vic</span><div id="he-b"></div></div>' +
      '<div class="hand-row"><span>You</span><div id="he-hero"></div></div>' +
      '<p id="he-msg" class="game-msg">Three-handed. No rake. Play chips only.</p>' +
      '<div class="login-actions" id="he-actions"></div>' +
      "</div>";
    var msg = root.querySelector("#he-msg");
    var line = root.querySelector("#he-line");
    var actions = root.querySelector("#he-actions");

    function seatName(seat) {
      if (seat.id === "hero") return "You";
      return seat.name;
    }

    function render() {
      paintCards(root.querySelector("#he-board"), hand.board);
      paintCards(root.querySelector("#he-hero"), hand.seats[0].hole);
      paintCards(root.querySelector("#he-a"), hand.seats[1].hole, hand.reveal ? -1 : 0);
      paintCards(root.querySelector("#he-b"), hand.seats[2].hole, hand.reveal ? -1 : 0);
      if (!hand.reveal) {
        paintCards(root.querySelector("#he-a"), hand.seats[1].hole.map(function () { return { r: 1, s: 0 }; }), 0);
        root.querySelector("#he-a").innerHTML = "";
        root.querySelector("#he-a").appendChild(cardNode({ r: 1, s: 0 }, true));
        root.querySelector("#he-a").appendChild(cardNode({ r: 1, s: 0 }, true));
        root.querySelector("#he-b").innerHTML = "";
        root.querySelector("#he-b").appendChild(cardNode({ r: 1, s: 0 }, true));
        root.querySelector("#he-b").appendChild(cardNode({ r: 1, s: 0 }, true));
      }
      root.querySelector("#he-opp-a").textContent = "Rae · " + chips(hand.seats[1].stack) + (hand.seats[1].folded ? " · fold" : "");
      root.querySelector("#he-opp-b").textContent = "Vic · " + chips(hand.seats[2].stack) + (hand.seats[2].folded ? " · fold" : "");
    }

    function actionButton(label, fn) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "seat-btn";
      el.textContent = label;
      el.addEventListener("click", fn);
      actions.appendChild(el);
    }

    function liveSeats() {
      return hand.seats.filter(function (seat) { return !seat.folded; });
    }

    function bettingClosed() {
      if (liveSeats().length <= 1) return true;
      return hand.seats.every(function (seat) {
        if (seat.folded || seat.allin) return true;
        return seat.acted && seat.bet === hand.currentBet;
      });
    }

    function putChips(seat, amount, note) {
      var pay = Math.min(seat.stack, amount);
      if (pay <= 0) return 0;
      if (seat.id === "hero") {
        if (ViceClub.debit(pay, note) === null) return 0;
      }
      seat.stack -= pay;
      seat.bet += pay;
      seat.committed += pay;
      if (seat.stack === 0) seat.allin = true;
      return pay;
    }

    function potAmount() {
      return hand.seats.reduce(function (sum, seat) { return sum + seat.committed; }, 0);
    }

    function endHand(text, heroWon) {
      hand.reveal = true;
      hand.phase = "done";
      buttonSeat = (buttonSeat + 1) % 3;
      msg.textContent = text;
      line.textContent = heroWon > 0
        ? quip([
          "Pot's yours. Muck the losers.",
          "You dragged it. Don't announce the nuts.",
          "Side pot or main, it's yours. Sit down."
        ])
        : quip([
          "Muck. Not your hand.",
          "You lose. The nuts were somewhere else.",
          "All-in or folded, the result is the same. You're out."
        ]);
      render();
      actions.innerHTML = "";
      if (heroWon > 0) ViceClub.credit(heroWon, "hold'em pot +" + heroWon);
      else ViceClub.note("hold'em lost");
      ViceClub.finishHand();
      if (ViceClub.member() && ViceClub.balance() >= 50) actionButton("Next hand", deal);
    }

    function showdown() {
      var levels = [];
      hand.seats.forEach(function (seat) {
        if (seat.committed > 0 && levels.indexOf(seat.committed) < 0) levels.push(seat.committed);
      });
      levels.sort(function (a, b) { return a - b; });
      var prev = 0;
      var heroWon = 0;
      var bestName = "";
      levels.forEach(function (level) {
        var slice = level - prev;
        var inPot = hand.seats.filter(function (seat) { return seat.committed >= level; });
        var amount = slice * inPot.length;
        var canWin = inPot.filter(function (seat) { return !seat.folded; });
        var best = null;
        var winners = [];
        canWin.forEach(function (seat) {
          var rank = bestHand(seat.hole.concat(hand.board));
          seat.rank = rank;
          if (!best || compareRank(rank, best) > 0) {
            best = rank;
            winners = [seat];
          } else if (compareRank(rank, best) === 0) winners.push(seat);
        });
        if (winners.length && amount) {
          var share = Math.floor(amount / winners.length);
          var extra = amount - share * winners.length;
          winners.forEach(function (seat, index) {
            var take = share + (index === 0 ? extra : 0);
            if (seat.id === "hero") heroWon += take;
            else bestName = seat.name;
          });
          if (winners.some(function (seat) { return seat.id === "hero"; })) bestName = "You";
        }
        prev = level;
      });
      var title = hand.seats[0].folded ? "Fold" : handTitle(hand.seats[0].rank || bestHand(hand.seats[0].hole.concat(hand.board)));
      if (heroWon > 0) endHand(title + ". You take " + chips(heroWon) + ".", heroWon);
      else endHand(title + ". " + (bestName || "The table") + " takes the pot.", 0);
    }

    function runOut() {
      while (hand.board.length < 5) hand.board.push(hand.deck.pop());
      showdown();
    }

    function nextActor(start) {
      var i = start;
      var guard = 0;
      while (guard < 3 && (hand.seats[i].folded || hand.seats[i].allin)) {
        i = (i + 1) % 3;
        guard += 1;
      }
      return i;
    }

    function continueHand() {
      if (liveSeats().length === 1) {
        var winner = liveSeats()[0];
        var pot = potAmount();
        if (winner.id === "hero") endHand("Everyone else folded. You take " + chips(pot) + ".", pot);
        else endHand("You folded.", 0);
        return;
      }
      if (bettingClosed()) {
        nextStreet();
        return;
      }
      hand.toAct = (hand.toAct + 1) % 3;
      hand.toAct = nextActor(hand.toAct);
      render();
      if (hand.seats[hand.toAct].id === "hero") showHeroActions();
      else window.setTimeout(botAct, 450);
    }

    function nextStreet() {
      if (hand.street === "river") {
        showdown();
        return;
      }
      hand.seats.forEach(function (seat) {
        seat.bet = 0;
        seat.acted = false;
      });
      hand.currentBet = 0;
      hand.minRaise = 50;
      if (hand.street === "preflop") {
        hand.street = "flop";
        hand.board.push(hand.deck.pop(), hand.deck.pop(), hand.deck.pop());
      } else if (hand.street === "flop") {
        hand.street = "turn";
        hand.board.push(hand.deck.pop());
      } else {
        hand.street = "river";
        hand.board.push(hand.deck.pop());
      }
      var canAct = hand.seats.filter(function (seat) { return !seat.folded && !seat.allin; });
      if (canAct.length <= 1) {
        runOut();
        return;
      }
      hand.toAct = nextActor((buttonSeat + 1) % 3);
      msg.textContent = hand.street.charAt(0).toUpperCase() + hand.street.slice(1) + ".";
      line.textContent = hand.street === "flop"
        ? "Flop is out. Your action."
        : (hand.street === "turn" ? "Turn. Your action." : "River. Last action.");
      render();
      if (hand.seats[hand.toAct].id === "hero") showHeroActions();
      else window.setTimeout(botAct, 450);
    }

    function strength(seat) {
      var high, low, score, a, b;
      if (!hand.board.length) {
        a = seat.hole[0].r === 1 ? 14 : seat.hole[0].r;
        b = seat.hole[1].r === 1 ? 14 : seat.hole[1].r;
        high = Math.max(a, b);
        low = Math.min(a, b);
        score = 0.32;
        if (high === low) score = 0.84;
        else if (high >= 12 && low >= 10) score = 0.66;
        else if (high >= 13) score = 0.5;
        if (seat.hole[0].s === seat.hole[1].s) score += 0.05;
        return score;
      }
      return bestHand(seat.hole.concat(hand.board))[0] / 8;
    }

    function applyRaise(seat) {
      var target = hand.currentBet === 0 ? hand.minRaise : hand.currentBet + hand.minRaise;
      var need = target - seat.bet;
      var prev = hand.currentBet;
      if (seat.stack < need) need = seat.stack;
      var paid = putChips(seat, need, "hold'em raise −" + need);
      if (seat.bet > prev) {
        var size = seat.bet - prev;
        if (size >= hand.minRaise) hand.minRaise = size;
        hand.currentBet = seat.bet;
        hand.seats.forEach(function (other) {
          if (other !== seat && !other.folded) other.acted = false;
        });
      }
      seat.acted = true;
      return paid;
    }

    function botAct() {
      if (!hand || hand.phase === "done") return;
      var seat = hand.seats[hand.toAct];
      var toCall = hand.currentBet - seat.bet;
      var score = strength(seat);
      if (toCall <= 0) {
        if (score > 0.72 && seat.stack > hand.minRaise) applyRaise(seat);
        else seat.acted = true;
      } else if (score < 0.28) {
        seat.folded = true;
        seat.acted = true;
      } else if (score > 0.78 && seat.stack > toCall + hand.minRaise) {
        applyRaise(seat);
      } else if (seat.stack > 0) {
        putChips(seat, toCall, "");
        seat.acted = true;
      } else seat.acted = true;
      if (seat.folded) {
        line.textContent = "Muck. " + seat.name + " is done.";
      } else if (seat.allin) {
        line.textContent = seat.name + " is all-in. Side pot if the stacks don't match.";
      } else {
        line.textContent = seat.name + " stays. Your action next, if it's you.";
      }
      msg.textContent = seat.name + (seat.folded ? " folds." : " acts.");
      continueHand();
    }

    function showHeroActions() {
      var hero = hand.seats[0];
      var toCall = Math.max(0, hand.currentBet - hero.bet);
      actions.innerHTML = "";
      render();
      actionButton("Fold", function () {
        hero.folded = true;
        hero.acted = true;
        continueHand();
      });
      if (toCall === 0) {
        actionButton("Check", function () {
          hero.acted = true;
          continueHand();
        });
      } else {
        actionButton("Call " + chips(Math.min(toCall, hero.stack)), function () {
          putChips(hero, toCall, "hold'em call −" + Math.min(toCall, hero.stack));
          hero.acted = true;
          continueHand();
        });
      }
      if (!hero.allin && hero.stack > toCall) {
        actionButton("Raise", function () {
          applyRaise(hero);
          continueHand();
        });
      }
    }

    function deal() {
      if (!requirePlayer()) {
        line.textContent = "You're not in the club. No action without a name.";
        msg.textContent = "Enter the club before you play.";
        return;
      }
      var balance = ViceClub.balance();
      if (balance < 50) {
        line.textContent = "You can't post the blind. No hand.";
        msg.textContent = "You need at least 50.00 play chips to post a blind.";
        return;
      }
      var deck = freshDeck();
      hand = {
        deck: deck,
        board: [],
        street: "preflop",
        currentBet: 0,
        minRaise: 50,
        toAct: buttonSeat,
        reveal: false,
        phase: "play",
        seats: [
          { id: "hero", name: "You", hole: [deck.pop(), deck.pop()], stack: balance, bet: 0, committed: 0, folded: false, allin: false, acted: false },
          { id: "rae", name: "Rae", hole: [deck.pop(), deck.pop()], stack: Math.max(balance, 500), bet: 0, committed: 0, folded: false, allin: false, acted: false },
          { id: "vic", name: "Vic", hole: [deck.pop(), deck.pop()], stack: Math.max(balance, 500), bet: 0, committed: 0, folded: false, allin: false, acted: false }
        ]
      };
      putChips(hand.seats[(buttonSeat + 1) % 3], 25, "hold'em blind −25");
      putChips(hand.seats[(buttonSeat + 2) % 3], 50, "hold'em blind −50");
      hand.currentBet = hand.seats[(buttonSeat + 2) % 3].bet;
      hand.toAct = nextActor(buttonSeat);
      line.textContent = "Blinds are posted. Your action.";
      msg.textContent = "Blinds are posted.";
      render();
      if (hand.seats[hand.toAct].id === "hero") showHeroActions();
      else {
        actions.innerHTML = "";
        window.setTimeout(botAct, 450);
      }
    }

    actions.innerHTML = "";
    actionButton("Deal", deal);
  }

  function mount() {
    var blackjack = document.getElementById("blackjack-root");
    var craps = document.getElementById("craps-root");
    var holdem = document.getElementById("holdem-root");
    if (blackjack) mountBlackjack(blackjack);
    if (craps) mountCraps(craps);
    if (holdem) mountHoldem(holdem);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
