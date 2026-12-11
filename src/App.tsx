import { studySets } from './data/frenchData';

export default function App() {
  const activeSet = studySets[0];
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">{activeSet.title}</h1>
    </main>
  );
}
