type ViewportMessageProps = {
  message: string;
};

export function ViewportMessage({ message }: ViewportMessageProps) {
  return (
    <p className="flex h-full items-center justify-center px-6 text-center text-sm text-editor-muted">
      {message}
    </p>
  );
}