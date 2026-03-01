(function(){
  const KEY = "zombieJournal.v2";
  const LEGACY_KEY = "zombieJournal.v1";
  const SETTINGS_KEY = "zombieJournal.settings.v2";
  const VALUE_OPTIONS = ["Courage","Compassion","Discipline","Humor","Loyalty","Curiosity","Faith","Patience","Honesty","Community"];
  const WHEEL_AREAS = ["Health","Purpose","Relationships","Rest","Play","Work","Home","Growth"];
  const PROMPTS = [
    "What part of you is still alive and strong, even after a rough week?",
    "What did you do recently that a scared version of you could not have done?",
    "If your inner critic were a zombie, what lie would it keep repeating?",
    "What value do you want to protect even when life gets ugly?",
    "Which area of your life needs rescue first, not perfection first?"
  ];

  const todayISO = () => new Date().toISOString().slice(0, 10);
  const uid = () => Math.random().toString(16).slice(2) + Date.now().toString(16);

  function normalizeLegacyEntry(entry){
    const title = entry.type === "status" ? "Legacy World Status Check" : "Legacy Journal Entry";
    const summary = (entry.notes || "").trim() || "Imported from the older journal format.";
    return {
      id: entry.id || uid(),
      type: "journal",
      title,
      date: entry.date || todayISO(),
      createdAt: entry.createdAt || Date.now(),
      updatedAt: entry.updatedAt || Date.now(),
      summary,
      details: {
        legacy: true,
        threat: entry.threat || "",
        location: entry.location || "",
        tags: entry.tags || "",
        prompt: entry.prompt && entry.prompt.text ? entry.prompt.text : "",
        notes: entry.notes || ""
      }
    };
  }

  function loadState(){
    let state = { records: [], prompt: "", goals: [], todos: [] };
    try{
      const raw = localStorage.getItem(KEY);
      if(raw){
        const parsed = JSON.parse(raw);
        if(Array.isArray(parsed && parsed.records)){
          state = parsed;
        }
      }else{
        const legacyRaw = localStorage.getItem(LEGACY_KEY);
        if(legacyRaw){
          const parsed = JSON.parse(legacyRaw);
          state.records = Array.isArray(parsed && parsed.entries) ? parsed.entries.map(normalizeLegacyEntry) : [];
          saveState(state);
        }
      }
    }catch(error){
      state = { records: [], prompt: "", goals: [], todos: [] };
    }

    try{
      const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      if(settings.prompt) state.prompt = settings.prompt;
    }catch(error){
      // ignore invalid settings
    }

    if(!Array.isArray(state.goals)) state.goals = [];
    if(!Array.isArray(state.todos)) state.todos = [];
    return state;
  }

  function saveState(state){
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ prompt: state.prompt || "" }));
  }

  function recordTitle(type, date){
    const map = {
      checkin: "Quick Check-In",
      journal: "Daily Log",
      esteem: "Self-Esteem Log",
      values: "Core Values",
      wheel: "Life Wheel",
      goal: "Goal Tracker",
      meal: "Meal Planner",
      todo: "To-Do Board",
      budget: "Budget Planner",
      inventory: "Inventory Tracker",
      contact: "Contact List",
      quote: "Daily Quote",
      event: "Event Planner",
      coping: "Coping Skill Plan",
      skill: "Skill Builder",
      crisis: "Crisis Card",
      trigger: "Trigger Tracker"
    };
    return `${map[type] || "Record"} - ${date}`;
  }

  function makeRecord(type, summary, details, date){
    const now = Date.now();
    return {
      id: uid(),
      type,
      title: recordTitle(type, date),
      date,
      createdAt: now,
      updatedAt: now,
      summary,
      details
    };
  }

  function addRecord(type, summary, details, date){
    const state = loadState();
    state.records.unshift(makeRecord(type, summary, details, date));
    saveState(state);
    return state;
  }

  function saveGoal(goal){
    const state = loadState();
    const now = Date.now();
    const nextGoal = {
      id: goal.id || uid(),
      title: goal.title || "Untitled goal",
      category: goal.category || "general",
      targetDate: goal.targetDate || "",
      status: goal.status || "planning",
      progress: typeof goal.progress === "number" ? goal.progress : 0,
      why: goal.why || "",
      nextAction: goal.nextAction || "",
      blockers: goal.blockers || "",
      completedDates: Array.isArray(goal.completedDates) ? goal.completedDates.slice() : [],
      createdAt: goal.createdAt || now,
      updatedAt: now
    };
    const index = state.goals.findIndex(item => item.id === nextGoal.id);
    if(index >= 0){
      state.goals[index] = nextGoal;
    }else{
      state.goals.unshift(nextGoal);
    }
    saveState(state);
    return nextGoal;
  }

  function deleteGoal(goalId){
    const state = loadState();
    state.goals = state.goals.filter(goal => goal.id !== goalId);
    saveState(state);
  }

  function toggleGoalDay(goalId, isoDate){
    const state = loadState();
    const goal = state.goals.find(item => item.id === goalId);
    if(!goal) return null;
    const completedDates = new Set(Array.isArray(goal.completedDates) ? goal.completedDates : []);
    if(completedDates.has(isoDate)){
      completedDates.delete(isoDate);
    }else{
      completedDates.add(isoDate);
    }
    goal.completedDates = [...completedDates].sort();
    goal.updatedAt = Date.now();
    saveState(state);
    return goal;
  }

  function getGoals(){
    return loadState().goals.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function saveTodo(todo){
    const state = loadState();
    const now = Date.now();
    const nextTodo = {
      id: todo.id || uid(),
      title: todo.title || "Untitled task",
      description: todo.description || "",
      priority: todo.priority || "medium",
      lane: todo.lane || "backlog",
      dueDate: todo.dueDate || "",
      createdAt: todo.createdAt || now,
      updatedAt: now
    };
    const index = state.todos.findIndex(item => item.id === nextTodo.id);
    if(index >= 0){
      state.todos[index] = nextTodo;
    }else{
      state.todos.unshift(nextTodo);
    }
    saveState(state);
    return nextTodo;
  }

  function deleteTodo(todoId){
    const state = loadState();
    state.todos = state.todos.filter(todo => todo.id !== todoId);
    saveState(state);
  }

  function moveTodo(todoId, lane){
    const state = loadState();
    const todo = state.todos.find(item => item.id === todoId);
    if(!todo) return null;
    todo.lane = lane;
    todo.updatedAt = Date.now();
    saveState(state);
    return todo;
  }

  function getTodos(){
    return loadState().todos.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function setPrompt(prompt){
    const state = loadState();
    state.prompt = prompt;
    saveState(state);
    return state;
  }

  function rollPrompt(){
    return PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
  }

  function getStats(){
    const state = loadState();
    const today = todayISO();
    const values = new Set(
      state.records
        .filter(record => record.type === "values")
        .flatMap(record => Array.isArray(record.details && record.details.values) ? record.details.values : [])
    );
    return {
      total: state.records.length,
      today: state.records.filter(record => record.date === today).length,
      values: values.size
    };
  }

  function findRecent(limit){
    return loadState().records.slice(0, limit);
  }

  function exportJSON(){
    const state = loadState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `zombie-journal-records-${todayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function csvEscape(value){
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replace(/"/g, "\"\"")}"`;
  }

  function downloadCSV(filename, rows){
    if(!Array.isArray(rows) || !rows.length){
      alert("There is no data to export yet.");
      return;
    }
    const headers = Object.keys(rows[0]);
    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map(row => headers.map(header => csvEscape(row[header])).join(","))
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function exportRecordsCSV(){
    const records = loadState().records;
    const detailKeys = [...new Set(records.flatMap(record => Object.keys(record.details || {})))].sort();
    const rows = records.map(record => {
      const row = {
        id: record.id || "",
        type: record.type || "",
        title: record.title || "",
        date: record.date || "",
        createdAt: record.createdAt || "",
        updatedAt: record.updatedAt || "",
        summary: record.summary || ""
      };
      detailKeys.forEach(key => {
        const value = record.details ? record.details[key] : "";
        row[`detail_${key}`] = typeof value === "object" && value !== null ? JSON.stringify(value) : (value ?? "");
      });
      return row;
    });
    downloadCSV(`zombie-journal-records-${todayISO()}.csv`, rows);
  }

  function importJSON(file, onDone){
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const parsed = JSON.parse(reader.result);
        if(!Array.isArray(parsed && parsed.records)){
          alert("That file does not contain a valid records export.");
          return;
        }
        const state = loadState();
        const existing = new Set(state.records.map(record => record.id));
        const incoming = parsed.records.filter(record => record && record.id && !existing.has(record.id));
        state.records = incoming.concat(state.records);
        saveState(state);
        if(onDone) onDone(incoming.length);
      }catch(error){
        alert("Import failed. Please use a valid JSON export.");
      }
    };
    reader.readAsText(file);
  }

  function formatType(type){
    return {
      checkin: "Quick Check-In",
      journal: "Daily Log",
      esteem: "Self-Esteem",
      values: "Core Values",
      wheel: "Life Wheel",
      goal: "Goal Tracker",
      meal: "Meal Planner",
      todo: "To-Do Board",
      budget: "Budget Planner",
      inventory: "Inventory Tracker",
      contact: "Contact List",
      quote: "Daily Quote",
      event: "Event Planner",
      coping: "Coping Skill Plan",
      skill: "Skill Builder",
      crisis: "Crisis Card",
      trigger: "Trigger Tracker"
    }[type] || "Record";
  }

  window.ZombieJournal = {
    KEY,
    LEGACY_KEY,
    SETTINGS_KEY,
    VALUE_OPTIONS,
    WHEEL_AREAS,
    PROMPTS,
    todayISO,
    loadState,
    saveState,
    addRecord,
    saveGoal,
    deleteGoal,
    toggleGoalDay,
    getGoals,
    saveTodo,
    deleteTodo,
    moveTodo,
    getTodos,
    setPrompt,
    rollPrompt,
    getStats,
    findRecent,
    exportJSON,
    exportRecordsCSV,
    downloadCSV,
    importJSON,
    formatType
  };
})();
