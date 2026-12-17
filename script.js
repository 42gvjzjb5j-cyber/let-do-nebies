
(() => {
  "use strict";

  const QUESTION_BANK = [
    "Čo si predstavíš, keď sa povie leto?",
    "Čo nájdeš v lese?",
    "Čo býva na oblohe?",
    "Čo si dáš na raňajky?",
    "Aké zviera by si chcel mať doma?",
    "Čo ťa rozosmeje?",
    "Čo si zoberieš na dovolenku?",
    "Čo nájdeš v škole?",
    "Čo je veľmi studené?",
    "Čo by si zasadil do záhrady?",
    "Čo si predstavíš pod slovom luxus?",
    "Čo sa spája s Vianocami?",
    "Čo môže lietať?",
    "Čo nájdeš na pláži?",
    "Čo si dáš, keď si smädný?",
    "Čo je rýchle?",
    "Čo má štyri nohy?",
    "Čo ťa vie vystrašiť?",
    "Čo nájdeš v kuchyni?",
    "Čo je sladké?",
    "Čo si oblečieš v zime?",
    "Čo rastie na strome?",
    "Čo sa spája s hudbou?",
    "Čo by si vzal na opustený ostrov?",
    "Čo je farebné?",
    "Čo nájdeš v meste?",
    "Čo robíš cez víkend?",
    "Čo je mäkké?",
    "Čo si predstavíš pod slovom dobrodružstvo?",
    "Čo môže byť obrovské?"
  ];

  const $ = (id) => document.getElementById(id);

  const screens = [
    "homeScreen",
    "gameScreen",
    "flightScreen",
    "resultScreen"
  ];

  const RANKS = {
    star: {
      icon: "⭐",
      name: "HVIEZDA",
      description: "Vzácny zásah! Tvoje slovo vyletelo vysoko."
    },
    moon: {
      icon: "🌙",
      name: "MESIAC",
      description: "Pekný úlovok. Tvoje slovo je pomerne nečakané."
    },
    cloud: {
      icon: "☁️",
      name: "OBLAK",
      description: "Tvoje slovo sa vznáša v strede oblohy."
    },
    sun: {
      icon: "☀️",
      name: "SLNKO",
      description: "Toto slovo napadne veľa ľudí. Žiari na plnej oblohe!"
    }
  };

  let questions = [];
  let questionIndex = 0;
  let answers = [];
  let secondsLeft = 25;
  let timerId = null;

  function dailySeed() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function seededShuffle(items, seedText) {
    let seed = 0;

    for (const char of seedText) {
      seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
    }

    const arr = [...items];

    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    return arr;
  }

  function showScreen(id) {
    screens.forEach(screen => {
      $(screen).classList.toggle("active", screen === id);
    });
  }

  function cleanWord(raw) {
    return raw.trim().replace(/\s+/g, " ").replace(/[.,!?;:]+$/g, "");
  }

  // Prijíma širokú škálu slov vrátane slovenských slov s diakritikou.
  function validateAnswer(raw) {
    const word = cleanWord(raw);

    if (!word) {
      return "Napíš svoje slovo.";
    }

    if (/\s/.test(word)) {
      return "Skús iba jedno slovo.";
    }

    if (!/^[\p{L}\p{M}'’-]+$/u.test(word)) {
      return "Použi iba písmená.";
    }

    if ([...word].length < 2) {
      return "Slovo musí mať aspoň 2 písmená.";
    }

    return "";
  }

  // Orientačná herná vzácnosť.
  // Nie je to skutočná štatistika všetkých hráčov.
  function getRank(word) {
    const normalized = word
      .toLocaleLowerCase("sk")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    let hash = 0;

    for (let i = 0; i < normalized.length; i++) {
      hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
    }

    const score = hash % 100;

    if (score === 0) return "star";
    if (score < 30) return "moon";
    if (score < 60) return "cloud";

    return "sun";
  }

  function startGame() {
    stopTimer();

    questions = seededShuffle(
      QUESTION_BANK,
      dailySeed()
    ).slice(0, 10);

    questionIndex = 0;
    answers = [];

    showScreen("gameScreen");
    showQuestion();
  }

  function showQuestion() {
    if (questionIndex >= questions.length) {
      return finishGame();
    }

    $("questionText").textContent = questions[questionIndex];

    $("questionNumber").textContent =
      `OTÁZKA ${questionIndex + 1} / 10`;

    $("answeredCount").textContent =
      `${answers.length} / 10`;

    $("progressBar").style.width =
      `${(questionIndex / 10) * 100}%`;

    $("answerInput").value = "";
    $("inputHint").textContent =
      "Stačí jedno slovo. Máš 25 sekúnd!";

    $("answerInput").disabled = false;
    $("answerInput").focus();

    startTimer();
  }

  function startTimer() {
    stopTimer();

    secondsLeft = 25;
    updateTimer();

    timerId = setInterval(() => {
      secondsLeft--;
      updateTimer();

      if (secondsLeft <= 0) {
        stopTimer();
        saveAnswer("Bez odpovede", true);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
    }

    timerId = null;
  }

  function updateTimer() {
    $("timer").textContent = secondsLeft;

    $("timerRing").classList.toggle(
      "warning",
      secondsLeft <= 5
    );
  }

  function submitAnswer(event) {
    event.preventDefault();

    if (timerId === null) return;

    const word = cleanWord($("answerInput").value);
    const error = validateAnswer(word);

    if (error) {
      $("inputHint").textContent = error;
      $("inputHint").style.color = "#ff9aaa";
      $("answerInput").focus();
      return;
    }

    $("inputHint").style.color = "";

    saveAnswer(word, false);
  }

  function saveAnswer(word, timedOut) {
    stopTimer();

    $("answerInput").disabled = true;

    const rank = timedOut ? "sun" : getRank(word);
    const data = RANKS[rank];

    answers.push({
      question: questions[questionIndex],
      word,
      rank,
      timedOut
    });

    $("flyingIcon").textContent =
      timedOut ? "⌛" : data.icon;

    $("flyingWord").textContent = word;

    $("rankName").textContent =
      timedOut ? "ČAS VYPRŠAL" : data.name;

    $("rankDescription").textContent =
      timedOut
        ? "Nevadí, ďalšia otázka čaká!"
        : data.description;

    $("nextBtn").textContent =
      questionIndex === 9
        ? "Zobraziť výsledky →"
        : "Ďalšia otázka →";

    $("flyingWord").style.animation = "none";
    void $("flyingWord").offsetWidth;
    $("flyingWord").style.animation = "";

    showScreen("flightScreen");
  }

  function nextQuestion() {
    questionIndex++;

    showScreen("gameScreen");
    showQuestion();
  }

  function finishGame() {
    stopTimer();

    $("progressBar").style.width = "100%";

    const counts = {
      star: 0,
      moon: 0,
      cloud: 0,
      sun: 0
    };

    answers.forEach(answer => {
      counts[answer.rank]++;
    });

    $("starCount").textContent = counts.star;
    $("moonCount").textContent = counts.moon;
    $("cloudCount").textContent = counts.cloud;
    $("sunCount").textContent = counts.sun;

    $("resultsList").innerHTML = "";

    answers.forEach((answer, i) => {
      const row = document.createElement("div");
      row.className = "result-row";

      const icon = answer.timedOut
        ? "⌛"
        : RANKS[answer.rank].icon;

      const word = answer.timedOut
        ? "Bez odpovede"
        : answer.word;

      row.innerHTML = `
        <span class="emoji">${icon}</span>
        <span class="word"></span>
        <span class="q">OTÁZKA ${i + 1}</span>
      `;

      row.querySelector(".word").textContent = word;

      $("resultsList").appendChild(row);
    });

    try {
      const key = "let-results-v1";
      const history = JSON.parse(
        localStorage.getItem(key) || "[]"
      );

      history.push({
        date: dailySeed(),
        answers
      });

      localStorage.setItem(
        key,
        JSON.stringify(history.slice(-30))
      );
    } catch (e) {
      // Hra funguje aj bez lokálneho ukladania.
    }

    showScreen("resultScreen");
  }

  $("startBtn").addEventListener("click", startGame);

  $("answerForm").addEventListener(
    "submit",
    submitAnswer
  );

  $("nextBtn").addEventListener(
    "click",
    nextQuestion
  );

  $("againBtn").addEventListener(
    "click",
    startGame
  );

  $("answerInput").addEventListener("input", () => {
    $("inputHint").textContent =
      "Stačí jedno slovo. Máš 25 sekúnd!";

    $("inputHint").style.color = "";
  });

})();
