import DiscoverView from '../components/DiscoverView.jsx';
import { api } from '../api.js';

export default function NewReleases() {
  return <DiscoverView load={api.newReleases} emptyLabel="No now-playing titles right now." />;
}
