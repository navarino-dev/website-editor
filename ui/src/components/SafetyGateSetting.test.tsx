// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SafetyGateSetting } from "./SafetyGateSetting";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

describe("SafetyGateSetting", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function render(props: Partial<Parameters<typeof SafetyGateSetting>[0]>) {
    const onChange = vi.fn();
    const confirm = vi.fn(() => true);
    act(() => {
      root.render(
        <TooltipProvider>
          <SafetyGateSetting companyName="Navarino" enabled canChange onChange={onChange} confirm={confirm} {...props} />
        </TooltipProvider>,
      );
    });
    const toggle = container.querySelector<HTMLButtonElement>('[data-testid="company-settings-safety-gate-toggle"]');
    return { onChange, confirm, toggle };
  }

  it("is hidden from people who may not change it", () => {
    const { toggle } = render({ canChange: false });
    expect(toggle).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("asks for confirmation naming the company before switching it off", () => {
    const confirm = vi.fn(() => false);
    const { toggle, onChange } = render({ confirm });
    act(() => toggle!.click());
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Navarino"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("switches it off once confirmed", () => {
    const { toggle, onChange } = render({});
    act(() => toggle!.click());
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("switches it back on without asking", () => {
    const { toggle, onChange, confirm } = render({ enabled: false });
    act(() => toggle!.click());
    expect(confirm).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("shows a save error", () => {
    render({ error: "Admin or owner approval required for safety review" });
    expect(container.textContent).toContain("Admin or owner approval required for safety review");
  });
});
