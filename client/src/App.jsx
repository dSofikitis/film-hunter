import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Ratings from './pages/Ratings.jsx';
import Watchlist from './pages/Watchlist.jsx';
import NewReleases from './pages/NewReleases.jsx';
import Upcoming from './pages/Upcoming.jsx';
import Settings from './pages/Settings.jsx';
import Stats from './pages/Stats.jsx';
import ForYou from './pages/ForYou.jsx';
import Search from './pages/Search.jsx';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<NewReleases />} />
        <Route path="/upcoming" element={<Upcoming />} />
        <Route path="/for-you" element={<ForYou />} />
        <Route path="/search" element={<Search />} />
        <Route path="/ratings" element={<Ratings />} />
        <Route path="/watchlist" element={<Watchlist />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  );
}
