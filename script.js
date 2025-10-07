let questions = [];
let userAnswers = [];

fetch('questions.json')
  .then(res => res.json())
  .then(data => {
    questions = data;
    userAnswers = new Array(questions.length).fill(null);
    loadQuiz();
    updateProgress();
  })
  .catch(err => {
    console.error('Failed to load questions.json:', err);
    document.getElementById('quiz').innerHTML = '<p style="color:red">Failed to load questions.json</p>';
  });

function loadQuiz() {
  const quizDiv = document.getElementById('quiz');
  quizDiv.innerHTML = '';
  questions.forEach((q, i) => {
    const qDiv = document.createElement('div');
    qDiv.className = 'question';
    qDiv.dataset.index = i;

    // Question header
    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.marginBottom = '15px';

    const h3 = document.createElement('h3');
    h3.style.margin = '0';
    h3.textContent = `Q${i + 1}. ${q.question}`;
    header.appendChild(h3);

    // Result indicator
    const resultSpan = document.createElement('span');
    resultSpan.className = 'result-indicator';
    resultSpan.style.fontWeight = '700';
    resultSpan.style.fontSize = '14px';
    header.appendChild(resultSpan);

    qDiv.appendChild(header);

    // Options / input area
    if (q.type === 'mcq' && Array.isArray(q.options)) {
      const optsDiv = document.createElement('div');
      optsDiv.className = 'options';
      
      q.options.forEach((opt, idx) => {
        const label = document.createElement('label');
        label.className = 'option-label';
        
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `q${i}`;
        radio.value = opt;
        radio.className = 'option-input';
        radio.style.display = 'none';

        label.appendChild(radio);
        label.appendChild(document.createTextNode(opt));
        
        // Add click event to select option and check answer
        label.addEventListener('click', () => {
          // Remove selected class from all options
          optsDiv.querySelectorAll('.option-label').forEach(l => {
            l.classList.remove('selected');
          });
          
          // Add selected class to clicked option
          label.classList.add('selected');
          radio.checked = true;
          
          // Store user answer
          userAnswers[i] = opt;
          updateProgress();
          
          // Check answer and show explanation
          checkSingleQuestion(i);
        });

        optsDiv.appendChild(label);
      });
      qDiv.appendChild(optsDiv);
    } else {
      // Text input for non-MCQ questions
      const input = document.createElement('input');
      input.type = 'text';
      input.id = `q${i}`;
      input.placeholder = 'Type your answer here';
      input.style.width = '100%';
      input.style.padding = '8px';
      input.style.marginTop = '8px';
      input.style.borderRadius = '6px';
      input.style.border = '1px solid #ccc';
      
      input.addEventListener('input', () => {
        userAnswers[i] = input.value;
        updateProgress();
      });
      
      input.addEventListener('blur', () => {
        if (input.value.trim()) {
          checkSingleQuestion(i);
        }
      });
      
      qDiv.appendChild(input);
    }

    // Explanation area
    const explain = document.createElement('div');
    explain.className = 'explanation';
    explain.id = `explain-${i}`;
    explain.innerHTML = q.explanation ? 
      `<strong>Explanation:</strong> ${q.explanation}` : 
      `<strong>Answer:</strong> ${q.answer ? q.answer.join(', ') : '—'}`;
    qDiv.appendChild(explain);

    quizDiv.appendChild(qDiv);
  });
}

function updateProgress() {
  const answered = userAnswers.filter(answer => answer !== null && answer !== '').length;
  const total = questions.length;
  const progress = (answered / total) * 100;
  
  document.getElementById('progress').style.width = `${progress}%`;
}

// Normalize utilities
function normalizeText(s) {
  if (s === null || s === undefined) return '';
  return String(s).trim().toLowerCase();
}

function normalizeNumericString(s) {
  return normalizeText(s).replace(/\s+/g, '').replace(/;/g, ',');
}

function compareNumericAnswer(expectedRaw, givenRaw) {
  if (!givenRaw) return false;
  const exp = normalizeNumericString(expectedRaw);
  const given = normalizeNumericString(givenRaw);

  if (exp.includes(',')) {
    const expParts = exp.split(',').map(x => x.trim()).filter(Boolean).sort();
    const givenParts = given.split(',').map(x => x.trim()).filter(Boolean).sort();
    return JSON.stringify(expParts) === JSON.stringify(givenParts);
  }
  return exp === given;
}

// Check a single question and update UI
function checkSingleQuestion(index) {
  const q = questions[index];
  const wrapper = document.querySelector(`.question[data-index="${index}"]`);
  const resultSpan = wrapper.querySelector('.result-indicator');
  const explain = document.getElementById(`explain-${index}`);
  
  if (!q || !wrapper) return { correct: false };

  let isCorrect = false;
  const userAnswer = userAnswers[index];

  if (q.type === 'mcq') {
    if (!userAnswer) return { correct: false };
    
    // Compare answer
    const expected = (q.answer || []).map(a => normalizeText(a));
    const usesLetter = q.options && q.options[0] && String(q.options[0]).trim().match(/^[A-D]\.?/i) !== null;
    
    if (usesLetter) {
      // Extract letter from user's selected option
      const m = userAnswer.trim().match(/^([A-Da-d])\.?/);
      if (m) {
        const selLetter = m[1].toUpperCase();
        isCorrect = expected.some(e => e === selLetter.toLowerCase() || e === selLetter || e.startsWith(selLetter));
      }
    } else {
      // Compare full text
      isCorrect = expected.some(e => normalizeText(userAnswer) === e || normalizeText(userAnswer).includes(e));
    }
    
    // Update option styling
    if (userAnswer) {
      const options = wrapper.querySelectorAll('.option-label');
      options.forEach(opt => {
        opt.classList.remove('correct', 'incorrect');
        const optText = opt.textContent.trim();
        
        // Check if this option is correct
        const isOptionCorrect = expected.some(e => 
          normalizeText(optText) === e || 
          normalizeText(optText).includes(e) ||
          (usesLetter && optText.match(/^([A-D])\.?/) && expected.includes(optText.match(/^([A-D])\.?/)[1].toLowerCase()))
        );
        
        if (isOptionCorrect) {
          opt.classList.add('correct');
        } else if (opt.textContent.trim() === userAnswer && !isCorrect) {
          opt.classList.add('incorrect');
        }
      });
    }
    
  } else {
    // Text input questions
    const expected = (q.answer || []).join(',');
    isCorrect = compareNumericAnswer(expected, userAnswer);
    
    // Update input styling
    const input = wrapper.querySelector('input[type="text"]');
    if (input) {
      input.classList.remove('correct', 'incorrect');
      if (userAnswer) {
        input.classList.add(isCorrect ? 'correct' : 'incorrect');
      }
    }
  }

  // Update result indicator
  if (userAnswer) {
    resultSpan.textContent = isCorrect ? '✓ Correct' : '✗ Incorrect';
    resultSpan.style.color = isCorrect ? '#16a34a' : '#dc2626';
    
    // Show explanation
    explain.classList.add('show');
  } else {
    resultSpan.textContent = '';
    explain.classList.remove('show');
  }

  return { correct: isCorrect };
}

// Grade all questions
document.getElementById('checkBtn').addEventListener('click', () => {
  let correctCount = 0;
  
  questions.forEach((q, i) => {
    const res = checkSingleQuestion(i);
    if (res.correct) correctCount++;
  });
  
  const scoreBox = document.getElementById('result');
  const percentage = Math.round((correctCount / questions.length) * 100);
  
  scoreBox.innerHTML = `
    <div class="score">✅ You scored ${correctCount} / ${questions.length} (${percentage}%)</div>
  `;
});

// Reset button
document.getElementById('resetBtn').addEventListener('click', () => {
  // Clear user answers
  userAnswers = new Array(questions.length).fill(null);
  
  // Clear inputs and radio buttons
  document.querySelectorAll('input[type="text"]').forEach(i => {
    i.value = '';
    i.classList.remove('correct', 'incorrect');
  });
  
  document.querySelectorAll('input[type="radio"]').forEach(r => r.checked = false);
  
  // Remove option styling
  document.querySelectorAll('.option-label').forEach(opt => {
    opt.classList.remove('selected', 'correct', 'incorrect');
  });
  
  // Hide explanations and clear results
  document.querySelectorAll('.explanation').forEach(e => e.classList.remove('show'));
  document.querySelectorAll('.result-indicator').forEach(r => r.textContent = '');
  
  // Clear score
  const scoreBox = document.getElementById('result');
  if (scoreBox) scoreBox.innerHTML = '';
  
  // Reset progress
  updateProgress();
});

// Export CSV
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = [['id','question','user_answer','correct','explanation']];
  
  questions.forEach((q, i) => {
    const userAnswer = userAnswers[i] || '';
    const graded = checkSingleQuestion(i, false);
    const explanation = q.explanation ? q.explanation.replace(/,/g,';') : '';
    
    data.push([
      i+1, 
      q.question.replace(/,/g,';'), 
      userAnswer.replace(/,/g,';'), 
      graded.correct ? 'true' : 'false',
      explanation
    ]);
  });
  
  const csv = data.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'quiz_results.csv';
  a.click();
  URL.revokeObjectURL(url);
});