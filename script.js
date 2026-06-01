class ExamCountdown {
    constructor() {
        this.exams = this.loadExams();
        this.countdownIntervals = new Map();
        this.timerState = {
            isRunning: false,
            timeRemaining: 0,
            duration: 0,
            intervalId: null,
            currentExamId: null,
            hoursCompleted: 0,
            fifteen15MinWarningPlayed: false,
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderExams();
        this.startAllCountdowns();
    }

    setupEventListeners() {
        document.getElementById('examForm').addEventListener('submit', (e) => this.handleAddExam(e));

        // Modal controls
        const modal = document.getElementById('timerModal');
        const modalClose = modal.querySelector('.modal-close');
        modalClose.addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });

        // Timer controls
        document.getElementById('startBtn').addEventListener('click', () => this.startTimer());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pauseTimer());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetTimer());
    }

    handleAddExam(e) {
        e.preventDefault();

        const name = document.getElementById('examName').value;
        const date = document.getElementById('examDate').value;
        const time = document.getElementById('examTime').value;
        const duration = parseFloat(document.getElementById('examDuration').value);

        const exam = {
            id: Date.now(),
            name,
            date,
            time,
            duration,
            createdAt: new Date().toISOString(),
        };

        this.exams.push(exam);
        this.saveExams();
        this.renderExams();
        this.startCountdown(exam.id);

        e.target.reset();
        document.getElementById('examName').focus();
    }

    deleteExam(examId) {
        if (confirm('Are you sure you want to delete this exam?')) {
            this.exams = this.exams.filter((exam) => exam.id !== examId);
            this.saveExams();
            this.clearCountdown(examId);
            this.renderExams();
        }
    }

    openTimer(examId) {
        const exam = this.exams.find((e) => e.id === examId);
        if (!exam) return;

        this.timerState.currentExamId = examId;
        this.timerState.duration = exam.duration * 3600;
        this.timerState.timeRemaining = exam.duration * 3600;

        document.getElementById('modalExamName').textContent = exam.name;
        this.updateTimerDisplay();

        document.getElementById('timerModal').classList.add('active');
        this.resetTimer();
    }

    closeModal() {
        document.getElementById('timerModal').classList.remove('active');
        this.pauseTimer();
    }

    startTimer() {
        if (this.timerState.isRunning) return;

        this.timerState.isRunning = true;
        this.timerState.hoursCompleted = 0;
        this.timerState.fifteen15MinWarningPlayed = false;
        document.getElementById('startBtn').disabled = true;
        document.getElementById('pauseBtn').disabled = false;

        // Play sound when exam starts
        this.playTimerAlert();

        this.timerState.intervalId = setInterval(() => {
            if (this.timerState.timeRemaining > 0) {
                this.timerState.timeRemaining--;
                
                // Play sound after every hour completed
                const secondsElapsed = this.timerState.duration - this.timerState.timeRemaining;
                const hoursElapsedNow = Math.floor(secondsElapsed / 3600);
                
                if (hoursElapsedNow > this.timerState.hoursCompleted && secondsElapsed > 0) {
                    this.timerState.hoursCompleted = hoursElapsedNow;
                    this.playTimerAlert();
                }
                
                // Play sound twice when 15 minutes remain
                if (this.timerState.timeRemaining === 900 && !this.timerState.fifteen15MinWarningPlayed) {
                    this.timerState.fifteen15MinWarningPlayed = true;
                    this.playTimerAlert();
                    setTimeout(() => this.playTimerAlert(), 500);
                }
                
                this.updateTimerDisplay();
            } else {
                this.pauseTimer();
                // Play sound thrice when exam is up
                this.playTimerAlert();
                setTimeout(() => this.playTimerAlert(), 500);
                setTimeout(() => this.playTimerAlert(), 1000);
            }
        }, 1000);
    }

    pauseTimer() {
        this.timerState.isRunning = false;
        if (this.timerState.intervalId) {
            clearInterval(this.timerState.intervalId);
        }
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').disabled = true;
    }

    resetTimer() {
        this.pauseTimer();
        this.timerState.timeRemaining = this.timerState.duration;
        this.timerState.hoursCompleted = 0;
        this.timerState.fifteen15MinWarningPlayed = false;
        this.updateTimerDisplay();
    }

    updateTimerDisplay() {
        const totalSeconds = this.timerState.timeRemaining;
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        document.getElementById('timerHours').textContent = hours;
        document.getElementById('timerMinutes').textContent = String(minutes).padStart(2, '0');
        document.getElementById('timerSeconds').textContent = String(seconds).padStart(2, '0');
    }

    playTimerAlert() {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gain.gain.setValueAtTime(0.3, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            console.error('Audio error:', e);
        }
    }

    startCountdown(examId) {
        if (this.countdownIntervals.has(examId)) {
            clearInterval(this.countdownIntervals.get(examId));
        }

        const updateCountdown = () => {
            const exam = this.exams.find((e) => e.id === examId);
            if (!exam) return;

            const examDateTime = new Date(`${exam.date}T${exam.time}`);
            const now = new Date();
            const diff = examDateTime - now;

            const card = document.querySelector(`[data-exam-id="${examId}"]`);
            if (!card) return;

            const countdownElement = card.querySelector('.countdown-value');
            if (!countdownElement) return;

            if (diff <= 0) {
                countdownElement.textContent = 'Exam Started!';
                countdownElement.style.color = '#ef4444';
            } else {
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                countdownElement.textContent = `${days}d ${String(hours).padStart(
                    2,
                    '0'
                )}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
                countdownElement.style.color = 'white';
            }
        };

        updateCountdown();
        const intervalId = setInterval(updateCountdown, 1000);
        this.countdownIntervals.set(examId, intervalId);
    }

    startAllCountdowns() {
        this.exams.forEach((exam) => this.startCountdown(exam.id));
    }

    clearCountdown(examId) {
        if (this.countdownIntervals.has(examId)) {
            clearInterval(this.countdownIntervals.get(examId));
            this.countdownIntervals.delete(examId);
        }
    }

    renderExams() {
        const examsList = document.getElementById('examsList');

        if (this.exams.length === 0) {
            examsList.innerHTML = '<p class="empty-state">No exams yet. Add one to get started!</p>';
            return;
        }

        const sortedExams = [...this.exams].sort(
            (a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`)
        );

        examsList.innerHTML = sortedExams
            .map(
                (exam) => `
            <div class="exam-card" data-exam-id="${exam.id}">
                <div class="exam-card-header">
                    <h3 class="exam-card-title">${this.escapeHtml(exam.name)}</h3>
                    <div class="exam-card-actions">
                        <button class="btn btn-danger" onclick="app.deleteExam(${exam.id})">Delete</button>
                    </div>
                </div>

                <div class="exam-info">
                    <div class="info-item">
                        <span class="info-label">Date</span>
                        <span class="info-value">${this.formatDate(exam.date)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Time</span>
                        <span class="info-value">${exam.time}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Duration</span>
                        <span class="info-value">${exam.duration} hours</span>
                    </div>
                </div>

                <div class="countdown-display">
                    <div class="countdown-value">Loading...</div>
                    <p class="countdown-label">Time Until Exam</p>
                </div>

                <div class="exam-timer-section">
                    <button class="btn btn-accent btn-timer" onclick="app.openTimer(${exam.id})">
                        Start Practice Timer
                    </button>
                </div>
            </div>
        `
            )
            .join('');
    }

    formatDate(dateString) {
        const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveExams() {
        localStorage.setItem('exams', JSON.stringify(this.exams));
    }

    loadExams() {
        const saved = localStorage.getItem('exams');
        return saved ? JSON.parse(saved) : [];
    }
}

let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ExamCountdown();
});
