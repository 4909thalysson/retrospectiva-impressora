(function () {
  "use strict";

  var collaborators = [];
  var currentPerson = null;
  var surveySubmitting = false;
  var surveySubmittedCodes = Object.create(null);
  var SURVEY_STORAGE_PREFIX = "gi_retrospectiva_ti_2026_pesquisa_enviada_";

  function hasSurveyBeenSubmitted(code) {
    var normalizedCode = String(code || "").replace(/\D/g, "");
    if (!normalizedCode) return false;
    try {
      return window.localStorage.getItem(SURVEY_STORAGE_PREFIX + normalizedCode) === "1";
    } catch (error) {
      return Boolean(surveySubmittedCodes[normalizedCode]);
    }
  }

  function markSurveyAsSubmitted(code) {
    var normalizedCode = String(code || "").replace(/\D/g, "");
    if (!normalizedCode) return;
    surveySubmittedCodes[normalizedCode] = true;
    try {
      window.localStorage.setItem(SURVEY_STORAGE_PREFIX + normalizedCode, "1");
    } catch (error) {
      // A trava em memória continua ativa caso o navegador bloqueie o armazenamento.
    }
  }

  function updateSurveyAvailability(person) {
    if (!person) return;
    var submitted = hasSurveyBeenSubmitted(person.codigo);
    var surveyInvite = document.getElementById("surveyInvite");

    // A pesquisa inteira desaparece depois que o envio é confirmado.
    if (surveyInvite) surveyInvite.hidden = submitted;

    if (openSurveyButton) {
      openSurveyButton.disabled = submitted;
      openSurveyButton.setAttribute("aria-disabled", submitted ? "true" : "false");
    }
  }
  var form = document.getElementById("accessForm");
  var codeInputs = Array.prototype.slice.call(document.querySelectorAll(".code-digit"));
  var accessButton = document.getElementById("accessButton");
  var formStatus = document.getElementById("formStatus");
  var accessPanel = document.getElementById("accessPanel");
  var resultSection = document.getElementById("resultSection");
  var videoGrid = document.getElementById("videoGrid");
  var emptyAccess = document.getElementById("emptyAccess");
  var personalMessage = document.getElementById("personalMessage");
  var surpriseDialog = document.getElementById("surpriseDialog");
  var wordSearchPanel = document.getElementById("wordSearchPanel");
  var wordSearchInvite = document.getElementById("wordSearchInvite");
  var wordSearchReward = document.getElementById("wordSearchReward");
  var releasePanel = document.getElementById("releasePanel");
  var releaseTitle = document.getElementById("releaseTitle");
  var releaseMessage = document.getElementById("releaseMessage");
  var releaseDateLabel = document.getElementById("releaseDateLabel");
  var collaboratorsLoaded = false;
  var currentAccessCode = "";
  var releaseConfig = String(window.GI_RETROSPECTIVE_RELEASE_AT || "").trim();
  var releaseTimestamp = releaseConfig ? Date.parse(releaseConfig) : null;
  var releaseConfigInvalid = Boolean(releaseConfig) &&
    (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(releaseConfig) || !Number.isFinite(releaseTimestamp));

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLocaleLowerCase("pt-BR");
  }

  function setStatus(message) {
    formStatus.textContent = message || "";
  }

  function getEnteredCode() {
    return codeInputs.map(function (input) {
      return input.value;
    }).join("");
  }

  function loadCollaborators() {
    fetch("colaboradores.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Não foi possível carregar a lista de colaboradores.");
        return response.json();
      })
      .then(function (data) {
        collaborators = Array.isArray(data.colaboradores) ? data.colaboradores : [];
        if (!collaborators.length) throw new Error("A lista de colaboradores está vazia ou em formato inválido.");

        codeInputs.forEach(function (input) {
          input.disabled = false;
        });
        accessButton.disabled = false;
        collaboratorsLoaded = true;
        var codeFromUrl = new URLSearchParams(window.location.search).get("codigo") || "";
        var normalizedCode = codeFromUrl.replace(/\D/g, "");
        if (/^\d{5}$/.test(normalizedCode)) {
          normalizedCode.split("").forEach(function (digit, index) {
            codeInputs[index].value = digit;
          });
          setStatus("Código preenchido pelo QR Code. Toque em acessar para continuar.");
        }
      })
      .catch(function (error) {
        setStatus(error.message + " Atualize a página ou contate a equipe de TI.");
      });
  }

  function updateReleaseState() {
    if (releaseConfigInvalid) {
      releasePanel.hidden = false;
      accessPanel.hidden = true;
      releaseTitle.textContent = "Data de divulgação inválida";
      releaseMessage.textContent = "A equipe responsável precisa definir GI_RETROSPECTIVE_RELEASE_AT em config-publico.js no formato ISO 8601 com fuso horário.";
      document.getElementById("countdown").hidden = true;
      releaseDateLabel.textContent = "";
      return false;
    }

    if (releaseTimestamp === null) {
      releasePanel.hidden = false;
      accessPanel.hidden = true;
      releaseTitle.textContent = "A divulgação ainda não foi agendada";
      releaseMessage.textContent = "A busca será liberada após a definição da data pela equipe responsável.";
      document.getElementById("countdown").hidden = true;
      releaseDateLabel.textContent = "";
      return false;
    }

    var releaseDate = new Date(releaseTimestamp);
    var remaining = releaseTimestamp - Date.now();
    if (remaining <= 0) {
      releasePanel.hidden = true;
      accessPanel.hidden = !resultSection.hidden;
      if (!collaboratorsLoaded) loadCollaborators();
      return true;
    }

    releasePanel.hidden = false;
    accessPanel.hidden = true;
    releaseTitle.textContent = "Aguarde a divulgação";
    releaseMessage.textContent = "A busca será liberada quando a contagem regressiva chegar ao fim.";
    document.getElementById("countdown").hidden = false;
    var seconds = Math.floor(remaining / 1000);
    document.getElementById("countdownDays").textContent = String(Math.floor(seconds / 86400)).padStart(2, "0");
    document.getElementById("countdownHours").textContent = String(Math.floor((seconds % 86400) / 3600)).padStart(2, "0");
    document.getElementById("countdownMinutes").textContent = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    document.getElementById("countdownSeconds").textContent = String(seconds % 60).padStart(2, "0");
    releaseDateLabel.textContent = "Liberação prevista para " + releaseDate.toLocaleString("pt-BR") + ".";
    return false;
  }

  updateReleaseState();
  window.setInterval(updateReleaseState, 1000);

  codeInputs.forEach(function (input, index) {
    input.addEventListener("input", function () {
      var digits = input.value.replace(/\D/g, "");
      input.value = digits.charAt(0);
      digits.slice(1, codeInputs.length - index).split("").forEach(function (digit, offset) {
        codeInputs[index + offset + 1].value = digit;
      });
      setStatus("");
      var nextIndex = Math.min(index + digits.length, codeInputs.length - 1);
      if (input.value && nextIndex !== index) codeInputs[nextIndex].focus();
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Backspace" && !input.value && codeInputs[index - 1]) {
        event.preventDefault();
        codeInputs[index - 1].value = "";
        codeInputs[index - 1].focus();
      } else if (event.key === "ArrowLeft" && codeInputs[index - 1]) {
        event.preventDefault();
        codeInputs[index - 1].focus();
      } else if (event.key === "ArrowRight" && codeInputs[index + 1]) {
        event.preventDefault();
        codeInputs[index + 1].focus();
      }
    });

    input.addEventListener("paste", function (event) {
      var pasted = event.clipboardData.getData("text").replace(/\D/g, "");
      if (!pasted) return;
      event.preventDefault();
      pasted.slice(0, codeInputs.length - index).split("").forEach(function (digit, offset) {
        codeInputs[index + offset].value = digit;
      });
      setStatus("");
      codeInputs[Math.min(index + pasted.length, codeInputs.length - 1)].focus();
    });
  });

  function getAnimationUrl(key, person) {
    if (key === "demandas-ti") {
      return "pipefy/setores.html?setor=" + encodeURIComponent(person.setor);
    }

    if (key === "impressoras") {
      var printerBySector = {
        almoxarifado: "impressora-03",
        recepcao: "impressora-01",
        cqb: "impressora-02",
        contabilidade: "impressora-04",
        producaoarmazem: "impressora-05",
        producaocampo: "impressora-06",
        qualidadelaboratorio: "impressora-07"
      };
      var normalizedSector = normalize(person.setor).replace(/[^a-z0-9]/g, "");
      var printer = printerBySector[normalizedSector];
      return printer
        ? "impressoras/index.html?stories=1&printer=" + encodeURIComponent(printer)
        : "";
    }

    return "";
  }

  function buildVideoCard(key, video, person) {
    var card = document.createElement("article");
    card.className = "video-card";

    var icon = document.createElement("div");
    icon.className = "video-card-icon";
    icon.textContent = key === "impressoras" ? "▤" : "⌘";

    var title = document.createElement("h3");
    title.textContent = video.titulo || (key === "impressoras" ? "Retrospectiva das Impressoras" : "Retrospectiva das Demandas de TI");

    var description = document.createElement("p");
    description.textContent = video.descricao || "Conteúdo da retrospectiva disponibilizado pela equipe de TI.";

    card.appendChild(icon);
    card.appendChild(title);
    card.appendChild(description);

    var animationUrl = getAnimationUrl(key, person);
    if (animationUrl) {
      var animationFrame = document.createElement("div");
      animationFrame.className = "animation-frame";

      var player = document.createElement("iframe");
      player.className = "animation-player";
      player.src = animationUrl;
      player.title = title.textContent;
      player.loading = "lazy";
      player.allowFullscreen = true;
      animationFrame.appendChild(player);
      card.appendChild(animationFrame);
    }

    if (video.url && /^https?:\/\//i.test(video.url)) {
      if (video.modo === "video") {
        var sharedVideo = document.createElement("video");
        sharedVideo.className = "video-player";
        sharedVideo.controls = true;
        sharedVideo.preload = "metadata";
        sharedVideo.playsInline = true;
        sharedVideo.src = video.url;
        sharedVideo.style.width = "100%";
        sharedVideo.style.borderRadius = "10px";
        card.appendChild(sharedVideo);
      } else {
        var link = document.createElement("a");
        link.className = "video-action";
        link.href = video.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Abrir versão compartilhada ↗";
        card.appendChild(link);
      }
    }

    return card;
  }

  function showRetrospective(person) {
    currentPerson = person;
    syncSurveyIdentity(person);
    updateSurveyAvailability(person);
    var permissions = Array.isArray(person.retrospectivas) ? person.retrospectivas : [];
    var videoConfig = window.GI_RETROSPECTIVAS_VIDEOS || {};
    var personalMessageRecipients = ["jason leonel lima de souza", "rafael lima pacheco"];

    document.getElementById("welcomeTitle").textContent = "Olá, " + person.nome + "!";
    document.getElementById("welcomeSector").textContent = "Setor: " + person.setor;
    personalMessage.hidden = personalMessageRecipients.indexOf(normalize(person.nome)) === -1;
    wordSearchPanel.hidden = true;
    wordSearchInvite.hidden = false;
    wordSearchReward.hidden = true;
    currentAccessCode = String(person.codigo || "").replace(/\D/g, "");
    videoGrid.innerHTML = "";

    var allowed = permissions.filter(function (key) {
      return Object.prototype.hasOwnProperty.call(videoConfig, key);
    });

    allowed.forEach(function (key) {
      videoGrid.appendChild(buildVideoCard(key, videoConfig[key], person));
    });

    emptyAccess.hidden = allowed.length > 0;
    resultSection.hidden = false;
    accessPanel.hidden = true;
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    setStatus("");
    if (!updateReleaseState()) {
      setStatus("A pesquisa ainda não foi liberada.");
      return;
    }

    var enteredCode = getEnteredCode();
    if (!/^\d{5}$/.test(enteredCode)) {
      setStatus("Digite os cinco números do seu código de acesso.");
      return;
    }

    var person = collaborators.find(function (item) {
      return String(item.codigo || "").replace(/\D/g, "") === enteredCode;
    });

    if (!person) {
      setStatus("Código não encontrado. Confira os números e tente novamente.");
      return;
    }

    showRetrospective(person);
  });

  document.getElementById("changeUser").addEventListener("click", function () {
    currentPerson = null;
    var surveyDialog = document.getElementById("surveyDialog");
    if (surveyDialog && surveyDialog.open) surveyDialog.close();
    resetSurveyFormState();
    resultSection.hidden = true;
    accessPanel.hidden = false;
    personalMessage.hidden = true;
    wordSearchPanel.hidden = true;
    wordSearchInvite.hidden = true;
    wordSearchReward.hidden = true;
    surpriseDialog.close();
    videoGrid.innerHTML = "";
    codeInputs.forEach(function (input) {
      input.value = "";
    });
    setStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    codeInputs[0].focus();
  });

  document.getElementById("openSurprise").addEventListener("click", function () {
    surpriseDialog.showModal();
  });

  document.getElementById("closeSurprise").addEventListener("click", function () {
    surpriseDialog.close();
  });


  // Pesquisa de satisfação integrada ao Formspree.
  var surveyDialog = document.getElementById("surveyDialog");
  var openSurveyButton = document.getElementById("openSurvey");
  var closeSurveyButton = document.getElementById("closeSurvey");
  var surveyForm = document.getElementById("surveyForm");
  var surveyStatus = document.getElementById("surveyStatus");
  var surveySubmitButton = surveyForm ? surveyForm.querySelector('[type="submit"]') : null;
  var FORMSPREE_ENDPOINT = "https://formspree.io/f/mjyryred";

  function syncSurveyIdentity(person) {
    if (!surveyForm || !person) return;
    surveyForm.elements.nome_colaborador.value = person.nome || "";
    surveyForm.elements.codigo_colaborador.value = String(person.codigo || "").replace(/\D/g, "");
    surveyForm.elements.setor_colaborador.value = person.setor || "";
    surveyForm.dataset.collaboratorCode = String(person.codigo || "").replace(/\D/g, "");
  }

  function resetSurveyFormState() {
    if (!surveyForm) return;
    surveySubmitting = false;
    surveyForm.reset();
    surveyForm.querySelectorAll("input, textarea, button").forEach(function (field) {
      field.disabled = false;
    });
    if (surveyStatus) {
      surveyStatus.textContent = "";
      surveyStatus.classList.remove("is-error", "is-success");
    }
    if (surveySubmitButton) {
      surveySubmitButton.disabled = false;
      surveySubmitButton.textContent = "Enviar avaliação ↗";
    }
    if (currentPerson) syncSurveyIdentity(currentPerson);
  }

  if (openSurveyButton && surveyDialog) {
    openSurveyButton.addEventListener("click", function () {
      if (!currentPerson || hasSurveyBeenSubmitted(currentPerson.codigo)) {
        if (currentPerson) updateSurveyAvailability(currentPerson);
        return;
      }
      syncSurveyIdentity(currentPerson);
      surveyDialog.showModal();
    });
  }

  if (closeSurveyButton && surveyDialog) {
    closeSurveyButton.addEventListener("click", function () {
      surveyDialog.close();
    });
  }

  if (surveyDialog) {
    surveyDialog.addEventListener("click", function (event) {
      if (event.target === surveyDialog) surveyDialog.close();
    });
  }

  if (surveyForm) {
    surveyForm.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!currentPerson) {
        surveyStatus.textContent = "Não foi possível identificar o colaborador. Feche a pesquisa e acesse novamente com seu código.";
        surveyStatus.classList.add("is-error");
        return;
      }

      var collaboratorCode = String(currentPerson.codigo || "").replace(/\D/g, "");
      if (hasSurveyBeenSubmitted(collaboratorCode)) {
        surveyStatus.textContent = "Esta avaliação já foi enviada anteriormente.";
        surveyStatus.classList.add("is-success");
        return;
      }

      if (surveySubmitting || !surveyForm.reportValidity()) return;

      syncSurveyIdentity(currentPerson);
      surveySubmitting = true;
      surveySubmitButton.disabled = true;
      surveySubmitButton.textContent = "Enviando...";
      surveyStatus.textContent = "";
      surveyStatus.classList.remove("is-error", "is-success");

      fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: new FormData(surveyForm),
        headers: { "Accept": "application/json" }
      })
        .then(function (response) {
          return response.json().catch(function () {
            return {};
          }).then(function (payload) {
            if (!response.ok) {
              var detail = payload.errors && payload.errors.length
                ? payload.errors.map(function (item) { return item.message; }).join(" ")
                : "Não foi possível enviar sua avaliação.";
              throw new Error(detail);
            }
            return payload;
          });
        })
        .then(function () {
          markSurveyAsSubmitted(collaboratorCode);
          updateSurveyAvailability(currentPerson);

          surveyStatus.textContent = "Obrigado pela participação! Sua avaliação foi enviada com sucesso.";
          surveyStatus.classList.add("is-success");

          surveySubmitButton.textContent = "Avaliação enviada ✓";

          surveyForm.querySelectorAll("input, textarea").forEach(function (field) {
            field.disabled = true;
          });

          // Fecha o modal após 2 segundos
          setTimeout(function () {
            if (surveyDialog && surveyDialog.open) surveyDialog.close();
          }, 2000);
        })
        .catch(function (error) {
          surveyStatus.textContent = error.message || "Ocorreu um erro ao enviar. Tente novamente.";
          surveyStatus.classList.add("is-error");
          surveySubmitButton.disabled = false;
          surveySubmitButton.textContent = "Tentar novamente ↻";
        })
        .finally(function () {
          surveySubmitting = false;
        });
    });
  }

  document.getElementById("printSurprise").addEventListener("click", function () {
    window.print();
  });
<<<<<<< HEAD
})();
=======

  document.getElementById("openChallengeReward").addEventListener("click", function () {
    surpriseDialog.showModal();
  });

  document.getElementById("openWordSearch").addEventListener("click", function () {
    wordSearchInvite.hidden = true;
    wordSearchPanel.hidden = false;
    if (window.DesafioPalavras) {
      window.DesafioPalavras.mount({
        container: document.getElementById("wordSearchContent"),
        codigo: currentAccessCode,
        onComplete: function () {
          wordSearchReward.hidden = false;
        }
      });
    }
    wordSearchPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();
>>>>>>> 5ad8105984cd0911ac940f2a3249c341da3bac9c
