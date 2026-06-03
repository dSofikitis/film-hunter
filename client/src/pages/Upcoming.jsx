import DiscoverView from '../components/DiscoverView.jsx';
import { api } from '../api.js';

export default function Upcoming() {
  return <DiscoverView load={api.upcoming} emptyLabel="No upcoming titles right now." />;
}
