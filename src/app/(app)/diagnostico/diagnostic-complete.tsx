export function DiagnosticComplete() {
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-3 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Executive Diagnostic
        </p>
        <h1 className="font-serif text-3xl font-normal leading-tight text-foreground">
          Diagnóstico concluído
        </h1>
        <p className="text-sm text-muted-foreground">
          O mentor vai revisar suas respostas e retornar com a devolutiva.
        </p>
      </div>
    </main>
  );
}
