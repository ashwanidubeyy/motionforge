import type { ReactNode } from "react";

export function InspectorSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-editor-border px-3 py-3">
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-editor-muted">
        {title}
      </h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}