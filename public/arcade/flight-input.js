// Batch mono samples for the local decoder without playing mic audio back.
class FlightInput extends AudioWorkletProcessor {
  buffer = new Float32Array(2048);
  offset = 0;
  process(inputs) {
    const channel = inputs[0][0];
    if (channel) {
      for (const sample of channel) {
        this.buffer[this.offset++] = sample;
        if (this.offset === this.buffer.length) {
          this.port.postMessage(this.buffer);
          this.offset = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("flight-input", FlightInput);
