import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="space-y-2">
      <h1 className="text-xl font-semibold">Página não encontrada</h1>
      <Link to="/" className="text-brand underline">
        Voltar ao início
      </Link>
    </section>
  );
}
