'use strict';

(() => {
  const landing = $('landing');
  const workbench = $('workbench-shell');
  const resume = $('landing-resume');
  const developerDialog = $('developer-dialog');
  const developerLesson = $('developer-lesson');
  const developerScenario = $('developer-scenario');
  let developerProfile = {};
  const inputButtons = { A: $('landing-input-a'), B: $('landing-input-b') };
  const output = $('landing-output');
  const circuit = Circuit.compile([
    Game.node('A', 'IN', 0, 0),
    Game.node('B', 'IN', 0, 0),
    Game.node('n1', 'NAND', 0, 0),
    Game.node('n2', 'NAND', 0, 0),
    Game.node('Q', 'OUT', 0, 0)
  ], [
    Game.wire('A', 'n1', 0),
    Game.wire('B', 'n1', 1),
    Game.wire('n1', 'n2', 0),
    Game.wire('n1', 'n2', 1),
    Game.wire('n2', 'Q', 0)
  ]);
  const inputs = { A: 0, B: 0 };
  const state = circuit.initial();
  const marks = landing.querySelectorAll('[data-signal]');

  function renderPreview() {
    const result = circuit.evaluate(state, inputs);
    const signals = { ...inputs, n1: result.values.n1[0], Q: result.inputs('Q')[0] };
    output.textContent = 'Q = ' + signals.Q;
    output.dataset.high = String(signals.Q === 1);
    for (const mark of marks) mark.dataset.high = String(signals[mark.dataset.signal] === 1);
    for (const [id, button] of Object.entries(inputButtons)) {
      button.querySelector('span').textContent = inputs[id];
      button.setAttribute('aria-pressed', String(inputs[id] === 1));
    }
  }
  for (const [id, button] of Object.entries(inputButtons)) {
    button.addEventListener('click', () => {
      inputs[id] = 1 - inputs[id];
      renderPreview();
    });
  }
  renderPreview();
  $('landing-tutorial').onclick = () => openTutorial('beginner');

  function courseLevel() {
    const last = Game.levels.find(item => item.id === learningLevelId);
    return last && (!guided || Game.guidedPath.includes(last)) && !locked(last) ? last : firstAvailable();
  }

  function renderRoute() {
    const opening = location.hash === '#workbench';
    if (!opening && learnerSession) {
      if (developerDialog.open) developerDialog.close();
      leaveDeveloperMode();
    }
    resume.textContent = saved[courseLevel().id] || Object.keys(completed).length ? '继续学习' : '开始学习';
    if (opening === !workbench.hidden) return;
    workbench.hidden = !opening;
    landing.hidden = opening;
    if (opening) {
      if (!hasOpenedWorkbench) $('fit').click();
      hasOpenedWorkbench = true;
    } else {
      if (level.demo === 'lander' && studio) studio.keys = 0;
      ++testAttempt;
      restoreLive();
      stop();
    }
    renderBeginnerGuide();
    window.scrollTo(0, 0);
    $(opening ? 'title' : 'landing-title').focus({ preventScroll: true });
  }

  let hasOpenedWorkbench = false;

  function enterWorkbench() {
    location.hash = 'workbench';
    renderRoute();
  }

  function showDeveloperScenarios() {
    const lesson = Game.levels.find(item => item.id === developerLesson.value);
    const availability = {
      saved: Boolean(developerProfile.saved?.[lesson.id]),
      initial: true,
      example: !lesson.drill,
      incorrect: Object.hasOwn(Game.beginnerGuides, lesson.id)
    };
    for (const option of developerScenario.options) {
      option.hidden = option.disabled = !availability[option.value];
    }
    developerScenario.value = availability.saved ? 'saved' : 'initial';
  }

  async function showDeveloperTools() {
    if (learnerSession) {
      persist();
      developerProfile = currentProfile(level.id);
    } else developerProfile = await readDeveloperProfile();
    developerLesson.value = developerProfile.last || 'nand';
    if (!developerLesson.value) developerLesson.value = 'nand';
    showDeveloperScenarios();
    if (!developerDialog.open) developerDialog.showModal();
  }

  for (const lesson of Game.levels) {
    const option = document.createElement('option');
    option.value = lesson.id;
    option.textContent = (lesson.chapter ? lesson.chapter + ' · ' : '') + lesson.title;
    developerLesson.append(option);
  }
  developerLesson.onchange = showDeveloperScenarios;
  $('landing-developer').onclick = $('developer-reopen').onclick = showDeveloperTools;
  $('developer-close').onclick = () => developerDialog.close();
  $('developer-exit').onclick = () => {
    leaveDeveloperMode();
    $('title').focus({ preventScroll: true });
  };
  $('developer-form').onsubmit = event => {
    event.preventDefault();
    const entering = !learnerSession;
    try {
      enterDeveloperMode(developerProfile);
      openDeveloperLesson(developerLesson.value, developerScenario.value);
      developerDialog.close();
      enterWorkbench();
      $('fit').click();
      $('title').focus({ preventScroll: true });
    } catch (error) {
      if (entering) leaveDeveloperMode();
      notify('测试关卡载入失败：' + error.message);
    }
  };
  $('developer-reset').onclick = () => {
    if (!confirm('清空测试模式中的电路、元件和通关记录？')) return;
    try {
      developerProfile = {};
      if (learnerSession) {
        applyWorkbenchProfile(developerProfile);
        openDeveloperLesson('nand', 'initial');
      } else writeDeveloperProfile(developerProfile);
      developerLesson.value = 'nand';
      showDeveloperScenarios();
      notify('测试进度已重置。');
    } catch (error) {
      notify('测试进度重置失败：' + error.message);
    }
  };

  $('tutorial-start-practice').onclick = async () => {
    await workbenchReady;
    const practice = Object.keys(Game.beginnerGuides);
    const lesson = practice.find(id => !completed[id]) || practice[0];
    $('tutorial-dialog').close();
    enterWorkbench();
    if (level.id !== lesson || inspectionStack.length) openLevel(lesson);
    changeBeginnerPreference(true);
  };

  workbenchReady.then(() => {
    renderRoute();
    window.addEventListener('hashchange', renderRoute);
    $('landing-return').onclick = () => {
      location.hash = '';
      renderRoute();
    };
    $('landing-enter').onclick = enterWorkbench;
    resume.onclick = () => {
      enterWorkbench();
      const lesson = courseLevel();
      if (level.id !== lesson.id) openLevel(lesson.id);
    };
    $('landing-build').onclick = $('landing-lab').onclick = () => {
      enterWorkbench();
      if (level.id !== 'sandbox') openLevel('sandbox');
    };
    $('landing-route').onclick = () => {
      enterWorkbench();
      $('home').click();
    };
    $('landing-workshop').onclick = () => {
      enterWorkbench();
      $('workshop').click();
    };
    for (const id of ['landing-enter','landing-resume','landing-build','landing-route','landing-lab','landing-workshop','landing-developer']) {
      $(id).disabled = false;
    }
  });
})();
