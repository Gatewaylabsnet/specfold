import type { SensitiveResponseDisplay } from "../../shared/contracts";

export function ResponseDisplayPrompt({ onChoose }: { onChoose(mode: SensitiveResponseDisplay): void }) {
  return (
    <section className="response-display-prompt" aria-labelledby="response-display-heading">
      <div>
        <h2 id="response-display-heading">How should sensitive responses open?</h2>
        <p>Original view can show tokens on screen. Copy stays masked. Change this anytime in Settings → Appearance.</p>
      </div>
      <div className="button-row">
        <button className="primary-button" type="button" onClick={() => onChoose("masked")}>Keep responses masked</button>
        <button className="secondary-button" type="button" onClick={() => onChoose("original")}>Show original responses</button>
      </div>
    </section>
  );
}
