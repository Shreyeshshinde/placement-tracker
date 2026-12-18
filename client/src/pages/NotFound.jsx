import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  return <EmptyState title="Page not found" message="That page doesn't exist." actionLabel="Go to dashboard" actionTo="/dashboard" />;
}
