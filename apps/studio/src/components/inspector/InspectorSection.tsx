import type { ReactNode } from "react";
import { InspectorHelpTip } from "./InspectorHelpTip";

export function InspectorSection({
  title,
  helpText,
  defaultCollapsed = false,
  children,
}: {
  title: string;
  helpText?: string;
  defaultCollapsed?: boolean;
  children: ReactNode;
}) {
  const titleRow = (
    <div className="flex items-center gap-1.5">
      <h3 className="text-xs font-medium uppercase tracking-wide text-editor-muted">
        {title}
      </h3>
      {helpText !== undefined ? <InspectorHelpTip text={helpText} /> : null}
    </div>
  );

  if (defaultCollapsed) {
    return (
      <section className="border-b border-editor-border px-3 py-2">
        <details className="group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            {titleRow}
          </summary>
          <div className="mt-2 flex flex-col gap-2">{children}</div>
        </details>
      </section>
    );
  }

  return (
    <section className="border-b border-editor-border px-3 py-3">
      <div className="mb-2">{titleRow}</div>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}