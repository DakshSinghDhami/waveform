export interface AudioData {
  frequencies: Uint8Array;
  waveform: Uint8Array;
  volume: number;
  peakFrequency: number;
  averageFrequency: number;
}

export class AudioCapture {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private isRunning: boolean = false;
  private animationId: number = 0;

  // Demo mode
  private isDemo: boolean = false;
  private demoOscillator: OscillatorNode | null = null;
  private demoGain: GainNode | null = null;

  private dataArray: Uint8Array = new Uint8Array(0);
  private waveformArray: Uint8Array = new Uint8Array(0);
  private smoothing: number = 0.7;

  // Frequency bars for visualization
  private readonly FFT_SIZE = 256;
  private readonly FREQ_BANDS = 128;

  // Callback
  private onData: ((data: AudioData) => void) | null = null;

  async start(onData: (data: AudioData) => void): Promise<boolean> {
    try {
      this.onData = onData;

      // Request mic
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
      });

      this.audioContext = new AudioContext();
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.FFT_SIZE;
      this.analyser.smoothingTimeConstant = this.smoothing;

      this.source.connect(this.analyser);

      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.waveformArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.isRunning = true;
      this.isDemo = false;

      this.loop();
      return true;
    } catch (err) {
      console.error('Microphone access denied:', err);
      return false;
    }
  }

  startDemo(onData: (data: AudioData) => void): void {
    this.stop();

    try {
      this.onData = onData;
      this.audioContext = new AudioContext();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.FFT_SIZE;
      this.analyser.smoothingTimeConstant = this.smoothing;

      // Create demo sound
      this.demoOscillator = this.audioContext.createOscillator();
      this.demoGain = this.audioContext.createGain();

      // Multiple oscillators for richer sound
      const osc2 = this.audioContext.createOscillator();
      const osc3 = this.audioContext.createOscillator();
      const gain2 = this.audioContext.createGain();
      const gain3 = this.audioContext.createGain();

      this.demoOscillator.type = 'sawtooth';
      this.demoOscillator.frequency.value = 220;

      osc2.type = 'square';
      osc2.frequency.value = 330;
      gain2.gain.value = 0.3;

      osc3.type = 'sine';
      osc3.frequency.value = 440;
      gain3.gain.value = 0.2;

      this.demoOscillator.connect(this.demoGain);
      osc2.connect(gain2);
      osc3.connect(gain3);

      this.demoGain.connect(this.analyser!);
      gain2.connect(this.analyser!);
      gain3.connect(this.analyser!);

      this.demoGain.gain.value = 0.3;

      this.demoOscillator.start();
      osc2.start();
      osc3.start();

      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.waveformArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.isRunning = true;
      this.isDemo = true;

      // Modulate demo frequencies
      this.modulateDemo();

      this.loop();

      // Store for cleanup
      (this as any)._demoOsc2 = osc2;
      (this as any)._demoOsc3 = osc3;
      (this as any)._demoGain2 = gain2;
      (this as any)._demoGain3 = gain3;
    } catch (err) {
      console.error('Demo mode error:', err);
    }
  }

  private modulateDemo(): void {
    if (!this.isRunning || !this.isDemo || !this.demoOscillator) return;

    const time = performance.now() / 1000;
    const freq1 = 200 + Math.sin(time * 0.5) * 100 + Math.sin(time * 1.3) * 50;
    const freq2 = 300 + Math.cos(time * 0.7) * 80 + Math.sin(time * 1.1) * 60;
    const freq3 = 440 + Math.sin(time * 0.9) * 120 + Math.cos(time * 0.6) * 40;

    this.demoOscillator.frequency.value = freq1;
    if ((this as any)._demoOsc2) (this as any)._demoOsc2.frequency.value = freq2;
    if ((this as any)._demoOsc3) (this as any)._demoOsc3.frequency.value = freq3;

    // Modulate gain
    if (this.demoGain) {
      this.demoGain.gain.value = 0.2 + Math.sin(time * 0.3) * 0.1;
    }

    requestAnimationFrame(() => this.modulateDemo());
  }

  setSmoothing(value: number): void {
    this.smoothing = value;
    if (this.analyser) {
      this.analyser.smoothingTimeConstant = value;
    }
  }

  private loop(): void {
    if (!this.isRunning || !this.analyser || !this.onData) return;

    this.analyser.getByteFrequencyData(this.dataArray as Uint8Array<ArrayBuffer>);
    this.analyser.getByteTimeDomainData(this.waveformArray as Uint8Array<ArrayBuffer>);

    // Calculate volume
    let sum = 0;
    for (let i = 0; i < this.waveformArray.length; i++) {
      const val = (this.waveformArray[i] - 128) / 128;
      sum += val * val;
    }
    const volume = Math.sqrt(sum / this.waveformArray.length);

    // Find peak frequency
    let peakIdx = 0;
    let peakVal = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      if (this.dataArray[i] > peakVal) {
        peakVal = this.dataArray[i];
        peakIdx = i;
      }
    }
    const peakFrequency = (peakIdx / this.dataArray.length) * (this.audioContext?.sampleRate || 44100) / 2;

    // Average frequency
    let avgSum = 0;
    let avgCount = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      avgSum += this.dataArray[i] * i;
      avgCount += this.dataArray[i];
    }
    const averageFrequency = avgCount > 0
      ? (avgSum / avgCount / this.dataArray.length) * ((this.audioContext?.sampleRate || 44100) / 2)
      : 0;

    this.onData({
      frequencies: this.dataArray,
      waveform: this.waveformArray,
      volume,
      peakFrequency,
      averageFrequency,
    });

    this.animationId = requestAnimationFrame(() => this.loop());
  }

  stop(): void {
    this.isRunning = false;

    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = 0;
    }

    // Stop demo oscillators
    if (this.isDemo) {
      try {
        this.demoOscillator?.stop();
        (this as any)._demoOsc2?.stop();
        (this as any)._demoOsc3?.stop();
        this.demoOscillator?.disconnect();
        (this as any)._demoOsc2?.disconnect();
        (this as any)._demoOsc3?.disconnect();
        this.demoGain?.disconnect();
        (this as any)._demoGain2?.disconnect();
        (this as any)._demoGain3?.disconnect();
      } catch (e) {
        // Ignore
      }
      this.isDemo = false;
    }

    // Stop mic stream
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }

    // Close context
    if (this.audioContext && !this.isDemo) {
      this.audioContext.close();
      this.audioContext = null;
    } else if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
    this.source = null;
    this.demoOscillator = null;
    this.demoGain = null;
  }

  isActive(): boolean {
    return this.isRunning;
  }

  isDemoMode(): boolean {
    return this.isDemo;
  }
}
