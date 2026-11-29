(() => {
  const STORAGE_KEY = "interview-prep-answer-builder-v1";
  const CORE_QUESTIONS = [
    "Tell me about yourself?",
    "What is your greatest strength?",
    "Describe a challenge you overcame",
    "Why do you want to work in this field?",
    "Where do you see yourself in 2–3 years?"
  ];
  const SIGNALS = [
    { term: "projects", test: /\bprojects?\b/i, question: term => `Which ${term} are you most proud of, and what was your contribution?` },
    { term: "tools", test: /\b(?:tools?|technologies|tech stack|software)\b/i, question: term => `How have you used ${term} to solve a problem or improve a result?` },
    { term: "leadership", test: /\b(?:leadership|led|managed|mentored|team lead)\b/i, question: term => `Tell me about a time you demonstrated ${term}. What impact did you have?` },
    { term: "research", test: /\bresearch\b/i, question: term => `What did your ${term} involve, and what did you learn from it?` },
    { term: "skills", test: /\b(?:skills?|proficient|expertise|competencies)\b/i, question: term => `Which of your ${term} would be most valuable in this role, and why?` },
    { term: "experience", test: /\bexperience\b/i, question: term => `Which part of your ${term} best prepares you for this opportunity?` },
    { term: "education", test: /\b(?:education|degree|coursework|certification)\b/i, question: term => `How has your ${term} shaped the way you approach your work?` },
    { term: "communication", test: /\bcommunication\b/i, question: term => `How have you used your ${term} skills to bring people together or make an idea clear?` },
    { term: "data analysis", test: /\b(?:data analysis|analytics|data-driven)\b/i, question: term => `Describe a decision you influenced using ${term}.` },
    { term: "design", test: /\bdesign(?:er|ing)?\b/i, question: term => `Walk me through a ${term} decision you made and how you evaluated its success.` },
    { term: "customer service", test: /\bcustomer(?: service|s)?\b/i, question: term => `Tell me about a time you improved a ${term} experience.` },
    { term: "volunteering", test: /\bvolunteer(?:ing)?\b/i, question: term => `What did your ${term} teach you that you bring to a team?` }
  ];
  const JOB_SKILLS = [
    { name: "Python", test: /\bpython\b/i, technical: true },
    { name: "Java", test: /\bjava\b/i, technical: true },
    { name: "JavaScript", test: /\b(?:javascript|js)\b/i, technical: true },
    { name: "TypeScript", test: /\btypescript\b/i, technical: true },
    { name: "C#", test: /\bc#(?=\W|$)/i, technical: true },
    { name: "C++", test: /\bc\+\+/i, technical: true },
    { name: "Go", test: /\b(?:golang|go programming)\b/i, technical: true },
    { name: "Rust", test: /\brust\b/i, technical: true },
    { name: "SQL", test: /\bsql\b/i, technical: true },
    { name: "React", test: /\breact(?:\.js)?\b/i, technical: true },
    { name: "Node.js", test: /\bnode(?:\.js|js)\b/i, technical: true },
    { name: "AWS", test: /\baws\b|amazon web services/i, technical: true },
    { name: "Azure", test: /\bazure\b/i, technical: true },
    { name: "Google Cloud", test: /\bgoogle cloud\b|\bgcp\b/i, technical: true },
    { name: "Docker", test: /\bdocker\b/i, technical: true },
    { name: "Kubernetes", test: /\bkubernetes\b/i, technical: true },
    { name: "Git", test: /\bgit\b/i, technical: true },
    { name: "REST APIs", test: /\brest(?:ful)? apis?\b/i, technical: true },
    { name: "Machine learning", test: /\bmachine learning\b|\bml models?\b/i, technical: true },
    { name: "Data analysis", test: /\bdata analys(?:is|es)\b|\bdata analytics\b/i, technical: true },
    { name: "Excel", test: /\bexcel\b/i, technical: true },
    { name: "Tableau", test: /\btableau\b/i, technical: true },
    { name: "Power BI", test: /\bpower bi\b/i, technical: true },
    { name: "HTML/CSS", test: /\bhtml\b|\bcss\b/i, technical: true },
    { name: "Project management", test: /\bproject management\b/i },
    { name: "Agile", test: /\bagile\b|\bscrum\b/i },
    { name: "Leadership", test: /\bleadership\b|\bled a team\b|\bmanaged a team\b/i },
    { name: "Communication", test: /\bcommunication\b|\bpresentation skills\b/i },
    { name: "Teamwork", test: /\bteamwork\b|\bcollaborat(?:e|ion|ing)\b/i },
    { name: "Research", test: /\bresearch\b/i },
    { name: "Customer service", test: /\bcustomer service\b|\bcustomer support\b/i },
    { name: "UX/UI", test: /\bux\/ui\b|\buser experience\b|\buser interface\b/i }
  ];

  const cvText = document.querySelector("#cv-text");
  const jobDescription = document.querySelector("#job-description");
  const fileInput = document.querySelector("#cv-file");
  const generateButton = document.querySelector("#generate-button");
  const groupContainer = document.querySelector("#question-groups");
  const emptyState = document.querySelector("#empty-state");
  const fitReport = document.querySelector("#fit-report");
  const saveStatus = document.querySelector("#save-status");
  const fileError = document.querySelector("#file-error");
  let state = loadState();
  let saveTimer;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        cv: typeof saved.cv === "string" ? saved.cv : "",
        jobDescription: typeof saved.jobDescription === "string" ? saved.jobDescription : "",
        questions: Array.isArray(saved.questions) ? saved.questions : [],
        answers: saved.answers && typeof saved.answers === "object" ? saved.answers : {},
        analysis: saved.analysis && typeof saved.analysis === "object" ? saved.analysis : null
      };
    } catch (error) {
      console.warn("Could not load saved interview prep data.", error);
      return { cv: "", jobDescription: "", questions: [], answers: {}, analysis: null };
    }
  }

  function saveState() {
    state.cv = cvText.value;
    state.jobDescription = jobDescription.value;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      saveStatus.textContent = "Saved in this browser";
    } catch (error) {
      console.error("Could not save interview prep data.", error);
      saveStatus.textContent = "Could not save — browser storage is full";
    }
  }

  function scheduleSave() {
    saveStatus.textContent = "Saving…";
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveState, 150);
  }

  function makeCustomQuestions(text) {
    const matches = SIGNALS.filter(signal => signal.test.test(text));
    const terms = matches.length
      ? matches.slice(0, 5).map(signal => signal.term)
      : ["your experience", "your skills", "your achievements", "your learning", "your goals"];
    const questions = matches.slice(0, 5).map(signal => signal.question(signal.term));

    while (questions.length < 5) {
      const term = terms[questions.length] || "your experience";
      questions.push(`Could you share a specific example that highlights ${term}?`);
    }
    return questions;
  }

  function generateQuestions() {
    state.questions = [
      { category: "core", items: CORE_QUESTIONS },
      { category: "cv", items: makeCustomQuestions(cvText.value) }
    ];
    state.analysis = jobDescription.value.trim()
      ? analyzeJobFit(cvText.value, jobDescription.value)
      : null;
    if (jobDescription.value.trim()) {
      state.questions.push({ category: "job", items: makeRoleQuestions(cvText.value, jobDescription.value) });
    }
    renderQuestions();
    renderFitReport();
    saveState();
    document.querySelector("#question-area").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function findJobSkills(text) {
    return JOB_SKILLS.filter(skill => skill.test.test(text));
  }

  function analyzeJobFit(cv, description) {
    const requirements = findJobSkills(description);
    const cvSkills = new Set(findJobSkills(cv).map(skill => skill.name));
    const matched = requirements.filter(skill => cvSkills.has(skill.name)).map(skill => skill.name);
    const missing = cv.trim()
      ? requirements.filter(skill => !cvSkills.has(skill.name)).map(skill => skill.name)
      : [];
    return {
      score: cv.trim() && requirements.length ? Math.round(matched.length / requirements.length * 100) : null,
      matched,
      missing,
      requirements: requirements.map(skill => skill.name),
      cvSnapshot: cv,
      jobSnapshot: description
    };
  }

  function makeRoleQuestions(cv, description) {
    const cvSkills = new Set(findJobSkills(cv).map(skill => skill.name));
    const requirements = findJobSkills(description);
    const questions = requirements.slice(0, 5).map(skill => cvSkills.has(skill.name)
      ? `Your CV mentions ${skill.name}. How have you used it to deliver a result relevant to this role?`
      : `This role asks for ${skill.name}. How would you approach a task involving it, and what experience can you build on?`);
    const generalQuestions = [
      "Which experience in your CV best prepares you for this role's main responsibilities?",
      "Which requirement in this role would stretch you most, and how would you prepare for it?",
      "What would your first steps be when tackling an important challenge in this position?",
      "What interests you most about this opportunity, and how does it fit your next career step?",
      "How would you measure success in this role during your first few months?"
    ];
    while (questions.length < 5) questions.push(generalQuestions[questions.length]);
    return questions;
  }

  function addSkillListItems(list, skills, isStrength) {
    list.replaceChildren();
    if (!skills.length) {
      const empty = document.createElement("li");
      empty.className = "fit-list-empty";
      empty.textContent = isStrength
        ? "No recognized skill keywords found in both texts yet."
        : "No additional focus areas identified from the recognized keywords.";
      list.append(empty);
      return;
    }
    for (const name of skills) {
      const skill = JOB_SKILLS.find(item => item.name === name);
      const item = document.createElement("li");
      const title = document.createElement("strong");
      const advice = document.createElement("span");
      title.textContent = name;
      advice.textContent = isStrength
        ? `Prepare a specific example of ${name} from your CV, including your contribution and the outcome.`
        : skill && skill.technical
          ? `If you have experience with ${name}, make it visible in your CV. Otherwise, practice the fundamentals and build a small role-relevant example.`
          : `Look for evidence of ${name} in your experience and prepare a concise STAR example; if it is new, plan how you would develop it.`;
      item.append(title, advice);
      list.append(item);
    }
  }

  function renderFitReport() {
    const analysis = state.analysis;
    const isCurrent = analysis
      && analysis.cvSnapshot === cvText.value
      && analysis.jobSnapshot === jobDescription.value;
    fitReport.hidden = !isCurrent;
    if (!isCurrent) return;

    const score = document.querySelector("#fit-score");
    const summary = document.querySelector("#fit-summary");
    score.textContent = analysis.score === null ? "—" : `${analysis.score}%`;
    score.setAttribute("aria-label", analysis.score === null
      ? "No estimate available"
      : `${analysis.score}% estimated keyword match`);
    if (!analysis.requirements.length) {
      summary.textContent = "We couldn't identify common skill keywords in this description. Add more of the role's skills or qualifications for a useful comparison.";
    } else if (!cvText.value.trim()) {
      summary.textContent = `We found ${analysis.requirements.length} recognizable job-skill keywords. Add your CV to compare them and get a match estimate.`;
    } else {
      summary.textContent = `Your CV includes ${analysis.matched.length} of ${analysis.requirements.length} recognized skill keywords from this job description.`;
    }
    addSkillListItems(document.querySelector("#matched-skills"), analysis.matched, true);
    addSkillListItems(document.querySelector("#missing-skills"), analysis.missing, false);
  }

  function refreshFitReport() {
    renderFitReport();
  }

  function escapeText(text) {
    const element = document.createElement("span");
    element.textContent = text;
    return element.innerHTML;
  }

  function createQuestionCard(question, index, category) {
    const id = `${category}-${index}`;
    const answerKey = `${category}:${question}`;
    const answer = state.answers[answerKey] || { text: "", solid: false };
    const words = countWords(answer.text);
    const card = document.createElement("article");
    card.className = `question-card${answer.solid ? " is-solid" : ""}`;
    card.innerHTML = `
      <div class="question-top">
        <span class="question-number">${String(index + 1).padStart(2, "0")}</span>
        <h3 class="question-text">${escapeText(question)}</h3>
      </div>
      <label class="visually-hidden" for="answer-${id}">Draft your answer to: ${escapeText(question)}</label>
      <textarea class="answer-input" id="answer-${id}" placeholder="Jot down the key points you want to share..." rows="3">${escapeText(answer.text)}</textarea>
      <div class="answer-meta">
        <span class="word-metrics">${words} ${words === 1 ? "word" : "words"} · ~${speakingTime(words)} speaking</span>
        <label class="solid-toggle">
          <input type="checkbox" ${answer.solid ? "checked" : ""}>
          <span>Solid answer</span>
        </label>
      </div>`;
    const textarea = card.querySelector("textarea");
    const checkbox = card.querySelector('input[type="checkbox"]');
    textarea.addEventListener("input", () => {
      const text = textarea.value;
      const count = countWords(text);
      state.answers[answerKey] = { text, solid: checkbox.checked };
      card.querySelector(".word-metrics").textContent = `${count} ${count === 1 ? "word" : "words"} · ~${speakingTime(count)} speaking`;
      scheduleSave();
    });
    checkbox.addEventListener("change", () => {
      card.classList.toggle("is-solid", checkbox.checked);
      state.answers[answerKey] = { text: textarea.value, solid: checkbox.checked };
      scheduleSave();
    });
    return card;
  }

  function countWords(text) {
    const words = text.trim().match(/\S+/g);
    return words ? words.length : 0;
  }

  function speakingTime(words) {
    const totalSeconds = Math.ceil(words / 130 * 60);
    if (totalSeconds < 60) return `${totalSeconds} sec`;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return seconds ? `${minutes} min ${seconds} sec` : `${minutes} min`;
  }

  function renderQuestions() {
    groupContainer.replaceChildren();
    const categories = [
      { id: "core", title: "Universal Core Questions", label: "A STRONG START" },
      { id: "cv", title: "CV-Specific Questions", label: "TAILORED TO YOU" },
      { id: "job", title: "Role-Specific Questions", label: "TAILORED TO THE ROLE" }
    ];
    for (const category of categories) {
      const group = state.questions.find(item => item.category === category.id);
      if (!group || !Array.isArray(group.items)) continue;
      const section = document.createElement("section");
      section.className = "question-group";
      section.setAttribute("aria-labelledby", `heading-${category.id}`);
      const heading = document.createElement("div");
      heading.className = "group-heading";
      heading.innerHTML = `<div><p class="group-label">${category.label}</p><h2 id="heading-${category.id}">${category.title}</h2></div><span>${group.items.length} questions</span>`;
      const list = document.createElement("div");
      list.className = "question-list";
      group.items.forEach((question, index) => list.append(createQuestionCard(question, index, category.id)));
      section.append(heading, list);
      groupContainer.append(section);
    }
    emptyState.hidden = groupContainer.childElementCount > 0;
  }

  cvText.value = state.cv;
  jobDescription.value = state.jobDescription;
  cvText.addEventListener("input", () => {
    scheduleSave();
    refreshFitReport();
  });
  jobDescription.addEventListener("input", () => {
    scheduleSave();
    refreshFitReport();
  });
  generateButton.addEventListener("click", generateQuestions);
  fileInput.addEventListener("change", async () => {
    fileError.hidden = true;
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith(".txt") && !fileName.endsWith(".docx")) {
      fileError.textContent = "Please choose a .txt or Word (.docx) file. Older .doc files need to be saved as .docx first.";
      fileError.hidden = false;
      fileInput.value = "";
      return;
    }
    try {
      let text;
      if (fileName.endsWith(".docx")) {
        if (!window.mammoth || typeof window.mammoth.extractRawText !== "function") {
          throw new Error("The Word document reader did not load. Check your internet connection and try again.");
        }
        const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        text = result.value;
      } else {
        text = await file.text();
      }
      if (!text.trim()) {
        throw new Error("No readable text was found in that file.");
      }
      cvText.value = text;
      scheduleSave();
      refreshFitReport();
    } catch (error) {
      console.error("Could not read the selected CV file.", error);
      fileError.textContent = error.message || "This file could not be read. Please try another .txt or .docx file.";
      fileError.hidden = false;
      fileInput.value = "";
    }
  });

  renderQuestions();
  renderFitReport();
})();
