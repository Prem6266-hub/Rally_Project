import { useState, type CSSProperties } from "react";

export default function DismissibleError({
  message,
  style,
}: {
  message: string;
  style?: CSSProperties;
}) {
  const [visible, setVisible] = useState(true);

  if (!visible || !message) return null;

  return (
    <div className="alert error dismissible-error" role="alert" style={style}>
      <span>{message}</span>
      <button
        className="dismiss-error-button"
        type="button"
        aria-label="Dismiss error"
        onClick={() => setVisible(false)}
      >
        ×
      </button>
    </div>
  );
}
