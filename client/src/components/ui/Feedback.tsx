import { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "./Button";

// Shown while the first data is loading.
export function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="state-box" role="status">
      <LoaderCircle size={28} className="spin state-icon" />
      <p>{label}</p>
    </div>
  );
}

// Shown when a request failed. "Try again" reloads the data.
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-box state-error" role="alert">
      <CircleAlert size={28} className="state-icon" />
      <p>{message || "Something went wrong."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// Shown when a list has no items.
export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-box">
      <div className="state-icon-circle">{icon}</div>
      <h3 className="state-title">{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

// Inline message inside a page or form.
export function Alert({
  type = "info",
  children,
}: {
  type?: "info" | "success" | "error" | "warning";
  children: ReactNode;
}) {
  const Icon = type === "success" ? CircleCheck : type === "info" ? Info : CircleAlert;
  return (
    <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}
