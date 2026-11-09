import { ToggleField } from "./agent-config-primitives";

/**
 * Company setting for safety review of people's change requests. Only safety approvers
 * (owners, admins, managers, instance admins) see it — the server enforces the same rule.
 * Turning it off asks for confirmation that names the company.
 */
export function SafetyGateSetting({
  companyName,
  enabled,
  canChange,
  saving = false,
  error = null,
  onChange,
  confirm = (message: string) => window.confirm(message),
}: {
  companyName: string;
  enabled: boolean;
  canChange: boolean;
  saving?: boolean;
  error?: string | null;
  onChange: (enabled: boolean) => void;
  confirm?: (message: string) => boolean;
}) {
  if (!canChange) return null;

  const handleChange = (next: boolean) => {
    if (saving) return;
    if (!next) {
      const ok = confirm(
        `Turn off safety review for ${companyName}? People's requests will reach agents without being scored or held for approval.`,
      );
      if (!ok) return;
    }
    onChange(next);
  };

  return (
    <div className="space-y-4" data-testid="company-settings-safety-section">
      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Safety</div>
      <div className="rounded-md border border-border px-4 py-3 space-y-2">
        <ToggleField
          label="Safety review for change requests"
          hint="When on, people's requests are scored and risky ones wait for admin approval."
          checked={enabled}
          onChange={handleChange}
          toggleTestId="company-settings-safety-gate-toggle"
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}
