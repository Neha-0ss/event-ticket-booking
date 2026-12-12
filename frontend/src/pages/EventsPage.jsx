import { useAuth } from '../auth/authContext';

export default function EventsPage() {
  const { user } = useAuth();
  return <h1 className="text-2xl font-bold">Welcome, {user.name}. Events are coming next.</h1>;
}