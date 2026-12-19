const params = new URLSearchParams(location.search);

// 更新当前页的网址，让刷新、分享和浏览器后退都保留展台状态。
function remember(section, changes) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  url.hash = section;
  history.replaceState(null, '', url);
}

function setupComparison() {
  const pair = document.getElementById('compare-pair');
  const toggle = document.querySelector('[data-compare-toggle]');
  const items = [...pair.querySelectorAll('.compare-item')].map(link => {
    const image = link.querySelector('img');
    return { link, image, alt: image.alt, detail: image.parentElement.dataset.closeup };
  });
  function show(whole) {
    pair.classList.toggle('closeup', !whole);
    toggle.querySelector('span').textContent = whole ? '看局部' : '看整机';
    for (const { link, image, alt, detail } of items) {
      link.search = whole ? '?from=compare&view=whole' : '?from=compare';
      image.alt = whole ? alt : detail;
    }
  }
  show(params.get('compare') === 'whole');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const whole = pair.classList.contains('closeup');
    show(whole);
    remember('comparison', { compare: whole ? 'whole' : null });
  });
}

function setupTrails() {
  const trails = [...document.querySelectorAll('[data-trail]')];
  let selected = trails.find(el => el.dataset.trail === params.get('trail'));
  if (selected) selected.open = true;
  for (const trail of trails) {
    trail.addEventListener('toggle', () => {
      const open = trails.find(el => el.open);
      if (open === selected) return;
      selected = open;
      remember('trails', { trail: open?.dataset.trail });
      if (!open) return;

      // 上方路线收起后，保留新选中的标题和第一站。
      const top = open.querySelector('summary').getBoundingClientRect().top;
      const bottom = open.querySelector('.trail-panel').getBoundingClientRect().bottom;
      const offset = Math.min(top - 18, Math.max(0, bottom - innerHeight + 18));
      if (offset) window.scrollBy(0, offset);
    });
  }
}

function setupQuiz() {
  const riddles = [...document.querySelectorAll('[data-riddle]')];
  const action = document.querySelector('[data-quiz-action]');
  const answer = riddles.find(el => el.dataset.riddle === params.get('answer'));
  let current = answer || riddles[Number(params.get('quiz')) - 1] || riddles[0];
  let revealed = Boolean(answer);

  function display() {
    riddles.forEach(el => el.hidden = el !== current);
    current.classList.toggle('revealed', revealed);
    current.querySelector('.riddle-question').hidden = revealed;
    current.querySelector('.riddle-answer').hidden = !revealed;
    action.querySelector('span').textContent = revealed ? '下一题' : '查看答案';
  }
  display();
  action.hidden = false;
  action.addEventListener('click', () => {
    if (revealed) current = riddles[(riddles.indexOf(current) + 1) % riddles.length];
    revealed = !revealed;
    display();
    remember('quiz', {
      answer: revealed ? current.dataset.riddle : null,
      quiz: revealed || current === riddles[0] ? null : riddles.indexOf(current) + 1
    });
  });
}

setupComparison();
setupTrails();
setupQuiz();
