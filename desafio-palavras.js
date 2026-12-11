(function () {
  "use strict";

  var SIZE = 10;
  var VERSIONS = [
    ["PARCERIA", "SUPORTE", "EQUIPE"],
    ["MELHORIA", "CUIDADO", "CONFIANCA"],
    ["TECNOLOGIA", "RESPEITO", "RESULTADO"]
  ];
  var DIRECTIONS = [
    [0, 1], [1, 0], [1, 1], [1, -1],
    [0, -1], [-1, 0], [-1, -1], [-1, 1]
  ];

  function cookieName(code) {
    return "gi_palavras_" + code;
  }

  function isComplete(code) {
    var prefix = cookieName(code) + "=";
    return document.cookie.split(";").some(function (part) {
      return part.trim().indexOf(prefix) === 0;
    });
  }

  function saveComplete(code) {
    document.cookie = cookieName(code) + "=1; max-age=31536000; path=/; SameSite=Lax";
  }

  function seededRandom(seed) {
    var state = seed >>> 0;
    return function () {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function makeBoard(words, seed) {
    var random = seededRandom(seed || 1);
    var board = Array.from({ length: SIZE }, function () {
      return Array(SIZE).fill("");
    });
    var placements = [];

    words.forEach(function (word) {
      var placed = false;
      for (var attempt = 0; attempt < 600 && !placed; attempt += 1) {
        var direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
        var row = Math.floor(random() * SIZE);
        var column = Math.floor(random() * SIZE);
        var endRow = row + direction[0] * (word.length - 1);
        var endColumn = column + direction[1] * (word.length - 1);
        if (endRow < 0 || endRow >= SIZE || endColumn < 0 || endColumn >= SIZE) continue;

        var fits = word.split("").every(function (letter, index) {
          var current = board[row + direction[0] * index][column + direction[1] * index];
          return !current || current === letter;
        });
        if (!fits) continue;

        word.split("").forEach(function (letter, index) {
          board[row + direction[0] * index][column + direction[1] * index] = letter;
        });
        placements.push({ word: word, row: row, column: column, direction: direction });
        placed = true;
      }
    });

    for (var rowIndex = 0; rowIndex < SIZE; rowIndex += 1) {
      for (var columnIndex = 0; columnIndex < SIZE; columnIndex += 1) {
        if (!board[rowIndex][columnIndex]) {
          board[rowIndex][columnIndex] = String.fromCharCode(65 + Math.floor(random() * 26));
        }
      }
    }
    return { board: board, placements: placements };
  }

  function selectedLetters(board, start, end) {
    var rowDelta = end.row - start.row;
    var columnDelta = end.column - start.column;
    var length = Math.max(Math.abs(rowDelta), Math.abs(columnDelta)) + 1;
    if (rowDelta !== 0 && columnDelta !== 0 && Math.abs(rowDelta) !== Math.abs(columnDelta)) return null;
    var stepRow = rowDelta === 0 ? 0 : rowDelta / Math.abs(rowDelta);
    var stepColumn = columnDelta === 0 ? 0 : columnDelta / Math.abs(columnDelta);
    var letters = "";
    for (var index = 0; index < length; index += 1) {
      letters += board[start.row + stepRow * index][start.column + stepColumn * index];
    }
    return { letters: letters, length: length, stepRow: stepRow, stepColumn: stepColumn };
  }

  function mount(options) {
    var container = options.container;
    var code = String(options.codigo || "").replace(/\D/g, "");
    if (!container || !/^\d{5}$/.test(code)) return;

    var versionIndex = Number(code) % VERSIONS.length;
    var words = VERSIONS[versionIndex];
    var completedWords = new Set();
    var result = makeBoard(words, Number(code) + 20261210);
    var board = result.board;
    container.innerHTML = "";

    var status = document.createElement("p");
    status.className = "word-search-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    if (isComplete(code)) {
      status.textContent = "Este desafio já foi concluído neste navegador. Seu cartão continua liberado.";
      container.appendChild(status);
      options.onComplete();
      return;
    }

    var wordsLabel = document.createElement("p");
    wordsLabel.className = "word-search-words";
    wordsLabel.innerHTML = "Palavras: " + words.map(function (word) {
      return '<span data-word="' + word + '">' + word + "</span>";
    }).join("");

    var help = document.createElement("p");
    help.className = "word-search-help";
    help.textContent = "Toque e arraste do início ao fim de cada palavra. Também vale selecionar uma letra inicial e outra final.";

    var grid = document.createElement("div");
    grid.className = "word-search-grid";
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", "Caça-palavras, grade de dez por dez");
    var cells = [];
    board.forEach(function (line, row) {
      var rowCells = [];
      line.forEach(function (letter, column) {
        var cell = document.createElement("button");
        cell.type = "button";
        cell.className = "word-search-cell";
        cell.textContent = letter;
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", "Linha " + (row + 1) + ", coluna " + (column + 1) + ": " + letter);
        cell.dataset.row = String(row);
        cell.dataset.column = String(column);
        grid.appendChild(cell);
        rowCells.push(cell);
      });
      cells.push(rowCells);
    });

    container.appendChild(wordsLabel);
    container.appendChild(help);
    container.appendChild(grid);
    container.appendChild(status);

    var start = null;
    var end = null;

    function cellFromTarget(target) {
      var cell = target && target.closest ? target.closest(".word-search-cell") : null;
      return cell && grid.contains(cell) ? cell : null;
    }

    function coordinates(cell) {
      return { row: Number(cell.dataset.row), column: Number(cell.dataset.column) };
    }

    function clearPreview() {
      grid.querySelectorAll(".is-selected").forEach(function (cell) {
        cell.classList.remove("is-selected");
      });
    }

    function preview(candidate) {
      if (!start || !candidate) return;
      end = coordinates(candidate);
      clearPreview();
      var selection = selectedLetters(board, start, end);
      if (!selection) return;
      for (var index = 0; index < selection.length; index += 1) {
        var row = start.row + selection.stepRow * index;
        var column = start.column + selection.stepColumn * index;
        cells[row][column].classList.add("is-selected");
      }
    }

    function finishSelection() {
      if (!start || !end) return;
      var selection = selectedLetters(board, start, end);
      var reversed = selection && selection.letters.split("").reverse().join("");
      var found = words.find(function (word) {
        return !completedWords.has(word) && selection &&
          selection.length === word.length && (selection.letters === word || reversed === word);
      });

      if (found) {
        var reverseMatch = selection.letters === found.split("").reverse().join("");
        for (var index = 0; index < found.length; index += 1) {
          var offset = reverseMatch ? found.length - 1 - index : index;
          var row = start.row + selection.stepRow * offset;
          var column = start.column + selection.stepColumn * offset;
          cells[row][column].classList.add("is-found");
          cells[row][column].classList.remove("is-selected");
        }
        completedWords.add(found);
        wordsLabel.querySelector('[data-word="' + found + '"]').classList.add("is-found");
        status.textContent = completedWords.size + " de " + words.length + " palavras encontradas.";
        if (completedWords.size === words.length) {
          saveComplete(code);
          status.textContent = "Desafio concluído! Seu cartão de agradecimento foi liberado.";
          options.onComplete();
        }
      } else {
        clearPreview();
        status.textContent = "Essa sequência não forma uma palavra da lista. Tente outra vez.";
      }
      start = null;
      end = null;
    }

    grid.addEventListener("pointerdown", function (event) {
      var cell = cellFromTarget(event.target);
      if (!cell) return;
      event.preventDefault();
      start = coordinates(cell);
      preview(cell);
      status.textContent = "Seleção iniciada. Arraste até a última letra.";
    });

    window.addEventListener("pointermove", function (event) {
      if (!start) return;
      var candidate = cellFromTarget(document.elementFromPoint(event.clientX, event.clientY));
      if (candidate) preview(candidate);
    });

    window.addEventListener("pointerup", function () {
      if (start && end) finishSelection();
    });

    grid.addEventListener("click", function (event) {
      if (event.detail !== 0) return;
      var cell = cellFromTarget(event.target);
      if (!cell) return;
      if (!start) {
        start = coordinates(cell);
        preview(cell);
        status.textContent = "Agora escolha a letra final.";
      } else {
        preview(cell);
        finishSelection();
      }
    });
  }

  window.DesafioPalavras = { mount: mount };
})();
