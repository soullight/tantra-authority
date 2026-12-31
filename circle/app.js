const cfg = window.CIRCLE_FRONTDOOR || {};
const memberApp = (cfg.memberApp || "https://connection-circle.apps.grok.bot").replace(/\/$/, "");
const applyUrl = memberApp + (cfg.applyPath || "/apply");

document.getElementById("headline").textContent =
  cfg.headline || "Push your edges consciously. A safe, educated, ritual space to meet.";
document.getElementById("circle-name").textContent = cfg.circleName || "Push Your Edges Consciously";
document.getElementById("apply-hero").href = applyUrl;
document.getElementById("apply-link").href = applyUrl;

const PUBLIC_AXES = ["AR", "BG", "D", "PV", "OP", "RT", "S", "DM", "V"];

function scaleTo9(x) {
  return Math.round(((x - 1) / 4) * 9);
}

function band(value, low, mid, high) {
  if (value === undefined) return "";
  if (value <= 3) return low;
  if (value <= 6) return mid;
  return high;
}

function scoreQuick(questions, answers) {
  const axisData = {};
  for (const question of questions) {
    const val = Number(answers[question.id]);
    const max = 5;
    if (!Number.isInteger(val) || val < 1 || val > max) throw new Error("Answer each question.");
    if (!axisData[question.axis]) axisData[question.axis] = { sum: 0, count: 0 };
    axisData[question.axis].sum += val;
    axisData[question.axis].count += 1;
  }
  const axes = {};
  const codeParts = [];
  for (const axis of PUBLIC_AXES) {
    if (axisData[axis] && axisData[axis].count > 0) {
      axes[axis] = scaleTo9(axisData[axis].sum / axisData[axis].count);
      codeParts.push(axis + "-" + axes[axis]);
    }
  }
  if (axisData.OPEN && axisData.OPEN.count > 0) {
    axes.OPEN = scaleTo9(axisData.OPEN.sum / axisData.OPEN.count);
    codeParts.push("OPEN-" + axes.OPEN);
  }
  if (axisData.TRY && axisData.TRY.count > 0) {
    axes.TRY = scaleTo9(axisData.TRY.sum / axisData.TRY.count);
    codeParts.push("TRY-" + axes.TRY);
  }
  return { code: "[Q] " + codeParts.join(" / "), axes };
}

function writeReading(code, axes) {
  return [
    "Your code is " + code + ". This is how you meet, play, and connect.",
    band(axes.AR, "You like to direct. You open the room, set the pace, and take people where you want to go.", "You move between leading and being led. The ritual works when both directions are welcome.", "You like to be carried. Your pleasure opens when someone else holds the frame and you get to receive."),
    band(axes.S, "Submission is not your home. You can still kneel for a moment if the woman and the room are right.", "You can surrender when trust is there. Devotion is available, not automatic.", "Surrender is alive in you. Being led, at someone's feet, in their pace, is a holy place."),
    band(axes.DM, "You do not need to run the scene. You would rather be met than managed.", "You can lead when the other person wants it. Power is a gift you can pick up and put down.", "You like to lead. Directing the encounter and watching the other person open is erotic and natural."),
    band(axes.V, "Your appetite runs classic. Warmth, attention, and a beautiful body are enough.", "You are curious. Worship, kink, and a little edge can enter when the deal is clear.", "You want the edge. Feet, body, breasts, devotion, and the naughtier rooms belong on the table, named plainly."),
    band(axes.OP, "You bond close. One connection at a time feels like the honest shape.", "You can hold more than one connection if everyone knows the deal.", "Abundance suits you. Many connections, freedom, and no pretending there is only one seat."),
    band(axes.OPEN, "You enter carefully. New rooms need time before your body says yes.", "You can try a new door when the invitation is clean.", "You meet life as interesting. Trying, tasting, and staying open is part of your erotic intelligence."),
    band(axes.TRY, "If something does not click, you move on. One honest try is enough.", "You give a new thing a few chances before you decide.", "You know the body learns slowly. You will try again, and again, until the pleasure tells the truth."),
    band(axes.RT, "Orgasm is the point, and you like the arrival.", "Orgasm is one pleasure among several. Pace and attention matter.", "You are not chasing the finish. Retention, extended states, and the long wave are the ritual."),
    "Meet from this code. Ask for what you want. Let the other person answer. Write the Ritual Agreement before you meet.",
  ].filter(Boolean);
}

const pptCard = document.getElementById("ppt-card");
let questions = [];
let index = 0;
let answers = {};
let gender = "";

function renderStart() {
  pptCard.innerHTML =
    '<label>I am<select id="ppt-gender"><option value="">Prefer not to say</option><option value="female">Woman</option><option value="male">Man</option></select></label>' +
    '<button class="cta-button" type="button" id="ppt-start">Start the Quick PPT</button>';
  document.getElementById("ppt-start").onclick = () => {
    gender = document.getElementById("ppt-gender").value;
    index = 0;
    answers = {};
    renderQuestion();
  };
}

function visibleQuestions() {
  return questions.filter((question) => {
    if (question.gender && gender && question.gender !== gender) return false;
    if (question.gender && !gender) return false;
    return true;
  });
}

function renderQuestion() {
  const list = visibleQuestions();
  const question = list[index];
  if (!question) {
    renderReading();
    return;
  }
  const chosen = answers[question.id];
  let controls = "";
  if (question.type === "choice") {
    controls =
      '<div class="choices">' +
      question.options
        .map(
          (option) =>
            '<button type="button" data-value="' +
            option.value +
            '" class="' +
            (chosen === option.value ? "on" : "") +
            '">' +
            option.text +
            "</button>",
        )
        .join("") +
      "</div>";
  } else {
    controls =
      '<div class="ends"><span>' +
      (question.left || "") +
      "</span><span>" +
      (question.right || "") +
      "</span></div>" +
      '<div class="scale">' +
      [1, 2, 3, 4, 5]
        .map((n) => '<button type="button" data-value="' + n + '" class="' + (chosen === n ? "on" : "") + '">' + n + "</button>")
        .join("") +
      "</div>";
  }
  pptCard.innerHTML =
    '<p class="muted">Question ' +
    (index + 1) +
    " of " +
    list.length +
    "</p><h3>" +
    question.text +
    "</h3>" +
    controls +
    '<p class="error" id="ppt-error"></p>';
  pptCard.querySelectorAll("button[data-value]").forEach((button) => {
    button.onclick = () => {
      answers[question.id] = Number(button.getAttribute("data-value"));
      index += 1;
      renderQuestion();
    };
  });
}

function renderReading() {
  try {
    const result = scoreQuick(visibleQuestions(), answers);
    localStorage.setItem("circle-quick-ppt", JSON.stringify(result));
    pptCard.innerHTML =
      "<p class=\"hero-eyebrow\">Your reading · Private</p><h3>" +
      result.code +
      "</h3>" +
      writeReading(result.code, result.axes)
        .map((line) => "<p>" + line + "</p>")
        .join("") +
      '<div class="actions"><a class="cta-button" href="' +
      applyUrl +
      '">Apply</a><button class="cta-button secondary" type="button" id="ppt-again">Take it again</button></div>';
    document.getElementById("ppt-again").onclick = renderStart;
  } catch (error) {
    pptCard.innerHTML = '<p class="error">' + error.message + "</p>";
  }
}

fetch("./quick-questions.json")
  .then((res) => res.json())
  .then((data) => {
    questions = data;
    const saved = localStorage.getItem("circle-quick-ppt");
    if (saved) {
      const result = JSON.parse(saved);
      pptCard.innerHTML =
        "<p class=\"hero-eyebrow\">Your reading · Private</p><h3>" +
        result.code +
        "</h3>" +
        writeReading(result.code, result.axes)
          .map((line) => "<p>" + line + "</p>")
          .join("") +
        '<div class="actions"><a class="cta-button" href="' +
        applyUrl +
        '">Apply</a><button class="cta-button secondary" type="button" id="ppt-again">Take it again</button></div>';
      document.getElementById("ppt-again").onclick = renderStart;
    } else {
      renderStart();
    }
  })
  .catch(() => {
    pptCard.innerHTML = '<p class="error">The Quick PPT could not load.</p>';
  });

document.getElementById("circle-form").action = applyUrl;
const genderSelect = document.getElementById("gender");
const cameraRow = document.getElementById("camera-row");
genderSelect.onchange = () => {
  cameraRow.style.display = genderSelect.value === "woman" ? "flex" : "none";
};

document.getElementById("circle-form").onsubmit = (event) => {
  event.preventDefault();
  const status = document.getElementById("circle-status");
  const displayName = document.getElementById("displayName").value.trim();
  if (!document.getElementById("adult").checked) {
    status.textContent = "Confirm you are 18 or older.";
    return;
  }
  if (displayName.length < 2) {
    status.textContent = "Add a name for the circle.";
    return;
  }
  const row = {
    gender: genderSelect.value,
    displayName,
    cameraOff: genderSelect.value === "woman" && document.getElementById("cameraOff").checked,
    savedAt: new Date().toISOString(),
  };
  const prior = JSON.parse(localStorage.getItem("circle-signups") || "[]");
  prior.push(row);
  localStorage.setItem("circle-signups", JSON.stringify(prior));
  window.location.assign(applyUrl);
};
