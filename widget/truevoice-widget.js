// Truevoice Widget with Noise Cancellation Enhancement
// Complete replacement file for easier integration

(function () {
  const API_BASE = 'http://localhost:8000'; // Replace with actual backend URL
  const WIDGET_ID = 'truevoice-widget';

  let email = '';
  let challenge = '';
  let isEnrolled = false;

  const container = document.getElementById(WIDGET_ID);
  if (!container) {
    console.error(`#${WIDGET_ID} not found. Add <div id="${WIDGET_ID}"></div> to your HTML.`);
    return;
  }

  function render(html) {
    container.innerHTML = html;
  }

  function showEmailStep() {
    render(`
      <div class="tv-step">
        <h3>Enter your email to continue</h3>
        <input type="email" id="tv-email" placeholder="you@example.com" />
        <button id="tv-next-btn">Next</button>
      </div>
    `);
    document.getElementById('tv-next-btn').addEventListener('click', checkEmail);
  }

  async function checkEmail() {
    email = document.getElementById('tv-email').value.trim();
    if (!email) return alert('Please enter your email.');
    try {
      const res = await fetch(`${API_BASE}/check-enrollment?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      isEnrolled = data.enrolled;
      challenge = await getChallenge();
      showChallengeStep();
    } catch (err) {
      alert('Error checking enrollment.');
    }
  }

  async function getChallenge() {
    const res = await fetch(`${API_BASE}/generate-challenge`);
    const data = await res.json();
    return data.challenge_phrase;
  }

  function showChallengeStep() {
    render(`
      <div class="tv-step">
        <h3>Please say the following phrase:</h3>
        <p class="tv-challenge">${challenge}</p>
        <button id="tv-record-btn">Start Recording</button>
      </div>
    `);
    document.getElementById('tv-record-btn').addEventListener('click', startRecording);
  }

  async function startRecording() {
    render(`
      <div class="tv-step">
        <h3>Recording...</h3>
        <div class="tv-countdown">7</div>
      </div>
    `);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);

      // Noise suppression using BiquadFilterNode (simple high-pass filter)
      const biquadFilter = audioContext.createBiquadFilter();
      biquadFilter.type = 'highpass';
      biquadFilter.frequency.setValueAtTime(1000, audioContext.currentTime);

      source.connect(biquadFilter);

      const dest = audioContext.createMediaStreamDestination();
      biquadFilter.connect(dest);

      const recorder = new MediaRecorder(dest.stream);
      const chunks = [];

      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.start();

      let countdown = 7;
      const timer = setInterval(() => {
        countdown--;
        const el = document.querySelector('.tv-countdown');
        if (el) el.textContent = countdown;
        if (countdown === 0) {
          clearInterval(timer);
          recorder.stop();
          stream.getTracks().forEach(track => track.stop());
          audioContext.close();
        }
      }, 1000);

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/wav' });
        await uploadAudio(blob);
      };
    } catch (err) {
      alert('Microphone access denied or error occurred.');
      showChallengeStep();
    }
  }

  async function uploadAudio(blob) {
    render(`
      <div class="tv-step">
        <h3>Analyzing...</h3>
        <div class="tv-spinner"></div>
      </div>
    `);

    const form = new FormData();
    form.append('email', email);
    form.append('audio', blob);
    form.append('challenge_text', challenge);

    const endpoint = isEnrolled ? '/secure-verify-voice' : '/enroll-voice';
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      showResult(data);
    } catch (err) {
      alert('Upload failed.');
      showChallengeStep();
    }
  }

  function showResult(data) {
    const success = data.success ?? (data.identity_verified && data.liveness_verified);
    const score = data.confidence_score || data.score || 0;
    render(`
      <div class="tv-result ${success ? 'success' : 'error'}">
        <h3>${success ? '✅ Verified' : '❌ Failed'}</h3>
        <p>Confidence: ${Math.round(score * 100)}%</p>
        <button id="tv-retry-btn">Try Again</button>
      </div>
    `);
    document.getElementById('tv-retry-btn').addEventListener('click', reset);
  }

  function reset() {
    email = '';
    challenge = '';
    isEnrolled = false;
    showEmailStep();
  }

  // Expose to global
  window.Truevoice = {
    checkEmail,
    startRecording,
    reset,
  };

  // Auto-init
  showEmailStep();
})();
